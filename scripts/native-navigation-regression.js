// Run only against a disposable MeshCentral instance with synthetic data.
// MCD_TEST_URL, MCD_TEST_USER, MCD_TEST_PASSWORD are required.
if (!process.env.MCD_TEST_URL || !process.env.MCD_TEST_USER || !process.env.MCD_TEST_PASSWORD) throw new Error('Test instance URL and test-only credentials required');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');const assert=require('node:assert/strict');(async()=>{const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox','--single-process','--no-zygote']});const results=[];for(const who of [process.env.MCD_TEST_USER]){const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.MCD_TEST_URL);await p.locator('#username').fill(who);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForTimeout(1200);if(await p.locator('body').evaluate(x=>x.classList.contains('mcd-first-look'))){const frame=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));assert(frame);await frame.getByRole('button',{name:'Continue',exact:true}).click();await p.waitForFunction(()=>!document.body.classList.contains('mcd-first-look'));await p.waitForTimeout(500);} 
const state=()=>p.evaluate(()=>{const vis=id=>{let e=document.getElementById(id);return !!e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden'};return {mode:uiMode,sidebar:vis('page_leftbar'),top:vis('MainMenuSpan'),toggle:vis('mcdSidebarToggle'),classes:document.body.className,grid:getComputedStyle(document.querySelector('#container')).gridTemplateColumns}});
for(const width of [1440,973,800,799]){
 await p.setViewportSize({width,height:961});
 for(const mode of [1,2,3]){
   await p.evaluate(mode=>userInterfaceSelectMenu(mode),mode);await p.waitForTimeout(300);
   const actual=await state();console.log(width,mode,actual);
   if(actual.top||!actual.sidebar||width<800)assert.equal(actual.toggle,false,'toggle must be hidden in top or absent sidebar layout');
   else assert.equal(actual.toggle,true,'toggle in actual sidebar');
 }
}
await p.evaluate(()=>userInterfaceSelectMenu(1));await p.setViewportSize({width:1440,height:961});await p.waitForTimeout(200);
await p.locator('#mcdSidebarToggle').click();assert.equal(await p.locator('#mcdSidebarToggle').getAttribute('aria-expanded'),'false');
await p.evaluate(()=>userInterfaceSelectMenu(2));await p.waitForTimeout(200);assert.equal((await state()).toggle,false);
await p.evaluate(()=>userInterfaceSelectMenu(1));await p.waitForTimeout(200);assert.equal(await p.locator('#mcdSidebarToggle').getAttribute('aria-expanded'),'false');
await p.locator('#mcdSidebarToggle').click();
assert.equal(await p.locator('#mcdSidebarToggle').getAttribute('aria-expanded'),'true');
await p.evaluate(()=>{document.querySelector('#userDropdownMenu').style.display='block';document.querySelector('#uiSubmenu').style.display='block'});
for(const action of ['fixed-width','toggle-footer','browser-fullscreen'])assert.equal(await p.locator('#uiSubmenu [data-action="'+action+'"]').isVisible(),false,action);
for(const action of ['left-bar','top-bar'])assert.equal(await p.locator('#uiSubmenu [data-action="'+action+'"]').isVisible(),true,action);
assert.deepEqual(errors,[]);await p.close();}await b.close();console.log('PASS')})().catch(e=>{console.error(e);process.exit(1)})
