'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createService } = require('../lib/service');
const { windows, mac, linux, fakeServer, session, admin, GB, DAY, ADMIN } = require('./helpers');

const make = (devices, options = {}) => { const f = fakeServer(devices, options); return Object.assign(f, { service: createService({ pluginHandler: f.handler, log() {}, isActive: () => options.active !== false, now: options.now }) }); };
const ask = (s, action, user = admin, extra = {}) => s.service.handle({ pluginaction: action, ...extra }, session(user));
const problems = async (d, others = []) => { const s = make([d, ...others]); const r = await ask(s, 'devices'); const row = r.rows.find((x) => x.id === d.node._id); return Object.fromEntries(row.problems.map((p) => [p.id, p.detail])); };
const volume = (free) => ({ windows: { osinfo: { SystemDrive: 'C:' }, volumes: { C: { size: 500 * GB, sizeremaining: free * GB } } } });

test('a healthy Windows, Mac and Linux device have no problems', async () => {
    const l = linux('l'); l.node.lastbootuptime = Date.now() - DAY; l.info.hardware.linux.volumes[1].available = '100000000';
    for (const d of [windows('w'), mac('m'), l]) assert.deepEqual(await problems(d), {}, d.node.name);
});

test('each problem is found and says exactly what is wrong', async () => {
    const node = (n) => windows('w', { node: n });
    assert.match((await problems(windows('w', { hardware: volume(20) }))).diskCritical, /^20 GB left of 500 GB \(4%\)$/);
    assert.match((await problems(windows('w', { hardware: volume(45) }))).diskSerious, /9%/);
    assert.match((await problems(windows('w', { hardware: { windows: { drives: [{ Model: 'WD', Size: 1e12, Status: 'Pred Fail' }] } } }))).drive, /WD, 1000 GB, status "Pred Fail"/);
    assert.ok((await problems(node({ defender: { RealTimeProtection: false, TamperProtected: false } }))).realtime);
    assert.match((await problems(node({ av: [{ product: 'Windows Defender', enabled: false, updated: true }] }))).antivirus, /turned off/);
    assert.match((await problems(node({ av: [{ product: 'Windows Defender', enabled: true, updated: false }] }))).antivirus, /out of date/);
    assert.ok((await problems(node({ wsc: { antiVirus: 'OK', firewall: 'PROBLEM' } }))).firewall);
    assert.match((await problems(node({ pr: ['Windows Update', 'File Rename'] }))).restart, /: Windows Update$/);
    assert.match((await problems(node({ lastbootuptime: Date.now() - 45.5 * DAY }))).uptime, /45 days/);
    assert.ok((await problems(windows('w', { info: null }))).noHardware);
});

test('another active antivirus means Defender being off is not a problem', async () => {
    const p = await problems(windows('w', { node: { defender: { RealTimeProtection: false, TamperProtected: false }, av: [{ product: 'Windows Defender', enabled: false }, { product: 'ESET', enabled: true, updated: true }] } }));
    assert.deepEqual(p, {});
});

test('updates and agents are compared inside the same Windows version and agent type', async () => {
    const at = (id, rev) => { const d = windows(id); d.info.hardware.windows.osinfo.BuildRevision = rev; return d; };
    const old = at('old', '10.0.26200.8000'), one = at('one', '10.0.26200.9000'), top = at('top', '10.0.26200.10000'), other = at('other', '10.0.22631.1');
    assert.match((await problems(old, [one, top, other])).behind, /26200\.8000.*26200\.10000/);
    assert.equal((await problems(one, [old, top, other])).behind, undefined);
    assert.equal((await problems(other, [old, one, top])).behind, undefined);
    const aged = windows('aged', { hardware: { agentvers: { commitDate: '2025-03-06T00:00:00Z' } } });
    assert.match((await problems(aged, [windows('n')])).agentOld, /Mar 2025.*Feb 2026/);
    assert.equal((await problems(linux('l'), [mac('m')])).agentOld, undefined, 'different agent types are not compared');
});

test('small revisions of one update and rare previews do not make devices outdated', async () => {
    const at = (id, rev) => { const d = windows(id); d.info.hardware.windows.osinfo.BuildRevision = `10.0.26200.${rev}`; return d; };
    const fleet = [...Array(40)].map((_, i) => at(`n${i}`, [10253, 10251, 10248][i % 3])).concat([...Array(40)].map((_, i) => at(`m${i}`, 9974)), [at('preview', 10800), at('odd', 10075), at('old', 9000)]);
    const s = make(fleet), chart = (await ask(s, 'statistics')).charts.find((c) => c.title === 'Windows patch level').rows.map((r) => r.count);
    assert.deepEqual(chart, [41, 41, 1]);
});

test('offline devices: last seen and uptime use the last contact', async () => {
    const d = windows('w', { node: { lastbootuptime: Date.now() - 41 * DAY } }); d.on = false; d.last = Date.now() - 40 * DAY;
    const p = await problems(d);
    assert.match(p.gone, /40 days ago/); assert.equal(p.uptime, undefined);
});

test('online means the same as in My Devices: any connection, not only the agent', async () => {
    const amt = windows('amt', { node: { lastbootuptime: Date.now() - 90 * DAY } }); amt.conn = 4; amt.last = Date.now() - 40 * DAY;
    const off = windows('off'); off.on = false;
    const s = make([windows('w'), amt, off]), o = await ask(s, 'overview'), row = (await ask(s, 'devices')).rows.find((r) => r.id === 'node//amt');
    assert.equal(o.online, 2); assert.equal(o.offline, 1);
    assert.equal(row.on, true); assert.equal(row.agent, false); assert.equal(row.users, ''); assert.equal(row.facets.on, 'Online');
    assert.ok(row.problems.some((p) => p.id === 'gone')); // the agent itself has been away for 40 days
});

test('Mac and Linux are "not reported" for Windows-only checks, never OK', async () => {
    const r = await ask(make([windows('w'), mac('m'), linux('l')]), 'overview');
    const check = (id) => r.groups.flatMap((g) => g.checks).find((c) => c.id === id);
    for (const id of ['realtime', 'antivirus', 'firewall', 'tamper', 'behind', 'restart', 'drive']) assert.equal(check(id).applies, 1, id);
    for (const id of ['diskCritical', 'uptime', 'agentOld', 'noHardware']) assert.equal(check(id).applies, 3, id);
    assert.deepEqual(r.systems.map((s) => s.label).sort(), ['Linux', 'Windows', 'macOS']);
    assert.equal(r.total, 3); assert.equal(r.online, 3);
});

test('an empty server works', async () => {
    const s = make([]);
    const r = await ask(s, 'overview');
    assert.equal(r.total, 0); assert.equal(r.places, null);
    for (const a of ['statistics', 'devices', 'settings', 'start']) await ask(s, a);
});

test('location follows the settings and is null until they are set', async () => {
    const s = make([windows('w'), mac('m'), linux('l')]);
    assert.equal((await ask(s, 'devices')).rows[0].facets.place, null);
    const { settings } = await ask(s, 'settings');
    settings.networks = [{ name: 'HQ', range: '192.0.2.0/24', office: true }, { name: 'Lab', range: '198.51.100.0/24', office: true }];
    const saved = await ask(s, 'saveSettings', admin, { settings });
    assert.deepEqual(saved.count, { office: 2, outside: 1, unknown: 0 });
    assert.deepEqual((await ask(s, 'overview')).places.map((p) => [p.label, p.count]), [['Trusted', 2], ['Remote', 1]]);
});

test('every number on Overview and Statistics matches the devices behind it', async () => {
    const bad = windows('bad', { hardware: volume(10), node: { users: [], defender: { RealTimeProtection: false, TamperProtected: false } } }), off = windows('off'); off.on = false; off.last = Date.now() - 50 * DAY;
    const s = make([windows('w'), bad, off, mac('m'), linux('l')], { agents: { 'node//w': { sessions: { kvm: { 'user//x': 1 }, battery: { state: 'dc', level: 12 } } } } });
    const rows = (await ask(s, 'devices')).rows, o = await ask(s, 'overview'), st = await ask(s, 'statistics');
    const n = (f) => rows.filter(f).length, facet = (r) => { const i = r.filter.indexOf(':'); return n((x) => x.facets[r.filter.slice(0, i)] === r.filter.slice(i + 1)); };
    assert.equal(o.attention, n((r) => r.problems.length > 0));
    assert(o.priorityRows.length <= 5);
    assert.equal(new Set(o.priorityRows.map((r) => r.id)).size, o.priorityRows.length);
    for (const r of o.priorityRows) {
        const device = rows.find(x => x.id === r.id);
        assert(device && device.problems.some(p => p.id === r.check));
        assert.deepEqual(r.problems, device.problems);
        for (const key of ['agent', 'seen', 'reported']) assert.equal(r[key], device[key]);
        for (const problem of r.problems) {
            const check = o.priorityChecks.find(c => c.id === problem.id);
            assert(check && check.label && check.means && check.action);
        }
    }
    for (const g of o.groups) assert.equal(g.count, n((r) => r.problems.some((p) => g.checks.some((c) => c.id === p.id))), g.name);
    for (const c of o.groups.flatMap((g) => g.checks)) assert.equal(c.count, n((r) => r.problems.some((p) => p.id === c.id)), c.id);
    for (const r of [...o.systems, ...st.charts.flatMap((c) => c.rows)].filter((r) => r.filter)) assert.equal(r.count, facet(r), r.filter);
    assert.equal(st.charts[1].rows[0].count, 1); assert.equal(st.charts[1].rows[1].count, 1);
});

test('users only ever see their own devices', async () => {
    const all = [windows('w'), windows('w2'), linux('l')], s = make(all, { denied: [] });
    const group = { _id: 'user//g', domain: '', links: { 'mesh//b': { rights: 0x100008 } } };
    const single = { _id: 'user//s', domain: '', links: { 'node//w2': { rights: 0x100008 } } }, none = { _id: 'user//n', domain: '' };
    assert.deepEqual((await ask(s, 'devices', group)).rows.map((r) => r.id), ['node//l']);
    assert.deepEqual((await ask(s, 'devices', single)).rows.map((r) => r.id), ['node//w2']);
    assert.equal((await ask(s, 'overview', none)).total, 0);
    assert.equal((await ask(s, 'export', group)).csv.includes('W2'), false);
    s.parent.webserver.userGroups['ugrp//t'] = { links: { 'node//w': { rights: 8 } } };
    assert.deepEqual((await ask(s, 'devices', { _id: 'user//u', domain: '', links: { 'ugrp//t': { rights: 1 } } })).rows.map((r) => r.id), ['node//w']);
});

test('hardware details need MeshCentral\'s own device details right', async () => {
    const s = make([windows('w', { hardware: volume(1) })]), user = { _id: 'user//g', domain: '', links: { 'mesh//a': { rights: 8 } } };
    const row = (await ask(s, 'devices', user)).rows[0];
    assert.equal(row.disk, null); assert.equal(row.cpu, null); assert.deepEqual(row.problems, []);
});

test('plugin permissions are enforced by the server, per tab, group and device', async () => {
    const user = { _id: 'user//g', domain: '', links: { 'mesh//a': { rights: ADMIN }, 'mesh//b': { rights: ADMIN } } };
    const s = make([windows('w'), linux('l')]);
    await assert.rejects(ask(s, 'export', user), { userError: true });
    const start = await ask(s, 'start', user);
    assert.deepEqual(start.tabs, ['overview', 'statistics', 'devices']); assert.equal(start.canExport, false); assert.equal(start.admin, false);
    const scoped = make([windows('w'), linux('l')], { permission: (u, key, node, mesh) => key === 'view_devices' && mesh === 'mesh//b' });
    assert.deepEqual((await ask(scoped, 'start', user)).tabs, ['devices']);
    assert.deepEqual((await ask(scoped, 'devices', user)).rows.map((r) => r.id), ['node//l']);
    await assert.rejects(ask(scoped, 'overview', user), { userError: true });
    const blocked = make([windows('w')], { permission: () => false });
    assert.equal(await blocked.service.mayOpen(user, ''), false); assert.equal(await blocked.service.mayOpen(admin, ''), true);
});

test('only a full administrator can read or change server settings', async () => {
    const s = make([windows('w')]), user = { _id: 'user//g', domain: '', siteadmin: 0xFF, links: { 'mesh//a': { rights: ADMIN } } };
    assert.deepEqual(await ask(s, 'settings', user), { startPage: 'default', effectiveStartPage: 'dashboard', appearance: { mode:'dark', family:'default', accent: 'blue', background: 'black', logo: '', name: '' }, appearanceDefaults:{mode:'dark',dark:{background:'black',accent:'blue'},light:{background:'white',accent:'gray'}}, appearanceProfiles:{dark:{background:'black',accent:'blue'},light:{background:'white',accent:'gray'}}, overviewLayout: 'compact', priorityCard: true, locationCard: false, overviewCards: [], overviewCardPlacement: 'below', hostTheme: true, admin: false, chartDesigns: {}, chartSizes: {} });
    await assert.rejects(ask(s, 'saveSettings', user, { settings: (await ask(s, 'settings')).settings }), { userError: true });
    for (const name of ['constructor', '__proto__', 'nope', '']) await assert.rejects(ask(s, name), { userError: true });
});

test('start page: server default, own choice, and never without access', async () => {
    const s = make([windows('w')]), user = { _id: 'user//g', domain: '', links: { 'mesh//a': { rights: ADMIN } } };
    assert.equal((await ask(s, 'start', user)).open, true, 'new installs default to Dashboard');
    const serverDefault = (await ask(s, 'settings')).settings; serverDefault.startPage = 'devices'; await ask(s, 'saveSettings', admin, { settings: serverDefault });
    assert.equal((await ask(s, 'start', user)).open, false, 'stored server choices remain respected');
    const { settings } = await ask(s, 'settings'); settings.startPage = 'dashboard'; await ask(s, 'saveSettings', admin, { settings });
    assert.equal((await ask(s, 'start', user)).open, true);
    assert.equal((await ask(s, 'settings', user)).effectiveStartPage, 'dashboard', 'inherited server default remains visible');
    await ask(s, 'saveStartPage', user, { startPage: 'devices' });
    assert.equal((await ask(s, 'start', user)).open, false); assert.equal((await ask(s, 'start')).open, true);
    assert.equal((await ask(s, 'settings', user)).effectiveStartPage, 'devices');
    await ask(s, 'saveStartPage', user, { startPage: 'default' });
    assert.equal((await ask(s, 'settings', user)).effectiveStartPage, 'dashboard', 'legacy clients may still inherit');
    await assert.rejects(ask(s, 'saveStartPage', user, { startPage: 'evil' }), { userError: true });
});

test('host appearance follows the enabled plugin and ignores outdated account opt-outs', async () => {
    const user = { ...admin, _id: 'user//viewer', siteadmin: 0 };
    const s = make([windows('w')]);
    assert.equal((await ask(s, 'start', user)).hostTheme, true);
    await ask(s, 'saveStartPage', user, { startPage: 'devices' });
    assert.deepEqual(await ask(s, 'saveHostTheme', user, { enabled: true }), { hostTheme: true });
    assert.equal((await ask(s, 'settings', user)).hostTheme, true);
    assert.equal((await ask(s, 'settings', user)).startPage, 'devices');
    assert.equal((await ask(s, 'start', admin)).hostTheme, true);
    await ask(s, 'saveStartPage', user, { startPage: 'dashboard' });
    assert.equal((await ask(s, 'start', user)).hostTheme, true);
    await assert.rejects(ask(s, 'saveHostTheme', user, { enabled: 'true' }), { userError: true });
    s.docs.set('meshcentralnewlook//theme/user//viewer',{enabled:false});
    await assert.rejects(ask(s, 'saveHostTheme', user, { enabled: false }), { userError: true });
    assert.equal((await ask(s, 'start', user)).hostTheme, true);
    assert.equal((await ask(s, 'start', admin)).hostTheme, true);
    const blocked = make([windows('w')], { permission: () => false });
    await assert.rejects(ask(blocked, 'saveHostTheme', user, { enabled: true }), { userError: true });
});

test('overview layout is compact by default, per-user and permission checked', async () => {
    const user = { ...admin, _id: 'user//layout-viewer', siteadmin: 0 };
    const s = make([windows('w')]);
    assert.equal((await ask(s, 'start', user)).overviewLayout, 'compact');
    assert.deepEqual(await ask(s, 'saveOverviewLayout', user, { layout: 'detailed' }), { overviewLayout: 'detailed' });
    assert.equal((await ask(s, 'settings', user)).overviewLayout, 'detailed');
    assert.equal((await ask(s, 'start', admin)).overviewLayout, 'compact');
    await assert.rejects(ask(s, 'saveOverviewLayout', user, { layout: 'bad' }), { userError: true });
    await assert.rejects(ask(make([windows('w')], { permission: () => false }), 'saveOverviewLayout', user, { layout: 'compact' }), { userError: true });
});

test('priority card is default-on and per-user with validated permissions', async () => {
    const user = { ...admin, _id: 'user//priority-viewer', siteadmin: 0 };
    const s = make([windows('w')]);
    assert.equal((await ask(s, 'start', user)).priorityCard, true);
    assert.deepEqual(await ask(s, 'savePriorityCard', user, { enabled: false }), { priorityCard: false });
    assert.equal((await ask(s, 'settings', user)).priorityCard, false);
    assert.equal((await ask(s, 'start', admin)).priorityCard, true);
    assert.equal((await ask(s, 'start', user)).locationCard, false);
    assert.deepEqual(await ask(s, 'saveLocationCard', user, { enabled: true }), { locationCard: true });
    assert.equal((await ask(s, 'settings', user)).locationCard, true);
    assert.equal((await ask(s, 'start', admin)).locationCard, false);
    await assert.rejects(ask(s, 'savePriorityCard', user, { enabled: 'yes' }), { userError: true });
    await assert.rejects(ask(make([windows('w')], { permission: () => false }), 'savePriorityCard', user, { enabled: true }), { userError: true });
});

test('overview priority rows honor device-list permission', async () => {
    const user = {...admin, _id:'user//overview-only', siteadmin:0};
    const s = make([windows('bad', { hardware: volume(1) })], {permission:(u,key)=>key==='view_overview'});
    const o = await ask(s,'overview',user);
    assert.equal(o.priorityRows.length,0);
});

test('no response ever contains a BitLocker recovery key', async () => {
    const s = make([windows('w'), windows('x', { hardware: volume(1) })], { denied: [] });
    for (const a of ['start', 'overview', 'statistics', 'devices', 'settings', 'export']) assert.equal(JSON.stringify(await ask(s, a)).includes('fixture-only-'), false, a);
});

test('hardware is read once, then only for devices that changed', async () => {
    let t = Date.now(); const s = make([windows('w'), windows('x')], { now: () => t }); s.service.start();
    await ask(s, 'overview'); t += 20000;
    s.docs.get('sinode//w').hardware.windows.volumes.C.sizeremaining = GB;
    s.listeners[0].HandleEvent(null, { action: 'sysinfohash', nodeid: 'node//w' });
    const r = await ask(s, 'overview');
    assert.equal(r.critical, 1); assert.equal(s.calls.filter((c) => c[1] === 'sysinfo').length, 1);
    s.service.stop(); assert.equal(s.listeners.length, 0);
});

test('unchanged device tables are not sent again', async () => {
    const t = Date.now(), s = make([windows('w')], { now: () => t }), first = await ask(s, 'devices');
    assert.deepEqual(await ask(s, 'devices', admin, { tag: first.tag }), { tag: first.tag, unchanged: true });
});

test('a replaced plugin instance stops listening', () => {
    const s = make([windows('w')], { active: false }); s.service.start();
    s.listeners[0].HandleEvent(null, { action: 'nodeconnect', nodeid: 'node//w', conn: 0 });
    assert.equal(s.listeners.length, 0); s.service.stop();
});

test('optional Overview charts are empty by default, per user, validated and filtered to intersecting tab permissions', async () => {
    const user = {...admin,_id:'user//custom-charts',siteadmin:0,links:{'mesh//a':{rights:ADMIN},'mesh//b':{rights:ADMIN}}};
    const s=make([windows('w'),linux('l')]);
    assert.deepEqual((await ask(s,'start',user)).overviewCards,[]);
    assert.deepEqual((await ask(s,'overview',user)).extraCharts,[]);
    assert.deepEqual(await ask(s,'saveOverviewCards',user,{cards:['groups','disk','uptime']}),{overviewCards:['groups','disk','uptime'],overviewCardPlacement:'below'});
    assert.deepEqual((await ask(s,'settings',user)).overviewCards,['groups','disk','uptime']);
    assert.deepEqual((await ask(s,'overview',user)).extraCharts.map(c=>c.id),['groups','disk','uptime']);
    assert.deepEqual((await ask(s,'start',admin)).overviewCards,[]);
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['bad']}),{userError:true});
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['disk','disk']}),{userError:true});
    const scoped=make([windows('w'),linux('l')],{permission:(u,key,node,mesh)=>key==='view_overview'||(key==='view_statistics'&&mesh==='mesh//a')});
    await ask(scoped,'saveOverviewCards',user,{cards:['groups']});
    const result=await ask(scoped,'overview',user);
    assert.equal(result.extraCharts[0].rows.reduce((n,r)=>n+r.count,0),1);
    const restricted=make([windows('w')],{permission:(u,key)=>key==='view_overview'});
    await assert.rejects(ask(restricted,'saveOverviewCards',user,{cards:['disk']}),{userError:true});
    await ask(s,'saveOverviewCards',user,{cards:[]});
    assert.deepEqual((await ask(s,'overview',user)).extraCharts,[]);
});

test('chosen Overview card order and placement persist per account and reject invalid placement',async()=>{
    const user={...admin,_id:'user//card-position',siteadmin:0};
    const s=make([windows('w')]);
    assert.equal((await ask(s,'start',user)).overviewCardPlacement,'below');
    const cards=['uptime','groups','disk'];
    const saved=await ask(s,'saveOverviewCards',user,{cards,placement:'above'});
    assert.deepEqual(saved,{overviewCards:cards,overviewCardPlacement:'above'});
    const overview=await ask(s,'overview',user);
    assert.deepEqual(overview.extraCharts.map(c=>c.id),cards);
    assert.equal(overview.overviewCardPlacement,'above');
    assert.equal((await ask(s,'settings',user)).overviewCardPlacement,'above');
    assert.deepEqual((await ask(s,'start',user)).overviewCards,cards);
    assert.equal((await ask(s,'start',admin)).overviewCardPlacement,'below');
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards,placement:'sideways'}),{userError:true});
    await ask(s,'saveOverviewCards',user,{cards,placement:'below'});
    assert.equal((await ask(s,'overview',user)).overviewCardPlacement,'below');
});

test('built-in Operating systems cannot be added again to Overview, but stays in Statistics', async () => {
    const s=make([windows('w'), linux('l')]);
    assert.ok((await ask(s,'statistics')).charts.some(c=>c.id==='osVersions'));
    await assert.rejects(ask(s,'saveOverviewCards',admin,{cards:['systems']}), {userError:true, message:/Already added/});
    assert.deepEqual((await ask(s,'overview')).extraCharts,[]);
    await ask(s,'saveOverviewCards',admin,{cards:['osVersions']});
    assert.equal((await ask(s,'overview')).extraCharts[0].title,'OS versions');
    assert.equal((await ask(s,'statistics')).charts.find(c=>c.id==='osVersions').title,'Operating systems');
});

test('already chosen optional card cannot be duplicated, even in persisted legacy settings', async () => {
    const s=make([windows('w')]);
    await ask(s,'saveOverviewCards',admin,{cards:['disk']});
    await assert.rejects(ask(s,'saveOverviewCards',admin,{cards:['disk','disk']}), {userError:true,message:/Already added/});
    assert.deepEqual((await ask(s,'settings')).overviewCards,['disk']);
    const record=[...s.docs.values()].find(d=>d.type==='meshcentralnewlookoverviewCards');
    assert.deepEqual(record.cards,['disk']);
    record.cards=['disk','systems','disk','groups'];
    assert.deepEqual((await ask(s,'settings')).overviewCards,['disk','groups']);
    assert.deepEqual((await ask(s,'overview')).extraCharts.map(c=>c.id),['disk','groups']);
    await ask(s,'saveOverviewCards',admin,{cards:['disk','groups']});
    assert.deepEqual(s.docs.get(record._id).cards,['disk','groups']);
});

test('Overview chart design preferences are per card and account, survive reloads, and leave Statistics unchanged', async () => {
    const user={...admin,_id:'user//chart-designs',siteadmin:0};
    const s=make([windows('w'),linux('l')]);
    const statisticsBefore=await ask(s,'statistics',user);
    await ask(s,'saveOverviewCards',user,{cards:['userActivity','makers','groups']});
    assert.deepEqual((await ask(s,'overview',user)).chartDesigns,{});
    assert.deepEqual(await ask(s,'saveOverviewChartDesign',user,{id:'userActivity',design:'donut'}),{id:'userActivity',design:'donut'});
    await Promise.all([
        ask(s,'saveOverviewChartDesign',user,{id:'makers',design:'columns'}),
        ask(s,'saveOverviewChartDesign',user,{id:'groups',design:'line'})
    ]);
    const reopened=createService({pluginHandler:s.handler,log(){},isActive:()=>true});
    assert.deepEqual((await reopened.handle({pluginaction:'overview'},session(user))).chartDesigns,{userActivity:'donut',makers:'columns',groups:'line'});
    assert.deepEqual((await ask(s,'overview',admin)).chartDesigns,{});
    assert.deepEqual(await ask(s,'statistics',user),statisticsBefore);
    await ask(s,'saveOverviewChartDesign',user,{id:'userActivity',design:'default'});
    assert.deepEqual((await ask(s,'overview',user)).chartDesigns,{makers:'columns',groups:'line'});
    await ask(s,'saveOverviewCards',user,{cards:['makers','groups']});
    await ask(s,'saveOverviewCards',user,{cards:['makers','groups','userActivity']});
    assert.deepEqual((await ask(s,'overview',user)).chartDesigns,{makers:'columns',groups:'line'});
});

test('Overview chart designs validate card identity, meaningful chart types, presence, and permission',async()=>{
    const s=make([windows('w')]), user={...admin,_id:'user//design-validate',siteadmin:0};
    await ask(s,'saveOverviewCards',user,{cards:['deviceActivity']});
    for(const [id,design] of [['__proto__','donut'],['priority','donut'],['timeline','donut'],['deviceActivity','donut'],['makers','donut'],['systems','evil']]){
        await assert.rejects(ask(s,'saveOverviewChartDesign',user,{id,design}),{userError:true});
    }
    await ask(s,'saveOverviewChartDesign',user,{id:'deviceActivity',design:'line'});
    await assert.rejects(ask(s,'saveOverviewChartDesign',user,{id:'systems',design:'bars'}),{userError:true});
    const restricted=make([windows('w')],{permission:(u,key)=>key==='view_overview'});
    await assert.rejects(ask(restricted,'saveOverviewChartDesign',user,{id:'makers',design:'columns'}),{userError:true});
    await assert.rejects(ask(restricted,'saveOverviewChartDesign',user,{id:'timeline',design:'columns'}),{userError:true});
    const noOverview=make([windows('w')],{permission:(u,key)=>key==='view_statistics'});
    await assert.rejects(ask(noOverview,'saveOverviewChartDesign',user,{id:'systems',design:'bars'}),{userError:true});
});

test('Settings exposes saved designs and atomically validates optional enable plus chosen design', async()=>{
    const s=make([windows('w')]), user={...admin,_id:'user//settings-chart-design',siteadmin:0};
    await ask(s,'saveOverviewCards',user,{cards:['makers'],designs:{makers:'donut'}});
    assert.deepEqual((await ask(s,'settings',user)).chartDesigns,{makers:'donut'});
    assert.deepEqual((await ask(s,'overview',user)).chartDesigns,{makers:'donut'});
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['makers','deviceActivity'],designs:{deviceActivity:'donut'}}),{userError:true});
    assert.deepEqual((await ask(s,'settings',user)).overviewCards,['makers']);
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['makers'],designs:{systems:'line'}}),{userError:true});
    await ask(s,'saveOverviewCards',user,{cards:['makers','deviceActivity'],designs:{deviceActivity:'line'}});
    assert.deepEqual((await ask(s,'overview',user)).chartDesigns,{makers:'donut',deviceActivity:'line'});
    const record=[...s.docs.values()].find(d=>d._id.endsWith('/overview-chart-design/deviceActivity'));
    record.design='dots';
    assert.equal((await ask(s,'settings',user)).chartDesigns.deviceActivity,'line');
    assert.equal((await ask(s,'overview',user)).chartDesigns.deviceActivity,'line');
});

test('only optional charts can be resized and preferences remain per-account',async()=>{
    const s=make([windows('w')]),u={...admin,_id:'user//size-test',siteadmin:0};
    await ask(s,'saveOverviewCards',u,{cards:['makers','groups'],sizes:{makers:'large',groups:'small'}});
    assert.deepEqual((await ask(s,'settings',u)).chartSizes,{groups:'small',makers:'large'});
    assert.deepEqual((await ask(s,'overview',u)).chartSizes,{makers:'large',groups:'small'});
    assert.deepEqual((await ask(s,'overview',admin)).chartSizes,{});
    for(const sizes of [{makers:'gigantic'},{systems:'large'},{models:'large'}])await assert.rejects(ask(s,'saveOverviewCards',u,{cards:['makers'],sizes}),{userError:true});
    await ask(s,'saveOverviewCards',u,{cards:['makers','groups'],sizes:{makers:'medium'}});
    assert.deepEqual((await ask(s,'overview',u)).chartSizes,{makers:'medium',groups:'small'});
    const old=[...s.docs.values()].find(x=>x._id.endsWith('/overview-chart-size/groups'));
    s.docs.set(old._id.replace('/overview-chart-size/groups','/overview-chart-design/systems'),{...old,design:'columns'});
    assert.equal((await ask(s,'overview',u)).chartDesigns.systems,undefined);
});

test('List design returns only permitted matching device rows and limits each card to five', async()=>{
    const devices=[...Array.from({length:7},(_,i)=>windows('disk-'+i,{hardware:volume((i+1)*10)})),linux('restricted')];
    const user={...admin,_id:'user//list-design',siteadmin:0};
    let allowDevices=true;
    const s=make(devices,{permission:(u,key,node,mesh)=>key==='view_overview'||key==='view_statistics'||(key==='view_devices'&&allowDevices&&mesh==='mesh//a')});
    await ask(s,'saveOverviewCards',user,{cards:['disk','makers'],designs:{disk:'list'}});
    const overview=await ask(s,'overview',user),disk=overview.extraCharts.find(c=>c.id==='disk');
    assert.equal(disk.deviceList.total,7);
    assert.equal(disk.deviceList.rows.length,5);
    assert.deepEqual(disk.deviceList.rows.map(r=>r.id),['node//disk-0','node//disk-1','node//disk-2','node//disk-3','node//disk-4']);
    assert.equal(disk.deviceList.rows[0].value,'2% free');
    assert.equal(disk.deviceList.rows[0].severity,'critical');
    assert.equal(disk.deviceList.rows[0].platform,'Windows');
    assert.equal(disk.deviceList.rows[0].canOpen,true);
    assert.equal(overview.extraCharts.find(c=>c.id==='makers').deviceList,undefined);
    assert.ok((await ask(s,'statistics',user)).charts.every(c=>!c.deviceList));
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['makers'],designs:{makers:'list'}}),{userError:true});
    allowDevices=false;
    const revoked=(await ask(s,'overview',user)).extraCharts.find(c=>c.id==='disk').deviceList;
    assert.deepEqual(revoked,{allowed:false,total:0,rows:[]});
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['disk'],designs:{disk:'list'}}),{userError:true});
});

test('activity, patch and uptime List designs preserve actual reported values and device scope',async()=>{
    const a=windows('a',{node:{firstconnect:Date.now()-DAY,lastbootuptime:Date.now()-40*DAY}});
    const b=windows('b');
    const l=linux('l');
    const agents={'node//a':{sessions:{kvm:{demo:1},battery:{level:20,state:'dc'}}}};
    const user={...admin,_id:'user//list-values',siteadmin:0,links:{'mesh//a':{rights:ADMIN},'mesh//b':{rights:8}}};
    const s=make([a,b,l],{agents});
    await ask(s,'saveOverviewCards',user,{cards:['deviceActivity','patch','uptime','disk'],designs:{deviceActivity:'list',patch:'list',uptime:'list',disk:'list'}});
    const charts=Object.fromEntries((await ask(s,'overview',user)).extraCharts.map(c=>[c.id,c.deviceList]));
    assert.deepEqual(charts.deviceActivity.rows.map(r=>r.id),['node//a']);
    assert.match(charts.deviceActivity.rows[0].value,/Active remote session/);
    assert.match(charts.deviceActivity.rows[0].value,/Low battery \(20%\)/);
    assert.match(charts.deviceActivity.rows[0].value,/Added in the last 7 days/);
    assert.deepEqual(charts.patch.rows.map(r=>r.platform),['Windows','Windows']);
    assert.equal(charts.patch.rows[0].value,'Latest build');
    assert.equal(charts.uptime.rows[0].id,'node//a');assert.equal(charts.uptime.rows[0].value,'40 days');
    assert.equal(charts.disk.rows.find(r=>r.id==='node//l').value,'Not reported');
    assert.equal(charts.disk.rows.find(r=>r.id==='node//l').canOpen,false);
});

test('severity tags can distinguish an unreported device from one with no reported issues',async()=>{
    const unknown={node:{_id:'node//unknown',type:'node',domain:'',meshid:'mesh//a',mtype:1,name:'Unknown inventory'},info:null,on:false};
    const s=make([windows('healthy'),unknown]);
    const result=await ask(s,'devices');
    const healthy=result.rows.find(r=>r.id==='node//healthy'),unreported=result.rows.find(r=>r.id==='node//unknown');
    assert.deepEqual(healthy.problems,[]);assert.equal(healthy.checksReported,true);
    assert.deepEqual(unreported.problems,[]);assert.equal(unreported.checksReported,false);
});

test('Location is an optional card in the same saved order, with legacy preference migration',async()=>{
    const user={...admin,_id:'user//location-picker',siteadmin:0};
    const s=make([windows('w'),linux('l')]);
    await ask(s,'saveOverviewCards',user,{cards:['groups']});
    await ask(s,'saveLocationCard',user,{enabled:true});
    assert.deepEqual((await ask(s,'settings',user)).overviewCards,['groups','location']);
    const stats=await ask(s,'statistics',user);
    await ask(s,'saveOverviewCards',user,{cards:['location','groups'],designs:{location:'columns'},sizes:{location:'large'}});
    const overview=await ask(s,'overview',user);
    assert.deepEqual(overview.extraCharts.map(c=>c.id),['location','groups']);
    assert.equal(overview.chartDesigns.location,'columns');assert.equal(overview.chartSizes.location,'large');
    assert.equal((await ask(s,'settings',user)).locationCard,true);
    assert.deepEqual(await ask(s,'statistics',user),stats);
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['location','location']}),{userError:true,message:/Already added/});
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['location'],designs:{location:'list'}}),{userError:true});
    await ask(s,'saveOverviewCards',user,{cards:['groups']});
    assert.equal((await ask(s,'start',user)).locationCard,false);
    assert.deepEqual((await ask(s,'overview',user)).extraCharts.map(c=>c.id),['groups']);
    await ask(s,'saveLocationCard',user,{enabled:true});
    assert.deepEqual((await ask(s,'start',user)).overviewCards,['groups','location']);
    await ask(s,'saveLocationCard',user,{enabled:false});
    assert.deepEqual((await ask(s,'settings',user)).overviewCards,['groups']);
    assert.equal((await ask(s,'start',admin)).locationCard,false);
});
test('Overview-only accounts can use Location but cannot add Statistics-only cards',async()=>{
    const user={...admin,_id:'user//location-overview-only',siteadmin:0};
    const s=make([windows('w')],{permission:(u,key)=>key==='view_overview'});
    await ask(s,'saveOverviewCards',user,{cards:['location'],designs:{location:'line'},sizes:{location:'small'}});
    assert.deepEqual((await ask(s,'overview',user)).extraCharts.map(c=>c.id),['location']);
    assert.equal((await ask(s,'settings',user)).chartDesigns.location,'line');
    await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['location','groups']}),{userError:true});
    await ask(s,'saveOverviewCards',user,{cards:[]});
    assert.equal((await ask(s,'settings',user)).locationCard,false);
});

test('OS versions donut is removed, legacy donut preferences fall back to Treemap',async()=>{
  const s=make([windows('w')]),user={...admin,_id:'user//os-versions-no-donut',siteadmin:0};
  await ask(s,'saveOverviewCards',user,{cards:['osVersions','patch']});
  await ask(s,'saveOverviewChartDesign',user,{id:'osVersions',design:'columns'});
  const doc=[...s.docs.values()].find(d=>d._id.endsWith('/overview-chart-design/osVersions'));
  doc.design='donut';
  assert.equal((await ask(s,'settings',user)).chartDesigns.osVersions,undefined);
  assert.equal((await ask(s,'overview',user)).chartDesigns.osVersions,undefined);
  await assert.rejects(ask(s,'saveOverviewChartDesign',user,{id:'osVersions',design:'donut'}),{userError:true});
  await assert.rejects(ask(s,'saveOverviewCards',user,{cards:['osVersions'],designs:{osVersions:'donut'}}),{userError:true});
  await ask(s,'saveOverviewChartDesign',user,{id:'patch',design:'donut'});
  assert.equal((await ask(s,'settings',user)).chartDesigns.patch,'donut');
});
