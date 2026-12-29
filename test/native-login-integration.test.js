'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { installNativeLogin } = require('../lib/native-login-integration');
const assets = path.join(__dirname, '../optional-native-web/public');
function make(t, domain = { sitestyle: 2 }) {
    const datapath = fs.mkdtempSync(path.join(os.tmpdir(), 'mcd-native-login-test-'));
    t.after(() => fs.rmSync(datapath, { recursive: true, force: true }));
    return { datapath, config: { domains: { '': domain } } };
}
test('clean single-domain installation exposes only owned public assets and preserves login preferences across reactivation', t => {
    const server = make(t), domain = server.config.domains[''];
    const release = installNativeLogin(server, assets);
    assert.equal(typeof release, 'function');
    const root = domain.webpublicpath;
    assert.equal(path.dirname(path.dirname(root)), fs.realpathSync(server.datapath));
    assert.deepEqual(fs.readdirSync(root).sort(), ['scripts', 'styles']);
    const heading = path.join(root, 'styles/mcd-login-text.json');
    fs.writeFileSync(heading, '{"schema":"mcd-login-copy-v1","heading":"Custom heading"}');
    const bg = path.join(root,'styles/mcd-login-background.css');
    fs.writeFileSync(bg,'/* custom background setting */');
    release();
    assert.equal(domain.webpublicpath, undefined);
    const release2 = installNativeLogin(server, assets);
    assert.equal(domain.webpublicpath, root);
    assert.match(fs.readFileSync(heading,'utf8'), /Custom heading/);
    assert.equal(fs.readFileSync(bg,'utf8'),'/* custom background setting */');
    release2();
});
test('existing custom public/view overrides and multi-domain setups remain untouched', t => {
    for (const kind of ['domain','global','views','multiple']) {
        const server = make(t), d = server.config.domains[''];
        if (kind==='domain') d.webpublicpath = '/custom/public';
        if (kind==='global') server.webPublicOverridePath = '/global/public';
        if (kind==='views') d.webviewspath = '/custom/views';
        if (kind==='multiple') server.config.domains.other = {sitestyle:2};
        const before = JSON.stringify(server.config);
        assert.equal(installNativeLogin(server,assets),null);
        assert.equal(JSON.stringify(server.config),before);
        assert.deepEqual(fs.readdirSync(server.datapath),[]);
    }
});
test('managed static assets are never overwritten if edited, and reload ownership is isolated', t => {
    const server = make(t), d=server.config.domains[''];
    const old = installNativeLogin(server, assets), root = d.webpublicpath;
    const latest = installNativeLogin(server, assets);
    old(); assert.equal(d.webpublicpath, root);
    latest(); assert.equal(d.webpublicpath, undefined);
    const css = path.join(root,'styles/custom.css'); fs.writeFileSync(css,'/* administrator modification */');
    assert.equal(installNativeLogin(server, assets), null);
    assert.equal(fs.readFileSync(css,'utf8'),'/* administrator modification */');
    assert.equal(d.webpublicpath,undefined);
});

test('native theme pack coexists with Manager custom public assets without changing them', t => {
    const server = make(t,{sitestyle:3}), d=server.config.domains[''];
    const original=path.join(server.datapath,'manager-public');
    fs.mkdirSync(path.join(original,'scripts'),{recursive:true});
    fs.mkdirSync(path.join(original,'styles'));
    const manager='/* MeshCentral Manager UI v1 */\nwindow.managerPreserved=true;';
    fs.writeFileSync(path.join(original,'scripts/custom.js'),manager);
    fs.writeFileSync(path.join(original,'styles/custom.css'),'/* original */');
    server.webPublicOverridePath=original;
    const release=installNativeLogin(server,assets);
    assert.equal(typeof release,'function');
    assert.equal(server.webPublicOverridePath,original);
    assert.equal(d.webpublicpath,undefined);
    assert.equal(d.themepack,'meshcentralnewlook-native-login');
    const root=path.join(server.datapath,'theme-pack',d.themepack,'public');
    assert.equal(fs.readFileSync(path.join(root,'scripts/theme.js'),'utf8'),fs.readFileSync(path.join(assets,'scripts/custom.js'),'utf8'));
    assert.equal(fs.readFileSync(path.join(root,'styles/theme.css'),'utf8'),fs.readFileSync(path.join(assets,'styles/custom.css'),'utf8'));
    assert.equal(fs.existsSync(path.join(root,'scripts/custom.js')),false);
    assert.equal(fs.readFileSync(path.join(original,'scripts/custom.js'),'utf8'),manager);
    const old=release, latest=installNativeLogin(server,assets);
    old(); assert.equal(d.themepack,'meshcentralnewlook-native-login');
    latest(); assert.equal(d.themepack,undefined);
    assert.equal(fs.readFileSync(path.join(original,'scripts/custom.js'),'utf8'),manager);
});

test('theme pack retains admin login preferences, read/write isolation and rollback', async t => {
    const server=make(t,{id:'',sitestyle:3}), d=server.config.domains[''];
    const original=path.join(server.datapath,'custom-public');fs.mkdirSync(original);d.webpublicpath=original;
    const {createLoginBackground}=require('../lib/login-background');
    const release=installNativeLogin(server,assets); assert.equal(typeof release,'function');
    const svc=createLoginBackground(server);t.after(()=>svc.stop());
    const s={domain:d,user:{_id:'user//admin',siteadmin:0xffffffff},ws:{}};
    assert.equal(svc.status(s).available,true);
    await svc.saveHeading(s,{heading:'Test heading'});
    await svc.saveDefaultAppearance(s,{family:'matrix',mode:'light'});
    const stored=path.join(server.datapath,'theme-pack',d.themepack,'public/styles/mcd-login-text.json');
    assert.equal(JSON.parse(fs.readFileSync(stored,'utf8')).heading,'Test heading');
    assert.deepEqual(fs.readdirSync(original),[]);
    release();assert.equal(svc.status(s).available,false);
    const again=installNativeLogin(server,assets);assert.equal(svc.status(s).heading,'Test heading');
    again();assert.equal(d.webpublicpath,original);
});
test('existing third-party theme packs are not replaced', t=>{
    const server=make(t,{sitestyle:3,themepack:'existing-theme'});
    assert.equal(installNativeLogin(server,assets),null);
    assert.equal(server.config.domains[''].themepack,'existing-theme');
    assert.deepEqual(fs.readdirSync(server.datapath),[]);
});
test('style 2 uses native page-scoped custom-file tags without overwriting other settings',t=>{
    const server=make(t,{sitestyle:2}),d=server.config.domains[''];
    const original=path.join(server.datapath,'manager');fs.mkdirSync(original);server.webPublicOverridePath=original;
    const release=installNativeLogin(server,assets);
    assert.equal(typeof release,'function');
    assert.deepEqual(d.customfiles,[{scope:['login2'],css:['theme.css'],js:['theme.js']}]);
    release();assert.equal(d.customfiles,undefined);assert.equal(d.themepack,undefined);
    d.customfiles=[{scope:['all'],js:['another.js']}];
    assert.equal(installNativeLogin(server,assets),null);
    assert.deepEqual(d.customfiles,[{scope:['all'],js:['another.js']}]);
});
test('theme pack never shadows a pre-existing theme asset URL',t=>{
    const server=make(t,{sitestyle:3}),d=server.config.domains[''];
    const original=path.join(server.datapath,'manager');fs.mkdirSync(path.join(original,'scripts'),{recursive:true});
    server.webPublicOverridePath=original;
    const asset=path.join(original,'scripts/theme.js');fs.writeFileSync(asset,'existing theme script');
    assert.equal(installNativeLogin(server,assets),null);
    assert.equal(d.themepack,undefined);assert.equal(fs.readFileSync(asset,'utf8'),'existing theme script');
});

test('classic Style 1 is supported without changing admin branding or external files', t => {
  const server=make(t,{sitestyle:1,title:'Custom',title2:'Title',loginpicture:'login.png',welcomepicture:'welcome.jpg'}),d=server.config.domains[''];
  const original=path.join(server.datapath,'external');fs.mkdirSync(original);d.webpublicpath=original;
  fs.writeFileSync(path.join(original,'keep.txt'),'preserve');
  const before=JSON.stringify(server.config);
  const release=installNativeLogin(server,assets);
  assert.equal(typeof release,'function');
  assert.equal(d.webpublicpath,original);
  assert.deepEqual(d.customfiles,[{scope:['login','login-mobile'],css:['theme.css'],js:['theme.js']}]);
  const css=fs.readFileSync(path.join(server.datapath,'theme-pack',d.themepack,'public/styles/theme.css'),'utf8');
  assert.match(css,/--mcd-native-login-picture:1/);
  assert.match(css,/--mcd-native-welcome-picture:1/);
  assert.equal(fs.readFileSync(path.join(original,'keep.txt'),'utf8'),'preserve');
  release();assert.equal(JSON.stringify(server.config),before);
});
