'use strict';
// MeshCentral New Look.
// Copyright maxdorx and contributors. Licensed under the Apache License 2.0.

module.exports.meshcentralnewlook = function meshcentralNewLookPlugin(pluginHandler) {
    // Refuse simultaneous activation with the upstream/legacy Dashboard.
    const legacyActive = () => Boolean(pluginHandler.plugins?.meshcentraldashboard || pluginHandler.plugins?.meshcentralmoderndashboard);
    if (legacyActive()) throw new Error('Disable the legacy MeshCentral Dashboard or Modern Dashboard before enabling New Look.');
    const path = require('path');
    const fs = require('fs');
    const { createService, PLUGIN, PERMISSIONS } = require('./lib/service');
    const { safeJsonForHtml } = require('./lib/util');
    const { installNativeLogin } = require('./lib/native-login-integration');
    const manifest = require('./config.json');
    // Absolute: MeshCentral changes Express's view folder on every plugin page
    // request, possibly while this plugin is still checking permissions.
    const PAGE_VIEW = path.join(__dirname, 'views', 'meshcentralnewlook');
    const plugin = {};
    plugin.setHostTheme = require('./lib/host-theme');
    plugin.styleLegacyArtwork = require('./lib/legacy-artwork');
    plugin.stylePluginFrames = require('./lib/plugin-frame-theme');
    plugin.setSelectFallback = require('./lib/select-fallback');
    Object.assign(plugin, require('./lib/browser-appearance'));
    const log = (message) => console.log(`[${PLUGIN}] ${message}`);

    // MeshCentral creates plugins before registerPermissions exists.
    let registered = false;
    function registerPermissions() {
        if (registered || typeof pluginHandler.registerPermissions !== 'function') return;
        pluginHandler.registerPermissions(PLUGIN, PERMISSIONS);
        registered = true;
    }
    registerPermissions();

    const active = () => !legacyActive() && (!pluginHandler.plugins || pluginHandler.plugins[PLUGIN] === plugin);
    const service = createService({ pluginHandler, log, isActive: active });
    plugin.service = service;
    let lifetimeTimer = null, releaseLogin = null;
    const lifetime = { HandleEvent(source, event) {
        if (active()) return;
        const removed = !pluginHandler.plugins?.[PLUGIN];
        stop();
        // Native MeshCentral removePlugin deletes its registry entry but, unlike disable,
        // does not broadcast pluginStateChange. Refresh open browser registries locally.
        if (removed && event?.action !== 'pluginStateChange' && typeof pluginHandler.parent.DispatchEvent === 'function') {
            pluginHandler.parent.DispatchEvent(['*', 'server-users'], null, { action: 'pluginStateChange', nolog: 1, nopeers: 1 });
        }
    } };
    function stop() {
        clearInterval(lifetimeTimer); lifetimeTimer = null;
        if (releaseLogin) { releaseLogin(); releaseLogin = null; }
        service.stop();
        pluginHandler.parent.RemoveAllEventDispatch(lifetime);
    }
    plugin.server_startup = function () {
        if (lifetimeTimer) stop();
        if (legacyActive()) { log('A legacy Dashboard is enabled; New Look will not start.'); return; }
        registerPermissions(); service.start();
        releaseLogin = installNativeLogin(pluginHandler.parent, path.join(__dirname, 'optional-native-web/public'), log);
        // MeshCentral replaces/deletes registry entries without calling a plugin shutdown hook.
        // Its native pluginStateChange dispatch is immediate; the timer also covers reload paths.
        pluginHandler.parent.AddEventDispatch(['*'], lifetime);
        lifetimeTimer = setInterval(lifetime.HandleEvent, 250);
        if (lifetimeTimer.unref) lifetimeTimer.unref();
    };

    // The standard and configured background logos share the same URL in MeshCentral.
    function hasCustomMasthead(domain) {
        return Boolean(domain.titlepicture || domain.titlehtml ||
            [domain.webpublicpath, pluginHandler.parent.webPublicOverridePath].some((dir) =>
                typeof dir === 'string' && fs.existsSync(path.join(dir, 'images', 'logoback.png'))));
    }

    plugin.serveraction = function serveraction(command, obj) {
        if (!command || typeof command !== 'object' || !obj || !obj.user || !obj.domain || !obj.ws) return; // browsers only
        const requestId = String(command.requestId || '').slice(0, 64);
        const reply = (message) => { try { obj.ws.send(JSON.stringify(Object.assign({ action: 'plugin', plugin: PLUGIN, method: 'receiveMessage', requestId }, message))); } catch (error) { /* The browser left. */ } };
        if (legacyActive()) { reply({ ok: false, error: 'Disable the legacy Dashboard and restart MeshCentral first.' }); return; }
        service.handle(command, obj).then((result) => {
            if (command.pluginaction === 'start' || command.pluginaction === 'settings') {
                result.customMasthead = hasCustomMasthead(obj.domain);
                result.nativeTitlePicture = typeof obj.domain.titlepicture === 'string' && obj.domain.titlepicture.length > 0;
            }
            reply({ ok: true, result });
        }).catch((error) => {
            if (!error || !error.userError) log(`Request ${String(command.pluginaction).slice(0, 40)} failed: ${error && error.stack ? error.stack : error}`);
            reply({ ok: false, error: error && error.userError ? error.message : 'The request failed. See the MeshCentral server log for details.' });
        });
    };

    plugin.handleAdminReq = function handleAdminReq(req, res, user) {
        if (!user) { res.sendStatus(401); return; }
        if (legacyActive()) { res.sendStatus(409); return; }
        service.mayOpen(user, user.domain).then((ok) => {
            if (!ok) return res.sendStatus(403);
            res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
            res.render(PAGE_VIEW, { layout: false, boot: safeJsonForHtml({ version: manifest.version }) });
        }).catch((error) => { log(`Unable to render the page: ${error.stack || error}`); res.sendStatus(500); });
    };

    // ------------------------------------------------------------------
    // Browser side. MeshCentral copies these functions into its web page as
    // source text, so each one must be self-contained.
    // ------------------------------------------------------------------

    plugin.onWebUIStartupEnd = function onWebUIStartupEnd() {
        if (window.pluginHandler?.meshcentraldashboard || window.pluginHandler?.meshcentralmoderndashboard) return;
        var api = pluginHandler.meshcentralnewlook;
        api.watchLifecycle();
        api.installNavigation();
        if (window.__meshcentralNewLookStarted) { api.askStart(false); return; } // plugin installed while the page is open
        window.__meshcentralNewLookStarted = true;
        // Native startup asynchronously saves its Group sort even for a new account.
        // Capture absence before that write so the Device default is applied only once.
        window.__meshcentralNewLookSortWasUnset = typeof getstore === 'function' && getstore('sort', null) === null;
        // Hot-enabling the plugin via a registry refresh is not a document load.
        // Avoid covering an already running native session in that case.
        var navTiming = null;
        try { navTiming = performance.getEntriesByType('navigation')[0]; } catch (error) {}
        if (!navTiming || !navTiming.loadEventEnd) api.startupCover(true);
        var params = new URLSearchParams(window.location.search), last = null;
        // MeshCentral puts its start-up arguments back into every later address.
        try { delete urlargs.meshcentralnewlook; } catch (error) { /* Best effort. */ }
        try { last = window.localStorage.getItem('meshcentral.page43plugin'); } catch (error) { /* Storage can be disabled. */ }
        if (params.get('viewmode') === '43') {
            // Sign-in keeps viewmode=43 but drops each plugin's own marker, so
            // the plugin that was open last opens itself again.
            var other = ['endpointsecurity', 'inventoryplugin', 'inventorytab', 'inventoryasset', 'scripttaskplugin'].some(function (name) { return params.has(name); });
            if (params.get('meshcentralnewlook') === '1' || (last === 'meshcentralnewlook' && !other)) window.__meshcentralNewLookRestoreDashboard = true;
            else window.setTimeout(function () {
                var frame = document.getElementById('p43iframe'), current = -1;
                try { current = xxcurrentView; } catch (error) { /* Best effort. */ }
                if (current === 43 && frame && !frame.getAttribute('src') && typeof go === 'function') go(1);
            }, 3000);
            api.askStart(false);
            return;
        }
        // Home page: only for a fresh visit to MeshCentral's plain address.
        // Links to a device or page, refresh and back keep their own page.
        var fresh = true;
        params.forEach(function (value, name) { if (name !== 'key' && name !== 'lang') fresh = false; });
        try { var nav = performance.getEntriesByType('navigation')[0]; if (nav && nav.type !== 'navigate') fresh = false; } catch (error) { /* Older browser. */ }
        api.askStart(fresh);
    };

    // The native body becomes visible before the authenticated appearance
    // reply arrives. Cover only this document's initial startup, never ordinary
    // navigation or a plugin registry refresh. Fail open on a broken connection.
    plugin.startupCover = function startupCover(begin, waitForDashboard) {
        var state = window.__meshcentralNewLookStartup;
        if (begin) {
            if (state || !document.body || !document.head) return;
            var canvas = '#000000', mode = 'dark', rendered = null;
            try { rendered = window.sessionStorage?.getItem('meshcentralnewlook.authRenderMode.v2'); } catch (error) {}
            if (['light','dark'].includes(rendered)) mode=rendered;
            else try {
                var saved=localStorage.getItem('meshcentralnewlook.loginModePending') || localStorage.getItem('meshcentralnewlook.loginMode.v1');
                if (['light','dark'].includes(saved))mode=saved;
            } catch (error) {}
            canvas = mode === 'light' ? '#FFFFFF' : '#000000';
            try {
                var cached = JSON.parse(localStorage.getItem('meshcentralnewlook.startupCanvas.v1') || 'null');
                if (cached?.mode === mode && /^#[0-9a-f]{6}$/i.test(cached.canvas)) canvas = cached.canvas;
            } catch (error) { /* Storage is optional. */ }
            var cover = document.createElement('div'), line = document.createElement('span'), style = document.createElement('style');
            cover.id = 'MeshCentralNewLookStartupCover';
            cover.setAttribute('role', 'status'); cover.setAttribute('aria-label', 'Loading appearance');
            cover.style.setProperty('--mcd-startup-canvas', canvas);
            cover.style.colorScheme = mode === 'light' ? 'light' : 'dark';
            line.setAttribute('aria-hidden', 'true'); cover.appendChild(line);
            style.id = 'MeshCentralNewLookStartupStyle';
            style.textContent = `
#MeshCentralNewLookStartupCover{position:fixed!important;inset:0!important;z-index:2147483647!important;display:grid!important;place-items:center;background:var(--mcd-startup-canvas,#000)!important;pointer-events:auto!important}
#MeshCentralNewLookStartupCover>span{display:block;position:relative;width:108px;height:2px;border-radius:999px;background:color-mix(in srgb,var(--mcd-startup-canvas,#000),#888 24%);overflow:hidden}
#MeshCentralNewLookStartupCover>span::after{content:"";position:absolute;inset-block:0;width:42%;border-radius:999px;background:color-mix(in srgb,var(--mcd-startup-canvas,#000),#888 72%);animation:mcd-startup-pass 1.2s ease-in-out infinite}
@keyframes mcd-startup-pass{from{transform:translateX(-100%)}to{transform:translateX(300%)}}
@media(prefers-reduced-motion:reduce){#MeshCentralNewLookStartupCover>span::after{animation:none;left:29%}}
`;
            document.head.appendChild(style); document.body.appendChild(cover);
            state = {cover:cover,style:style,timer:null,wait:null};
            window.__meshcentralNewLookStartup = state;
            state.timer = window.setTimeout(function () {
                if (window.__meshcentralNewLookStartup === state) {
                    window.clearInterval(state.wait); state.cover.remove(); state.style.remove();
                    delete window.__meshcentralNewLookStartup;
                    // A failed initial deep link must not strand the user on
                    // the empty shared plugin page. Do not touch other views.
                    if (window.__meshcentralNewLookRestoreDashboard) {
                        delete window.__meshcentralNewLookRestoreDashboard;
                        try { if (xxcurrentView === 43 && typeof go === 'function') go(1); } catch (error) {}
                    }
                }
            }, 10000);
            return;
        }
        if (!state) return;
        function release() {
            if (window.__meshcentralNewLookStartup !== state) return;
            window.clearTimeout(state.timer); window.clearInterval(state.wait);
            state.cover.remove(); state.style.remove(); delete window.__meshcentralNewLookStartup;
        }
        if (!waitForDashboard) { release(); return; }
        // The first iframe must seed its palette from the already themed host
        // before it can be shown. Avoid briefly exposing a white/black blank frame.
        var color = document.body.style.getPropertyValue('--mcd-canvas');
        if (/^#[0-9a-f]{6}$/i.test(color)) state.cover.style.setProperty('--mcd-startup-canvas',color);
        function ready() {
            try {
                var frame = document.getElementById('p43iframe'), doc = frame?.contentDocument;
                if (!document.body.classList.contains('meshcentralnewlook-page') ||
                    (frame?.contentWindow?.MeshCentralNewLookApp && (doc?.getElementById('fdApp')?.childElementCount || doc?.getElementById('fdLoading')?.hidden === false))) release();
            } catch (error) { /* The frame is still navigating. */ }
        }
        if (state.wait !== null) window.clearInterval(state.wait);
        state.wait = window.setInterval(ready, 25); ready();
    };

    // MeshCentral replaces the browser registry on every native plugin state change.
    // Retain the old exported functions long enough to undo their own DOM and handlers.
    plugin.watchLifecycle = function watchLifecycle() {
        var api = window.pluginHandler.meshcentralnewlook, state = window.__meshcentralNewLookLifetime;
        if (state) { state.api = api; return; }
        state = { api: api, timer: null };
        window.__meshcentralNewLookLifetime = state;
        state.timer = window.setInterval(function () {
            var runtime = window.pluginHandler?.meshcentralnewlook;
            if (runtime && !window.pluginHandler?.meshcentraldashboard && !window.pluginHandler?.meshcentralmoderndashboard) { state.api = runtime; return; }
            window.clearInterval(state.timer);
            delete window.__meshcentralNewLookLifetime;
            var old = state.api, root = document.body;
            // Run each teardown independently: a missing native page or one old handler must
            // not leave the remaining theme or a cross-plugin stylesheet behind.
            function safely(fn) { try { fn(); } catch (error) { /* Native components may already be gone. */ } }
            var dashboard = root?.classList.contains('meshcentralnewlook-page');
            safely(function () { old.startupCover(false); });
            safely(function () { old.setSelected(false); });
            safely(function () { old.setHostTheme(false); });
            safely(function () { old.setAppearance(false, {}); });
            safely(function () { old.styleNativeTitlePicture?.(false, false); });
            safely(function () { old.stylePluginFrames(false); });
            safely(function () { old.setSelectFallback(false); });
            safely(function () { old.styleDeviceList(false); });
            safely(function () {
                if (old.restoreNativeDefaults(dashboard) === false) {
                    var deferred = window.setInterval(function () {
                        if (window.pluginHandler?.meshcentralnewlook || old.restoreNativeDefaults(dashboard) !== false) window.clearInterval(deferred);
                    }, 1000);
                }
            });
            safely(function () {
                var watch = window.__meshcentralNewLookFit;
                if (watch) { watch.observer.disconnect(); window.removeEventListener('resize', watch.resize); delete window.__meshcentralNewLookFit; }
                var frame = document.getElementById('p43iframe');
                if (frame?.getAttribute('data-meshcentralnewlook-fit') === '1') {
                    var previous = frame.__meshcentralNewLookOriginalSize;
                    frame.removeAttribute('data-meshcentralnewlook-fit');
                    if (previous) { frame.style.height = previous.height; frame.style.maxHeight = previous.maxHeight; }
                    else frame.style.maxHeight = '';
                    delete frame.__meshcentralNewLookOriginalSize;
                }
                if (dashboard && typeof go === 'function') go(1);
                if (frame && (frame.getAttribute('src') || '').indexOf('pin=meshcentralnewlook') >= 0) frame.removeAttribute('src');
            });
            ['MainMenuMeshCentralNewLook','LeftMenuMeshCentralNewLook','MeshCentralNewLookSubMenuSpan',
                'MeshCentralNewLookHostStyle','meshcentralNewLookSettingsShortcut','meshcentralNewLookModeShortcut','MeshCentralNewLookNativeTheme'].forEach(function (id) {
                safely(function () { document.getElementById(id)?.remove(); });
            });
            if(window.__meshcentralNewLookModeRequest){window.clearTimeout(window.__meshcentralNewLookModeRequest.timer);delete window.__meshcentralNewLookModeRequest;}
            root?.classList.remove('meshcentralnewlook-page','meshcentralnewlook-theme','meshcentralnewlook-standard-masthead','mcd-custom-appearance','meshcentralnewlook-terms-in-menu');
            safely(function () {
                window.localStorage.removeItem('meshcentralnewlook.access');
                if (window.localStorage.getItem('meshcentral.page43plugin') === 'meshcentralnewlook') window.localStorage.removeItem('meshcentral.page43plugin');
            });
            delete window.__meshcentralNewLookStarted;
            delete window.__meshcentralNewLookStart;
            delete window.__meshcentralNewLookHome;
            delete window.__meshcentralNewLookRestoreDashboard;
            delete window.__meshcentralNewLookWatch; // Compatibility with older versions.
            safely(function () { if (typeof window.adjustPanels === 'function') window.adjustPanels(); });
        }, 125);
    };

    // Default selections are presentation defaults, not permanent changes to a user's
    // native WebState. Suppress only the automatic native setter's own storage writes.
    plugin.nativeDefault = function nativeDefault(name, before, value, apply) {
        var state = window.__meshcentralNewLookNativeDefaults || (window.__meshcentralNewLookNativeDefaults = {});
        if (!state[name]) state[name] = { before: before, value: value, saved: typeof getstore === 'function' ? getstore(name, null) : null };
        var original = typeof putstore === 'function' ? putstore : null;
        try {
            if (original) putstore = function (key, val) { if (key !== name && !(name === 'deviceView' && key === 'viewsize')) return original(key, val); };
            apply(value);
        } finally { if (original) putstore = original; }
    };

    plugin.restoreNativeDefaults = function restoreNativeDefaults(dashboardRemoved) {
        var state = window.__meshcentralNewLookNativeDefaults;
        delete window.__meshcentralNewLookNativeDefaults;
        if (state && typeof getstore === 'function') {
            var original = typeof putstore === 'function' ? putstore : null;
            try {
                if (original) putstore = function (key, val) { if (!['uiMode','deviceView','viewsize'].includes(key)) return original(key, val); };
                if (state.uiMode && getstore('uiMode', null) === (state.uiMode.saved ?? null) && typeof uiMode !== 'undefined' && Number(uiMode) === Number(state.uiMode.value) && typeof userInterfaceSelectMenu === 'function') userInterfaceSelectMenu(state.uiMode.before);
                var selector = document.getElementById('viewselect');
                if (state.deviceView && getstore('deviceView', null) === null && selector && Number(selector.value) === Number(state.deviceView.value) && typeof onDeviceViewChange === 'function') onDeviceViewChange(state.deviceView.before);
            } finally { if (original) putstore = original; }
        }
        // A temporary URL override is the only change made to a Classic desktop's view.
        // Respect existing native choices; never guess a previous preference for legacy installs.
        try {
            var key = 'meshcentralnewlook.nativeSiteStyle', marker = JSON.parse(window.sessionStorage.getItem(key) || 'null');
            var user = typeof userinfo !== 'undefined' ? userinfo?._id : null;
            if (!marker || marker.user !== user) return;
            var url = new URL(window.location.href);
            if (url.searchParams.get('sitestyle') !== '3') { window.sessionStorage.removeItem(key); return; }
            var view = typeof xxcurrentView !== 'undefined' ? xxcurrentView : 0;
            // Avoid interrupting existing remote desktop or terminal sessions.
            if (view === 11 || view === 12) return false;
            window.sessionStorage.removeItem(key);
            if (marker.previous === null) url.searchParams.delete('sitestyle');
            else if (['1','2'].includes(marker.previous)) url.searchParams.set('sitestyle', marker.previous);
            else return;
            if (dashboardRemoved) {
                url.searchParams.delete('meshcentralnewlook'); url.searchParams.set('viewmode', '1');
            }
            window.location.replace(url.toString());
        } catch (error) { /* Storage or navigation is unavailable. */ }
    };

    // Asks the server which tabs this user has and whether the dashboard is
    // their home page. MeshCentral's connection opens a little after the page.
    plugin.askStart = function askStart(mayOpen) {
        var tries = 0;
        var timer = window.setInterval(function () {
            var ready = false;
            try { ready = meshserver && meshserver.State === 2 && xxcurrentView > 0; } catch (error) { /* Not connected yet. */ }
            if (++tries > 600) { window.clearInterval(timer); return; }
            if (!window.pluginHandler?.meshcentralnewlook || window.pluginHandler?.meshcentraldashboard || window.pluginHandler?.meshcentralmoderndashboard) { window.clearInterval(timer); return; }
            if (!ready) return;
            window.clearInterval(timer);
            window.__meshcentralNewLookStart = function (result) {
                // The appearance uses Pulse's account menu and navigation. Select
                // the native Modern view once on a Classic desktop, not on mobile,
                // and never interrupt mandatory multifactor setup.
                var view = 0, blocked = false;
                try { view = xxcurrentView; } catch (error) { /* Best effort. */ }
                try { blocked = Boolean(features & 0x00040000) && count2factoraAuths() === 0; } catch (error) { /* Best effort. */ }
                // Continue the actual mode of the native sign-in screen in this
                // tab, even if it used the public default rather than an
                // explicit toggle. Consume it once, never on ordinary refresh
                // or navigation. The authenticated save retains both palettes.
                if(result.hostTheme===true&&!blocked&&!window.__meshcentralNewLookLoginModeAttempted){
                    window.__meshcentralNewLookLoginModeAttempted=true;
                    var requested=null;
                    try{
                        requested=window.sessionStorage?.getItem('meshcentralnewlook.authRenderMode.v2');
                        window.sessionStorage?.removeItem('meshcentralnewlook.authRenderMode.v2');
                    }catch(error){/* Optional tab storage. */}
                    try{
                        if(!['light','dark'].includes(requested))requested=localStorage.getItem('meshcentralnewlook.loginModePending');
                        localStorage.removeItem('meshcentralnewlook.loginModePending');
                    }catch(error){/* Legacy explicit-toggle fallback. */}
                    if(requested==='light'||requested==='dark'){
                        if(result.appearance?.mode===requested){
                            try{localStorage.setItem('meshcentralnewlook.loginMode.v1',requested);}catch(error){}
                        }else{
                            var requestId='meshcentralnewlook-login-mode-'+Date.now();
                            var handoff={id:requestId,result:result,mode:requested};
                            handoff.timer=window.setTimeout(function(){
                                if(window.__meshcentralNewLookLoginHandoff!==handoff)return;
                                delete window.__meshcentralNewLookLoginHandoff;
                                window.__meshcentralNewLookStart(result);
                            },5000);
                            window.__meshcentralNewLookLoginHandoff=handoff;
                            try{
                                meshserver.send({action:'plugin',plugin:'meshcentralnewlook',pluginaction:'saveAppearanceMode',requestId:requestId,mode:requested});
                                return;
                            }catch(error){
                                window.clearTimeout(handoff.timer);delete window.__meshcentralNewLookLoginHandoff;
                            }
                        }
                    }
                }
                if (result.hostTheme === true && !blocked && document.getElementById('uiViewButton7') &&
                    !document.getElementById('userDropdownButton')) {
                    var target = new URL(window.location.href);
                    if (target.searchParams.get('sitestyle') !== '3') {
                        // The temporary URL selects Pulse without altering native WebState.
                        try { window.sessionStorage.setItem('meshcentralnewlook.nativeSiteStyle', JSON.stringify({
                            user: typeof userinfo !== 'undefined' ? userinfo?._id : null, previous: target.searchParams.get('sitestyle')
                        })); } catch (error) { /* URL fallback. */ }
                        target.searchParams.set('sitestyle', '3');
                        if ((result.appearanceOnboarding || (mayOpen && result.open)) && view === 1) {
                            target.searchParams.set('viewmode', '43');
                            target.searchParams.set('meshcentralnewlook', '1');
                        }
                        window.location.replace(target.toString());
                        return;
                    }
                }
                // New accounts use the full-width top navigation. The legacy fixed-width
                // mode is temporarily mapped to the full-width top navigation,
                // preserving its saved value for rollback unless explicitly changed.
                if (result.hostTheme === true && !blocked && document.getElementById('userDropdownButton') &&
                    !document.body.classList.contains('is-mobile') && typeof getstore === 'function' &&
                    typeof userInterfaceSelectMenu === 'function') {
                    var savedLayout = getstore('uiMode', null);
                    if (savedLayout === null || Number(savedLayout) === 3) {
                        var desiredLayout = 2;
                        try { pluginHandler.meshcentralnewlook.nativeDefault('uiMode', typeof uiMode !== 'undefined' ? uiMode : (savedLayout === null ? 1 : 3), desiredLayout, userInterfaceSelectMenu); } catch (error) { /* Keep native layout if unavailable. */ }
                    }
                }
                // The native List view is the default when no device view is saved.
                // Never overwrite a user's explicit Columns, Desktops or Map choice.
                if (result.hostTheme === true && !blocked && document.getElementById('userDropdownButton') &&
                    !document.body.classList.contains('is-mobile') && typeof getstore === 'function' &&
                    getstore('deviceView', null) === null && typeof onDeviceViewChange === 'function') {
                    try { pluginHandler.meshcentralnewlook.nativeDefault('deviceView', Number(document.getElementById('viewselect')?.value) || 1, 2, onDeviceViewChange); } catch (error) { /* Keep native view if unavailable. */ }
                }
                // Default sort accompanies List; never override a stored explicit sort.
                // MeshCentral may have written its automatic Group value since startup.
                var sortWasUnset = window.__meshcentralNewLookSortWasUnset === true;
                delete window.__meshcentralNewLookSortWasUnset;
                if (result.hostTheme === true && !blocked && document.getElementById('userDropdownButton') &&
                    !document.body.classList.contains('is-mobile') && typeof getstore === 'function' &&
                    typeof onSortSelectChange === 'function' && typeof mainUpdate === 'function') {
                    var savedSort = getstore('sort', null), sortSelect = document.getElementById('sortselect');
                    if (sortSelect && sortSelect.options.length > 2 && (savedSort === null || (sortWasUnset && Number(savedSort) === 0))) {
                        // Save the first-use default through MeshCentral's native preference path.
                        sortSelect.selectedIndex = 2;
                        onSortSelectChange(false);
                        mainUpdate(4);
                    }
                }
                window.__meshcentralNewLookHome = result.tabs.length > 0 && result.open === true;
                pluginHandler.meshcentralnewlook.showNavigation(result.tabs.length > 0);
                pluginHandler.meshcentralnewlook.setHostTheme(result.hostTheme === true, result.customMasthead);
                pluginHandler.meshcentralnewlook.setAppearance(result.hostTheme === true, result.appearance);
                pluginHandler.meshcentralnewlook.syncNativeNavSelection?.();
                pluginHandler.meshcentralnewlook.styleNativeTitlePicture?.(result.hostTheme === true, result.nativeTitlePicture === true);
                if(result.hostTheme===true&&!blocked&&['dark','light'].includes(result.appearance?.mode)){
                    try{localStorage.setItem('meshcentralnewlook.loginMode.v1',result.appearance.mode);}catch(error){}
                }
                pluginHandler.meshcentralnewlook.styleDeviceList(result.hostTheme === true);
                if (result.hostTheme !== true) pluginHandler.meshcentralnewlook.restoreNativeDefaults();
                // MeshCentral asks users to set up two-factor sign-in before any other page.
                // Restore a Dashboard deep link only after the host theme is ready.
                var restore = window.__meshcentralNewLookRestoreDashboard === true;
                delete window.__meshcentralNewLookRestoreDashboard;
                var open = !blocked && result.tabs.length > 0 && ((view === 1 && (restore || result.appearanceOnboarding || (mayOpen && result.open))) || (view === 43 && restore));
                if (!open) {
                    if (restore && view === 43 && typeof go === 'function') go(1);
                    pluginHandler.meshcentralnewlook.startupCover?.(false);
                    return;
                }
                pluginHandler.meshcentralnewlook.openDashboard(!restore && mayOpen ? 'overview' : undefined);
                pluginHandler.meshcentralnewlook.startupCover?.(false, result.hostTheme === true);
                // Never leave someone on an empty home page.
                window.setTimeout(function () {
                    var frame = document.getElementById('p43iframe'), ok = false;
                    try { ok = Boolean(frame.contentWindow.MeshCentralNewLookApp); } catch (error) { /* Not loaded. */ }
                    if (!ok && document.body.classList.contains('meshcentralnewlook-page') && typeof go === 'function') go(1);
                }, 10000);
            };
            meshserver.send({ action: 'plugin', plugin: 'meshcentralnewlook', pluginaction: 'start', requestId: 'meshcentralnewlook-start' });
        }, 100);
    };

    plugin.installNavigation = function installNavigation() {
        var open = function (event) { if (event && event.preventDefault) event.preventDefault(); return pluginHandler.meshcentralnewlook.openDashboard(); };
        var known = null;
        try { known = window.localStorage.getItem('meshcentralnewlook.access'); } catch (error) { /* Storage can be disabled. */ }
        var devicesCell = document.getElementById('MainMenuMyDevices');
        if (!document.getElementById('MainMenuMeshCentralNewLook') && devicesCell && devicesCell.parentNode) {
            var cell = document.createElement('td');
            cell.id = 'MainMenuMeshCentralNewLook';
            cell.tabIndex = 0;
            cell.className = 'topbar_td style3x';
            cell.textContent = 'Dashboard';
            cell.onmouseup = function (event) { if (event.button === 0) open(event); };
            cell.onkeypress = function (event) { if (event.key === 'Enter') open(event); };
            if (known !== '1') cell.style.display = 'none';
            devicesCell.parentNode.insertBefore(cell, devicesCell);
        }
        var devices = document.getElementById('LeftMenuMyDevices');
        if (!document.getElementById('LeftMenuMeshCentralNewLook') && devices && devices.parentNode) {
            var item = devices.cloneNode(false);
            item.id = 'LeftMenuMeshCentralNewLook';
            item.title = 'Dashboard';
            item.className = devices.className.replace(/lbbuttonsel2?/g, '').replace(/\bactive\b/g, '');
            item.removeAttribute('data-target'); item.removeAttribute('onmouseup'); item.removeAttribute('onkeypress'); item.removeAttribute('onclick');
            item.innerHTML = document.getElementById('theme-stylesheet') ? '<i class="fa-solid fa-gauge-high me-2"></i>' : '<svg viewBox="0 0 24 24" width="38" height="38" style="margin:18px" fill="#2f7ed8"><path d="M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z"/></svg>';
            item.onclick = open;
            item.onkeypress = function (event) { if (event.key === 'Enter') open(event); };
            if (known !== '1') item.style.display = 'none';
            devices.parentNode.insertBefore(item, devices);
        }
    };

    plugin.showNavigation = function showNavigation(visible) {
        ['MainMenuMeshCentralNewLook', 'LeftMenuMeshCentralNewLook'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = visible ? '' : 'none'; });
        try { window.localStorage.setItem('meshcentralnewlook.access', visible ? '1' : '0'); } catch (error) { /* Storage can be disabled. */ }
        var menu = document.getElementById('uiSubmenu') || document.getElementById('userDropdownMenuContainer');
        var shortcut = document.getElementById('meshcentralNewLookSettingsShortcut');
        if (!visible) { if (shortcut) shortcut.remove(); return; }
        if (menu && !shortcut) {
            shortcut = document.createElement('div');
            shortcut.id = 'meshcentralNewLookSettingsShortcut';
            shortcut.className = 'userDropdownMenuItem';
            shortcut.setAttribute('role', 'button');
            shortcut.tabIndex = 0;
            var icon = document.createElement('i');
            icon.className = 'fa fa-cog userDropdownMenuIcon';
            icon.setAttribute('aria-hidden', 'true');
            var label = document.createElement('span');
            label.textContent = 'Dashboard Settings';
            shortcut.append(icon, label);
            var activate = function (event) {
                event.preventDefault(); event.stopPropagation();
                var toggle = document.getElementById('userDropdownButton'), dropdown = document.getElementById('userDropdownMenu');
                if (toggle && dropdown && (dropdown.classList.contains('show') || getComputedStyle(dropdown).display !== 'none')) toggle.click();
                pluginHandler.meshcentralnewlook.openDashboard('settings');
            };
            shortcut.addEventListener('click', activate);
            shortcut.addEventListener('keydown', function (event) { if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) activate(event); });
            menu.insertBefore(shortcut, menu.firstElementChild);
        }
    };

    plugin.updateModeShortcut = function updateModeShortcut(enabled, mode) {
        var item=document.getElementById('meshcentralNewLookModeShortcut');
        if(!enabled){if(item)item.remove();return;}
        var menu=document.getElementById('userDropdownMenuContainer') || document.getElementById('uiSubmenu');
        if(!menu)return;
        var next=mode==='light'?'dark':'light', label=next==='light'?'Light mode':'Dark mode';
        if(!item){
            item=document.createElement('div');item.id='meshcentralNewLookModeShortcut';item.className='userDropdownMenuItem';
            item.setAttribute('role','button');item.tabIndex=0;
            var icon=document.createElement('span');icon.setAttribute('aria-hidden','true');
            var text=document.createElement('span');item.append(icon,text);
            function activate(event){
                event.preventDefault();event.stopPropagation();
                if(item.getAttribute('aria-disabled')==='true'||!window.pluginHandler?.meshcentralnewlook||typeof meshserver==='undefined'||meshserver.State!==2)return;
                var desired=item.dataset.mode;
                var requestId='meshcentralnewlook-mode-'+Date.now();
                item.setAttribute('aria-disabled','true');
                var timer=window.setTimeout(function(){if(window.__meshcentralNewLookModeRequest?.id!==requestId)return;delete window.__meshcentralNewLookModeRequest;item.removeAttribute('aria-disabled');item.title='Could not save mode. Try again.';},10000);
                window.__meshcentralNewLookModeRequest={id:requestId,timer:timer};
                meshserver.send({action:'plugin',plugin:'meshcentralnewlook',pluginaction:'saveAppearanceMode',requestId:requestId,mode:desired});
            }
            item.addEventListener('click',activate);item.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&!e.repeat)activate(e);});
        }
        // The submenu belongs to native UI Settings; keep its toggle and menu adjacent.
        var uiSettings=menu.querySelector(':scope > .userDropdownUISettings');
        var uiSubmenu=document.getElementById('uiSubmenu');
        var anchor=uiSubmenu?.parentNode===menu?uiSubmenu:uiSettings;
        var before=anchor?anchor.nextElementSibling:menu.firstElementChild;
        if(item.parentNode!==menu || before!==item)menu.insertBefore(item,before);
        item.dataset.mode=next;item.setAttribute('aria-label',label);item.title=label;
        item.firstElementChild.setAttribute('class','userDropdownMenuIcon');item.firstElementChild.textContent=next==='light'?'☀':'☾';
        item.lastElementChild.textContent=label;
    };

    // The dashboard lives in MeshCentral's shared plugin page (43). A class on
    // <body> and one stylesheet make it look like a page of its own; other
    // plugins' and MeshCentral's elements are never edited.
    plugin.setSelected = function setSelected(enabled) {
        if (!document.getElementById('MeshCentralNewLookHostStyle')) {
            var style = document.createElement('style');
            style.id = 'MeshCentralNewLookHostStyle';
            style.textContent = 'body.meshcentralnewlook-page #p43 > h1, body.meshcentralnewlook-page #p43 > [id$="Title"], body.meshcentralnewlook-page #p43BackButton, body.meshcentralnewlook-page #ServerSubMenuSpan { display: none !important; }' +
                ' body.meshcentralnewlook-page:not(.meshcentralnewlook-theme) #MainMenuMeshCentralNewLook.fullselect { background-image: linear-gradient(95deg, #052EB0, #0463FB); background-size: 100% 3px; background-repeat: no-repeat; background-position: bottom; }' +
                ' body:not(.meshcentralnewlook-page) #MeshCentralNewLookSubMenuSpan { display: none !important; } #MeshCentralNewLookSubMenuSpan td.topbar_td { padding-left: 8px; padding-right: 8px; }';
            document.head.appendChild(style);
        }
        document.body.classList.toggle('meshcentralnewlook-page', enabled);
        var top = document.getElementById('MainMenuMeshCentralNewLook'), left = document.getElementById('LeftMenuMeshCentralNewLook');
        if (top) { top.classList.remove('style3sel', 'fullselect', 'semiselect'); if (enabled) top.classList.add('fullselect'); }
        if (left) { left.classList.remove('lbbuttonsel', 'lbbuttonsel2', 'active'); if (enabled) left.classList.add('lbbuttonsel2', 'active'); }
        if (enabled) {
            var clear = function () {
                if (!document.body.classList.contains('meshcentralnewlook-page')) return;
                ['MyDevices', 'MyAccount', 'MyEvents', 'MyFiles', 'MyUsers', 'MyServer', 'Inventory', 'ScriptTask', 'EndpointSecurity'].forEach(function (name) {
                    var m = document.getElementById('MainMenu' + name), l = document.getElementById('LeftMenu' + name);
                    if (m) m.classList.remove('fullselect', 'semiselect', 'style3sel');
                    if (l) l.classList.remove('lbbuttonsel', 'lbbuttonsel2', 'active');
                });
            };
            clear(); window.setTimeout(clear, 0); window.setTimeout(clear, 600);
        }
        try {
            var url = new URL(window.location.href);
            if (enabled) { url.searchParams.set('viewmode', '43'); url.searchParams.set('meshcentralnewlook', '1'); } else url.searchParams.delete('meshcentralnewlook');
            window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
        } catch (error) { /* Best effort. */ }
    };

    // The dashboard's tabs, as a sub-menu row like MeshCentral's own.
    plugin.setSubMenu = function setSubMenu(tabs, active) {
        var span = document.getElementById('MeshCentralNewLookSubMenuSpan'), server = document.getElementById('ServerSubMenuSpan');
        if (!span) {
            if (!server || !server.parentNode) return false;
            span = document.createElement('div');
            span.id = 'MeshCentralNewLookSubMenuSpan';
            span.innerHTML = '<table cellpadding="0" cellspacing="0" class="style1"><tr></tr></table>';
            server.parentNode.insertBefore(span, server.nextSibling);
        }
        var row = span.querySelector('tr');
        while (row.firstChild) row.removeChild(row.firstChild);
        tabs.forEach(function (tab) {
            var cell = document.createElement('td');
            cell.tabIndex = 0;
            cell.className = 'topbar_td ' + (tab.id === active ? 'style3sel' : 'style3x');
            cell.textContent = tab.label;
            var select = function () { try { document.getElementById('p43iframe').contentWindow.MeshCentralNewLookApp.selectTab(tab.id); } catch (error) { /* Not loaded. */ } };
            cell.onmouseup = select;
            cell.onkeypress = function (event) { if (event.key === 'Enter') select(); };
            row.appendChild(cell);
        });
        var end = document.createElement('td');
        end.className = 'topbar_td_end style3';
        end.innerHTML = '&nbsp;';
        row.appendChild(end);
        window.setTimeout(function () { window.pluginHandler?.meshcentralnewlook?.fitFrame(); }, 0);
        return true;
    };

    // Fill the window below the menus. MeshCentral rewrites the frame's height
    // when its layout changes, so fit again whenever that happens.
    plugin.fitFrame = function fitFrame() {
        var frame = document.getElementById('p43iframe');
        if (!frame) return;
        if ((frame.getAttribute('src') || '').indexOf('pin=meshcentralnewlook') < 0) {
            if (frame.getAttribute('data-meshcentralnewlook-fit') === '1') {
                frame.removeAttribute('data-meshcentralnewlook-fit');
                var previous = frame.__meshcentralNewLookOriginalSize;
                if (previous) { frame.style.height = previous.height; frame.style.maxHeight = previous.maxHeight; } else frame.style.maxHeight = '';
                delete frame.__meshcentralNewLookOriginalSize;
            }
            return;
        }
        var footer = document.getElementById('footer'), below = footer ? footer.offsetHeight : 0;
        var height = Math.max(320, Math.floor(window.innerHeight - below - Math.max(0, frame.getBoundingClientRect().top))) + 'px';
        if (frame.getAttribute('data-meshcentralnewlook-fit') !== '1') frame.__meshcentralNewLookOriginalSize = { height: frame.style.height, maxHeight: frame.style.maxHeight };
        frame.setAttribute('data-meshcentralnewlook-fit', '1');
        if (frame.style.height !== height) frame.style.height = height;
        if (frame.style.maxHeight !== height) frame.style.maxHeight = height;
        if (!window.__meshcentralNewLookFit) {
            var resize = function () { window.pluginHandler?.meshcentralnewlook?.fitFrame(); };
            var observer = new MutationObserver(function () { window.setTimeout(resize, 0); });
            observer.observe(frame, { attributes: true, attributeFilter: ['style', 'src'] });
            window.addEventListener('resize', resize);
            window.__meshcentralNewLookFit = { observer: observer, resize: resize };
        }
    };

    plugin.openDashboard = function openDashboard(desiredTab) {
        var tab = desiredTab === 'settings' || desiredTab === 'overview' ? desiredTab : null;
        if (typeof goPlugin !== 'function') return false;
        var before = document.getElementById('p43iframe');
        // Native goPlugin always replaces the iframe URL, which blanks an already
        // rendered dashboard on return from My Devices or another native page.
        var cached = null;
        if (before && (before.getAttribute('src') || '').indexOf('pin=meshcentralnewlook') >= 0) {
            try {
                var app = before.contentWindow.MeshCentralNewLookApp;
                if (app && before.contentDocument.querySelector('#fdTabs [data-tab]')) cached = app;
            } catch (error) { /* Navigate normally for an unloaded or inaccessible frame. */ }
        }
        if (cached && document.body.classList.contains('meshcentralnewlook-page')) { cached.selectTab(tab); return false; }
        if (cached && typeof go === 'function') go(43);
        else {
            cached = null;
            if (tab) try { window.sessionStorage.setItem('meshcentralnewlook.tab', tab); } catch (error) {}
            goPlugin('meshcentralnewlook', 'Dashboard');
        }
        var view = 43;
        try { view = xxcurrentView; } catch (error) { /* Best effort. */ }
        if (view !== 43) return false; // MeshCentral refused, for example to ask for two-factor setup
        try { window.localStorage.setItem('meshcentral.page43plugin', 'meshcentralnewlook'); } catch (error) { /* Storage can be disabled. */ }
        pluginHandler.meshcentralnewlook.setSelected(true);
        window.setTimeout(function () { window.pluginHandler?.meshcentralnewlook?.fitFrame(); }, 0);
        if (cached) { cached.selectTab(tab); return false; }
        if (tab) {
            var tries = 0;
            var timer = window.setInterval(function () {
                var frame = document.getElementById('p43iframe');
                if (++tries > 100 || !window.pluginHandler?.meshcentralnewlook || !document.body.classList.contains('meshcentralnewlook-page') || !frame || (frame.getAttribute('src') || '').indexOf('pin=meshcentralnewlook') < 0) { window.clearInterval(timer); return; }
                try {
                    if (frame.contentWindow.MeshCentralNewLookApp && frame.contentDocument.querySelector('#fdTabs [data-tab]')) {
                        window.clearInterval(timer);
                        frame.contentWindow.MeshCentralNewLookApp.selectTab(tab);
                    }
                } catch (error) { /* Still loading. */ }
            }, 100);
        }
        return false;
    };

    // Native Pulse's HTML marks Devices active at first paint; native go()
    // updates lbbuttonsel/lbbuttonsel2 but does not clear that initial active
    // class. Repair only stale selection on the built-in main entries.
    plugin.syncNativeNavSelection = function syncNativeNavSelection() {
        if (!document.body?.classList.contains('meshcentralnewlook-theme')) return;
        var entries = ['MyDevices','MyAccount','MyEvents','MyFiles','MyUsers','MyServer']
            .map(function(name){ return document.getElementById('LeftMenu'+name); }).filter(Boolean);
        var selected = function(item){ return item.classList.contains('lbbuttonsel') || item.classList.contains('lbbuttonsel2'); };
        if (!entries.some(selected)) return;
        entries.forEach(function(item){
            if (!selected(item)) {
                item.classList.remove('active');
                if (item.getAttribute('aria-current') === 'page') item.removeAttribute('aria-current');
            }
        });
    };
    plugin.goPageEnd = function goPageEnd() {
        window.pluginHandler?.meshcentralnewlook?.syncNativeNavSelection?.();
    };

    plugin.goPageStart = function goPageStart(page) {
        if (page !== 43) {
            try { document.getElementById('p43iframe')?.contentWindow.MeshCentralNewLookApp?.restoreAppearance(); } catch (error) { /* Another plugin may own the frame. */ }
            pluginHandler.meshcentralnewlook.setSelected(false);
            return;
        }
        window.setTimeout(function () {
            var frame = document.getElementById('p43iframe');
            if (frame && window.pluginHandler?.meshcentralnewlook && (frame.getAttribute('src') || '').indexOf('pin=meshcentralnewlook') < 0) { pluginHandler.meshcentralnewlook.setSelected(false); pluginHandler.meshcentralnewlook.fitFrame(); }
        }, 0);
    };

    plugin.receiveMessage = function receiveMessage(server, message) {
        // A start or saveStartPage reply includes the account's effective, permission-checked home.
        if (message.ok && Array.isArray(message.result?.tabs) && typeof message.result.open === 'boolean') {
            window.__meshcentralNewLookHome = message.result.tabs.length > 0 && message.result.open;
        }
        var loginHandoff=window.__meshcentralNewLookLoginHandoff;
        if(loginHandoff&&message.requestId===loginHandoff.id){
            window.clearTimeout(loginHandoff.timer);delete window.__meshcentralNewLookLoginHandoff;
            if(message.ok){
                Object.assign(loginHandoff.result,message.result);
                try{
                    if(['light','dark'].includes(loginHandoff.result.appearance?.mode))localStorage.setItem('meshcentralnewlook.loginMode.v1',loginHandoff.result.appearance.mode);
                }catch(error){}
            }
            window.__meshcentralNewLookStart?.(loginHandoff.result);
            return;
        }
        var pendingMode=window.__meshcentralNewLookModeRequest;
        if(pendingMode && message.requestId===pendingMode.id){
            window.clearTimeout(pendingMode.timer);delete window.__meshcentralNewLookModeRequest;
            var shortcut=document.getElementById('meshcentralNewLookModeShortcut');shortcut?.removeAttribute('aria-disabled');
            if(message.ok && document.body.classList.contains('meshcentralnewlook-theme')){
                var api=window.pluginHandler?.meshcentralnewlook;
                api?.setAppearance(true,message.result.appearance);
                try{localStorage.setItem('meshcentralnewlook.loginMode.v1',message.result.appearance.mode);}catch(error){}
                var current=document.getElementById('p43iframe');
                try{current.contentWindow.MeshCentralNewLookApp?.adoptAppearance(message.result);}catch(error){/* Another plugin is open. */}
            }else if(shortcut)shortcut.title=message.error||'Could not save mode.';
            return;
        }
        if (message.requestId === 'meshcentralnewlook-start') {
            if (message.ok && window.__meshcentralNewLookStart) window.__meshcentralNewLookStart(message.result);
            else {
                if (window.__meshcentralNewLookRestoreDashboard) {
                    delete window.__meshcentralNewLookRestoreDashboard;
                    try { if (xxcurrentView === 43 && typeof go === 'function') go(1); } catch (error) {}
                }
                window.pluginHandler?.meshcentralnewlook?.startupCover(false);
            }
            return;
        }
        var frame = document.getElementById('p43iframe');
        try { frame.contentWindow.MeshCentralNewLookApp.receive(message); } catch (error) { /* Closed or loading. */ }
    };

    plugin.exports = ['onWebUIStartupEnd', 'startupCover', 'watchLifecycle', 'nativeDefault', 'restoreNativeDefaults', 'askStart', 'setHostTheme', 'setAppearance', 'setSelectFallback', 'stylePluginFrames', 'styleLegacyArtwork', 'styleDeviceList', 'styleNativeTitlePicture', 'osIcon', 'updateModeShortcut', 'installNavigation', 'showNavigation', 'setSelected', 'setSubMenu', 'fitFrame', 'openDashboard', 'goPageStart', 'goPageEnd', 'syncNativeNavSelection', 'receiveMessage'];
    return plugin;
};
