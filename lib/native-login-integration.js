'use strict';
// Runtime-only native public assets for a clean single-domain installation.
// Do not edit MeshCentral's config, templates, core files or pre-existing overrides.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const OWNER = Symbol.for('meshcentralnewlook.nativeLogin.v1');
const OWNER_FILE = 'owner.json';
const STATIC = ['styles/custom.css', 'scripts/custom.js'];
const SAVED = ['styles/mcd-login-background.css', 'styles/mcd-login-text.json'];
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function directory(p) {
    const s = fs.lstatSync(p);
    if (s.isSymbolicLink() || !s.isDirectory() || fs.realpathSync(p) !== p) throw Error('Non-canonical directory');
}
function regular(p) {
    const s = fs.lstatSync(p);
    if (s.isSymbolicLink() || !s.isFile() || fs.realpathSync(p) !== p) throw Error('Non-canonical file');
    return fs.readFileSync(p);
}
function installNativeLogin(server, assets, log = () => {}) {
    const domains = server?.config?.domains;
    if (!domains || Object.keys(domains).length !== 1 || !domains[''] || typeof server.datapath !== 'string') return null;
    const domain = domains[''], previous = server[OWNER];
    if (domain.sitestyle < 2 || domain.webviewspath || server.webViewsOverridePath || server.webPublicOverridePath ||
        (domain.webpublicpath && (!previous || previous.domain !== domain || previous.root !== domain.webpublicpath))) return null;
    // Existing custom template and file arrangements are deliberate; leave them alone.
    if (domain.customfiles || domain.loginpicture || domain.titlehtml) return null;
    try {
        const data = fs.realpathSync(server.datapath), base = path.join(data, 'meshcentralnewlook-login'), root = path.join(base, 'public');
        const marker = path.join(base, OWNER_FILE), packaged = {};
        for (const rel of [...STATIC, ...SAVED]) packaged[rel] = fs.readFileSync(path.join(assets, rel));
        const checks = Object.fromEntries(STATIC.map(rel => [rel, digest(packaged[rel])]));
        if (!fs.existsSync(base)) {
            fs.mkdirSync(base, {mode:0o700});
            fs.mkdirSync(root, {mode:0o700});
            fs.mkdirSync(path.join(root,'styles'), {mode:0o700});
            fs.mkdirSync(path.join(root,'scripts'), {mode:0o700});
            for (const rel of [...STATIC, ...SAVED]) fs.writeFileSync(path.join(root,rel),packaged[rel],{flag:'wx',mode:0o600});
            fs.writeFileSync(marker, JSON.stringify({schema:'mcd-native-login-v1',static:checks}), {flag:'wx',mode:0o600});
        } else {
            for (const dir of [base,root,path.join(root,'styles'),path.join(root,'scripts')]) directory(dir);
            const ownership = JSON.parse(regular(marker).toString('utf8'));
            if (ownership.schema !== 'mcd-native-login-v1') throw Error('Existing login folder is not owned by the plugin');
            if (fs.readdirSync(root).sort().join(',') !== 'scripts,styles' ||
                fs.readdirSync(path.join(root,'scripts')).join(',') !== 'custom.js' ||
                fs.readdirSync(path.join(root,'styles')).sort().join(',') !== 'custom.css,mcd-login-background.css,mcd-login-text.json') throw Error('Unexpected files in login folder');
            for (const rel of STATIC) if (digest(regular(path.join(root,rel))) !== ownership.static?.[rel]) throw Error('Managed login asset was edited');
            for (const rel of SAVED) regular(path.join(root,rel)); // do not modify saved preferences
            // Refresh only verified plugin-owned static files when the packaged assets change.
            for (const rel of STATIC) if (checks[rel] !== ownership.static[rel]) {
                const target = path.join(root,rel), tmp = target+'.mcd-next';
                fs.writeFileSync(tmp,packaged[rel],{flag:'wx',mode:0o600});
                fs.renameSync(tmp,target);
            }
            if (STATIC.some(rel=>checks[rel]!==ownership.static[rel])) {
                const tmp = marker+'.mcd-next';
                fs.writeFileSync(tmp,JSON.stringify({schema:'mcd-native-login-v1',static:checks}),{flag:'wx',mode:0o600});fs.renameSync(tmp,marker);
            }
        }
        const owned = {domain,root};
        server[OWNER] = owned;
        domain.webpublicpath = root;
        return () => {
            if (server[OWNER] !== owned) return;
            if (domain.webpublicpath === root) delete domain.webpublicpath;
            delete server[OWNER];
        };
    } catch (e) { log('Automatic sign-in appearance not enabled: '+e.message); return null; }
}
module.exports = { installNativeLogin };
