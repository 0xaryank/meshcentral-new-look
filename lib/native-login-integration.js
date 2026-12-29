'use strict';
// Runtime-only native public assets for a supported single-domain installation.
// Do not edit MeshCentral's config, templates, core files or pre-existing overrides.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const OWNER = Symbol.for('meshcentralnewlook.nativeLogin.v1');
const OWNER_FILE = 'owner.json';
const STATIC = ['styles/custom.css', 'scripts/custom.js'];
const PACK = 'meshcentralnewlook-native-login';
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
    const style = Number(domain.sitestyle ?? 2);
    if (![1,2,3].includes(style) || domain.webviewspath || server.webViewsOverridePath || domain.titlehtml) return null;
    const ownPublic = previous?.domain === domain && previous?.kind === 'public' && previous.root === domain.webpublicpath;
    const ownPack = previous?.domain === domain && previous?.kind === 'pack' && domain.themepack === PACK;
    // Never replace an administrator's selected theme pack.
    if (domain.themepack && !ownPack) return null;
    const externalPublic = ownPublic ? null : domain.webpublicpath || server.webPublicOverridePath;
    const customFiles = domain.customfiles || domain.customFiles;
    const usePack = Boolean(externalPublic || customFiles || ownPack);
    // MeshCentral's existing theme-pack loader serves these files independently
    // of custom.js/custom.css, so a Manager UI script can remain exactly as-is.
    // Native classic styles can opt into the same assets through login-scoped
    // custom-file tags. Never replace an administrator's own list.
    // MeshCentral's theme-pack loader matches numeric siteStyle 3 strictly.
    const needsScopedTags = domain.sitestyle !== 3;
    if (usePack && needsScopedTags && customFiles && customFiles !== previous?.customFiles) return null;
    try {
        const data = fs.realpathSync(server.datapath);
        if (externalPublic) directory(fs.realpathSync(externalPublic));
        const packParent = path.join(data,'theme-pack');
        if (usePack) {
            if (!fs.existsSync(packParent)) fs.mkdirSync(packParent,{mode:0o700});
            directory(packParent);
        }
        const base = usePack ? path.join(packParent,PACK) : path.join(data, 'meshcentralnewlook-login'), root = path.join(base, 'public');
        const marker = path.join(base, OWNER_FILE), packaged = {};
        const staticFiles = usePack ? ['styles/theme.css','scripts/theme.js'] : STATIC;
        // A native theme pack has priority over public override files. Never
        // shadow an existing asset at one of its four public URLs.
        if (usePack) for (const publicRoot of [externalPublic,server.webPublicPath]) {
            if (typeof publicRoot==='string' && [...staticFiles,...SAVED].some(rel=>fs.existsSync(path.join(publicRoot,rel)))) throw Error('Native theme-pack asset URL already in use');
        }
        for (let i=0;i<STATIC.length;i++) packaged[staticFiles[i]] = fs.readFileSync(path.join(assets,STATIC[i]));
        for (const rel of SAVED) packaged[rel] = fs.readFileSync(path.join(assets,rel));
        // Only expose booleans for already-public branding settings. No filenames,
        // arbitrary HTML, secrets or configuration are embedded in assets.
        const flags = {
            'login-picture': domain.loginpicture || domain.loginPicture,
            'title-picture': domain.titlepicture || domain.titlePicture,
            'welcome-picture': domain.welcomepicture || domain.welcomePicture,
            'welcome-fullscreen': domain.welcomepicturefullscreen || domain.welcomePictureFullScreen,
            'welcome-text': domain.welcometext || domain.welcomeText
        };
        const branding = Object.keys(flags).filter(key => Boolean(flags[key])).map(key => '--mcd-native-'+key+':1;').join('');
        if (branding) packaged[staticFiles[0]] = Buffer.concat([packaged[staticFiles[0]],Buffer.from('\n:root{'+branding+'}\n')]);
        const checks = Object.fromEntries(staticFiles.map(rel => [rel, digest(packaged[rel])]));
        if (!fs.existsSync(base)) {
            fs.mkdirSync(base, {mode:0o700});
            fs.mkdirSync(root, {mode:0o700});
            fs.mkdirSync(path.join(root,'styles'), {mode:0o700});
            fs.mkdirSync(path.join(root,'scripts'), {mode:0o700});
            for (const rel of [...staticFiles, ...SAVED]) fs.writeFileSync(path.join(root,rel),packaged[rel],{flag:'wx',mode:0o600});
            fs.writeFileSync(marker, JSON.stringify({schema:'mcd-native-login-v1',static:checks}), {flag:'wx',mode:0o600});
        } else {
            for (const dir of [base,root,path.join(root,'styles'),path.join(root,'scripts')]) directory(dir);
            const ownership = JSON.parse(regular(marker).toString('utf8'));
            if (ownership.schema !== 'mcd-native-login-v1') throw Error('Existing login folder is not owned by the plugin');
            if (fs.readdirSync(root).sort().join(',') !== 'scripts,styles' ||
                fs.readdirSync(path.join(root,'scripts')).join(',') !== path.basename(staticFiles[1]) ||
                fs.readdirSync(path.join(root,'styles')).sort().join(',') !== [path.basename(staticFiles[0]),...SAVED.map(x=>path.basename(x))].sort().join(',')) throw Error('Unexpected files in login folder');
            for (const rel of staticFiles) if (digest(regular(path.join(root,rel))) !== ownership.static?.[rel]) throw Error('Managed login asset was edited');
            for (const rel of SAVED) regular(path.join(root,rel)); // do not modify saved preferences
            // Refresh only verified plugin-owned static files when the packaged assets change.
            for (const rel of staticFiles) if (checks[rel] !== ownership.static[rel]) {
                const target = path.join(root,rel), tmp = target+'.mcd-next';
                fs.writeFileSync(tmp,packaged[rel],{flag:'wx',mode:0o600});
                fs.renameSync(tmp,target);
            }
            if (staticFiles.some(rel=>checks[rel]!==ownership.static[rel])) {
                const tmp = marker+'.mcd-next';
                fs.writeFileSync(tmp,JSON.stringify({schema:'mcd-native-login-v1',static:checks}),{flag:'wx',mode:0o600});fs.renameSync(tmp,marker);
            }
        }
        const owned = {domain,root,kind:usePack?'pack':'public',script:staticFiles[1],css:staticFiles[0]};
        if (usePack) {
            domain.themepack = PACK;
            if (needsScopedTags) {
                owned.customFiles = [{scope:style===1?['login','login-mobile']:['login2'],css:['theme.css'],js:['theme.js']}];
                domain.customfiles = owned.customFiles;
            }
        } else domain.webpublicpath = root;
        server[OWNER] = owned;
        return () => {
            if (server[OWNER] !== owned) return;
            if (owned.kind==='pack') {
                if (domain.themepack === PACK) delete domain.themepack;
                if (owned.customFiles && domain.customfiles === owned.customFiles) delete domain.customfiles;
            } else if (domain.webpublicpath === root) delete domain.webpublicpath;
            delete server[OWNER];
        };
    } catch (e) { log('Automatic sign-in appearance not enabled: '+e.message); return null; }
}
function nativeLoginAssets(server, domain) {
    const owned=server?.[OWNER];
    if (!owned || owned.domain !== domain || Object.keys(server.config?.domains||{}).length!==1) return null;
    if (owned.kind==='pack' && domain.themepack!==PACK) return null;
    if (owned.kind==='public' && domain.webpublicpath!==owned.root) return null;
    return owned;
}
module.exports = { installNativeLogin, nativeLoginAssets };
