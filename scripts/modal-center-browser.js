'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const host=require('../lib/host-theme'),frameTheme=require('../lib/plugin-frame-theme'),{setAppearance}=require('../lib/browser-appearance');
const template=fs.readFileSync(path.resolve(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8');
const ownCss=template.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
const shell=pin=>'<!doctype html><style>body{margin:0}#masthead{height:72px}#page_leftbar{position:fixed;top:72px;left:0;width:224px;height:600px}#topbar{margin-left:224px;height:40px}#column_l{margin-left:224px}#p43iframe{border:0;width:900px;height:590px}</style><body class="fullscreen '+(pin==='meshcentralnewlook'?'meshcentralnewlook-page':'')+'"><header id=masthead>Header</header><aside id=page_leftbar>Sidebar</aside><div id=topbar>Plugin tabs</div><main id=column_l><iframe id=p43iframe src="/pluginadmin.ashx?pin='+pin+'"></iframe></main><footer id=footer></footer></body>';
const own='<!doctype html><html class="fd-page"><style>'+ownCss+'</style><body class="fd-page"><div class=fd><button id=open>Open</button><dialog id=fdDialog><button id=close>Close</button><p>Sample device issue</p></dialog></div><script>document.getElementById("open").onclick=()=>document.getElementById("fdDialog").showModal();document.getElementById("close").onclick=()=>document.getElementById("fdDialog").close()</script></body></html>';
const third='<!doctype html><style>.es-modal-backdrop{position:fixed;inset:0;background:#0008;display:grid;place-items:center}.es-modal{background:white;padding:20px;width:420px;height:160px}</style><body><button id=open>Open</button><script>document.getElementById("open").onclick=()=>{const d=document.createElement("div");d.className="es-modal-backdrop";d.innerHTML="<div class=es-modal><button id=close>Close</button></div>";document.body.append(d);d.querySelector("button").onclick=()=>d.remove()}</script></body>';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});try{
const p=await browser.newPage({viewport:{width:1200,height:800}});
await p.route('http://fixture.invalid/**',r=>{const u=new URL(r.request().url());return r.fulfill({contentType:'text/html',body:u.pathname==='/pluginadmin.ashx'?(u.searchParams.get('pin')==='meshcentralnewlook'?own:third):shell(u.searchParams.get('pin'))});});
for(const pin of ['meshcentralnewlook','endpointsecurity']){
 await p.goto('http://fixture.invalid/?pin='+pin);
 await p.evaluate(({h,ft,a})=>{window.host=eval('('+h+')');window.frameTheme=eval('('+ft+')');window.pluginHandler={meshcentralnewlook:{stylePluginFrames:frameTheme}};host(true,false);eval('('+a+')')(true,{family:'matrix',mode:'dark',background:'black',accent:'blue'});},{h:host.toString(),ft:frameTheme.toString(),a:setAppearance.toString()});
 const f=p.frameLocator('#p43iframe');await f.locator('#open').click();
 await p.locator('#mcdDashboardModalShield').waitFor({state:'attached'});
 const d=f.locator(pin==='meshcentralnewlook'?'#fdDialog':'.es-modal');const box=await d.boundingBox();
 assert(Math.abs(box.x+box.width/2-600)<2,JSON.stringify(box));
 assert(Math.abs(box.y+box.height/2-400)<2,JSON.stringify(box));
 assert(await p.evaluate(()=>['masthead','page_leftbar','topbar'].every(id=>document.getElementById(id).inert)));
 await f.locator('#close').click();await p.locator('#mcdDashboardModalShield').waitFor({state:'detached'});
 assert(await p.evaluate(()=>['masthead','page_leftbar','topbar'].every(id=>!document.getElementById(id).inert)));
 assert.equal(await p.locator('#p43iframe').evaluate(el=>el.contentDocument.documentElement.style.getPropertyValue('--mcd-modal-center-x')),'');
 console.log(pin,'full viewport centered and cleanup PASS');
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
