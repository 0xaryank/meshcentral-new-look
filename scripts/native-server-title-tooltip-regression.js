'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const {setAppearance}=require('../lib/browser-appearance'),setHostTheme=require('../lib/host-theme');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});try{
 const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.setContent('<style>#masthead .title,#masthead #mcd-personal-brand{display:block;width:100px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#masthead{height:48px}</style><body class="fullscreen"><header id=masthead><div class=masthead-left><div class=masthead-titles-container><span class=title title="Native title">Infrastructure Research Systems Network Management</span></div></div></header><div id=column_l>Outside</div></body>');
 await p.evaluate(({host,appearance})=>{window.host=eval('('+host+')');window.appearance=eval('('+appearance+')');window.host(true,false);window.appearance(true,{family:'form',mode:'light',background:'ice',accent:'blue'});},{host:setHostTheme.toString(),appearance:setAppearance.toString()});
 const t=p.locator('#masthead .title');
 assert.equal(await t.evaluate(e=>e.scrollWidth>e.clientWidth),true);
 async function reveal(el){
  await el.hover();await el.evaluate(e=>{if(!e.classList.contains('mcd-title-scrolling'))throw Error('Inline reveal did not activate')});
  await p.waitForFunction(e=>e.scrollLeft>=e.scrollWidth-e.clientWidth-1,await el.elementHandle(),{timeout:4500});
  assert.equal(await el.evaluate(e=>getComputedStyle(e).textOverflow),'clip');
  assert.equal(await el.getAttribute('title'),await el.innerText(),'Native mouse tooltip must show the complete clipped name');
 }
 await reveal(t);
 await p.locator('#column_l').hover();assert.equal(await t.evaluate(e=>e.scrollLeft),0);assert.equal(await t.evaluate(e=>getComputedStyle(e).textOverflow),'ellipsis');
 await t.evaluate(e=>e.textContent='Mesh');await t.hover();assert.equal(await t.evaluate(e=>e.classList.contains('mcd-title-scrolling')),false,'No animation for a fitting name');
 await p.locator('#column_l').hover();
 await p.evaluate(()=>appearance(true,{family:'form',mode:'light',background:'ice',accent:'blue',name:'Infrastructure Test Environment — Long Display Name'}));
 const custom=p.locator('#mcd-personal-brand');await reveal(custom);
 await p.evaluate(()=>appearance(false,{}));assert.equal(await p.locator('#mcdServerNameTip').count(),0);assert.equal(await t.getAttribute('title'),'Native title');
 console.log('PASS: truncated native/custom server names scroll right inline; with full native mouse tooltip; fitting names and rollback remain clean.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
