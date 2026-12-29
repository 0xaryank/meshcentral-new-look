'use strict';
// Real isolated fixture with 600 synthetic devices.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.MCD_BROWSER_EXECUTABLE,args:['--no-sandbox','--single-process','--no-zygote']});
 try{
  const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.MCD_TEST_URL);await p.locator('#username').fill(process.env.MCD_TEST_USER);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForFunction(()=>nodes.length===600);
  await p.evaluate(()=>{userInterfaceSelectMenu(1);go(1);onDeviceViewChange(1);});
  const get=()=>p.evaluate(()=>{
   const list=Q('xdevices'),grids=[...list.querySelectorAll('.mcd-flat-device-grid,[id^=DevxCol]')].filter(g=>g.clientWidth&&g.clientHeight&&g.querySelector(':scope > [name=xxdevice1]'));
   return grids.map(g=>{const css=getComputedStyle(g),r=g.getBoundingClientRect(),rows=[...g.querySelectorAll(':scope > [name=xxdevice1]')].filter(e=>e.offsetWidth&&e.offsetHeight),first=rows[0].getBoundingClientRect(),line=rows.filter(e=>Math.abs(e.getBoundingClientRect().top-first.top)<1).map(e=>e.getBoundingClientRect()),start=r.left+parseFloat(css.borderLeftWidth)+parseFloat(css.paddingLeft),end=r.right-parseFloat(css.borderRightWidth)-parseFloat(css.paddingRight);return {contentWidth:end-start,columns:line.length,items:rows.length,firstGap:line[0].left-start,lastGap:end-line.at(-1).right,widths:line.map(x=>x.width),gaps:line.slice(1).map((x,i)=>x.left-line[i].right),nextRowGap:rows.length>line.length?rows[line.length].getBoundingClientRect().top-first.bottom:null,overflow:g.scrollWidth-g.clientWidth,display:css.display};});
  });
  const check=async(label)=>{
   const grids=await get();assert.ok(grids.length,label+' no tile grids');
   for(const g of grids){const n=Math.max(1,Math.floor((g.contentWidth+8)/308));assert.equal(g.columns,Math.min(n,g.items),label+' '+JSON.stringify(g));assert.ok(g.display==='grid',label+' not grid '+JSON.stringify(g));assert.ok(Math.abs(g.firstGap)<1&&g.overflow<=1,label+' left/overflow '+JSON.stringify(g));if(g.items>=n)assert.ok(Math.abs(g.lastGap)<1,label+' right gap '+JSON.stringify(g));assert.ok(g.widths.every(w=>Math.abs(w-g.widths[0])<1)&&g.gaps.every(w=>Math.abs(w-8)<1),label+' widths/gaps '+JSON.stringify(g));if(g.nextRowGap!==null)assert.ok(Math.abs(g.nextRowGap-13)<1,label+' row gap '+JSON.stringify(g));}
   return grids.map(g=>g.columns);
  };
  for(const [family,mode] of ['default','bento','matrix','form'].flatMap(f=>['dark','light'].map(m=>[f,m]))){
   await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),{family,mode});
   for(const index of [0,2]){
    await p.locator('#sortselect').selectOption({index});await p.waitForTimeout(300);
    for(const width of [1920,1440,1100,800,390]){
      await p.setViewportSize({width,height:800});await p.waitForTimeout(220);
      if(width===390&&!(await p.locator('#xdevices').isVisible())){throw Error('Mobile tiles missing');}
      const cols=await check(family+' '+mode+' sort '+index+' width '+width);
      if(family==='matrix'&&mode==='dark'&&index===0&&[1920,1100,390].includes(width)&&process.env.CAPTURE){await p.screenshot({path:process.env.CAPTURE+'/matrix-tiles-'+width+'.png'});}
      console.log('PASS',family,mode,index,width,cols.join(','));
    }
   }
  }
  await p.setViewportSize({width:1320,height:560});await p.locator('#sortselect').selectOption({index:0});await p.waitForTimeout(350);
  const group=p.locator('#xdevices > .DevSt').first(),handle=group.locator('[id^=DevxColImg]');await handle.click();await p.waitForTimeout(100);assert.equal(await p.locator('#xdevices > [id^=DevxCol]').first().isVisible(),false);await handle.click();await p.waitForTimeout(100);await check('expanded');
  await p.evaluate(()=>{Q('xdevices').scrollTop=Q('xdevices').scrollHeight;onDevicesScroll()});
  const hit=()=>p.waitForFunction(()=>{const x=Q('xdevices'),last=[...x.querySelectorAll('[name=xxdevice1]')].filter(r=>r.offsetHeight).at(-1);return last?.childElementCount&&last.getBoundingClientRect().bottom<=x.getBoundingClientRect().bottom+2&&last.getBoundingClientRect().top>=x.getBoundingClientRect().top-2},{},{timeout:3500});
  await hit();await p.evaluate(()=>mainUpdate(4));await p.waitForTimeout(1000);await hit();
  await p.evaluate(()=>{pluginHandler.meshcentralnewlook.styleDeviceList(false);pluginHandler.meshcentralnewlook.setHostTheme(false)});assert.equal(await p.locator('.mcd-flat-device-grid').count(),0);assert.equal(await p.evaluate(()=>onDevicesScrollEx.name),'onDevicesScrollEx');assert.deepEqual(errors,[]);
  console.log('PASS last device after refresh and native rollback');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
