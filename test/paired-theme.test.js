'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {createService}=require('../lib/service');
const {fakeServer,windows,admin,session}=require('./helpers');
const {setAppearance}=require('../lib/browser-appearance');
const user={...admin,_id:'user//theme-one',siteadmin:0};
const other={...user,_id:'user//theme-two'};
const profiles={default:{dark:['black','blue'],light:['white','gray']},bento:{dark:['black','green'],light:['white','blue']},matrix:{dark:['black','blue'],light:['white','gray']},form:{dark:['charcoal','blue'],light:['ice','blue']}};
const colors={default:{dark:'#000000',light:'#FFFFFF'},bento:{dark:'#0B0B0D',light:'#EEEEF1'},matrix:{dark:'#080809',light:'#F7F7F5'},form:{dark:'#101012',light:'#E4E8F0'}};
function setup(){const f=fakeServer([windows('w')]);return {f,svc:()=>createService({pluginHandler:f.handler,log(){}}),ask:(s,action,actor=admin,extra={})=>s.handle({pluginaction:action,...extra},session(actor))};}
function expectTheme(result,family,mode){const [background,accent]=profiles[family][mode];assert.deepEqual(result.appearance,{mode,family,background,accent,name:'',logo:''});}
test('all four themes preserve their family through mode switches and service restart',async()=>{
 const {svc,ask}=setup();let s=svc();
 for(const family of Object.keys(profiles)){
  expectTheme(await ask(s,'saveAppearance',user,{appearance:{family,mode:'dark'}}),family,'dark');
  expectTheme(await ask(s,'saveAppearanceMode',user,{mode:'light'}),family,'light');
  s=svc();expectTheme(await ask(s,'settings',user),family,'light');
  expectTheme(await ask(s,'saveAppearanceMode',user,{mode:'dark'}),family,'dark');
 }
 assert.equal((await ask(s,'settings',other)).appearance.background,'black');
 expectTheme(await ask(s,'resetAppearance',user),'default','dark');
});
test('server family defaults apply to inheriting accounts without changing personal choices',async()=>{
 const {svc,ask}=setup(),s=svc();
 await assert.rejects(ask(s,'saveAppearanceDefaults',user,{defaults:{mode:'light',family:'bento'}}),{userError:true});
 expectTheme(await ask(s,'saveAppearance',user,{appearance:{mode:'dark',family:'form'}}),'form','dark');
 await ask(s,'saveAppearanceDefaults',admin,{defaults:{mode:'light',family:'bento'}});
 expectTheme(await ask(s,'settings',other),'bento','light');
 expectTheme(await ask(s,'settings',user),'form','dark');
 expectTheme(await ask(s,'resetAppearance',user),'bento','light');
 expectTheme(await ask(s,'saveAppearanceMode',user,{mode:'dark'}),'bento','dark');
 await assert.rejects(ask(s,'saveAppearance',user,{appearance:{mode:'dark',family:'rosewood'}}),{userError:true});
 await assert.rejects(ask(s,'saveAppearance',user,{appearance:{mode:'dark',family:'bento',background:'charcoal'}}),{userError:true});
});
test('previous independent user palettes are preserved until choosing a family',async()=>{
 const {svc,ask,f}=setup(),s=svc();
 f.docs.set('meshcentralnewlook//theme/user//theme-one/appearance',{mode:'dark',background:'black',accent:'green',profiles:{light:{background:'ice',accent:'olive'}}});
 const original=await ask(s,'settings',user);
 assert.equal(original.appearance.accent,'green');assert.equal(original.appearance.family,undefined);
 const light=await ask(s,'saveAppearanceMode',user,{mode:'light'});
 assert.equal(light.appearance.accent,'olive');assert.equal(light.appearance.background,'ice');
 expectTheme(await ask(s,'saveAppearance',user,{appearance:{family:'form',mode:'light'}}),'form','light');
});
test('paired themes resolve exact palette tokens and remove them on rollback',()=>{
 const values=new Map(),classes=new Set();
 const d={body:{classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}},documentElement:{style:{setProperty(n,v){values.set(n,v)},removeProperty(n){values.delete(n)}},classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}}};
 for(const family of Object.keys(profiles))for(const mode of ['dark','light']){
  const [background,accent]=profiles[family][mode];
  setAppearance(true,{family,mode,background,accent},d);
  assert.equal(values.get('--mcd-canvas'),colors[family][mode]);assert.equal(values.get('--mcd-scheme'),mode);
  assert.equal(classes.has('mcd-light'),mode==='light');assert.match(values.get('--mcd-card-top'),/^#[0-9a-f]{8}$/i);
 }
 setAppearance(false,{},d);assert.equal(values.size,0);assert.equal(classes.has('mcd-light'),false);
});

test('family interaction accent and focus match its own visual identity',()=>{
  const expected={bento:{dark:['#C6F65E','#C6F65E'],light:['#42654D','#42654D']},matrix:{dark:['#F0F0F0','#F0F0F0'],light:['#396B70','#396B70']},form:{dark:['#91A4FF','#A9B9FF'],light:['#485D99','#485D99']}};
  const values=new Map(),classes=new Set();
  const d={body:{classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}},documentElement:{style:{setProperty(n,v){values.set(n,v)},removeProperty(n){values.delete(n)}},classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}}};
  for(const family of Object.keys(expected))for(const mode of ['dark','light']){
      const [background,accent]=profiles[family][mode];setAppearance(true,{family,mode,background,accent},d);
      const [action,focus]=expected[family][mode];assert.equal(values.get('--mcd-accent'),action, family+' '+mode+' action');assert.equal(values.get('--mcd-focus'),focus,family+' '+mode+' focus/link');
  }
});
