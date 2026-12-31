'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { setAppearance } = require('../lib/browser-appearance'), setHostTheme = require('../lib/host-theme');
const native = process.env.MCD_NATIVE_ROOT || '/tmp/newlook-native-test/node_modules/meshcentral';
const source = fs.readFileSync(path.join(native, 'views/default3.handlebars'), 'utf8');
const bs = fs.readFileSync(path.join(native, 'public/styles/bootstrap.css'), 'utf8');
const style = fs.readFileSync(path.join(native, 'public/styles/style-bootstrap.css'), 'utf8');
const bootstrap = fs.readFileSync(path.join(native, 'public/scripts/bootstrap.js'), 'utf8');
const terminal = source.slice(source.indexOf('<div id=p12 style'), source.indexOf('<div id=p13 style'));
const files = source.slice(source.indexOf('<div id=p13 style'), source.indexOf('<div id=p14 style'));
const desktop = source.slice(source.indexOf('<div id=p11 class'), source.indexOf('<div id=p12 style'));
const registry = source.slice(source.indexOf('<div id=p9 style'), source.indexOf('<div id=p11 class'));
const nativeFns = source.slice(source.indexOf('function newContextMenu('), source.indexOf('var contextelement = null;')) +
    source.slice(source.indexOf('function cmconnectfilesaction('), source.indexOf('function cmrfbportaction('));
assert(terminal.includes('connectbutton2d') && files.includes('p13Connectdrop') && desktop.includes('connectbutton1d'));
const fixture = '<html><head><style>'+bs+'\n'+style+'</style><script>'+bootstrap+'</script></head><body class="fullscreen"><div id=container><header id=masthead><span class=title>Test</span></header><aside id=page_leftbar></aside><nav id=topbar></nav><main id=column_l>'+registry+desktop+terminal+files+'</main><footer id=footer></footer></div></body></html>';
const appearances = {
  default: { dark:['black','blue'],light:['white','gray'] },
  bento: { dark:['black','green'],light:['white','blue'] },
  matrix: { dark:['black','blue'],light:['white','gray'] },
  form: { dark:['charcoal','blue'], light:['ice','blue'] }
};
(async() => {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--single-process','--no-zygote','--disable-gpu','--use-gl=angle','--use-angle=swiftshader','--disable-software-rasterizer']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}); page.setDefaultTimeout(6000);
  let count=0;
  try {
    for(const [family,modes] of Object.entries(appearances)) for(const [mode,[background,accent]] of Object.entries(modes)) {
      await page.setContent(fixture,{waitUntil:'domcontentloaded'});
      await page.evaluate(({host,appearance,a,nativeFns})=>{
        document.documentElement.dataset.bsTheme=a.mode;
        document.body.classList.toggle('night',a.mode==='dark');
        document.querySelectorAll('[data-bs-toggle=dropdown]').forEach(el=>new window.bootstrap.Dropdown(el,{popperConfig:cfg=>({...cfg,strategy:'fixed'})}));
        // Only observed calls. Never execute an actual remote action or use an agent/server.
        window.calls=[];
        window.currentNode={agent:{id:4},mtype:2,_id:'node//synthetic',sshport:22,rdpport:3389};
        window.serverinfo={};window.isWindowsNode=n=>n.agent.id<=4;
        window.connectTerminal=(...args)=>calls.push(['terminal',...args.slice(1)]);
        window.connectFiles=(...args)=>calls.push(['files',...args.slice(1)]);
        window.connectDesktop=(...args)=>calls.push(['desktop',...args.slice(1)]);
        window.xxdialogMode=false;
        window.Q=id=>document.getElementById(id);
        window.setModalContent=(_id,_title,html)=>{calls.push(['ssh-dialog']);const d=document.createElement('div');d.id='fixtureModal';d.innerHTML=html;document.body.append(d);};
        window.showModal=()=>{};
        window.eval(nativeFns);
        eval('('+host+')')(true,false);
        eval('('+appearance+')')(true,a);
        for(const id of ['p9Connect','p9Disconnect','p13Disconnect','connectbutton1','connectbutton1d','connectbutton2','connectbutton2d','connectbutton2s','connectbutton2sd','p13Connect','p13Connectdrop','p13Connects','p13Connectsdrop'])Q(id).disabled=false;
        for(const id of ['disconnectbutton1span','disconnectbutton2span','p13Disconnect'])Q(id).style.display='none';
      },{host:setHostTheme.toString(),appearance:setAppearance.toString(),a:{family,mode,background,accent},nativeFns});
      const drain=()=>page.evaluate(()=>window.calls.splice(0));
      const showPage=async(id,nodeId=4)=>{
        await page.evaluate(({id,nodeId})=>{
          ['p9','p11','p12','p13'].forEach(pid=>Q(pid).style.display=pid===id?'':'none');
          window.currentNode.agent.id=nodeId;
        },{id,nodeId});
      };
      const menu=async(id, option, expected, checkPos=true)=>{
        const toggle=page.locator('#'+id), dropdown=toggle.locator('..').locator('.dropdown-menu');
        await toggle.click();
        await dropdown.waitFor({state:'visible'});
        const item=dropdown.getByText(option,{exact:true});
        await item.waitFor({state:'visible'});
        if(checkPos) {
          const anchor=await toggle.boundingBox(), bounds=await dropdown.boundingBox();
          const data=await item.evaluate(el=>{const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {
            clickable:el===hit||el.contains(hit), hit:hit?.outerHTML?.slice(0,200),toolbar:getComputedStyle(el.closest('.areaHead')).backdropFilter,
            button:el.closest('.dropdown-menu').parentElement.querySelector('.dropdown-toggle').id, ancestors:((n)=>{const out=[];while(n){let c=getComputedStyle(n);out.push([n.tagName,n.id,n.className,c.backdropFilter,c.filter,c.transform,c.contain,c.position,c.zIndex,c.overflow]);n=n.parentElement;}return out;})(el)
          };});
          assert(Math.abs((anchor.x+anchor.width/2)-(bounds.x+bounds.width/2))<55 && Math.abs(bounds.y-(anchor.y+anchor.height))<20 && data.clickable,
            family+' '+mode+' '+id+' dropdown must be anchored and clickable '+JSON.stringify({anchor,bounds,...data}));
        }
        await item.click();
        await dropdown.waitFor({state:'hidden'});
        assert.deepEqual(await drain(),expected);
        count++;
      };
      // The exact same Connect/Disconnect palette on all four native consoles.
      const tones=await page.evaluate(()=> {
        const read=id=>{const c=getComputedStyle(Q(id));return [c.backgroundColor,c.backgroundImage,c.color]};
        return {connect:['connectbutton1','connectbutton2','p13Connect','p13Connectdrop','p13Connects','p13Connectsdrop','p9Connect'].map(read),disconnect:['disconnectbutton1','disconnectbutton2','p13Disconnect','p9Disconnect'].map(read),ordinary:read('p13DeleteFileButton')};
      });
      for(const t of tones.connect)assert.deepEqual(t,tones.connect[0]);
      for(const t of tones.disconnect)assert.deepEqual(t,tones.disconnect[0]);
      assert.notDeepEqual(tones.ordinary,tones.connect[0]);
      await showPage('p9');
      await page.evaluate(()=>Q('p9Connect').disabled=true);
      const disabled=await page.locator('#p9Connect').evaluate(e=>({bg:getComputedStyle(e).backgroundColor,ink:getComputedStyle(e).color,disabled:e.disabled}));
      assert.equal(disabled.disabled,true);assert.notEqual(disabled.bg,tones.connect[0][0]);
      await showPage('p11');
      await menu('connectbutton1d','Ask Consent',[['desktop',3,null,8]]);
      await showPage('p12');
      await menu('connectbutton2d','Admin Shell',[['terminal',1,{protocol:1,consent:0}]]);
      await menu('connectbutton2d','Ask Admin PowerShell',[['terminal',1,{protocol:6,consent:16}]]);
      await showPage('p12',5);
      await menu('connectbutton2d','Login Shell',[['terminal',1,{protocol:1,requireLogin:true,consent:0}]]);
      await menu('connectbutton2sd','Alternate Port',[['ssh-dialog']]);
      await page.evaluate(()=>document.querySelector('#fixtureModal').remove());
      await page.locator('#connectbutton2d').click();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#connectbutton2span .dropdown-menu').isVisible(),false);
      assert.deepEqual(await drain(),[]);
      count++;
      // Native disabled state remains untouched.
      await page.locator('#connectbutton2d').evaluate(el=>{el.disabled=true;el.click();});
      assert.equal(await page.locator('#connectbutton2span .dropdown-menu').isVisible(),false);
      assert.deepEqual(await drain(),[]);
      count++;
      await showPage('p13',5);
      await menu('p13Connectdrop','Ask Consent',[['files',1,32]]);
      await menu('p13Connectsdrop','Alternate Port',[['ssh-dialog']]);
      await page.evaluate(()=>document.querySelector('#fixtureModal').remove());
      await page.locator('#p13Connectdrop').evaluate(el=>{el.disabled=true;el.click();});
      assert.equal(await page.locator('#p13Connectspan .dropdown-menu').isVisible(),false);
      assert.deepEqual(await drain(),[]);
      count++;
      console.log(family,mode,'PASS');
    }
    console.log('PASS',count,'native menu assertions (synthetic callbacks only)');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
