'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,linux,mac,admin,session,DAY}=require('../test/helpers');
const {setAppearance,osIcon}=require('../lib/browser-appearance');
const fixtures=[...Array.from({length:14},(_,i)=>windows('LAP-'+i)),...Array.from({length:5},(_,i)=>linux('LINUX-'+i)),...Array.from({length:5},(_,i)=>mac('MAC-'+i))];
fixtures.forEach((f,i)=>{f.on=i%4!==0;f.node.idletime=i%3===0?1200:60;f.node.firstconnect=Date.now()-i*DAY;f.node.lastbootuptime=Date.now()-(i+1)*DAY});
const f=fakeServer(fixtures),s=createService({pluginHandler:f.handler,log(){}}),user=admin;
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const init=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()},osIcon:${osIcon.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',init+'<script id="fdBoot"');
(async()=>{
 const capture=process.argv[2];if(capture)fs.mkdirSync(capture,{recursive:true});
 await ask('deferAppearanceSetup');
 const settings=(await ask('settings')).settings;
 await ask('saveSettings',{settings:{...settings,networks:[{name:'Office',range:'192.0.2.0/24',office:true}]}});
 const cards=['userActivity','deviceActivity','groups','osVersions','patch','disk','uptime','makers','models'];
 await ask('saveOverviewCards',{cards});await ask('saveLocationCard',{enabled:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
 const p=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await p.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
 await p.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','overview'));await p.route('http://fixture.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
 const featured=p.locator('[aria-label="Featured Overview charts"]'),lower=p.locator('[aria-label="Additional Overview charts"]');
 const priority=p.locator('.fd-priority-table-card');
 const selected=cards.concat('location');
 const all=p.locator('.fd-extra-charts>[data-overview-chart]');
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
   await ask('saveAppearance',{appearance:{family,mode}});
   await ask('saveOverviewCards',{cards:selected});
   await p.goto('http://fixture.invalid/');await priority.waitFor();
   assert.equal(await featured.count(),1,'featured charts must be a separate row before Priority Issues');
   assert.deepEqual(await featured.locator('[data-overview-chart]').evaluateAll(es=>es.map(e=>e.dataset.overviewChart)),['userActivity','location']);
   assert.deepEqual(await lower.locator('[data-overview-chart]').evaluateAll(es=>es.map(e=>e.dataset.overviewChart)),selected.filter(id=>!['userActivity','location'].includes(id)));
   assert.equal(await all.count(),10);
   for(const width of [1600,1100,390]){
     await p.setViewportSize({width,height:1000});await p.waitForTimeout(200);
     const top=await featured.boundingBox(),bottom=await lower.boundingBox(),issue=await priority.boundingBox();
     assert.ok(top.y+top.height<=issue.y+1&&issue.y+issue.height<=bottom.y+1,JSON.stringify({family,mode,width,top,issue,bottom}));
     const cards=await featured.locator('[data-overview-chart]').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,overflow:e.scrollWidth-e.clientWidth}}));
     assert.ok(cards.every(c=>c.overflow<=1));
     if(width===1600)assert.ok(Math.abs(cards[0].y-cards[1].y)<2&&cards[0].w>cards[1].w);
     if(width===390)assert.ok(cards[0].y+cards[0].h<=cards[1].y+1&&Math.abs(cards[0].w-cards[1].w)<2);
   }
   await ask('saveOverviewCards',{cards:['userActivity','location']});await p.reload();await priority.waitFor();
   assert.equal(await featured.locator('[data-overview-chart]').count(),2);assert.equal(await lower.count(),0);
   const pair=await featured.boundingBox(),issues=await priority.boundingBox();assert.ok(pair.y+pair.height<=issues.y+1);
   await ask('saveOverviewCards',{cards:[]});await p.reload();await priority.waitFor();
   assert.equal(await p.locator('.fd-extra-charts').count(),0);
   for(const id of ['location','userActivity']){
     await ask('saveOverviewCards',{cards:[id]});await p.reload();await priority.waitFor();
     assert.equal(await featured.count(),0);
     assert.equal(await lower.locator('[data-overview-chart]').getAttribute('data-overview-chart'),id);
     const bottom=await lower.boundingBox(),issue=await priority.boundingBox();assert.ok(issue.y+issue.height<=bottom.y+1);
   }
   console.log('PASS',family,mode,'all charts above/below, individually enabled, untouched empty default, responsive');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
