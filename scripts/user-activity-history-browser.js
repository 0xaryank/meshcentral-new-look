'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,mac,admin,session}=require('../test/helpers');
const setAppearance=require('../lib/browser-appearance').setAppearance;
let t=Date.now()-3600000;
const f=fakeServer([windows('w1'),windows('w2'),mac('m1')]),s=createService({pluginHandler:f.handler,log(){},now:()=>t}),user={...admin,_id:'user//activity-history-browser',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
(async()=>{
 await ask('deferAppearanceSetup');
 await ask('saveOverviewCards',{cards:['userActivity']});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
  await p.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','overview'));
  await p.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
  await p.goto('http://fixture.invalid/');
  const chart=p.locator('.fd-user-activity-history');await chart.waitFor();
  await chart.getByText('First observation recorded. Samples every 5 minutes.',{exact:true}).waitFor();
  assert.equal(await chart.locator('polyline').count(),0,'No fabricated historical lines');
  assert.ok(await chart.locator('circle').count()>0,'Initial actual snapshot is displayed');
  const node=f.docs.get('node//w1');node.idletime=1200;f.docs.set('node//w1',node);
  t+=300000;await p.reload();await chart.waitFor();
  assert.ok(await chart.locator('polyline').count()>=2,'real active and idle series');
  await p.setViewportSize({width:390,height:680});await p.waitForTimeout(120);
  assert.ok(await chart.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'history chart fits mobile');
  await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(120);
  if(process.argv[2])await chart.screenshot({path:process.argv[2]});
  await p.getByRole('button',{name:'Statistics',exact:true}).click();
  await p.locator('[data-chart-id="userActivity"] .fd-bar').first().waitFor();
  assert.equal(await p.locator('.fd-user-activity-history').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS: only actual user-activity observations, time axis, gap-safe series, mobile and unchanged Statistics.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
