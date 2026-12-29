'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,linux,mac,admin,session}=require('../test/helpers');
const setAppearance=require('../lib/browser-appearance').setAppearance;
const fixtures=[windows('w1'),windows('w2'),windows('w3'),linux('l1'),mac('m1'),mac('m2')];
fixtures[0].node.defender.RealTimeProtection=false;fixtures[0].node.firstconnect=Date.now()-3600000;
fixtures[1].node.idletime=360;fixtures[1].node.firstconnect=Date.now()-7200000;
fixtures[2].node.users=[];fixtures[2].on=false;
const agents={'node//w1':{sessions:{kvm:{demo:1},battery:{level:20,state:'dc'}}},'node//w2':{sessions:{terminal:{demo:1}}}};
const f=fakeServer(fixtures,{agents}),s=createService({pluginHandler:f.handler,log(){}}),user={...admin,_id:'user//overview-design-browser',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
(async()=>{
 const captureDir=process.argv[2];if(captureDir)fs.mkdirSync(captureDir,{recursive:true});
 await ask('deferAppearanceSetup');
 await ask('saveOverviewCards',{cards:['userActivity']});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
 await page.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','settings'));
 await page.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
 await page.goto('http://fixture.invalid/');
 const select=id=>page.locator('[data-design-id="'+id+'"]');
 const pageTab=name=>page.getByRole('button',{name,exact:true}).click();
 await select('userActivity').waitFor();
 assert.equal(await select('userActivity').inputValue(),'default');
 for(const id of ['userActivity']){
  assert.equal(await select(id).isVisible(),true);assert.equal(await select(id).locator('option').count(),4);
  assert.equal(await select(id).locator('option[value=dots]').count(),0);
 }
 for(const id of ['makers','deviceActivity','groups','location','health','timeline','systems'])assert.equal(await select(id).isVisible(),false);
 const size=id=>page.locator('[data-size-id="'+id+'"]');
 assert.equal(await size('userActivity').inputValue(),'auto');assert.equal(await size('makers').isVisible(),false);
 const toggle=page.getByRole('switch',{name:'Manufacturers',exact:true});
 await toggle.scrollIntoViewIfNeeded();await toggle.focus();const before=await toggle.boundingBox();
 await page.keyboard.press('Space');await select('makers').waitFor();
 assert.equal(await toggle.evaluate(e=>e===document.activeElement),true);
 const after=await toggle.boundingBox();assert.ok(Math.abs(after.y-before.y)<1.5&&after.x===before.x,JSON.stringify({before,after}));
 await select('makers').selectOption('columns');await size('makers').selectOption('large');
 await page.getByRole('switch',{name:'Device activity',exact:true}).check();
 await select('deviceActivity').selectOption('line');await size('deviceActivity').selectOption('small');
 await select('userActivity').selectOption('donut');
 assert.deepEqual((await ask('settings')).overviewCards,['userActivity']);
 await page.getByRole('button',{name:'Save dashboard cards',exact:true}).click();await page.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
 if(captureDir)await page.locator('.fd-card-picker').screenshot({path:path.join(captureDir,'settings-choices.png')});
 assert.equal(await page.locator('.fd-card-picker').getByRole('switch',{name:'Location',exact:true}).isVisible(),true);
 const expected={userActivity:'donut',makers:'columns',deviceActivity:'line'};
 assert.deepEqual((await ask('settings')).chartDesigns,expected);
 assert.deepEqual((await ask('settings')).chartSizes,{makers:'large',deviceActivity:'small'});
 await pageTab('Overview');await page.locator('[data-overview-chart="makers"][data-overview-design="columns"]').waitFor();
 assert.equal(await page.locator('.fd-chart-design').count(),0);
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
  await ask('saveAppearance',{appearance:{family,mode}});await page.reload();
  // This fixture init script deliberately opens Settings, so verify persistence there before returning to Overview.
  await select('makers').waitFor();assert.equal(await select('makers').inputValue(),'columns');
  assert.equal(await select('deviceActivity').inputValue(),'line');assert.equal(await select('groups').isVisible(),false);
  assert.equal(await size('makers').inputValue(),'large');assert.equal(await size('deviceActivity').inputValue(),'small');
  await pageTab('Overview');await page.locator('[data-overview-chart="makers"][data-overview-design="columns"]').waitFor();
  assert.equal(await page.locator('.fd-chart-design').count(),0);
  assert.equal(await page.locator('[data-overview-chart="userActivity"] .fd-design-donut').count(),1);
  assert.equal(await page.locator('[data-overview-chart="userActivity"] circle[stroke-width="21.5"]').count()>0,true);
  assert.equal(await page.locator('[data-overview-chart="userActivity"] linearGradient').count()>0,true);
  assert.equal(await page.locator('[data-overview-chart="deviceActivity"] .fd-health-track').count(),3);
  assert.match(await page.locator('[data-overview-chart="deviceActivity"] .fd-health-track i').first().evaluate(e=>getComputedStyle(e).backgroundImage),/linear-gradient/);
  assert.equal(await page.locator('[data-overview-chart="health"]').getAttribute('data-overview-design'),'default');
  assert.equal(await page.locator('[data-overview-chart="systems"]').getAttribute('data-overview-design'),'default');
  assert.equal(await page.locator('[data-overview-chart="makers"]').getAttribute('data-overview-size'),'large');
  assert.equal(await page.locator('[data-overview-chart="deviceActivity"]').getAttribute('data-overview-size'),'small');
  assert.equal(await page.locator('[data-overview-chart="makers"]').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,family+' '+mode);
  if(captureDir)await page.locator('[aria-label="Additional Overview charts"]').screenshot({path:path.join(captureDir,family+'-'+mode+'.png')});
 }
 const maker=page.locator('[data-overview-chart="makers"] .fd-design-column:enabled').first();
 await maker.click();await page.locator('#fdRows').waitFor();
 await pageTab('Statistics');await page.locator('[data-chart-id="makers"] .fd-bar').first().waitFor();
 assert.equal(await page.locator('.fd-chart-design').count(),0);
 await pageTab('Settings');await select('makers').waitFor();await select('makers').selectOption('default');await size('makers').selectOption('medium');
 await page.getByRole('button',{name:'Save dashboard cards',exact:true}).click();await page.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
 await pageTab('Overview');await page.locator('[data-overview-chart="makers"][data-overview-design="line"] .fd-health-track').first().waitFor();
 assert.deepEqual(errors,[]);
 console.log('Actual plugin view + service: Settings-only controls, enable/choose/save, no toggle jump, persistence, thick donut/gradient Line, 8 appearances, drilldown and unchanged Statistics verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
