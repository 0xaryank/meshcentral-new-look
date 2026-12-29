'use strict';
// Browser export, serialized by MeshCentral. Presentation only: same-origin plugin admin frames.
module.exports = function stylePluginFrames(enabled) {
    var root = document.body;
    if (!root) return;
    var state = root.meshcentralNewLookFrameTheme;
    var id = 'mcd-plugin-frame-theme', marker = 'mcd-plugin-frame';
    function frameDocument(frame) {
        try {
            var doc = frame.contentDocument, url = new URL(doc.location.href);
            if (url.origin !== window.location.origin || !/\/pluginadmin\.ashx$/.test(url.pathname)) return null;
            var pin = url.searchParams.get('pin');
            if (!pin || pin === 'meshcentralnewlook' || !/^[a-zA-Z0-9_-]{1,64}$/.test(pin)) return null;
            return doc;
        } catch (e) { return null; } // Never style foreign origins, nested mail previews or other frames.
    }
    // A plugin document can paint long before its load event (images, fonts,
    // scripts). Only cover same-origin plugin admin navigations we can theme.
    function targetUrl(frame) {
        try {
            var raw = frame.getAttribute?.('src');
            if (!raw) return null;
            var url = new URL(raw, window.location.href), pin = url.searchParams.get('pin');
            if (url.origin !== window.location.origin || !/\/pluginadmin\.ashx$/.test(url.pathname) ||
                !pin || pin === 'meshcentralnewlook' || !/^[a-zA-Z0-9_-]{1,64}$/.test(pin)) return null;
            return url.href;
        } catch (e) { return null; }
    }
    function reveal(frame) {
        if (!state?.pending?.has(frame)) return;
        window.clearTimeout(state.pending.get(frame)); state.pending.delete(frame);
        frame.removeAttribute('data-mcd-frame-loading');
    }
    function cover(frame) {
        reveal(frame);
        if (!targetUrl(frame)) return;
        frame.setAttribute('data-mcd-frame-loading','1');
        // Failure or unusually slow third-party resources must never lock its page.
        state.pending.set(frame, window.setTimeout(function () { reveal(frame); }, 8000));
    }
    function clear(frame) {
        var doc = frameDocument(frame);
        if (!doc) return;
        var style = doc.getElementById(id);
        if (style && style.getAttribute('data-mcd-owner') === 'dashboard') {
            style.remove();
            window.pluginHandler?.meshcentralnewlook?.setSelectFallback?.(false, doc);
            doc.documentElement.classList.remove(marker);
            doc.documentElement.classList.remove('mcd-frame-light');
            for(var family of ['bento','matrix','form'])doc.documentElement.classList.remove('mcd-frame-'+family);
        }
    }
    if (enabled !== true) {
        if (state) {
            state.observer.disconnect();
            state.frames.forEach(function (listener, frame) { frame.removeEventListener('load', listener); reveal(frame); clear(frame); });
            delete root.meshcentralNewLookFrameTheme;
        }
        return;
    }
    function apply(frame) {
        var doc = frameDocument(frame);
        if (!doc || !doc.head || !doc.body) return;
        var style = doc.getElementById(id);
        if (style && style.getAttribute('data-mcd-owner') !== 'dashboard') return;
        if (!style) {
            style = doc.createElement('style');
            style.id = id;
            style.setAttribute('data-mcd-owner', 'dashboard');
            doc.head.append(style);
        }
        var tokens = { canvas:'#000000', surface:'62 66 71', accent:'#052eb0', focus:'#8faaff', gradient:'linear-gradient(95deg,#052eb0,#0463fb)', 'on-accent':'#fff', scheme:'dark', ink:'#edf0f2', muted:'#aab2b9', edge:'#ffffff1c', line:'#ffffff16','card-top':'#3E42474D','card-bottom':'#3E424730' };
        var parentStyles = getComputedStyle(root);
        for (var key of Object.keys(tokens)) {
            var value = parentStyles.getPropertyValue('--mcd-'+key).trim();
            if (key === 'surface' ? /^\d{1,3} \d{1,3} \d{1,3}$/.test(value) && value.split(' ').every(function (n) { return Number(n) <= 255; }) : key === 'gradient' ? /^linear-gradient\(95deg,\s*#[0-9a-f]{6},\s*#[0-9a-f]{6}\)$/i.test(value) : key === 'scheme' ? /^(?:light|dark)$/.test(value) : /^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|#[0-9a-f]{8})$/i.test(value)) tokens[key] = value;
        }
        // Values are the dashboard's fixed palette tokens; only this stylesheet is modified.
        style.textContent = 'html.'+marker+'{' + Object.keys(tokens).map(function (k) { return '--mcpf-'+k+':'+tokens[k]+';'; }).join('') + '}' + `
html.mcd-plugin-frame {
 color-scheme: var(--mcpf-scheme);

 --mcpf-panel:color-mix(in srgb,var(--mcpf-canvas) 42%,rgb(var(--mcpf-surface)) 58%);
 --mcpf-hover:color-mix(in srgb,var(--mcpf-canvas) 30%,rgb(var(--mcpf-surface)) 70%);

 --mcpf-glass:linear-gradient(155deg,var(--mcpf-card-top),var(--mcpf-card-bottom));
  --mcpf-critical:#DB2802; --mcpf-warning:#FACD05; --mcpf-good:#187311;
 --bs-body-bg:var(--mcpf-canvas)!important; --bs-body-color:var(--mcpf-ink)!important;
 --bs-emphasis-color:var(--mcpf-ink)!important; --bs-secondary-color:var(--mcpf-muted)!important;
 --bs-secondary-bg:var(--mcpf-panel)!important; --bs-tertiary-bg:var(--mcpf-hover)!important;
 --bs-border-color:var(--mcpf-edge)!important; --bs-link-color:var(--mcpf-focus)!important;
 --bs-link-hover-color:var(--mcpf-focus)!important; --bs-warning:var(--mcpf-warning)!important;
 --bs-danger:var(--mcpf-critical)!important; --bs-success:var(--mcpf-good)!important;
 --bs-body-color-rgb:237,240,242!important; --bs-emphasis-color-rgb:237,240,242!important;
 --bs-secondary-color-rgb:170,178,185!important;
 background:var(--mcpf-canvas)!important; color:var(--mcpf-ink)!important;
}
html.mcd-plugin-frame body { background:var(--mcpf-canvas)!important;color:var(--mcpf-ink)!important;font:14px/1.45 "Segoe UI",system-ui,sans-serif!important; }
html.mcd-plugin-frame,html.mcd-plugin-frame *{scrollbar-width:none!important}
html.mcd-plugin-frame::-webkit-scrollbar,html.mcd-plugin-frame *::-webkit-scrollbar{width:0!important;height:0!important;display:none!important}
html.mcd-plugin-frame :is(h1,h2,h3,h4,h5,h6,.inv-title,.es-title,.es-page-title){color:var(--mcpf-ink)!important;background:transparent!important}
html.mcd-plugin-frame :is(.text-muted,.text-secondary,.inv-muted,.inv-subtitle,.es-muted,.es-sub,.inv-offline,.mut,.inv-empty,.es-empty){color:var(--mcpf-muted)!important}
html.mcd-plugin-frame a,html.mcd-plugin-frame .lnk.name{color:var(--mcpf-ink)!important}
html.mcd-plugin-frame a:hover,html.mcd-plugin-frame .lnk.name:hover{color:var(--mcpf-focus)!important}
html.mcd-plugin-frame :is(.card,.box,.inv-card,.es-card,.cards button,.inv-form-group,.es-section,.inv-section){
 background:var(--mcpf-glass)!important;border:1px solid var(--mcpf-line)!important;border-radius:7px!important;color:var(--mcpf-ink)!important;
 box-shadow:inset 0 1px #ffffff08!important;backdrop-filter:blur(12px);
}
html.mcd-plugin-frame :is(.inv-section,.es-section){padding:12px!important;}
html.mcd-plugin-frame :is(.inv-section,.es-section)>h2{padding:0 0 8px!important;border-bottom:1px solid var(--mcpf-line)!important}
html.mcd-plugin-frame :is(.inv-card,.es-card,.cards button){min-height:52px;padding:9px 12px!important;text-align:left;color:var(--mcpf-ink)!important}
html.mcd-plugin-frame :is(.inv-card,.es-card,.cards button)[aria-pressed=true]{outline:none!important;border-color:var(--mcpf-accent)!important;box-shadow:inset 0 0 0 1px var(--mcpf-accent)!important}
html.mcd-plugin-frame :is(.inv-card,.es-card,.cards button):hover{background:rgb(var(--mcpf-surface)/.44)!important}
html.mcd-plugin-frame :is(.inv-card-label,.es-card-label){color:var(--mcpf-muted)!important}
html.mcd-plugin-frame :is(.inv-toolbar,.es-toolbar,.stbar,.inv-review-tools,.inv-tabbar,.es-tabs,.nav-tabs){
 background:var(--mcpf-glass)!important;border:1px solid var(--mcpf-line)!important;border-radius:7px!important;padding:6px 8px!important;
 backdrop-filter:blur(12px) saturate(1.05);color:var(--mcpf-ink)!important;
}
html.mcd-plugin-frame :is(.nav-tabs,.inv-tabs,.es-tabs){gap:4px!important;border-bottom:1px solid var(--mcpf-line)!important;}
html.mcd-plugin-frame :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link,button){color:var(--mcpf-ink)!important;background:transparent!important;border:1px solid transparent!important;border-radius:5px!important;padding:7px 12px!important;}
html.mcd-plugin-frame.mcd-frame-bento :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link,button){border-radius:999px!important}
html.mcd-plugin-frame.mcd-frame-matrix :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link,button){border-radius:4px!important}
html.mcd-plugin-frame.mcd-frame-form :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link,button){border-radius:8px!important}
/* A visible hover surface uses the same outline as the selected tab;
   selected family colors remain untouched. */
html.mcd-plugin-frame :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link,button):not(.active,[aria-current=page],[aria-selected=true],[aria-pressed=true],:disabled):is(:hover,:focus-visible){background:var(--mcpf-hover)!important;border-color:var(--mcpf-edge)!important}
html.mcd-plugin-frame :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link.active,[aria-current=page],[aria-selected=true],[aria-pressed=true]){background:var(--mcpf-hover)!important;border-color:var(--mcpf-edge)!important}
html.mcd-plugin-frame :is(.btn,.inv-button,.es-button):not(.btn-close,.inv-link,.lnk,.inv-card,.es-card,.nav-link){
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border:1px solid var(--mcpf-edge)!important;border-radius:5px!important;font:inherit!important;
 box-shadow:none!important;min-height:30px;
}
html.mcd-plugin-frame :is(.btn,.inv-button,.es-button):not(:disabled,.btn-close,.inv-link,.lnk,.inv-card,.es-card,.nav-link,.btn-primary,.btn-danger):hover{background:var(--mcpf-hover)!important;border-color:var(--mcpf-focus)!important}
html.mcd-plugin-frame .btn-primary:not(:disabled){background:var(--mcpf-gradient)!important;color:var(--mcpf-on-accent)!important;border-color:transparent!important}
html.mcd-plugin-frame .btn-danger:not(:disabled){background:linear-gradient(95deg,#9a1e09,#db2802)!important;color:#fff!important;border-color:transparent!important}
/* Preserve colored action gradients and contrasting text on hover. */
html.mcd-plugin-frame :is(.btn-primary,.btn-danger):not(:disabled):hover{filter:brightness(1.10)!important}
html.mcd-plugin-frame :is(.btn-primary,.btn-danger):not(:disabled):active{filter:brightness(.96)!important}
html.mcd-plugin-frame :is(.btn,.inv-button,.es-button):disabled{opacity:.48!important;cursor:default!important}
html.mcd-plugin-frame :is(.form-control,.form-select,input:not([type=checkbox],[type=radio],[type=range],[type=hidden],[type=button],[type=submit],[type=file]),select,textarea){
 background-color:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border-color:var(--mcpf-edge)!important;border-radius:5px!important;font:inherit;
}
html.mcd-plugin-frame select{color-scheme:var(--mcpf-scheme)!important;accent-color:var(--mcpf-accent)}
html.mcd-plugin-frame select :is(option,optgroup){background-color:var(--mcpf-panel);color:var(--mcpf-ink)}

/* Theme-colored native select picker; leave multi-select/listboxes native. */
html.mcd-plugin-frame select option:checked { background-color: var(--mcpf-accent); color:var(--mcpf-on-accent,#fff); }
@supports (appearance: base-select) {
    html.mcd-plugin-frame select:not([multiple]):not([size]), html.mcd-plugin-frame select:not([multiple]):not([size])::picker(select) {
        appearance: base-select; color:var(--mcpf-ink); background:var(--mcpf-panel); border-color:var(--mcpf-edge);
    }
    html.mcd-plugin-frame select:not([multiple]):not([size])::picker(select) {
        border:1px solid var(--mcpf-edge); border-radius:6px; padding:4px; box-shadow:0 6px 20px #0002;
    }
    html.mcd-plugin-frame select:not([multiple]):not([size])::picker-icon { color:var(--mcpf-ink); }
    html.mcd-plugin-frame select:not([multiple]):not([size]) option { background:transparent; color:var(--mcpf-ink); padding:5px 9px; border-radius:4px; }
    html.mcd-plugin-frame select:not([multiple]):not([size]) option:not(:disabled):checked {
        background:var(--mcpf-gradient); color:var(--mcpf-on-accent,#fff);
    }
    html.mcd-plugin-frame select:not([multiple]):not([size]) option:not(:disabled,:checked):is(:hover,:focus) {
        background:color-mix(in srgb,var(--mcpf-ink) 13%,transparent); color:var(--mcpf-ink);
    }
    html.mcd-plugin-frame select:not([multiple]):not([size]) option::checkmark { color:var(--mcpf-on-accent,#fff); }
}

html.mcd-plugin-frame :is(.select2-dropdown,.select2-selection,.select2-search__field){background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border-color:var(--mcpf-edge)!important}
html.mcd-plugin-frame :is(.select2-selection__rendered,.select2-results__option){color:var(--mcpf-ink)!important}
html.mcd-plugin-frame .select2-results__option--highlighted{background:color-mix(in srgb,var(--mcpf-ink) 13%,transparent)!important;color:var(--mcpf-ink)!important}
html.mcd-plugin-frame .select2-results__option:is([aria-selected=true],.select2-results__option--selected){background:var(--mcpf-gradient)!important;color:var(--mcpf-on-accent,#fff)!important}
html.mcd-plugin-frame :is(input,textarea)::placeholder{color:var(--mcpf-muted)!important}
html.mcd-plugin-frame .form-select:not([multiple]){--bs-form-select-bg-img:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%23aab2b9' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3E%3C/svg%3E")!important}

html.mcd-plugin-frame :is(input[type=checkbox],input[type=radio]){accent-color:var(--mcpf-accent)}
html.mcd-plugin-frame .form-check-input:checked{background-color:var(--mcpf-accent)!important;border-color:var(--mcpf-accent)!important}
html.mcd-plugin-frame :is(button,a,input,select,textarea,[tabindex]):focus-visible{outline:2px solid var(--mcpf-focus)!important;outline-offset:1px;box-shadow:none!important}
html.mcd-plugin-frame :is(input:not([type=hidden],[type=button],[type=submit],[type=reset],[type=image],[type=file],[type=color],[type=range],[type=checkbox],[type=radio]),textarea,select):focus{border-color:var(--mcpf-focus)!important;outline:2px solid var(--mcpf-focus)!important;outline-offset:-2px!important;box-shadow:none!important}
html.mcd-plugin-frame :is(.table,table.inv-table,table.es-table,main table){
 --bs-table-bg:transparent!important;--bs-table-color:var(--mcpf-ink)!important;--bs-table-border-color:var(--mcpf-line)!important;
 --bs-table-striped-bg:rgb(var(--mcpf-surface)/.10)!important;--bs-table-hover-bg:rgb(var(--mcpf-surface)/.30)!important;--bs-table-hover-color:var(--mcpf-ink)!important;
 color:var(--mcpf-ink)!important;background:var(--mcpf-glass)!important;border-color:var(--mcpf-line)!important;
}
html.mcd-plugin-frame :is(.table,.inv-table,.es-table,main table) :is(th,td){color:var(--mcpf-ink)!important;border-color:var(--mcpf-line)!important;box-shadow:none!important;background:transparent!important}
html.mcd-plugin-frame :is(.table,.inv-table,.es-table,main table) th{
 color:var(--mcpf-ink)!important;background:color-mix(in srgb,var(--mcpf-panel) 98%,transparent)!important;
 border-bottom:1px solid var(--mcpf-edge)!important;
}
/* Endpoint Security's device list uses a scrolling outer body and an
   unconstrained overflow:auto table wrapper. Native sticky header cells
   therefore stick to the wrong scroll container. Bound only this list's
   wrapper; leave standalone detail, policy and audit tables alone. */
html.mcd-plugin-frame #esRoot #esBody:has(>.es-table-wrap:not(.standalone)>.es-table.fit>thead){display:flex;flex-direction:column;min-height:0}
html.mcd-plugin-frame #esRoot #esBody:has(>.es-table-wrap:not(.standalone)>.es-table.fit>thead)>:not(.es-table-wrap){flex:0 0 auto}
html.mcd-plugin-frame #esRoot #esBody>.es-table-wrap:not(.standalone):has(>.es-table.fit>thead){flex:0 1 auto;min-height:0;overflow:auto;isolation:isolate}
html.mcd-plugin-frame #esRoot #esBody>.es-table-wrap:not(.standalone):has(>.es-table.fit>thead>tr)>table.es-table.fit{border-collapse:separate;border-spacing:0}
html.mcd-plugin-frame #esRoot #esBody>.es-table-wrap:not(.standalone)>.es-table.fit>thead>tr>th{position:sticky;top:0;z-index:2;background:var(--mcpf-panel)!important}
@media(max-height:420px){
 html.mcd-plugin-frame #esRoot #esBody>.es-table-wrap:not(.standalone):has(>.es-table.fit>tbody>tr:nth-child(3)){min-height:110px}
}
/* Keep the select-all row clear of the rounded table corner. */
html.mcd-plugin-frame .es-table:has(thead th:first-child>input[aria-label="Select all on this page"]) thead th{padding-block:8px!important}
html.mcd-plugin-frame .es-table:has(thead th:first-child>input[aria-label="Select all on this page"]) :is(thead th,tbody td):first-child{padding-inline-start:8px!important}
/* ScriptTask 2.x uses a dedicated .pk selection cell. Remove the inline
   baseline offset from Bootstrap's checkbox, preserving column padding. */
html.mcd-plugin-frame #main table:has(thead th.pk>#pk-all) :is(thead th.pk,tbody td.pk){vertical-align:middle!important}
html.mcd-plugin-frame #main table:has(thead th.pk>#pk-all) :is(thead th.pk,tbody td.pk)>input.form-check-input[type=checkbox]{display:block!important;float:none!important;margin:0 auto!important}
html.mcd-plugin-frame :is(.table,.inv-table,.es-table,main table) tbody tr:hover>td{background:rgb(var(--mcpf-surface)/.30)!important}
html.mcd-plugin-frame :is(.inv-table.fit,.es-table.fit,main table) :is(th,td):last-child{width:auto!important}
html.mcd-plugin-frame :is(.inv-table-wrap,.es-table-wrap,.scroll){border:1px solid var(--mcpf-line);border-radius:7px;scrollbar-gutter:auto}
html.mcd-plugin-frame :is(.badge,.inv-badge,.inv-review-badge,.es-badge){
 --mcpf-badge-ink:#89959f;display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap;
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border:1px solid var(--mcpf-edge)!important;
 padding:4px 8px!important;min-height:24px;border-radius:5px!important;font-weight:600!important;font-size:12px!important;
}
html.mcd-plugin-frame :is(.text-bg-success,.badge.bg-success,.inv-badge.assigned,.inv-badge.available,.es-badge.ok){--mcpf-badge-ink:var(--mcpf-good)}
html.mcd-plugin-frame :is(.text-bg-danger,.badge.bg-danger,.inv-badge.lost-stolen,.es-badge.bad){--mcpf-badge-ink:var(--mcpf-critical)}
html.mcd-plugin-frame :is(.text-bg-warning,.badge.bg-warning,.inv-review-badge,.inv-badge.in-repair,.es-badge.warn){--mcpf-badge-ink:var(--mcpf-warning)}
html.mcd-plugin-frame :is(.text-bg-info,.badge.bg-info,.es-badge.info){--mcpf-badge-ink:var(--mcpf-focus)}
html.mcd-plugin-frame :is(.inv-badge.discovered,.inv-badge.retired){--mcpf-badge-ink:#89959f}
html.mcd-plugin-frame :is(.badge,.inv-badge,.inv-review-badge,.es-badge)::before{
 content:"";display:inline-block;flex:none;width:9px;height:9px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--mcpf-badge-ink) 70%,#fff 30%) 0 38%,var(--mcpf-badge-ink) 45% 100%);
}
html.mcd-plugin-frame :is(.inv-modal,.es-modal,.modal-content,dialog,.stdlg,.dropdown-menu,.inv-menu,.es-secret){
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border:1px solid var(--mcpf-edge)!important;border-radius:7px!important;
}
html.mcd-plugin-frame :is(.inv-modal-header,.inv-modal-footer,.es-modal-head,.es-modal-foot,.modal-header,.modal-footer,.dh,.df){background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border-color:var(--mcpf-line)!important}
html.mcd-plugin-frame .btn-close{filter:invert(1) grayscale(1)!important}
html.mcd-plugin-frame.mcd-frame-light .btn-close{filter:grayscale(1)!important}
html.mcd-plugin-frame.mcd-frame-light{--bs-body-color-rgb:32,38,46!important;--bs-emphasis-color-rgb:32,38,46!important;--bs-secondary-color-rgb:77,88,99!important}
html.mcd-plugin-frame.mcd-frame-light :is(.text-white,.text-light):not(.btn-primary,.btn-danger,.badge){color:var(--mcpf-ink)!important}
/* Semantic fill/dot colors stay unchanged. Text needs a darker companion on light glass. */
html.mcd-plugin-frame.mcd-frame-light {
 --bs-warning-rgb:115,90,0!important; --bs-success-rgb:21,94,14!important; --bs-danger-rgb:166,37,12!important;
}
html.mcd-plugin-frame.mcd-frame-light :is(.text-warning:not(.badge),.inv-card.attention .inv-card-value,.es-card.warn .es-card-value){color:#735a00!important}
html.mcd-plugin-frame.mcd-frame-light :is(.text-success:not(.badge),.es-card.ok .es-card-value){color:#155e0e!important}
html.mcd-plugin-frame.mcd-frame-light :is(.text-danger:not(.badge),.es-card.bad .es-card-value){color:#a6250c!important}
html.mcd-plugin-frame.mcd-frame-light .form-select:not([multiple]){--bs-form-select-bg-img:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%234d5863' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3E%3C/svg%3E")!important}

html.mcd-plugin-frame:has(dialog[open]),html.mcd-plugin-frame:has(dialog[open]) body{overflow:hidden!important;overscroll-behavior:none}
html.mcd-plugin-frame dialog{overscroll-behavior:contain}
/* Match the parent shell guard across iframe and host. */
html.mcd-plugin-frame :is(.inv-modal-backdrop,.es-modal-backdrop){background:rgba(0,0,0,.55)!important;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
html.mcd-plugin-frame dialog::backdrop{background:rgba(0,0,0,.55)!important;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
html.mcd-plugin-frame .modal-backdrop.show{background:rgba(0,0,0,.55)!important;opacity:1!important;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}

html.mcd-plugin-frame:has(.inv-modal-backdrop:not(.inv-hidden),.es-modal-backdrop) :is(.inv-table-wrap,.inv-settings-panel,.inv-detail,.es-body,.es-table-wrap){overflow:hidden!important}
html.mcd-plugin-frame :is(.inv-modal-body,.es-modal,dialog){overscroll-behavior:contain}
/* Host coordinates are provided only while a supported plugin modal is open. */
html.mcd-plugin-frame[style*="--mcd-modal-center-x"] :is(dialog[open],.inv-modal-backdrop>.inv-modal,.es-modal-backdrop>.es-modal,.modal.show .modal-dialog){
 position:fixed!important;inset:auto!important;margin:0!important;
 left:var(--mcd-modal-center-x,50%)!important;top:var(--mcd-modal-center-y,50%)!important;
 transform:translate(-50%,-50%)!important;
 max-width:min(94vw,var(--mcd-modal-center-max-width,94vw))!important;
 max-height:min(88vh,var(--mcd-modal-center-max-height,88vh))!important;
 min-height:0;
}

html.mcd-plugin-frame .inv-mail-frame{background:#fff!important} /* Keep actual message preview independent. */

html.mcd-plugin-frame:is(.mcd-frame-bento,.mcd-frame-matrix,.mcd-frame-form){--mcpf-panel:rgb(var(--mcpf-surface));--mcpf-hover:color-mix(in srgb,var(--mcpf-panel) 93%,var(--mcpf-ink) 7%);--mcpf-glass:var(--mcpf-panel)}
html.mcd-plugin-frame.mcd-frame-bento :is(.card,.box,.inv-card,.es-card,.inv-section,.es-section,.inv-table-wrap,.table-responsive){border-radius:20px!important;box-shadow:none!important;backdrop-filter:none!important}
html.mcd-plugin-frame.mcd-frame-matrix body{background-image:radial-gradient(circle,#2B2B30 1px,transparent 1.1px)!important;background-size:14px 14px!important}
html.mcd-plugin-frame.mcd-frame-matrix.mcd-frame-light body{background-image:radial-gradient(circle,#D0D0CC .95px,transparent 1.1px)!important}
html.mcd-plugin-frame.mcd-frame-matrix :is(h1,.inv-title,.es-title,.es-page-title){font-family:Consolas,"Courier New",monospace!important}
html.mcd-plugin-frame.mcd-frame-matrix :is(.card,.box,.inv-card,.es-card,.inv-section,.es-section,.inv-table-wrap,.table-responsive){border-radius:12px!important;box-shadow:none!important;backdrop-filter:none!important}
html.mcd-plugin-frame.mcd-frame-form{--mcpf-raised:9px 9px 19px #0009,-5px -5px 16px #ffffff06;--mcpf-inset:inset 4px 4px 8px #000a,inset -3px -3px 8px #ffffff09}
html.mcd-plugin-frame.mcd-frame-form.mcd-frame-light{--mcpf-raised:8px 8px 17px #9BA7B86D,-7px -7px 18px #FFFFFFCD;--mcpf-inset:inset 4px 4px 8px #A4AFC071,inset -4px -4px 9px #FFFFFFC0}
html.mcd-plugin-frame.mcd-frame-form :is(.card,.box,.inv-card,.es-card,.inv-section,.es-section,.inv-table-wrap,.table-responsive){background:var(--mcpf-canvas)!important;border-radius:17px!important;box-shadow:var(--mcpf-raised)!important;border-color:transparent!important;backdrop-filter:none!important}
/* Form light's large, negative-offset white shadow can be clipped into
   bright wedges by the plugins' tight summary rows and flush detail panels.
   Keep elevation, with a low-opacity highlight contained within the radius.
   Only the affected plugin-owned components are adapted. */
html.mcd-plugin-frame.mcd-frame-form.mcd-frame-light :is(#esRoot #esBody .es-cards>button.es-card,#inventoryRoot #summaryCards>button.inv-card):not([aria-pressed=true],:focus-visible),
html.mcd-plugin-frame.mcd-frame-form.mcd-frame-light :is(#esRoot #esBody>.es-section,#esRoot #esBody>.es-grid>.es-section,#inventoryRoot #detail .inv-detail-grid .inv-section,#inventoryRoot :is(#assetTable,#auditTable).inv-table-wrap),
html.mcd-plugin-frame.mcd-frame-form.mcd-frame-light:is(.st-modern,.st-classic) #main>.two>.box{
 box-shadow:3px 4px 10px #9BA7B847,inset 0 1px 2px #FFFFFF45!important;
}
html.mcd-plugin-frame.mcd-frame-form :is(input[type=text],input[type=search],.form-select){background:var(--mcpf-canvas)!important;box-shadow:var(--mcpf-inset)!important;border-color:transparent!important}
html.mcd-plugin-frame.mcd-frame-form :is(input[type=text],input[type=search],.form-select):focus{border-color:var(--mcpf-focus)!important;box-shadow:none!important}
/* Keep native plugin-owned tabs and navigation aligned to the selected family. */
html.mcd-plugin-frame.mcd-frame-bento :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link.active,[aria-current=page],[aria-selected=true],[aria-pressed=true]){
 border-radius:999px!important;background:var(--mcpf-accent)!important;color:var(--mcpf-on-accent)!important;border-color:transparent!important;
}
html.mcd-plugin-frame.mcd-frame-matrix :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link.active,[aria-current=page],[aria-selected=true],[aria-pressed=true]){
 border-radius:4px!important;background:color-mix(in srgb,var(--mcpf-panel) 88%,var(--mcpf-accent))!important;color:var(--mcpf-focus)!important;border-color:transparent!important;outline:1px dashed var(--mcpf-accent)!important;outline-offset:-2px;box-shadow:none!important;
}
html.mcd-plugin-frame.mcd-frame-matrix.mcd-frame-light :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link.active,[aria-current=page],[aria-selected=true],[aria-pressed=true]){
 background:color-mix(in srgb,var(--mcpf-panel) 93%,#151619)!important;color:#151619!important;outline-color:#151619!important;
}
html.mcd-plugin-frame.mcd-frame-form :is(.nav-tabs,.inv-tabs,.es-tabs) :is(.nav-link.active,[aria-current=page],[aria-selected=true],[aria-pressed=true]){
 border-radius:8px!important;background:var(--mcpf-canvas)!important;color:var(--mcpf-focus)!important;border-color:transparent!important;box-shadow:var(--mcpf-inset)!important;
}
@supports(appearance:base-select){
 html.mcd-plugin-frame select:not([multiple]):not([size]){display:inline-flex!important;align-items:center!important;justify-content:space-between!important;gap:8px;min-height:30px;padding-inline-end:10px!important;background-image:none!important;}
 html.mcd-plugin-frame select:not([multiple]):not([size])::picker-icon{margin-inline-start:auto!important;flex:none;}
}


html.mcd-plugin-frame.mcd-frame-form #inventoryRoot:has(#assetTable.inv-table-wrap){box-sizing:border-box;padding-inline:14px!important;padding-bottom:16px!important}

/* Endpoint Security creates these neutral notes and busy overlays during
   Policies/Recovery transitions. They must already be themed on first paint. */
html.mcd-plugin-frame .es-note:not(.warn,.bad,.ok,.info){
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border:1px solid var(--mcpf-edge)!important;
}
html.mcd-plugin-frame #esBusy.es-busy{
 background:color-mix(in srgb,var(--mcpf-canvas) 75%,transparent)!important;
}
html.mcd-plugin-frame #esBusy .es-busy-card{
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;border-color:var(--mcpf-edge)!important;box-shadow:0 5px 16px #0003!important;
}
html.mcd-plugin-frame #esBusy .es-progress{background:var(--mcpf-hover)!important}
html.mcd-plugin-frame #esBusy .es-progress-bar{background:var(--mcpf-gradient)!important}
html.mcd-plugin-frame.mcd-frame-form #esBusy .es-busy-card{background:var(--mcpf-canvas)!important;box-shadow:var(--mcpf-raised)!important}
/* Endpoint Security toasts use the selected surface while retaining semantic status. */
html.mcd-plugin-frame #esToast.es-toast{
 background:var(--mcpf-panel)!important;color:var(--mcpf-ink)!important;
 border:1px solid var(--mcpf-edge)!important;box-shadow:0 5px 16px #0003!important;border-radius:7px!important;
}
html.mcd-plugin-frame #esToast.es-toast.error{border-inline-start:3px solid var(--mcpf-critical)!important}
html.mcd-plugin-frame.mcd-frame-form #esToast.es-toast{background:var(--mcpf-canvas)!important;box-shadow:var(--mcpf-raised)!important}
html.mcd-plugin-frame :is(.alert-warning,.es-note.warn){--mcpf-note-color:var(--mcpf-warning)}
html.mcd-plugin-frame :is(.alert-danger,.es-note.bad){--mcpf-note-color:var(--mcpf-critical)}
html.mcd-plugin-frame :is(.alert-success,.es-note.ok){--mcpf-note-color:var(--mcpf-good)}
html.mcd-plugin-frame :is(.alert-info,.es-note.info){--mcpf-note-color:var(--mcpf-focus)}
html.mcd-plugin-frame :is(.alert-warning,.es-note.warn,.alert-danger,.es-note.bad,.alert-success,.es-note.ok,.alert-info,.es-note.info){
 color:var(--mcpf-ink)!important;background:color-mix(in srgb,var(--mcpf-panel) 90%,var(--mcpf-note-color) 10%)!important;
 border-color:color-mix(in srgb,var(--mcpf-panel) 65%,var(--mcpf-note-color) 35%)!important;
}



html.mcd-plugin-frame:not(:is(.mcd-frame-bento,.mcd-frame-matrix,.mcd-frame-form)) :is(.card,.box,.inv-card,.es-card,.inv-section,.es-section,.inv-table-wrap,.table-responsive){
 border-radius:14px!important;box-shadow:0 8px 24px #0003,inset 0 1px 0 #ffffff0b!important;border-color:color-mix(in srgb,var(--mcpf-ink) 10%,transparent)!important;
}
html.mcd-plugin-frame.mcd-frame-light:not(:is(.mcd-frame-bento,.mcd-frame-matrix,.mcd-frame-form)) :is(.card,.box,.inv-card,.es-card,.inv-section,.es-section,.inv-table-wrap,.table-responsive){
 box-shadow:0 8px 25px #23364d10,inset 0 1px 0 #ffffffbb!important;
}

`;
        doc.documentElement.classList.add(marker);
        window.pluginHandler?.meshcentralnewlook?.setSelectFallback?.(true, doc);
        for(var family of ['bento','matrix','form'])doc.documentElement.classList.toggle('mcd-frame-'+family,root.classList.contains('mcd-family-'+family));
        if (tokens.scheme === 'light') doc.documentElement.classList.add('mcd-frame-light'); else doc.documentElement.classList.remove('mcd-frame-light');
    }
    if (!state) {
        state = { frames: new Map(), pending: new Map(), observer: null, reconcile: null };
        state.reconcile = function () {
            var frames = Array.from(document.querySelectorAll('iframe'));
            state.frames.forEach(function (listener, frame) { if (!frames.includes(frame)) { frame.removeEventListener('load', listener); reveal(frame); state.frames.delete(frame); } });
            frames.forEach(function (frame) {
                if (!state.frames.has(frame)) {
                    var listener = function () { try { apply(frame); } finally { reveal(frame); } };
                    state.frames.set(frame, listener);
                    frame.addEventListener('load', listener);
                    var requested = targetUrl(frame), doc = frameDocument(frame);
                    if (requested && (!doc || doc.location.href !== requested || doc.readyState !== 'complete')) cover(frame);
                }
                apply(frame);
            });
        };
        state.observer = new MutationObserver(function (records) {
            // Mutation observers run before the browser's next paint. Mark the
            // destination, not the old document which may still occupy the frame.
            records.forEach(function (record) { if (record.type === 'attributes' && record.target.tagName === 'IFRAME') cover(record.target); });
            if (records.some(function (record) {
                if (record.type === 'attributes') return record.target.tagName === 'IFRAME';
                return Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(function (n) { return n.nodeType === 1 && (n.tagName === 'IFRAME' || n.querySelector('iframe')); });
            })) state.reconcile();
        });
        state.observer.observe(root, { childList:true, subtree:true, attributes:true, attributeFilter:['src'] });
        root.meshcentralNewLookFrameTheme = state;
    }
    state.reconcile();
};
