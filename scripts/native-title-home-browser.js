'use strict';
// Real isolated synthetic MeshCentral instance, not production.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const launch=()=>chromium.launch({headless:true,executablePath:process.env.MCD_BROWSER_EXECUTABLE,args:['--no-sandbox','--single-process','--no-zygote']});const b=await launch();
 try{
  const ctx=await b.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const login=async page=>{await page.goto(process.env.MCD_TEST_URL);await page.locator('#username').fill(process.env.MCD_TEST_USER);await page.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await page.locator('#loginButton').click();await page.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await page.waitForFunction(()=>typeof window.__meshcentralNewLookHome==='boolean');};
  const dash=()=>p.waitForFunction(()=>window.xxcurrentView===43&&document.body.classList.contains('meshcentralnewlook-page'));
  const frame=p.frameLocator('#p43iframe'),overview=()=>frame.locator('#fdTabs [data-tab=overview][aria-pressed=true]').waitFor({timeout:20000});
  const title=p.locator('#masthead .title');
  await login(p);await dash();await overview();assert.equal(await p.evaluate(()=>window.__meshcentralNewLookHome),true,'fresh login defaults to dashboard');
  for(const [family,mode] of ['default','bento','matrix','form'].flatMap(f=>['dark','light'].map(m=>[f,m]))){
   await p.evaluate(({family,mode})=>{go(1);pluginHandler.meshcentralnewlook.setAppearance(true,{family,mode})},{family,mode});
   await p.waitForFunction(()=>xxcurrentView===1);await title.click();await dash();await overview();
   await frame.getByRole('button',{name:'Statistics',exact:true}).click();await frame.locator('#fdTabs [data-tab=statistics][aria-pressed=true]').waitFor();await title.click();await overview();
   console.log('PASS',family,mode,'native title from Devices and Statistics to Overview');
  }
  await frame.getByRole('button',{name:'Settings',exact:true}).click();
  const select=frame.getByRole('combobox',{name:'My start page'});await select.waitFor();assert.equal(await select.inputValue(),'dashboard');
  await select.selectOption('devices');await frame.locator('#fdMine').filter({hasText:'Saved'}).waitFor();assert.equal(await p.evaluate(()=>window.__meshcentralNewLookHome),false);
  await title.click();await p.waitForFunction(()=>xxcurrentView===1);
  console.log('PASS My Devices selection applies immediately');
  // Verify persistence in a new authenticated browser context, then restore prior default.
  const b2=await launch();try{const p2=await b2.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});await login(p2);await p2.waitForFunction(()=>xxcurrentView===1&&window.__meshcentralNewLookHome===false);}finally{await b2.close();}
  await p.locator('#LeftMenuMeshCentralNewLook').click();await dash();await frame.getByRole('button',{name:'Settings',exact:true}).click();await select.waitFor();assert.equal(await select.inputValue(),'devices');
  await select.selectOption('dashboard');await frame.locator('#fdMine').filter({hasText:'Saved'}).waitFor();await title.click();await overview();
  // Custom names and keyboard also navigate, with native title restored on disable.
  await p.evaluate(()=>{go(1);pluginHandler.meshcentralnewlook.setAppearance(true,{family:'matrix',mode:'dark',name:'Demo home title'})});
  const brand=p.locator('#mcd-personal-brand');await brand.press('Enter');await dash();await overview();
  await p.evaluate(()=>pluginHandler.meshcentralnewlook.setAppearance(false,{}));assert.equal(await brand.count(),0);assert.equal(await title.getAttribute('data-mcd-home'),null);
  await title.click();await p.waitForFunction(()=>xxcurrentView===1);assert.deepEqual(errors,[]);
  console.log('PASS persisted selection, restoration, custom title, keyboard and native rollback');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
