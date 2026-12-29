'use strict';
// Real isolated MeshCentral browser: native Terms & Privacy and 404 pages.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {setAppearance}=require('../lib/browser-appearance');
const base=process.env.MCD_TEST_URL||'https://localhost:33443/';
const pack=process.env.MCD_TEST_THEME_PACK==='1';
(async()=>{
 const launch=()=>chromium.launch({headless:true,executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 const errors=[];
 for(const mobile of [false,true]){
  const browser=await launch();try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:mobile?{width:390,height:844}:{width:1440,height:900},...(mobile?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36'}:{})});
   const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
   // Load native page with marker blocked as baseline, preserving all rendered legal text.
   await p.route('**/styles/mcd-login-text.json*',r=>r.fulfill({status:404,body:''}));
   await p.goto(base+'terms');await p.locator('#column_l').waitFor();
   const original=await p.locator('#column_l').evaluate(e=>({text:e.textContent,links:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href'))}));
   await p.unroute('**/styles/mcd-login-text.json*');
   for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
    await p.evaluate(({source,family,mode})=>{const apply=(0,eval)('('+source+')');apply(true,{family,mode});localStorage.setItem('meshcentralnewlook.loginMode.v1',mode);},{source:setAppearance.toString(),family,mode});
    await p.goto(base+'terms');
    await p.locator('body.mcd-native-info[data-mcd-info=terms]').waitFor({timeout:4000});
    assert.equal(await p.locator('body').getAttribute('data-mcd-info-family'),family);
    assert.equal(await p.locator('body').getAttribute('data-mcd-info-mode'),mode);
    assert.deepEqual(await p.locator('#column_l').evaluate(e=>({text:e.textContent,links:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href'))})),original);
    const layout=await p.locator('#column_l').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{w:r.width,l:r.left,r:r.right,viewport:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bg:s.backgroundColor,height:document.documentElement.scrollHeight,font:parseFloat(s.fontSize)}});
    assert.ok(layout.overflow<=1&&layout.w<=940&&layout.l>=0&&layout.r<=layout.viewport+1&&layout.font>=14,JSON.stringify(layout));
    assert.ok(await p.locator('a[href="/"]').first().isVisible());
    await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(80);
    assert.ok(await p.evaluate(()=>window.scrollY>0),'legal text must remain scrollable');
    await p.evaluate(()=>window.scrollTo(0,0));
    if(process.env.CAPTURE&&[ 'matrix','default'].includes(family))await p.screenshot({path:process.env.CAPTURE+'/terms-'+family+'-'+mode+'-'+(mobile?'mobile':'desktop')+'.png'});
    if(family==='matrix'&&!mobile){
      const toggle=p.locator('#mcd-info-mode-toggle');await toggle.click();
      assert.equal(await p.locator('body').getAttribute('data-mcd-info-mode'),mode==='light'?'dark':'light');
      assert.equal(await p.evaluate(()=>localStorage.getItem('meshcentralnewlook.loginMode.v1')),mode,'standalone mode toggle must not overwrite login setting');
    }
    console.log('PASS legal',family,mode,mobile?'mobile':'desktop');
   }
   const response=await p.goto(base+'newlook-nonexistent-preview');
   assert.equal(response.status(),404);
   await p.locator('body.mcd-native-info[data-mcd-info=error]').waitFor({timeout:4000});
   assert.equal(await p.locator('#text1').innerText(),'404');assert.equal(await p.locator('#text3 a').getAttribute('href'),'/');
   if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/404-'+(mobile?'mobile':'desktop')+'.png'});
   // Native message/download templates are rendered in a fixture with inert
   // demo values. No real email verification/reset or download is performed.
   const views=process.env.MCD_NATIVE_VIEWS||'/tmp/newlook-native-test/node_modules/meshcentral/views';
   const native=(name,values)=>fs.readFileSync(views+'/'+name+'.handlebars','utf8').replaceAll('{{min}}','').replace(/\{\{\{([^}]+)\}\}\}/g,(_,key)=>({customCSSTags:'<link rel="stylesheet" href="/styles/custom.css">'+(pack?'<link rel="stylesheet" href="/styles/theme.css">':''),customJSTags:'<script src="/scripts/custom.js"></script>'+(pack?'<script src="/scripts/theme.js"></script>':''),title1:'New Look test',title:'New Look test',domainurl:encodeURIComponent('/'),...values})[key]||'');
   const cases=[
    {path:'newlook-message-preview',type:'message',html:native('message2',{titleid:1,msgid:9}),selector:'#mainMessage',expected:'ERROR: Invalid account check. Go to login page.'},
    {path:'newlook-download-preview',type:'download',html:native('download2',{messageid:1,fileurl:'/demo-test-file.txt',filename:'demo-test-file.txt',filesize:24}),selector:'#filelink',expected:'demo-test-file.txt'}
   ];
   for(const example of cases){
    await p.route(base+example.path,r=>r.fulfill({contentType:'text/html',body:example.html}));
    await p.goto(base+example.path);await p.locator('body.mcd-native-info[data-mcd-info='+example.type+']').waitFor({timeout:4000});
    assert.equal((await p.locator(example.selector).innerText()).trim(),example.expected);
    if(example.type==='download'){assert.equal(await p.locator('#filelink').getAttribute('href'),'/demo-test-file.txt');assert.equal(await p.locator('#fileimagelink').getAttribute('href'),'/demo-test-file.txt');assert.equal(await p.locator('#fileimagelink .mcd-doc-file-icon').count(),1);assert.equal(await p.locator('#fileimage').isVisible(),false);}
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+example.type+'-'+(mobile?'mobile':'desktop')+'.png'});
    console.log('PASS native',example.type,mobile?'mobile':'desktop');
   }
   // Verify fail-open with stale cached assets, then native login does not inherit document styling.
   await p.route('**/styles/mcd-login-text.json*',r=>r.fulfill({status:404,body:''}));
   await p.goto(base+'terms');await p.waitForTimeout(400);assert.equal(await p.locator('body.mcd-native-info').count(),0);
   await p.unroute('**/styles/mcd-login-text.json*');
   await p.goto(base);assert.equal(await p.locator('body.mcd-native-info').count(),0);
   if(pack){
    await p.locator('body.mcd-auth').waitFor();
    assert.equal(await p.locator('html').getAttribute('data-manager-preserved'),'true');
    assert.equal(await p.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--manager-preserved').trim()),'yes');
    assert.equal(await p.locator('#mcd-login-mode-toggle').count(),1);
    const before=await p.locator('body').evaluate(e=>e.classList.contains('mcd-auth-light'));
    await p.locator('#mcd-login-mode-toggle').click();
    assert.equal(await p.locator('body').evaluate(e=>e.classList.contains('mcd-auth-light')),!before);
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/manager-login-'+(mobile?'mobile':'desktop')+'.png'});
    console.log('PASS Manager custom JS/CSS retained; New Look login visible',mobile?'mobile':'desktop');
   }
   if(!mobile&&process.env.MCD_TEST_USER&&process.env.MCD_TEST_PASSWORD){
    await p.locator('body.mcd-auth').waitFor();await p.locator('#username').fill(process.env.MCD_TEST_USER);await p.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await p.locator('#loginButton').click();await p.locator('body.meshcentralnewlook-theme').waitFor({timeout:40000});
    assert.equal(await p.locator('body.mcd-native-info').count(),0);
    const link=p.locator('#termsLinkFooter');await link.waitFor({state:'attached'});
    const termsUrl=await link.evaluate(e=>e.href);
    await p.goto(termsUrl);await p.locator('body.mcd-native-info[data-mcd-info=terms]').waitFor();
    assert.ok((await p.locator('#logoutControl').innerText()).includes('Logout'));
    assert.ok(await p.locator('#logoutControl a').getAttribute('href'));
    assert.ok(await p.locator('#backLink').isVisible());
    console.log('PASS native sign-in and authenticated Terms & Privacy navigation');
   }
  }finally{await browser.close()}
 }
 assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exit(1)});
