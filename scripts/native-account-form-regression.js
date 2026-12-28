'use strict';
// Real MeshCentral default3 native card/row markup and Bootstrap styles, no account needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {setAppearance}=require('../lib/browser-appearance'),setHostTheme=require('../lib/host-theme');
const native=process.env.MCD_NATIVE_ROOT;if(!native)throw Error('Set MCD_NATIVE_ROOT to an installed test copy of MeshCentral');
const themes={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
const raw=fs.readFileSync(path.join(native,'views/default3.handlebars'),'utf8');
const css=['bootstrap.css','style-bootstrap.css'].map(n=>fs.readFileSync(path.join(native,'public/styles',n),'utf8')).join('\n');
const start=raw.indexOf('r += `',raw.indexOf('function updateMeshes()')),end=raw.indexOf('`;',start);
assert.ok(start>=0&&end>start,'Native card markup missing');
const card=raw.slice(start+6,end).replace(/` \+ sortedMeshes\[i\]\._id \+ `/g,'demo').replace(/` \+ EscapeHtml\(sortedMeshes\[i\]\.name\) \+ `/g,'DEMO MacBooks').replace(/` \+ rights \+ `/g,'Full Administrator');
const valueLine=raw.match(/^\s*function addHtmlValue\(t, v, classNames = \[\]\).*$/m)?.[0];assert.ok(valueLine,'Native value renderer missing');
const htmlValue=vm.runInNewContext(valueLine+';addHtmlValue');
const values=[['Description','<span role="button" tabindex="0"><i>None</i> <i class="fa-solid fa-pencil">✎</i></span>'],['Type','Managed using a software agent'],['Creator','<a href="#admin">admin</a>'],['Creation Time','12/27/2026, 12:02:16 AM'],['Features','<span role="button" tabindex="0"><i>None</i> ✎</span>'],['User Consent','<i>None</i>'],['Notifications','<i>None</i>'],['Intel® AMT','No Policy']].map(([k,v])=>htmlValue(k,v)).join('');
const html='<style>'+css+'</style><div id="masthead"></div><div id="column_l"><section id="p2"><div id="p2title"><div class="fs-4 fw-bold">My Account</div></div><div id="p2info" style="overflow-y:auto;height:290px;max-height:290px"><strong>Device Groups</strong><br><br><div id="p2meshes"><div class="row">'+card+card+'</div></div></div></section><section id="p20"><div id=p20info3>'+values+'</div><button class="btn btn-primary">Notes</button></section></div>';
async function run(){
const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--single-process','--no-zygote']});
const p=await b.newPage({viewport:{width:1440,height:900}}), failures=[];
try{
await p.setContent(html);
await p.evaluate(f=>eval('('+f+')')(true,false),setHostTheme.toString());
for(const [family,modes] of Object.entries(themes))for(const [mode,[background,accent]] of Object.entries(modes)){
 await p.evaluate(({fn,a})=>eval('('+fn+')')(true,a),{fn:setAppearance.toString(),a:{family,mode,background,accent}});
 for(const nativeMode of ['dark','light']){
  await p.evaluate(n=>document.documentElement.dataset.bsTheme=n,nativeMode);
  const result=await p.evaluate(()=>{
   const el=document.querySelector('#p2meshes .card'),scroller=document.querySelector('#p2info'),row=document.querySelector('#p20info3 .row'),value=row.lastElementChild;
   const box=el.getBoundingClientRect(),viewport=scroller.getBoundingClientRect(),st=getComputedStyle(el);
   const ink=getComputedStyle(document.body).getPropertyValue('--mcd-ink').trim();
   const probe=document.createElement('span');probe.style.color=ink;document.body.append(probe);const expected=getComputedStyle(probe).color;probe.remove();
   return {gutter:box.left-viewport.left,radius:st.borderRadius,shadow:st.boxShadow,overflowY:getComputedStyle(scroller).overflowY,
    cardLeft:box.left,cardWidth:box.width,expected,value:getComputedStyle(value).color,italic:getComputedStyle(value.querySelector('i')).color,
    link:getComputedStyle(document.querySelector('#p20info3 a')).color,button:getComputedStyle(document.querySelector('#p20 button')).color};
  });
  if(family==='form'&&mode==='light'&&nativeMode==='dark'&&process.env.MCD_SCREEN_DIR)await p.screenshot({path:path.join(process.env.MCD_SCREEN_DIR,'native-account-form-light.png')});
  try {
    assert.equal(result.value,result.expected,'Group property text follows the New Look mode');
    assert.equal(result.italic,result.expected,'Inline value follows group property ink');
    assert.notEqual(result.link,result.expected,'Group creator link retains link accent');
    assert.notEqual(result.button,result.expected,'Group action retains button foreground');
  }catch(e){failures.push(family+' '+mode+' native '+nativeMode+': '+e.message);}
  try {
    assert.equal(result.overflowY,'auto','Account native scrolling stays active');
    if(family==='form'){
     assert.equal(result.radius,'17px','Form card radius preserved');
     assert.match(result.shadow,/8px 8px 17px|9px 9px 19px/,'Existing Form depth preserved');
     assert.ok(result.gutter>=20,'Form shadow is clipped by Account scrollport: '+result.gutter+'px');
    }else assert.ok(result.gutter<5,'Other theme spacing changed: '+result.gutter);
  }catch(e){failures.push(family+' '+mode+' native '+nativeMode+': '+e.message);}
 }
}
assert.deepEqual(failures,[]);
console.log('PASS: Form account card shadow contained and original depth retained; group property text follows New Look across all 8 appearances and both native Bootstrap modes.');
}finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exit(1)});
