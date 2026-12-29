'use strict';
const crypto = require('crypto');
const { cleanAppearance, validateAppearance, cleanDefaults, validateDefaults, resolveAppearance, familyProfiles } = require('./appearance');
const { createLoginBackground } = require('./login-background');
const { DAY, text, csvCell, UserError } = require('./util');
const { device, hardware } = require('./device');
const { CHECKS, GROUPS, uptime } = require('./checks');
const { locate } = require('./network');
const { createTracker, createActivityHistory, WINDOW } = require('./tracker');
const settingsStore = require('./settings');

const PLUGIN = 'meshcentralnewlook';
const PERMISSIONS = {
    view_overview: { title: 'View Overview', desc: 'View issue counts and fleet totals for devices the user can access.', default: 'allowed' },
    view_statistics: { title: 'View Statistics', desc: 'View charts for devices the user can access.', default: 'allowed' },
    view_devices: { title: 'View All Devices', desc: 'View the device list and issue details.', default: 'allowed' },
    export_csv: { title: 'Export CSV', desc: 'Export the device list to a CSV file.', default: 'denied' }
};
const TABS = { overview: 'view_overview', statistics: 'view_statistics', devices: 'view_devices' };
const BUILT_IN_CARD_IDS = ['total','online','offline','attention','health','timeline','systems','priority'];
const CARD_IDS = ['userActivity','deviceActivity','groups','osVersions','patch','disk','uptime','makers','models','location'];
const LIST_CARD_IDS=['deviceActivity','patch','disk','uptime'];
const LIST_ROW_LIMIT=5;
// Only optional cards are customizable; Device activity categories can overlap.
const CHART_DESIGNS = Object.freeze({
    ...Object.fromEntries(CARD_IDS.map(id=>[id,[...(id==='deviceActivity'
        ? ['default','columns','line','table'] : id==='location' ? ['default','bars','columns','line'] : id==='osVersions' ? ['default','columns','line'] : ['default','donut','columns','line']),...(LIST_CARD_IDS.includes(id)?['list']:[])]]))
});

const CHART_SIZES=['auto','small','medium','large'];
const FULL_ADMIN = 0xFFFFFFFF;
const RIGHT_DEVICEDETAILS = 0x100000;
const NODE_CACHE_MS = 15000, HARDWARE_CACHE_MS = 6 * 3600000;

function createService({ pluginHandler, log, isActive, now = Date.now, processStart = Date.now() - process.uptime() * 1000 }) {
    const server = pluginHandler.parent;
    const loginBackground = createLoginBackground(server);
    const web = () => server.webserver;
    const tracker = createTracker(now), activityHistory = createActivityHistory(now);
    const activitySampling = new Set();
    const domains = new Map(); // domain id -> { at, loading, records, hardware: Map, hardwareAt, changed: Set }
    let timer = null, saveCounter = 0;

    const call = (fn, ...args) => new Promise((resolve, reject) => server.db[fn](...args, (err, docs) => err ? reject(err instanceof Error ? err : new Error(String(err))) : resolve(docs || [])));
    const domainState = (id) => { let s = domains.get(id); if (!s) domains.set(id, s = { at: 0, loading: null, records: [], hardware: new Map(), hardwareAt: 0, changed: new Set() }); return s; };

    // ---- data -----------------------------------------------------------

    async function readHardware(id, state) {
        if (now() - state.hardwareAt > HARDWARE_CACHE_MS) {
            const changed = state.changed; state.changed = new Set();
            try {
                const docs = await call('GetAllTypeNoTypeField', 'sysinfo', id);
                state.hardware = new Map(docs.filter((d) => typeof d._id === 'string').map((d) => [d._id.slice(2), hardware(d)]));
                state.hardwareAt = now();
            } catch (error) { for (const n of changed) state.changed.add(n); throw error; }
            return;
        }
        // Between full reads only fetch reports that MeshCentral said changed.
        const changed = [...state.changed]; state.changed.clear();
        for (const nodeid of changed) {
            const docs = await call('Get', 'si' + nodeid);
            if (docs[0]) state.hardware.set(nodeid, hardware(docs[0])); else state.hardware.delete(nodeid);
        }
    }

    function load(id) {
        const state = domainState(id);
        if (state.loading) return state.loading;
        if (now() - state.at < NODE_CACHE_MS) return Promise.resolve(state);
        state.loading = (async () => {
            await readHardware(id, state);
            const [nodes, last] = await Promise.all([call('GetAllTypeNoTypeField', 'node', id), call('GetAllTypeNoTypeField', 'lastconnect', id)]);
            const seen = new Map(last.map((l) => [String(l._id).slice(2), l]));
            state.records = nodes.map((n) => device(n, state.hardware.get(n._id), seen.get(n._id), server.meshAgentsArchitectureNumbers));
            const ids = new Set(nodes.map((n) => n._id));
            for (const key of state.hardware.keys()) if (!ids.has(key)) state.hardware.delete(key);
            state.at = now();
            return state;
        })().finally(() => { state.loading = null; });
        return state.loading;
    }

    // ---- who may see what -------------------------------------------------

    const isAdmin = (user) => !!user && user.siteadmin === FULL_ADMIN;

    function allowed(user, permission, record) {
        if (isAdmin(user)) return true;
        if (typeof pluginHandler.checkPluginPermission !== 'function') return false;
        return pluginHandler.checkPluginPermission(user, PLUGIN, permission, record && record.id, record && record.meshid) === true;
    }

    // A tab is available when the user has the permission globally or for any
    // of their devices (permissions can be set per group or device).
    function tabsFor(user, records) {
        const out = [];
        for (const tab of Object.keys(TABS)) if (allowed(user, TABS[tab]) || records.some((r) => allowed(user, TABS[tab], r))) out.push(tab);
        return out;
    }

    // The same devices MeshCentral shows in My Devices.
    function visible(user, records) {
        const w = web(), groups = new Set(w.GetAllMeshIdWithRights(user)), direct = new Set();
        for (const link of Object.keys(user.links || {})) {
            if (link.startsWith('node/')) direct.add(link);
            else if (link.startsWith('ugrp/')) { const g = w.userGroups && w.userGroups[link]; for (const l of Object.keys((g && g.links) || {})) if (l.startsWith('node/')) direct.add(l); }
        }
        return records.filter((r) => groups.has(r.meshid) || direct.has(r.id)).map((r) => {
            // MeshCentral needs its own right for hardware details.
            const rights = w.GetNodeRights(user, r.meshid, r.id);
            return (rights & RIGHT_DEVICEDETAILS) !== 0 ? r : Object.assign({}, r, { hw: null, hwAllowed: false });
        });
    }

    async function devicesFor(session, permission) {
        const state = await load(session.domain.id);
        const mine = visible(session.user, state.records);
        const records = permission ? mine.filter((r) => allowed(session.user, permission, r)) : mine;
        if (permission && !records.length && !allowed(session.user, permission)) throw new UserError('You do not have permission to view this.');
        return { records, mine };
    }

    // ---- evaluation --------------------------------------------------------

    // MeshCentral's own state: bit 1 is the agent, other bits are Intel AMT,
    // relay and MQTT. My Devices shows a device as online with any of them, and
    // so does the dashboard. Uptime, users and the checks need the agent itself.
    function connection(d) {
        const state = typeof server.GetConnectivityState === 'function' ? server.GetConnectivityState(d.id) : null;
        const bits = state ? state.connectivity : 0;
        return { any: bits !== 0, agent: d.agent ? (bits & 1) !== 0 : bits !== 0 };
    }

    // Groups the build revisions in use into releases, newest first. Windows
    // often gets two or three revisions of one update within days (10248, 10251,
    // 10253): those count as one. A release only a few test devices have, such
    // as an optional preview, does not make everyone else outdated.
    function releases(revisions) {
        const groups = [], needed = Math.min(3, Math.ceil(revisions.length * 0.05));
        for (const v of [...revisions].sort((a, b) => b - a)) {
            const last = groups[groups.length - 1];
            if (last && last.low - v <= 50) { last.low = v; last.count++; } else groups.push({ high: v, low: v, count: 1 });
        }
        const common = groups.filter((g) => g.count >= needed);
        return common.length ? common : groups;
    }

    function context(records, settings) {
        const t = now(), revisions = new Map(), agents = new Map(), connected = new Map();
        const key = (d) => `${d.hw.build.version}/${d.hw.build.server}`;
        for (const d of records) {
            connected.set(d.id, connection(d));
            if (d.hw && d.hw.build) { if (!revisions.has(key(d))) revisions.set(key(d), []); revisions.get(key(d)).push(d.hw.build.revision); }
            if (d.hw && d.hw.agentBuilt) agents.set(d.arch, Math.max(agents.get(d.arch) || 0, d.hw.agentBuilt));
        }
        for (const [k, list] of revisions) revisions.set(k, releases(list));
        return {
            now: t, settings,
            online: (d) => (connected.get(d.id) || {}).agent === true,
            reachable: (d) => (connected.get(d.id) || {}).any === true,
            drops: (d) => tracker.drops(d.id),
            newestAgent: (d) => agents.get(d.arch),
            patch: (d) => { if (!d.hw || !d.hw.build) return null; const list = revisions.get(key(d)); return { behind: list.filter((g) => g.low > d.hw.build.revision).length, newest: list[0].high }; }
        };
    }

    function use(d, x) {
        if (!x.online(d)) return null;
        if (!d.users.length) return 'No user signed in';
        if (d.locked.length && d.users.every((u) => d.locked.includes(u))) return 'Locked';
        if (d.idle === null) return 'Signed in';
        return d.idle >= 900 ? 'Idle' : 'Active';
    }

    // Use the same activity classification as Statistics, without requesting
    // more data from the agents or storing usernames. Sample only domains where
    // the optional User activity chart has been enabled or requested.
    function sampleActivity(domain, records) {
        if (!activityHistory.due(domain)) return;
        activityHistory.sample(domain, records.map(d => [d.id, use(d, { online: r => connection(r).agent })]));
    }
    async function sampleActivityDomain(domain) {
        if (!activityHistory.due(domain) || activitySampling.has(domain)) return;
        activitySampling.add(domain);
        try {
            const nodes = await call('GetAllTypeNoTypeField', 'node', domain);
            sampleActivity(domain, nodes.map(n => device(n, null, null, server.meshAgentsArchitectureNumbers)));
        } catch (error) { log('Could not sample user activity: ' + (error.message || error)); }
        finally { activitySampling.delete(domain); }
    }

    function sessionsOf(d) {
        const agent = web().wsagents && web().wsagents[d.id], s = (agent && agent.sessions) || {}, names = { kvm: 'Desktop', terminal: 'Terminal', files: 'Files' };
        return Object.keys(names).filter((k) => s[k] && Object.values(s[k]).some((n) => n > 0)).map((k) => names[k]);
    }

    function batteryOf(d) {
        const agent = web().wsagents && web().wsagents[d.id], b = agent && agent.sessions && agent.sessions.battery;
        return b && typeof b.level === 'number' ? { level: b.level, charging: b.state === 'ac' } : null;
    }

    function evaluate(d, x) {
        const problems = [], applies = [], hw = d.hw;
        for (const c of CHECKS) {
            const result = c.test(d, x);
            if (result === null) continue;
            applies.push(c.id);
            if (result) problems.push({ id: c.id, detail: result });
        }
        const on = x.reachable(d), agent = x.online(d), up = uptime(d, x), patch = x.patch(d), place = x.settings.networks.length ? locate(d.address, x.settings.networks) : null;
        const free = hw && hw.disk ? hw.disk.percent : null, s = x.settings;
        const battery = agent ? batteryOf(d) : null, sessions = agent ? sessionsOf(d) : [];
        const mesh = web().meshes && web().meshes[d.meshid];
        return {
            d, on, agent, problems, applies, battery, sessions, uptime:up,
            network: place ? place.name : null,
            // Every value a chart can count and the table can filter on.
            facets: {
                on: on ? 'Online' : 'Offline',
                system: d.system,
                os: d.osName || 'Not reported',
                group: text(mesh && mesh.name, 80) || 'Unknown group',
                maker: (hw && hw.maker) || 'Not reported',
                model: (hw && hw.model) || 'Not reported',
                place: !x.settings.networks.length ? null : !d.address ? 'Unknown' : place && place.office ? 'Trusted' : 'Remote',
                use: use(d, x),
                disk: free === null ? 'Not reported' : free < s.diskCritical ? `Below ${s.diskCritical}%` : free < s.diskSerious ? `${s.diskCritical} to ${s.diskSerious}%` : free < 2 * s.diskSerious ? `${s.diskSerious} to ${2 * s.diskSerious}%` : `Above ${2 * s.diskSerious}%`,
                boot: up === null ? 'Not reported' : up < 7 * DAY ? 'Under 7 days' : up < s.bootDays * DAY ? `7 to ${s.bootDays} days` : `${s.bootDays}+ days`,
                patch: !patch ? null : patch.behind === 0 ? 'Latest build' : patch.behind === 1 ? '1 build behind' : '2+ builds behind',
                added: d.added !== null && x.now - d.added < 7 * DAY ? 'This week' : null,
                battery: battery && !battery.charging && battery.level < 30 ? 'Low' : null,
                session: sessions.length ? 'Active' : null
            }
        };
    }

    const severityOf = Object.fromEntries(CHECKS.map((c) => [c.id, c.severity]));
    const hasSeverity = (e, s) => e.problems.some((p) => severityOf[p.id] === s);

    // Fleet-wide facts (newest build, newest agent) come from the whole domain;
    // only the caller's own devices are evaluated and returned.
    async function evaluated(session, permission) {
        const { records } = await devicesFor(session, permission);
        const settings = await readSettings(session.domain.id);
        const x = context(domainState(session.domain.id).records, settings);
        return { settings, items: records.map((d) => evaluate(d, x)) };
    }

    function tally(items, facet, order) {
        const counts = new Map((order || []).map((k) => [k, 0]));
        for (const e of items) { const v = e.facets[facet]; if (v !== null) counts.set(v, (counts.get(v) || 0) + 1); }
        const rows = [...counts].map(([label, count]) => ({ label, count, filter: `${facet}:${label}` }));
        return order ? rows.filter((r) => r.count > 0 || order.includes(r.label)) : rows.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    }

    function statisticCharts(items, s) {
        return [
                    { id: 'userActivity', title: 'User activity', rows: tally(items, 'use', ['Active', 'Idle', 'Locked', 'No user signed in']), note: 'Online devices only. macOS and Linux agents do not report idle time.' },
                    { id: 'deviceActivity', title: 'Device activity', rows: [{ label: 'Active remote session', count: items.filter((e) => e.facets.session).length, filter: 'session:Active' }, { label: 'Low battery (below 30%, not charging)', count: items.filter((e) => e.facets.battery).length, filter: 'battery:Low' }, { label: 'Added in the last 7 days', count: items.filter((e) => e.facets.added).length, filter: 'added:This week' }] },
                    { id: 'groups', title: 'Device groups', rows: tally(items, 'group') },
                    { id: 'osVersions', title: 'Operating systems', rows: tally(items, 'os') },
                    { id: 'patch', title: 'Windows patch level', rows: tally(items, 'patch', ['Latest build', '1 build behind', '2+ builds behind']), note: 'Compared with the latest build of the same Windows version in your fleet.' },
                    { id: 'disk', title: 'System drive free space', rows: tally(items, 'disk', [`Below ${s.diskCritical}%`, `${s.diskCritical} to ${s.diskSerious}%`, `${s.diskSerious} to ${2 * s.diskSerious}%`, `Above ${2 * s.diskSerious}%`]) },
                    { id: 'uptime', title: 'Uptime', rows: tally(items, 'boot', ['Under 7 days', `7 to ${s.bootDays} days`, `${s.bootDays}+ days`]), note: 'Offline devices show their uptime when last connected.' },
                    { id: 'makers', title: 'Manufacturers', rows: tally(items, 'maker') },
                    { id: 'models', title: 'Models', rows: tally(items, 'model') }
                ];
    }

    // List uses the same evaluated chart data, never a second unfiltered fleet query.
    function chartDeviceList(id,items,user,canList) {
        if(!canList)return {allowed:false,total:0,rows:[]};
        const rows=[];
        for(const e of items){
            if(!allowed(user,'view_devices',e.d))continue;
            let value,rank=0,severity=null;
            if(id==='deviceActivity'){
                const flags=[];
                if(e.facets.session)flags.push('Active remote session');
                if(e.facets.battery){flags.push('Low battery ('+e.battery.level+'%)');severity='warning';}
                if(e.facets.added)flags.push('Added in the last 7 days');
                if(!flags.length)continue;
                value=flags.join(' · ');rank=(e.facets.battery?4:0)+(e.facets.session?2:0)+(e.facets.added?1:0);
            }else if(id==='patch'){
                if(!e.facets.patch)continue;
                value=e.facets.patch;rank=value==='2+ builds behind'?2:value==='1 build behind'?1:0;
                if(e.problems.some(p=>p.id==='behind'))severity='serious';
            }else if(id==='disk'){
                const percent=e.d.hw?.disk?.percent;
                value=percent==null?'Not reported':percent+'% free';rank=percent==null?-Infinity:100-percent;
                if(e.problems.some(p=>p.id==='diskCritical'))severity='critical';
                else if(e.problems.some(p=>p.id==='diskSerious'))severity='serious';
            }else if(id==='uptime'){
                const up=e.uptime;
                value=up==null?'Not reported':up>=DAY?Math.floor(up/DAY)+' '+(Math.floor(up/DAY)===1?'day':'days'):Math.floor(up/3600000)+' '+(Math.floor(up/3600000)===1?'hour':'hours');
                rank=up==null?-Infinity:up;
                if(e.problems.some(p=>p.id==='uptime'))severity='warning';
            }else continue;
            rows.push({id:e.d.id,name:e.d.name,on:e.on,platform:e.facets.system,value,severity,canOpen:e.d.hwAllowed!==false,rank});
        }
        rows.sort((a,b)=>(b.rank-a.rank)||a.name.localeCompare(b.name,undefined,{numeric:true})||a.id.localeCompare(b.id));
        return {allowed:true,total:rows.length,rows:rows.slice(0,LIST_ROW_LIMIT).map(({rank,...r})=>r)};
    }

    // ---- settings ----------------------------------------------------------

    const settingsId = (domain) => `${PLUGIN}/${domain}/settings`;
    const userId = (session) => `${PLUGIN}/${session.domain.id}/user/${session.user._id}`;
    const themeId = (session) => `${PLUGIN}/${session.domain.id}/theme/${session.user._id}`;
    // Appearance follows the plugin lifecycle. Ignore old per-account opt-out records.
    const readHostTheme = async () => true;
    const appearanceId = (session) => themeId(session) + '/appearance';
    const appearanceDefaultsId = (domain) => `${PLUGIN}/${domain}/appearance-defaults`;
    const readAppearanceDefaults = async (domain) => cleanDefaults((await call('Get', appearanceDefaultsId(domain)))[0]);
    const readAppearanceRecord = async (session) => (await call('Get', appearanceId(session)))[0];
    const needsAppearanceSetup = record => !record || record.onboardingPending === true;
    const brandingId = (domain) => `${PLUGIN}/${domain}/branding`;
    const readBranding = async (domain) => {
        const value = (await call('Get', brandingId(domain)))[0] || {};
        const clean = cleanAppearance({ name:value.name, logo:value.logo });
        return {name:clean.name,logo:clean.logo};
    };
    const readAppearance = async (session) => {
        const result=resolveAppearance(await readAppearanceRecord(session), await readAppearanceDefaults(session.domain.id));
        Object.assign(result.appearance, await readBranding(session.domain.id));
        return result;
    };
    const layoutId = (session) => themeId(session) + '/overview-layout';
    const readOverviewLayout = async (session) => (await call('Get', layoutId(session)))[0]?.layout === 'detailed' ? 'detailed' : 'compact';
    const priorityId = (session) => themeId(session) + '/priority-card';
    const readPriorityCard = async (session) => (await call('Get', priorityId(session)))[0]?.enabled !== false;
    const locationCardId = (session) => themeId(session) + '/location-card';
    const readLocationCard = async (session) => (await call('Get', locationCardId(session)))[0]?.enabled === true;
    const overviewCardsId = (session) => themeId(session) + '/overview-cards';
    const readOverviewCards = async (session) => {
        const stored = (await call('Get', overviewCardsId(session)))[0] || {};
        const enabled = await readLocationCard(session);
        const cards = Array.isArray(stored.cards) ? [...new Set(stored.cards.filter(id => CARD_IDS.includes(id) && (id !== 'location' || enabled)))] : [];
        // Location used to be a separate preference. Preserve existing users
        // and append it once, until they choose a different order.
        if (enabled && !cards.includes('location')) cards.push('location');
        return { overviewCards: cards, overviewCardPlacement: stored.placement === 'above' ? 'above' : 'below' };
    };
    const chartDesignId = (session,id) => themeId(session) + '/overview-chart-design/' + id;
    const readChartDesigns = async (session, ids) => {
        const entries = await Promise.all(ids.map(async id => {
            const stored = (await call('Get', chartDesignId(session,id)))[0];
            const design=stored?.design==='dots'?'line':stored?.design;
            return CHART_DESIGNS[id].includes(design) && design !== 'default' ? [id,design] : null;
        }));
        return Object.fromEntries(entries.filter(Boolean));
    };
    const chartSizeId=(session,id)=>themeId(session)+'/overview-chart-size/'+id;
    const readChartSizes=async(session,ids)=>{
        const entries=await Promise.all(ids.map(async id=>{
            const stored=(await call('Get',chartSizeId(session,id)))[0];
            return CHART_SIZES.includes(stored?.size)&&stored.size!=='auto'?[id,stored.size]:null;
        }));
        return Object.fromEntries(entries.filter(Boolean));
    };
    const readSettings = async (domain) => settingsStore.clean((await call('Get', settingsId(domain)))[0]);
    const write = (doc) => new Promise((resolve, reject) => server.db.Set(doc, (err) => err ? reject(new Error(String(err))) : resolve()));

    async function startPage(session, settings) {
        const own = (await call('Get', userId(session)))[0];
        const mine = own && (own.startPage === 'dashboard' || own.startPage === 'devices') ? own.startPage : 'default';
        return { mine, effective: mine === 'default' ? settings.startPage : mine };
    }

    // ---- requests ------------------------------------------------------------

    const requests = {
        async start(session) {
            const { mine } = await devicesFor(session);
            const settings = await readSettings(session.domain.id), tabs = tabsFor(session.user, mine), start = await startPage(session, settings);
            const overviewCards = await readOverviewCards(session);
            if (tabs.includes('overview') && tabs.includes('statistics') && overviewCards.overviewCards.includes('userActivity')) sampleActivity(session.domain.id, domainState(session.domain.id).records);
            return { tabs, ...(tabs.length ? await readAppearance(session) : { appearance: cleanAppearance() }), appearanceOnboarding: tabs.length > 0 && needsAppearanceSetup(await readAppearanceRecord(session)), overviewLayout: await readOverviewLayout(session), priorityCard: await readPriorityCard(session), locationCard: await readLocationCard(session), ...overviewCards, hostTheme: tabs.length > 0 && await readHostTheme(session), admin: isAdmin(session.user), refresh: settings.refresh, startPage: start.mine, open: tabs.length > 0 && start.effective === 'dashboard', canExport: allowed(session.user, 'export_csv') || mine.some((r) => allowed(session.user, 'export_csv', r)) };
        },

        async overview(session) {
            const { items, settings } = await evaluated(session, 'view_overview');
            const { overviewCards: selected, overviewCardPlacement } = await readOverviewCards(session);
            const hasStats = selected.some(id => id !== 'location');
            const statsItems = hasStats ? items.filter(e => allowed(session.user, 'view_statistics', e.d)) : [];
            const eligibleCharts = hasStats && (statsItems.length || allowed(session.user, 'view_statistics')) ? statisticCharts(statsItems, settings) : [];
            const places = settings.networks.length ? tally(items, 'place', ['Trusted', 'Remote']) : null;
            // Location has always required only Overview permission. Do not
            // restrict it to the Statistics subset or reveal other charts.
            const extraCharts = selected.map(id => id === 'location' ? { id, title: 'Location', rows: places || [] } : eligibleCharts.find(c => c.id === id)).filter(Boolean).map(c => c.id === 'osVersions' ? { ...c, title: 'OS versions' } : c);
            const activity = extraCharts.find(c => c.id === 'userActivity');
            if (activity) {
                sampleActivity(session.domain.id, domainState(session.domain.id).records);
                // A history response contains counts only, filtered using current
                // Overview AND Statistics device permissions for this caller.
                activity.history = activityHistory.timeline(session.domain.id, statsItems.map(e => e.d.id));
            }
            const chartDesigns=await readChartDesigns(session,extraCharts.map(c=>c.id));
            const listCharts=extraCharts.filter(c=>chartDesigns[c.id]==='list'&&LIST_CARD_IDS.includes(c.id));
            if(listCharts.length){
                const canList=tabsFor(session.user,visible(session.user,domainState(session.domain.id).records)).includes('devices');
                for(const c of listCharts)c.deviceList=chartDeviceList(c.id,statsItems,session.user,canList);
            }
            return {
                extraCharts, overviewCardPlacement, chartDesigns, chartSizes: await readChartSizes(session,extraCharts.map(c=>c.id)),
                total: items.length,
                online: items.filter((e) => e.on).length,
                offline: items.filter((e) => !e.on).length,
                attention: items.filter((e) => e.problems.length > 0).length,
                priorityChecks: checkList(settings),
                priorityRows: items.filter((e) => e.problems.length && allowed(session.user, 'view_devices', e.d)).map((e) => {
                    const p = e.problems.slice().sort((a, b) => ({critical:0,serious:1,warning:2}[severityOf[a.id]] - {critical:0,serious:1,warning:2}[severityOf[b.id]]))[0];
                    const c = CHECKS.find((x) => x.id === p.id);
                    return { id: e.d.id, name: e.d.name, on: e.on, agent: e.agent, seen: e.agent ? null : e.d.lastSeen, reported: e.d.hw?.time || null, problems: e.problems, platform: e.facets.system, check: c.id, label: c.label(settings), severity: c.severity };
                }).sort((a,b) => ({critical:0,serious:1,warning:2}[a.severity] - {critical:0,serious:1,warning:2}[b.severity]) || a.name.localeCompare(b.name)).slice(0,5),
                critical: items.filter((e) => hasSeverity(e, 'critical')).length,
                serious: items.filter((e) => hasSeverity(e, 'serious')).length,
                groups: GROUPS.map((g) => ({
                    name: g,
                    count: items.filter((e) => e.problems.some((p) => CHECKS.some((c) => c.id === p.id && c.group === g))).length,
                    applies: items.filter((e) => e.applies.some((id) => CHECKS.some((c) => c.id === id && c.group === g))).length,
                    checks: CHECKS.filter((c) => c.group === g).map((c) => ({ id: c.id, label: c.label(settings), severity: c.severity, count: items.filter((e) => e.problems.some((p) => p.id === c.id)).length, applies: items.filter((e) => e.applies.includes(c.id)).length }))
                })),
                systems: tally(items, 'system'),
                places,
                timeline: { since: tracker.since(), points: tracker.online(items.map((e) => e.d.id)) }
            };
        },

        async statistics(session) {
            const { items, settings } = await evaluated(session, 'view_statistics'), s = settings;
            return {
                total: items.length,
                charts: statisticCharts(items, s)
            };
        },

        async devices(session, command) {
            const { items, settings } = await evaluated(session, 'view_devices');
            const rows = items.map(row);
            const result = { checks: checkList(settings), severities: severityOf, rows, networks: settings.networks.length > 0 };
            // Large fleets: do not resend a table that has not changed.
            const tag = crypto.createHash('sha1').update(JSON.stringify(result)).digest('hex');
            return command.tag === tag ? { tag, unchanged: true } : Object.assign(result, { tag });
        },

        async export(session, command) {
            const { items, settings } = await evaluated(session, 'export_csv');
            const wanted = Array.isArray(command.ids) ? new Set(command.ids.filter((i) => typeof i === 'string').slice(0, 100000)) : null;
            const labels = Object.fromEntries(CHECKS.map((c) => [c.id, c.label(settings)])), day = (t) => t ? new Date(t).toISOString() : '';
            const head = ['Device', 'Group', 'Status', 'Last seen', 'User', 'Issues', 'System drive free %', 'System drive size GB', 'Last boot', 'Platform', 'OS', 'Windows build', 'IP address', 'Network', 'Location', 'Manufacturer', 'Model', 'CPU', 'RAM GB', 'BIOS', 'BIOS mode', 'Domain', 'Windows installed', 'Intel AMT', 'Added'];
            const lines = items.filter((e) => !wanted || wanted.has(e.d.id)).map((e) => {
                const d = e.d, hw = d.hw || {};
                return [d.name, e.facets.group, e.facets.on, e.on ? '' : day(d.lastSeen), e.agent ? d.users.join('; ') : '', e.problems.map((p) => `${labels[p.id]}: ${p.detail}`).join('; '), hw.disk ? hw.disk.percent : '', hw.disk ? Math.round(hw.disk.size / 1e9) : '', day(d.boot), d.system, d.os, hw.build ? `${hw.build.version}.${hw.build.revision}` : '', d.address, e.network, e.facets.place, hw.maker, hw.model, hw.cpu, hw.ram ? Math.round(hw.ram / 1073741824) : '', hw.bios, hw.biosMode, hw.domain, hw.installed, d.amt, day(d.added)].map(csvCell).join(',');
            });
            log(`${session.user.name || session.user._id} exported ${lines.length} devices.`);
            return { name: `devices-${new Date(now()).toISOString().slice(0, 10)}.csv`, csv: '\ufeff' + [head.map(csvCell).join(','), ...lines].join('\r\n') + '\r\n' };
        },

        async settings(session) {
            const settings = await readSettings(session.domain.id), start = await startPage(session, settings);
            const out = { startPage: start.mine, effectiveStartPage: start.effective, ...await readAppearance(session), overviewLayout: await readOverviewLayout(session), priorityCard: await readPriorityCard(session), locationCard: await readLocationCard(session), ...await readOverviewCards(session), hostTheme: await readHostTheme(session), admin: isAdmin(session.user) };
            const { mine }=await devicesFor(session),tabs=tabsFor(session.user,mine);
            if(tabs.includes('overview')){const ids=tabs.includes('statistics')?CARD_IDS:['location'];out.chartDesigns=await readChartDesigns(session,ids);out.chartSizes=await readChartSizes(session,ids);}
            if (!out.admin) return out;
            out.loginBackground = loginBackground.status(session);
            const records = (await load(session.domain.id)).records;
            const count = { office: 0, outside: 0, unknown: 0 };
            for (const r of records) { const n = locate(r.address, settings.networks); count[!r.address ? 'unknown' : n && n.office ? 'office' : 'outside']++; }
            return Object.assign(out, { settings, limits: settingsStore.LIMITS, count });
        },

        async saveSettings(session, command) {
            if (!isAdmin(session.user)) throw new UserError('Only full administrators can change these settings.');
            const settings = settingsStore.validate(command.settings);
            await write(Object.assign({ _id: settingsId(session.domain.id), type: `${PLUGIN}settings`, domain: session.domain.id }, settings));
            log(`${session.user.name || session.user._id} changed the settings.`);
            return requests.settings(session);
        },

        async loginBackgroundStart(session, command) { return loginBackground.begin(session, command); },
        async loginBackgroundChunk(session, command) { return loginBackground.chunk(session, command); },
        async loginBackgroundFinish(session, command) { return loginBackground.finish(session, command); },
        async loginBackgroundReset(session, command) { return loginBackground.reset(session, command); },
        async loginHeadingSave(session, command) { return loginBackground.saveHeading(session, command); },
        async loginSubtitleSave(session, command) { return loginBackground.saveSubtitle(session, command); },

        async saveHostTheme(session, command) {
            if (command.enabled !== true) throw new UserError('The theme follows the plugin. An administrator can disable the plugin to restore MeshCentral.');
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).length) throw new UserError('Dashboard access is required.');
            return { hostTheme: true };
        },

        async saveAppearance(session, command) {
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).length) throw new UserError('Dashboard access is required.');
            const submitted=command.appearance;
            const brand=await readBranding(session.domain.id);
            if (submitted && ['name','logo'].some(k => Object.hasOwn(submitted,k) && submitted[k] !== brand[k])) throw new UserError('Display name and logo are managed by the server administrator.');
            const appearance = validateAppearance(submitted);
            delete appearance.name;delete appearance.logo;
            const record = await readAppearanceRecord(session);
            // Preserve the other mode's Default accent, but do not carry custom
            // tokens into curated theme families or legacy independent palettes.
            const keepDefault=appearance.family==='default' && record?.family==='default' && record.inherit!==true;
            const profiles = keepDefault ? resolveAppearance(record,await readAppearanceDefaults(session.domain.id)).appearanceProfiles :
                familyProfiles(appearance.family) || (record && !record.inherit ? { ...record.profiles, [record.mode || 'dark']: { background: record.background, accent: record.accent } } : {});
            profiles[appearance.mode] = { background: appearance.background, accent: appearance.accent, ...(appearance.customAccent?{customAccent:appearance.customAccent}:{}) };
            await write({ _id: appearanceId(session), type: PLUGIN + 'appearance', domain: session.domain.id, ...appearance, profiles });
            return readAppearance(session);
        },
        async saveAppearanceMode(session, command) {
            if (!['dark','light'].includes(command.mode)) throw new UserError('Choose Light or Dark.');
            const {mine}=await devicesFor(session);
            if (!tabsFor(session.user,mine).length) throw new UserError('Dashboard access is required.');
            const current=await readAppearance(session), profiles=current.appearanceProfiles, pending=needsAppearanceSetup(await readAppearanceRecord(session));
            await write({_id:appearanceId(session),type:PLUGIN+'appearance',domain:session.domain.id,mode:command.mode,...(current.appearance.family?{family:current.appearance.family}:{}),...profiles[command.mode],profiles,...(pending?{onboardingPending:true}:{})});
            return readAppearance(session);
        },
        async saveServerBranding(session, command) {
            if (!isAdmin(session.user)) throw new UserError('Only full administrators can set server branding.');
            if (!command.branding || typeof command.branding.name !== 'string' || typeof command.branding.logo !== 'string') throw new UserError('Choose valid server branding.');
            const brand=validateAppearance({name:command.branding.name,logo:command.branding.logo});
            await write({_id:brandingId(session.domain.id),type:PLUGIN+'branding',domain:session.domain.id,name:brand.name,logo:brand.logo});
            return readAppearance(session);
        },
        async deferAppearanceSetup(session) {
            const {mine}=await devicesFor(session);
            if (!tabsFor(session.user,mine).length) throw new UserError('Dashboard access is required.');
            const record=await readAppearanceRecord(session);
            if (record?.onboardingPending===true) {
                const next={...record};delete next.onboardingPending;await write(next);
            } else if(!record) {
                await write({_id:appearanceId(session),type:PLUGIN+'appearance',domain:session.domain.id,inherit:true});
            }
            return readAppearance(session);
        },

        async resetAppearance(session) {
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).length) throw new UserError('Dashboard access is required.');
            await write({ _id: appearanceId(session), type: PLUGIN + 'appearance', domain: session.domain.id, inherit: true });
            return readAppearance(session);
        },
        async saveAppearanceDefaults(session, command) {
            if (!isAdmin(session.user)) throw new UserError('Only full administrators can set appearance defaults.');
            const defaults=validateDefaults(command.defaults);
            await loginBackground.saveDefaultAppearance(session,{mode:defaults.mode,...(defaults.family?{family:defaults.family}:{}),...defaults[defaults.mode]});
            await write({ _id: appearanceDefaultsId(session.domain.id), type: PLUGIN + 'appearanceDefaults', domain: session.domain.id, ...defaults });
            return readAppearance(session);
        },

        async saveOverviewLayout(session, command) {
            if (!['compact', 'detailed'].includes(command.layout)) throw new UserError('Unknown Overview layout.');
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).includes('overview')) throw new UserError('Dashboard Overview access is required.');
            await write({ _id: layoutId(session), type: PLUGIN + 'overviewLayout', domain: session.domain.id, layout: command.layout });
            return { overviewLayout: command.layout };
        },

        async savePriorityCard(session, command) {
            if (typeof command.enabled !== 'boolean') throw new UserError('Choose whether to show Priority Issues.');
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).includes('overview')) throw new UserError('Dashboard Overview access is required.');
            await write({ _id: priorityId(session), type: PLUGIN + 'priorityCard', domain: session.domain.id, enabled: command.enabled });
            return { priorityCard: command.enabled };
        },

        async saveLocationCard(session, command) {
            if (typeof command.enabled !== 'boolean') throw new UserError('Choose whether to show Location.');
            const { mine } = await devicesFor(session);
            if (!tabsFor(session.user, mine).includes('overview')) throw new UserError('Dashboard Overview access is required.');
            if(!command.enabled){
                const old=await readOverviewCards(session);
                if(old.overviewCards.includes('location'))await write({_id:overviewCardsId(session),type:PLUGIN+'overviewCards',domain:session.domain.id,cards:old.overviewCards.filter(id=>id!=='location'),placement:old.overviewCardPlacement});
            }
            await write({ _id: locationCardId(session), type: PLUGIN + 'locationCard', domain: session.domain.id, enabled: command.enabled });
            return { locationCard: command.enabled };
        },

        async saveOverviewCards(session, command) {
            const cards = command.cards;
            if (!Array.isArray(cards)) throw new UserError('Choose valid Overview cards.');
            if (new Set(cards).size !== cards.length || cards.some(id => BUILT_IN_CARD_IDS.includes(id))) throw new UserError('Already added: each Overview card can only appear once.');
            if (cards.length > CARD_IDS.length || cards.some(id => !CARD_IDS.includes(id))) throw new UserError('Choose valid Overview cards.');
            const { mine } = await devicesFor(session);
            const tabs = tabsFor(session.user, mine);
            if (!tabs.includes('overview') || (!tabs.includes('statistics') && cards.some(id => id !== 'location'))) throw new UserError('Overview and Statistics access are required for those cards.');
            const previous = await readOverviewCards(session);
            const placement = command.placement === undefined ? previous.overviewCardPlacement : command.placement;
            if (!['above','below'].includes(placement)) throw new UserError('Choose above or below Priority Issues.');
            const designs=command.designs,sizes=command.sizes;
            if(designs!==undefined&&(designs===null||typeof designs!=='object'||Array.isArray(designs)||Object.entries(designs).some(([id,design])=>!cards.includes(id)||!CHART_DESIGNS[id].includes(design))))throw new UserError('Choose valid designs for enabled Overview cards.');
            if(designs&&Object.values(designs).includes('list')&&!tabs.includes('devices'))throw new UserError('Device-list access is required.');
            if(sizes!==undefined&&(sizes===null||typeof sizes!=='object'||Array.isArray(sizes)||Object.entries(sizes).some(([id,size])=>!cards.includes(id)||!CHART_SIZES.includes(size))))throw new UserError('Choose valid sizes for enabled Overview cards.');
            // An Overview-only user may change Location without deleting
            // their previously saved Statistics cards if access was revoked.
            const hasLocation=cards.includes('location');
            const chosen=tabs.includes('statistics')?cards.slice():previous.overviewCards.filter(id=>id!=='location'||hasLocation);
            if(hasLocation&&!chosen.includes('location'))chosen.push('location');
            await write({ _id: overviewCardsId(session), type: PLUGIN + 'overviewCards', domain: session.domain.id, cards: chosen, placement });
            if (hasLocation !== await readLocationCard(session)) await write({ _id: locationCardId(session), type: PLUGIN+'locationCard', domain: session.domain.id, enabled: hasLocation });
            for(const [id,design] of Object.entries(designs||{}))await write({_id:chartDesignId(session,id),type:PLUGIN+'overviewChartDesign',domain:session.domain.id,design});
            for(const [id,size] of Object.entries(sizes||{}))await write({_id:chartSizeId(session,id),type:PLUGIN+'overviewChartSize',domain:session.domain.id,size});
            if (cards.includes('userActivity')) sampleActivity(session.domain.id, domainState(session.domain.id).records);
            return { overviewCards: chosen, overviewCardPlacement: placement };
        },

        async saveOverviewChartDesign(session, command) {
            const { id, design } = command;
            if (typeof id !== 'string' || !Object.hasOwn(CHART_DESIGNS,id) || !CHART_DESIGNS[id].includes(design)) throw new UserError('Choose a valid chart design.');
            const { mine } = await devicesFor(session), tabs = tabsFor(session.user,mine);
            if (!tabs.includes('overview')) throw new UserError('Dashboard Overview access is required.');
            if (design==='list'&&!tabs.includes('devices'))throw new UserError('Device-list access is required.');
            if (CARD_IDS.includes(id) && ((id!=='location'&&!tabs.includes('statistics')) || !(await readOverviewCards(session)).overviewCards.includes(id))) throw new UserError('Add this chart to Overview first.');
            await write({ _id:chartDesignId(session,id),type:PLUGIN+'overviewChartDesign',domain:session.domain.id,design });
            return { id,design };
        },

        async saveStartPage(session, command) {
            if (!['default', 'dashboard', 'devices'].includes(command.startPage)) throw new UserError('Unknown start page.');
            await write({ _id: userId(session), type: `${PLUGIN}user`, domain: session.domain.id, startPage: command.startPage });
            return requests.start(session);
        }
    };

    const checkList = (settings) => CHECKS.map((c) => ({ id: c.id, group: c.group, severity: c.severity, label: c.label(settings), means: c.means, action: c.action }));

    function row(e) {
        const d = e.d, hw = d.hw || {};
        return {
            id: d.id, name: d.name, on: e.on, agent: e.agent, seen: e.agent ? null : d.lastSeen, users: e.agent ? d.users.join(', ') : '', problems: e.problems, checksReported:e.applies.length>0,
            disk: hw.disk ? hw.disk.percent : null, boot: d.boot, os: d.osName, address: d.address, reported: hw.time || null, facets: e.facets,
            build: hw.build ? `${hw.build.version}.${hw.build.revision}` : null, maker: hw.maker || null, model: hw.model || null, ram: hw.ram ? Math.round(hw.ram / 1073741824) : null, cpu: hw.cpu || null,
            bios: hw.bios || null, biosMode: hw.biosMode || null, installed: hw.installed || null, domain: hw.domain || null, amt: d.amt, network: e.network, added: d.added,
            battery: e.battery ? e.battery.level : null, sessions: e.sessions.join(', ')
        };
    }

    // ---- live events and lifecycle ----------------------------------------------

    const target = {
        HandleEvent(source, event) {
            if (!isActive()) { server.RemoveAllEventDispatch(target); return; }
            if (!event || typeof event.nodeid !== 'string') return;
            const domain = domains.get(event.nodeid.split('/')[1]);
            if (event.action === 'nodeconnect') tracker.add(event.nodeid, now(), (event.conn & 1) !== 0);
            else if (event.action === 'sysinfohash' && domain) domain.changed.add(event.nodeid);
        }
    };

    const TRACKER_ID = `${PLUGIN}//tracker`;
    async function backfill() {
        const file = server.db.powerfile, from = new Date(now() - WINDOW - 3600000);
        if (file && typeof file.find === 'function') { // NeDB and MongoDB: read one day only
            const records = await new Promise((resolve, reject) => {
                const done = (err, docs) => err ? reject(err) : resolve(docs || []), query = { time: { $gte: from } };
                const cursor = server.db.databaseType === 1 ? file.find(query, done) : file.find(query);
                if (server.db.databaseType !== 1 && cursor && typeof cursor.toArray === 'function') { const p = cursor.toArray(done); if (p && typeof p.catch === 'function') p.then((docs) => resolve(docs || []), reject); }
            });
            tracker.replay(records.sort((a, b) => new Date(a.time) - new Date(b.time)), processStart);
        } else { // SQL databases: use the list saved by the previous run
            tracker.load(((await call('Get', TRACKER_ID))[0] || {}).data, processStart);
        }
        // The current state always comes from MeshCentral itself.
        for (const id of Object.keys(server.connectivityByNode || {})) if (server.connectivityByNode[id].connectivity & 1) tracker.add(id, now(), true);
    }

    function start() {
        server.AddEventDispatch(['*'], target);
        backfill().catch((error) => log(`Could not read the power history: ${error.message || error}`));
        timer = setInterval(() => {
            if (!isActive()) { stop(); return; }
            tracker.prune();activityHistory.prune();
            for (const domain of activityHistory.domains()) sampleActivityDomain(domain);
            if (!server.db.powerfile && ++saveCounter % 5 === 0) write({ _id: TRACKER_ID, type: `${PLUGIN}tracker`, domain: '', data: tracker.save() }).catch((error) => log(`Could not save the online history: ${error.message}`));
        }, 60000);
        if (timer.unref) timer.unref();
    }

    function stop() { clearInterval(timer); loginBackground.stop(); server.RemoveAllEventDispatch(target); }

    async function handle(command, session) {
        const name = String(command.pluginaction || '');
        if (!Object.prototype.hasOwnProperty.call(requests, name)) throw new UserError('Unknown request.');
        return requests[name](session, command);
    }

    // Any signed-in user can open the page address, so check here too.
    async function mayOpen(user, domain) { return tabsFor(user, visible(user, (await load(domain)).records)).length > 0; }

    return { start, stop, handle, mayOpen, tracker, backfill, target };
}

module.exports = { createService, PLUGIN, PERMISSIONS };
