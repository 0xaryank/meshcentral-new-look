'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm');
const {fakeServer}=require('./helpers');
const plugin=require('../meshcentralnewlook').meshcentralnewlook(fakeServer([]).handler);
function fixture({mode='light',rendered=null,blockedStorage=false,dashboard=false}={}){
  function node(){return {children:[],style:{setProperty(k,v){this[k]=v;},getPropertyValue(k){return this[k]||'';}},setAttribute(){},appendChild(n){this.children.push(n);},remove(){this.removed=true;}};}
  const body=node(),head=node(),frame={contentWindow:{},contentDocument:{getElementById(){return null}}};
  body.classList={contains:()=>dashboard};body.style['--mcd-canvas']='#E4E8F0';
  let timeout,interval;
  const window={sessionStorage:{getItem(k){return rendered}},setTimeout(fn){timeout=fn;return 1;},clearTimeout(){},setInterval(fn){interval=fn;return 2;},clearInterval(){}};
  const localStorage={getItem(k){if(blockedStorage)throw Error('Storage blocked');return k.endsWith('startupCanvas.v1')?JSON.stringify({mode,canvas:'#E4E8F0'}):k.endsWith('loginMode.v1')?mode:null;}};
  const document={body,head,createElement:node,getElementById:()=>frame};
  const api=vm.runInNewContext('('+plugin.startupCover.toString()+')',{window,document,localStorage});
  return {api,window,body,frame,timeout:()=>timeout(),tick:()=>interval()};
}
test('startup cover uses the saved canvas, is idempotent and fails open',()=>{
 const f=fixture();f.api(true);const state=f.window.__meshcentralNewLookStartup;
 assert.equal(state.cover.style['--mcd-startup-canvas'],'#E4E8F0');f.api(true);
 assert.equal(f.body.children.length,1);f.timeout();assert.equal(f.window.__meshcentralNewLookStartup,undefined);assert.equal(state.cover.removed,true);assert.equal(state.style.removed,true);
});
test('dashboard startup cover waits until themed iframe renders and can be removed on rollback',()=>{
 const f=fixture({dashboard:true});f.api(true);const state=f.window.__meshcentralNewLookStartup;f.api(false,true);assert.equal(f.window.__meshcentralNewLookStartup,state);
 f.frame.contentWindow.MeshCentralNewLookApp={};f.frame.contentDocument.getElementById=id=>id==='fdApp'?{childElementCount:1}:null;f.tick();assert.equal(f.window.__meshcentralNewLookStartup,undefined);
 f.api(true);f.api(false);assert.equal(f.window.__meshcentralNewLookStartup,undefined);
});

test('startup cover follows the rendered login mode before stale origin preferences',()=>{
 const dark=fixture({mode:'light',rendered:'dark'});dark.api(true);
 assert.equal(dark.window.__meshcentralNewLookStartup.cover.style['--mcd-startup-canvas'],'#000000');
 const light=fixture({mode:'dark',rendered:'light',blockedStorage:true});light.api(true);
 assert.equal(light.window.__meshcentralNewLookStartup.cover.style['--mcd-startup-canvas'],'#FFFFFF');
});
