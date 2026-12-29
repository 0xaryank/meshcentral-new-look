'use strict';
// Actual native MeshCentral fixture. Compare desktop styles to previous build.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const original=fs.readFileSync(process.env.PREV_HOST_THEME,'utf8').split('style.textContent = `')[1].split('`;')[0];
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.MCD_BROWSER_EXECUTABLE,args:['--no-sandbox','--single-process','--no-zygote']});
 try{
  const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.MCD_TEST_URL);await p.locator('#username').fill(process.env.MCD_TEST_USER);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForFunction(()=>nodes.length===600);
  await p.evaluate(()=>{userInterfaceSelectMenu(1);go(1);onDeviceViewChange(1);});
  const current=await p.locator('#MeshCentralNewLookNativeTheme').textContent(),css=async s=>p.evaluate(s=>document.getElementById('MeshCentralNewLookNativeTheme').textContent=s,s);
  // Include known third-party IDs, with native permission-hidden state unchanged.
  await p.evaluate(()=>{const nav=Q('page_leftbar').querySelector('nav');for(const id of ['EndpointSecurity','Inventory','ScriptTask','HiddenFixture']){const a=document.createElement('a');a.className='nav-link';a.id='LeftMenu'+id;a.title=id;a.innerHTML='<i class="fa-solid fa-server"></i>';if(id==='HiddenFixture')a.style.display='none';nav.append(a)}});
  const snapshot=()=>p.evaluate(()=>{
    const rail=Q('page_leftbar'),rr=rail.getBoundingClientRect(),css=getComputedStyle(rail),items=[...rail.querySelectorAll('nav>.nav-link')].filter(a=>a.getClientRects().length);
    return {width:rr.width,background:css.backgroundColor,items:items.map(a=>{const c=getComputedStyle(a),r=a.getBoundingClientRect(),before=getComputedStyle(a,'::before'),after=getComputedStyle(a,'::after');return {id:a.id,x:r.left-rr.left,w:r.width,h:r.height,color:c.color,bg:c.backgroundColor,radius:c.borderRadius,outline:c.outlineStyle,shadow:c.boxShadow,mask:before.maskImage,iconWidth:before.width,label:after.content,child:a.querySelector('svg,i')?getComputedStyle(a.querySelector('svg,i')).display:null,active:a.matches('.active,.lbbuttonsel,.lbbuttonsel2,[aria-current=page]')};})};
  });
  for(const [family,mode] of ['default','bento','matrix','form'].flatMap(f=>['dark','light'].map(m=>[f,m]))){
   await p.setViewportSize({width:1440,height:800});await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),{family,mode});await p.waitForTimeout(150);
   await css(original);const before=await snapshot();await css(current);const after=await snapshot();assert.deepEqual(after,before,family+' '+mode+' desktop changed');
   await p.setViewportSize({width:390,height:800});await p.waitForTimeout(250);
   await css(original);const oldCompact=await snapshot();await css(current);const compact=await snapshot();
   assert.equal(compact.width,oldCompact.width,'compact rail must retain native width');
   assert.ok(compact.items.length>=9,JSON.stringify(compact));for(const item of compact.items){assert.ok(item.w<=compact.width&&item.x>=0&&item.x+item.w<=compact.width&&item.h>=44,JSON.stringify(item));assert.notEqual(item.mask,'none',item.id);assert.equal(item.iconWidth,'20px');assert.equal(item.child,'none');}
   assert.equal(await p.locator('#LeftMenuHiddenFixture').isVisible(),false);
   const selected=compact.items.find(a=>a.id==='LeftMenuMyDevices');assert.ok(selected.active);
   assert.equal(selected.radius,family==='matrix'?'4px':family==='default'?'7px':'8px');if(family==='matrix')assert.equal(selected.outline,'dashed');
   if(process.env.CAPTURE&&family==='matrix')await p.screenshot({path:process.env.CAPTURE+'/matrix-mobile-'+mode+'.png'});
   await p.locator('#LeftMenuMyAccount').click();await p.waitForFunction(()=>xxcurrentView===2);
   await p.locator('#LeftMenuMyDevices').click();await p.waitForFunction(()=>xxcurrentView===1);
   console.log('PASS',family,mode,'desktop identical, compact rail',compact.width,'px and',compact.items.length,'items, native tabs clickable');
  }
  await p.evaluate(()=>{userInterfaceSelectMenu(2)});await p.waitForTimeout(150);assert.equal(await p.locator('#page_leftbar').isVisible(),false,'top-navigation choice stays hidden');
  await p.evaluate(()=>{userInterfaceSelectMenu(1);pluginHandler.meshcentralnewlook.setHostTheme(false)});
  assert.equal(await p.locator('#MeshCentralNewLookNativeTheme').count(),0);assert.equal(await p.locator('#LeftMenuMyDevices').evaluate(e=>getComputedStyle(e,'::before').maskImage),'none');assert.deepEqual(errors,[]);
  console.log('PASS hidden top navigation and native rollback');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
