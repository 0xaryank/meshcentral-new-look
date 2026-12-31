'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {createService}=require('../lib/service');
const {fakeServer,windows,admin,session}=require('./helpers');
const {validateAppearance,validateDefaults,resolveAppearance}=require('../lib/appearance');
const {setAppearance}=require('../lib/browser-appearance');
const user={...admin,_id:'user//accent-one',siteadmin:0}, other={...user,_id:'user//accent-two'};
function setup(){const f=fakeServer([windows('w')]);return {f,svc:()=>createService({pluginHandler:f.handler,log(){}}),ask:(s,action,actor=user,extra={})=>s.handle({pluginaction:action,...extra},session(actor))};}
test('Default custom accent is validated and canonicalized; arbitrary values and other families cannot use it',()=>{
 assert.equal(validateAppearance({mode:'dark',family:'default',customAccent:'#ab12ff'}).customAccent,'#AB12FF');
 assert.equal(validateAppearance({mode:'light',family:'default',customAccent:null}).customAccent,undefined);
 for (const customAccent of ['#123','red','url(evil)','#FFFFFF;display:none','#abcdef00',false,{},'']) assert.throws(()=>validateAppearance({mode:'dark',family:'default',customAccent}),{userError:true});
 for (const family of ['bento','matrix','form',undefined]) assert.throws(()=>validateAppearance({mode:'dark',...(family?{family}:{}),customAccent:'#ff0000'}),{userError:true});
 assert.throws(()=>validateDefaults({mode:'dark',family:'default',customAccent:'#ff0000'}),{userError:true});
 assert.throws(()=>validateDefaults({mode:'light',family:'default',light:{background:'white',accent:'gray',customAccent:'#ff0000'}}),{userError:true});
 assert.equal(resolveAppearance({mode:'dark',family:'default',customAccent:'url(evil)'},null).appearance.customAccent,undefined);
});
test('custom Default accents are private to the user, persistent by mode, and resettable',async()=>{
 const {svc,ask}=setup();let s=svc();
 const save=(mode,customAccent)=>ask(s,'saveAppearance',user,{appearance:{mode,family:'default',customAccent}});
 let result=await save('dark','#856ae0');
 assert.equal(result.appearance.customAccent,'#856AE0');
 assert.equal(result.appearanceProfiles.dark.customAccent,'#856AE0');
 assert.equal(result.appearanceProfiles.light.customAccent,undefined);
 assert.equal((await ask(s,'settings',other)).appearance.customAccent,undefined);
 result=await ask(s,'saveAppearanceMode',user,{mode:'light'});
 assert.equal(result.appearance.customAccent,undefined);
 result=await save('light','#e4814a');
 assert.equal(result.appearance.customAccent,'#E4814A');
 assert.equal(result.appearanceProfiles.dark.customAccent,'#856AE0');
 s=svc(); result=await ask(s,'saveAppearanceMode',user,{mode:'dark'});
 assert.equal(result.appearance.customAccent,'#856AE0');
 assert.equal(result.appearanceProfiles.light.customAccent,'#E4814A');
 result=await save('dark',null);
 assert.equal(result.appearance.customAccent,undefined);
 assert.equal(result.appearanceProfiles.light.customAccent,'#E4814A');
 result=await ask(s,'resetAppearance');
 assert.equal(result.appearanceProfiles.light.customAccent,undefined);
 assert.equal(result.appearance.customAccent,undefined);
});
function render(value,enabled=true){
 const values=new Map(),classes=new Set();
 const document={body:{classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}},documentElement:{style:{setProperty(n,v){values.set(n,v)},removeProperty(n){values.delete(n)}},classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}}};
 setAppearance(enabled,value,document);return {values,document,classes};
}
const rgb=hex=>hex.match(/[\da-f]{2}/ig).map(x=>parseInt(x,16)/255);
const luminance=hex=>rgb(hex).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[0.2126,0.7152,0.0722][i],0);
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
test('custom accent uses contrast-safe gradients and readable focus across light/dark extremes',()=>{
 for(const mode of ['dark','light']) for(const customAccent of ['#000000','#FFFFFF','#FF0000','#00FF00','#0000FF','#777777','#FF8800','#00FFFF','#003300','#F5F5FF']){
   const {values}=render({family:'default',mode,customAccent});
   const gradient=values.get('--mcd-gradient');
   const endpoints=gradient.match(/#[0-9A-F]{6}/gi);
   assert.equal(endpoints.length,2);
   assert.notEqual(endpoints[0],endpoints[1],mode+' '+customAccent+' should have a true gradient');
   const onAccent=values.get('--mcd-on-accent'),focus=values.get('--mcd-focus');
   for(const endpoint of endpoints) assert(contrast(endpoint,onAccent)>=4.5, mode+' '+customAccent+' text contrast on '+endpoint);
   const panel=mode==='dark'?'#2C2C2C':'#E4E4E4';
   for(const endpoint of endpoints) assert(contrast(endpoint,panel)>=3, mode+' '+customAccent+' control contrast on '+endpoint);
   assert(contrast(focus,panel)>=4.5,mode+' '+customAccent+' focus contrast');
 }
 const a=render({family:'default',mode:'dark',customAccent:'#FA5E3E'});
 assert.notEqual(a.values.get('--mcd-accent'),'#2173DF');
 setAppearance(false,{},a.document);assert.equal(a.values.size,0);
 const b=render({family:'bento',mode:'dark',customAccent:'#ff0000'});
 assert.equal(b.values.get('--mcd-accent'),'#C6F65E');
 const c=render({family:'default',mode:'dark',customAccent:'url(evil)'});
 assert.equal(c.values.get('--mcd-accent'),'#2173DF');
});

test('accent-only preview returns precisely the rendered gradient and never mutates the preview target',()=>{
 for(const mode of ['dark','light']) for(const customAccent of [undefined,'#123456','#329800','#5900A4']){
  const value={family:'default',mode,customAccent};
  const preview=setAppearance(true,value,{body:{}},true);
  assert.equal(preview.gradient,render(value).values.get('--mcd-gradient'));
  assert.equal(preview.focus,render(value).values.get('--mcd-focus'));
 }
});

test('stock Core accent matches an explicit Royal blue choice with the same contrast-safe tokens',()=>{
 for(const mode of ['dark','light']){
  const stock=render({family:'default',mode}).values;
  const royal=render({family:'default',mode,customAccent:'#0863DB'}).values;
  assert.deepEqual(stock,royal);
  assert.notDeepEqual(render({family:'default',mode,customAccent:'#008D7B'}).values,stock);
  const legacy=render({mode,background:mode==='light'?'white':'black',accent:mode==='light'?'gray':'blue'}).values;
  assert.equal(legacy.get('--mcd-accent'),mode==='light'?'#939393':'#052EB0');
 }
});
