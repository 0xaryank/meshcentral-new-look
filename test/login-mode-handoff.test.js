'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {fakeServer}=require('./helpers');
const plugin=require('../meshcentralnewlook').meshcentralnewlook(fakeServer([]).handler);
const key='meshcentralnewlook.authRenderMode.v2',legacy='meshcentralnewlook.loginModePending',cache='meshcentralnewlook.loginMode.v1';
function fixture({rendered,localPending,account='light',blocked=false,hostTheme=true}={}){
 const session=new Map(rendered?[ [key,rendered] ]:[]),local=new Map(localPending?[[legacy,localPending]]:[]);
 function storage(map){return {getItem(k){return map.get(k)??null},setItem(k,v){map.set(k,v)},removeItem(k){map.delete(k)}}}
 const sent=[],applied=[],timers=new Map();
 let tick,n=0;
 const appearance=mode=>({mode,family:'form',background:mode==='dark'?'charcoal':'ice',accent:'blue'});
 const window={sessionStorage:storage(session),setInterval(fn){tick=fn;return 1;},clearInterval(){},setTimeout(fn){timers.set(++n,fn);return n;},clearTimeout(id){timers.delete(id);}};
 const api={showNavigation(){},setHostTheme(){},setAppearance(enabled,value){applied.push(value)},styleDeviceList(){},restoreNativeDefaults(){},startupCover(){},openDashboard(){}};
 const sandbox={window,localStorage:storage(local),xxcurrentView:1,features:blocked?0x00040000:0,count2factoraAuths:()=>0,
   document:{body:{classList:{contains(){return false}}},getElementById(){return null}},
   meshserver:{State:2,send(command){sent.push(command)}},pluginHandler:{meshcentralnewlook:api}};
 window.pluginHandler=sandbox.pluginHandler;
 vm.createContext(sandbox);
 vm.runInContext('('+plugin.askStart.toString()+')(false)',sandbox);tick();
 const begin=()=>window.__meshcentralNewLookStart({tabs:['overview'],hostTheme,open:false,appearance:appearance(account)});
 const receive=(ok,mode)=>{const req=sent.find(x=>x.pluginaction==='saveAppearanceMode');assert.ok(req);
   vm.runInContext('('+plugin.receiveMessage.toString()+')',sandbox)(null,{requestId:req.requestId,ok,result:ok?{appearance:appearance(mode)}:null});};
 return {begin,receive,applied,sent,session,local,window,timers};
}
test('native start consumes displayed dark or light login once and waits before theming the dashboard',()=>{
 for(const [rendered,account] of [['dark','light'],['light','dark']]){
  const f=fixture({rendered,account});f.begin();
  assert.deepEqual(f.sent.map(x=>x.pluginaction),['start','saveAppearanceMode']);
  assert.equal(f.sent[1].mode,rendered);
  assert.equal(f.session.has(key),false);assert.deepEqual(f.applied,[]);
  f.receive(true,rendered);assert.equal(f.applied[0].mode,rendered);assert.equal(f.applied[0].family,'form');
  assert.equal(f.local.get(cache),rendered);assert.equal(f.window.__meshcentralNewLookLoginHandoff,undefined);
 }
});
test('authenticated refresh without a fresh login never overwrites an account preference',()=>{
 const f=fixture({account:'light'});f.local.set(cache,'dark');f.begin();assert.deepEqual(f.sent.map(x=>x.pluginaction),['start']);assert.equal(f.applied[0].mode,'light');assert.equal(f.local.get(cache),'light');
});
test('matching login consumes its marker without writing preferences to the server',()=>{
 const f=fixture({account:'light',rendered:'light',localPending:'dark'});f.begin();assert.deepEqual(f.sent.map(x=>x.pluginaction),['start']);assert.equal(f.applied[0].mode,'light');assert(!f.session.has(key));assert(!f.local.has(legacy));
});
test('actual tab rendered mode takes precedence over a stale origin-wide toggle',()=>{
 const f=fixture({account:'light',rendered:'dark',localPending:'light'});f.begin();assert.equal(f.sent[1].mode,'dark');assert(!f.local.has(legacy));f.receive(true,'dark');assert.equal(f.applied[0].mode,'dark');
});
test('legacy explicit toggle remains available if no new login marker exists',()=>{
 const f=fixture({account:'light',localPending:'dark'});f.begin();assert.equal(f.sent[1].mode,'dark');f.receive(true,'dark');assert.equal(f.applied[0].mode,'dark');assert(!f.local.has(legacy));
});
test('theme handoff fails open and never retries from a stale login marker',()=>{
 const f=fixture({rendered:'dark',account:'light'});f.begin();f.receive(false);assert.equal(f.applied[0].mode,'light');assert.equal(f.local.get(cache),'light');assert(!f.session.has(key));assert.equal(f.window.__meshcentralNewLookLoginHandoff,undefined);
 const timeout=fixture({rendered:'dark',account:'light'});timeout.begin();[...timeout.timers.values()][0]();assert.equal(timeout.applied[0].mode,'light');assert(!timeout.session.has(key));
});
test('mandatory native MFA and ineligible theme accounts never save the login appearance',()=>{
 for(const opts of [{blocked:true},{hostTheme:false}]){const f=fixture({...opts,rendered:'dark',account:'light'});f.begin();assert.deepEqual(f.sent.map(x=>x.pluginaction),['start']);}
});
