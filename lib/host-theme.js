// MeshCentral serializes exported browser functions with Function#toString.
// Keep this export self-contained and restrict the stylesheet to the signed-in shell.
'use strict';

module.exports = function setHostTheme(enabled, customMasthead) {
    var root = document.body;
    var masthead = document.getElementById('masthead');
    if (!root || !masthead || !document.getElementById('column_l')) return false;
    var id = 'MeshCentralNewLookNativeTheme';
    var style = document.getElementById(id);
    if (enabled === true && !style) {
        style = document.createElement('style');
        style.id = id;
        style.textContent = `
body.meshcentralnewlook-theme {
    --mc-canvas: var(--mcd-canvas, #000);
    --mc-page-gutter: clamp(12px, 2vw, 28px);
    --mc-page-space: 12px;
    --mc-subnav-radius: 7px;
    --mc-subnav-padding: 4px 8px;
    --mc-subnav-gap: 4px;
    --mc-subnav-selected: color-mix(in srgb, var(--mc-canvas) 18%, rgb(var(--mcd-surface, 62 66 71)) 82%);
    --mc-subnav-base: var(--mc-glass-base);
    --mc-nav-font: 500 13px/1.3 "Segoe UI", system-ui, sans-serif;
    --mc-panel: color-mix(in srgb, var(--mc-canvas) 42%, rgb(var(--mcd-surface, 62 66 71)) 58%);
    --mc-glass-base: rgb(var(--mcd-surface, 30 30 30) / .30);
    --mc-glass-sheen: linear-gradient(180deg,var(--mcd-shine,#ffffff05),transparent 55%);
    --mc-glass-edge: var(--mcd-edge, #ffffff14);
    --mc-panel-raised: color-mix(in srgb, var(--mc-canvas) 30%, rgb(var(--mcd-surface, 62 66 71)) 70%);
    --mc-surface: var(--mc-glass-base);
    --mc-ink: var(--mcd-ink, #edf0f2);
    --mc-muted: var(--mcd-muted, #b1b9c0);
    --mc-border: color-mix(in srgb, rgb(var(--mcd-surface, 62 66 71)) 94%, var(--mc-ink) 6%);
    --mc-accent: var(--mcd-accent, #052eb0);
    --mc-link: var(--mcd-focus, #90baff);
    --mc-control: var(--mcd-gradient, linear-gradient(95deg, #052EB0, #0463FB));
    --bs-body-bg: var(--mc-canvas);
    --bs-body-bg-rgb: var(--mcd-canvas-rgb, 0, 0, 0);
    --bs-body-color: var(--mc-ink);
    --bs-body-color-rgb: 237, 240, 242;
    --bs-emphasis-color: var(--mc-ink);
    --bs-secondary-color: var(--mc-muted);
    --bs-secondary-bg: var(--mc-panel);
    --bs-tertiary-bg: var(--mc-panel-raised);
    --bs-border-color: var(--mc-border);
    --bs-link-color: var(--mc-link);
    --bs-link-color-rgb: 144, 186, 255;
    --bs-link-hover-color: var(--mc-link);
    --bs-link-hover-color-rgb: 188, 218, 255;
    background-color: var(--mc-canvas) !important;
    color: var(--mc-ink);
    color-scheme: var(--mcd-scheme, dark);
    font-family: "Segoe UI", system-ui, sans-serif;
}
/* The theme owns responsive width and footer presentation. Keep native
   left/top navigation choices; the original controls return when disabled. */
body.meshcentralnewlook-theme :is(#toggleNightMenuItem, #toggleModernUIMenuItem, #uiViewButton4) {
    display: none !important;
}
body.meshcentralnewlook-theme #uiSubmenu :is([data-action="fixed-width"],[data-action="toggle-footer"],[data-action="browser-fullscreen"]),
body.meshcentralnewlook-theme :is(#uiViewButton3,#uiViewButton5,#uiViewButton8) {
    display: none !important;
}
body.meshcentralnewlook-theme :is(#container, #column_l) {
    background-color: var(--mc-canvas) !important;
    color: var(--mc-ink);
    border-color: var(--mc-border);
}
/* Inset native content once. The Dashboard iframe supplies its own shared gutter. */
body.meshcentralnewlook-theme:not(.fulldesk, .is-mobile) #column_l {
    padding-inline: var(--mc-page-gutter);
    padding-block-start: var(--mc-page-space) !important;
}
body.meshcentralnewlook-theme.meshcentralnewlook-page:not(.fulldesk, .is-mobile) #column_l {
    padding-inline: 0;
}
body.meshcentralnewlook-theme:not(.fulldesk, .is-mobile) #column_l :is(
    #p1 > #p1title, #p2 > #p2title, #p3 > #p3title, #p4 > #p4title, #p5 > #p5title,
    #p6 > #p6title, #p6info > #p6title, #p10 > #p10title, #p19 > #p19title, #p43 > h1) {
    margin-block: 0 var(--mc-page-space);
}
body.meshcentralnewlook-theme:not(.fulldesk, .is-mobile) #column_l :is(
    #p1title, #p2title, #p3title, #p4title, #p5title, #p6title, #p10title, #p19title) > h1,
body.meshcentralnewlook-theme:not(.fulldesk, .is-mobile) #column_l #p10info {
    margin-block-start: 0;
    padding-block-start: 0 !important;
}
body.meshcentralnewlook-theme :is(#masthead, #mastheadx, #footer, #topbar) {
    background-color: var(--mc-glass-base) !important;
    color: var(--mc-ink);
    border-color: var(--mc-glass-edge);
}
body.meshcentralnewlook-theme :is(#mastheadx, #topbar, #footer) {
    background-image: var(--mc-glass-sheen) !important;
}
@supports (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px)) {
    body.meshcentralnewlook-theme :is(#masthead, #mastheadx, #footer, #topbar) {
        -webkit-backdrop-filter: blur(12px) saturate(1.05);
        backdrop-filter: blur(12px) saturate(1.05);
    }
}
body.meshcentralnewlook-theme #masthead {
    /* Keep the native account menu above the adjacent navigation glass. */
    position: relative;
    /* Shell masthead above native sticky toolbars and column headings; below native modals. */
    z-index: 30;
    box-shadow: inset 0 1px var(--mc-glass-edge), inset 0 -1px var(--mc-glass-edge);
    box-sizing: border-box;
}
body.meshcentralnewlook-theme.meshcentralnewlook-standard-masthead #masthead {
    background-image: var(--mc-glass-sheen) !important;
    height: 48px;
}
body.meshcentralnewlook-theme #masthead :is(.title, .title2) {
    color: var(--mc-ink);
    font-family: inherit;
    font-weight: 600;
    text-shadow: none !important;
    height: auto;
    line-height: 1.25;
    padding-block: 0;
}
body.meshcentralnewlook-theme #masthead .title { font-size: 20px !important; }
body.meshcentralnewlook-theme #masthead [data-mcd-home="1"]{cursor:pointer}
body.meshcentralnewlook-theme #masthead .title2 { font-size: 13px; color: var(--mc-muted); }
body.meshcentralnewlook-theme.meshcentralnewlook-standard-masthead #masthead:not(.masthead-container) .title { padding-top: 11px; }
body.meshcentralnewlook-theme.meshcentralnewlook-standard-masthead #masthead:not(.masthead-container) .title2 { padding-top: 16px; }
body.meshcentralnewlook-theme.fullscreen:not(.fulldesk, .is-mobile) #container {
    grid-template-rows: auto auto minmax(0, 1fr) auto !important;
}

body.meshcentralnewlook-theme #page_leftbar {
    background: var(--mc-canvas) !important;
    color: var(--mc-ink);
    border-color: transparent;
    box-shadow: none;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    scrollbar-width: none;
}
body.meshcentralnewlook-theme #page_leftbar::-webkit-scrollbar { display: none; }
body.meshcentralnewlook-theme #page_leftbar nav:has(> :nth-child(12)) > .nav-link {
    padding-block: 6px;
    min-height: 44px;
}
body.meshcentralnewlook-theme #topbar {
    z-index: 20;
    box-shadow: inset 0 -1px var(--mc-glass-edge);
}
body.meshcentralnewlook-theme #footer {
    box-sizing: border-box;
    min-height: 36px;
    padding-block: 6px;
    line-height: 24px;
    box-shadow: inset 0 1px var(--mc-glass-edge);
}
body.meshcentralnewlook-theme.meshcentralnewlook-terms-in-menu #footer { display: none !important; }
body.meshcentralnewlook-theme #footer :is(.footer1, .footer2) { padding: 0 12px; }
body.meshcentralnewlook-theme #footer .footer2 > .row { margin-inline: 0; }
body.meshcentralnewlook-theme :is(#masthead, #footer, #page_leftbar) :is(a, .LogoffLinkColor, .nav-link) { color: var(--mc-ink); }
body.meshcentralnewlook-theme #masthead #userDropdownButton { color: var(--mc-ink); gap: 0; transition: gap .18s ease; }
body.meshcentralnewlook-theme #masthead #userDropdownButton > #userDropdownImage { flex: none; margin: 0; }
body.meshcentralnewlook-theme #masthead #userDropdownButton > #userDropdownImage.mcd-default-avatar { display:none!important; }
body.meshcentralnewlook-theme #masthead #userDropdownButton > .mcd-avatar-monogram {
    display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box;
    width:28px; height:28px; flex:0 0 28px; border-radius:50%; border:0;
    background:color-mix(in srgb, var(--mc-panel-raised) 80%, var(--mc-link) 20%);
    color:var(--mc-ink); font:600 14px/1 "Segoe UI",system-ui,sans-serif; pointer-events:none;
}

body.meshcentralnewlook-theme #masthead #userDropdownButton > :is(#userDropdownName, .fa-chevron-down) {
    max-inline-size: 0; overflow: hidden; white-space: nowrap; opacity: 0;
    margin: 0; transition: max-inline-size .22s ease, opacity .18s ease;
}
body.meshcentralnewlook-theme #masthead #userDropdownButton > #userDropdownName { text-overflow: ellipsis; }
body.meshcentralnewlook-theme #masthead #userDropdown:is(:hover, :focus-within) #userDropdownButton { gap: 8px; }
body.meshcentralnewlook-theme #masthead #userDropdown:is(:hover, :focus-within) #userDropdownName { max-inline-size: min(300px, 45vw); opacity: 1; }
body.meshcentralnewlook-theme #masthead #userDropdown:is(:hover, :focus-within) #userDropdownButton > .fa-chevron-down { max-inline-size: 12px; opacity: 1; }
@media (prefers-reduced-motion: reduce) {
    body.meshcentralnewlook-theme #masthead #userDropdownButton,
    body.meshcentralnewlook-theme #masthead #userDropdownButton > :is(#userDropdownName, .fa-chevron-down) { transition: none; }
}
body.meshcentralnewlook-theme #topbar :is(.style1, .style3, .style3x, .style3sel, .topbar_td, .topbar_td_end) {
    background: transparent;
    color: var(--mc-ink);
    border-color: var(--mc-border);
}
body.meshcentralnewlook-theme #p43 > :is(h1,h2,h3,[id$="Title"]) { color: var(--mc-ink) !important; background: transparent !important; }
body.meshcentralnewlook-theme #topbar #MainMenuSpan {
    height: auto;
    background: transparent !important;
}
body.meshcentralnewlook-theme #MainMenuSpan .topbar_td {
    height: 34px;
    padding-inline: 10px;
    font: var(--mc-nav-font);
}
body.meshcentralnewlook-theme #topbar .uiSelector {
    background-color: var(--mc-panel);
    border-color: var(--mc-border);
}
body.meshcentralnewlook-theme #topbar :is(.topbar_td, .nav-link, .uiSelector):hover,
body.meshcentralnewlook-theme #page_leftbar :is(.lbbutton, .nav-link):hover {
    background-color: var(--mc-panel-raised);
}
body.meshcentralnewlook-theme #topbar :is(.fullselect, .semiselect, .style3sel, .nav-link.active, [aria-current="page"]) {
    background: var(--mc-panel-raised);
    color: var(--mc-ink);
}
body.meshcentralnewlook-theme #topbar #MainMenuSpan :is(.style3sel,.semiselect),
body.meshcentralnewlook-theme #topbar :is(.fullselect, .nav-link.active, [aria-current="page"]) {
    background-image: var(--mc-control);
    background-size: 100% 3px;
    background-repeat: no-repeat;
    background-position: bottom;
}
/* Inherit colors on the sidebar without replacing the host's font or box geometry. */
body.meshcentralnewlook-theme #page_leftbar :is(.nav-link, [role="menuitem"], .dropdown-toggle, .mobile-submenu-arrow) {
    color: var(--mc-ink);
}
body.meshcentralnewlook-theme #topbar :is(.nav-link, [role="menuitem"], .dropdown-toggle, .mobile-submenu-arrow) {
    color: var(--mc-ink);
    font: var(--mc-nav-font);
}
body.meshcentralnewlook-theme :is(#topbar, #column_l .mobileActionDropdown, #column_l .mobileFileActionDropdown) .dropdown-item {
    color: var(--mc-ink);
    font: var(--mc-nav-font);
}
body.meshcentralnewlook-theme :is(#topbar, #page_leftbar, #column_l .mobileActionDropdown, #column_l .mobileFileActionDropdown)
    .dropdown-item:is(:hover, :focus-visible, .active, [aria-current="page"]) {
    background-color: var(--mc-panel-raised);
    color: var(--mc-ink);
}
body.meshcentralnewlook-theme :is(#topbar, #page_leftbar) .dropdown-item:is(.active, [aria-current="page"]) {
    background-image: var(--mc-control);
    background-size: 100% 3px;
    background-repeat: no-repeat;
    background-position: bottom;
}

/* MeshCentral menu wrappers plus explicitly opted-in host document rows. */
body.meshcentralnewlook-theme :is(
    #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td),
    #column_l #p19headers, #column_l [data-meshcentralnewlook-subnav]) {
    background: var(--mc-subnav-base) !important;
    color: var(--mc-ink);
    border: 0;
    border-radius: var(--mc-subnav-radius);
    box-sizing: border-box;
    box-shadow: inset 0 1px var(--mc-glass-edge), inset 0 -1px var(--mc-glass-edge);
}
@supports (backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px)) {
    body.meshcentralnewlook-theme :is(
        #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td),
        #column_l #p19headers, #column_l [data-meshcentralnewlook-subnav]) {
        -webkit-backdrop-filter: blur(12px) saturate(1.05);
        backdrop-filter: blur(12px) saturate(1.05);
    }
}
/* The host topbar is a transparent container; its visible primary navigation
   owns its surface regardless of which native or plugin submenu is open.
   Individual secondary rows keep their own independently themed surfaces. */
/* Preserve the native mobile submenu treatment. */
body.meshcentralnewlook-theme.is-mobile #topbar:has(div[id$="SubMenuSpan"]:not(
    #UserDummyMenuSpan, [hidden], [style*="display:none"], [style*="display: none"]) table .topbar_td) {
    background:transparent!important;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;
}
body.meshcentralnewlook-theme.is-mobile #topbar:has(div[id$="SubMenuSpan"]:not(
    #UserDummyMenuSpan, [hidden], [style*="display:none"], [style*="display: none"]) table .topbar_td) #MainMenuSpan {
    background:var(--mc-glass-sheen) var(--mc-glass-base)!important;
    box-shadow:inset 0 -1px var(--mc-glass-edge);
}
/* Keep desktop rows in their existing host grid area and preserve mobile's fixed position. */
body.meshcentralnewlook-theme:not(.is-mobile) #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) {
    width: auto;
    height: auto;
    margin: var(--mc-subnav-gap) var(--mc-page-gutter) 0;
    padding: var(--mc-subnav-padding);
}
body.meshcentralnewlook-theme.is-mobile #topbar {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
}
body.meshcentralnewlook-theme.is-mobile #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) {
    width: auto !important;
    margin-inline: 10px;
    border-top: 0 !important;
}
body.meshcentralnewlook-theme #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) table {
    height: auto;
    background: transparent !important;
}
body.meshcentralnewlook-theme:not(.is-mobile) #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) table {
    width: auto;
    border-spacing: var(--mc-subnav-gap) 0;
}
body.meshcentralnewlook-theme #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td {
    width: auto;
    height: 34px;
    padding-inline: 12px;
    font: var(--mc-nav-font);
    border: 0;
    border-radius: 5px;
    box-shadow: none;
    background: transparent;
}
body.meshcentralnewlook-theme #column_l :is(#p19headers, [data-meshcentralnewlook-subnav]):not([hidden]) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mc-subnav-gap);
    padding: var(--mc-subnav-padding);
    margin-bottom: 8px;
}
body.meshcentralnewlook-theme #column_l :is(#p19headers, [data-meshcentralnewlook-subnav])
    > :is(span, button, a, [role="tab"]) {
    display: inline-flex;
    align-items: center;
    min-height: 34px;
    padding: 6px 12px;
    background: transparent;
    border: 0;
    border-radius: 5px;
    color: var(--mc-ink);
    font: var(--mc-nav-font);
}
body.meshcentralnewlook-theme #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td)
    .topbar_td:is(:hover, .style3sel, .fullselect, .semiselect, [aria-current="page"]),
body.meshcentralnewlook-theme #column_l :is(#p19headers, [data-meshcentralnewlook-subnav])
    > :is(:hover, .on, .active, [aria-selected="true"], [aria-current="page"]) {
    background: var(--mc-subnav-selected);
}
body.meshcentralnewlook-theme.is-mobile #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td {
    color: var(--mc-ink) !important;
    border: 0 !important;
}
body.meshcentralnewlook-theme.is-mobile #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td)
    .topbar_td:is(:hover, .style3sel, .fullselect, .semiselect, [aria-current="page"]) {
    background: var(--mc-subnav-selected) !important;
}
body.meshcentralnewlook-theme.is-mobile #column_l :is(
    #p1title, #p2title, #p3title, #p4title, #p5title, #p6title, #p10title, #p11title, #p12title,
    #p13title, #p14title, #p15title, #p16title, #p17title, #p18title, #p19title, #p20title,
    #p21title, #p30title, #p31title, #p40title, #p41title, #p42title, #p50title, #p51title, #p52title, #p60title) {
    background: var(--mc-canvas);
    color: var(--mc-ink);
    box-shadow: inset 0 -1px var(--mc-glass-edge);
}
body.meshcentralnewlook-theme.is-mobile #column_l :is(
    #p10title, #p19title, #p20title, #p21title, #p30title, #p31title,
    #p40title, #p41title, #p42title, #p50title, #p51title, #p52title, #p60title) > .fs-4 {
    color: var(--mc-ink) !important;
}
@media (max-width: 960px) {
    body.meshcentralnewlook-theme:not(.is-mobile) #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) {
        overflow-x: auto;
    }
}
body.meshcentralnewlook-theme #page_leftbar .lbbutton {
    background-color: var(--mc-panel) !important;
    opacity: 1;
}
body.meshcentralnewlook-theme #page_leftbar .lbbutton:hover,
body.meshcentralnewlook-theme #page_leftbar .lbbutton:is(.lbbuttonsel, .lbbuttonsel2) {
    background-color: var(--mc-panel-raised) !important;
}
body.meshcentralnewlook-theme #page_leftbar .lbbutton:has(.lbtg) { height: 50px; }
body.meshcentralnewlook-theme #page_leftbar .lbbutton .lbtg {
    inset: 50% auto auto 50%;
    transform: translate(-50%, -50%) scale(.58);
    filter: grayscale(1) brightness(0) invert(.91);
}
body.meshcentralnewlook-theme #page_leftbar :is(.lbbuttonsel, .lbbuttonsel2, .active, [aria-current="page"]) {
    background: var(--mc-panel-raised);
    color: var(--mc-ink);
    background-image: var(--mc-control);
    background-size: 3px 100%;
    background-repeat: no-repeat;
}
/* Use the actual palette accent for selected Pulse navigation glyphs. */
body.meshcentralnewlook-theme #page_leftbar :is(.nav-link,.lbbutton):not(.lbbuttonsel,.lbbuttonsel2,.active,[aria-current="page"]) :is(svg,i) {
    color: var(--mc-ink) !important;
    fill: currentColor;
}
body.meshcentralnewlook-theme #page_leftbar :is(.lbbuttonsel,.lbbuttonsel2,.active,[aria-current="page"]) :is(svg.svg-inline--fa,i.fa-solid,svg) {
    color: var(--mcd-accent-bright, #0463fb) !important;
    fill: currentColor !important;
}
body.meshcentralnewlook-theme #page_leftbar :is(.lbbuttonsel,.lbbuttonsel2,.active,[aria-current="page"]) svg.svg-inline--fa path {
    fill: currentColor !important;
}
body.meshcentralnewlook-theme :is(#userDropdownMenu, #uiSubmenu, #dialog, .modal-content, .dropdown-menu, .contextMenu) {
    --bs-dropdown-bg: var(--mc-panel);
    --bs-dropdown-color: var(--mc-ink);
    --bs-dropdown-link-color: var(--mc-ink);
    --bs-dropdown-link-hover-color: var(--mc-ink);
    --bs-dropdown-link-hover-bg: var(--mc-panel-raised);
    --bs-dropdown-border-color: var(--mc-border);
    --bs-dropdown-divider-bg: var(--mc-border);
    background: var(--mc-surface);
    border-color: var(--mc-border);
    color: var(--mc-ink);
    border-radius: 7px;
}
body.meshcentralnewlook-theme :is(#userDropdownMenu, .dropdown-menu) { backdrop-filter: blur(8px); }
body.meshcentralnewlook-theme :is(.userDropdownMenuItem, .userDropdownMenuIcon, #dialogHeader, #dialogBody) { color: var(--mc-ink); }
body.meshcentralnewlook-theme .userDropdownMenuItem:hover { background: var(--mc-panel-raised); }
body.meshcentralnewlook-theme #userDropdownMenu .meshcentralnewlook-terms-link {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    color: var(--mc-ink);
    text-decoration: none;
}
body.meshcentralnewlook-theme #userDropdownMenu .meshcentralnewlook-terms-link:hover { background: var(--mc-panel-raised); }

body.meshcentralnewlook-theme :is(#dialogHeader, .modal-footer, .dropdown-divider, #userDropdownMenuDivider) { border-color: var(--mc-border); }
body.meshcentralnewlook-theme #dialogHeader { background: var(--mc-panel-raised); }
body.meshcentralnewlook-theme :is(#masthead .userDropdownMenuItem[data-action="logout"], #logoutControl a.LogoffLinkColor, #logoutControlSpan2 a.LogoffLinkColor) {
    background: linear-gradient(95deg, #891c06, #b82304);
    color: #fff;
    border-radius: 5px;
}
body.meshcentralnewlook-theme :is(#logoutControl a.LogoffLinkColor, #logoutControlSpan2 a.LogoffLinkColor) { padding: 3px 7px; }
body.meshcentralnewlook-theme #masthead .userDropdownMenuItem[data-action="logout"] :is(.userDropdownMenuIcon,svg,path) { color:#fff !important; }
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p9, #p10, #p13, #p14, #p15, #p16, #p20, #p21, #p30, #p31, #p40, #p41, #p42, #p50, #p51, #p52, #dialog) {
    color: var(--mc-ink);
    scrollbar-color: #535d64 var(--mc-canvas);
}
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p9, #p10, #p13, #p14, #p15, #p16, #p20, #p21, #p30, #p31, #p40, #p41, #p42, #p50, #p51, #p52, #dialog) a:not(.btn) { color: var(--mc-link); }
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p20, #p30, #p40, #p41, #p42, #p50) :is(.card, .areaHead, .bar18, .bar24, .DevSt, .devHeader, .style14, .table) {
    --bs-card-bg: var(--mc-panel);
    --bs-card-color: var(--mc-ink);
    --bs-card-border-color: var(--mc-border);
    --bs-table-bg: var(--mc-panel);
    --bs-table-color: var(--mc-ink);
    --bs-table-hover-bg: var(--mc-panel-raised);
    --bs-table-hover-color: var(--mc-ink);
    --bs-table-striped-bg: var(--mc-panel-raised);
    --bs-table-striped-color: var(--mc-ink);
    --bs-table-border-color: var(--mc-border);
    background: var(--mc-surface);
    color: var(--mc-ink);
    border-color: var(--mc-border);
}
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p20, #p30, #p40, #p41, #p42, #p50) :is(.card-header, .g1, .g2, .deviceBarIcon, .deviceBarCheckbox, .style10, .style10s, .style7, .style4) {
    background: var(--mc-panel-raised);
    color: var(--mc-ink);
    border-color: var(--mc-border);
}
body.meshcentralnewlook-theme #p1 :is(.bar18, .bar24):hover { background: var(--mc-panel-raised); }
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p20, #p30, #p40, #p41, #p42, #p50) :is(.card-header, .areaHead, thead) {
    box-shadow: inset 0 -1px var(--mc-border);
}
body.meshcentralnewlook-theme :is(#p5filehead, #p5filesubhead, #p5toolbarBottom, #p9toolbarBottom, #p13toolbarBottom) {
    background: var(--mc-panel-raised);
    color: var(--mc-ink);
}
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p9, #p10, #p13, #p14, #p15, #p16, #p20, #p21, #p30, #p31, #p40, #p41, #p42, #p50, #p51, #p52, #dialog, .modal-content) :is(button:not(.btn-close), input:not([type=checkbox], [type=radio], [type=color], [type=range], [type=image], [type=hidden]), select, textarea, .btn-outline-secondary) {
    color-scheme: var(--mcd-scheme, dark);
    background-color: var(--mc-panel-raised);
    color: var(--mc-ink);
    border-color: var(--mc-border);
}
/* Native pickers must use the palette, not a permanently dark browser popup. */
body.meshcentralnewlook-theme select {
    color-scheme: var(--mcd-scheme, dark) !important;
    accent-color: var(--mc-accent);
    color: var(--mc-ink) !important;
    background-color: var(--mc-panel-raised) !important;
    border-color: var(--mc-glass-edge);
}
body.meshcentralnewlook-theme select :is(option,optgroup) {
    color: var(--mc-ink); background-color: var(--mc-panel-raised);
}

/* Theme-colored native select picker; leave multi-select/listboxes native. */
body.meshcentralnewlook-theme select option:checked { background-color: var(--mc-accent); color:var(--mcd-on-accent,#fff); }
@supports (appearance: base-select) {
    body.meshcentralnewlook-theme select:not([multiple]):not([size]), body.meshcentralnewlook-theme select:not([multiple]):not([size])::picker(select) {
        appearance: base-select; color:var(--mc-ink); background:var(--mc-panel-raised); border-color:var(--mc-glass-edge);
    }
    body.meshcentralnewlook-theme select:not([multiple]):not([size])::picker(select) {
        border:1px solid var(--mc-glass-edge); border-radius:6px; padding:4px; box-shadow:0 6px 20px #0002;
    }
    /* Bootstrap's display:block on .form-select otherwise puts the newly
       generated picker icon below the selected value. Use the browser's
       single-select flex row and its own icon, not the old background arrow. */
    body.meshcentralnewlook-theme select:not([multiple]):not([size]){
        display:inline-flex;align-items:center!important;background-image:none!important;
    }
    body.meshcentralnewlook-theme select:not([multiple]):not([size])::picker-icon {
        color:var(--mc-ink);margin-inline-start:auto;flex:0 0 auto;align-self:center;padding-inline-start:6px;
    }
    /* The bottom remote shortcut select uses the top-layer fallback above
       the toolbar on desktop. Keep the native arrow and touch picker. */
    body.meshcentralnewlook-theme #p11 #deskkeys, body.meshcentralnewlook-theme #p11 #deskkeys::picker(select){
        appearance:auto!important;
    }
    body.meshcentralnewlook-theme #p11 #deskkeys{display:inline-block;background-image:none!important}
    body.meshcentralnewlook-theme select:not([multiple]):not([size]) option { background:transparent; color:var(--mc-ink); padding:5px 9px; border-radius:4px; }
    body.meshcentralnewlook-theme select:not([multiple]):not([size]) option:not(:disabled):checked {
        background:var(--mc-control); color:var(--mcd-on-accent,#fff);
    }
    body.meshcentralnewlook-theme select:not([multiple]):not([size]) option:not(:disabled,:checked):is(:hover,:focus) {
        background:color-mix(in srgb,var(--mc-ink) 13%,transparent); color:var(--mc-ink);
    }
    body.meshcentralnewlook-theme select:not([multiple]):not([size]) option::checkmark { color:var(--mcd-on-accent,#fff); }
}

body.meshcentralnewlook-theme select:focus-visible {
    border-color: var(--mc-accent) !important; outline: 2px solid var(--mc-link); outline-offset: 1px; box-shadow: none !important;
}
body.meshcentralnewlook-theme :is(.select2-dropdown,.select2-selection,.select2-search__field) {
    background: var(--mc-panel-raised) !important; color: var(--mc-ink) !important; border-color: var(--mc-glass-edge) !important;
}
body.meshcentralnewlook-theme :is(.select2-selection__rendered,.select2-results__option) { color: var(--mc-ink) !important; }
body.meshcentralnewlook-theme .select2-results__option--highlighted{background:color-mix(in srgb,var(--mc-ink) 13%,transparent)!important;color:var(--mc-ink)!important}
body.meshcentralnewlook-theme .select2-results__option:is([aria-selected=true],.select2-results__option--selected){background:var(--mc-control)!important;color:var(--mcd-on-accent,#fff)!important}
body.meshcentralnewlook-theme :is(#column_l, #dialog, .modal-content) :is(input[type=checkbox], input[type=radio]) { accent-color: var(--mc-accent); }
/* Native Desktop Settings uses Bootstrap checkboxes instead of the browser
   accent-color renderer. Keep the original input, label and event handlers,
   but give its unchecked outline and checked mark real palette contrast. */
body.meshcentralnewlook-theme :is(#xxAddAgentModal,#dialog):has([id^="d7desk"]) .form-check-input[type=checkbox]:not(.form-switch .form-check-input){
    appearance:none!important;display:inline-grid;place-items:center;vertical-align:middle;
    background:var(--mc-panel)!important;border:1px solid var(--mc-muted)!important;
    border-radius:3px!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme :is(#xxAddAgentModal,#dialog):has([id^="d7desk"]) .form-check-input[type=checkbox]:not(.form-switch .form-check-input):is(:checked,:indeterminate){
    background:var(--mc-accent)!important;border-color:var(--mc-accent)!important;
}
body.meshcentralnewlook-theme :is(#xxAddAgentModal,#dialog):has([id^="d7desk"]) .form-check-input[type=checkbox]:not(.form-switch .form-check-input):checked::before{
    content:"";width:100%;height:100%;background:var(--mcd-on-accent,#fff);
    mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3 8 3 3 7-7' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat;
}
body.meshcentralnewlook-theme :is(#xxAddAgentModal,#dialog):has([id^="d7desk"]) .form-check-input[type=checkbox]:not(.form-switch .form-check-input):indeterminate::before{
    content:"";width:60%;height:2px;background:var(--mcd-on-accent,#fff);mask:none;
}
body.meshcentralnewlook-theme :is(#xxAddAgentModal,#dialog):has([id^="d7desk"]) .form-check-input[type=checkbox]:not(.form-switch .form-check-input):focus-visible{
    outline:2px solid var(--mc-link)!important;outline-offset:2px!important;
}

body.meshcentralnewlook-theme :is(#column_l, #dialog, .modal-content) :is(.btn-primary, .form-switch .form-check-input:checked) {
    background-color: var(--mc-accent);
    border-color: var(--mc-accent);
    color: var(--mcd-on-accent, #fff);
}
body.meshcentralnewlook-theme :is(#column_l, #dialog, .modal-content) .btn-primary { background-image: var(--mc-control); }
body.meshcentralnewlook-theme :is(#column_l, #dialog, .modal-content) .btn-close { filter: invert(1) grayscale(1); }
/* General device details use Bootstrap rows in Pulse and style7/style9 cells in Classic. */
body.meshcentralnewlook-theme #p10 :is(#p10title, #p10title > .fs-4.fw-bold, #p10deviceName,
    #p10deviceName > [role="button"], #p10html, #p10html .row > .col, #p10html td.style7, #p10html td.style9) {
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme #p10 :is(#p10deviceName .deviceGroupName, #p10deviceName > span[style^="color:#AAA" i],
    #p10html i:not([class], [style]),
    #p10deviceName .fa-pencil, #p10html .fa-pencil, #p10html2 thead .fa-solid) {
    color: var(--mc-muted) !important;
}
body.meshcentralnewlook-theme #p10 :is(#p10title, #p10html) img.hoverButton[src$="/link5.png"],
body.meshcentralnewlook-theme #p10 #p10html2 thead img[src$="/link4.png"] {
    filter: grayscale(1) brightness(0) invert(.76);
    opacity: .92;
}
body.meshcentralnewlook-theme #p10 #p10html :is(span, i)[style^="color:green" i] {
    color: #75ce64 !important;
}
body.meshcentralnewlook-theme #p10 #p10html :is(span, i):is([style^="color:red" i], [style^="color:#ff0000" i]) {
    color: #ff795e !important;
}

body.meshcentralnewlook-theme #p10 #p10html2 { overflow-x: auto; }
body.meshcentralnewlook-theme #p10 #p10html2 table {
    --bs-table-bg: var(--mc-panel);
    --bs-table-color: var(--mc-ink) !important;
    --bs-table-border-color: var(--mc-border);
    --bs-table-striped-bg: var(--mc-panel-raised);
    --bs-table-striped-color: var(--mc-ink) !important;
    background: var(--mc-panel);
    color: var(--mc-ink) !important;
    border: 0;
}
body.meshcentralnewlook-theme #p10 #p10html2 :is(thead, thead tr, thead th) {
    background: var(--mc-panel-raised);
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme #p10 #p10html2 :is(thead th, tbody td) {
    border: 0;
    box-shadow: none;
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme #p10 #p10html2 thead th {
    font-weight: 600;
    border-bottom: 1px solid var(--mc-border);
}
body.meshcentralnewlook-theme #p10 #p10html2 tbody td {
    background: var(--mc-panel);
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme #p10 #p10html2 tbody .altBack td {
    background: var(--mc-panel-raised);
}
body.meshcentralnewlook-theme #p10 #p10html2 .pwsBlack { background-color: #c5ccd1; }
body.meshcentralnewlook-theme #p10 #p10html2 :is(.pwsBlue, .pwsBlue2) { background-color: #5592ff; }
body.meshcentralnewlook-theme #p10 #p10html2 .pwsDarkgreen { background-color: #58a54c; }

/* Legacy surfaces have light defaults, and some builds set them inline. */
body.meshcentralnewlook-theme #column_l :is(h1, h2, h3, h4) { color: var(--mc-ink) !important; }
body.meshcentralnewlook-theme #column_l :is(#p1title, #p2title, #p3title, #p4title, #p5title, #p6title) > .fs-4.fw-bold {
    color: var(--mc-ink) !important;
    font-size: 1.25rem !important;
    font-weight: 600 !important;
}
body.meshcentralnewlook-theme #p1 :is(td.g1t, td.g2t) {
    background: var(--mc-panel) !important;
}
body.meshcentralnewlook-theme #p2 :is(.card.mb-3, .card.mb-3 .card-body, #p2AccountImageFrame) {
    --bs-card-bg: var(--mc-glass-base);
    --bs-card-color: var(--mc-ink);
    background: transparent !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-border) !important;
}
body.meshcentralnewlook-theme #p2 .card.mb-3 :is(.card-title.e1, .card-text) {
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme :is(#p1 .e2t, #p2 .e2, #p6 .serverStateTableCell, #p40 .serverStateTableCell) {
    background: var(--mc-surface) !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-border) !important;
}
body.meshcentralnewlook-theme :is(#p1 .e2t, #p2 .e2, #p6 .serverStateTableCell, #p40 .serverStateTableCell) a:not(.btn) {
    color: var(--mc-link) !important;
}
body.meshcentralnewlook-theme :is(#p1 .auto-style1,
    #p2 .auto-style1, #p4 .auto-style1, #p5 .auto-style1, #p6 .auto-style1,
    #p4 .bar) {
    background: var(--mc-panel) !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-border) !important;
}
body.meshcentralnewlook-theme :is(#p3, #p4) :is(.pTable, .table, .p3eventsTable, .p3usersTable) {
    --bs-table-bg: transparent;
    --bs-table-color: var(--mc-ink);
    --bs-table-border-color: var(--mc-glass-edge);
    --bs-table-hover-bg: color-mix(in srgb, var(--mc-ink) 5%, transparent);
    --bs-table-hover-color: var(--mc-ink);
    --bs-table-striped-bg: color-mix(in srgb, var(--mc-ink) 5%, transparent);
    --bs-table-striped-color: var(--mc-ink);
    background: linear-gradient(155deg,var(--mcd-card-top,rgb(var(--mcd-surface,62 66 71) / .30)),var(--mcd-card-bottom,rgb(var(--mcd-surface,62 66 71) / .19))) !important;
    border: 1px solid var(--mc-glass-edge) !important; border-radius: 7px;
    border-collapse: separate !important; border-spacing: 0 !important;
}
body.meshcentralnewlook-theme :is(#p3, #p4) :is(.pTable, .table, .p3eventsTable, .p3usersTable) :is(th, td):not(.userTableHeader) {
    background: transparent !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-glass-edge) !important;
}
body.meshcentralnewlook-theme :is(#p3,#p4) > .pTable {
    backdrop-filter: blur(14px) saturate(1.1);
    background: linear-gradient(155deg, rgb(var(--mcd-surface,62 66 71) / .48), rgb(var(--mcd-surface,62 66 71) / .30)) !important;
    margin-bottom: 4px;
}
body.meshcentralnewlook-theme #p4 .userTableHeader {
    background: rgb(var(--mcd-surface,62 66 71) / .30) !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-glass-edge);
}
body.meshcentralnewlook-theme #p3 #p3events .p3eventsTable tr:hover > td { background: color-mix(in srgb, var(--mc-ink) 5%, transparent) !important; }
body.meshcentralnewlook-theme #p1 :is(.viewSelector, .viewSelector:hover) {
    opacity: 1;
    background-color: var(--mc-panel-raised);
    box-shadow: inset 0 0 0 1px var(--mc-border);
}
body.meshcentralnewlook-theme #p1 .viewSelector.viewSelectorSel {
    background: var(--mc-panel-raised) !important;
    color: var(--mc-ink);
    box-shadow: inset 0 0 0 1px var(--mc-accent);
}
body.meshcentralnewlook-theme #p1 .viewSelector > div { filter: grayscale(1) brightness(0) invert(.91); }

/* Native view controls remain the actual clickable nodes; replace only their appearance. */
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons:not([hidden],[style*="display:none"],[style*="display: none"]) {
    display:inline-flex!important;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:3px;
    padding:3px;border-radius:9px;background:var(--mc-glass-base);box-shadow:inset 0 0 0 1px var(--mc-glass-edge);
}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > :is(#devViewButton1,#devViewButton2,#devViewButton3,#devViewButton4,#devViewButton5):not([hidden],[style*="display:none"],[style*="display: none"]) {
    display:inline-grid!important;place-items:center;float:none!important;
    width:32px!important;height:32px!important;flex:0 0 32px;margin:0!important;padding:0!important;
    background:transparent!important;color:var(--mc-muted)!important;opacity:1!important;
    border-radius:6px;box-shadow:none!important;cursor:pointer;line-height:1!important;
}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > :is(#devViewButton1,#devViewButton2,#devViewButton3,#devViewButton4,#devViewButton5) > :is(svg,i,div) {display:none!important}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > :is(#devViewButton1,#devViewButton2,#devViewButton3,#devViewButton4,#devViewButton5)::before{content:"";display:block;width:18px;height:18px;background:currentColor;mask:var(--mcd-view-icon) center/contain no-repeat}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > :is(#devViewButton1,#devViewButton2,#devViewButton3,#devViewButton4,#devViewButton5):hover{background:var(--mc-panel)!important;color:var(--mc-ink)!important}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > :is(#devViewButton1,#devViewButton2,#devViewButton3,#devViewButton4,#devViewButton5).viewSelectorSel{background:var(--mc-subnav-selected)!important;color:var(--mc-link)!important;box-shadow:inset 0 0 0 1px var(--mc-border)!important}
body.meshcentralnewlook-theme.mcd-family-bento:not(.mcd-light) #p1 #devListToolbarViewIcons > [id^="devViewButton"].viewSelectorSel{background:color-mix(in srgb,var(--mc-panel) 90%,var(--mc-accent))!important;color:#a7c47a!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mc-accent) 45%,transparent)!important}
body.meshcentralnewlook-theme.mcd-family-matrix #p1 #devListToolbarViewIcons > [id^="devViewButton"].viewSelectorSel{outline:1px dashed var(--mc-link);outline-offset:-2px}
body.meshcentralnewlook-theme.mcd-family-form #p1 #devListToolbarViewIcons > [id^="devViewButton"].viewSelectorSel{background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-inset)!important}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > #devViewButton1{--mcd-view-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%205h7M3%2010h7M3%2015h7M14%205h7M14%2010h7M14%2015h7%22%2F%3E%3C%2Fsvg%3E")}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > #devViewButton2{--mcd-view-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%206h1m3%200h14M3%2012h1m3%200h14M3%2018h1m3%200h14%22%2F%3E%3C%2Fsvg%3E")}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > #devViewButton3{--mcd-view-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221.2%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221.2%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221.2%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221.2%22%2F%3E%3C%2Fsvg%3E")}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > #devViewButton5{--mcd-view-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%222.5%22%20y%3D%224%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%229.5%22%20y%3D%224%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2216.5%22%20y%3D%224%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%222.5%22%20y%3D%2214%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%229.5%22%20y%3D%2214%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2216.5%22%20y%3D%2214%22%20width%3D%225%22%20height%3D%226%22%20rx%3D%221%22%2F%3E%3C%2Fsvg%3E")}
body.meshcentralnewlook-theme #p1 #devListToolbarViewIcons > #devViewButton4{--mcd-view-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M20%2010c0%205-8%2011-8%2011S4%2015%204%2010a8%208%200%201%201%2016%200Z%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2210%22%20r%3D%222.5%22%2F%3E%3C%2Fsvg%3E")}

body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p40, #dialog, .modal-content)
    :is(button:not([class*="btn-"]), input[type=button], input[type=submit]) {
    appearance: none;
    border: 1px solid var(--mc-border);
    border-radius: 5px;
    padding: 4px 8px;
    line-height: 1.3;
    font: inherit;
    min-height: 26px;
}
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p40, #dialog, .modal-content)
    :is(button:not([class*="btn-"]), input[type=button], input[type=submit]):not(:disabled):active {
    border-color: var(--mc-link);
}
body.meshcentralnewlook-theme :is(#p4, #p5, #dialog, .modal-content)
    :is(#p5DeleteFileButton, #p4deletebutton, .btn-danger) {
    background: #752619;
    color: #fff;
    border-color: #a7402d;
}
body.meshcentralnewlook-theme :is(#p1, #p2, #p3, #p4, #p5, #p6, #p10, #p40, #dialog, .modal-content) input[type=checkbox] {
    color-scheme: var(--mcd-scheme, dark);
}
body.meshcentralnewlook-theme :is(#column_l, #dialog, .modal-content) .form-switch .form-check-input:checked {
    background-image: var(--bs-form-switch-bg), var(--mc-control);
    background-size: contain, cover;
    background-position: right center, center;
}
body.meshcentralnewlook-theme #masthead.mcd-personal-name .title { display: none; }
body.meshcentralnewlook-theme #masthead.mcd-personal-logo { background-image: var(--mc-glass-sheen) !important; }
body.meshcentralnewlook-theme #masthead.mcd-personal-logo :is(.masthead-title, .titlehtml) img,
body.meshcentralnewlook-theme #masthead.mcd-personal-logo > div[style="float:left"] img { display: none; }
body.meshcentralnewlook-theme #mcd-personal-brand {
    display: inline-flex; align-items: center; gap: 8px; min-height: 40px; max-width: 100%;
    padding-inline: 8px; vertical-align: middle; font-size: 18px; font-weight: 600; overflow-wrap: anywhere;
}
body.meshcentralnewlook-theme #masthead:not(.masthead-container) #mcd-personal-brand { float: left; }
body.meshcentralnewlook-theme #mcd-personal-brand img { height: 28px; max-width: 100px; object-fit: contain; }
/* Render the originally configured native title logo as part of the header,
   independently of the theme's masthead background. Personal branding wins. */
body.meshcentralnewlook-theme #mcd-native-title-picture{
    display:block;max-width:min(150px,100%);max-height:32px;width:auto;height:auto;
    object-fit:contain;flex:0 1 auto;min-width:0;margin-inline-end:6px;
}
body.meshcentralnewlook-theme #masthead:is(.mcd-personal-name,.mcd-personal-logo) #mcd-native-title-picture{display:none!important}

/* MeshCentral 1.3.3 native counts: restrained outlined accent; retain the native zero-result warning. */
body.meshcentralnewlook-theme #p1 #devListToolbar :is(#p1searchcount.text-bg-secondary,#p1selectedcount.text-bg-info){
 background:color-mix(in srgb,var(--mc-panel) 94%,var(--mc-accent))!important;color:var(--mc-link)!important;
 border:1px solid color-mix(in srgb,var(--mc-accent) 44%,var(--mc-border))!important;
 border-radius:6px!important;padding:.32em .65em;font-weight:600;font-variant-numeric:tabular-nums;
}
body.meshcentralnewlook-theme #p1 #devListToolbarSpan {
    background: var(--mc-glass-base) !important;
    border-radius: var(--mc-subnav-radius);
    box-shadow: inset 0 0 0 1px var(--mc-glass-edge);
}
body.meshcentralnewlook-theme #p1 #devListToolbarSpan :is(.h1, .h2, .auto-style1, #devListToolbar) {
    background: transparent !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > .DevSt ~ .DevSt { margin-top: 10px; }
/* Keep the native utility links at the bottom of the device scroll area. */
body.meshcentralnewlook-theme #p1 #xdevices:has(> div > a[onclick*="p10showMeshCmdDialog"], > div > a[onclick*="account_createMesh"], > div > a[onclick*="p10showMeshRouterDialog"]) {
    display: flex;
    flex-direction: column;
    height: 100vh; /* native max-height sets the available scroll area */
}
body.meshcentralnewlook-theme #p1 #xdevices:has(> div > a[onclick*="p10showMeshCmdDialog"], > div > a[onclick*="account_createMesh"], > div > a[onclick*="p10showMeshRouterDialog"]) > * { flex-shrink: 0; }
body.meshcentralnewlook-theme #p1 #xdevices > div:has(> a[onclick*="p10showMeshCmdDialog"], > a[onclick*="account_createMesh"], > a[onclick*="p10showMeshRouterDialog"]) {
    display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
    margin-top: auto !important; padding: 10px 0 6px;
    border-top-color: var(--mc-border) !important;
    font: var(--mc-nav-font); cursor: default !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > div:has(> a[onclick*="p10showMeshCmdDialog"], > a[onclick*="account_createMesh"], > a[onclick*="p10showMeshRouterDialog"]) > a {
    color: var(--mc-muted); text-decoration: none;
}
body.meshcentralnewlook-theme #p1 #xdevices > div:has(> a[onclick*="p10showMeshCmdDialog"], > a[onclick*="account_createMesh"], > a[onclick*="p10showMeshRouterDialog"]) > a:is(:hover,:focus-visible) {
    color: var(--mc-link); text-decoration: underline;
}
body.meshcentralnewlook-theme #p1 #xdevices > div:has(> a[onclick*="p10showMeshCmdDialog"], > a[onclick*="account_createMesh"], > a[onclick*="p10showMeshRouterDialog"]) + div[style*="height:60px"] { display: none; }
body.meshcentralnewlook-theme #p43iframe { background-color: var(--mc-canvas); }
/* Hide only a same-origin, third-party plugin iframe while its palette is pending. */
body.meshcentralnewlook-theme iframe[data-mcd-frame-loading="1"] { visibility:hidden!important; }
/* First-run appearance selection is a standalone view, not a dashboard tab. */
body.meshcentralnewlook-theme.meshcentralnewlook-page.mcd-first-look :is(#masthead,#mastheadx,#topbar,#page_leftbar,#footer){visibility:hidden!important;pointer-events:none!important}
body.meshcentralnewlook-theme.meshcentralnewlook-page.mcd-first-look #p43iframe{
 position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:2147483000!important;margin:0!important;border:0!important
}


body.meshcentralnewlook-theme #p1 #xdevices table:has(.deviceBarIcon) {
    background: transparent;
    border-color: var(--mc-glass-edge);
}
body.meshcentralnewlook-theme #p1 #xdevices table:has(.deviceBarIcon) th {
    background: var(--mc-glass-base) !important;
    color: var(--mc-muted) !important;
    border-color: var(--mc-glass-edge) !important;
    padding-block: 3px;
}
body.meshcentralnewlook-theme #p1 #xdevices tr:has(.deviceBarIcon) > td {
    background: var(--mc-glass-base); color: var(--mc-ink); border-color: var(--mc-glass-edge);
    padding-block: 2px; vertical-align: middle;
}
body.meshcentralnewlook-theme #p1 #xdevices tr:has(.deviceBarIcon) :is(.bar18, .bar24, .deviceBarCheckbox, .deviceBarIcon, .g1, .g2, .style10) {
    background: transparent; color: var(--mc-ink);
}
body.meshcentralnewlook-theme #p1 #xdevices tr:has(.deviceBarIcon):hover > td,
body.meshcentralnewlook-theme #p1 #xdevices tr:has(.deviceBarIcon):focus-within > td {
    background: rgb(var(--mcd-surface, 30 30 30) / .55);
}
body.meshcentralnewlook-theme #p1 #xdevices :is(.style10:hover, .bar18:focus-visible .style10, .bar24:focus-visible .style10) {
    color: var(--mc-link); text-decoration: underline;
}
body.meshcentralnewlook-theme #p1 #xdevices .mcd-os-icon {
    display: inline-block; vertical-align: middle; margin-inline-end: 6px; translate: 0 -1px;
}

/* Replace only recognized native device sprites, retaining their original
   size, clickable wrapper and gray/offline class. */
body.meshcentralnewlook-theme #p1 #xdevices [data-mcd-device-os] {
    background-image:none!important;display:inline-grid;place-items:center;color:var(--mc-ink);
}
body.meshcentralnewlook-theme #p1 #xdevices [data-mcd-device-os]>svg.mcd-device-os-icon{
    width:16px;height:16px;margin:0;translate:none;pointer-events:none;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] [data-mcd-device-os]>svg.mcd-device-os-icon{
    width:28px;height:28px;
}
/* Preserve MeshCentral's offline gray cue without losing the dark-theme icon. */
body.meshcentralnewlook-theme #p1 #xdevices .gray[data-mcd-device-os]{filter:grayscale(1)!important;opacity:.65!important}
body.meshcentralnewlook-theme:not(.mcd-light) #p1 #xdevices .gray[data-mcd-device-os]>svg.mcd-device-os-icon{filter:brightness(1.8)}

/* Detailed native list: retain all native settings/columns and interactions. */
/* MeshCentral replaces off-screen cells with empty inline 20px rows. Keep their
   measured list height without changing populated rows or collapsed groups. */
body.meshcentralnewlook-theme #p1 #xdevices > table tr[name="xxdevice2"]:empty {
    height: var(--mcd-native-row-height,var(--mcd-native-list-row-height,38px)) !important;
}

/* The sticky heading begins 5px below the viewport. Do not paint rows in that gap. */
body.meshcentralnewlook-theme #p1 #xdevices:has(> table tr[name="xxdevice2"]) {
    clip-path: inset(5px 0 0 0);
}
/* Round the paint mask with Form's scroll surface, preventing the cast-shadow
   wedge at the bottom corners without altering the sticky-header top inset. */
body.meshcentralnewlook-theme.mcd-family-form #p1 #xdevices:has(> table tr[name="xxdevice2"]) {
    clip-path: inset(5px 0 0 0 round 0 0 var(--mcd-native-card-radius) var(--mcd-native-card-radius));
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) {
    background: linear-gradient(155deg,var(--mcd-card-top,rgb(var(--mcd-surface,62 66 71) / .30)),var(--mcd-card-bottom,rgb(var(--mcd-surface,62 66 71) / .19))) !important;
    backdrop-filter: blur(14px) saturate(1.1);
    border: 1px solid transparent !important;
    border-radius: 7px;
    border-collapse: separate !important;
    border-spacing: 0 !important;
    overflow: visible;
    box-shadow: none;
    min-width: 700px;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) th {
    height: 36px; padding: 7px 12px !important;
    text-align: left !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    position: sticky; top: 5px; z-index: 4;
    /* 98% opaque adaptive glass tint; preserve full opacity of the column labels. */
    background: linear-gradient(180deg, color-mix(in srgb, color-mix(in srgb, var(--mc-canvas) 35%, rgb(var(--mcd-surface,62 66 71)) 65%) 98%, transparent), color-mix(in srgb, color-mix(in srgb, var(--mc-canvas) 43%, rgb(var(--mcd-surface,62 66 71)) 57%) 98%, transparent)) !important;
    backdrop-filter: blur(15px) saturate(1.1);
    box-shadow: 0 -5px 0 var(--mc-canvas);
    border-bottom: 1px solid var(--mcd-edge, #ffffff1e) !important;
    color: var(--mc-muted) !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) th:first-child { border-radius: 6px 0 0 0; border-left: 1px solid var(--mcd-edge, #ffffff1e); }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) th:last-child { border-radius: 0 6px 0 0; border-right: 1px solid var(--mcd-edge, #ffffff1e); }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) th:first-child:empty::before {
    content: "Device";
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) tr[name="xxdevice2"] > td {
    height: 38px !important;
    padding: 7px 12px !important;
    font-size: 13px !important;
    text-align: left !important;
    background: transparent !important;
    border-bottom: 1px solid var(--mcd-edge, #ffffff1e) !important;
    vertical-align: middle !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) tr[name="xxdevice2"]:last-of-type > td {
    border-bottom-color: transparent !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) tr[name="xxdevice2"]:is(:hover,:focus-within) > td {
    background: color-mix(in srgb, var(--mc-ink) 10%, transparent) !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) tr[name="xxdevice2"] td a {
    color: var(--mc-ink) !important;
    text-decoration: none !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr[name="xxdevice2"]) tr[name="xxdevice2"] td a:is(:hover,:focus-visible) {
    color: var(--mc-link) !important;
    text-decoration: underline !important;
}
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(1) { width: 30% !important; }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(2) { width: 25% !important; }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(3) { width: 13% !important; }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(4) { width: 12% !important; }
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(5),
body.meshcentralnewlook-theme #p1 #xdevices > table:has(tr:first-child > th:nth-child(6):last-child):has(tr[name="xxdevice2"]) th:nth-child(6) { width: 10% !important; }

/* Native notification popover shares the same readable, opaque glass language. */
body.meshcentralnewlook-theme #notifiyBox {
    background: color-mix(in srgb, var(--mc-canvas) 48%, rgb(var(--mcd-surface,62 66 71)) 52%) !important;
    color: var(--mc-ink) !important;
    border: 1px solid var(--mcd-edge, #ffffff1e) !important;
    border-radius: 8px !important;
    backdrop-filter: blur(18px) saturate(1.05);
    box-shadow: 0 12px 30px #0008 !important;
    top: 56px;
    max-width: calc(100vw - 24px);
    max-height: 260px;
    font-size: 13px;
    line-height: 1.5;
}
body.meshcentralnewlook-theme #notifiyBox::before,
body.meshcentralnewlook-theme #notifiyBox::after { content: none !important; display: none !important; }
body.meshcentralnewlook-theme #notifiyBox > .customScroll { max-height: 240px !important; }
body.meshcentralnewlook-theme #notifiyBox .notification {
    color: var(--mc-ink) !important; background: transparent !important;
    border-top: 1px solid var(--mc-glass-edge) !important;
    padding: 7px 5px 4px;
    overflow-wrap: anywhere;
}
body.meshcentralnewlook-theme #notifiyBox .notification:first-child { border-top: 0 !important; }
body.meshcentralnewlook-theme #notifiyBox .notification:hover { background: color-mix(in srgb, var(--mc-ink) 5%, transparent) !important; border-radius: 5px; }
body.meshcentralnewlook-theme #notifiyBox .notification > div:last-child { color: var(--mc-muted) !important; font-size: 11px !important; }
body.meshcentralnewlook-theme #notifiyBox :is(.unselectable,#notifyRemoveAll) {
    color: var(--mc-muted) !important; border-radius: 4px;
}
body.meshcentralnewlook-theme #notifiyBox :is(.unselectable,#notifyRemoveAll):hover { color: var(--mc-ink) !important; background: color-mix(in srgb, var(--mc-ink) 5%, transparent); }
body.meshcentralnewlook-theme #masthead #notificationBadge {
    background: linear-gradient(95deg,#9a1e09,#db2802) !important;
    color: #fff !important; border: 1px solid var(--mcd-edge, #ffffff1e);
    box-shadow: none !important;
}
/* Menus must remain readable when layered over cards and the iframe. */
body.meshcentralnewlook-theme :is(#userDropdownMenu, #uiSubmenu, .dropdown-menu, .contextMenu) {
    background: color-mix(in srgb, var(--mc-canvas) 52%, rgb(var(--mcd-surface, 62 66 71)) 48%) !important;
    backdrop-filter: blur(14px);
    border: 1px solid var(--mcd-edge, #ffffff1e) !important;
    box-shadow: 0 12px 28px #0006;
}
/* Presentation only: hide all scrollbars while preserving every native overflow rule. */
html:has(body.meshcentralnewlook-theme),
body.meshcentralnewlook-theme, body.meshcentralnewlook-theme * {
    scrollbar-width: none !important;
    scrollbar-color: auto !important;
}
html:has(body.meshcentralnewlook-theme)::-webkit-scrollbar,
body.meshcentralnewlook-theme::-webkit-scrollbar,
body.meshcentralnewlook-theme *::-webkit-scrollbar {
    display: none !important; width: 0 !important; height: 0 !important;
}
/* Modal/confirmation surfaces are deliberately opaque enough to keep underlying page text out. */
body.meshcentralnewlook-theme :is(#dialog,.modal-content) {
    background: color-mix(in srgb, var(--mc-canvas) 48%, rgb(var(--mcd-surface,62 66 71)) 52%) !important;
    backdrop-filter: blur(18px) saturate(1.05);
    border: 1px solid var(--mcd-edge, #ffffff1e) !important; border-radius: 8px;
    box-shadow: 0 16px 48px #0008;
    --bs-modal-bg: color-mix(in srgb, var(--mc-canvas) 48%, rgb(var(--mcd-surface,62 66 71)) 52%);
}
body.meshcentralnewlook-theme :is(#dialogHeader,#dialogBody,.modal-header,.modal-body,.modal-footer) {
    background: transparent !important; color: var(--mc-ink);
}
body.meshcentralnewlook-theme :is(#dialogHeader,.modal-header,.modal-footer) { border-color: var(--mc-glass-edge) !important; }

body.meshcentralnewlook-theme #p2 #p2AccountImageFrame,
body.meshcentralnewlook-theme #p2 .card.mb-3 {
    background: linear-gradient(155deg,var(--mcd-card-top,rgb(var(--mcd-surface,62 66 71) / .30)),var(--mcd-card-bottom,rgb(var(--mcd-surface,62 66 71) / .19))) !important;
    border: 1px solid var(--mcd-edge, #ffffff1e); border-radius: 7px; backdrop-filter: blur(14px) saturate(1.1);
    box-shadow: inset 0 1px 0 #ffffff0d;
}

body.meshcentralnewlook-theme #p2 #p2AccountImageFrame #p2AccountImage {
    background-color: transparent !important;
    border-color: var(--mc-glass-edge) !important;
}
body.meshcentralnewlook-theme #p2 .card.mb-3 .card-body {
    background: transparent !important;
}
/* Shared native action rows: glass, minimal controls, no solid blue toolbar. */
body.meshcentralnewlook-theme :is(#devListToolbarSpan, #p4toolbarActions, #p5toolbar, #p9toolbar, #p13toolbar, #p18toolbar) {
    background: linear-gradient(155deg, rgb(var(--mcd-surface, 62 66 71) / .48), rgb(var(--mcd-surface, 62 66 71) / .30)) !important;
    backdrop-filter: blur(14px) saturate(1.1);
    border: 1px solid var(--mc-glass-edge);
    border-radius: var(--mc-subnav-radius);
    box-shadow: inset 0 1px 0 #ffffff0d;
    position: sticky;
    top: 0;
    z-index: 5;
}
body.meshcentralnewlook-theme :is(#devListToolbarSpan, #p4toolbarActions, #p5toolbar, #p9toolbar, #p13toolbar, #p18toolbar) :is(td, #p5filehead, #p5filesubhead, #p9toolbar2) {
    background: transparent !important;
}
body.meshcentralnewlook-theme :is(#p5filesubhead, #p9toolbar2) {
    border-top: 1px solid var(--mc-glass-edge);
}
body.meshcentralnewlook-theme :is(#devListToolbarSpan, #p4toolbarActions, #p5toolbar, #p9toolbar, #p13toolbar, #p18toolbar) :is(.btn-primary, .btn-secondary, .btn-outline-secondary):not(.btn-danger) {
    background: rgb(var(--mcd-surface, 62 66 71) / .28) !important;
    border-color: var(--mc-glass-edge) !important;
    color: var(--mc-ink) !important;
}
body.meshcentralnewlook-theme :is(#devListToolbarSpan, #p4toolbarActions, #p5toolbar, #p9toolbar, #p13toolbar, #p18toolbar) :is(.btn-primary, .btn-secondary, .btn-outline-secondary):not(:disabled):is(:hover,:focus-visible) {
    border-color: var(--mc-accent) !important;
    background: rgb(var(--mcd-surface, 62 66 71) / .48) !important;
}
body.meshcentralnewlook-theme :is(#devListToolbarSpan, #p4toolbarActions, #p5toolbar, #p9toolbar, #p13toolbar, #p18toolbar) :is(.btn-primary, .btn-secondary, .btn-outline-secondary):disabled {
    opacity: .5;
    border-color: var(--mc-glass-edge) !important;
}
body.meshcentralnewlook-theme :is(#p5DeleteFileButton,#p4deletebutton):not(:disabled) {
    color: #ff725b !important;
    border-color: #db2802 !important;
}
body.meshcentralnewlook-theme :is(#p5toolbar,#p9toolbar,#p13toolbar,#p5toolbarBottom,#p9toolbarBottom,#p13toolbarBottom) {
    --bs-table-bg: transparent; --bs-table-accent-bg: transparent;
    background: rgb(var(--mcd-surface, 62 66 71) / .30) !important;
    backdrop-filter: blur(14px) saturate(1.1);
    border: 1px solid var(--mc-glass-edge);
}
body.meshcentralnewlook-theme :is(#p5toolbar,#p9toolbar,#p13toolbar,#p5toolbarBottom,#p9toolbarBottom,#p13toolbarBottom) :is(thead,tbody,tr,td) {
    background: transparent !important; box-shadow: none !important;
}
/* Native table toolbars require separated borders for visible rounded corners. */
body.meshcentralnewlook-theme :is(#p5,#p9,#p13) :is(#p5toolbar,#p9toolbar,#p13toolbar,#p5toolbarBottom,#p9toolbarBottom,#p13toolbarBottom) {
    border-collapse: separate !important;
    border-spacing: 0 !important;
    border-radius: var(--mc-subnav-radius) !important;
    border: 1px solid var(--mc-glass-edge) !important;
    background: linear-gradient(155deg, rgb(var(--mcd-surface, 62 66 71) / .48), rgb(var(--mcd-surface, 62 66 71) / .30)) !important;
    backdrop-filter: blur(14px) saturate(1.1);
    box-shadow: inset 0 1px 0 #ffffff0d;
}
body.meshcentralnewlook-theme :is(#p5,#p9,#p13) :is(#p5toolbar,#p9toolbar,#p13toolbar,#p5toolbarBottom,#p9toolbarBottom,#p13toolbarBottom) :is(thead,tbody,tr,td) {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
}
body.meshcentralnewlook-theme #p5 #p5toolbar #p5filesubhead,
body.meshcentralnewlook-theme #p9 #p9toolbar #p9toolbar2 {
    border-top: 1px solid var(--mc-glass-edge) !important;
}
/* MeshCentral fixes these file subheaders at 28px, shorter than modern selects.
   Let only the sorting rows fit their own controls, with a small inside gutter. */
body.meshcentralnewlook-theme :is(#p5filesubhead,#p9toolbar .areaHead3,#p13toolbar .areaHead3) {
    height: auto !important;
    min-height: 36px;
    padding: 4px 8px !important;
    vertical-align: middle;
    box-sizing: border-box;
}
body.meshcentralnewlook-theme :is(#p5sortdropdown,#p9sortdropdown,#p9sizedropdown,#p13sortdropdown,#p13sizedropdown) {
    min-height: 28px;
    max-width: 100%;
    border: 1px solid var(--mc-glass-edge);
    border-radius: 6px;
    box-sizing: border-box;
    vertical-align: middle;
}
/* Grid/list tile: one glass surface through the icon, name, and status area. */
/* Native tiles use widths computed against the outer page, before sidebar and
   group gutters are applied. Let each actual content container size its tracks.
   Auto-fill keeps incomplete last rows aligned with the full rows above. */
body.meshcentralnewlook-theme #p1 #xdevices :is(.mcd-flat-device-grid,[id^="DevxCol"]:has(>[name="xxdevice1"])) {
    display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,300px),1fr));
    gap: 13px 8px; align-items: start; min-width: 0;
}
body.meshcentralnewlook-theme #p1 #xdevices .mcd-flat-device-grid { padding-block: 7px 4px; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] {
    width: 100% !important; min-width: 0; max-width: 100%; height: 54px !important; padding: 0 !important; box-sizing: border-box; vertical-align: top;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] table { table-layout: fixed; max-width: 100%; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] > table { width: 100% !important; height: 54px !important; margin-inline-end: 0; overflow: hidden; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] td.e2t { min-width:0; overflow:hidden; padding-inline-end:4px; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] td:is(.g1t,.g2t) { width: 2px !important; padding:0 !important; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] .e1t { width:100% !important; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] > table {
    background: rgb(var(--mcd-surface, 62 66 71) / .23) !important;
    border-bottom: 1px solid var(--mc-glass-edge);
    border-right: 1px solid var(--mc-glass-edge);
    border-radius: 4px;
    padding-inline: 4px;
    box-sizing: border-box;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] > table :is(table,tbody,tr,td,.g1t,.g2t,.e2t) {
    background: transparent !important;
    border-color: transparent !important;
}
/* Give the native tile selection checkbox breathing room at the card edge. */
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] > table td:has(> input.DeviceCheckbox) {
    padding-inline-start: 8px !important;
    width: 30px !important;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] > table:is(:hover,:focus-within) {
    background: rgb(var(--mcd-surface, 62 66 71) / .36) !important;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] .mcd-grid-os {
    display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 11px;
    line-height: 15px; color: var(--mc-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] .mcd-grid-os-label { min-width:0; flex:1 1 auto; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
body.meshcentralnewlook-theme #p1 #xdevices [name="xxdevice1"] .mcd-grid-os svg { flex: 0 0 13px; width: 13px; height: 13px; margin: 0; }

/* Classic desktop otherwise fixes the shell at 960px even in a narrow window. */
@media (max-width: 960px) {
    body.meshcentralnewlook-theme:not(:has(#theme-stylesheet)) #container {
        min-width: 0;
        max-width: 100%;
        box-sizing: border-box;
    }
    body.meshcentralnewlook-theme.fullscreen:not(.fulldesk, :has(#theme-stylesheet)) #container {
        grid-template-columns: 90px minmax(0, 1fr);
    }
    body.meshcentralnewlook-theme:not(:has(#theme-stylesheet)) :is(#topbar, #column_l) {
        overflow-x: auto;
    }
}
/* Shared page headings and action strips, including opt-in future plugin controls. */
body.meshcentralnewlook-theme #column_l > div > [id$="title"],
body.meshcentralnewlook-theme #column_l [data-meshcentralnewlook-heading] { margin-block: 0 var(--mc-page-space); }
body.meshcentralnewlook-theme #column_l :is(.areaHead,[data-meshcentralnewlook-toolbar]) {
    background: linear-gradient(155deg, rgb(var(--mcd-surface,62 66 71) / .48), rgb(var(--mcd-surface,62 66 71) / .30)) !important;
    backdrop-filter: blur(14px) saturate(1.1);
    border: 1px solid var(--mc-glass-edge) !important;
    border-radius: var(--mc-subnav-radius);
    box-shadow: inset 0 1px 0 #ffffff0d;
}
body.meshcentralnewlook-theme #column_l :is(.areaHead,[data-meshcentralnewlook-toolbar]) :is(.btn-primary,.btn-secondary,.btn-outline-secondary):not(.btn-danger) {
    background: rgb(var(--mcd-surface,62 66 71) / .28) !important;
    color: var(--mc-ink) !important;
    border-color: var(--mc-glass-edge) !important;
}
body.meshcentralnewlook-theme #column_l :is(.areaHead,[data-meshcentralnewlook-toolbar]) :is(.btn-primary,.btn-secondary,.btn-outline-secondary):not(:disabled):is(:hover,:focus-visible) {
    border-color: var(--mc-accent) !important;
}
body.meshcentralnewlook-theme #column_l :is([data-meshcentralnewlook-settings],.form-control,.form-select,.form-control-sm,.form-select-sm) {
    color: var(--mc-ink);
    border-color: var(--mc-glass-edge);
    background-color: var(--mc-panel-raised);
}
body.meshcentralnewlook-theme #column_l [data-meshcentralnewlook-settings] {
    background: var(--mc-glass-base); border: 1px solid var(--mc-glass-edge); border-radius: var(--mc-subnav-radius);
    backdrop-filter: blur(14px) saturate(1.1);
}
/* Light surfaces keep the same layout and restrained glass treatment. */
body.meshcentralnewlook-theme.mcd-light {
    --mc-glass-sheen: linear-gradient(180deg,var(--mcd-shine,#ffffff50),transparent 55%);
    --bs-body-color-rgb: 32,38,46;
    --bs-emphasis-color-rgb: 32,38,46;
    --bs-secondary-color-rgb: 77,88,99;
    --bs-link-color-rgb: 32,38,46;
    --bs-link-hover-color-rgb: 32,38,46;
}
body.meshcentralnewlook-theme.mcd-light :is(#column_l,#dialog,.modal-content) .btn-close { filter: grayscale(1) !important; }
body.meshcentralnewlook-theme.mcd-light #page_leftbar .lbbutton .lbtg,
body.meshcentralnewlook-theme.mcd-light #p1 .viewSelector > div,
body.meshcentralnewlook-theme.mcd-light #p10 .hoverButton { filter: grayscale(1) brightness(.25) !important; }
body.meshcentralnewlook-theme.mcd-light #p10 #p10html :is(span,i):is([style^="color:green" i],[style^="color:#008000" i]) { color:#187311!important; }
body.meshcentralnewlook-theme.mcd-light #p10 #p10html :is(span,i):is([style^="color:red" i],[style^="color:#ff0000" i]) { color:#a0210a!important; }
body.meshcentralnewlook-theme.mcd-light :is(#dialog,#column_l,.modal-content) :is(.text-white,.text-light):not(.btn-primary,.btn-danger,.badge) { color:var(--mc-ink)!important; }
body.meshcentralnewlook-theme.mcd-light #masthead :is(.title,.title2) { color:var(--mc-ink)!important; }
body.meshcentralnewlook-theme.mcd-light #masthead #userDropdownButton :is(#userDropdownName,.fa-chevron-down,.LogoffLinkColor) {
    color:#000 !important;
}
body.meshcentralnewlook-theme.mcd-light #p1 .devHeaderx { color:var(--mc-muted)!important; }
body.meshcentralnewlook-theme.mcd-light :is(#p5DeleteFileButton,#p4deletebutton):not(:disabled){color:#a6250c!important}
body.meshcentralnewlook-theme #p2 a[onclick*="account_showThemesSwitcher"],
body.meshcentralnewlook-theme #p2 a[onclick*="account_showThemesSwitcher"] + br {display:none!important}

body.meshcentralnewlook-theme :is(#masthead, #topbar, #page_leftbar, #column_l, #dialog, .modal-content) :focus-visible {
    outline: 2px solid var(--mc-link);
    outline-offset: 2px;
}
/* Replace native Bootstrap's blue focus border/shadow with the active palette. */
body.meshcentralnewlook-theme :is(#container,#column_l,#dialog,.modal-content) :is(input:not([type=hidden],[type=button],[type=submit],[type=reset],[type=image],[type=file],[type=color],[type=range],[type=checkbox],[type=radio]),textarea,select):focus {
    border-color:var(--mc-link)!important;
    outline:2px solid var(--mc-link)!important;outline-offset:-2px!important;
    box-shadow:none!important;
}


/* Reference theme variants: styling is scoped to plugin-owned mode classes. */
body.meshcentralnewlook-theme:is(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form){
 --mc-panel:rgb(var(--mcd-surface));--mc-panel-raised:color-mix(in srgb,var(--mc-panel) 93%,var(--mc-ink) 7%);
 --mc-glass-base:var(--mc-panel);--mc-border:var(--mcd-line);--mc-subnav-radius:9px;--mc-subnav-selected:var(--mc-panel-raised);
}
body.meshcentralnewlook-theme:is(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form) :is(#masthead,#mastheadx,#topbar,#footer){backdrop-filter:none;box-shadow:none;background-image:none!important}
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #container{grid-template-columns:224px minmax(0,1fr)!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar{
  width:224px!important;min-width:224px!important;padding:0 12px;box-sizing:border-box;border-inline-end:1px solid var(--mcd-line);
 }
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav{display:flex;flex-direction:column;gap:3px}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:not([hidden],.d-none,[style*="display:none"],[style*="display: none"]){
  display:flex!important;align-items:center;justify-content:flex-start;gap:11px;text-align:left!important;min-height:40px;max-width:100%;width:100%;padding:9px 12px!important;border-radius:8px;font-weight:500;color:var(--mc-muted)!important;
 }
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link[style*="display: none"]{display:none!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link :is(svg,i){width:16px!important;height:16px!important;flex:none;font-size:14px!important;margin:0!important;color:inherit!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link::after{content:attr(title);font:500 14.5px/1.3 "Segoe UI",system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMeshCentralNewLook::after{content:"Overview"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyDevices::after{content:"Devices"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyAccount::after{content:"Account"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyEvents::after{content:"Events"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyFiles::after{content:"Files"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyUsers::after{content:"Users"}
 body.meshcentralnewlook-theme #page_leftbar #LeftMenuMyServer::after{content:"Server"}
 body.meshcentralnewlook-theme #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){color:var(--mc-ink)!important;background:var(--mc-panel-raised)!important;background-image:none!important;font-weight:650}
 body.meshcentralnewlook-theme #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{font-weight:650}
 body.meshcentralnewlook-theme #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2) :is(svg,svg path){fill:currentColor!important;color:inherit!important}
 body.meshcentralnewlook-theme #page_leftbar nav:has(>:nth-child(12))>.nav-link{min-height:31px;padding-block:6px!important}
}
body.meshcentralnewlook-theme.mcd-family-bento #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){border-radius:999px!important;background:var(--mc-accent)!important;color:var(--mcd-on-accent)!important;background-image:none!important}
body.meshcentralnewlook-theme.mcd-family-bento #column_l :is(.card,.pTable,.devHeaderx,#xdevices>table,#p2AccountImageFrame,.table){border-radius:19px!important;background:var(--mc-panel)!important;box-shadow:none!important}
body.meshcentralnewlook-theme.mcd-family-bento :is(#masthead,#topbar,#footer,#page_leftbar){background:var(--mc-canvas)!important}
body.meshcentralnewlook-theme.mcd-family-bento #column_l :is(.areaHead,.deviceBar,.btn):not(.btn-danger,.badge){border-radius:9px!important}
body.meshcentralnewlook-theme.mcd-family-matrix #column_l{background-image:radial-gradient(circle,#2B2B30 1px,transparent 1.1px)!important;background-size:14px 14px!important}
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-light #column_l{background-image:radial-gradient(circle,#D0D0CC .95px,transparent 1.1px)!important}
body.meshcentralnewlook-theme.mcd-family-matrix #column_l :is(.card,.pTable,.devHeaderx,#xdevices>table,#p2AccountImageFrame,.table){background:var(--mc-panel)!important;border-radius:12px!important;box-shadow:none!important}
body.meshcentralnewlook-theme.mcd-family-matrix #masthead :is(.title,.title2),body.meshcentralnewlook-theme.mcd-family-matrix #column_l :is(h1,[id$=title]>.fs-4){font-family:Consolas,"Courier New",monospace!important;letter-spacing:.02em}
body.meshcentralnewlook-theme.mcd-family-form{--mcd-form-raised:9px 9px 19px #0009,-5px -5px 16px #ffffff06;--mcd-form-inset:inset 4px 4px 8px #000a,inset -3px -3px 8px #ffffff09}
body.meshcentralnewlook-theme.mcd-family-form.mcd-light{--mcd-form-raised:8px 8px 17px #9BA7B86D,-7px -7px 18px #FFFFFFCD;--mcd-form-inset:inset 4px 4px 8px #A4AFC071,inset -4px -4px 9px #FFFFFFC0}
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(.card,.pTable,.devHeaderx,#xdevices>table,#p2AccountImageFrame,.table){background:var(--mc-canvas)!important;border-radius:17px!important;box-shadow:var(--mcd-form-raised)!important;border-color:transparent!important}
body.meshcentralnewlook-theme.mcd-family-form #page_leftbar{background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)}
body.meshcentralnewlook-theme.mcd-family-form #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2){background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-inset)}
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(input[type=text],input[type=search],.form-select):not(.badge){box-shadow:var(--mcd-form-inset)!important;border-color:transparent!important}
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(input[type=text],input[type=search],.form-select):not(.badge):focus{border-color:var(--mc-link)!important;box-shadow:none!important}

/* Consistent primary navigation on every desktop page (including native and
   third-party secondary rows). No conditional strip or border on page switches. */
body.meshcentralnewlook-theme:not(.is-mobile,.fulldesk) #topbar{
 background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
body.meshcentralnewlook-theme:not(.is-mobile,.fulldesk) #topbar #MainMenuSpan{
 background:var(--mc-glass-sheen) var(--mc-glass-base)!important;
 box-shadow:inset 0 -1px var(--mc-glass-edge);
}
@supports (backdrop-filter:blur(12px)) or (-webkit-backdrop-filter:blur(12px)){
 body.meshcentralnewlook-theme:not(.is-mobile,.fulldesk) #topbar #MainMenuSpan{
  backdrop-filter:blur(12px) saturate(1.05);-webkit-backdrop-filter:blur(12px) saturate(1.05);
 }
}
body.meshcentralnewlook-theme:is(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form):not(.is-mobile,.fulldesk) #topbar #MainMenuSpan{
 background:var(--mc-glass-base)!important;box-shadow:none;
 backdrop-filter:none;-webkit-backdrop-filter:none;
}
body.meshcentralnewlook-theme.mcd-family-bento:not(.is-mobile,.fulldesk) #topbar #MainMenuSpan{
 background:var(--mc-canvas)!important;
}

/* Reference sidebar: common geometry, native controls untouched. */
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mc-sidebar:color-mix(in srgb,var(--mc-canvas) 96%,var(--mc-ink) 4%)}
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mc-sidebar:color-mix(in srgb,var(--mc-canvas) 76%,rgb(var(--mcd-surface,62 66 71)) 24%);--mc-sidebar-hover:color-mix(in srgb,var(--mc-canvas) 48%,rgb(var(--mcd-surface,62 66 71)) 52%)}
 body.meshcentralnewlook-theme.fullscreen.mcd-light:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mc-sidebar:color-mix(in srgb,var(--mc-canvas) 64%,rgb(var(--mcd-surface,205 210 217)) 36%)}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar{background:var(--mc-sidebar)!important;border-inline-end:1px solid var(--mcd-line)!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead{background-image:linear-gradient(to right,var(--mc-sidebar) 0 223px,var(--mcd-line) 223px 224px,var(--mc-canvas) 224px 100%)!important;box-shadow:none!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead .masthead-left{min-width:0;max-width:224px;padding-inline:0!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead .masthead-titles-container{min-width:0;max-width:192px}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead :is(.title,#mcd-personal-brand){font-size:16px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:192px}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link::after{font-weight:450;color:var(--mc-muted)}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:var(--mc-ink)!important;font-weight:650}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar #LeftMenuScriptTask::after{content:"Scripts"}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){box-shadow:none}
 @supports(mask-image:url("")){
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(#LeftMenuMeshCentralNewLook,#LeftMenuMyDevices,#LeftMenuEndpointSecurity,#LeftMenuInventory,#LeftMenuScriptTask,#LeftMenuMyAccount,#LeftMenuMyEvents,#LeftMenuMyFiles,#LeftMenuMyUsers,#LeftMenuMyServer)> :is(svg,i){display:none!important}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(#LeftMenuMeshCentralNewLook,#LeftMenuMyDevices,#LeftMenuEndpointSecurity,#LeftMenuInventory,#LeftMenuScriptTask,#LeftMenuMyAccount,#LeftMenuMyEvents,#LeftMenuMyFiles,#LeftMenuMyUsers,#LeftMenuMyServer)::before{content:"";display:block;width:18px;height:18px;flex:none;background:currentColor;mask:var(--mcd-nav-icon) center/contain no-repeat}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMeshCentralNewLook{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyDevices{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223%22%20y%3D%224%22%20width%3D%2218%22%20height%3D%2213%22%20rx%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M8%2021h8m-4-4v4%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuEndpointSecurity{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%203%204%206v6c0%204%203%207%208%209%205-2%208-5%208-9V6z%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuInventory{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m12%203%209%205-9%205-9-5%209-5Zm9%205v8l-9%205-9-5V8m9%205v8%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuScriptTask{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m4%206%205%206-5%206m9%200h7%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyAccount{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227%22%20r%3D%224%22%2F%3E%3Cpath%20d%3D%22M4%2021v-3a8%208%200%200%201%2016%200v3%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyEvents{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%206h16M4%2012h12M4%2018h8%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyFiles{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%206h7l2%203h9v11H3z%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyUsers{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227%22%20r%3D%224%22%2F%3E%3Cpath%20d%3D%22M4%2021v-3a8%208%200%200%201%2016%200v3%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #LeftMenuMyServer{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%224%22%20y%3D%223%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%2214%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Cpath%20d%3D%22M7%206.5h1m-1%2011h1%22%2F%3E%3C%2Fsvg%3E")}
 }
}


/* Form has a single sculpted surface: no different sidebar tint or top seam. */
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mc-sidebar:var(--mc-canvas);--mcd-form-side-shadow:#0009}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form.mcd-light:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mcd-form-side-shadow:#9BA7B86D}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar{
  background:var(--mc-canvas)!important;border-inline-end:0!important;box-shadow:none!important;
 }
 /* Join the name row and navigation into one uninterrupted Form surface.
    One full-height cast shadow replaces independent masthead/sidebar shadows. */
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look,:has(#mcdDashboardModalShield))::before{
  content:"";position:fixed;inset:0 auto 0 0;width:224px;pointer-events:none;
  box-shadow:8px 0 15px -5px var(--mcd-form-side-shadow);z-index:31;
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look,:has(#mcdDashboardModalShield))::before{width:62px}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead{
  background-color:var(--mc-canvas)!important;background-image:none!important;box-shadow:none!important;
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-inset)!important;
 }
}


/* Device search is a text field, not another raised toolbar button. */
body.meshcentralnewlook-theme #column_l #p1 :is(#SearchInput,#KvmSearchInput) {
 width:clamp(160px,17vw,240px)!important;min-width:100px;max-width:100%;
 flex:0 1 auto;box-sizing:border-box;cursor:text;
 background-color:color-mix(in srgb,var(--mc-canvas) 92%,var(--mc-ink) 8%)!important;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b1b9c0' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6.5'/%3E%3Cpath d='m16 16 4 4'/%3E%3C/svg%3E")!important;
 background-repeat:no-repeat;background-position:10px center;background-size:15px;
 padding-inline:32px 30px!important;border:1px solid var(--mc-border)!important;border-radius:6px!important;
 box-shadow:none!important;color:var(--mc-ink)!important;outline:none;
}
body.meshcentralnewlook-theme.mcd-light #column_l #p1 :is(#SearchInput,#KvmSearchInput) {
 background-color:color-mix(in srgb,var(--mc-canvas) 50%,white)!important;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235b6471' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6.5'/%3E%3Cpath d='m16 16 4 4'/%3E%3C/svg%3E")!important;
}
body.meshcentralnewlook-theme #column_l #p1 :is(#SearchInput,#KvmSearchInput)::placeholder{color:var(--mc-muted);opacity:1}
body.meshcentralnewlook-theme #column_l #p1 :is(#SearchInput,#KvmSearchInput):focus{border-color:var(--mc-link)!important;outline:1px solid var(--mc-link);outline-offset:0}
@media(max-width:799px){body.meshcentralnewlook-theme #column_l #p1 :is(#SearchInput,#KvmSearchInput){width:clamp(100px,22vw,160px)!important;padding-inline:27px 22px!important;background-position:7px center}}
/* Dashboard dialogs are inside a same-origin iframe; extend their existing
   backdrop exactly over the parent viewport outside the iframe, not twice
   over the dashboard. The four strips track the iframe's bounds. */
body.meshcentralnewlook-theme #mcdDashboardModalShield{position:fixed;inset:0;z-index:2147482990;pointer-events:none}
body.meshcentralnewlook-theme #mcdDashboardModalShield>div{position:absolute;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);pointer-events:auto}

/* Each style owns the selected navigation surface; only Form is recessed. */
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  background:var(--mc-subnav-selected)!important;color:color-mix(in srgb,var(--mc-link) 85%,var(--mc-ink))!important;box-shadow:inset 3px 0 var(--mc-link),inset 0 0 0 1px var(--mc-border)!important;border-radius:7px
 }
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:color-mix(in srgb,var(--mc-link) 85%,var(--mc-ink))!important}
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:not(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]):hover{background:var(--mc-sidebar-hover)!important;color:var(--mc-ink)!important}
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:not(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]):hover::after{color:var(--mc-ink)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  border-radius:8px!important;background:var(--mc-accent)!important;color:var(--mcd-on-accent)!important;box-shadow:none!important
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:var(--mcd-on-accent)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  border-radius:4px!important;background:color-mix(in srgb,var(--mc-sidebar) 88%,var(--mc-accent))!important;color:var(--mc-link)!important;box-shadow:none!important;outline:1px dashed var(--mc-accent)!important;outline-offset:-2px
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:var(--mc-link)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){color:var(--mc-link)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:var(--mc-link)!important}
}
body.meshcentralnewlook-theme.mcd-family-matrix #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){background:color-mix(in srgb,var(--mc-panel) 88%,var(--mc-accent))!important;background-image:none!important;color:var(--mc-link)!important;box-shadow:none!important;outline:1px dashed var(--mc-accent)!important;outline-offset:-2px;border-radius:4px}
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-light #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){background:color-mix(in srgb,var(--mc-panel) 93%,#151619)!important;color:#151619!important;outline-color:#151619!important}
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix.mcd-light:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:color-mix(in srgb,var(--mc-sidebar) 93%,#151619)!important;color:#151619!important;outline-color:#151619!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix.mcd-light:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:#151619!important}
}
body.meshcentralnewlook-theme.mcd-family-form #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){background:var(--mc-canvas)!important;background-image:none!important;color:var(--mc-link)!important;box-shadow:var(--mcd-form-inset)!important;border-radius:8px}

/* Bento dark primary selection: keep the lime hero dominant. Secondary menus are unchanged. */
body.meshcentralnewlook-theme.mcd-family-bento:not(.mcd-light) #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){
 background:color-mix(in srgb,var(--mc-panel) 90%,var(--mc-accent))!important;color:var(--mc-accent)!important;background-image:none!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px;
}
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  background:color-mix(in srgb,var(--mc-panel) 90%,var(--mc-accent))!important;color:#a7c47a!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px;
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:#a7c47a!important}
}

/* Bento light primary selection: same restrained treatment, adapted to the light canvas. */
body.meshcentralnewlook-theme.mcd-family-bento.mcd-light #topbar #MainMenuSpan :is(.fullselect,.nav-link.active,.semiselect,.style3sel){
 background:color-mix(in srgb,var(--mc-canvas) 92%,var(--mc-accent))!important;color:var(--mc-accent)!important;background-image:none!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px;
}
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento.mcd-light:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){
  background:color-mix(in srgb,var(--mc-canvas) 92%,var(--mc-accent))!important;color:var(--mc-accent)!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px;
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento.mcd-light:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page])::after{color:var(--mc-accent)!important}
}


/* Compact native sidebar only. Keep the native rail width, behavior and
   hidden mobile/top-nav states; apply desktop family styling to its icons. */
@media(max-width:799.98px){
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar{background:color-mix(in srgb,var(--mc-canvas) 96%,var(--mc-ink) 4%)!important;border-inline-end:1px solid var(--mcd-line)!important}
 body.meshcentralnewlook-theme.fullscreen:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.fulldesk,.arg_hide) #page_leftbar{background:color-mix(in srgb,var(--mc-canvas) 76%,rgb(var(--mcd-surface,62 66 71)) 24%)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-light:not(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form,.menu_stack,.fulldesk,.arg_hide) #page_leftbar{background:color-mix(in srgb,var(--mc-canvas) 64%,rgb(var(--mcd-surface,205 210 217)) 36%)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar{background:var(--mc-canvas)!important;border-inline-end:0!important;box-shadow:none!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav{display:flex;flex-direction:column;gap:4px;padding-inline:8px;box-sizing:border-box}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:not([hidden],.d-none,[style*="display:none"],[style*="display: none"]){display:flex!important;align-items:center;justify-content:center;width:100%!important;min-height:44px;max-width:100%;margin:0!important;padding:0!important;box-sizing:border-box;border-radius:7px!important;color:var(--mc-muted)!important;font-size:0;background:none!important;box-shadow:none!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link :is(svg,i){width:20px!important;height:20px!important;font-size:20px!important;margin:0!important;flex:none;color:inherit!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:not(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]):hover{background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important}
 body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:var(--mc-subnav-selected)!important;color:color-mix(in srgb,var(--mc-link) 85%,var(--mc-ink))!important;box-shadow:inset 3px 0 var(--mc-link),inset 0 0 0 1px var(--mc-border)!important;border-radius:7px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link{border-radius:8px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento:not(.mcd-light,.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:color-mix(in srgb,var(--mc-panel) 90%,var(--mc-accent))!important;color:#a7c47a!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-bento.mcd-light:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:color-mix(in srgb,var(--mc-canvas) 92%,var(--mc-accent))!important;color:var(--mc-accent)!important;box-shadow:none!important;outline:1px solid color-mix(in srgb,var(--mc-accent) 45%,transparent)!important;outline-offset:-2px}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link{border-radius:4px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:color-mix(in srgb,var(--mc-panel) 88%,var(--mc-accent))!important;color:var(--mc-link)!important;box-shadow:none!important;outline:1px dashed var(--mc-accent)!important;outline-offset:-2px;border-radius:4px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix.mcd-light:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:color-mix(in srgb,var(--mc-panel) 93%,#151619)!important;color:#151619!important;outline-color:#151619!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link{border-radius:8px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]){background:var(--mc-canvas)!important;color:var(--mc-link)!important;box-shadow:var(--mcd-form-inset)!important;border-radius:8px!important}
 @supports(mask-image:url("")){
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(#LeftMenuMeshCentralNewLook,#LeftMenuMyDevices,#LeftMenuEndpointSecurity,#LeftMenuInventory,#LeftMenuScriptTask,#LeftMenuMyAccount,#LeftMenuMyEvents,#LeftMenuMyFiles,#LeftMenuMyUsers,#LeftMenuMyServer)> :is(svg,i){display:none!important}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #page_leftbar nav>.nav-link:is(#LeftMenuMeshCentralNewLook,#LeftMenuMyDevices,#LeftMenuEndpointSecurity,#LeftMenuInventory,#LeftMenuScriptTask,#LeftMenuMyAccount,#LeftMenuMyEvents,#LeftMenuMyFiles,#LeftMenuMyUsers,#LeftMenuMyServer)::before{content:"";display:block;width:20px;height:20px;flex:none;background:currentColor;mask:var(--mcd-nav-icon) center/contain no-repeat}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMeshCentralNewLook{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%223%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%227%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyDevices{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223%22%20y%3D%224%22%20width%3D%2218%22%20height%3D%2213%22%20rx%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M8%2021h8m-4-4v4%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuEndpointSecurity{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%203%204%206v6c0%204%203%207%208%209%205-2%208-5%208-9V6z%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuInventory{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m12%203%209%205-9%205-9-5%209-5Zm9%205v8l-9%205-9-5V8m9%205v8%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuScriptTask{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m4%206%205%206-5%206m9%200h7%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyAccount{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227%22%20r%3D%224%22%2F%3E%3Cpath%20d%3D%22M4%2021v-3a8%208%200%200%201%2016%200v3%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyEvents{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%206h16M4%2012h12M4%2018h8%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyFiles{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%206h7l2%203h9v11H3z%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyUsers{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227%22%20r%3D%224%22%2F%3E%3Cpath%20d%3D%22M4%2021v-3a8%208%200%200%201%2016%200v3%22%2F%3E%3C%2Fsvg%3E")}
  body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyServer{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%224%22%20y%3D%223%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%2214%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%2F%3E%3Cpath%20d%3D%22M7%206.5h1m-1%2011h1%22%2F%3E%3C%2Fsvg%3E")}
 }
}

/* MeshCentral mode 3 (fixed width) has no menu_stack class despite showing
   top navigation. Require fullscreen side layout, excluding hidden navigation. */
body.meshcentralnewlook-theme #mcdSidebarToggle{display:none!important}
body.meshcentralnewlook-theme #mcdSidebarTip{display:none;position:fixed;z-index:28;pointer-events:none;max-inline-size:260px;overflow:hidden;border:1px solid var(--mcd-line);border-radius:7px;background:var(--mc-panel-raised);color:var(--mc-ink);box-shadow:0 5px 16px #0003;padding:7px 10px;font:500 13px/1.25 "Segoe UI",sans-serif;white-space:nowrap}
body.meshcentralnewlook-theme #mcdSidebarTip>span{display:inline-block}
body.meshcentralnewlook-theme #masthead :is(.title,#mcd-personal-brand).mcd-title-scrolling{
 text-overflow:clip!important;scroll-behavior:auto!important;
}

@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle{position:absolute;left:176px;top:8px;width:34px;height:32px;display:grid!important;place-items:center;border-radius:7px;border:0;background:color-mix(in srgb,var(--mc-sidebar) 88%,var(--mc-ink));color:var(--mc-ink);box-shadow:0 2px 5px rgb(0 0 0 / 18%);padding:0;cursor:pointer;z-index:1}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle:is(:hover,:focus-visible){background:color-mix(in srgb,var(--mc-sidebar) 88%,var(--mc-ink));color:var(--mc-ink)}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle:focus-visible{outline:1px solid var(--mc-link)}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle svg{width:20px;height:20px}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead .masthead-left{margin-inline-start:0!important;width:136px;max-width:136px!important;flex:0 1 136px}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead .masthead-titles-container{max-width:100%;overflow:hidden}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead :is(.title,.title2,#mcd-personal-brand){max-width:100%;min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead #mcd-personal-brand:not(:has(img)){display:block}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle{left:14px}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #container{grid-template-columns:62px minmax(0,1fr)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #page_leftbar{width:62px!important;min-width:62px!important;padding-inline:8px!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look,.mcd-family-form) #masthead{background-image:linear-gradient(to right,var(--mc-sidebar,var(--mc-canvas)) 0 61px,var(--mcd-line) 61px 62px,var(--mc-canvas) 62px 100%)!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-family-form.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead{background-color:var(--mc-canvas)!important;background-image:none!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead .masthead-left{visibility:hidden!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #page_leftbar nav>.nav-link:not([hidden],.d-none,[style*="display:none"],[style*="display: none"]){justify-content:center!important;padding:9px 0!important;gap:0!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #page_leftbar nav>.nav-link::after{display:none!important}
 body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarTip[data-show]{display:block}
}

/* Plugin-added native secondary and tertiary menus inherit the selected family. */
body.meshcentralnewlook-theme.mcd-family-bento #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td:is(.style3sel,.fullselect,.semiselect,[aria-current=page]),
body.meshcentralnewlook-theme.mcd-family-bento #column_l :is(#p19headers,[data-meshcentralnewlook-subnav])>:is(.on,.active,[aria-selected=true],[aria-current=page]){
 background:var(--mc-accent)!important;color:var(--mcd-on-accent)!important;border-radius:999px!important;box-shadow:none!important;
}
/* Plugin submenus use the family tab shape in every interaction state. */
body.meshcentralnewlook-theme #topbar :is(#InventorySubMenuSpan,#EndpointSecuritySubMenuSpan,#ScriptTaskSubMenuSpan) .topbar_td{border-radius:5px!important}
body.meshcentralnewlook-theme.mcd-family-bento #topbar :is(#InventorySubMenuSpan,#EndpointSecuritySubMenuSpan,#ScriptTaskSubMenuSpan) .topbar_td{border-radius:999px!important}
body.meshcentralnewlook-theme.mcd-family-matrix #topbar :is(#InventorySubMenuSpan,#EndpointSecuritySubMenuSpan,#ScriptTaskSubMenuSpan) .topbar_td{border-radius:4px!important}
body.meshcentralnewlook-theme.mcd-family-form #topbar :is(#InventorySubMenuSpan,#EndpointSecuritySubMenuSpan,#ScriptTaskSubMenuSpan) .topbar_td{border-radius:8px!important}
body.meshcentralnewlook-theme.mcd-family-matrix #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td:is(.style3sel,.fullselect,.semiselect,[aria-current=page]),
body.meshcentralnewlook-theme.mcd-family-matrix #column_l :is(#p19headers,[data-meshcentralnewlook-subnav])>:is(.on,.active,[aria-selected=true],[aria-current=page]){
 background:color-mix(in srgb,var(--mc-panel) 88%,var(--mc-accent))!important;color:var(--mc-link)!important;border-radius:4px!important;outline:1px dashed var(--mc-accent)!important;outline-offset:-2px;box-shadow:none!important;
}
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-light #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td:is(.style3sel,.fullselect,.semiselect,[aria-current=page]),
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-light #column_l :is(#p19headers,[data-meshcentralnewlook-subnav])>:is(.on,.active,[aria-selected=true],[aria-current=page]){
 background:color-mix(in srgb,var(--mc-panel) 93%,#151619)!important;color:#151619!important;outline-color:#151619!important;
}
body.meshcentralnewlook-theme.mcd-family-form #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td:is(.style3sel,.fullselect,.semiselect,[aria-current=page]),
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(#p19headers,[data-meshcentralnewlook-subnav])>:is(.on,.active,[aria-selected=true],[aria-current=page]){
 background:var(--mc-canvas)!important;color:var(--mc-link)!important;border-radius:8px!important;box-shadow:var(--mcd-form-inset)!important;
}

/* Native General: put shadow on the scroll wrapper, not on a clipped table. */
body.meshcentralnewlook-theme{--mcd-native-card-radius:14px}
body.meshcentralnewlook-theme.mcd-family-bento{--mcd-native-card-radius:20px}
body.meshcentralnewlook-theme.mcd-family-matrix{--mcd-native-card-radius:12px}
body.meshcentralnewlook-theme.mcd-family-form{--mcd-native-card-radius:20px}
body.meshcentralnewlook-theme #p10 #p10html2{
 border-radius:var(--mcd-native-card-radius)!important;background:var(--mc-panel);overflow-x:auto;
 border:1px solid var(--mcd-line);
}
body.meshcentralnewlook-theme #p10 :is(#p10html2,#p10html4) table{
 border-collapse:separate!important;border-spacing:0!important;border-radius:var(--mcd-native-card-radius)!important;overflow:hidden;
}
body.meshcentralnewlook-theme #p10 #p10html2 table{margin:0!important;box-shadow:none!important;border-radius:0!important}
body.meshcentralnewlook-theme #p10 #p10html4 table{border:1px solid var(--mcd-line)}
body.meshcentralnewlook-theme.mcd-family-form #p10 #p10html2{
 background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;border:0!important;
}
body.meshcentralnewlook-theme.mcd-family-form #p10 #p10html4 table{
 background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;border:0!important;
}
body.meshcentralnewlook-theme.mcd-family-form #p10 :is(#p10html2,#p10html4) :is(thead th,tbody th){
 background:var(--mc-canvas)!important;border-bottom:1px solid var(--mcd-line)!important;
}
@media(min-width:800px){
 body.meshcentralnewlook-theme.mcd-family-form:not(.fulldesk,.is-mobile) #column_l #p10info{
  box-sizing:border-box;width:calc(100% + 32px)!important;margin-inline:-16px;padding-inline:16px!important;padding-bottom:18px!important;
 }
}

/* Account group cards use Form's opaque rounded surface and existing raised shadow.
   The native scrollport starts at the card edge, clipping the highlight into a
   rectangle; compensate its padding/margin so card geometry stays unchanged. */
@media(min-width:800px){
 body.meshcentralnewlook-theme.mcd-family-form:not(.fulldesk,.is-mobile) #column_l #p2info{
  --mcd-account-shadow-gutter:min(24px,var(--mc-page-gutter));
  box-sizing:border-box;width:calc(100% + 2 * var(--mcd-account-shadow-gutter))!important;
  margin-inline:calc(-1 * var(--mcd-account-shadow-gutter));padding-inline:var(--mcd-account-shadow-gutter)!important;
 }
}
body.meshcentralnewlook-theme.mcd-family-form #p2 #p2meshes .card.mb-3{overflow:hidden}
body.meshcentralnewlook-theme.mcd-family-form #p2 #p2meshes .card.mb-3 .g2{display:none!important}
/* Native Bootstrap's independent light/dark setting must not override New Look ink. */
body.meshcentralnewlook-theme #p20 #p20info3,
body.meshcentralnewlook-theme #p20 #p20info3 .row > .col:not(.text-muted){
 color:var(--mc-ink)!important;
}


/* Native file roots and user details use the same icon and ink system. */
body.meshcentralnewlook-theme #p5 #p5files .filelist[file="999"] :is(.fileIcon1,.fileIcon4){
 background:var(--mc-muted)!important;mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22M3%207a2%202%200%200%201%202-2h4l2%202h8a2%202%200%200%201%202%202v9a2%202%200%200%201-2%202H5a2%202%200%200%201-2-2Z%22%2F%3E%3C%2Fsvg%3E") center/16px 16px no-repeat;
}
body.meshcentralnewlook-theme #p30 #p30html,
body.meshcentralnewlook-theme #p30 #p30html .row>.col:not(.text-muted){color:var(--mc-ink)!important}
body.meshcentralnewlook-theme #p30 picture#MainUserImage:has(>img[src$="user-256.png"]){position:relative}
body.meshcentralnewlook-theme #p30 picture#MainUserImage>img[src$="user-256.png"]{visibility:hidden}
body.meshcentralnewlook-theme #p30 picture#MainUserImage:has(>img[src$="user-256.png"])::after{
 content:"";position:absolute;inset:22%;background:var(--mc-muted);mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227.5%22%20r%3D%224.2%22%20fill%3D%22black%22%2F%3E%3Cpath%20d%3D%22M3.5%2020v-1a8.5%208.5%200%200%201%2017%200v1Z%22%20fill%3D%22black%22%2F%3E%3C%2Fsvg%3E") center/contain no-repeat;pointer-events:none;
}
/* My User > Events uses its own table IDs, not My Events' table. */
body.meshcentralnewlook-theme #p31 :is(.pTable,.p3eventsTable){
 --bs-table-bg:var(--mc-panel)!important;--bs-table-color:var(--mc-ink)!important;--bs-table-hover-bg:var(--mc-panel-raised)!important;--bs-table-hover-color:var(--mc-ink)!important;--bs-table-border-color:var(--mc-glass-edge)!important;
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border-color:var(--mc-glass-edge)!important;
}
body.meshcentralnewlook-theme #p31 :is(.pTable,.p3eventsTable) :is(th,td){
 background:var(--mc-panel)!important;background-image:none!important;color:var(--mc-ink)!important;border-color:var(--mc-glass-edge)!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme #p31 #p31events .p3eventsTable td.DevSt[colspan="4"]{background:var(--mc-panel-raised)!important}
body.meshcentralnewlook-theme #p31 #p31events .p3eventsTable tr:hover>td{background:var(--mc-panel-raised)!important}
body.meshcentralnewlook-theme #p31 #p31events .p3eventsTable td.g1{background-image:none!important;box-shadow:none!important}
body.meshcentralnewlook-theme #p31 :is(label[for="p31filterevents"],label[for="p31limitdropdown"]){color:var(--mc-ink)!important}

/* Device Events: use the same theme surfaces as the already-styled My User Events. */
body.meshcentralnewlook-theme #p16 :is(.pTable,#p16events .p3eventsTable){
 --bs-table-bg:var(--mc-panel)!important;--bs-table-color:var(--mc-ink)!important;--bs-table-hover-bg:var(--mc-panel-raised)!important;--bs-table-hover-color:var(--mc-ink)!important;--bs-table-border-color:var(--mc-glass-edge)!important;
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border:1px solid var(--mc-glass-edge)!important;border-radius:var(--mcd-native-card-radius);border-collapse:separate!important;border-spacing:0!important;overflow:hidden;
}
body.meshcentralnewlook-theme #p16 :is(.pTable,#p16events .p3eventsTable) :is(th,td){
 background:var(--mc-panel)!important;background-image:none!important;color:var(--mc-ink)!important;border-color:var(--mc-glass-edge)!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme #p16 #p16events .p3eventsTable td.DevSt[colspan="4"]{background:var(--mc-panel-raised)!important}
body.meshcentralnewlook-theme #p16 #p16events .p3eventsTable tr:hover>td{background:var(--mc-panel-raised)!important}
body.meshcentralnewlook-theme #p16 #p16events .p3eventsTable td.g1{background-image:none!important;box-shadow:none!important}
body.meshcentralnewlook-theme #p16 :is(label[for="p16filterevents"],label[for="p16limitdropdown"]){color:var(--mc-ink)!important}

/* Default signed-in surfaces echo the dashboard's lightweight glass cards. */
body.meshcentralnewlook-theme:not(:is(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form)) #column_l :is(.card,.pTable,#p10html2,#p10html4 table,#p2AccountImageFrame){
 border-radius:14px!important;box-shadow:0 8px 24px #0003,inset 0 1px 0 #ffffff0b!important;border-color:color-mix(in srgb,var(--mc-ink) 10%,transparent)!important;
}
body.meshcentralnewlook-theme.mcd-light:not(:is(.mcd-family-bento,.mcd-family-matrix,.mcd-family-form)) #column_l :is(.card,.pTable,#p10html2,#p10html4 table,#p2AccountImageFrame){
 box-shadow:0 8px 25px #23364d10,inset 0 1px 0 #ffffffbb!important;
}

body.meshcentralnewlook-theme :is(#p5toolbar,#p9toolbar,#p13toolbar,#p5toolbarBottom,#p9toolbarBottom,#p13toolbarBottom){
 color:var(--mc-ink)!important;--bs-table-color:var(--mc-ink)!important;
}

body.meshcentralnewlook-theme :is(#p9,#p10,#p11,#p12,#p13,#p14,#p15,#p16,#p17,#p18,#p19) .deviceGroupName{color:var(--mc-muted)!important}
/* Native hardware details: remove only the decorative legacy section artwork.
   Keep all generated values, native links, live graph, and action controls. */
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph)>table:has(>tbody>tr>td>img[src^="images/details/"]){
 width:100%!important;border-collapse:separate!important;border-spacing:0!important;table-layout:fixed;
 margin:0 0 12px!important;background:var(--mc-panel)!important;color:var(--mc-ink)!important;
 border:1px solid var(--mc-border)!important;border-radius:var(--mcd-native-card-radius)!important;
}
body.meshcentralnewlook-theme.mcd-family-form #p17 #p17info{box-sizing:border-box;padding:6px 10px 20px!important}
body.meshcentralnewlook-theme.mcd-family-form #p17 :is(#p17info2,#p17graph)>table:has(>tbody>tr>td>img[src^="images/details/"]){background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;border-color:transparent!important}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph)>table>tbody>tr>td:has(>img[src^="images/details/"]){display:none!important}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph)>table>tbody>tr>td:has(>.DevSt){padding:14px 16px!important;vertical-align:top;color:var(--mc-ink)!important;min-width:0}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .DevSt{
 margin:0 0 8px!important;padding:0 0 8px!important;color:var(--mc-ink)!important;background:transparent!important;
 border:0!important;border-bottom:1px solid var(--mcd-line)!important;border-radius:0!important;box-shadow:none!important;
 font-size:14px;font-weight:650;line-height:1.4;
}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .DevSt+div{margin:0!important;max-width:100%;color:var(--mc-ink)!important;overflow-wrap:anywhere}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .row{--bs-gutter-x:0;gap:0;color:var(--mc-ink)}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .row>:first-child{color:var(--mc-muted)!important;padding-inline-end:12px;min-width:0;overflow-wrap:anywhere}
body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .row>:last-child{color:var(--mc-ink)!important;min-width:0;overflow-wrap:anywhere}
@media(min-width:768px){
 body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .row>.col-md-7{width:42%;flex:0 0 auto}
 body.meshcentralnewlook-theme #p17 :is(#p17info2,#p17graph) .row>.col-md-5{width:58%;flex:0 0 auto}
}
body.meshcentralnewlook-theme #p17 #p17info2 :is(table.table,table:has(>tbody>tr>td>.style10)){background:transparent!important;box-shadow:none!important;border:0!important;border-spacing:0!important;margin:0!important}
body.meshcentralnewlook-theme #p17 #p17info2 table:has(>tbody>tr>td>.style10)>tbody>tr>td{padding:3px 0!important;background:transparent!important;box-shadow:none!important;border:0!important}
body.meshcentralnewlook-theme #p17 #p17info2 .style10{background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important;border:1px solid var(--mcd-line)!important;border-radius:8px!important;box-shadow:none!important;padding:10px 12px!important;overflow-wrap:anywhere}
body.meshcentralnewlook-theme #p17 #p17info2 .style10 b{color:var(--mc-ink)!important}
body.meshcentralnewlook-theme #p17 #p17info2 a{color:var(--mc-link)!important}
body.meshcentralnewlook-theme #p17 #p17info2>.DevSt{margin:0!important;padding:12px 16px 8px!important;background:var(--mc-panel)!important;border-radius:var(--mcd-native-card-radius) var(--mcd-native-card-radius) 0 0!important}
body.meshcentralnewlook-theme #p17 #p17info2>.DevSt+div{margin:0 0 12px!important;padding:10px 16px 14px!important;background:var(--mc-panel)!important;border-radius:0 0 var(--mcd-native-card-radius) var(--mcd-native-card-radius)!important}
/* Additional native detail tables inherit the same accessible palette. */
body.meshcentralnewlook-theme :is(#p11,#p12,#p17,#p18) :is(table.table,table.pTable){
 --bs-table-bg:var(--mc-panel);--bs-table-color:var(--mc-ink);--bs-table-hover-bg:var(--mc-panel-raised);--bs-table-hover-color:var(--mc-ink);--bs-table-border-color:var(--mcd-line);
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border-collapse:separate!important;border-spacing:0;border-radius:var(--mcd-native-card-radius);overflow:hidden;
}
body.meshcentralnewlook-theme :is(#p11,#p12,#p17,#p18) :is(table.table,table.pTable) :is(td,th){
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border-color:var(--mcd-line)!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme :is(#p11,#p12,#p17,#p18) :is(table.table,table.pTable) th{background:var(--mc-panel-raised)!important}
body.meshcentralnewlook-theme :is(#p11,#p12,#p17,#p18) :is(table.table,table.pTable) tr:hover>td{background:var(--mc-panel-raised)!important}
/* Keep native Software column headings visible in their own scrolling panel.
   The table's overflow:hidden otherwise prevents position:sticky on its th cells. */
body.meshcentralnewlook-theme #p18 #p18html>div>h4{border-bottom-color:var(--mc-accent)!important}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table{overflow:visible}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table>thead>tr>th{position:sticky;top:0;z-index:3}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table>thead>tr:first-child>th:first-child{border-start-start-radius:var(--mcd-native-card-radius)}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table>thead>tr:first-child>th:last-child{border-start-end-radius:var(--mcd-native-card-radius)}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table>tbody>tr:last-child>td:first-child{border-end-start-radius:var(--mcd-native-card-radius)}
body.meshcentralnewlook-theme #p18 #p18html>div>table.table>tbody>tr:last-child>td:last-child{border-end-end-radius:var(--mcd-native-card-radius)}
@media(min-width:800px){
 body.meshcentralnewlook-theme.mcd-family-form:not(.fulldesk,.is-mobile) #column_l :is(#xdevices,#p3events,#p3users):has(>table){
  border-radius:var(--mcd-native-card-radius)!important;background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;
 }
 body.meshcentralnewlook-theme.mcd-family-form:not(.fulldesk,.is-mobile) #column_l :is(#xdevices,#p3events,#p3users)>table{
  box-shadow:none!important;margin-bottom:0!important;border-radius:0!important;border-collapse:separate!important;border-spacing:0!important;
 }
 /* The list clips a five-pixel sticky-header gap. Square its upper
    backing surface so the raised Form shadow cannot spill into that gap. */
 body.meshcentralnewlook-theme.mcd-family-form.mcd-light:not(.fulldesk,.is-mobile) #column_l #xdevices:has(>table tr[name="xxdevice2"]){
  border-top-left-radius:0!important;border-top-right-radius:0!important;
 }
}

/* Native groups remain in the same table so sticky columns and selection stay aligned. */
body.meshcentralnewlook-theme #p1 #xdevices{--mcd-group-panel:color-mix(in srgb,var(--mc-canvas) 60%,var(--mc-panel) 40%);--mcd-group-edge:var(--mcd-line);--mcd-group-radius:12px;--mcd-list-end-radius:6px}
body.meshcentralnewlook-theme.mcd-family-bento #p1 #xdevices{--mcd-group-panel:var(--mc-panel);--mcd-group-radius:16px;--mcd-list-end-radius:19px}
body.meshcentralnewlook-theme.mcd-family-matrix #p1 #xdevices{--mcd-group-panel:var(--mc-panel);--mcd-group-radius:10px;--mcd-list-end-radius:12px}
body.meshcentralnewlook-theme.mcd-family-form #p1 #xdevices{--mcd-group-panel:var(--mc-canvas);--mcd-group-radius:15px;--mcd-list-end-radius:var(--mcd-native-card-radius)}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt){background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important}
body.meshcentralnewlook-theme #p1 #xdevices:has(>table .DevSt){background:transparent!important;box-shadow:none!important;border-radius:0!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr:has(>td .DevSt)>td{background:transparent!important;border:0!important;padding:12px 0 0!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr:has(>td .DevSt) .DevSt{
 box-sizing:border-box;padding:11px 14px!important;background:var(--mcd-group-panel)!important;border:1px solid var(--mcd-group-edge)!important;
 border-radius:var(--mcd-group-radius) var(--mcd-group-radius) 0 0!important;color:var(--mc-ink)!important;font-weight:600;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr:has(>td .DevSt):not(:has(+tr[name=xxdevice2])) .DevSt,
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) .DevSt:has(svg.fa-chevron-right){border-radius:var(--mcd-group-radius)!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]>td{
 background:var(--mcd-group-panel)!important;border-bottom:1px solid var(--mcd-line)!important;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]>td:first-child{border-inline-start:1px solid var(--mcd-group-edge)!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]>td:last-child{border-inline-end:1px solid var(--mcd-group-edge)!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]:not(:has(+tr[name=xxdevice2]:not([style*="display:none"],[style*="display: none"])))>td{border-bottom:1px solid var(--mcd-group-edge)!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]:not(:has(+tr[name=xxdevice2]:not([style*="display:none"],[style*="display: none"])))>td:first-child{border-radius:0 0 0 var(--mcd-group-radius)!important;background-clip:padding-box}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]:not(:has(+tr[name=xxdevice2]:not([style*="display:none"],[style*="display: none"])))>td:last-child{border-radius:0 0 var(--mcd-group-radius) 0!important;background-clip:padding-box}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(.DevSt) tr[name=xxdevice2]:is(:hover,:focus-within)>td{background:color-mix(in srgb,var(--mcd-group-panel) 90%,var(--mc-ink) 10%)!important}
/* Keep the rounded paint edge on the last visible detailed row, without
   clipping the scroll container, sticky header, or Form's outer shadow. */
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):not(:has(.DevSt)) tr[name=xxdevice2]:not(:has(~tr[name=xxdevice2]:not([style*="display:none"],[style*="display: none"])))>td:first-child{border-end-start-radius:var(--mcd-list-end-radius)!important;background-clip:padding-box}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):not(:has(.DevSt)) tr[name=xxdevice2]:not(:has(~tr[name=xxdevice2]:not([style*="display:none"],[style*="display: none"])))>td:last-child{border-end-end-radius:var(--mcd-list-end-radius)!important;background-clip:padding-box}
body.meshcentralnewlook-theme #p1 #xdevices tr[name=xxdevice2]:is(:hover,:focus-within) :is(.bar18,.bar24,.deviceBarIcon,.deviceBarCheckbox,.style10,.g1,.g2){background:transparent!important}
/* The native column view already has a header and body per group. */
body.meshcentralnewlook-theme #p1 #xdevices>.DevSt{box-sizing:border-box;margin-top:12px!important;padding:10px 14px!important;background:var(--mcd-group-panel)!important;border:1px solid var(--mcd-group-edge)!important;border-radius:var(--mcd-group-radius) var(--mcd-group-radius) 0 0!important}
body.meshcentralnewlook-theme #p1 #xdevices>.DevSt:has(svg.fa-chevron-right){border-radius:var(--mcd-group-radius)!important}
body.meshcentralnewlook-theme #p1 #xdevices>.DevSt+[id^=DevxCol]{box-sizing:border-box;padding:10px 8px;background:var(--mcd-group-panel);border:1px solid var(--mcd-group-edge);border-top:0;border-radius:0 0 var(--mcd-group-radius) var(--mcd-group-radius)}
body.meshcentralnewlook-theme #p1 #xdevices .DevSt .devHeaderx{background:transparent!important;box-shadow:none!important;color:var(--mc-muted)!important;font-weight:500;font-size:13px}
body.meshcentralnewlook-theme #p1 #xdevices .DevSt a[onclick*="addAgentToMesh"]{display:inline-flex;align-items:center;justify-content:center;margin-inline-start:8px;padding:3px 8px;min-height:26px;box-sizing:border-box;background:transparent!important;border:1px solid var(--mc-accent)!important;border-radius:6px;text-decoration:none!important;color:var(--mc-link)!important;font:500 12px/1.2 "Segoe UI",system-ui,sans-serif}
body.meshcentralnewlook-theme #p1 #xdevices .DevSt a[onclick*="addAgentToMesh"]:is(:hover,:focus-visible){background:color-mix(in srgb,var(--mc-accent) 12%,transparent)!important;color:var(--mc-link)!important}

/* Power timeline uses native state meanings, never Bootstrap white/black fills. */
body.meshcentralnewlook-theme #p10 #p10html2 .pwsTransparent{background:transparent!important}
body.meshcentralnewlook-theme #p10 #p10html2 .pwsBlack{background:#89959f!important}
body.meshcentralnewlook-theme.mcd-light #p10 #p10html2 .pwsBlack{background:#c5ccd1!important}
body.meshcentralnewlook-theme #p10 #p10html2 :is(.pwsBlue,.pwsBlue2){background:#5592ff!important}
body.meshcentralnewlook-theme #p10 #p10html2 .pwsDarkgreen{background:#58a54c!important}
body.meshcentralnewlook-theme #p10 #p10html2 tbody .altBack td{background:var(--mc-panel)!important}
body.meshcentralnewlook-theme #p10 #p10html2 tbody tr:not(:last-child)>td{border-bottom:1px solid var(--mcd-line)!important}
body.meshcentralnewlook-theme #p10 #p10html4 table :is(td,th){
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border-color:var(--mcd-line)!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme.mcd-family-form #p10 #p10html4 table :is(td,th){background:var(--mc-canvas)!important}

/* Decorative server illustration is unnecessary inside the themed shell. */
body.meshcentralnewlook-theme #p6 #MainMeshImage{display:none!important}

/* The mode shortcut has its own larger, immediately identifiable icon. */
body.meshcentralnewlook-theme #meshcentralNewLookModeShortcut{
 min-height:44px!important;gap:12px!important;display:flex;align-items:center;
}
body.meshcentralnewlook-theme #meshcentralNewLookModeShortcut .userDropdownMenuIcon{
 width:24px!important;height:24px!important;font-size:24px!important;line-height:24px!important;flex:0 0 24px;color:var(--mc-link)!important;
}
@supports(mask-image:url("")){
 body.meshcentralnewlook-theme #meshcentralNewLookModeShortcut .userDropdownMenuIcon{
  font-size:0!important;background:var(--mc-link);display:inline-block;mask-size:contain;mask-repeat:no-repeat;mask-position:center;
 }
 body.meshcentralnewlook-theme #meshcentralNewLookModeShortcut[data-mode=light] .userDropdownMenuIcon{mask-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%224.5%22%2F%3E%3Cpath%20d%3D%22M12%202v3m0%2014v3M2%2012h3m14%200h3M4.9%204.9%207%207m10%2010%202.1%202.1M4.9%2019.1%207%2017M17%207l2.1-2.1%22%2F%3E%3C%2Fsvg%3E")}
 body.meshcentralnewlook-theme #meshcentralNewLookModeShortcut[data-mode=dark] .userDropdownMenuIcon{mask-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M21%2013.2A9%209%200%200%201%2010.8%203a9%209%200%201%200%2010.2%2010.2Z%22%2F%3E%3Cpath%20d%3D%22M18.5%202.5v4m-2-2h4%22%2F%3E%3C%2Fsvg%3E")}
}

/* All native Back affordances share the theme's control surface and outline chevron. */
body.meshcentralnewlook-theme .backButton{
 width:28px!important;height:28px!important;display:inline-grid!important;place-items:center;box-sizing:border-box;
 background:var(--mc-panel)!important;background-image:none!important;border:1px solid var(--mc-border)!important;
 border-radius:7px!important;color:var(--mc-ink)!important;filter:none!important;box-shadow:none!important;cursor:pointer;
}
body.meshcentralnewlook-theme .backButtonEx{
 display:none!important;
}
body.meshcentralnewlook-theme .backButton::before{
 content:"";display:block;box-sizing:border-box;width:8px;height:8px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;
 transform:translateX(1px) rotate(45deg);
}
body.meshcentralnewlook-theme .backButton:is(:hover,:focus-visible){
 background:var(--mc-panel-raised)!important;border-color:var(--mc-accent)!important;color:var(--mc-link)!important;
}
body.meshcentralnewlook-theme.mcd-family-form .backButton{background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;border-color:transparent!important}
body.meshcentralnewlook-theme.mcd-family-form .backButton:is(:hover,:focus-visible){box-shadow:var(--mcd-form-inset)!important;color:var(--mc-link)!important}

/* Modern MeshCentral emits an inline Font Awesome SVG instead of .backButton. */
body.meshcentralnewlook-theme #column_l :is(svg[data-icon="square-caret-left"][role=button],i.fa-square-caret-left[role=button]){
 width:28px!important;height:28px!important;box-sizing:border-box;padding:4px!important;vertical-align:middle;
 background:var(--mc-panel)!important;background-image:none!important;border:1px solid var(--mc-border)!important;border-radius:7px!important;
 color:var(--mc-ink)!important;filter:none!important;cursor:pointer;
}
@supports(d:path("M 0 0 L 1 1")){
 body.meshcentralnewlook-theme #column_l svg[data-icon="square-caret-left"][role=button] path{
  d:path("M 288 112 L 160 256 L 288 400");fill:none!important;stroke:currentColor!important;stroke-width:45;stroke-linecap:round;stroke-linejoin:round;
 }
}
body.meshcentralnewlook-theme #column_l :is(svg[data-icon="square-caret-left"][role=button],i.fa-square-caret-left[role=button]):is(:hover,:focus-visible){
 background:var(--mc-panel-raised)!important;border-color:var(--mc-accent)!important;color:var(--mc-link)!important;
}
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(svg[data-icon="square-caret-left"][role=button],i.fa-square-caret-left[role=button]){
 background:var(--mc-canvas)!important;box-shadow:var(--mcd-form-raised)!important;border-color:transparent!important;
}
body.meshcentralnewlook-theme.mcd-family-form #column_l :is(svg[data-icon="square-caret-left"][role=button],i.fa-square-caret-left[role=button]):is(:hover,:focus-visible){
 box-shadow:var(--mcd-form-inset)!important;color:var(--mc-link)!important;
}

/* Native device headings and command strips need contrast independently of the remote canvas. */
body.meshcentralnewlook-theme #column_l div[id^="p"][id$="title"] :is(.fs-4,h1,h2){
 color:var(--mc-ink)!important;
}
/* Native device heading glyphs are decorative: Bootstrap text-secondary is
   fixed gray in both modes. Match the heading, including after Font Awesome
   replaces the original i with inline SVG. Never restyle controls/status. */
body.meshcentralnewlook-theme #column_l div[id^="p"][id$="title"] > .fs-4.fw-bold > :is(i.fa-solid,svg.svg-inline--fa).text-secondary:not([role=button],[role=link],[tabindex],[onclick]){
 color:inherit!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea0,#p11 #deskarea4,#p12 .areaHead,#p12 .areaFoot){
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;border-color:var(--mcd-line)!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea0,#p11 #deskarea4,#p12 .areaHead,#p12 .areaFoot) :is(.form-check-label,.deskareaicon){
 color:var(--mc-ink)!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea0,#p11 #deskarea4,#p12 .areaHead,#p12 .areaFoot) :is(.btn-primary,.btn-secondary):not(:disabled){
 background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important;border-color:var(--mc-border)!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea0,#p11 #deskarea4,#p12 .areaHead,#p12 .areaFoot) :is(.btn-primary,.btn-secondary):disabled{
 background:var(--mc-panel)!important;color:var(--mc-muted)!important;border-color:var(--mc-border)!important;opacity:.55!important;
}

/* Desktop console: allocate the *remaining grid cell height*, not another
   viewport estimate. Native adjustPanels still runs for native/fullscreen
   geometry; the canvas shrinks when either command strip wraps. */
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #column_l:has(>#p11:not([style*="display:none"],[style*="display: none"])){
 min-height:0!important;
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11{
 display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11>:is(#p11title,#p11warning,#p11warning2){flex:0 0 auto}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 #deskarea0{
 display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 #deskarea3x{
 flex:1 1 0;height:auto!important;max-height:none!important;min-height:0;
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 :is(#deskarea1,#deskarea4){flex:0 0 auto;min-width:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 :is(#deskarea1,#deskarea4)>div.d-flex{
 min-width:0;max-width:100%;flex-wrap:wrap;
}
body.meshcentralnewlook-theme.fullscreen:not(.fulldesk,.is-mobile):has(#p11:not([style*="display:none"],[style*="display: none"])) #footer{
 /* Reserve the height of a native custom/legal footer in the shell grid. */
 position:relative!important;inset:auto!important;
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #column_l:has(>#p11:not([style*="display:none"],[style*="display: none"])) #column_l_bottomgap{display:none}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 #deskarea4{
 box-sizing:border-box;padding:5px 8px;gap:5px;align-items:center;
 border-top:1px solid var(--mcd-line);border-radius:0 0 var(--mcd-native-tab-radius,6px) var(--mcd-native-tab-radius,6px);
}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 #deskarea4Icons{row-gap:5px;column-gap:4px}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p11 #deskarea4 #DeskControlSpan{margin:0;min-height:0}
body.meshcentralnewlook-theme #p11 #deskarea4 :is(#DeskMonitorSelectionSpan,#DeskLatency,#DeskTimer){color:var(--mc-muted)}
body.meshcentralnewlook-theme #p11 #deskarea4Icons [role=button]{padding:2px 3px;border-radius:4px;color:var(--mc-ink)}
body.meshcentralnewlook-theme #p11 #deskarea4Icons [role=button]:hover{background:var(--mc-panel-raised)}

/* Terminal console: size the output to the space left by both native toolbars. */
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #column_l:has(>#p12:not([style*="display:none"],[style*="display: none"])){min-height:0!important}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12>:is(#p12title,#p12warning,#p12warning2){flex:0 0 auto}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable{display:flex;flex:1 1 0;min-height:0;min-width:0;height:auto!important;max-height:none!important}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable>table,
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable>table>tbody{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable>table>tbody>tr{display:flex;flex:0 0 auto;min-width:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable>table>tbody>tr:has(>#termarea3x){flex:1 1 0;min-height:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termarea3x{flex:1 1 0;min-height:0;min-width:0;height:auto!important;max-height:none!important;max-width:none!important;overflow:hidden}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termarea3xdiv{height:100%!important;min-height:0}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #Term{max-height:100%;overflow:auto}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable :is(.areaHead,.areaFoot){width:100%;min-width:0;box-sizing:border-box;flex:0 0 auto}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #p12 #termTable :is(.areaHead,.areaFoot)>div.d-flex{min-width:0;max-width:100%;flex-wrap:wrap}
body.meshcentralnewlook-theme.fullscreen:not(.fulldesk,.is-mobile):has(#p12:not([style*="display:none"],[style*="display: none"])) #footer{position:relative!important;inset:auto!important}
body.meshcentralnewlook-theme:not(.fulldesk,.is-mobile) #column_l:has(>#p12:not([style*="display:none"],[style*="display: none"])) #column_l_bottomgap{display:none}

/* Native Desktop, Terminal and Files command strips use fixed-coordinate Bootstrap
   Popper menus. A glass backdrop filter creates a different containing block and
   can leave the menu detached or behind a console canvas/file toolbar. */
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead){
 position:relative;z-index:12;overflow:visible!important;
 /* Popper uses fixed viewport coordinates; a glass filter creates a different containing block. */
 backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
/* Files nests the command strip inside a second glass/sticky toolbar table.
   Preserve sticky positioning while removing that extra fixed-position containing block. */
body.meshcentralnewlook-theme #p13 #p13toolbar{
 overflow:visible!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea3x,#p12 #termarea3x){z-index:0;isolation:isolate}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead) .dropdown-menu{
 color:var(--mc-ink)!important;z-index:1000!important;background:var(--mc-panel-raised)!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead) .dropdown-menu .dropdown-item{
 color:var(--mc-ink)!important;padding:7px 12px;border-radius:4px;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead) .dropdown-menu .dropdown-item:is(:hover,:focus-visible,:active){
 color:var(--mc-ink)!important;background:color-mix(in srgb,var(--mc-panel-raised) 89%,var(--mc-ink))!important;
}
body.meshcentralnewlook-theme{
 --mcd-console-connect:#79b875;--mcd-console-disconnect:#db897b;
 --mcd-console-ink:#14181a;
}
body.meshcentralnewlook-theme.mcd-light{
 --mcd-console-connect:#155e0e;--mcd-console-disconnect:#9a220b;
 --mcd-console-ink:#fff;
}
/* Semantic shades inherited from the dashboard's positive/critical palette. */
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 .areaHead,#p1 #KvmDesktopButtons,#p9 #p9toolbar .areaHead,#p13 #p13toolbar .areaHead) :is(.btn-success,.btn-danger){
 --mcd-console-tone:var(--mcd-console-connect);--mcd-console-fill:var(--mcd-console-tone);
 background-color:var(--mcd-console-fill)!important;
 background-image:linear-gradient(110deg,color-mix(in srgb,var(--mcd-console-tone) 94%,#fff),color-mix(in srgb,var(--mcd-console-tone) 95%,#000))!important;
 color:var(--mcd-console-ink)!important;
 border-color:color-mix(in srgb,var(--mcd-console-tone) 85%,var(--mcd-console-ink))!important;
 border-radius:6px!important;box-shadow:none!important;font-weight:600;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 .areaHead,#p1 #KvmDesktopButtons,#p9 #p9toolbar .areaHead,#p13 #p13toolbar .areaHead) .btn-danger{--mcd-console-tone:var(--mcd-console-disconnect)}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 .areaHead,#p1 #KvmDesktopButtons,#p9 #p9toolbar .areaHead,#p13 #p13toolbar .areaHead) :is(.btn-success,.btn-danger):not(:disabled):is(:hover,:focus-visible,:active){
 background-color:color-mix(in srgb,var(--mcd-console-tone) 90%,var(--mcd-console-ink))!important;
 background-image:none!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 .areaHead,#p1 #KvmDesktopButtons,#p9 #p9toolbar .areaHead,#p13 #p13toolbar .areaHead) :is(.btn-success,.btn-danger):disabled{
 color:var(--mc-muted)!important;background:var(--mc-panel-raised)!important;opacity:1!important;border-color:var(--mc-border)!important;
}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead) .btn-group>.btn:not(.dropdown-toggle){border-start-end-radius:0!important;border-end-end-radius:0!important}
body.meshcentralnewlook-theme :is(#p11 #deskarea1,#p12 #termTable .areaHead,#p13 #p13toolbar .areaHead) .btn-group>.dropdown-toggle-split{border-start-start-radius:0!important;border-end-start-radius:0!important}
body.meshcentralnewlook-theme #p11 #deskarea1 #deskstatus{color:var(--mc-muted)!important}
/* Theme the native OK control as a pair of foreground/background tokens.
   Native Bootstrap dark CSS forced white even on Matrix and Bento light accents. */
body.meshcentralnewlook-theme :is(#dialog,.modal-content) :is(#idx_dlgOkButton,#idx_dlgOkButton2,.modal-footer .btn-primary):not(:disabled,.disabled){
 color:var(--mcd-on-accent,#fff)!important;background:var(--mc-control)!important;background-color:var(--mc-accent)!important;
 border-color:var(--mc-accent)!important;opacity:1!important;
}
body.meshcentralnewlook-theme :is(#dialog,.modal-content) :is(#idx_dlgOkButton,#idx_dlgOkButton2,.modal-footer .btn-primary):not(:disabled,.disabled):is(:hover,:focus-visible){
 color:var(--mcd-on-accent,#fff)!important;background:var(--mc-control)!important;background-color:var(--mc-accent)!important;
 border-color:var(--mc-link)!important;
}
body.meshcentralnewlook-theme :is(#dialog,.modal-content) :is(#idx_dlgOkButton,#idx_dlgOkButton2,.modal-footer .btn-primary):is(:disabled,.disabled){
 color:var(--mc-muted)!important;background:var(--mc-panel-raised)!important;border-color:var(--mc-border)!important;
 opacity:1!important;cursor:not-allowed;
}
/* Native Classic dialogs open at the real viewport centre; intentional native
   drag and large-dialog inline geometry still override the default position. */
body.meshcentralnewlook-theme #dialog:not(dialog):not([style*="top:"]):not([style*="left:"]):not([style*="bottom:"]):not([style*="right:"]){
 inset:0;margin:auto;height:max-content;max-width:calc(100vw - 20px);max-height:calc(100dvh - 20px);overflow:auto;
}
/* Desktop Tools: keep the native resizable panel, selectors and process actions. */
body.meshcentralnewlook-theme #p11 #DeskTools{
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;
 border-left:1px solid var(--mc-border)!important;box-shadow:-8px 0 24px #0003;
}
body.meshcentralnewlook-theme #p11 #DeskTools :is(#deskToolsAreaTop,#deskToolsArea){
 background:var(--mc-panel)!important;color:var(--mc-ink)!important;
}
body.meshcentralnewlook-theme #p11 #deskToolsAreaTop{height:38px!important;left:8px;right:8px;border-bottom:1px solid var(--mc-border)}
body.meshcentralnewlook-theme #p11 #deskToolsArea{top:38px!important;left:8px;right:8px}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsTopTab{
 background:transparent!important;color:var(--mc-muted)!important;border-radius:var(--mcd-native-tab-radius,5px)!important;
 top:4px!important;bottom:4px!important;padding:4px 6px!important;width:86px;display:flex;align-items:center;justify-content:center;
 font:500 13px/1.25 "Segoe UI",system-ui,sans-serif;
}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsTopTab[style*="display: none"],
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsTopTab[style*="display:none"]{display:none!important}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsTopTab:hover{background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsTopTab[style*="color: black"]{
 background:var(--mc-control)!important;background-color:var(--mc-accent)!important;color:var(--mcd-on-accent)!important;
}
body.meshcentralnewlook-theme #p11 #DeskTools :is(#deskToolsHeader,#deskToolsServiceHeader){
 height:33px;padding:7px 8px!important;border-bottom:1px solid var(--mc-border)!important;
 background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important;font-size:12px;font-weight:650;text-align:left;
}
body.meshcentralnewlook-theme #p11 #DeskTools :is(#DeskToolsRefreshButton,#deskToolsHeader a,#deskToolsServiceHeader a){
 color:var(--mc-link)!important;text-decoration:none!important;
}
body.meshcentralnewlook-theme #p11 #DeskTools #DeskToolsRefreshButton{padding-top:8px}
body.meshcentralnewlook-theme #p11 #DeskTools :is(#DeskToolsProcesses,#DeskToolsServices){
 top:33px!important;color:var(--mc-ink)!important;background:transparent!important;
}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsBar{
 padding:7px 8px!important;color:var(--mc-ink)!important;border-bottom:1px solid var(--mc-border);
}
body.meshcentralnewlook-theme #p11 #DeskTools .deskToolsBar:hover{background:var(--mc-panel-raised)!important}
/* Fixed-width desktop thumbnails use native size selection but a real responsive
   grid. Variable-width thumbnails keep their native canvas dimensions. */
body.meshcentralnewlook-theme #p1{--mcd-kvm-min:302px}
body.meshcentralnewlook-theme #p1:has(#sizeselect option:nth-child(1):checked){--mcd-kvm-min:180px}
body.meshcentralnewlook-theme #p1:has(#sizeselect option:nth-child(3):checked){--mcd-kvm-min:454px}
body.meshcentralnewlook-theme #p1 #xdevices [id^="DevxCol"]:has(>#devs>div[id^="xkvmid_"]):not([style*="display:none"],[style*="display: none"]){
 display:flex;flex-wrap:wrap;gap:10px;padding:8px!important;box-sizing:border-box;
}
body.meshcentralnewlook-theme #p1:has(#devViewButton3.viewSelectorSel) #xdevices [id^="DevxCol"]:has(>#devs>div[id^="xkvmid_"]):not([style*="display:none"],[style*="display: none"]){
 display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--mcd-kvm-min)),1fr));align-items:start;
}
body.meshcentralnewlook-theme #p1 #xdevices #devs:has(>div[id^="xkvmid_"]){
 display:inline-flex!important;flex-direction:column;vertical-align:top;margin:0!important;
 max-width:100%;min-width:0;border:1px solid var(--mc-border)!important;border-radius:var(--mcd-native-card-radius,12px)!important;
 background:var(--mc-panel)!important;overflow:hidden!important;box-sizing:border-box;color:var(--mc-ink)!important;
}
body.meshcentralnewlook-theme #p1 #xdevices #devs:has(>div[id^="xkvmid_"])>div:first-child{
 background:var(--mc-panel-raised)!important;color:var(--mc-ink)!important;padding:8px 10px!important;
 font-weight:600;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
 border-bottom:1px solid var(--mc-border)!important;min-height:37px;box-sizing:border-box;
}
body.meshcentralnewlook-theme #p1 #xdevices #devs>div[id^="xkvmid_"]{position:relative;min-width:0;background:#000}
body.meshcentralnewlook-theme #p1 #xdevices #devs>div[id^="xkvmid_"]>canvas{display:block;max-width:100%}
body.meshcentralnewlook-theme #p1:has(#devViewButton3.viewSelectorSel) #xdevices #devs>div[id^="xkvmid_"]{aspect-ratio:16/9;width:100%}
body.meshcentralnewlook-theme #p1:has(#devViewButton3.viewSelectorSel) #xdevices #devs>div[id^="xkvmid_"]>canvas{width:100%!important;height:100%!important;object-fit:contain}
body.meshcentralnewlook-theme #p1 #xdevices #devs div[id^="skvmid_"]{
 position:absolute!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%);
 color:#e0e4e6!important;background:#202326cc;border-radius:5px;padding:5px 9px;white-space:nowrap;line-height:1.3;
 text-shadow:none!important;font-size:13px;z-index:10!important;
}
body.meshcentralnewlook-theme #p1 #xdevices #devs div[id^="skvmid_"]:empty{display:none!important}
/* Every native and plugin sub-tab uses its theme's selected/hover geometry. */
body.meshcentralnewlook-theme{--mcd-native-tab-radius:5px}
body.meshcentralnewlook-theme.mcd-family-bento{--mcd-native-tab-radius:999px}
body.meshcentralnewlook-theme.mcd-family-matrix{--mcd-native-tab-radius:4px}
body.meshcentralnewlook-theme.mcd-family-form{--mcd-native-tab-radius:8px}
body.meshcentralnewlook-theme #topbar div[id$="SubMenuSpan"]:not(#UserDummyMenuSpan):has(table .topbar_td) .topbar_td,
body.meshcentralnewlook-theme #column_l #p19headers > :is(span,button,a,[role="tab"]){
 border-radius:var(--mcd-native-tab-radius)!important;
}
/* Matrix dots now originate on the entire outer canvas, through the masthead;
   the left brand rail remains separate and the account button stays opaque. */
body.meshcentralnewlook-theme.mcd-family-matrix{
 --mcd-matrix-dot:#2B2B30;--mcd-matrix-sidebar-width:224px;
}
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-light{--mcd-matrix-dot:#D0D0CC}
body.meshcentralnewlook-theme.mcd-family-matrix.mcd-sidebar-collapsed{--mcd-matrix-sidebar-width:62px}
body.meshcentralnewlook-theme.mcd-family-matrix:not(.fulldesk) #container{
 background-image:radial-gradient(circle,var(--mcd-matrix-dot) 1px,transparent 1.1px)!important;background-size:14px 14px!important;
}
body.meshcentralnewlook-theme.mcd-family-matrix:not(.fulldesk) #column_l{
 background-color:transparent!important;background-image:none!important;
}
body.meshcentralnewlook-theme.mcd-family-matrix:not(.fulldesk) #masthead{
 background-color:transparent!important;background-image:none!important;box-shadow:none!important;border-bottom:0!important;
}
@media(min-width:800px){
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead{
  background-color:transparent!important;
  background-image:linear-gradient(to right,var(--mc-sidebar,var(--mc-canvas)) 0 calc(var(--mcd-matrix-sidebar-width) - 1px),var(--mcd-line) calc(var(--mcd-matrix-sidebar-width) - 1px) var(--mcd-matrix-sidebar-width),transparent var(--mcd-matrix-sidebar-width) 100%)!important;
 }
 body.meshcentralnewlook-theme.fullscreen.mcd-family-matrix.mcd-sidebar-collapsed:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #masthead{
  background-image:linear-gradient(to right,var(--mc-sidebar,var(--mc-canvas)) 0 61px,var(--mcd-line) 61px 62px,transparent 62px 100%)!important;
 }
}
body.meshcentralnewlook-theme.mcd-family-matrix #masthead #userDropdownButton{
 background:var(--mc-panel-raised)!important;border-radius:6px;box-sizing:border-box;
}

/* Native plugin manager: emphasize only a genuinely actionable update. */
body.meshcentralnewlook-theme #p42tbl .p42tblRow:has(.pluginAction option[value="upgrade"]) > .pluginUpgradeAvailable > a {
    --mcd-update-blue:#8eb6ff;
    display:inline-block; padding:4px 9px; border-radius:6px;
    background:color-mix(in srgb,var(--mc-panel) 94%,var(--mcd-update-blue))!important;
    color:var(--mcd-update-blue)!important;
    border:1px solid color-mix(in srgb,var(--mcd-update-blue) 44%,var(--mc-border))!important;
    font-weight:600; text-decoration:none; white-space:nowrap;
}
body.meshcentralnewlook-theme.mcd-light #p42tbl .p42tblRow:has(.pluginAction option[value="upgrade"]) > .pluginUpgradeAvailable > a {
    --mcd-update-blue:#24539d;
}
body.meshcentralnewlook-theme #p42tbl .p42tblRow:has(.pluginAction option[value="upgrade"]) > .pluginUpgradeAvailable > a:hover {
    background:color-mix(in srgb,var(--mc-panel) 82%,var(--mcd-update-blue))!important;
    border-color:var(--mcd-update-blue)!important;text-decoration:underline;
}
body.meshcentralnewlook-theme #p42tbl .p42tblRow:has(.pluginAction option[value="upgrade"]) > .pluginUpgradeAvailable > a:focus-visible {
    outline:2px solid var(--mc-ink);outline-offset:2px;
}
/* Main top-navigation geometry must be constant in idle, hover and selected states. */
body.meshcentralnewlook-theme.mcd-family-bento #topbar #MainMenuSpan :is(.topbar_td,.nav-link){border-radius:999px!important}
body.meshcentralnewlook-theme.mcd-family-matrix #topbar #MainMenuSpan :is(.topbar_td,.nav-link){border-radius:4px!important}
body.meshcentralnewlook-theme.mcd-family-form #topbar #MainMenuSpan :is(.topbar_td,.nav-link){border-radius:8px!important}
/* Match the dashboard's content inset in the native fixed-width top menu. */
body.meshcentralnewlook-theme:not(.is-mobile,.fulldesk) #topbar #MainMenuSpan{
    box-sizing:border-box; border-collapse:separate; border-spacing:0;
    padding-inline:clamp(12px,2%,28px);
}
/* Theme the existing collapse button without moving it or changing its action. */
body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready.mcd-family-bento:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle{
    border-radius:999px; background:color-mix(in srgb,var(--mc-sidebar) 91%,var(--mc-ink));
    border:1px solid var(--mc-border); box-shadow:none;
}
body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready.mcd-family-matrix:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle{
    border-radius:4px; background:color-mix(in srgb,var(--mc-sidebar) 95%,var(--mc-ink));
    border:1px solid var(--mc-border); box-shadow:none;
}
body.meshcentralnewlook-theme.fullscreen.mcd-sidebar-ready.mcd-family-form:not(.menu_stack,.is-mobile,.fulldesk,.arg_hide,.mcd-first-look) #mcdSidebarToggle{
    border-radius:8px; background:var(--mc-sidebar);
    border:1px solid var(--mc-border); box-shadow:2px 2px 6px #0002,inset 0 1px 0 var(--mc-glass-edge);
}

/* Native device list: the fixed table must reserve space for its first column.
   Keep the native row virtualization and its existing scroll owner intact. */
body.meshcentralnewlook-theme #p1 #xdevices:has(>table tr[name=xxdevice2]){
 overflow-x:auto!important;overflow-y:auto!important;min-width:0;
 
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]){
 flex:none;align-self:flex-start;table-layout:fixed!important;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):not(:has(tr:first-child>th:nth-child(6):last-child)) th:first-child{
 width:280px!important;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]) tr[name=xxdevice2]>td:not(:first-child){
 overflow-wrap:anywhere;word-break:normal;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]) tr[name=xxdevice2] .style10>div{
 min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]) tr[name=xxdevice2] .style10>div:last-child:not(:first-child){max-width:45%;margin-inline-start:8px}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(tr:first-child>th:nth-child(7)) tr[name=xxdevice2]>td{
 background:var(--mc-panel)!important;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(tr:first-child>th:nth-child(7)) tr[name=xxdevice2]:is(:hover,:focus-within)>td{
 background:color-mix(in srgb,var(--mc-panel) 90%,var(--mc-ink) 10%)!important;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(tr:first-child>th:nth-child(7)) tr[name=xxdevice2]>td:first-child{
 position:sticky!important;left:0;z-index:2;
}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(tr:first-child>th:nth-child(7)) th:first-child{
 left:0;z-index:6;background:var(--mc-panel-raised)!important;
}
/* Native Device View Columns: keep the real labeled input and draw an explicit
   contrasting mark; the generic button background reset suppresses Bootstrap's mark. */
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]{
 appearance:none!important;display:inline-grid;place-items:center;vertical-align:middle;
 background:var(--mc-panel)!important;border:1px solid var(--mc-muted)!important;
 border-radius:3px!important;box-shadow:none!important;
}
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:checked{
 background:var(--mc-ink)!important;border-color:var(--mc-ink)!important;
}
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:checked::before{
 content:"";width:100%;height:100%;background:var(--mc-canvas);
 mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3 8 3 3 7-7' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat;
}
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:focus-visible{
 outline:2px solid var(--mc-link)!important;outline-offset:2px!important;
}



body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]):has(tr:first-child>th:nth-child(7)):has(.style10>div+div) th:first-child{width:340px!important}
body.meshcentralnewlook-theme #p1 #xdevices>table:has(tr[name=xxdevice2]) tr[name=xxdevice2] .style10>div:last-child:not(:first-child){max-width:33%}
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:checked{
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3 8 3 3 7-7' fill='none' stroke='%23101012' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;
 background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important;
}
body.meshcentralnewlook-theme.mcd-light #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:checked{
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3 8 3 3 7-7' fill='none' stroke='%23ffffff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;
}
body.meshcentralnewlook-theme #xxAddAgentModal:has(#d2c8) input.form-check-input[type=checkbox][id^=d2c]:checked::before{content:none!important}


@media(min-width:800px){
body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide){--mc-sidebar:#151517}
body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #page_leftbar{background:var(--mc-sidebar)!important}
body.meshcentralnewlook-theme.fullscreen.mcd-family-form:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead{background-image:linear-gradient(to right,var(--mc-sidebar) 0 224px,var(--mc-canvas) 224px 100%)!important}
body.meshcentralnewlook-theme.fullscreen.mcd-family-form.mcd-sidebar-collapsed:not(.mcd-light,.menu_stack,.is-mobile,.fulldesk,.arg_hide) #masthead{background-image:linear-gradient(to right,var(--mc-sidebar) 0 62px,var(--mc-canvas) 62px 100%)!important}
}
body.meshcentralnewlook-theme #p11 .fs-4.fw-bold:has(>#p11deviceName)>:is(svg[data-icon=display],i.fa-display){display:none!important}
body.meshcentralnewlook-theme.fullscreen:not(.menu_stack,.fulldesk,.arg_hide) #LeftMenuMyUsers{--mcd-nav-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%229%22%20cy%3D%227%22%20r%3D%223.2%22%2F%3E%3Cpath%20d%3D%22M2.5%2020v-2.5a6.5%206.5%200%200%201%2013%200V20M16%204.1a3.2%203.2%200%200%201%200%206.3M17.5%2013.5a5.8%205.8%200%200%201%204%205V20%22%2F%3E%3C%2Fsvg%3E")}

`;
        document.head.appendChild(style);
    }
    if (enabled === true && !root.classList.contains('meshcentralnewlook-theme')) {
        var image = getComputedStyle(masthead).backgroundImage;
        root.classList.toggle('meshcentralnewlook-standard-masthead', customMasthead === false &&
            (image === 'none' || /\/logo\.png(?:[?#][^"')]*)?['"]?\)$/.test(image)));
    }
    root.classList.toggle('meshcentralnewlook-theme', enabled === true);
    if (enabled !== true) root.classList.remove('meshcentralnewlook-standard-masthead');
    if (enabled !== true && style) style.remove();
    var runtime = window.pluginHandler && window.pluginHandler.meshcentralnewlook;
    runtime?.stylePluginFrames?.(enabled === true);
    if (enabled === true) runtime?.styleLegacyArtwork?.(true);
    else document.getElementById('MeshCentralNewLookLegacyArtwork')?.remove();
    // Only the desktop side layout changes; no native navigation items are moved.
    var compactSidebar = root.meshcentralNewLookCompactSidebar;
    if (enabled !== true && compactSidebar) {
        compactSidebar.stop();
        delete root.meshcentralNewLookCompactSidebar;
    }
    if (enabled === true && !compactSidebar) {
        var side = document.getElementById('page_leftbar');
        var sidebarNav = side?.querySelector('nav');
        var mastheadLeft = masthead.querySelector?.('.masthead-left');
        if (sidebarNav && mastheadLeft) {
            var account = typeof userinfo !== 'undefined' ? userinfo?._id : null;
            var sidebarKey = account ? 'meshcentralnewlook.sidebarCollapsed.v1.' + encodeURIComponent(account) : null;
            var collapsed = false;
            try { collapsed = !!sidebarKey && localStorage.getItem(sidebarKey) === '1'; } catch (error) {}
            var toggleSidebar = document.createElement('button');
            toggleSidebar.id = 'mcdSidebarToggle'; toggleSidebar.type = 'button';
            toggleSidebar.setAttribute('aria-controls', 'page_leftbar');
            var sidebarTip = document.createElement('div');
            sidebarTip.id = 'mcdSidebarTip'; sidebarTip.setAttribute('aria-hidden', 'true');
            var sidebarLabel = document.createElement('span'); sidebarTip.appendChild(sidebarLabel);
            masthead.appendChild(toggleSidebar); root.appendChild(sidebarTip);
            var animation = null;
            function clearSidebarTip() {
                sidebarTip.removeAttribute('data-show');
                if (animation) { animation.cancel(); animation = null; }
            }
            function paintSidebar() {
                root.classList.toggle('mcd-sidebar-collapsed', collapsed);
                toggleSidebar.setAttribute('aria-expanded', String(!collapsed));
                toggleSidebar.setAttribute('aria-label', collapsed ? 'Expand navigation' : 'Collapse navigation');
                toggleSidebar.title = toggleSidebar.getAttribute('aria-label');
                toggleSidebar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (collapsed ? 'm10 6 6 6-6 6' : 'm14 6-6 6 6 6') + '"/></svg>';
                clearSidebarTip();
            }
            function flipSidebar() {
                collapsed = !collapsed;
                try { if (sidebarKey) localStorage.setItem(sidebarKey, collapsed ? '1' : '0'); } catch (error) {}
                paintSidebar();
                fitFrame();
                window.dispatchEvent(new Event('resize'));
            }
            function navLink(event) { return event.target?.closest?.('#page_leftbar nav>.nav-link'); }
            function showSidebarTip(event) {
                if (!collapsed || toggleSidebar.offsetWidth === 0) return;
                var item = navLink(event);
                if (!item || (event.relatedTarget && item.contains(event.relatedTarget))) return;
                var label = getComputedStyle(item, '::after').content || '';
                try { label = JSON.parse(label); } catch (error) { label = ''; }
                label = (label && label !== 'none' ? label : item.getAttribute('aria-label') || item.title || item.textContent || '').trim();
                if (!label) return;
                clearSidebarTip();
                sidebarLabel.textContent = label;
                var rect = item.getBoundingClientRect();
                sidebarTip.style.left = (rect.right + 10) + 'px';
                sidebarTip.style.top = Math.min(rect.top + 6, Math.max(0, innerHeight - 38)) + 'px';
                sidebarTip.setAttribute('data-show', '');
                var shift = Math.max(0, sidebarLabel.scrollWidth - sidebarTip.clientWidth + 20);
                if (shift > 0 && sidebarLabel.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    animation = sidebarLabel.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:.15},{transform:'translateX(-'+shift+'px)',offset:.85},{transform:'translateX(-'+shift+'px)',offset:1}], {duration:Math.max(1800,shift*24),iterations:1,fill:'forwards'});
                }
            }
            function hideSidebarTip(event) {
                var item = navLink(event);
                if (item && event.relatedTarget && item.contains(event.relatedTarget)) return;
                clearSidebarTip();
            }
            toggleSidebar.addEventListener('click', flipSidebar);
            sidebarNav.addEventListener('pointerover', showSidebarTip);
            sidebarNav.addEventListener('pointerout', hideSidebarTip);
            sidebarNav.addEventListener('focusin', showSidebarTip);
            sidebarNav.addEventListener('focusout', hideSidebarTip);
            window.addEventListener('resize', clearSidebarTip);
            root.classList.add('mcd-sidebar-ready');
            paintSidebar();
            root.meshcentralNewLookCompactSidebar = { stop: function () {
                toggleSidebar.removeEventListener('click', flipSidebar);
                sidebarNav.removeEventListener('pointerover', showSidebarTip);
                sidebarNav.removeEventListener('pointerout', hideSidebarTip);
                sidebarNav.removeEventListener('focusin', showSidebarTip);
                sidebarNav.removeEventListener('focusout', hideSidebarTip);
                window.removeEventListener('resize', clearSidebarTip);
                clearSidebarTip();
                toggleSidebar.remove(); sidebarTip.remove();
                root.classList.remove('mcd-sidebar-ready', 'mcd-sidebar-collapsed');
            } };
        }
    }
    var move = root.meshcentralNewLookTerms;
    var profile = root.meshcentralNewLookProfile;
    if (enabled !== true && profile) {
        profile.button.removeEventListener('keydown', profile.activate);
        if (profile.addedTab) profile.button.removeAttribute('tabindex');
        if (profile.addedRole) profile.button.removeAttribute('role');
        delete root.meshcentralNewLookProfile;
    }
    if (enabled === true && !profile) {
        var accountButton = document.getElementById('userDropdownButton');
        if (accountButton && accountButton.querySelector('#userDropdownImage') &&
            accountButton.querySelector('#userDropdownName') && accountButton.tagName !== 'BUTTON') {
            profile = { button: accountButton, addedTab: !accountButton.hasAttribute('tabindex'),
                addedRole: !accountButton.hasAttribute('role'), activate: function (event) {
                    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
                        event.preventDefault(); accountButton.click();
                    }
                } };
            if (profile.addedTab) accountButton.tabIndex = 0;
            if (profile.addedRole) accountButton.setAttribute('role', 'button');
            accountButton.addEventListener('keydown', profile.activate);
            root.meshcentralNewLookProfile = profile;
        }
    }
    // A decorative monogram replaces only the stock image, never uploaded photos.
    var avatarManager = root.meshcentralNewLookAvatar;
    if (enabled !== true && avatarManager) {
        avatarManager.stop();
        delete root.meshcentralNewLookAvatar;
    }
    if (enabled === true && !avatarManager && typeof MutationObserver === 'function') {
        var avatarButton = document.getElementById('userDropdownButton');
        if (avatarButton && avatarButton.querySelector('#userDropdownImage')) {
            var monogram = document.createElement('span'), lastImage = null;
            monogram.className = 'mcd-avatar-monogram';
            monogram.setAttribute('aria-hidden', 'true');
            function refreshAvatar() {
                var image = avatarButton.querySelector('#userDropdownImage');
                var name = avatarButton.querySelector('#userDropdownName');
                if (lastImage && lastImage !== image) lastImage.classList.remove('mcd-default-avatar');
                lastImage = image;
                var stock = image && /^(?:\.?\/)?images\/user-256\.png(?:[?#].*)?$/i.test(image.getAttribute('src') || '');
                if (!stock) {
                    if (image) image.classList.remove('mcd-default-avatar');
                    monogram.remove();
                    return;
                }
                var initial = Array.from((name && name.textContent || '').trim())[0] || 'U';
                initial = initial.toLocaleUpperCase();
                if (monogram.textContent !== initial) monogram.textContent = initial;
                if (monogram.parentNode !== avatarButton) image.after(monogram);
                image.classList.add('mcd-default-avatar');
            }
            var avatarObserver = new MutationObserver(refreshAvatar);
            avatarObserver.observe(avatarButton, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['src']});
            refreshAvatar();
            root.meshcentralNewLookAvatar = { stop:function () {
                avatarObserver.disconnect();
                if (lastImage) lastImage.classList.remove('mcd-default-avatar');
                monogram.remove();
            } };
        }
    }
    var dismissal = root.meshcentralNewLookDismissal;
    if (enabled !== true && dismissal) {
        dismissal.stop();
        delete root.meshcentralNewLookDismissal;
    }
    if (enabled === true && !dismissal) {
        var button = document.getElementById('userDropdownButton'), menuNode = document.getElementById('userDropdownMenu');
        var frame = document.getElementById('p43iframe');
        if (button && menuNode) {
            var frameDoc = null;
            function dismissMenu() {
                if (menuNode.classList.contains('show') || menuNode.style.display === 'block') button.click();
            }
            function dismissNotification() {
                var box = document.getElementById('notifiyBox');
                if (box && getComputedStyle(box).display !== 'none' && typeof window.clickNotificationIcon === 'function') window.clickNotificationIcon(false);
            }
            function outside(event) {
                if (!button.contains(event.target) && !menuNode.contains(event.target) &&
                    !document.getElementById('uiSubmenu')?.contains(event.target)) dismissMenu();
                if (!document.getElementById('notifiyBox')?.contains(event.target) &&
                    !document.getElementById('notificationCount')?.contains(event.target)) dismissNotification();
            }
            function escapeMenu(event) { if (event.key === 'Escape') { dismissMenu(); dismissNotification(); } }
            function frameClick() { dismissMenu(); dismissNotification(); }
            function bindFrame() {
                if (frameDoc) { frameDoc.removeEventListener('pointerdown', frameClick, true); frameDoc.removeEventListener('keydown', escapeMenu, true); }
                frameDoc = null;
                try { frameDoc = frame?.contentDocument; } catch (error) { /* cross-origin */ }
                if (frameDoc) { frameDoc.addEventListener('pointerdown', frameClick, true); frameDoc.addEventListener('keydown', escapeMenu, true); }
            }
            function windowBlur() { if (document.activeElement === frame) { dismissMenu(); dismissNotification(); } }
            document.addEventListener('pointerdown', outside, true);
            document.addEventListener('keydown', escapeMenu, true);
            frame?.addEventListener('load', bindFrame);
            window.addEventListener('blur', windowBlur);
            bindFrame();
            root.meshcentralNewLookDismissal = { stop: function () {
                document.removeEventListener('pointerdown', outside, true);
                document.removeEventListener('keydown', escapeMenu, true);
                frame?.removeEventListener('load', bindFrame);
                window.removeEventListener('blur', windowBlur);
                if (frameDoc) { frameDoc.removeEventListener('pointerdown', frameClick, true); frameDoc.removeEventListener('keydown', escapeMenu, true); }
            } };
        }
    }
    // Observe the active same-origin plugin dialog. The native sidebar and masthead
    // sit outside its iframe, so they need the same modal backdrop and inertness.
    var modalShield = root.meshcentralNewLookModalShield;
    if (enabled !== true && modalShield) {
        modalShield.stop();
        delete root.meshcentralNewLookModalShield;
    }
    if (enabled === true && !modalShield) {
        var dashboardFrame = document.getElementById('p43iframe');
        if (dashboardFrame && typeof MutationObserver === 'function') {
            var shield = null, dialogObserver = null, boundDialog = null, boundDoc = null, boundPin = null;
            var modalCheck = 0;
            var inertElements = new Map();
            function clearShield() {
                if (boundDoc?.documentElement) for (var key of ['x','y','max-width','max-height']) boundDoc.documentElement.style.removeProperty('--mcd-modal-center-'+key);
                if (shield) { shield.remove(); shield = null; }
                inertElements.forEach(function (wasInert, element) { element.inert = wasInert; });
                inertElements.clear();
            }
            function syncShield() {
                // Ordinary device scrolling has no modal: avoid a layout read on
                // every scroll event when there is nothing to position.
                if (!boundDialog?.isConnected || (boundPin==='meshcentralnewlook' &&
                    (!root.classList.contains('meshcentralnewlook-page') || !boundDialog.open))) { if (shield) clearShield(); return; }
                var rect = dashboardFrame.getBoundingClientRect();
                if (!rect.width || !rect.height) { clearShield(); return; }
                if (!shield) {
                    shield = document.createElement('div');
                    shield.id = 'mcdDashboardModalShield'; shield.setAttribute('aria-hidden','true');
                    for (var i=0;i<4;i++) shield.appendChild(document.createElement('div'));
                    root.appendChild(shield);
                    for (var element of document.querySelectorAll('#masthead,#mastheadx,#page_leftbar,#topbar,#footer')) {
                        if (element.contains(dashboardFrame)) continue;
                        inertElements.set(element,element.inert); element.inert = true;
                    }
                }
                var w=window.innerWidth,h=window.innerHeight;
                // Dialogs inside an iframe otherwise center its content area.
                // Convert the parent viewport centre to frame coordinates and
                // bound the dimensions so the dialog never clips into the rail.
                var cx=Math.max(8,Math.min(rect.width-8,w/2-rect.left));
                var cy=Math.max(8,Math.min(rect.height-8,h/2-rect.top));
                var position=boundDoc.documentElement.style;
                position.setProperty('--mcd-modal-center-x',cx+'px');
                position.setProperty('--mcd-modal-center-y',cy+'px');
                position.setProperty('--mcd-modal-center-max-width',Math.max(1,2*Math.min(cx,rect.width-cx)-16)+'px');
                position.setProperty('--mcd-modal-center-max-height',Math.max(1,2*Math.min(cy,rect.height-cy)-16)+'px');
                var l=Math.max(0,Math.min(w,rect.left)),r=Math.max(l,Math.min(w,rect.right));
                var t=Math.max(0,Math.min(h,rect.top)),b=Math.max(t,Math.min(h,rect.bottom));
                var strips=[[0,0,w,t],[0,t,l,b-t],[r,t,w-r,b-t],[0,b,w,h-b]];
                strips.forEach(function (box,i) {
                    var el=shield.children[i];
                    el.style.left=box[0]+'px'; el.style.top=box[1]+'px';
                    el.style.width=box[2]+'px'; el.style.height=box[3]+'px';
                });
            }
            function discoverModal() {
                modalCheck=0;
                if (!boundDoc) return;
                if (boundPin==='meshcentralnewlook') {
                    boundDialog = boundDoc.getElementById('fdDialog');
                } else {
                    // The supported plugins use native dialogs, Bootstrap modal
                    // backdrops, or their own visible responsive backdrop.
                    boundDialog = Array.from(boundDoc.querySelectorAll(
                        'dialog[open],.inv-modal-backdrop:not(.inv-hidden),.es-modal-backdrop,.modal.show,.modal-backdrop.show'
                    )).find(function (element) {
                        var computed=boundDoc.defaultView.getComputedStyle(element);
                        return !element.hidden && computed.display!=='none' &&
                            computed.visibility!=='hidden' && element.getBoundingClientRect().width>0 &&
                            element.getBoundingClientRect().height>0;
                    }) || null;
                }
                syncShield();
            }
            function scheduleModalCheck() {
                if (!modalCheck) modalCheck=window.requestAnimationFrame(discoverModal);
            }
            function resetFrame() {
                dialogObserver?.disconnect(); dialogObserver=null;
                if (modalCheck) window.cancelAnimationFrame(modalCheck);
                modalCheck=0; clearShield(); boundDialog=null; boundDoc=null; boundPin=null;
            }
            function bindModal() {
                resetFrame();
                try {
                    var u = new URL(dashboardFrame.contentWindow.location.href);
                    if (u.origin!==window.location.origin || !/\/pluginadmin\.ashx$/.test(u.pathname)) return;
                    var pin=u.searchParams.get('pin');
                    if (!pin || !/^[a-zA-Z0-9_-]{1,64}$/.test(pin)) return;
                    boundDoc=dashboardFrame.contentDocument; boundPin=pin;
                    if (!boundDoc?.body) return;
                    if (pin==='meshcentralnewlook') {
                        boundDialog = boundDoc.getElementById('fdDialog');
                        if (!boundDialog) return;
                        dialogObserver = new MutationObserver(syncShield);
                        dialogObserver.observe(boundDialog,{attributes:true,attributeFilter:['open']});
                    } else {
                        dialogObserver = new MutationObserver(scheduleModalCheck);
                        dialogObserver.observe(boundDoc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','class','style','hidden','aria-hidden']});
                    }
                    discoverModal();
                } catch (error) { /* Cross-origin or unavailable frame: no parent overlay. */ }
            }
            var rootObserver = new MutationObserver(syncShield);
            rootObserver.observe(root,{attributes:true,attributeFilter:['class']});
            var frameObserver = new MutationObserver(function (changes) {
                if(changes.some(function (change) {return change.attributeName==='src'})) resetFrame();
                else syncShield();
            });
            frameObserver.observe(dashboardFrame,{attributes:true,attributeFilter:['src','style','hidden']});
            var frameResize = typeof ResizeObserver === 'function' ? new ResizeObserver(syncShield) : null;
            frameResize?.observe(dashboardFrame);
            dashboardFrame.addEventListener('load',bindModal);
            window.addEventListener('resize',syncShield);
            window.addEventListener('scroll',syncShield,true);
            bindModal();
            root.meshcentralNewLookModalShield = { stop:function () {
                resetFrame(); rootObserver.disconnect(); frameObserver.disconnect(); frameResize?.disconnect();
                dashboardFrame.removeEventListener('load',bindModal);
                window.removeEventListener('resize',syncShield); window.removeEventListener('scroll',syncShield,true);
            } };
        }
    }
    function fitFrame() {
        requestAnimationFrame(function () { runtime?.fitFrame?.(); });
    }
    if (enabled !== true && move) {
        move.observer.disconnect();
        move.placeholder.replaceWith(move.link);
        move.link.classList.remove('meshcentralnewlook-terms-link');
        root.classList.remove('meshcentralnewlook-terms-in-menu');
        if (window.adjustPanels === move.adjust) window.adjustPanels = move.original;
        if (move.adjust && typeof window.adjustPanels === 'function') window.adjustPanels();
        delete root.meshcentralNewLookTerms;
    }
    if (enabled === true && !move) {
        var footer = document.getElementById('footer');
        var terms = footer && footer.querySelector('a#termsLinkFooter[href]');
        var menu = document.querySelector('#masthead #userDropdownMenuContainer');
        function hasCustomFooter() {
            var remainder = footer.cloneNode(true);
            remainder.querySelector('#termsLinkFooter')?.remove();
            remainder.querySelector('#verifyEmailId2')?.remove();
            return remainder.textContent.trim() || remainder.querySelector('.footer1 > *, a, img, svg, canvas, iframe, button, input, video, audio, object, embed');
        }
        if (terms && menu) {
            // Leave branded or legal footers, including image-only ones, in place.
            if (!hasCustomFooter()) {
                var placeholder = document.createComment('MeshCentral Terms & Privacy');
                var verify = footer.querySelector('#verifyEmailId2');
                move = { link: terms, placeholder: placeholder, original: window.adjustPanels, adjust: null };
                root.meshcentralNewLookTerms = move;
                terms.replaceWith(placeholder);
                terms.classList.add('meshcentralnewlook-terms-link');
                menu.insertBefore(terms, menu.querySelector(':scope > [data-action="logout"]'));
                // Let the existing height calculations omit the footer only while this theme hides it.
                if (typeof move.original === 'function' && window.args && Number.isInteger(window.args.hide)) {
                    move.adjust = function () {
                        var flags = window.args.hide;
                        if (!root.classList.contains('meshcentralnewlook-terms-in-menu')) return move.original.apply(this, arguments);
                        window.args.hide = flags | 4;
                        try { return move.original.apply(this, arguments); }
                        finally { window.args.hide = flags; }
                    };
                    window.adjustPanels = move.adjust;
                }
                var updateFooter = function () {
                    var hidden = !hasCustomFooter() &&
                        (!verify || verify.hidden || getComputedStyle(verify).display === 'none');
                    root.classList.toggle('meshcentralnewlook-terms-in-menu', hidden);
                    if (move.adjust && typeof window.adjustPanels === 'function') window.adjustPanels();
                    fitFrame();
                };
                move.observer = new MutationObserver(updateFooter);
                move.observer.observe(footer, { childList: true, subtree: true, characterData: true });
                if (verify) move.observer.observe(verify, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
                updateFooter();
            }
        }
    }
    fitFrame();
    return true;
};
