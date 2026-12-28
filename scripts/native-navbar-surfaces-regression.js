// Run only against a disposable MeshCentral instance with test-only credentials.
if (!process.env.MCD_TEST_URL || !process.env.MCD_TEST_USER || !process.env.MCD_TEST_PASSWORD) throw new Error('Isolated test URL and credentials required');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict');(async()=>{const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox','--single-process','--no-zygote']});const results=[];for(const who of [process.env.MCD_TEST_USER]){const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.MCD_TEST_URL);await p.locator('#username').fill(who);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForTimeout(1200);if(await p.locator('body').evaluate(x=>x.classList.contains('mcd-first-look'))){const frame=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));assert(frame);await frame.getByRole('button',{name:'Continue',exact:true}).click();await p.waitForFunction(()=>!document.body.classList.contains('mcd-first-look'));await p.waitForTimeout(500);} 
const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
await p.setViewportSize({width:1920,height:956});
for(const layout of [1,2]){
await p.evaluate(layout=>userInterfaceSelectMenu(layout),layout);
for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
const tag=family+'-'+mode+'-'+layout;
await p.evaluate(()=>pluginHandler.meshcentralnewlook.openDashboard('overview'));await p.locator('body.meshcentralnewlook-page').waitFor({timeout:20000});
await p.waitForFunction(()=>document.getElementById('p43iframe')?.contentWindow?.MeshCentralNewLookApp,{},{timeout:30000});const fp=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));await fp.waitForFunction(()=>window.MeshCentralNewLookApp&&document.getElementById('fdTabs')?.children.length);
await fp.evaluate(a=>window.MeshCentralNewLookApp.adoptAppearance({appearance:a}),{family,mode,background,accent});await p.waitForTimeout(300);
const metrics=()=>p.evaluate(()=>Object.fromEntries(['container','masthead','topbar','MainMenuSpan','page_leftbar','column_l','p43','p43iframe'].map(id=>{let e=document.getElementById(id),s=getComputedStyle(e),r=e.getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height,bg:s.backgroundColor,bi:s.backgroundImage,bl:s.borderLeftWidth,br:s.borderRightWidth,bb:s.borderBottomWidth,shadow:s.boxShadow}]})));
const d=await metrics();await p.screenshot({path:(process.env.MCD_SCREEN_DIR||'/tmp')+'/bg-fixed-'+tag+'-dash.png',clip:{x:0,y:0,width:1920,height:400}});
await p.evaluate(()=>go(1));await p.waitForTimeout(300);const n=await metrics();await p.screenshot({path:(process.env.MCD_SCREEN_DIR||'/tmp')+'/bg-fixed-'+tag+'-devices.png',clip:{x:0,y:0,width:1920,height:400}});
for(const id of ['topbar','MainMenuSpan'])for(const prop of ['bg','bi','bl','br','bb','shadow'])assert.equal(d[id][prop],n[id][prop],tag+' '+id+' '+prop);console.log(tag,'MATCH');
}
}
assert.deepEqual(errors,[]);await p.close();}await b.close();console.log('PASS')})().catch(e=>{console.error(e);process.exit(1)})
