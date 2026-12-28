'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,admin,session,DAY}=require('../test/helpers');
const {setAppearance,osIcon}=require('../lib/browser-appearance');
const critical=windows('critical'),high=windows('high'),warning=windows('warning'),healthy=windows('healthy');
critical.info.hardware.windows.volumes.C.sizeremaining=10e9;
high.info.hardware.windows.volumes.C.sizeremaining=40e9;
warning.node.lastbootuptime=Date.now()-40*DAY;
const unknown={node:{_id:'node//unknown',type:'node',domain:'',meshid:'mesh//a',mtype:1,name:'Unknown inventory'},info:null,on:false};
const f=fakeServer([critical,high,warning,healthy,unknown]),s=createService({pluginHandler:f.handler,log(){}}),user={...admin,_id:'user//severity-visual',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()},osIcon:${osIcon.toString()}}};window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
const contrast=(a,b)=>{const lum=x=>x.map(v=>v/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const read=el=>{
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 const rgb=value=>{c.clearRect(0,0,1,1);c.fillStyle=value;c.fillRect(0,0,1,1);return Array.from(c.getImageData(0,0,1,1).data).slice(0,3)};
 const css=getComputedStyle(el),symbol=el.querySelector('.fd-severity-symbol'),symbolCss=getComputedStyle(symbol),ink=symbol.lastElementChild;
 return {fg:rgb(css.color),bg:rgb(css.backgroundColor),border:rgb(css.borderTopColor),icon:rgb(symbolCss.color),glyph:rgb(getComputedStyle(ink).fill==='none'?getComputedStyle(ink).stroke:getComputedStyle(ink).fill),panel:rgb(getComputedStyle(document.body).getPropertyValue('--fd-panel').trim()||css.backgroundColor),
   radius:css.borderTopLeftRadius,minBlock:css.minBlockSize,gap:css.gap,font:css.fontWeight,outline:css.outlineStyle,text:el.textContent};
};
(async()=>{
 const shots=process.argv[2];if(shots)fs.mkdirSync(shots,{recursive:true});
 await ask('deferAppearanceSetup');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));await page.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','devices'));
 await page.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
 await page.goto('http://fixture.invalid/');
 const tags=page.locator('#fdRows .fd-severity-tag');await tags.first().waitFor();
 const tag=(level,unreported=false)=>page.locator('#fdRows .fd-severity-tag[data-severity="'+level+'"]'+(unreported?'[data-unreported=true]':':not([data-unreported=true])')).first();
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
  await ask('saveAppearance',{appearance:{family,mode}});await page.reload();await tags.first().waitFor();
  const key=family+'-'+mode,stored={};
  for(const [level,unreported] of [['critical',false],['serious',false],['warning',false],['none',false],['none',true]]){
   const t=tag(level,unreported);await t.waitFor();const d=await t.evaluate(read);
   const type=unreported?'unreported':level;
   assert.ok(contrast(d.fg,d.bg)>=4.5,key+' '+type+' text contrast '+contrast(d.fg,d.bg));
   assert.ok(contrast(d.icon,d.bg)>=3,key+' '+type+' icon contrast '+contrast(d.icon,d.bg));
   assert.ok(contrast(d.glyph,d.icon)>=3,key+' '+type+' glyph contrast '+contrast(d.glyph,d.icon));
   assert.deepEqual(d.fg,d.icon,key+' '+type+' semantic text and icon must match');
   if(!unreported){
    if(level==='critical'||level==='serious')assert.ok(d.fg[0]>d.fg[1]&&d.fg[0]>d.fg[2],key+' red severity');
    if(level==='warning')assert.ok(d.fg[0]>d.fg[2]&&d.fg[1]>d.fg[2],key+' amber warning');
    if(level==='none')assert.ok(d.fg[1]>d.fg[0]&&d.fg[1]>d.fg[2],key+' green none');
   }
   assert.equal(d.minBlock,'30px');assert.equal(d.gap,'7px');assert.equal(d.font,'500');assert.equal(d.radius,'5px');
   stored[type]=d;
  }
  assert.deepEqual(stored.critical.fg,stored.serious.fg);
  for(const lev of ['serious','warning','none','unreported']){assert.deepEqual(stored[lev].bg,stored.critical.bg,key+' neutral background');assert.deepEqual(stored[lev].border,stored.critical.border,key+' neutral border');}
  const c=tag('critical');const before=await c.evaluate(read);await c.hover();const hover=await c.evaluate(read);
  assert.notDeepEqual(before.bg,hover.bg,key+' neutral hover surface');assert.deepEqual(before.fg,hover.fg,key+' hover preserves semantic ink');
  assert.ok(contrast(hover.fg,hover.bg)>=4.5,key+' hover contrast');const warn=tag('warning');await warn.hover();const wh=await warn.evaluate(read);assert.deepEqual(hover.bg,wh.bg,key+' neutral hover background');assert.deepEqual(hover.border,wh.border,key+' neutral hover border');
  await page.keyboard.press('Tab');await c.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
  const focus=await c.evaluate(read);assert.equal(focus.outline,'solid',key+' keyboard focus');
  await page.mouse.move(10,10);await c.evaluate(el=>el.blur());
  if(shots)await page.locator('#fdRows').screenshot({path:path.join(shots,key+'-devices.png')});
  await c.click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  const priority=page.locator('.fd-priority-table-card');await priority.waitFor();
  for(const lev of ['critical','serious','warning']){
   const d=await priority.locator('[data-severity="'+lev+'"]').first().evaluate(read);
   assert.deepEqual(d.fg,stored[lev].fg);assert.ok(contrast(d.fg,d.bg)>=4.5,key+' priority '+lev);
  }
  if(shots)await priority.screenshot({path:path.join(shots,key+'-priority.png')});
  await page.getByRole('button',{name:'All Devices',exact:true}).click();await tags.first().waitFor();
 }
 assert.deepEqual(errors,[]);console.log('Severity actual DOM: neutral tag surface and semantic icon/label ink, WCAG text/icon/glyph contrast, hover/focus, dialog behavior and Priority consistency across all 8 appearances.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
