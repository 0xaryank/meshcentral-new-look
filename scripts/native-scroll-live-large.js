'use strict';
// Synthetic isolated MeshCentral only. Requires >=600 demo devices.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const modes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.MCD_BROWSER_EXECUTABLE,args:['--no-sandbox','--single-process','--no-zygote']});
try{const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1320,height:560}});const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('PAGE ERROR',e.stack)});
await p.goto(process.env.MCD_TEST_URL,{timeout:30000});await p.locator('#username').fill(process.env.MCD_TEST_USER);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForFunction(()=>Array.isArray(nodes)&&nodes.length>=600,{},{timeout:40000});await p.waitForTimeout(500);
if(await p.locator('body.mcd-first-look').count()){const f=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));await f.getByRole('button',{name:'Continue',exact:true}).click();await p.waitForFunction(()=>!document.body.classList.contains('mcd-first-look'))}
await p.evaluate(()=>{userInterfaceSelectMenu(1);go(1);onDeviceViewChange(2)});await p.waitForFunction(()=>Q('xdevices').querySelectorAll('tr[name="xxdevice2"]').length>=600,{},{timeout:20000});await p.waitForTimeout(300);
const snapshot=()=>p.evaluate(()=>{let x=Q('xdevices'),v=Q('viewselect').value,rows=[...x.querySelectorAll('[name=xxdevice'+v+']')].filter(r=>r.offsetHeight>0&&r.offsetWidth>0),visible=rows.filter(r=>r.childElementCount),last=rows.at(-1),l=last?.getBoundingClientRect(),r=x.getBoundingClientRect();return{v,count:rows.length,visible:visible.length,empty:rows.length-visible.length,heights:[...new Set(visible.map(x=>x.offsetHeight))],emptyHeights:[...new Set(rows.filter(r=>!r.childElementCount).map(x=>x.offsetHeight))],top:x.scrollTop,max:x.scrollHeight-x.clientHeight,hit:!!last?.childElementCount&&l.top>=r.top-2&&l.bottom<=r.bottom+2,name:last?.textContent.slice(0,100),expected:getNodeFromId(last?.id.substring(3))?.name,optimized:!!x.mcdScrollOptimization,ms:performance.now()-(window.scrollStart||performance.now())}});
let results=[];
for(const [family,pairs] of Object.entries(modes))for(const [mode,[background,accent]] of Object.entries(pairs)){
await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),{family,mode,background,accent});await p.waitForTimeout(100);
for(const index of [0,2]){
await p.locator('#sortselect').selectOption({index});await p.waitForTimeout(250);
await p.evaluate(()=>{Q('xdevices').scrollTop=0;onDevicesScroll()});await p.waitForTimeout(180);let start=await snapshot();
assert.equal(start.count,600);assert.equal(start.optimized,true);assert.ok(start.empty>0);assert.ok(start.heights.every(h=>start.emptyHeights.includes(h))||start.emptyHeights.every(h=>start.heights.includes(h)),'Placeholder height mismatches '+JSON.stringify(start));
await p.evaluate(()=>{let x=Q('xdevices');window.scrollStart=performance.now();x.scrollTop=x.scrollHeight;onDevicesScroll()});
await p.waitForFunction(()=>{let x=Q('xdevices'),last=[...x.querySelectorAll('tr[name="xxdevice2"]')].filter(r=>r.offsetHeight).at(-1);return last?.cells.length>0&&last.getBoundingClientRect().bottom<=x.getBoundingClientRect().bottom+2&&last.getBoundingClientRect().top>=x.getBoundingClientRect().top-2},{},{timeout:1500});
let end=await snapshot();assert.ok(end.hit&&end.name.includes(end.expected));assert.ok(Math.abs(end.top-end.max)<=2,'Not at end '+JSON.stringify(end));await p.waitForTimeout(350);let after=await snapshot();assert.ok(Math.abs(end.top-after.top)<=2,'Scroll jumped '+JSON.stringify({end,after}));console.log(family,mode,index,'600 last row',end.expected,'rendered',Math.round(end.ms),'ms','heights',JSON.stringify(end.heights));results.push({family,mode,index,ms:Math.round(end.ms)});
}
await p.evaluate(()=>onDeviceViewChange(1));await p.waitForTimeout(500);await p.evaluate(()=>{let x=Q('xdevices');window.scrollStart=performance.now();x.scrollTop=x.scrollHeight;onDevicesScroll()});
const hitTile=()=>p.waitForFunction(()=>{let x=Q('xdevices'),last=[...x.querySelectorAll('[name=xxdevice1]')].filter(r=>r.offsetHeight).at(-1);return !!last?.childElementCount&&last.getBoundingClientRect().bottom<=x.getBoundingClientRect().bottom+2&&last.getBoundingClientRect().top>=x.getBoundingClientRect().top-2},{},{timeout:2500});
await hitTile();let tile=await snapshot();assert.ok(tile.count===600&&tile.hit);await p.evaluate(()=>mainUpdate(4));await p.waitForTimeout(1000);await hitTile();let afterTile=await snapshot();assert.equal(afterTile.expected,tile.expected);assert.ok(afterTile.hit&&afterTile.name.includes(afterTile.expected));console.log(family,mode,'Native tiles final device after refresh',tile.expected,'ms',Math.round(tile.ms));
if(family==='default'&&mode==='dark'){
 await p.setViewportSize({width:1400,height:560});await p.waitForTimeout(200);
 const columns=()=>p.evaluate(()=>getComputedStyle(Q('xdevices').querySelector('.mcd-flat-device-grid')).gridTemplateColumns.split(' ').length);
 const before=await columns();await p.locator('#mcdSidebarToggle').click();await p.waitForTimeout(300);const after=await columns();assert.ok(after>before,'Collapsed sidebar should make room for another column');
 await p.evaluate(()=>{Q('xdevices').scrollTop=Q('xdevices').scrollHeight;onDevicesScroll()});await hitTile();
 await p.locator('#mcdSidebarToggle').click();await p.waitForTimeout(200);assert.equal(await columns(),before);
 await p.evaluate(()=>{Q('xdevices').scrollTop=0;onDevicesScroll()});await p.waitForTimeout(200);
 const cb=p.locator('#xdevices [name=xxdevice1] input.DeviceCheckbox').first();await cb.check();assert.equal(await cb.isChecked(),true);await cb.uncheck();
 await p.setViewportSize({width:1320,height:560});
 console.log('PASS responsive column count follows sidebar and native tile checkbox');
}
await p.evaluate(()=>onDeviceViewChange(2));await p.waitForTimeout(300);
}
await p.evaluate(()=>pluginHandler.meshcentralnewlook.styleDeviceList(false));assert.equal(await p.evaluate(()=>!!Q('xdevices').mcdScrollOptimization),false);assert.equal(await p.evaluate(()=>onDevicesScroll.name),'onDevicesScroll');assert.equal(await p.evaluate(()=>onDevicesScrollEx.name),'onDevicesScrollEx');assert.equal(await p.evaluate(()=>devMouseHover.name),'devMouseHover');
console.log('PASS',JSON.stringify({comparisons:results.length,maxMs:Math.max(...results.map(x=>x.ms)),errors:errs}));assert.deepEqual(errs,[]);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
