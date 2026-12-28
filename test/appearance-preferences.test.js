'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createService}=require('../lib/service');
const {fakeServer,windows,admin,session}=require('./helpers');
const user={...admin,_id:'user//user-one',siteadmin:0};
const second={...user,_id:'user//user-two'};
const light={mode:'light',background:'white',accent:'gray'};
const dark={mode:'dark',background:'black',accent:'blue'};
const defaults={mode:'light',light:{background:'ice',accent:'olive'},dark:{background:'midnight',accent:'purple'}};
function setup(){
  const f=fakeServer([windows('w')]);
  const svc=()=>createService({pluginHandler:f.handler,log(){}});
  const ask=(s,action,actor=admin,extra={})=>s.handle({pluginaction:action,...extra},session(actor));
  return {svc,ask,f};
}
test('default appearance is dark black blue; light default is white gray',async()=>{
  const {svc,ask}=setup(),s=svc();
  const result=await ask(s,'settings',user);
  assert.deepEqual(result.appearance,{...dark,family:'default',name:'',logo:''});
  assert.deepEqual(result.appearanceDefaults,{mode:'dark',light:{background:'white',accent:'gray'},dark:{background:'black',accent:'blue'}});
});
test('administrator defaults apply to inheriting accounts, only admin can save them',async()=>{
  const {svc,ask}=setup(),s=svc();
  await assert.rejects(ask(s,'saveAppearanceDefaults',user,{defaults}),{userError:true});
  await ask(s,'saveAppearanceDefaults',admin,{defaults});
  assert.deepEqual((await ask(s,'start',user)).appearance,{mode:'light',background:'ice',accent:'olive',name:'',logo:''});
  assert.deepEqual((await ask(s,'settings',second)).appearanceDefaults,defaults);
});
test('personal choices survive a new service and remain isolated across accounts; reset inherits defaults',async()=>{
  const {svc,ask}=setup(); let s=svc();
  await ask(s,'saveAppearanceDefaults',admin,{defaults});
  await ask(s,'saveAppearance',user,{appearance:{...light}});
  await ask(s,'saveAppearance',user,{appearance:{mode:'dark',background:'charcoal',accent:'green'}});
  s=svc();
  const r=await ask(s,'settings',user);
  assert.deepEqual(r.appearance,{mode:'dark',background:'charcoal',accent:'green',name:'',logo:''});
  assert.deepEqual(r.appearanceProfiles.light,{background:'white',accent:'gray'});
  assert.equal((await ask(s,'start',second)).appearance.accent,'olive');
  await ask(s,'resetAppearance',user);
  assert.deepEqual((await ask(s,'start',user)).appearance,{mode:'light',background:'ice',accent:'olive',name:'',logo:''});
});
test('reject mismatched mode/background, arbitrary accents and invalid default profiles',async()=>{
  const {svc,ask}=setup(),s=svc();
  await assert.rejects(ask(s,'saveAppearance',user,{appearance:{mode:'light',background:'black',accent:'gray'}}),{userError:true});
  await assert.rejects(ask(s,'saveAppearance',user,{appearance:{...light,accent:'arbitrary'}}),{userError:true});
  await assert.rejects(ask(s,'saveAppearanceDefaults',admin,{defaults:{...defaults,light:{background:'midnight',accent:'blue'}}}),{userError:true});
});
test('existing dark color choices migrate without exposing deprecated personal branding',async()=>{
  const {svc,ask,f}=setup(),s=svc();
  f.docs.set('meshcentralnewlook//theme/user//user-one/appearance',{accent:'purple',background:'midnight',name:'Old',logo:''});
  const a=(await ask(s,'settings',user)).appearance;
  assert.deepEqual(a,{mode:'dark',accent:'purple',background:'midnight',name:'',logo:''});
});
test('removed Mist background is rejected and stored legacy profiles safely inherit a valid light background',()=>{
  const {validateAppearance,validateDefaults,resolveAppearance}=require('../lib/appearance');
  assert.throws(()=>validateAppearance({mode:'light',background:'mist',accent:'gray'}),{userError:true});
  assert.throws(()=>validateDefaults({...defaults,light:{background:'mist',accent:'gray'}}),{userError:true});
  const legacy={mode:'light',profiles:{light:{background:'mist',accent:'blue'}}};
  assert.deepEqual(resolveAppearance(legacy,defaults).appearance,{mode:'light',background:'ice',accent:'blue',name:'',logo:''});
});
test('mode-specific accents reject removed or mismatched colors and migrate old profiles safely',()=>{
 const {validateAppearance,validateDefaults,resolveAppearance}=require('../lib/appearance');
 for(const accent of ['blue','green','purple']) assert.equal(validateAppearance({mode:'dark',background:'black',accent}).accent,accent);
 for(const accent of ['gray','olive','blue']) assert.equal(validateAppearance({mode:'light',background:'white',accent}).accent,accent);
 for(const [mode,background,accents] of [['dark','black',['gray','olive','orange']],['light','white',['green','purple','orange']]]) for(const accent of accents) assert.throws(()=>validateAppearance({mode,background,accent}),{userError:true});
 assert.throws(()=>validateDefaults({...defaults,dark:{background:'black',accent:'gray'}}),{userError:true});
 const legacy=resolveAppearance({mode:'light',profiles:{dark:{background:'midnight',accent:'orange'},light:{background:'mint',accent:'purple'}}},null);
 assert.deepEqual(legacy.appearanceProfiles,{dark:{background:'midnight',accent:'blue'},light:{background:'mint',accent:'gray'}});
});
test('only server administrator can change shared branding; quick mode switch preserves each personal palette',async()=>{
 const {svc,ask}=setup(),s=svc();
 await assert.rejects(ask(s,'saveServerBranding',user,{branding:{name:'Not mine'}}),{userError:true});
 await ask(s,'saveServerBranding',admin,{branding:{name:'Fleet Test',logo:''}});
 await assert.rejects(ask(s,'saveAppearance',user,{appearance:{...light,name:'Personal'}}),{userError:true});
 await ask(s,'saveAppearance',user,{appearance:{mode:'light',background:'mint',accent:'olive'}});
 await ask(s,'saveAppearance',user,{appearance:{mode:'dark',background:'midnight',accent:'purple'}});
 assert.equal((await ask(s,'start',second)).appearance.name,'Fleet Test');
 const lighter=await ask(s,'saveAppearanceMode',user,{mode:'light'});
 assert.deepEqual(lighter.appearance,{mode:'light',background:'mint',accent:'olive',name:'Fleet Test',logo:''});
 const darker=await ask(s,'saveAppearanceMode',user,{mode:'dark'});
 assert.deepEqual(darker.appearance,{mode:'dark',background:'midnight',accent:'purple',name:'Fleet Test',logo:''});
 assert.equal((await ask(s,'start',second)).appearance.mode,'dark');
 await assert.rejects(ask(s,'saveAppearanceMode',user,{mode:'invalid'}),{userError:true});
 await ask(s,'resetAppearance',user);assert.equal((await ask(s,'start',user)).appearance.name,'Fleet Test');
});
