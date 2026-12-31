'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const setHostTheme=require('../lib/host-theme'),{setAppearance}=require('../lib/browser-appearance');
const root=process.env.MCD_NATIVE_ROOT||'/tmp/newlook-native-test/node_modules/meshcentral';
const native=fs.readFileSync(path.join(root,'views/default3.handlebars'),'utf8');
const bs=fs.readFileSync(path.join(root,'public/styles/bootstrap.css'),'utf8'),style=fs.readFileSync(path.join(root,'public/styles/style-bootstrap.css'),'utf8');
const p12=native.slice(native.indexOf('<div id=p12 style'),native.indexOf('<div id=p13 style'));
const p16=native.slice(native.indexOf('<div id=p16 style'),native.indexOf('<div id=p17 style'));
const p18=native.slice(native.indexOf('<div id=p18 style'),native.indexOf('<div id=p19 style'));
const appFn=native.slice(native.indexOf('function displayInstalledApps()'),native.indexOf('function filterInstalledApps()'));
const eventFn=native.slice(native.indexOf('function deviceEventsUpdate()'),native.indexOf("QH('p16events', x);")+ "QH('p16events', x);".length)+'}';
const fixture='<html><head><style>'+bs+'\n'+style+'</style></head><body class="fullscreen"><div id=container><header id=masthead><span class=title>Test</span></header><aside id=page_leftbar></aside><nav id=topbar></nav><main id=column_l>'+p12+p16+p18+'<div id=column_l_bottomgap></div></main><footer id=footer></footer></div></body></html>';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--single-process','--no-zygote','--disable-gpu']});
 const page=await b.newPage({viewport:{width:1440,height:900}});
 try{
 for(const family of ['default','bento','matrix','form']) for(const mode of ['dark','light']){
 await page.setContent(fixture);
 await page.evaluate(({host,appearance,family,mode,appFn,eventFn})=>{
   window.Q=id=>document.getElementById(id);window.QH=(id,html)=>Q(id).innerHTML=html;
   window.EscapeHtml=s=>String(s);window.GetNodeRights=()=>0;window.currentNode={};
   window.installedAppsData={desktop:Array.from({length:40},(_,i)=>({name:'Demo App '+i,version:'1.0',publisher:'Demo',date:'20261231'})),store:Array.from({length:25},(_,i)=>({name:'Demo Store '+i,version:'1.0',publisher:'Demo'}))};window.showStoreApps=true;
   window.currentDeviceEvents=Array.from({length:6},(_,i)=>({time:Date.UTC(2026,11,31-i),msg:'Demo event',etype:'node'}));
   window.printDate=t=>t.toISOString().slice(0,10);window.printTime=()=> '12:00';window.eventsMessageId={};window.userinfo={siteadmin:0};
   eval(appFn+';displayInstalledApps();');eval(eventFn+';deviceEventsUpdate();');
   eval('('+host+')')(true,false);eval('('+appearance+')')(true,{family,mode,background:mode==='light'?'white':'black',accent:'#0863DB'});
   Q('p12warning').style.display=Q('p12warning2').style.display='none';
   Q('termarea3x').style.height='calc(100vh - 70px)';Q('termarea3xdiv').style.height='calc(100vh - 70px)';Q('termarea3x').style.maxWidth='1px';
   Q('p18info').style.height='440px';Q('p18info').style.maxHeight='440px';
 },{host:setHostTheme.toString(),appearance:setAppearance.toString(),family,mode,appFn,eventFn});
 const show=id=>page.evaluate(id=>['p12','p16','p18'].forEach(p=>Q(p).style.display=p===id?'':'none'),id);
 await show('p12');
 for(const viewport of [{width:1440,height:900},{width:1024,height:650},{width:800,height:600}]){
 await page.setViewportSize(viewport);
 const g=await page.evaluate(()=>{const r=e=>e.getBoundingClientRect();const h=r(Q('termTable').querySelector('.areaHead')),f=r(Q('termTable').querySelector('.areaFoot')),t=r(Q('termarea3x')),col=r(Q('column_l'));return {h:h.bottom,fTop:f.top,fBottom:f.bottom,tTop:t.top,tBottom:t.bottom,colBottom:col.bottom,viewport:innerHeight}});
 assert(g.fBottom<=Math.min(g.colBottom,g.viewport)+1 && g.tTop>=g.h-1 && g.tBottom<=g.fTop+1 && g.fBottom>g.fTop,JSON.stringify({family,mode,viewport,g}));
 }
 await page.setViewportSize({width:1440,height:900});await show('p18');
 const sticky=await page.evaluate(()=>{const info=Q('p18info'),table=Q('p18html').querySelector('table'),head=table.querySelector('th'),h=Q('p18html').querySelector('h4');const before=head.getBoundingClientRect().top;info.scrollTop=200;const after=head.getBoundingClientRect().top,top=info.getBoundingClientRect().top+parseFloat(getComputedStyle(info).paddingTop);const probe=document.createElement('span');probe.style.color='var(--mc-accent)';h.append(probe);return {before,after,top,position:getComputedStyle(head).position,line:getComputedStyle(h).borderBottomColor,accent:getComputedStyle(probe).color}});
 assert(sticky.position==='sticky' && Math.abs(sticky.after-sticky.top)<=2 && sticky.before>sticky.after && sticky.line===sticky.accent,JSON.stringify({family,mode,sticky}));
 await show('p16');const events=await page.evaluate(()=>{const q=Q('p16events').querySelector('table'),g=q.querySelector('.g1'),row=q.querySelector('.style10'),head=q.querySelector('.DevSt');return {bg:getComputedStyle(q).backgroundColor,row:getComputedStyle(row).backgroundColor,shadow:getComputedStyle(g).boxShadow,gradient:getComputedStyle(g).backgroundImage,head:getComputedStyle(head).backgroundColor}});assert(events.bg===events.row&&events.shadow==='none'&&events.gradient==='none'&&events.head!==events.row,JSON.stringify({family,mode,events}));
 console.log(family,mode,'PASS Terminal footer, Software sticky/accent, Events palette');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
