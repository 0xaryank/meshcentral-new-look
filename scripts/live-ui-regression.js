'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
 const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? {channel:process.env.PLAYWRIGHT_CHANNEL,headless:true} : {headless:true});
 const page = await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});
 const errors=[], failures=[];page.on('pageerror',e=>errors.push(e.message));
 const check=async(name,fn)=>{try{await fn();console.log('PASS',name)}catch(e){failures.push(name);console.error('FAIL',name,e.message)}};
 try{
  await page.goto(process.env.MCD_TEST_URL);await page.locator('#username').fill(process.env.MCD_TEST_USER);await page.locator('#password').fill(process.env.MCD_TEST_PASSWORD);await page.locator('#loginButton').click();
  await page.locator('body.meshcentralnewlook-theme').waitFor({timeout:30000});await page.evaluate(()=>pluginHandler.meshcentralnewlook.openDashboard());
  await page.waitForTimeout(1000);const frame=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('meshcentralnewlook'));assert(frame);
  const tab=async name=>{await frame.locator('#fdTabs').getByRole('button',{name,exact:true}).click();await frame.locator('#fdApp[aria-busy=false]').waitFor()};
  await tab('Overview');await frame.locator('#fdLine').waitFor();
  const labels=()=>frame.locator('#fdLine text').evaluateAll(es=>es.filter(e=>e.getAttribute('text-anchor')&&e.getAttribute('y')===String(Math.max(150,e.ownerSVGElement.getBoundingClientRect().height)-6)).map(e=>({x:+e.getAttribute('x'),anchor:e.getAttribute('text-anchor'),left:e.getBBox().x,right:e.getBBox().x+e.getBBox().width,text:e.textContent})));
  const desktop=await labels();assert.equal(desktop.length,5);console.log('DESKTOP',JSON.stringify(desktop.map(({x,anchor})=>({x,anchor}))));
  if(process.env.MCD_SCREEN_DIR)await page.screenshot({path:path.join(process.env.MCD_SCREEN_DIR,'mcd-audit-'+process.env.MCD_STAGE+'-desktop.png')});
  await check('Priority Issues severity opens same details dialog without visiting All Devices',async()=>{const row=frame.locator('.fd-priority-table-card tbody tr').first();const name=(await row.locator('td').first().innerText()).trim();const tag=row.locator('button.fd-severity-tag');assert.equal(await tag.count(),1,'priority tag must be a button');await tag.press('Enter');const d=frame.locator('#fdDialog');await d.waitFor({state:'visible'});assert.match(await d.innerText(),new RegExp('Issues on '+name));assert.match(await d.innerText(),/Recommended action/);await d.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await d.evaluate(e=>e.open),false);assert.equal(await frame.locator('#fdTabs button[aria-pressed=true]').innerText(),'Overview')});
  await check('Mobile chart labels do not overlap',async()=>{for(const width of [390,320]){await page.setViewportSize({width,height:844});await page.waitForTimeout(200);const ranges=await labels();assert(ranges.length>=3);for(let i=1;i<ranges.length;i++)assert(ranges[i].left>=ranges[i-1].right+2,'overlap at '+width+': '+JSON.stringify(ranges));} });
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);if(process.env.MCD_SCREEN_DIR)await page.screenshot({path:path.join(process.env.MCD_SCREEN_DIR,'mcd-audit-'+process.env.MCD_STAGE+'-mobile.png')});
  await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(150);await check('Desktop chart layout unchanged after resizing',async()=>assert.deepEqual((await labels()).map(({x,anchor})=>({x,anchor})),desktop.map(({x,anchor})=>({x,anchor}))));
  await tab('All Devices');
  await check('Warning severity filter works',async()=>{await frame.locator('#fdFilters').click();const select=frame.locator('#fdFilter-severity');assert.equal(await select.locator('option[value=warning]').count(),1,'Warning missing');await select.selectOption('warning');await frame.getByRole('button',{name:'OK',exact:true}).click();const count=await frame.locator('#fdCount').innerText();console.log('Warning result:',count);assert.match(count,/^[1-9]\d* of 12 devices$/);assert((await frame.locator('#fdRows .fd-severity-tag[data-severity=warning]').count())>=4);if(process.env.MCD_SCREEN_DIR)await page.screenshot({path:path.join(process.env.MCD_SCREEN_DIR,'mcd-audit-'+process.env.MCD_STAGE+'-warning.png')});});
  assert.deepEqual(errors,[]);if(failures.length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
