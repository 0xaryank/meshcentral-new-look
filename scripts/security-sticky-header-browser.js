'use strict';
// Uses Endpoint Security 1.3.9's original layout CSS and device-table structure,
// with synthetic rows and no security operations or external server requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const theme = require('../lib/plugin-frame-theme');
const template = fs.readFileSync(process.env.SECURITY_TEMPLATE || '/tmp/plugin-compat-source/security/views/endpointsecurity.handlebars','utf8');
const css = template.split('<style id="esLayout">')[1].split('</style>')[0];
const bootstrap = fs.readFileSync('/tmp/newlook-native-test/node_modules/meshcentral/public/styles/bootstrap.css','utf8');
const heads = ['','Device','Online','Compliance','BitLocker','TPM / Secure Boot','Defender','Firewall','Keys','Last collected'];
const rows = Array.from({length:60},(_,i)=>'<tr class="clickable"><td><input type="checkbox"></td><td><b>DEMO-'+String(i+1).padStart(3,'0')+'</b><div class="es-muted">Windows</div></td>'+['Online','Compliant','Protected','TPM 2.0','Protected','3/3 on','—','5 min ago'].map(v=>'<td><span class="es-badge ok">'+v+'</span></td>').join('')+'</tr>').join('');
const fixture = '<!doctype html><html class="es-modern"><head><meta charset="utf-8"><style>'+bootstrap+'\n'+css+'</style></head><body><div id="esRoot" class="es-shell"><div class="es-page" id="esPage"><h1 class="es-page-title">Security</h1><div class="es-actions"><button>Refresh</button></div></div><main id="esBody" class="es-body"><div class="es-toolbar"><input type="search" placeholder="Search devices"><select><option>All devices</option></select><button>Filters</button></div><div class="es-toolbar" id="esSelection" hidden></div><div class="es-table-wrap"><table class="es-table fit table table-sm"><thead><tr>'+heads.map((x,i)=>'<th>'+(i?x:'<input type="checkbox" aria-label="Select all on this page">')+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></main></div><script>document.querySelector("thead input").onchange=e=>document.querySelectorAll("tbody input").forEach(x=>x.checked=e.target.checked)</script></body></html>';
const families=['default','bento','matrix','form'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox']});
 try {
 const page=await browser.newPage({viewport:{width:1600,height:850}});
 await page.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:route.request().url().includes('pluginadmin.ashx')?fixture:'<!doctype html><body style="margin:0"><iframe id="security" style="width:100%;height:100vh;border:0" src="/pluginadmin.ashx?pin=endpointsecurity"></iframe></body>'}));
 for (const family of families) for(const mode of ['dark','light']) for(const width of [1600,390]){
  await page.setViewportSize({width,height:850});await page.goto('http://fixture.invalid');
  await page.evaluate(({src,family,mode})=>{
   document.body.classList.add('mcd-family-'+family);
   document.body.style.setProperty('--mcd-scheme',mode);
   document.body.style.setProperty('--mcd-canvas',mode==='dark'?'#101010':'#ffffff');
   document.body.style.setProperty('--mcd-surface',mode==='dark'?'32 32 32':'235 235 235');
   document.body.style.setProperty('--mcd-ink',mode==='dark'?'#f4f4f4':'#151619');
   window.applyTheme=eval('('+src+')');window.applyTheme(true);
  },{src:theme.toString(),family,mode});
  const frame=page.frameLocator('#security');const wrap=frame.locator('.es-table-wrap'), header=frame.locator('thead th').nth(1);
  await frame.locator('html.mcd-plugin-frame').waitFor();
  const before=await header.boundingBox();
  const rect=await wrap.boundingBox();
  await page.mouse.move(rect.x+Math.min(rect.width/2,150),rect.y+100);
  await page.mouse.wheel(0,500);
  await page.waitForFunction(()=>{const f=document.querySelector('#security');return f.contentDocument.querySelector('.es-table-wrap').scrollTop>=490;});
  await wrap.evaluate(e=>{e.scrollLeft=100;});
  const after=await header.boundingBox(), scroll=await wrap.evaluate(e=>({top:e.scrollTop,left:e.scrollLeft,body:e.parentElement.scrollTop,height:e.clientHeight,scrollHeight:e.scrollHeight}));
  console.log(family,mode,width,JSON.stringify({before,after,scroll}));
  assert.ok(scroll.top>=490,'Device table must own vertical scrolling');
  assert.ok(Math.abs(before.y-after.y)<=1,'Header must stay pinned');
  assert.ok(scroll.body===0,'Toolbar must remain visible');
  await wrap.evaluate(e=>{e.scrollLeft=0;e.scrollTop=e.scrollHeight});
  assert.ok(await wrap.evaluate(e=>Math.abs(e.scrollHeight-e.clientHeight-e.scrollTop)<2),'End of list reachable');
  await frame.locator('thead input').check();
  assert.equal(await frame.locator('tbody input:checked').count(),60);
  await frame.locator('thead input').uncheck();
  if(family==='matrix'&&mode==='dark'&&width===1600){await wrap.evaluate(e=>e.scrollTop=500);await page.screenshot({path:'/tmp/security-sticky-header-matrix.png'});}
  // Standalone policy/detail tables must not acquire device-list sizing.
  await wrap.evaluate(e=>e.classList.add('standalone'));
  assert.equal(await frame.locator('#esBody').evaluate(e=>getComputedStyle(e).display),'block');
  await wrap.evaluate(e=>e.classList.remove('standalone'));
  await page.evaluate(()=>window.applyTheme(false));
  assert.equal(await frame.locator('html.mcd-plugin-frame').count(),0);
  assert.equal(await frame.locator('#esBody').evaluate(e=>getComputedStyle(e).display),'block');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
