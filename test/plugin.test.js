'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { windows, fakeServer, admin } = require('./helpers');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const load = (devices = []) => { const f = fakeServer(devices); return Object.assign(f, { plugin: require('../meshcentralnewlook').meshcentralnewlook(f.handler) }); };

test('config.json has every field MeshCentral validates', () => {
    for (const key of ['name', 'shortName', 'version', 'description', 'homepage', 'changelogUrl', 'configUrl', 'downloadUrl', 'meshCentralCompat']) assert.equal(typeof config[key], 'string', key);
    assert.equal(config.hasAdminPanel, true); assert.equal(config.repository.type, 'git'); assert.equal(typeof config.repository.url, 'string');
    assert.equal(config.version, require('../package.json').version);
});

test('browser functions are self-contained', () => {
    const { plugin } = load();
    for (const name of plugin.exports) {
        const source = plugin[name].toString();
        for (const id of ['require(', 'service.', 'PLUGIN', 'PAGE_VIEW', 'manifest', 'log(']) assert.equal(source.includes(id), false, `${name} uses server-only ${id}`);
        assert.doesNotThrow(() => new Function(`return (${source});`), name);
    }
});

test('permissions are registered again at startup, when MeshCentral is ready', () => {
    const f = fakeServer([]); let keys = null; const register = (name, p) => { keys = Object.keys(p); };
    f.handler.registerPermissions = undefined;
    const plugin = require('../meshcentralnewlook').meshcentralnewlook(f.handler);
    f.handler.registerPermissions = register; plugin.server_startup(); plugin.service.stop();
    assert.deepEqual(keys, ['view_overview', 'view_statistics', 'view_devices', 'export_csv']);
});

test('the page uses its own view file by absolute path and refuses strangers', async () => {
    const { plugin } = load([windows('w')]);
    const ask = (user) => new Promise((resolve) => plugin.handleAdminReq({ query: {} }, { set() {}, sendStatus: resolve, render: (view, data) => resolve({ view, data }) }, user));
    assert.equal((await ask(admin)).view, path.join(root, 'views', 'meshcentralnewlook'));
    assert.equal(await ask(null), 401);
});

test('requests answer once, hide internal errors and ignore agents', async () => {
    const { plugin, parent } = load([windows('w')]), sent = [];
    const session = { user: admin, domain: { id: '' }, ws: { send: (m) => sent.push(JSON.parse(m)) } }, real = console.log;
    plugin.serveraction({ pluginaction: 'overview', requestId: '1' }, session);
    plugin.serveraction({ pluginaction: 'overview', requestId: '2' }, { dbNodeKey: 'node//w' });
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(sent.length, 1); assert.equal(sent[0].ok, true); assert.equal(sent[0].requestId, '1');
    parent.db.Get = (id, cb) => cb(new Error('secret path C:/x')); console.log = () => {};
    plugin.serveraction({ pluginaction: 'settings', requestId: '3' }, session);
    await new Promise((r) => setTimeout(r, 30)); console.log = real;
    assert.equal(sent[1].ok, false); assert.equal(sent[1].error.includes('secret'), false);
});

test('the page template has one placeholder, a valid script and no HTML building from data', () => {
    const view = fs.readFileSync(path.join(root, 'views', 'meshcentralnewlook.handlebars'), 'utf8');
    assert.deepEqual(view.match(/\{\{+[^}]*\}+/g), ['{{{boot}}}']);
    assert.doesNotThrow(() => new Function(/<script>\n([\s\S]*?)<\/script>/.exec(view)[1]));
    assert.doesNotMatch(view, /innerHTML|insertAdjacentHTML|document\.write/);
    assert.doesNotMatch(view, /https?:\/\/(?!www\.w3\.org)/, 'loads nothing from other sites');
});

test('nothing in the plugin is specific to one server', () => {
    const files = ['meshcentralnewlook.js', 'views/meshcentralnewlook.handlebars', ...fs.readdirSync(path.join(root, 'lib')).map((f) => `lib/${f}`)];
    for (const f of files) assert.doesNotMatch(fs.readFileSync(path.join(root, f), 'utf8'), /\b(?:10|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.(?!1\.0\/24)\d+\.\d+/, f);
});

test('active theme selects native Pulse from a Classic desktop without interrupting MFA or looping', () => {
    const vm = require('node:vm');
    const { plugin } = load();
    function run({ href = 'https://example.invalid/?sitestyle=2&viewmode=1', classic = true, hostTheme = true, blocked = false, mayOpen = false, open = false, layout = null, mobile = false, deviceView = null, sortPref = null, sortWasUnset = false } = {}) {
        let tick, redirect, nativePreference, layoutSelected, viewSelected, styleMarker, sortSelected; const sortControl = { selectedIndex: Number(sortPref || 0), options: [{},{},{}] };
        let applied = false;
        const sandbox = {
            URL,
            xxcurrentView: 1,
            features: blocked ? 0x00040000 : 0,
            count2factoraAuths: () => 0,
            window: {
                location: { href, replace: (url) => { redirect = url; } }, __meshcentralNewLookSortWasUnset: sortWasUnset,
                sessionStorage: { setItem: (key, val) => { styleMarker = [key, JSON.parse(val)]; } },
                setInterval: (fn) => { tick = fn; return 1; }, clearInterval() {}, setTimeout() {}
            },
            document: { body: { classList: { contains: () => mobile } }, getElementById: (id) => id === 'uiViewButton7' ? (classic ? {} : null) : id === 'userDropdownButton' ? (!classic ? {} : null) : id === 'sortselect' ? sortControl : null },
            meshserver: { State: 2, send() {} },
            putstore: (name, value) => { nativePreference = [name, value]; },
            getstore: (name, fallback) => name === 'uiMode' ? layout : name === 'deviceView' ? deviceView : name === 'sort' ? sortPref : fallback,
            onDeviceViewChange: (mode) => { viewSelected = mode; }, onSortSelectChange: () => { sortSelected = sortControl.selectedIndex; }, mainUpdate() {},
            userInterfaceSelectMenu: (mode) => { layoutSelected = mode; },
            pluginHandler: { meshcentralnewlook: { showNavigation() {}, setHostTheme() { applied = true; }, setAppearance() {}, styleDeviceList() {}, restoreNativeDefaults() {}, openDashboard() {} } }
        };
        sandbox.window.pluginHandler = sandbox.pluginHandler;
        sandbox.pluginHandler.meshcentralnewlook.nativeDefault = vm.runInNewContext('(' + plugin.nativeDefault.toString() + ')', sandbox);
        vm.runInNewContext('(' + plugin.askStart.toString() + ')(' + mayOpen + ')', sandbox);
        tick();
        sandbox.window.__meshcentralNewLookStart({ tabs:['overview'], hostTheme, open });
        return { redirect, nativePreference, applied, layoutSelected, viewSelected, styleMarker, sortSelected };
    }
    assert.equal(run({classic:false}).layoutSelected,2);
    const fixed = run({classic:false,layout:'3'});
    assert.equal(fixed.layoutSelected,2);
    assert.equal(fixed.nativePreference,undefined);
    assert.equal(run({classic:false}).viewSelected,2);
    assert.equal(run({classic:false}).sortSelected,2);
    assert.equal(run({classic:false,sortPref:'0',sortWasUnset:true}).sortSelected,2);
    for(const x of [{sortPref:'0'},{sortPref:'1'},{sortPref:'2'},{sortPref:'3',sortWasUnset:true},{mobile:true},{hostTheme:false},{blocked:true}]) assert.equal(run({classic:false,...x}).sortSelected,undefined);
    for(const x of [{classic:false,deviceView:'1'},{classic:false,deviceView:'3'},{classic:false,deviceView:'5'},{classic:false,mobile:true},{classic:false,hostTheme:false},{classic:false,blocked:true}]) assert.equal(run(x).viewSelected,undefined);
    for(const x of [{classic:false,layout:'1'},{classic:false,layout:'2'},{classic:false,layout:'3',mobile:true},{classic:false,layout:'3',hostTheme:false},{classic:false,layout:'3',blocked:true},{classic:false,mobile:true},{classic:false,hostTheme:false},{classic:false,blocked:true}]) assert.equal(run(x).layoutSelected,undefined);
    const redirected = run();
    assert.equal(redirected.redirect, 'https://example.invalid/?sitestyle=3&viewmode=1');
    assert.equal(redirected.nativePreference, undefined);
    assert.equal(redirected.styleMarker[0], 'meshcentralnewlook.nativeSiteStyle');
    assert.equal(redirected.styleMarker[1].previous, '2');
    assert.equal(redirected.applied, false);
    const home = run({ href:'https://example.invalid/', mayOpen:true, open:true });
    assert.equal(home.redirect, 'https://example.invalid/?sitestyle=3&viewmode=43&meshcentralnewlook=1');
    for (const x of [{classic:false}, {hostTheme:false}, {blocked:true}, {href:'https://example.invalid/?sitestyle=3'}]) {
        const result = run(x);
        assert.equal(result.redirect, undefined);
        assert.equal(result.applied, true);
    }
});

test('returning to the existing loaded Dashboard iframe avoids native plugin reload',()=>{
    const vm=require('node:vm'),{plugin}=load();
    let reloaded=0, shown=0, selected=0, tab;
    const frame={getAttribute:()=>'/pluginadmin.ashx?pin=meshcentralnewlook',contentWindow:{MeshCentralNewLookApp:{selectTab(t){tab=t;}}},contentDocument:{querySelector(){return {};}}};
    const sandbox={document:{getElementById:()=>frame,body:{classList:{contains:()=>false}}},xxcurrentView:1,
        goPlugin(){reloaded++;sandbox.xxcurrentView=43;},go(v){shown++;sandbox.xxcurrentView=v;},
        pluginHandler:{meshcentralnewlook:{setSelected(v){if(v)selected++;},fitFrame(){}}},window:{localStorage:{setItem(){}},setTimeout(){},setInterval(){}}};
    sandbox.window.pluginHandler=sandbox.pluginHandler;
    vm.runInNewContext('('+plugin.openDashboard.toString()+')()',sandbox);
    assert.equal(reloaded,0);assert.equal(shown,1);assert.equal(selected,1);assert.equal(tab,null);
    frame.getAttribute=()=>'/pluginadmin.ashx?pin=inventory';
    vm.runInNewContext('('+plugin.openDashboard.toString()+')()',sandbox);
    assert.equal(reloaded,1);
});

test('new standalone ID, filenames, manifest and permission namespace are consistent', () => {
    const { PLUGIN } = require('../lib/service');
    assert.equal(PLUGIN, 'meshcentralnewlook');
    assert.equal(config.shortName, PLUGIN);
    assert.equal(config.name, 'MeshCentral New Look');
    assert.equal(config.version, require('../package.json').version);
    assert.match(config.version, /^\d+\.\d+\.\d+$/);
    assert.equal(config.downloadUrl.endsWith('/MeshCentral-New-Look.zip'), true);
    assert.equal(typeof require('../meshcentralnewlook')[PLUGIN], 'function');
    assert.ok(fs.existsSync(path.join(root, 'views', PLUGIN + '.handlebars')));
    const f = fakeServer([]);
    let id;
    f.handler.registerPermissions=(name)=>{id=name;};
    require('../meshcentralnewlook')[PLUGIN](f.handler);
    assert.equal(id, PLUGIN);
});

test('legacy plugin active blocks new registration without touching legacy', () => {
    const f=fakeServer([]), legacy={sentinel:true};
    f.handler.plugins.meshcentraldashboard=legacy;
    assert.throws(()=>require('../meshcentralnewlook').meshcentralnewlook(f.handler), /Disable the legacy/);
    assert.equal(f.handler.plugins.meshcentraldashboard,legacy);
    assert.equal(f.listeners.length,0);
});

test('previous Modern Dashboard blocks New Look without touching the previous plugin', () => {
 const f=fakeServer([]), legacy={sentinel:true};
 f.handler.plugins.meshcentralmoderndashboard=legacy;
 assert.throws(()=>require('../meshcentralnewlook').meshcentralnewlook(f.handler), /Disable the legacy/);
 assert.equal(f.handler.plugins.meshcentralmoderndashboard,legacy);
 assert.equal(f.listeners.length,0);
});

test('native navigation removes stale active state only when canonical selection exists', () => {
    const { plugin } = load();
    const make = (initial, aria) => {
        const set = new Set(initial), attrs = new Map(aria ? [['aria-current',aria]] : []);
        return { classList:{contains:x=>set.has(x),remove:x=>set.delete(x)},getAttribute:x=>attrs.get(x),removeAttribute:x=>attrs.delete(x) };
    };
    const devices = make(['active'],'page'), server = make(['lbbuttonsel2','active'],'page'), external=make(['active'],'page');
    const entries = {LeftMenuMyDevices:devices,LeftMenuMyServer:server,LeftMenuThirdParty:external};
    let enabled = true;
    const document = {body:{classList:{contains:()=>enabled}},getElementById:id=>entries[id]};
    const sync = require('node:vm').runInNewContext('('+plugin.syncNativeNavSelection.toString()+')',{document});
    assert.ok(plugin.exports.includes('goPageEnd'));
    enabled=false;sync();assert.ok(devices.classList.contains('active'));
    enabled=true;sync();assert.ok(!devices.classList.contains('active'));assert.equal(devices.getAttribute('aria-current'),undefined);
    assert.ok(server.classList.contains('active'));assert.ok(server.classList.contains('lbbuttonsel2'));assert.ok(external.classList.contains('active'));
    entries.LeftMenuMyDevices=make(['active'],'page');entries.LeftMenuMyServer=make([]);sync();assert.ok(entries.LeftMenuMyDevices.classList.contains('active'));
});

test('Matrix sidebar collapse control has a solid theme border', () => {
    const css = fs.readFileSync(path.join(root,'lib','host-theme.js'),'utf8');
    const rule = /mcd-family-matrix[^\n]*#mcdSidebarToggle\s*\{([^}]+)\}/.exec(css);
    assert.ok(rule);assert.match(rule[1],/border:1px solid var\(--mc-border\)/);assert.doesNotMatch(rule[1],/dashed|dotted/);
});
test('only the light first-look Continue button receives the neutral background',()=>{
    const view=fs.readFileSync(path.join(root,'views','meshcentralnewlook.handlebars'),'utf8');
    assert.match(view,/html\.fd-page\.fd-setup-screen \.fd-welcome-actions button\.go\{background:var\(--fd-action\)!important;color:var\(--fd-action-ink\)!important\}/);
    assert.match(view,/html\.fd-page\.fd-setup-screen\.fd-setup-light \.fd-welcome-actions button\.go\{background:#151719!important;color:#fff!important\}/);
});
test('first-look light selected theme and mode outlines are neutral without changing dark selectors',()=>{
    const view=fs.readFileSync(path.join(root,'views','meshcentralnewlook.handlebars'),'utf8');
    assert.match(view,/fd-setup-screen\.fd-setup-light \.fd-theme-tile\[aria-pressed=true\]\{border-color:#151719!important;box-shadow:inset 0 0 0 1px #151719!important\}/);
    assert.match(view,/fd-setup-screen\.fd-setup-light \.fd-welcome-modes button\[aria-pressed=true\]\{border-color:#151719!important\}/);
    assert.match(view,/fd-setup-screen\.fd-setup-light \.fd :focus-visible\{outline-color:#151719!important\}/);
});