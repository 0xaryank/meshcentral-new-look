#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'), crypto=require('node:crypto'), {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const host=require('../lib/host-theme'), artwork=require('../lib/legacy-artwork'), {setAppearance}=require('../lib/browser-appearance');
const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['charcoal','blue'],light:['ice','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
const expected=crypto.createHash('sha256').update(Buffer.from(artwork.toString().match(/base64,([A-Za-z0-9+/=]+)/)[1],'base64')).digest('hex');
const html=`<div id="masthead"></div><div id="column_l">
<section id=p2><img id=p2AccountImage src="images/user-256.png" width=128 height=128 onclick="window.clicked='account'"><div id=p2meshes><div class="card" onclick="window.clicked='group'"><i class="mi me-1" style="background:url(images/meshicon50.png)"></i>Devices</div><div class="mi" style="background:url(images/meshicon50.png)"></div></div></section>
<section id=p30><picture id=MainUserImage><source srcset="images/webp/user-256.webp" type="image/webp"><img src="images/user-256.png" width=200 height=200></picture><img id=MainUserImageEx src="userimage.ashx?id=demo" width=200 height=200></section>
<section id=p10><table><tr><td>Device</td><td style="width:200px;position:relative"><div class=deviceNotifyLargeDot><i id=p10deviceStar>Starred</i></div><div id=p10deviceBattery>80%</div><a href=# onclick="p10showiconselector()"><img id=MainComputerImage src="images/icons256-1-1.png" width=200 height=200></a><div id=MainComputerState>Connected</div></td></tr></table></section>
<section id=p20><picture id=MainMeshImage><img src="images/mesh-256.png"></picture><button>Group</button></section>
<section id=p51><picture id=MainUserImage><img src="images/group-256.png"></picture><button>Group</button></section>
<section id=p18><div id=p18html><h4><span style="color:var(--bs-primary)">💻</span> Desktop Applications (4)</h4></div></section>
<div id=xxAddAgentModal><table><tr><td id=instructions>Assistant instructions</td><td id=decorative><img src="images/assistant-100.png"></td></tr></table><button>Download</button></div>
<img id=os src="images/windows.png"></div><script>function p10showiconselector(){window.clicked='device'}</script>`;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--single-process','--no-zygote']});const p=await b.newPage({viewport:{width:1440,height:1000}});
 try {await p.setContent(html);
 await p.evaluate(f=>window.pluginHandler={meshcentralnewlook:{styleLegacyArtwork:eval('('+f+')')}},artwork.toString());
 await p.evaluate(f=>eval('('+f+')')(true,false),host.toString());
 for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
  await p.evaluate(({fn,a})=>eval('('+fn+')')(true,a),{fn:setAppearance.toString(),a:{family,mode,background,accent}});
  const v=await p.evaluate(()=>{const $=q=>document.querySelector(q),css=(q,pseudo)=>getComputedStyle($(q),pseudo),b64=css('#p2AccountImage').content.match(/base64,([A-Za-z0-9+/=]+)/)?.[1];return {
   b64,defaultPhoto:css('#p30 picture img').content,custom:css('#MainUserImageEx').content,visible:css('#p30 picture img').visibility,pseudo:css('#p30 picture','::after').display,
   deviceWidth:Math.round($('#p10 a').getBoundingClientRect().width),deviceMask:css('#p10 a','::after').maskImage,deviceImg:css('#MainComputerImage').opacity,status:css('#MainComputerState').display,notify:css('#p10deviceStar').display,battery:css('#p10deviceBattery').display,
   groupMask:css('#p2meshes .mi','::before').maskImage,groupBg:css('#p2meshes .mi').backgroundImage,groupDetail:css('#p20 picture').display,userGroup:css('#p51 picture').display,
   emoji:css('#p18 h4 span').display,heading:$('#p18 h4').innerText,art:css('#decorative').display,instructions:css('#instructions').display,os:css('#os').content
  }});
  assert.equal(crypto.createHash('sha256').update(Buffer.from(v.b64,'base64')).digest('hex'),expected, family+' '+mode+' exact uploaded avatar');
  assert.match(v.defaultPhoto,/base64,/);assert.equal(v.custom,'normal');assert.equal(v.visible,'visible');assert.equal(v.pseudo,'none');
  assert.ok(v.deviceWidth>=40&&v.deviceWidth<=50);assert.match(v.deviceMask,/svg/);assert.equal(v.deviceImg,'0');assert.notEqual(v.status,'none');assert.notEqual(v.notify,'none');assert.notEqual(v.battery,'none');
  assert.match(v.groupMask,/svg/);assert.equal(v.groupBg,'none');assert.equal(v.groupDetail,'none');assert.equal(v.userGroup,'none');
  assert.equal(v.emoji,'none');assert.match(v.heading,/Desktop Applications/);assert.equal(v.art,'none');assert.notEqual(v.instructions,'none');assert.equal(v.os,'normal');
 }
 await p.evaluate(()=>document.querySelector('#p2AccountImage').src='userimage.ashx?rnd=demo');
 assert.equal(await p.locator('#p2AccountImage').evaluate(el=>getComputedStyle(el).content),'normal');
 await p.locator('#p10 a').click();assert.equal(await p.evaluate(()=>window.clicked),'device');await p.locator('#p2meshes .card').click();assert.equal(await p.evaluate(()=>window.clicked),'group');
 await p.evaluate(f=>eval('('+f+')')(false,false),host.toString());
 assert.equal(await p.locator('#MeshCentralNewLookLegacyArtwork').count(),0);assert.equal(await p.locator('#MainComputerImage').evaluate(el=>getComputedStyle(el).opacity),'1');
 assert.notEqual(await p.locator('#p18 h4 span').evaluate(el=>getComputedStyle(el).display),'none');
 console.log('PASS all 8 appearances, exact supplied bitmap, custom avatar, native click/status, group cards, desktop heading, assistant art, OS preservation, rollback');
 }finally{await b.close();}
})().catch(e=>{console.error(e.message);process.exit(1)});
