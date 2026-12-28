// MeshCentral 1.3.2 default/default3 IDs and controls used by the host theme.
// Native behavior is simulated locally without accounts, agent connections or sign-in.
'use strict';

const pages = [
    [1, 'My Devices', '<div id="devListToolbarSpan" style="background:#d3d9d6"><input type="button" value="Select All"><span id="devViewButton1" class="viewSelector viewSelectorSel" style="background:#bbb">List</span></div><div class="DevSt">Demo group</div><div class="bar18" id="devs" style="height:auto;float:none"><input type="checkbox" aria-label="Select Demo device"> <button onclick="go(10)">Demo device</button></div><table><tr><td class="g1t" style="background:linear-gradient(90deg,white,#c9c9c9)"></td><td class="e2t" style="background:#c9c9c9">Demo device card</td><td class="g2t" style="background:linear-gradient(90deg,#c9c9c9,white)"></td></tr></table>'],
    [2, 'My Account', '<div class="e2" style="background:#c9c9c9">Device groups</div><div id="p2AccountImageFrame" style="background:#fff"><img alt="Demo avatar" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><div class="card mb-3" style="background:#ddd"><div class="card-body" style="background:white"><h5 class="card-title e1" style="color:#212529">Demo group</h5><p class="card-text" style="color:#212529">Owner</p></div></div><button id="editAccount" onclick="document.getElementById(\'dialog\').showModal()">Edit account</button>'],
    [3, 'My Events', '<div id="p3events"><table class="table table-hover pTable p3eventsTable" style="background:#d3d9d6"><tr><td class="fixture-event-icon" style="background:white"><i class="fa-user">•</i></td><td class="auto-style1" style="background:#d3d9d6">Demo event</td></tr></table></div>'],
    [5, 'My Files', '<table id="p5toolbar" class="table"><tr><td><button>Upload</button><input id="p5DeleteFileButton" type="button" value="Delete"></td></tr></table><table id="p5toolbarBottom"><tr><td class="style6" style="background:#ddd">Ready</td></tr></table>'],
    [4, 'My Users', '<table class="table table-hover p3usersTable"><thead><tr><th style="background:white">User</th></tr></thead><tbody><tr><td class="userTableHeader" style="background:white">Online Users</td></tr><tr><td class="bar" style="background:#ddd"><input type="checkbox" aria-label="Select Demo account"> Demo account</td></tr></tbody></table>'],
    [6, 'My Server', '<div class="areaHead">Server information</div><table class="serverStateTableCell" style="background:#ddd"><tr><td>Server uptime</td></tr></table><button onclick="go(40)">Server stats</button>'],
    [10, 'Device details', ''],
    [19, 'Device plugins', '<div id="p19headers"></div><div id="p19pages"></div>'],
    [40, 'Server statistics', '<div class="areaHead">Statistics</div>'],
    [41, 'Server tracing', '<div class="areaHead">Trace</div>'],
    [42, 'Server plugins', '<div class="areaHead">Plugins</div>'],
    [50, 'My User Groups', '<div>Demo group</div>'],
    [60, 'Event reports', '<div>Demo report</div>']
];

function renderDeviceGeneral(classic) {
    const pencil = classic ? `<img class="hoverButton" src="images/link5.png" alt="">` : '<i class="fa-solid fa-pencil fa-2xs" aria-hidden="true">✎</i>';
    const edit = (label, text) => `<span tabindex="0" role="button" title="${label}"
        onclick="editFixtureDevice()" onkeyup="if(event.key==='Enter')editFixtureDevice()">${text} ${pencil}</span>`;
    const name = `General<span id="p10deviceName"> – ${edit('Edit device name', 'DEMO-LAP-001')}
        <span class="deviceGroupName" style="color:#aaa;font-size:small"> – Demo Workstations</span></span>`;
    const title = classic ? `<h1>${name}</h1>` :
        `<div class="fs-4 fw-bold" role="heading" aria-level="1" style="color:#212529"><i class="fa-solid fa-circle-info text-secondary">ⓘ</i> ${name}</div>`;
    const data = [
        ['Group', 'Demo Workstations'],
        ['Hostname', edit('Edit hostname', 'demo-lap-001.example')],
        ['Description', edit('Edit description', '<i>None</i>')],
        ['Mesh Agent', 'Windows x64 · 1.0.0'],
        ['Operating System', 'Windows 11 Enterprise'],
        ['Windows Security', 'AV – <span style="color:green">OK</span>, Firewall – <span style="color:red">BAD</span>'],
        ['User', 'Demo operator']
    ];
    const values = classic ? `<table style="width:100%">${data.map(([label, value]) =>
        `<tr><td class="style7">${label}</td><td class="style9" style="color:#212529">${value}</td></tr>`).join('')}</table>` :
        data.map(([label, value]) => `<div class="row mb-1"><div class="col col-md-2"><b>${label}</b></div>
            <div class="col col-md-10" style="color:#212529">${value}</div></div>`).join('');
    return `<div id="p10title" class="d-flex align-items-center">${title}</div><div id="p10info">
        <div id="p10html" style="color:#212529">${values}</div>
        <div id="p10html2"><table ${classic ? '' : 'class="table table-striped align-middle text-center"'} cellpadding="2" cellspacing="0">
        <thead><tr><th scope="col" style="width:150px">Day</th><th scope="col">7 Day Power State</th></tr></thead>
        <tbody>${['Monday', 'Sunday', 'Saturday', 'Friday', 'Thursday', 'Wednesday', 'Tuesday'].map((day, i) =>
        `<tr ${i % 2 ? 'class="altBack"' : ''}><td>${day}</td><td><div class="pwState pwsBlack" title="Device is powered" style="width:72px"></div>
        <div class="pwState pwsBlue" title="Device is in sleep state (S1)" style="width:48px"></div></td></tr>`).join('')}</tbody></table></div></div>`;
}

function hostThemeFixture(functions, classic, customMasthead = false) {
    const menus = pages.filter(([id]) => id <= 6);
    const submenus = [
        ['Events', [[3, 'Events'], [60, 'Reports']]],
        ['Users', [[4, 'Users'], [50, 'Groups']]],
        ['Server', [[6, 'General'], [40, 'Stats'], [41, 'Trace'], [42, 'Plugins']]],
        ['Main', [[10, 'General'], [19, 'Plugins']]]
    ];
    const idFor = (label) => label.replaceAll(' ', '');
    const logout = classic ? '<span id="logoutControl"><a class="LogoffLinkColor" href="/fixture-logout">Logout</a></span>' :
        '<div id="userDropdown"><div id="userDropdownButton" role="button" tabindex="0" onclick="document.getElementById(\'userDropdownMenu\').toggleAttribute(\'hidden\')">Host account</div><div id="userDropdownMenu" hidden><div id="userDropdownMenuContainer"><button class="userDropdownMenuItem" data-action="logout" onclick="location.href=\'/fixture-logout\'">Logout</button></div></div></div>';
    return `<!doctype html><html lang="en"><head>
<link ${classic ? '' : 'id="theme-stylesheet"'} rel="stylesheet" href="/fixture-style?classic=${Number(classic)}">
<style>
body{margin:0;background:white;color:#111} #container{min-height:100vh}
#masthead,#topbar,#footer,#page_leftbar{background-color:#036;color:#fff}
#masthead{background-image:url(/logo.png);height:66px;display:flex;align-items:center;justify-content:space-between;padding:0 10px}
#column_l{padding:8px;min-width:0;background:white}
#page_leftbar{overflow-x:auto} #topbar table{width:max-content}
#topbar td{padding:5px 10px;cursor:pointer} #page_leftbar nav{display:flex;flex-direction:column}
#page_leftbar a{padding:5px} .side #MainMenuSpan,[hidden]{display:none!important}
#page_leftbar{display:none} .side #page_leftbar{display:block}
.side #column_l{min-width:0}
#p43iframe{width:100%;border:0;display:block;max-width:100%}
#userDropdownMenu:not([hidden]){display:block;right:10px;top:46px}
.card,.areaHead,.bar18,.table,.style14{background:#eee}
dialog{min-width:min(280px,80vw)} .fixture-layout{display:flex;gap:6px}
</style></head><body class="fullscreen menu_stack"><div id="container">
<header id="masthead" class="${classic ? '' : 'masthead-container'}"><div class="title" style="font-size:40px;text-shadow:1px 1px black">MeshCentral</div><div class="fixture-layout">
<button data-action="top-bar" onclick="setLayout(false)">Top bar</button>
<button data-action="left-bar" onclick="setLayout(true)">Left bar</button></div>${logout}</header>
<aside id="page_leftbar"><nav>${menus.map(([id, label]) => `<a class="nav-link ${classic ? 'lbbutton' : ''}" id="LeftMenu${idFor(label)}" href="#" onclick="go(${id}, event)">${classic ? '<i class="lbtg lb1"></i>' : '<i class="fa-solid fa-computer me-2">●</i>'}${label}</a>`).join('')}</nav></aside>
<nav id="topbar"><table id="MainMenuSpan" class="style1"><tr>${menus.map(([id, label]) =>
        `<td id="MainMenu${idFor(label)}" tabindex="0" class="topbar_td style3x" onmouseup="go(${id}, event)" onkeypress="if(event.key==='Enter')go(${id})">${label}</td>`).join('')}</tr></table>${submenus.map(([name, entries]) =>
        `<div id="${name}SubMenuSpan" class="fixture-submenu" hidden style="background:#d3d9d6"><table id="${name}SubMenu" class="style1"><tr>${entries.map(([id, label]) =>
            `<td data-page="${id}" tabindex="0" class="topbar_td style3x" onclick="go(${id}, event)" onkeypress="if(event.key==='Enter')go(${id})">${label}</td>`).join('')}</tr></table></div>`).join('')}</nav>
<main id="column_l">${pages.map(([id, label, content]) =>
        `<section id="p${id}" hidden>${id === 10 ? renderDeviceGeneral(classic) : !classic && id <= 6
            ? `<div id="p${id}title"><div class="fs-4 fw-bold" role="heading" aria-level="1" style="color:#212529;font-weight:700;font-size:24px">${label}</div></div>${content}`
            : `<h1 id="p${id}title">${label}</h1>${content}`}</section>`).join('')}
<section id="p43" hidden><iframe id="p43iframe" title="Dashboard plugin"></iframe></section>
<button id="otherPlugin" style="display:block;margin-top:8px" onclick="goPlugin('independent')">Other plugin</button></main>
<footer id="footer"><div class="footer1">${customMasthead ? '<a href="/fixture-terms">Custom legal disclosure</a>' : ''}</div><div class="footer2"><a id="verifyEmailId2" style="display:none" href="#verify">Verify Email</a> <a id="termsLinkFooter" href="/fixture-terms">Terms &amp; Privacy</a></div></footer>
<dialog id="dialog"><div id="dialogHeader">Edit account</div><div id="dialogBody"><label>Account name <input value="Demo account"></label>
<form method="dialog"><button class="btn-primary">Done</button></form></div></dialog></div>
<script>
var pluginHandler = { meshcentralnewlook: {${functions}} };
var xxcurrentView = 1;
var args = {hide: 0};
window.originalTerms = document.getElementById('termsLinkFooter');
function adjustPanels() {
    document.getElementById('footer').style.display = (args.hide & 4) ? 'none' : '';
    document.body.dataset.fixtureFooterSpace = (args.hide & 4) ? '0' : '45';
}
adjustPanels();
var meshserver = {State:2, async send(command) {
    const response = await fetch('/action${customMasthead ? '?custom-masthead=1' : ''}', {method:'POST', body: JSON.stringify(command)});
    pluginHandler.meshcentralnewlook.receiveMessage(this, await response.json());
}};
function setLayout(side) {
    document.body.classList.toggle('side', side);
    document.body.classList.toggle('menu_stack', !side);
}
function go(id, event) {
    event?.preventDefault();
    pluginHandler.meshcentralnewlook.goPageStart(id);
    document.getElementById('p' + xxcurrentView).hidden = true;
    document.getElementById('p' + id).hidden = false;
    xxcurrentView = id;
    document.querySelectorAll('.fixture-submenu').forEach(el => {
        const items = [...el.querySelectorAll('[data-page]')];
        el.hidden = !items.some(item => Number(item.dataset.page) === id);
        items.forEach(item => item.classList.toggle('style3sel', Number(item.dataset.page) === id));
    });
    const nested = document.getElementById('FixtureNestedSubMenuSpan');
    if (nested) nested.hidden = id !== 19;
    const names = {1:'MyDevices',2:'MyAccount',3:'MyEvents',4:'MyUsers',5:'MyFiles',6:'MyServer',10:'MyDevices',19:'MyDevices',40:'MyServer',41:'MyServer',42:'MyServer',50:'MyUsers',60:'MyEvents'};
    document.querySelectorAll('#topbar td, #page_leftbar a').forEach(el => {
        el.classList.toggle('fullselect', el.id === 'MainMenu' + names[id]);
        el.classList.toggle('active', el.id === 'LeftMenu' + names[id]);
    });
}
function editFixtureDevice() {
    document.getElementById('dialog').showModal();
}
function goPlugin(name) {
    go(43);
    document.getElementById('p43iframe').src = name === 'independent' ? '/fixture-independent' : '/plugin?pin=' + name + '${customMasthead ? '&custom-masthead=1' : ''}';
}
// Insert entries after the theme is enabled, as external plugins do.
window.registerFixtureMenuEntries = function () {
    const row = document.querySelector('#MainMenuSpan tr');
    const top = row.insertCell();
    top.id = 'FixturePluginTop';
    top.className = 'topbar_td style3x';
    top.tabIndex = 0;
    top.textContent = 'Diagnostics';
    top.onclick = () => { document.body.dataset.fixtureNavigation = 'top'; };
    const side = document.createElement('a');
    side.id = 'FixturePluginSide';
    side.className = ${JSON.stringify(classic ? 'lbbutton' : 'nav-link')};
    side.href = '#';
    side.textContent = 'Diagnostics';
    side.onclick = (event) => { event.preventDefault(); document.body.dataset.fixtureNavigation = 'side'; };
    document.querySelector('#page_leftbar nav').append(side);
    const detailTab = document.createElement('span');
    detailTab.id = 'p19ph-fixturePlugin';
    detailTab.className = 'on';
    detailTab.textContent = 'Diagnostics device plugin';
    detailTab.onclick = () => { document.body.dataset.fixtureNavigation = 'device'; };
    document.querySelector('#p19headers').append(detailTab);
    const optIn = document.createElement('div');
    optIn.setAttribute('data-meshcentralnewlook-subnav', '');
    optIn.innerHTML = '<button type="button" aria-selected="true">Plugin subtab</button>';
    document.querySelector('#p19pages').append(optIn);
    const nested = document.createElement('div');
    nested.id = 'FixtureNestedSubMenuSpan';
    nested.hidden = true;
    nested.innerHTML = '<table class="style1"><tr><td class="topbar_td style3sel" tabindex="0">Plugin nested tab</td></tr></table>';
    document.querySelector('#topbar').append(nested);
    document.querySelector('#MainSubMenu td[data-page="19"]').addEventListener('click', () => { nested.hidden = false; });

    const overflow = row.insertCell();
    overflow.className = 'topbar_td style3x';
    overflow.innerHTML = '<button type="button" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><ul class="dropdown-menu"><li><a class="dropdown-item" href="#">Diagnostics overflow</a></li></ul>';
    const more = overflow.querySelector('button'), menu = overflow.querySelector('.dropdown-menu');
    more.onclick = () => {
        const open = menu.classList.toggle('show');
        menu.style.display = open ? 'block' : 'none';
        more.setAttribute('aria-expanded', String(open));
    };
    menu.querySelector('a').onclick = (event) => {
        event.preventDefault();
        document.body.dataset.fixtureNavigation = 'overflow';
        more.click();
    };
};
go(1);
pluginHandler.meshcentralnewlook.onWebUIStartupEnd();
</script></body></html>`;
}

module.exports = { hostThemeFixture };
