'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {setAppearance}=require('../lib/browser-appearance'),setHostTheme=require('../lib/host-theme');
const native=process.env.MCD_NATIVE_ROOT||'/tmp/newlook-native-test/node_modules/meshcentral';
const bs=fs.readFileSync(path.join(native,'public/styles/bootstrap.css'),'utf8');
const style=fs.readFileSync(path.join(native,'public/styles/style-bootstrap.css'),'utf8');
const source=fs.readFileSync(path.join(native,'views/default3.handlebars'),'utf8');
const script=fs.readFileSync(path.join(native,'public/scripts/bootstrap.js'),'utf8');
const toolbar=source.slice(source.indexOf('<div id=deskarea1 '),source.indexOf('<div id=deskarea3x>'));
assert(toolbar.includes('connectbutton1rd'));
const tabs=source.slice(source.indexOf('<div id=MainSubMenuSpan'),source.indexOf('<div id=MeshSubMenuSpan'));
const deskTools=source.slice(source.indexOf('<div id=DeskTools>'),source.indexOf('<div id=p11DeskConsoleMsg'));
const layout='<body class="fullscreen night"><div id="container"><header id="masthead"><div class="masthead-left"><span class="title">Test</span></div><div id="userDropdown"><div id="userDropdownButton">Demo user</div></div></header><aside id="page_leftbar"></aside><nav id="topbar">'+tabs+'</nav><main id=column_l><div id=p11><div id=p11title><h1>Desktop – Demo</h1></div><div id=deskarea0>'+toolbar+'<div id=deskarea3x style="height:310px"><div id=DeskParent><canvas id=Desk></canvas></div>'+deskTools+'</div><div id=deskarea4></div></div></div><div id=p1 hidden><div id=devListToolbarViewIcons><span id=devViewButton3 class=viewSelectorSel>Grid</span></div><select id=sizeselect><option>Small</option><option selected>Medium</option><option>Large</option></select><div id=xdevices><div id=DevxCol1><div id=devs style="display:inline-block;position:relative;margin:1px;background-color:lightgray;border-radius:5px"><div tabindex=0 style="padding:3px;cursor:pointer">DEMO-01</div><span></span><div id=xkvmid_a><div id=skvmid_a tabindex=0 style="position:absolute;color:white;left:5px;top:27px;z-index:10">Disconnected</div><canvas id=kvmid_a style="width:302px;height:169px;background-color:black"></canvas></div></div><div id=devs style="display:inline-block;position:relative;margin:1px;background-color:lightgray;border-radius:5px"><div tabindex=0 style="padding:3px;cursor:pointer">DEMO-02</div><span></span><div id=xkvmid_b><div id=skvmid_b tabindex=0 style="position:absolute;color:white;left:5px;top:27px;z-index:10">Disconnected</div><canvas id=kvmid_b style="width:302px;height:169px;background-color:black"></canvas></div></div><div id=devs style="display:inline-block;position:relative;margin:1px;background-color:lightgray;border-radius:5px"><div tabindex=0 style="padding:3px;cursor:pointer">DEMO-03</div><span></span><div id=xkvmid_c><div id=skvmid_c tabindex=0 style="position:absolute;color:white;left:5px;top:27px;z-index:10">Disconnected</div><canvas id=kvmid_c style="width:302px;height:169px;background-color:black"></canvas></div></div></div></div></div></main><footer id=footer></footer><div class="modal fade" id=xxAddAgentModal tabindex=-1><div class="modal-dialog modal-dialog-centered" id=xxAddAgentModalConf><div class=modal-content><div class=modal-header>Plugin Action</div><div class=modal-body>Demo action</div><div class=modal-footer><button class="btn btn-secondary">Cancel</button><button class="btn btn-primary" id=idx_dlgOkButton>OK</button></div></div></div></div></div></body>';
const fixture='<html data-bs-theme="dark"><head><style>'+bs+'\n'+style+'</style><script>'+script+'</script></head>'+layout+'</html>';
const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
async function contrastInfo(locator){return await locator.evaluate(el=>{const s=getComputedStyle(el), c=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=v=>{c.clearRect(0,0,1,1);c.fillStyle=v;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data].slice(0,3);}, lum=a=>a.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0), color=rgb(s.color), bg=rgb(s.backgroundColor);return {color,bg,ratio:(Math.max(lum(color),lum(bg))+.05)/(Math.min(lum(color),lum(bg))+.05),opacity:s.opacity,background:s.backgroundImage};})}
async function dropdown(p,id){
 const toggle=p.locator('#'+id);await toggle.click();const menu=toggle.locator('..').locator('.dropdown-menu');await menu.waitFor({state:'visible'});const item=menu.locator('.dropdown-item').first();await p.waitForTimeout(120);const anchor=await toggle.boundingBox(),menuBox=await menu.boundingBox();assert(Math.abs((anchor.x+anchor.width/2)-(menuBox.x+menuBox.width/2))<55&&Math.abs(menuBox.y-(anchor.y+anchor.height))<20,`${id} menu detached: ${JSON.stringify({anchor,menuBox})}`);
 return await item.evaluate(e=>{let r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2), style=getComputedStyle(e), m=getComputedStyle(e.closest('.dropdown-menu'));return {hit:hit?.outerHTML?.slice(0,100),clickable:hit===e||e.contains(hit),color:style.color,background:m.backgroundColor,display:m.display,rect:{x:r.x,y:r.y,width:r.width,height:r.height}};});
}
if(process.env.MCD_FIXTURE_ONLY==='1'){
 const base=fixture.replace('</body>', '<script>const themes='+JSON.stringify(themes)+'; const t=new URLSearchParams(location.search); const family=t.get("family")||"matrix",mode=t.get("mode")||"dark",a={family,mode,background:themes[family][mode][0],accent:themes[family][mode][1]}; document.documentElement.dataset.bsTheme=mode;document.body.classList.toggle("night",mode==="dark");document.querySelector("#MainSubMenuSpan").style.display="block";document.querySelector("#disconnectbutton1span").style.display="none";document.querySelectorAll("[data-bs-toggle=dropdown]").forEach(el=>new bootstrap.Dropdown(el,{popperConfig:cfg=>{cfg.strategy="fixed";return cfg;}}));('+setHostTheme.toString()+')(true,false);('+setAppearance.toString()+')(true,a);</script></body>');
 const out=process.env.MCD_FIXTURE_DIR||'/tmp/newlook-console-fixture';
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'index.html'),base);
 console.log(out);process.exit(0);
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});try{
 const p=await b.newPage({viewport:{width:1440,height:900}});for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
 await p.setContent(fixture);await p.evaluate(({host,appearance,a})=>{document.documentElement.dataset.bsTheme=a.mode;document.body.classList.toggle('night',a.mode==='dark');document.querySelector('#MainSubMenuSpan').style.display='block';document.querySelector('#disconnectbutton1span').style.display='none';document.querySelector('#connectbutton1').disabled=false;document.querySelector('#connectbutton1r').disabled=false;document.querySelectorAll('[data-bs-toggle="dropdown"]').forEach(el=>new bootstrap.Dropdown(el,{popperConfig:cfg=>{cfg.strategy='fixed';return cfg;}}));eval('('+host+')')(true,false);eval('('+appearance+')')(true,a);},{host:setHostTheme.toString(),appearance:setAppearance.toString(),a:{family,mode,background,accent}});
 const results={};for(const id of ['connectbutton1d','connectbutton1rd']){const d=await dropdown(p,id);results[id]=d;await p.locator('#'+id).click();}
 await p.evaluate(()=>{document.querySelector('#disconnectbutton1span').style.display='';document.querySelector('#connectbutton1span').style.display='none';});
 results.disconnect=await dropdown(p,'diconnectbutton1d');await p.locator('#diconnectbutton1d').click();
 results.connectColor=await contrastInfo(p.locator('#connectbutton1'));results.disconnectColor=await contrastInfo(p.locator('#disconnectbutton1'));
 await p.evaluate(()=>{document.querySelector('#deskToolsTopTabProcess').style.color='black';document.querySelector('#deskToolsTopTabService').style.color='gray';});
 results.process=await contrastInfo(p.locator('#deskToolsTopTabProcess'));results.processBg=await p.locator('#DeskTools').evaluate(e=>getComputedStyle(e).backgroundColor);
 await p.evaluate(()=>new bootstrap.Modal(document.getElementById('xxAddAgentModal'),{animation:false}).show());
 await p.locator('#xxAddAgentModal.show').waitFor();await p.waitForTimeout(350);results.ok=await contrastInfo(p.locator('#idx_dlgOkButton'));
 await p.locator('#idx_dlgOkButton').evaluate(e=>e.disabled=true);await p.waitForTimeout(300);results.okDisabled=await contrastInfo(p.locator('#idx_dlgOkButton'));
 const r=await p.locator('#xxAddAgentModalConf').boundingBox();results.modalCenter={x:r.x+r.width/2,y:r.y+r.height/2};
 if(process.env.PROBE==='1'){console.log(family,mode,JSON.stringify(results));continue;}
 for(const id of ['connectbutton1d','connectbutton1rd','disconnect']) assert(results[id].clickable, family+' '+mode+' '+id+': '+JSON.stringify(results[id]));
 assert(results.ok.ratio>=4.5,family+' '+mode+' enabled ok: '+JSON.stringify(results.ok));
 assert(results.okDisabled.ratio>=4.5,family+' '+mode+' disabled ok: '+JSON.stringify(results.okDisabled));
 assert.equal(results.okDisabled.opacity,'1');
 assert(results.connectColor.ratio>=4.5,family+' '+mode+' Connect contrast');
 assert(results.disconnectColor.ratio>=4.5,family+' '+mode+' Disconnect contrast');
 assert.deepEqual(results.connectColor.bg,mode==='dark'?[121,184,117]:[21,94,14],family+' '+mode+' Connect solid fill');
 assert.deepEqual(results.disconnectColor.bg,mode==='dark'?[219,137,123]:[154,34,11],family+' '+mode+' Disconnect solid fill');
 assert.notDeepEqual(results.connectColor.bg,results.disconnectColor.bg);
 assert.match(results.connectColor.background,/linear-gradient/);assert.match(results.disconnectColor.background,/linear-gradient/);
 assert(results.process.ratio>=4.5,family+' '+mode+' process tab contrast');
 assert(Math.abs(results.modalCenter.x-720)<2,family+' '+mode+' native modal not centered');
 await p.evaluate(()=>{bootstrap.Modal.getInstance(document.getElementById('xxAddAgentModal')).hide();});await p.locator('#xxAddAgentModal').waitFor({state:'hidden'});
 const hoverTab=p.locator('#MainDev'); await hoverTab.hover();const hoverRadius=await hoverTab.evaluate(e=>getComputedStyle(e).borderRadius);
 const selectedTab=p.locator('#MainDevDesktop');await selectedTab.evaluate(e=>e.classList.add('style3sel'));const selectedRadius=await selectedTab.evaluate(e=>getComputedStyle(e).borderRadius);assert.equal(hoverRadius,selectedRadius, family+' '+mode+' native tab shapes');
 await p.evaluate(()=>{document.getElementById('p11').hidden=true;document.getElementById('p1').hidden=false;});
 const grid=await p.locator('#DevxCol1').evaluate(el=>{const r=[...el.querySelectorAll(':scope > #devs')].map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,header:getComputedStyle(e.firstElementChild).backgroundColor,canvas:e.querySelector('canvas').getBoundingClientRect().width}});return {display:getComputedStyle(el).display, gap:getComputedStyle(el).gap,rows:r}});
 assert.equal(grid.display,'grid');assert.equal(grid.gap,'10px');assert.equal(grid.rows.length,3);assert(grid.rows.every(x=>x.width>0&&x.canvas>0&&x.header!=='rgb(211, 211, 211)'));
 assert(Math.abs(grid.rows[0].width-grid.rows[1].width)<1);
 if(family==='matrix'){const m=await p.evaluate(()=>({canvas:getComputedStyle(document.getElementById('container')).backgroundImage,mast:getComputedStyle(document.getElementById('masthead')).backgroundColor,col:getComputedStyle(document.getElementById('column_l')).backgroundImage}));assert(m.canvas.includes('radial-gradient'));assert.equal(m.mast,'rgba(0, 0, 0, 0)');assert.equal(m.col,'none');}
 console.log(family,mode,'PASS');
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
