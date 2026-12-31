'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const setHostTheme=require('../lib/host-theme'),{setAppearance}=require('../lib/browser-appearance');
const root=process.env.MCD_NATIVE_ROOT||'/tmp/mnl-native-133/node_modules/meshcentral';
const src=fs.readFileSync(path.join(root,'views/default3.handlebars'),'utf8');
assert(src.includes('pluginUpgradeAvailable')&&src.includes('pluginAction gradTable2'));
const style=fs.readFileSync(path.join(root,'public/styles/style-bootstrap.css'),'utf8'),bs=fs.readFileSync(path.join(root,'public/styles/bootstrap.css'),'utf8');
const row=(id,action,text)=>'<tr class="p42tblRow"><td class="pluginUpgradeAvailable gradTable2">'+text+'</td><td class="pluginAction gradTable2"><select><option value="">--</option>'+action+'</select></td></tr>';
const markup='<html><head><style>'+bs+'\n'+style+'</style></head><body><div id=masthead></div><div id=column_l><div id=p42><table id=p42tbl><tbody>'+row('available','<option value="upgrade">Upgrade</option>','<a id=eligible href="#changelog">1.1.3</a>')+row('incompatible','','<a id=ineligible href="#old">1.1.3</a>')+row('current','','Up to date')+'</tbody></table></div></div></body></html>';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--single-process','--no-zygote','--disable-gpu']});
 try{const p=await browser.newPage({viewport:{width:1440,height:900}});
 for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
  await p.setContent(markup);
  await p.evaluate(({host,appearance,family,mode})=>{eval('('+host+')')(true,false);eval('('+appearance+')')(true,{family,mode,background:mode==='light'?'white':'black',accent:'#0863DB'});},{host:setHostTheme.toString(),appearance:setAppearance.toString(),family,mode});
  await p.mouse.move(1200,800);
  const base=await p.locator('#eligible').evaluate(e=>{const c=getComputedStyle(e);return{bg:c.backgroundColor,border:c.borderTopWidth,color:c.color,radius:c.borderRadius,href:e.getAttribute('href')}});
  const inactive=await p.locator('#ineligible').evaluate(e=>getComputedStyle(e).borderTopWidth);
  assert.equal(base.border,'1px');assert.equal(base.radius,'6px');assert.equal(base.color,mode==='light'?'rgb(36, 83, 157)':'rgb(142, 182, 255)');assert.equal(base.href,'#changelog');assert.notEqual(base.bg,base.color);assert.notEqual(inactive,'1px');
  await p.locator('#eligible').hover();assert.notEqual(await p.locator('#eligible').evaluate(e=>getComputedStyle(e).backgroundColor),base.bg);
  await p.locator('#eligible').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>location.hash),'#changelog');
  console.log(family,mode,'PASS');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
