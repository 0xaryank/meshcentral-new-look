// Run only with test-only credentials against an isolated synthetic fixture.
if (!process.env.MCD_TEST_URL || !process.env.MCD_TEST_USER || !process.env.MCD_TEST_PASSWORD) throw new Error('Test-only instance and credentials required');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict');(async()=>{const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox','--single-process','--no-zygote']});const results=[];for(const who of [process.env.MCD_TEST_USER]){const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.MCD_TEST_URL);await p.locator('#username').fill(who);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});await p.waitForTimeout(1200);if(await p.locator('body').evaluate(x=>x.classList.contains('mcd-first-look'))){const frame=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));assert(frame);await frame.getByRole('button',{name:'Continue',exact:true}).click();await p.waitForFunction(()=>!document.body.classList.contains('mcd-first-look'));await p.waitForTimeout(500);} 
const layouts=[1,2];const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
await p.setViewportSize({width:1920,height:956});
const metrics=()=>p.evaluate(()=>{const props=e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect();return {visible:!!r.width&&!!r.height&&s.visibility!=='hidden',bg:s.backgroundColor,bi:s.backgroundImage,shadow:s.boxShadow,backdrop:s.backdropFilter,border:s.borderBottomWidth,height:r.height}};let menus=[...document.querySelectorAll('#topbar div[id$="SubMenuSpan"]')].filter(e=>e.getBoundingClientRect().height>0);return {main:props(Q('MainMenuSpan')),top:props(Q('topbar')),menus:menus.map(x=>x.id),page:xxcurrentView}});
const views=[1,2,3,4,5,6,40,41,42,50,52,60,10,11,12,13,16,17,18];
let mismatches=[];
for(const layout of layouts){await p.evaluate(layout=>userInterfaceSelectMenu(layout),layout);
for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
let a={family,mode,background,accent};await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),a);await p.evaluate(()=>go(1));await p.waitForTimeout(100);await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),a);await p.waitForTimeout(100);let reference=await metrics();let rows=[];
for(const id of views){if(id===10){await p.evaluate(()=>gotoDevice(nodes.find(n=>n.osdesc?.includes('Ubuntu'))._id,10))}else await p.evaluate(id=>go(id),id);await p.waitForTimeout(70);await p.evaluate(a=>pluginHandler.meshcentralnewlook.setAppearance(true,a),a);
const state=await metrics();if(state.page!==id)continue;
const delta=['bg','bi','shadow','backdrop','border'].filter(k=>state.main[k]!==reference.main[k]);const topDelta=['bg','bi','shadow','backdrop','border'].filter(k=>state.top[k]!==reference.top[k]);
if(delta.length||topDelta.length)mismatches.push({layout,family,mode,id,menus:state.menus,delta,topDelta});
rows.push({id,menus:state.menus,delta,topDelta});
if(family==='bento'&&mode==='dark'&&layout===2&&id<=6)await p.screenshot({path:(process.env.MCD_SCREEN_DIR||'/tmp')+'/all-pages-after-'+id+'.png',clip:{x:0,y:0,width:1920,height:240}});
}
await p.evaluate(()=>pluginHandler.meshcentralnewlook.openDashboard('overview'));
await p.waitForFunction(()=>document.getElementById('p43iframe')?.contentWindow?.MeshCentralNewLookApp,{},{timeout:30000});
const frame=p.frames().find(f=>f!==p.mainFrame()&&f.url().includes('meshcentralnewlook'));
await frame.waitForFunction(()=>document.getElementById('fdTabs')?.children.length);await frame.evaluate(a=>window.MeshCentralNewLookApp.adoptAppearance({appearance:a}),a);await p.waitForTimeout(150);
const dash=await metrics();for(const key of ['main','top'])for(const prop of ['bg','bi','shadow','backdrop','border'])if(dash[key][prop]!==reference[key][prop])mismatches.push({layout,family,mode,page:'dashboard',key,prop});
console.log(layout,family,mode,rows.length,'native views audited; dashboard included', 'mismatches so far', mismatches.length);
}}
console.log('MISMATCHES',JSON.stringify(mismatches));assert.equal(mismatches.length,0);await p.close();}await b.close();console.log('PASS')})().catch(e=>{console.error(e);process.exit(1)})
