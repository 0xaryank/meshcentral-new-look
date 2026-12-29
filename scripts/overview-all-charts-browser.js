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
 const grid=p.locator('[aria-label="Additional Overview charts"]'),extra=p.locator('.fd-extra-charts>[data-overview-chart]'),featured=p.locator('[aria-label="Featured Overview charts"]');
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
   await ask('saveAppearance',{appearance:{family,mode}});await p.goto('http://fixture.invalid/');await extra.first().waitFor();
   assert.equal(await extra.count(),10);
   assert.equal(await p.locator('[data-overview-chart=location] .fd-location-piece').count(),2);
   const osCard=grid.locator('[data-overview-chart=osVersions]');
   assert.equal(await osCard.getAttribute('data-overview-design'),'treemap');
   assert.equal(await osCard.locator('.fd-os-treemap-tile').count(),3);
   assert.ok(await osCard.locator('.fd-os-treemap').evaluate(e=>Math.abs(e.clientWidth-e.parentElement.clientWidth)<2),'Treemap must fill card content width');
   assert.equal(await osCard.locator('.fd-os-version-legend-row .mcd-os-icon').count(),3);
   assert.equal(await osCard.locator('.fd-os-version-legend-row > i').count(),0);
   assert.ok(await grid.locator('[data-overview-chart=patch] circle[stroke-width="21.5"]').count()>0);
   // Chart-only palette must resolve in all eight appearances, keep meaningful
   // distinction, and retain at least 3:1 contrast for graphical marks.
   const palette=await grid.evaluate(g=>{
      const sample=document.createElement('span');g.append(sample);
      const resolve=v=>{sample.style.color=v;return getComputedStyle(sample).color;};
      const rgb=c=>c.startsWith('color(srgb')?c.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)*255):c.match(/[\d.]+/g).slice(0,3).map(Number);
      const lum=c=>rgb(c).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
      const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      const panel=resolve('var(--fd-panel)'),keys=['p0','p1','p2','p3','p4','p5','patch','disk','uptime','caution','alert','active','signed'];
      const values=Object.fromEntries(keys.map(id=>[id,resolve('var(--fd-extra-'+id+')')]));
      const ratios=Object.fromEntries(keys.map(id=>[id,contrast(values[id],panel)]));
      sample.remove();return {values,ratios,panel};
   });
   assert.ok(Object.values(palette.ratios).every(v=>v>=3),family+' '+mode+' insufficient chart contrast '+JSON.stringify(palette));
   assert.equal(new Set(['p0','p1','p2','p3','p4','p5'].map(k=>palette.values[k])).size,6);
   assert.equal(new Set(['patch','disk','uptime'].map(k=>palette.values[k])).size,3);
   if(family==='matrix')assert.equal(palette.values.patch,mode==='dark'?'rgb(120, 174, 234)':'rgb(25, 109, 170)');
   assert.equal(new Set(['active','caution','p3','p2','signed'].map(k=>palette.values[k])).size,5);
   const locationColors=await p.locator('[data-overview-chart=location] .fd-location-piece').evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor));
   assert.deepEqual(locationColors,[palette.values.p0,palette.values.p1]);

   if(family==='matrix'){assert.ok(await grid.locator('[data-overview-chart=patch] circle[mask]').count()>0);const mask=grid.locator('[data-overview-chart=patch] mask');assert.equal(await mask.getAttribute('maskUnits'),'userSpaceOnUse');assert.equal(await mask.getAttribute('x'),'0');assert.equal(await mask.getAttribute('width'),'118');for(const metric of ['total','online','offline'])assert.equal(await p.locator('.fd-reference-metric[data-metric='+metric+'] b').evaluate(e=>getComputedStyle(e).color),mode==='dark'?'rgb(244, 244, 244)':'rgb(21, 22, 25)','Matrix '+mode+' '+metric+' count uses neutral theme ink');}
   for(const width of [1600,1100,390]){
      await p.setViewportSize({width,height:1000});await p.waitForTimeout(120);
      // Simulate stale desktop-sized spans while the ResizeObserver is queued.
      // Mobile stacking must already be correct, before any JS resize callback.
      if(width===390)await extra.evaluateAll(cards=>cards.forEach(card=>card.style.setProperty('--fd-chart-span','3')));
      const dims=await grid.evaluate(g=>({left:g.getBoundingClientRect().left,right:g.getBoundingClientRect().right,rows:[...g.children].map(c=>{const box=c.getBoundingClientRect();return {id:c.dataset.overviewChart,l:box.left,r:box.right,y:box.top,overflow:c.scrollWidth-c.clientWidth};})}));
      let row=[];for(const item of dims.rows){if(row.length&&Math.abs(row[0].y-item.y)>1){assert.ok(Math.abs(row.at(-1).r-dims.right)<2,JSON.stringify({family,mode,width,row}));row=[];}if(!row.length)assert.ok(Math.abs(item.l-dims.left)<2);row.push(item);assert.ok(item.overflow<=1,JSON.stringify({family,mode,width,item}));}
      assert.ok(Math.abs(row.at(-1).r-dims.right)<2);
      if(capture&&width===1600){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(capture,family+'-'+mode+'.png'),fullPage:true});}
   }
   await p.setViewportSize({width:1600,height:1000});
   if(capture&&family==='matrix'){await osCard.screenshot({path:path.join(capture,'os-treemap-'+mode+'.png')});await grid.locator('[data-overview-chart=patch]').screenshot({path:path.join(capture,'matrix-patch-donut-'+mode+'.png')});}
   await assert.rejects(ask('saveOverviewChartDesign',{id:'osVersions',design:'donut'}),{userError:true});
   await p.getByRole('button',{name:'Settings',exact:true}).click();
   const osDesign=p.getByRole('combobox',{name:'OS versions chart design'});await osDesign.waitFor();
   assert.deepEqual(await osDesign.locator('option').evaluateAll(es=>es.map(e=>e.value)),['default','columns','line']);
   await p.getByRole('button',{name:'Overview',exact:true}).click();await osCard.waitFor();assert.equal(await osCard.getAttribute('data-overview-design'),'treemap');
   console.log('PASS',family,mode);
 }
 await p.setViewportSize({width:1600,height:1000});await p.getByRole('button',{name:'Settings',exact:true}).click();
 assert.equal(await p.getByLabel('Additional card placement').count(),0);
 await p.getByRole('button',{name:'Move Models to top',exact:true}).click();await p.getByRole('button',{name:'Save dashboard cards',exact:true}).click();
 await p.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
 assert.equal((await ask('settings')).overviewCards[0],'models');
 await p.getByRole('button',{name:'Overview',exact:true}).click();await extra.first().waitFor();
 assert.equal(await grid.locator('[data-overview-chart]').first().getAttribute('data-overview-chart'),'models');
 await p.getByRole('button',{name:'Settings',exact:true}).click();
 const location=p.locator('.fd-card-picker').getByRole('switch',{name:'Location',exact:true});
 await location.waitFor();assert.equal(await p.getByRole('switch',{name:'Location',exact:true}).count(),1);assert.equal(await location.isChecked(),true);
 assert.equal(await p.getByRole('switch',{name:'Show Location',exact:true}).count(),0);
 await p.getByRole('button',{name:'Move Location to top',exact:true}).click();
 await p.getByRole('combobox',{name:'Location chart design'}).selectOption('columns');
 await p.getByRole('combobox',{name:'Location chart size'}).selectOption('large');
 await p.getByRole('button',{name:'Save dashboard cards',exact:true}).click();await p.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
 if(capture)await p.locator('.fd-card-picker').screenshot({path:path.join(capture,'unified-location-picker.png')});
 await p.getByRole('button',{name:'Overview',exact:true}).click();await extra.first().waitFor();assert.equal(await extra.count(),10);assert.equal(await featured.locator('[data-overview-chart]').first().getAttribute('data-overview-chart'),'location');assert.equal(await featured.locator('[data-overview-chart]').first().getAttribute('data-overview-design'),'columns');assert.equal(await featured.locator('[data-overview-chart]').first().getAttribute('data-overview-size'),'large');
 await p.getByRole('button',{name:'Settings',exact:true}).click();await location.waitFor();await location.uncheck();
 assert.equal(await p.getByRole('combobox',{name:'Location chart design'}).isVisible(),false);
 await p.getByRole('button',{name:'Save dashboard cards',exact:true}).click();await p.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
 await p.getByRole('button',{name:'Overview',exact:true}).click();await extra.first().waitFor();assert.equal(await extra.count(),9);assert.equal(await p.locator('[data-overview-chart=location]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: all cards across eight appearances, three widths, split Location, dotted Matrix ring and move-to-top persistence');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
