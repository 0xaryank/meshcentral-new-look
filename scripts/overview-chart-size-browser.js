'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,mac,admin,session}=require('../test/helpers');
const setAppearance=require('../lib/browser-appearance').setAppearance;
const f=fakeServer([windows('w1'),windows('w2'),mac('m1')]),s=createService({pluginHandler:f.handler,log(){}}),user={...admin,_id:'user//chart-size-browser',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
(async()=>{
 await ask('deferAppearanceSetup');await ask('saveOverviewCards',{cards:['userActivity','makers','uptime']});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
  const p=await b.newPage({viewport:{width:1600,height:1050}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
  await p.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','overview'));
  await p.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
  await p.goto('http://fixture.invalid/');
  const cards=p.locator('[aria-label="Additional Overview charts"]>[data-overview-chart]');await cards.first().waitFor();
  assert.equal(await cards.count(),3);
  const widths=()=>cards.evaluateAll(els=>els.map(e=>({width:e.getBoundingClientRect().width,ratio:e.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().width,overflow:e.scrollWidth-e.clientWidth,size:e.dataset.overviewSize,top:e.getBoundingClientRect().top})));
  const before=await widths();assert.deepEqual(before.map(r=>r.size),['large','small','small']);assert.ok(Math.abs(before[0].ratio+before[1].ratio-1)<.02,JSON.stringify(before));
  // Persist real preferences, then reload through the normal Overview entry point.
  await ask('saveOverviewCards',{cards:['userActivity','makers','uptime'],sizes:{userActivity:'small',makers:'large',uptime:'medium'}});
  await p.reload();await cards.first().waitFor();const desktop=await widths();
  assert.deepEqual(desktop.map(r=>r.size),['small','large','medium']);
  assert.ok(desktop[0].ratio>=.22&&desktop[0].ratio<=.26&&desktop[1].ratio>=.72&&desktop[1].ratio<=.76&&desktop[2].ratio>=.47&&desktop[2].ratio<=.51&&Math.abs(desktop[0].top-desktop[1].top)<2,JSON.stringify(desktop));assert.ok(desktop.every(r=>r.overflow<=1),JSON.stringify(desktop));
  console.log('Desktop size ratios',JSON.stringify(desktop.map(r=>[r.size,Math.round(r.ratio*100)])));
  if(process.argv[2])await p.locator('[aria-label="Additional Overview charts"]').screenshot({path:process.argv[2]});
  await p.setViewportSize({width:1100,height:900});await p.waitForTimeout(500);const laptop=await widths();assert.ok(laptop[0].ratio>=.31&&laptop[0].ratio<=.34&&laptop[1].ratio>=.64&&laptop[1].ratio<=.67&&Math.abs(laptop[0].top-laptop[1].top)<2,JSON.stringify(laptop));
  await p.setViewportSize({width:390,height:680});await p.waitForTimeout(500);const mobile=await widths();
  assert.ok(mobile.every(r=>Math.abs(r.width-mobile[0].width)<2&&r.overflow<=1),JSON.stringify(mobile));
  assert.deepEqual(errors,[]);console.log('PASS: recommended chart sizes, balanced rows, desktop reflow, mobile stack');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
