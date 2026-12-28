'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createService}=require('../lib/service');
const {fakeServer,windows,admin,session}=require('./helpers');
const user={...admin,_id:'user//onboarding-one',siteadmin:0},other={...user,_id:'user//onboarding-two'};
test('first-use chooser is per account, survives mode selection, and does not repeat after a saved look or reset',async()=>{
 const f=fakeServer([windows('w')]);let s=createService({pluginHandler:f.handler,log(){}});
 const ask=(a,actor=user,x={})=>s.handle({pluginaction:a,...x},session(actor));
 assert.equal((await ask('start')).appearanceOnboarding,true);
 await ask('saveAppearanceMode',user,{mode:'light'});
 assert.equal((await ask('start')).appearanceOnboarding,true);
 assert.equal((await ask('start')).appearance.mode,'light');
 await ask('saveAppearance',user,{appearance:{mode:'light',family:'form'}});
 assert.equal((await ask('start')).appearanceOnboarding,false);
 s=createService({pluginHandler:f.handler,log(){}});
 assert.equal((await ask('start')).appearanceOnboarding,false);
 assert.equal((await ask('start',other)).appearanceOnboarding,true);
 await ask('resetAppearance');
 assert.equal((await ask('start')).appearanceOnboarding,false);
});

test('Later dismisses onboarding and retains an explicit login mode',async()=>{
 const f=fakeServer([windows('w')]);const s=createService({pluginHandler:f.handler,log(){}});
 const ask=(a,actor=user,x={})=>s.handle({pluginaction:a,...x},session(actor));
 await ask('saveAppearanceMode',user,{mode:'light'});
 await ask('deferAppearanceSetup');
 const result=await ask('start');
 assert.equal(result.appearanceOnboarding,false);assert.equal(result.appearance.mode,'light');
 await ask('deferAppearanceSetup',other);
 assert.equal((await ask('start',other)).appearanceOnboarding,false);
});
