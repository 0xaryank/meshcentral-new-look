'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { fakeServer, admin } = require('./helpers');
const factory = require('../meshcentralnewlook').meshcentralnewlook;

test('native disable/uninstall stops the old service and detaches its sign-in assets on the plugin state event', async t => {
    const f = fakeServer([]), plugin = factory(f.handler);
    f.parent.datapath = fs.mkdtempSync(path.join(os.tmpdir(), 'mcd-rollback-'));
    t.after(() => { plugin.service.stop(); fs.rmSync(f.parent.datapath, { recursive: true, force: true }); });
    f.parent.config = { domains: { '': { sitestyle: 2 } } };
    f.handler.plugins.meshcentralnewlook = plugin;
    plugin.server_startup();
    assert.ok(f.parent.config.domains[''].webpublicpath);
    assert.ok(f.listeners.length);
    delete f.handler.plugins.meshcentralnewlook;
    for (const target of [...f.listeners]) target.HandleEvent(null, { action: 'pluginStateChange' });
    assert.equal(f.parent.config.domains[''].webpublicpath, undefined);
    assert.equal(f.listeners.length, 0);
});

test('a client whose native plugin registry is replaced cleans up its old DOM and stops watching only when the dashboard disappears', () => {
    const plugin = factory(fakeServer([]).handler), calls = [], removed = [], elements = {};
    for (const id of ['MainMenuMeshCentralNewLook','LeftMenuMeshCentralNewLook','MeshCentralNewLookSubMenuSpan','MeshCentralNewLookHostStyle','meshcentralNewLookSettingsShortcut']) elements[id] = { remove() { removed.push(id); } };
    const cl = { remove(...names) { calls.push(['classes', ...names]); }, contains() { return false; } };
    const store = new Map([['meshcentralnewlook.access','1'],['meshcentral.page43plugin','meshcentralnewlook']]);
    const win = { location:{href:'https://example.invalid/'}, localStorage:{getItem:k=>store.get(k),removeItem:k=>store.delete(k)}, clearInterval(){calls.push('clear-watch');} };
    let tick;
    win.setInterval=fn=>{tick=fn;return 1;};
    const sandbox={ URL, window:win, document:{body:{classList:cl},getElementById:id=>elements[id]}, xxcurrentView:1, pluginHandler:null };
    const api = { ...plugin, setHostTheme: v=>calls.push(['host',v]), setAppearance:v=>calls.push(['appearance',v]), stylePluginFrames:v=>calls.push(['frames',v]), styleDeviceList:v=>calls.push(['list',v]), setSelected:v=>calls.push(['selected',v]) };
    win.pluginHandler=sandbox.pluginHandler={meshcentralnewlook:api};
    sandbox.vmApi=api;
    api.watchLifecycle=vm.runInNewContext('('+plugin.watchLifecycle.toString()+')',sandbox);
    api.watchLifecycle();
    // The native refresh script replaces the object for all plugin installs; keep this theme alive if present.
    win.pluginHandler=sandbox.pluginHandler={meshcentralnewlook:api, anotherPlugin:{}};
    tick(); assert.equal(calls.length,0);
    win.pluginHandler=sandbox.pluginHandler={otherPlugin:{}};
    tick();
    for (const part of ['host','appearance','frames','list','selected']) assert.ok(calls.some(c=>Array.isArray(c)&&c[0]===part&&c[1]===false),part);
    assert.deepEqual(removed.sort(),Object.keys(elements).sort());
    assert.equal(store.has('meshcentralnewlook.access'),false);
    assert.equal(store.has('meshcentral.page43plugin'),false);
    assert.ok(calls.includes('clear-watch'));
});

test('automatic sidebar and list selections do not persist native WebState; explicit user values are preserved on rollback', () => {
    const plugin = factory(fakeServer([]).handler), values = new Map(), writes = [], selector = { value: '1' };
    const win = {};
    const sandbox = { window: win, document:{getElementById:id=>id==='viewselect'?selector:null}, uiMode:2,
        getstore:(name, fallback)=>values.has(name)?values.get(name):fallback,
        putstore:(name,value)=>{writes.push([name,value]);values.set(name,String(value));} };
    vm.createContext(sandbox);
    vm.runInContext('function userInterfaceSelectMenu(value) { uiMode=value; putstore("uiMode",value); }; function onDeviceViewChange(value) { document.getElementById("viewselect").value=String(value); putstore("deviceView",value); putstore("viewsize",2); }', sandbox);
    const apply=vm.runInContext('('+plugin.nativeDefault.toString()+')',sandbox);
    const restore=vm.runInContext('('+plugin.restoreNativeDefaults.toString()+')',sandbox);
    apply('uiMode',2,1,sandbox.userInterfaceSelectMenu);
    apply('deviceView',1,2,sandbox.onDeviceViewChange);
    assert.deepEqual(writes,[]); assert.equal(sandbox.uiMode,1); assert.equal(selector.value,'2');
    restore(); assert.equal(sandbox.uiMode,2); assert.equal(selector.value,'1'); assert.deepEqual(writes,[]);
    apply('uiMode',2,1,sandbox.userInterfaceSelectMenu);
    apply('deviceView',1,2,sandbox.onDeviceViewChange);
    sandbox.userInterfaceSelectMenu(2); // explicit top-bar preference after activation
    sandbox.onDeviceViewChange(2); // even choosing the automatic value explicitly is deliberate
    restore(); assert.equal(sandbox.uiMode,2); assert.equal(selector.value,'2');
    assert.deepEqual(writes.map(x=>x[0]),['uiMode','deviceView','viewsize']);
});

test('legacy fixed-width selection is temporarily widened and restored only if still saved', () => {
    const plugin=factory(fakeServer([]).handler), values=new Map([['uiMode','3']]), writes=[];
    const sandbox={window:{},document:{getElementById:()=>null},uiMode:3,
        getstore:(key,fallback)=>values.has(key)?values.get(key):fallback,
        putstore:(key,value)=>{writes.push([key,value]);values.set(key,String(value));}};
    vm.createContext(sandbox);
    vm.runInContext('function userInterfaceSelectMenu(value){uiMode=value;putstore("uiMode",value)}',sandbox);
    const apply=vm.runInContext('('+plugin.nativeDefault.toString()+')',sandbox);
    const restore=vm.runInContext('('+plugin.restoreNativeDefaults.toString()+')',sandbox);
    apply('uiMode',3,2,sandbox.userInterfaceSelectMenu);
    assert.equal(sandbox.uiMode,2);assert.equal(values.get('uiMode'),'3');assert.deepEqual(writes,[]);
    restore();assert.equal(sandbox.uiMode,3);assert.equal(values.get('uiMode'),'3');assert.deepEqual(writes,[]);
    apply('uiMode',3,2,sandbox.userInterfaceSelectMenu);
    sandbox.userInterfaceSelectMenu(2);
    restore();assert.equal(sandbox.uiMode,2);assert.equal(values.get('uiMode'),'2');assert.deepEqual(writes,[['uiMode',2]]);
});

test('only a plugin-owned temporary Classic redirect is restored', () => {
    const plugin = factory(fakeServer([]).handler), store = new Map([['meshcentralnewlook.nativeSiteStyle',JSON.stringify({user:'user//example',previous:'2'})]]);
    let destination;
    const win = {location:{href:'https://example.invalid/?sitestyle=3&viewmode=1',replace:url=>{destination=url;}},sessionStorage:{getItem:key=>store.get(key),removeItem:key=>store.delete(key)}};
    const sandbox={window:win,URL,userinfo:{_id:'user//someone-else'},xxcurrentView:1};
    const restore=vm.runInNewContext('('+plugin.restoreNativeDefaults.toString()+')',sandbox);
    restore(); assert.equal(destination,undefined); assert.equal(store.size,1);
    sandbox.userinfo._id='user//example';
    sandbox.xxcurrentView=11; restore(); assert.equal(destination,undefined); assert.equal(store.size,1);
    sandbox.xxcurrentView=1; restore(); assert.equal(destination,'https://example.invalid/?sitestyle=2&viewmode=1'); assert.equal(store.size,0);
});

test('cached sign-in script does not alter native sign-in when its active marker is unavailable', async () => {
    const src=fs.readFileSync(path.join(__dirname,'../optional-native-web/public/scripts/custom.js'),'utf8');
    let ready, mutations=[];
    const document={ addEventListener:(name,fn)=>{ready=fn;}, body:{classList:{contains:()=>true,add(...classes){mutations.push(...classes);}}},
        getElementById:id=>id==='logincell'?{children:[]}:{} };
    vm.runInNewContext(src,{document,Date,fetch:async()=>({ok:false}),console});
    await ready(); await new Promise(resolve=>setImmediate(resolve));
    // A cached pending loading canvas is released, but no auth styling is applied.
    assert.deepEqual(mutations,['mcd-login-release']);
});

test('native remove without a state event broadcasts one local registry refresh; native disable or reload does not duplicate it', () => {
    for (const kind of ['remove','disable','reload']) {
        const f=fakeServer([]), plugin=factory(f.handler), events=[];
        f.parent.DispatchEvent=(targets,source,event)=>events.push({targets,event});
        f.handler.plugins.meshcentralnewlook=plugin;
        plugin.server_startup();
        if(kind==='reload') f.handler.plugins.meshcentralnewlook={}; else delete f.handler.plugins.meshcentralnewlook;
        for(const target of [...f.listeners]) target.HandleEvent(null,{action:kind==='disable'?'pluginStateChange':'anotherEvent'});
        assert.deepEqual(events,kind==='remove'?[{targets:['*','server-users'],event:{action:'pluginStateChange',nolog:1,nopeers:1}}]:[],kind);
        assert.equal(f.listeners.length,0);
    }
});
