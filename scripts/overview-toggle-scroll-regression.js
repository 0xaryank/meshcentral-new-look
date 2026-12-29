'use strict';
// Browser regression with actual plugin view and real settings service, synthetic user.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,admin,session}=require('../test/helpers');
const realSetAppearance=require('../lib/browser-appearance').setAppearance;
const f=fakeServer([windows('w')]),s=createService({pluginHandler:f.handler,log(){}}),user={...admin,_id:'user//picker-scroll-browser-test',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${realSetAppearance.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
(async()=>{
 await ask('deferAppearanceSetup');
 const browser=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
 const page=await browser.newPage({viewport:{width:1000,height:480},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
 await page.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','settings'));
 await page.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
 await page.goto('http://fixture.invalid/');
 const pick=page.locator('.fd-card-picker'),row=(name)=>pick.getByRole('switch',{name,exact:true});
 const position=(e)=>e.evaluate(x=>({scroll:document.scrollingElement.scrollTop,row:x.getBoundingClientRect().top,active:document.activeElement===x}));
 const stable=async(e,checked)=>{
   await e.evaluate(x=>x.scrollIntoView({block:'center'}));await page.waitForTimeout(50); const before=await position(e);
   await e.setChecked(checked);await page.waitForTimeout(50);const after=await position(e);
   assert.ok(Math.abs(after.scroll-before.scroll)<=1&&Math.abs(after.row-before.row)<=1,'Toggle moved the settings view '+JSON.stringify({before,after}));
   assert.equal(after.active,true,'Keyboard focus remains on the toggled control');
 };
 const makers=row('Manufacturers'),activity=row('User activity'),disk=row('System drive free space');
 await makers.waitFor();
 await stable(makers,true);await stable(activity,true);await stable(disk,true);
 await stable(disk,false);await stable(disk,true);
 const selected=await pick.locator('input:not(:disabled):checked').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
 assert.deepEqual(selected,['User activity','System drive free space','Manufacturers']);
 const up=pick.getByRole('button',{name:'Move Manufacturers to top',exact:true});await up.click();
 const order=await pick.locator('input:not(:disabled):checked').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
 assert.deepEqual(order,['Manufacturers','User activity','System drive free space']);
 const save=page.getByRole('button',{name:'Save dashboard cards',exact:true});
 await save.scrollIntoViewIfNeeded();const scrollBefore=await page.evaluate(()=>document.scrollingElement.scrollTop);
 await save.click();await page.locator('#fdExtraCardsStatus').getByText('Saved',{exact:true}).waitFor();
 assert.ok(Math.abs(scrollBefore-await page.evaluate(()=>document.scrollingElement.scrollTop))<=1,'Save moved the settings view');
 assert.deepEqual((await ask('settings')).overviewCards,['makers','userActivity','disk']);
 await page.setViewportSize({width:390,height:680});await page.reload();await makers.waitFor();
 await page.getByRole('combobox',{name:'Appearance mode'}).selectOption('light');
 await stable(row('Models'),true);await stable(row('Models'),false);
 assert.deepEqual(errors,[]);
 console.log('PASS: toggle rows + scroll + focus stay stable, explicit order move saves correct card order');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
