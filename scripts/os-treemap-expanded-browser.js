'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,linux,mac,admin,session,DAY}=require('../test/helpers');
const {setAppearance,osIcon}=require('../lib/browser-appearance');
const versionSets=[
 ['windows','Microsoft Windows 11 Enterprise - 25H2/26200',25],['windows','Microsoft Windows 11 Enterprise - 24H2/26100',18],['windows','Microsoft Windows 11 Enterprise - 23H2/22631',9],['windows','Microsoft Windows 11 Pro - 22H2/22621',4],['windows','Microsoft Windows 10 Enterprise - 22H2/19045',8],['windows','Microsoft Windows 10 Pro - 22H2/19045',3],['windows','Microsoft Windows Server 2022 Datacenter - 21H2/20348',6],['windows','Microsoft Windows Server 2019 Standard - 1809/17763',2],
 ['linux','Ubuntu 24.04.5 LTS',12],['linux','Ubuntu 22.04.4 LTS',7],['linux','Debian 12',4],['linux','Fedora 43',3],['mac','macOS 15.8.3',8],['mac','macOS 14.7',5],['mac','macOS 26.2',2]];
const factories={windows,linux,mac},fixtures=versionSets.flatMap(([family,label,count],i)=>Array.from({length:count},(_,j)=>{const d=factories[family]('DEMO-'+i+'-'+j);d.node.osdesc=label;return d;}));
const f=fakeServer(fixtures),s=createService({pluginHandler:f.handler,log(){}}),user=admin;
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const init=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()},osIcon:${osIcon.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',init+'<script id="fdBoot"');
(async()=>{
 const capture=process.argv[2];if(capture)fs.mkdirSync(capture,{recursive:true});
 await ask('deferAppearanceSetup');
 const settings=(await ask('settings')).settings;
 await ask('saveSettings',{settings:{...settings,networks:[{name:'Office',range:'192.0.2.0/24',office:true}]}});
 const cards=['userActivity','deviceActivity','groups','osVersions','patch','disk','uptime','makers','models','location'];
 await ask('saveOverviewCards',{cards});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
 const p=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await p.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
 await p.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','overview'));await p.route('http://fixture.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
 const grid=p.locator('[aria-label="Additional Overview charts"]'),extra=grid.locator('[data-overview-chart]');
 const chart=grid.locator('[data-overview-chart=osVersions]'),panel=chart.locator('.fd-os-treemap-scroll');
 const sizes=()=>p.locator('.fd-extra-charts > [data-overview-chart]').evaluateAll(es=>es.map(e=>({id:e.dataset.overviewChart,w:Math.round(e.getBoundingClientRect().width*100)/100,h:Math.round(e.getBoundingClientRect().height*100)/100})));
 const check=async(family,mode,width)=>{
  await p.setViewportSize({width,height:1000});await p.waitForTimeout(250);
  assert.equal(await chart.locator('.fd-os-treemap-tile').count(),15);
  assert.equal(await panel.count(),1,'list is scrollable inside card');
  await panel.waitFor();
  assert.equal(await panel.locator('.fd-os-version-legend-row').count(),15);
  const visible=()=>panel.evaluate(e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('.fd-os-version-legend-row')].filter(x=>{const b=x.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1;}).length;});
  assert.equal(await visible(),6,'six versions initially visible '+JSON.stringify(await panel.evaluate(e=>({top:e.scrollTop,height:e.clientHeight,rows:[...e.querySelectorAll('button')].slice(0,6).map(r=>r.getBoundingClientRect().height)}))));
  if(family==='matrix'){
    const tiles=await chart.locator('.fd-os-treemap-tile').evaluateAll(es=>es.map(e=>({color:getComputedStyle(e).backgroundColor,image:getComputedStyle(e).backgroundImage})));
    assert.equal(new Set(tiles.map(t=>t.color)).size,15,'distinct version shades');
    assert.ok(tiles.every(t=>t.image.includes('radial-gradient')));
  }else{
    assert.equal(await chart.locator('.fd-os-treemap-tile').first().evaluate(e=>getComputedStyle(e).backgroundImage),'none');
  }
  const before=await sizes();
  assert.equal(await panel.evaluate(e=>getComputedStyle(e).scrollbarWidth),'none');
  const more=chart.getByRole('button',{name:'Show more',exact:true});
  assert.equal(await more.count(),1,'Show more button present');
  await more.click();
  await p.waitForFunction(()=>document.querySelector('.fd-os-treemap-scroll')?.scrollTop>0);
  await p.waitForTimeout(300);
  const pos=await panel.evaluate(e=>({top:e.scrollTop,client:e.clientHeight,total:e.scrollHeight}));assert.ok(pos.top>0&&pos.top<pos.total-pos.client,'Show more scrolls a little, not straight to the end '+JSON.stringify(pos)+' '+JSON.stringify(errors));
  assert.deepEqual(await sizes(),before);
  await panel.evaluate(e=>e.scrollTop=0);await p.waitForTimeout(80);
  if(process.env.CAPTURE&&family==='matrix')await chart.screenshot({path:process.env.CAPTURE+'/os-compact-'+mode+'-'+width+'.png'});
  await panel.hover();await p.mouse.wheel(0,2000);
  await p.waitForFunction(()=>{const e=document.querySelector('.fd-os-treemap-scroll');return e.scrollTop+e.clientHeight>=e.scrollHeight-1;});
  assert.ok(await panel.evaluate(e=>{const r=e.getBoundingClientRect(),b=e.querySelector('.fd-os-version-legend-row:last-child').getBoundingClientRect();return e.scrollTop>0&&b.bottom<=r.bottom+1&&b.top>=r.top-1;}),'last OS version reachable within the card');
  assert.deepEqual(await sizes(),before,family+' '+mode+' '+width+' chart sizes changed');
  if(process.env.CAPTURE&&family==='matrix'&&mode==='dark'){
    await chart.screenshot({path:process.env.CAPTURE+'/os-scrolled-'+width+'.png'});
    if(width===1600){await chart.evaluate(e=>window.scrollTo(0,window.scrollY+e.getBoundingClientRect().top-62));await p.waitForTimeout(150);await p.screenshot({path:process.env.CAPTURE+'/os-scrolled-in-grid.png'});}
  }
  await chart.getByRole('button',{name:'Show fewer',exact:true}).click();await p.waitForFunction(()=>document.querySelector('.fd-os-treemap-scroll')?.scrollTop===0);await p.waitForTimeout(100);
  assert.equal(await visible(),6);
  console.log('PASS',family,mode,width,'15 versions, six initially visible, last reachable, all chart sizes unchanged');
 };
 for(const family of (process.env.FAMILY?[process.env.FAMILY]:['default','bento','matrix','form']))for(const mode of ['dark','light']){
  await ask('saveAppearance',{appearance:{family,mode}});await p.goto('http://fixture.invalid/');await chart.waitFor();
  await check(family,mode,1600);await check(family,mode,390);
 }
 await p.setViewportSize({width:1100,height:1000});await p.waitForTimeout(250);
 await panel.waitFor();assert.equal(await panel.locator('.fd-os-version-legend-row').count(),15);
 await panel.evaluate(e=>e.scrollTop=e.scrollHeight);
 assert.ok(await panel.evaluate(e=>e.scrollTop>0));
 assert.deepEqual(errors,[]);
 console.log('PASS scrollable list reflows on resize, without errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
