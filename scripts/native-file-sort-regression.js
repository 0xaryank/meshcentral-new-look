'use strict';
// Uses unmodified MeshCentral native markup/styles in a synthetic browser fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {setAppearance}=require('../lib/browser-appearance');
const setHostTheme=require('../lib/host-theme');
const native=process.env.MCD_NATIVE_ROOT;if(!native)throw Error('Set MCD_NATIVE_ROOT to an installed test copy of MeshCentral');
const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
(async()=>{const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--single-process','--no-zygote']});
try{const p=await b.newPage({viewport:{width:1280,height:720}});
for(const skin of ['default3','default']){
const raw=fs.readFileSync(path.join(native,'views',skin+'.handlebars'),'utf8');
const styles=skin==='default3'?['style-bootstrap.css','bootstrap.css']:['style.css'];
const css=styles.map(n=>fs.readFileSync(path.join(native,'public','styles',n),'utf8')).join('\n');
let parts=[];
for(const id of [5,9,13]){
const start=raw.indexOf('id="p'+id+'toolbar"'),before=raw.lastIndexOf('<table',start),end=raw.indexOf('</table>',start);
assert.ok(start>=0&&before>=0&&end>start,'Native toolbar markup not found '+id);
parts.push('<section id="p'+id+'" style="position:relative;display:block;width:95%;margin-bottom:15px">'+raw.slice(before,end+8).replace(/id="p9subhead" style="display:none"/,'id="p9subhead"').replace(/(id=p9(?:size|sort)dropdown) style="display:none"/g,'$1')+'</section>');
}
await p.setContent('<style>'+css+'</style><div id="masthead"></div><div id="column_l">'+parts.join('')+'</div>');
await p.evaluate(f=>eval('('+f+')')(true,false),setHostTheme.toString());
for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
await p.evaluate(({fn,a})=>eval('('+fn+')')(true,a),{fn:setAppearance.toString(),a:{family,mode,background,accent}});
for(const width of [1280,720]){await p.setViewportSize({width,height:720});
const result=await p.evaluate(()=>[5,9,13].map(id=>{const e=document.getElementById('p'+id+'sortdropdown');if(!e||!e.getBoundingClientRect().width)return null;const row=e.closest('td'),r=row.getBoundingClientRect(),s=e.getBoundingClientRect();return {id,top:s.top-r.top,bottom:r.bottom-s.bottom,left:s.left-r.left,right:r.right-s.right,height:s.height,row:r.height};}).filter(Boolean));
assert.ok(result.some(r=>r.id===5),'My Files select visible');
if(process.env.MCD_SCREEN_DIR&&skin==='default3'&&family==='default'&&width===1280)await p.locator('#p5toolbar').screenshot({path:path.join(process.env.MCD_SCREEN_DIR,'file-sort-'+mode+'.png')});
for(const r of result){assert.ok(r.top>=2&&r.bottom>=2&&r.right>=2&&r.left>=0,skin+' '+family+' '+mode+' '+width+' sort control overlaps row '+JSON.stringify(r))}
}}
await p.evaluate(()=>{const s=document.querySelector('#p5sortdropdown');s.removeAttribute('onchange');s.addEventListener('change',()=>document.body.dataset.sortValue=s.value)});
await p.locator('#p5sortdropdown').selectOption('3');assert.equal(await p.locator('body').getAttribute('data-sort-value'),'3');
await p.evaluate(f=>eval('('+f+')')(false),setHostTheme.toString());assert.equal(await p.locator('#MeshCentralNewLookNativeTheme').count(),0);
}
console.log('PASS: 8 appearances × 2 native layouts × 2 viewport widths, file sort controls contained and functional');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
