'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const script=fs.readFileSync(path.join(__dirname,'../optional-native-web/public/scripts/custom.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../optional-native-web/public/styles/custom.css'),'utf8');
async function loadLogin({saved,serverMode='dark',upload='',uploads=null,reduced=false,blockedStorage=false,blockedTab=false,rendered,validSchema=true}={}){
 const classes=new Set(['login']), storage=new Map(saved===undefined?[]:[['meshcentralnewlook.loginMode.v1',saved]]);
 const ids=new Map(), calls=[],tabStorage=new Map(rendered===undefined?[]:[['meshcentralnewlook.authRenderMode.v2',rendered]]);
 function node(tag,id) {
   const events={},attrs={},styles=new Map();
   return {tagName:tag.toUpperCase(),id,events,attrs,children:[],textContent:'',value:'',
    classList:{add(...a){a.forEach(x=>classes.add(x))},contains(x){return classes.has(x)},toggle(x,on=!classes.has(x)){if(on)classes.add(x);else classes.delete(x);return on}},
    style:{setProperty(k,v){styles.set(k,v)},getPropertyValue(k){return styles.get(k)||''}},
    append(...n){for(const v of n){this.children.push(v);if(v.id)ids.set(v.id,v)}},
    prepend(...n){this.children.unshift(...n)},
    addEventListener(name,fn){events[name]=fn},
    setAttribute(name,value){attrs[name]=value},getAttribute(name){return attrs[name]}
   };
 }
 const body=node('body','body'),head=node('head','head');
 for(const id of ['logincell','loginpanel','tokenpanel','loginpanelform','loginButton','tokenOkButton']) ids.set(id,node('div',id));
 const document={body,head,getElementById(id){return ids.get(id)||null},createElement(tag){return node(tag)},
   querySelector(sel){return ids.get('loginpanel').children.find(n=>n.className==='mcd-auth-heading');},
   addEventListener(name,fn){this[name]=fn;}};
 const localStorage={getItem(k){if(blockedStorage)throw Error('Storage blocked');return storage.get(k)||null},
   setItem(k,v){if(blockedStorage)throw Error('Storage blocked');storage.set(k,v);calls.push(k)}};
 const sessionStorage={getItem(k){if(blockedTab)throw Error('Tab storage blocked');return tabStorage.get(k)||null},setItem(k,v){if(blockedTab)throw Error('Tab storage blocked');tabStorage.set(k,v)},removeItem(k){if(blockedTab)throw Error('Tab storage blocked');tabStorage.delete(k)}};
 const fetch=async()=>({ok:true,json:async()=>({schema:validSchema?'mcd-login-copy-v1':'unrecognized',heading:'Custom heading',subtitle:'Custom subtitle',appearance:{mode:serverMode}})});
 vm.runInNewContext(script,{document,localStorage,fetch,window:{sessionStorage,matchMedia:()=>({matches:reduced})},getComputedStyle:()=>({backgroundImage:'none'})});
 await document.DOMContentLoaded();
 const link=head.children[0];
 if(link){link.sheet={cssRules:uploads?Object.entries(uploads).map(([mode,type])=>({selectorText:mode==='dark'?'body:not(.mcd-auth-light)':'body.mcd-auth-light',style:{getPropertyValue(){return 'url(data:'+type+';base64,xyz)'}}})):upload?[{style:{getPropertyValue(){return 'url(data:'+upload+';base64,xyz)'}}}]:[]};link.events.load();}
 return {body,ids,classes,storage,tabStorage,calls,link,toggle:ids.get('mcd-login-mode-toggle')};
}
test('pre-auth mode switch is an accessible local-only preference and retains the native forms and copy',async()=>{
 let x=await loadLogin();assert(x.classes.has('mcd-auth'));assert(!x.classes.has('mcd-auth-light'));assert(x.classes.has('mcd-default-wallpaper'));
 assert(x.toggle);assert.equal(x.toggle.type,'button');assert.equal(x.toggle.attrs['aria-label'],'Switch to light mode');
 assert.equal(x.storage.get('meshcentralnewlook.loginModePending'),undefined);assert.equal(x.tabStorage.get('meshcentralnewlook.authRenderMode.v2'),'dark');
 assert.equal(x.ids.get('loginpanel').children[1].textContent,'Custom heading');
 assert.equal(x.ids.get('tokenpanel').children[1].textContent,'One more step.');
 x.toggle.events.click();
 assert(x.classes.has('mcd-auth-light'));assert.equal(x.toggle.attrs['aria-label'],'Switch to dark mode');assert.equal(x.storage.get('meshcentralnewlook.loginMode.v1'),'light');
 assert.equal(x.storage.get('meshcentralnewlook.loginModePending'),undefined);assert.equal(x.tabStorage.get('meshcentralnewlook.authRenderMode.v2'),'light');assert.equal(x.calls.length,1);assert.equal(x.ids.get('loginButton').value,'Log in');
 x=await loadLogin({saved:'light',serverMode:'dark'});assert(x.classes.has('mcd-auth-light'));
 x=await loadLogin({saved:'dark',serverMode:'light'});assert(!x.classes.has('mcd-auth-light'));
 x=await loadLogin({serverMode:'light'});assert(x.classes.has('mcd-auth-light'));
 x=await loadLogin({saved:'evil'});assert(!x.classes.has('mcd-auth-light'));
 x=await loadLogin({blockedStorage:true});x.toggle.events.click();assert(x.classes.has('mcd-auth-light'));
 x=await loadLogin({rendered:'light',saved:'dark',serverMode:'dark'});assert(x.classes.has('mcd-auth-light'));assert.equal(x.tabStorage.get('meshcentralnewlook.authRenderMode.v2'),'light');
 x=await loadLogin({blockedTab:true});x.toggle.events.click();assert.equal(x.storage.get('meshcentralnewlook.loginModePending'),'light');
 x=await loadLogin({validSchema:false,rendered:'light'});assert(!x.classes.has('mcd-auth'));assert(!x.toggle);assert.equal(x.tabStorage.has('meshcentralnewlook.authRenderMode.v2'),false);
});
test('custom image styling remains authoritative across mode switches and GIF reduced-motion keeps the built-in wallpaper',async()=>{
 let x=await loadLogin({upload:'image/png'});
 assert(x.classes.has('mcd-login-picture'));assert(!x.classes.has('mcd-default-wallpaper'));
 x.toggle.events.click();assert(x.classes.has('mcd-login-picture'));assert(!x.classes.has('mcd-default-wallpaper'));
 x=await loadLogin({upload:'image/gif',reduced:true});assert(x.classes.has('mcd-login-picture'));assert(x.classes.has('mcd-login-background-hidden'));assert(x.classes.has('mcd-default-wallpaper'));
 x=await loadLogin({upload:'image/gif'});x.ids.get('mcd-login-background-toggle').events.click();assert(x.classes.has('mcd-default-wallpaper'));assert(x.classes.has('mcd-login-background-hidden'));
 x.ids.get('mcd-login-background-toggle').events.click();assert(!x.classes.has('mcd-default-wallpaper'));assert(!x.classes.has('mcd-login-background-hidden'));
});
test('plain sign-in and OTP use the approved monochrome surfaces and focus treatment',()=>{
 assert.equal([...css.matchAll(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)/g)].length,0,'no built-in patterned wallpaper');
 assert.match(css,/mcd-auth-light\s*\{[^}]*--mcd-auth-canvas:#fff/s);
 assert.match(css,/mcd-auth[^}]*--mcd-auth-canvas:#000/s);
 assert.match(css,/body\.mcd-auth\.mcd-default-wallpaper :is\(#username,#password,#tokenInput\)\{[^}]*background:#222222!important;color:#F0F0F0!important/s);
 assert.match(css,/mcd-default-wallpaper :is\(#username,#password,#tokenInput\):focus\{[^}]*outline:2px solid #F0F0F0!important/s);
 assert.match(css,/mcd-default-wallpaper\.mcd-auth-light :is\(#username,#password,#tokenInput\):focus\{[^}]*outline:2px solid #101012!important/s);
 assert.match(css,/mcd-default-wallpaper :is\(#loginButton,#tokenOkButton[^}]*\{[^}]*background:#F0F0F0!important;color:#101012!important[^}]*opacity:1!important/s);
 assert.match(css,/mcd-default-wallpaper\.mcd-auth-light :is\(#loginButton,#tokenOkButton[^}]*\{[^}]*background:#101012!important;color:#F0F0F0!important[^}]*opacity:1!important/s);
 assert.match(css,/mcd-login-picture:not\(\.mcd-login-background-hidden\)\s*\{[^}]*--mcd-auth-canvas:#000!important/s);
});

test('mode selector shows only the active upload and uses a circular SVG icon',async()=>{
 let x=await loadLogin({uploads:{light:'image/png'}});
 assert(x.classes.has('mcd-default-wallpaper'));assert(!x.classes.has('mcd-login-picture'));
 assert.match(x.toggle.innerHTML,/<svg/);assert.match(css,/width:46px;height:46px[^}]*border-radius:50%/);
 x.toggle.events.click();assert(x.classes.has('mcd-login-picture'));assert(!x.classes.has('mcd-default-wallpaper'));
 x.toggle.events.click();assert(x.classes.has('mcd-default-wallpaper'));assert(!x.classes.has('mcd-login-picture'));
 x=await loadLogin({uploads:{dark:'image/gif',light:'image/png'},reduced:true});assert(x.classes.has('mcd-login-background-hidden'));
 x.toggle.events.click();assert(!x.classes.has('mcd-login-background-hidden'));assert(x.classes.has('mcd-login-picture'));
});

test('login mode toggle remains in the upper right at desktop and mobile sizes',()=>{
 assert.match(css,/mcd-auth #mcd-login-mode-toggle\{[^}]*top:18px;right:18px;left:auto;/s);
 assert.match(css,/@media\(max-width:480px\)\{body\.mcd-auth #mcd-login-mode-toggle\{top:10px;right:10px;left:auto/);
 assert.match(css,/mcd-auth-light\s*\{[^}]*--mcd-auth-button-ink:#fff/s);
});
