'use strict';
// Regression against the host submenus and admin-frame tab/table markup used by
// Endpoint Security 1.3.9, Inventory 1.7.0 and ScriptTask 2.2.1. No agent or server writes.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const host = require('../lib/host-theme'), frameTheme = require('../lib/plugin-frame-theme');
const { setAppearance } = require('../lib/browser-appearance');
const themes = { default: { radius: 5, dark: ['black', 'blue'], light: ['white', 'gray'] }, bento: { radius: 999, dark: ['black', 'green'], light: ['white', 'blue'] }, matrix: { radius: 4, dark: ['black', 'blue'], light: ['white', 'gray'] }, form: { radius: 8, dark: ['charcoal', 'blue'], light: ['ice', 'blue'] } };
const native = process.env.MCD_NATIVE_ROOT || '/tmp/newlook-native-test/node_modules/meshcentral';
const read = (name, fallback) => fs.existsSync(path.join(native, 'public/styles', name)) ? fs.readFileSync(path.join(native, 'public/styles', name), 'utf8') : fallback;
const bootstrap = read('bootstrap.css', '.form-check-input{width:1em;height:1em;vertical-align:top;margin-top:.25em}.table{vertical-align:top;width:100%;border-collapse:collapse}.table-sm :is(th,td){padding:.25rem}.align-middle{vertical-align:middle!important}');
const nativeStyle = read('style-bootstrap.css', '');
const scriptLayout = process.env.SCRIPT_TASK_TEMPLATE ? fs.readFileSync(process.env.SCRIPT_TASK_TEMPLATE, 'utf8').split('<style id="scriptTaskLayout">')[1].split('</style>')[0] : 'main{padding:0 2px 24px}table{white-space:nowrap;border-collapse:collapse;width:100%}main td,main th{padding-right:28px!important;text-align:left}main td:last-child,main th:last-child{width:100%;padding-right:8px!important}main .pk{padding:0 14px 0 8px!important;width:1px}.pk input{margin:0;vertical-align:middle;cursor:pointer}td small{display:block}';
const tabLabels = { endpointsecurity: ['Devices', 'Recovery keys', 'Policies'], inventory: ['Workstations', 'Peripherals', 'Audit log'], scripttask: ['Scripts', 'Activity', 'Schedules', 'Settings'] };
const hostMenus = [['EndpointSecuritySubMenuSpan', 'endpointsecurity'], ['InventorySubMenuSpan', 'inventory'], ['ScriptTaskSubMenuSpan', 'scripttask']];
const frameFixture = pin => {
    const tabs = tabLabels[pin], tabClass = ({endpointsecurity:'es-tabs nav nav-tabs',inventory:'inv-tabs nav nav-tabs',scripttask:'nav nav-tabs'})[pin], id = pin === 'inventory' ? 'inventoryTabs' : pin === 'endpointsecurity' ? 'esTabs' : '';
    return '<!doctype html><html data-bs-theme="dark"><style>'+bootstrap+'\n'+nativeStyle+'\n'+(pin==='scripttask'?scriptLayout:'')+'</style><body><main id="main"><nav class="'+tabClass+'" id="'+id+'">'+tabs.map((t,i)=>'<button type="button" class="nav-link '+(i===0?'active':'')+'" '+(i===0?'aria-current="page"':'')+'>'+t+'</button>').join('')+'</nav>'+(pin==='scripttask'?'<div class="scroll"><table class="table table-sm table-hover align-middle mb-0"><thead><tr><th class="pk"><input type=checkbox class="form-check-input" id="pk-all" aria-label="Select all"></th><th id="script-head">Script</th><th>Type</th></tr></thead><tbody><tr><td class="pk"><input type=checkbox class="form-check-input" id="pk-script-one" data-p="script-one" aria-label="Select script one"></td><td><button class="lnk name">Script one</button><small>Description</small></td><td>PowerShell</td></tr><tr><td class="pk"><input type=checkbox class="form-check-input" id="pk-script-two" data-p="script-two" aria-label="Select script two"></td><td><button class="lnk name">Script two</button></td><td>PowerShell</td></tr></tbody></table></div>':'')+'</main><script>document.querySelectorAll("nav button").forEach(n=>n.onclick=()=>{document.querySelectorAll("nav button").forEach(b=>{b.classList.toggle("active",b===n);if(b===n)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})});const all=document.querySelector("#pk-all");if(all)all.onchange=()=>document.querySelectorAll("[data-p]").forEach(b=>b.checked=all.checked);</script></body></html>';
};
const shell = '<!doctype html><html data-bs-theme="dark"><style>'+nativeStyle+'</style><body class="fullscreen"><div id="container"><header id="masthead"><span class="title">MeshCentral</span></header><div id="topbar">'+hostMenus.map(([id,pin])=>'<div id="'+id+'"><table cellpadding="0" cellspacing="0" class="style1"><tr>'+tabLabels[pin].map((t,i)=>'<td tabindex=0 class="topbar_td '+(i===0?'style3sel':'style3x')+'">'+t+'</td>').join('')+'<td class="topbar_td_end style3">&nbsp;</td></tr></table></div>').join('')+'</div><main id="column_l">'+Object.keys(tabLabels).map(pin=>'<iframe id="'+pin+'" src="/pluginadmin.ashx?pin='+pin+'" style="width:750px;height:280px;display:block"></iframe>').join('')+'</main></div><script>document.querySelectorAll(".topbar_td").forEach(n=>n.onmouseup=()=>{n.parentNode.querySelectorAll(".topbar_td").forEach(t=>{t.classList.toggle("style3sel",t===n);t.classList.toggle("style3x",t!==n)})})</script></body></html>';
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox', '--single-process', '--no-zygote'] });
    const results = [];
    try {
        const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
        await page.route('http://fixture.invalid/**', route => {
            const url = new URL(route.request().url());
            return route.fulfill({contentType: 'text/html', body: url.pathname === '/pluginadmin.ashx' ? frameFixture(url.searchParams.get('pin')) : shell});
        });
        const radius = locator => locator.evaluate(el => getComputedStyle(el).borderRadius);
        const color = locator => locator.evaluate(el => getComputedStyle(el).backgroundColor);
        for (const [family, variants] of Object.entries(themes)) {
            for (const mode of ['dark','light']) {
                const [background, accent] = variants[mode], expected = variants.radius+'px';
                await page.goto('http://fixture.invalid/');
                await page.evaluate(({host,appearance,frameTheme, a}) => {window.applyHost=eval('('+host+')');window.applyFrames=eval('('+frameTheme+')');applyHost(true,false);eval('('+appearance+')')(true,a);applyFrames(true)}, {host:host.toString(), appearance:setAppearance.toString(), frameTheme:frameTheme.toString(), a:{family,mode,background,accent}});
                const problems = [];
                for (const [id] of hostMenus) {
                    const selected = page.locator('#'+id+' .topbar_td.style3sel'), idle = page.locator('#'+id+' .topbar_td').nth(1);
                    await idle.hover();
                    await page.waitForTimeout(180);
                    const r = [await radius(selected), await radius(idle)], s = await color(selected);
                    if (r.some(v=>v!==expected)) problems.push(id+' selected/hover '+r.join('/')+' expected '+expected);
                    await idle.click();
                    await page.waitForTimeout(180);
                    assert.equal(await idle.evaluate(e=>e.classList.contains('style3sel')),true);
                    assert.equal(await color(idle),s, id+' selection color');
                }
                for (const pin of Object.keys(tabLabels)) {
                    const frame = page.frameLocator('#'+pin), selected = frame.locator('nav .active'), idle = frame.locator('nav button').nth(1);
                    await frame.locator('html.mcd-plugin-frame').waitFor();
                    await idle.hover();
                    await page.waitForTimeout(180);
                    const r=[await radius(selected), await radius(idle)], s=await color(selected);
                    const bg=await color(idle);if(bg==='rgba(0, 0, 0, 0)'||bg==='transparent')problems.push(pin+' frame hover surface invisible');
                    if(r.some(v=>v!==expected))problems.push(pin+' frame selected/hover '+r.join('/')+' expected '+expected);
                    await idle.click();
                    await page.waitForTimeout(180);
                    assert.equal(await idle.evaluate(e=>e.classList.contains('active')),true);
                    assert.equal(await color(idle),s,pin+' selection color');
                }
                const st=page.frameLocator('#scripttask');
                const alignment=await st.locator('table').evaluate(table=>{
                    const center=e=>{const r=e.getBoundingClientRect();return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}};
                    const top=table.querySelector('#pk-all'), text=table.querySelector('#script-head');
                    const range=document.createRange();range.selectNodeContents(text);const b=range.getBoundingClientRect(), tx=(b.top+b.bottom)/2;
                    return {header:center(top).y-tx, rowCenters:Array.from(table.querySelectorAll('tbody td.pk>input')).map(el=>center(el).y-center(el.parentElement).y), xCenters:Array.from(table.querySelectorAll('.pk>input')).map(el=>center(el).x-center(top).x)};
                });
                if(Math.abs(alignment.header)>1 || alignment.rowCenters.some(y=>Math.abs(y)>1) || alignment.xCenters.some(x=>Math.abs(x)>1))problems.push('ScriptTask checkbox geometry '+JSON.stringify(alignment));
                await st.locator('#pk-all').check();assert.equal(await st.locator('#pk-script-one').isChecked(),true);assert.equal(await st.locator('#pk-script-two').isChecked(),true);
                await st.locator('#pk-all').uncheck();assert.equal(await st.locator('#pk-script-one').isChecked(),false);
                await page.evaluate(()=>{applyFrames(false);applyHost(false,false)});
                assert.equal(await st.locator('html.mcd-plugin-frame').count(),0);assert.equal(await page.locator('body.meshcentralnewlook-theme').count(),0);
                results.push({family,mode,problems,alignment});console.log(family,mode,problems.length?'FAIL '+problems.join('; '):'PASS',JSON.stringify(alignment));
            }
        }
        assert.ok(results.every(r=>r.problems.length===0), 'Tab shape or checkbox alignment regression');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
