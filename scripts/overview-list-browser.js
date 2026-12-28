'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createService}=require('../lib/service'),{fakeServer,windows,linux,mac,admin,session,DAY}=require('../test/helpers');
const {setAppearance,osIcon}=require('../lib/browser-appearance');
const fixtures=[...Array.from({length:7},(_,i)=>windows('MRS-DEMO-LAP-'+String(i+1).padStart(3,'0'))),linux('DEMO-LINUX'),mac('DEMO-MAC')];
fixtures[0].node.lastbootuptime=Date.now()-45*DAY;
fixtures[0].node.firstconnect=Date.now()-DAY;
fixtures[0].info.hardware.windows.volumes.C.sizeremaining=10e9;
fixtures[1].info.hardware.windows.volumes.C.sizeremaining=25e9;
fixtures[2].info.hardware.windows.osinfo.BuildRevision='10.0.26200.9200';
fixtures[3].info.hardware.windows.osinfo.BuildRevision='10.0.26200.9800';
const agents={[fixtures[0].node._id]:{sessions:{terminal:{demo:1},battery:{level:20,state:'dc'}}},[fixtures[1].node._id]:{sessions:{kvm:{demo:1}}}};
let canList=true;
const f=fakeServer(fixtures,{agents,permission:(u,key)=>key==='view_overview'||key==='view_statistics'||(key==='view_devices'&&canList)});
const s=createService({pluginHandler:f.handler,log(){}}),user={...admin,_id:'user//list-browser',siteadmin:0};
const ask=(action,extra={})=>s.handle({pluginaction:action,...extra},session(user));
const setup=`<script>window.pluginHandler={meshcentralnewlook:{setAppearance:${setAppearance.toString()},osIcon:${osIcon.toString()}}};window.getNodeFromId=id=>({id});window.gotoDevice=id=>document.body.dataset.openedDevice=id;window.meshserver={State:2,send(m){window.fixtureRequest(m).then(result=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:true,result}),error=>window.MeshCentralNewLookApp.receive({requestId:m.requestId,ok:false,error:String(error)}));}};</script>`;
const html=fs.readFileSync(path.join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8').replace('{{{boot}}}','{}').replace('<script id="fdBoot"',setup+'<script id="fdBoot"');
(async()=>{
 const captureDir=process.argv[2];if(captureDir)fs.mkdirSync(captureDir,{recursive:true});
 await ask('deferAppearanceSetup');
 await ask('saveOverviewCards',{cards:['makers']});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--single-process','--no-zygote']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.exposeFunction('fixtureRequest',m=>ask(m.pluginaction,m));
  await page.addInitScript(()=>sessionStorage.setItem('meshcentralnewlook.tab','settings'));
  await page.route('http://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://fixture.invalid/');
  const select=id=>page.locator('[data-design-id="'+id+'"]'),size=id=>page.locator('[data-size-id="'+id+'"]'),tab=name=>page.getByRole('button',{name,exact:true}).click();
  await select('makers').waitFor();assert.equal(await select('makers').locator('option[value=list]').count(),0);
  for(const [id,name,sz] of [['deviceActivity','Device activity','small'],['patch','Windows patch level','medium'],['disk','System drive free space','medium'],['uptime','Uptime','large']]){
    const toggle=page.getByRole('switch',{name,exact:true});
    await toggle.scrollIntoViewIfNeeded();await toggle.focus();const before=await toggle.boundingBox();
    await page.keyboard.press('Space');await select(id).waitFor();
    const after=await toggle.boundingBox();assert.ok(Math.abs(after.y-before.y)<1.5&&after.x===before.x,name);
    await select(id).selectOption('list');await size(id).selectOption(sz);
  }
  await page.getByRole('button',{name:'Save dashboard cards',exact:true}).click();
  await page.locator('#fdExtraCardsStatus').filter({hasText:/^Saved$/}).waitFor();
  if(captureDir)await page.locator('.fd-card-picker').screenshot({path:path.join(captureDir,'settings-list-options.png')});
  await tab('Overview');const cards=page.locator('[data-overview-design=list]');await cards.first().waitFor();assert.equal(await cards.count(),4);
  const disk=page.locator('[data-overview-chart=disk]');
  assert.equal(await disk.locator('tbody tr').count(),5);assert.match(await disk.innerText(),/Showing 5 of 9 matching devices/);
  assert.match(await disk.locator('tbody tr').first().innerText(),/2% free/);
  assert.ok(await disk.locator('.mcd-os-icon').count()>0);
  await disk.locator('tbody .fd-link').first().click();
  assert.equal(await page.locator('body').getAttribute('data-opened-device'),fixtures[0].node._id);
  for(const family of ['default','bento','matrix','form'])for(const mode of ['dark','light']){
    await ask('saveAppearance',{appearance:{family,mode}});await page.reload();
    await select('disk').waitFor();assert.equal(await select('disk').inputValue(),'list');
    await tab('Overview');await cards.first().waitFor();
    assert.equal(await cards.count(),4);assert.equal(await page.locator('.fd-chart-design').count(),0);
    assert.ok(await cards.evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)),family+' '+mode+' list overflow');
    if(captureDir)await page.locator('[aria-label="Additional Overview charts"]').screenshot({path:path.join(captureDir,family+'-'+mode+'.png')});
  }
  await page.setViewportSize({width:390,height:844});
  assert.ok(await cards.evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)),'mobile list overflow');
  if(captureDir)await page.locator('[data-overview-chart=deviceActivity]').screenshot({path:path.join(captureDir,'mobile-activity.png')});
  await tab('Statistics');await page.locator('[data-chart-id=disk] .fd-bar').first().waitFor();assert.equal(await page.locator('.fd-overview-device-list').count(),0);
  canList=false;await page.reload();await select('disk').waitFor();
  assert.equal(await select('disk').locator('option[value=list]').isDisabled(),true);
  await tab('Overview');await cards.first().waitFor();
  assert.equal(await cards.locator('tbody tr').count(),0);
  assert.equal(await cards.getByText('Device-list permission is required to view this list.').count(),4);
  assert.deepEqual(errors,[]);
  console.log('List design actual Settings/Overview browser fixture: enabled-only selectors, no jump, scoped table rows and icon/link, five-row limit, 8 themes, mobile wrapping, Statistics unchanged, revoked permissions safe.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
