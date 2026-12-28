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
    for (const kind of ['domain','global','views','multiple','classic']) {
        const server = make(t), d = server.config.domains[''];
        if (kind==='domain') d.webpublicpath = '/custom/public';
        if (kind==='global') server.webPublicOverridePath = '/global/public';
        if (kind==='views') d.webviewspath = '/custom/views';
        if (kind==='multiple') server.config.domains.other = {sitestyle:2};
        if (kind==='classic') d.sitestyle=1;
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
