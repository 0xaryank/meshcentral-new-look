'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {setAppearance}=require('../lib/browser-appearance');
function doc(){
 const values=new Map(),classes=new Set();
 return {values,classes,body:{classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}},documentElement:{style:{setProperty(n,v){values.set(n,v)},removeProperty(n){values.delete(n)}},classList:{toggle(n,v){v?classes.add(n):classes.delete(n)}}}};
}
test('light and dark modes preserve six exact canvases and mode-specific accent gradients',()=>{
 const d=doc();
 for(const [mode,background,canvas] of [['dark','black','#000000'],['dark','charcoal','#191B1D'],['dark','midnight','#1B1E3D'],['light','white','#FFFFFF'],['light','ice','#E0F5FF'],['light','mint','#F0FFF3']]){
  for(const [accent,hex] of (mode==='dark'?[['blue','#0463FB'],['green','#5FE002'],['purple','#8F02E0']]:[['gray','#939393'],['olive','#465400'],['blue','#0463FB']])){
   setAppearance(true,{mode,background,accent},d);
   assert.equal(d.values.get('--mcd-canvas'),canvas);
   assert.match(d.values.get('--mcd-gradient'),new RegExp(hex,'i'));
   assert.equal(d.values.get('--mcd-scheme'),mode);
   assert.equal(d.classes.has('mcd-light'),mode==='light');
   assert.match(d.values.get('--mcd-ink'),/^#[0-9a-f]{6}$/i);
  }
 }
 setAppearance(false,{},d);
 assert.equal(d.values.size,0);assert(!d.classes.has('mcd-light'));
});
test('action gradient foreground meets 4.5:1 contrast against both gradient endpoints',()=>{
 function luminance(hex){
  let x=hex.slice(1);if(x.length===3)x=x.split('').map(v=>v+v).join('');
  return x.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
 }
 for(const mode of ['dark','light'])for(const accent of (mode==='dark'?['blue','green','purple']:['gray','olive','blue'])){
  const d=doc();setAppearance(true,{mode,background:mode==='light'?'white':'black',accent},d);
  const fg=luminance(d.values.get('--mcd-on-accent'));
  for(const endpoint of d.values.get('--mcd-gradient').match(/#[a-f0-9]{6}/ig)){
   const bg=luminance(endpoint);assert((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5,mode+' '+accent);
  }
 }
});
