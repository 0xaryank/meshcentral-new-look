'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const setHostTheme=require('../lib/host-theme'),{setAppearance}=require('../lib/browser-appearance');
const root=process.env.MCD_NATIVE_ROOT||'/tmp/mnl-native-133/node_modules/meshcentral';
const native=fs.readFileSync(path.join(root,'views/default3.handlebars'),'utf8');
const toolbar=native.slice(native.indexOf('<div id="devListToolbarSpan"'),native.indexOf('<div id=kvmListToolbar'));
const style=fs.readFileSync(path.join(root,'public/styles/style-bootstrap.css'),'utf8'),bs=fs.readFileSync(path.join(root,'public/styles/bootstrap.css'),'utf8');
assert(toolbar.includes('p1searchcount')&&toolbar.includes('p1selectedcount'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--single-process','--no-zygote','--disable-gpu']});
 try{const p=await browser.newPage({viewport:{width:1440,height:900}});
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
 await p.setContent('<html><head><style>'+bs+'\n'+style+'</style></head><body><div id=masthead></div><div id=column_l><div id=p1>'+toolbar+'</div></div></div></div></body></html>');
 await p.evaluate(({host,appearance,family,mode})=>{eval('('+host+')')(true,false);eval('('+appearance+')')(true,{family,mode,background:mode==='light'?'white':'black',accent:'#0863DB'});document.querySelector('#devListToolbar').classList.remove('visually-hidden');for(const id of ['p1searchcountspan','p1selectedcountspan'])document.getElementById(id).style.display='';}, {host:setHostTheme.toString(),appearance:setAppearance.toString(),family,mode});
 const result=await p.evaluate(()=>{const q=id=>document.getElementById(id),s=q('p1searchcount'),sel=q('p1selectedcount'),probe=document.createElement('span');probe.style.backgroundColor='var(--mc-accent)';probe.style.color='var(--mc-link)';s.parentNode.append(probe);const accent=getComputedStyle(probe).backgroundColor,ink=getComputedStyle(probe).color,read=e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color,getComputedStyle(e).borderTopWidth,getComputedStyle(e).borderRadius];const actual=read(s),selected=read(sel);s.classList.replace('text-bg-secondary','text-bg-warning');const warning=read(s);return{accent,ink,actual,selected,warning}});
 assert.notEqual(result.actual[0],result.accent);assert.equal(result.actual[1],result.ink);assert.equal(result.actual[2],'1px');assert.equal(result.actual[3],'6px');assert.deepEqual(result.selected,result.actual);assert.notEqual(result.warning[0],result.actual[0]);console.log(family,mode,'PASS');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
