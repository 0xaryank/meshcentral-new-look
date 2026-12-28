'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const theme = require('../lib/plugin-frame-theme');
function fixture(url, foreignStyle=false) {
 const classes = new Set(), styles = new Map(), events = new Map();
 const makeStyle = () => ({ id:'', data:{}, textContent:'', setAttribute(k,v){this.data[k]=v;}, getAttribute(k){return this.data[k]||null;}, remove(){styles.delete(this.id);} });
 const doc = { location:{href:url}, body:{}, documentElement:{classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},toggle(x,v){v?classes.add(x):classes.delete(x)}}}, getElementById(x){return styles.get(x)||null}, createElement(){return makeStyle()},head:{append(x){styles.set(x.id,x)}} };
 if(foreignStyle){const style=makeStyle();style.id='mcd-plugin-frame-theme';style.textContent='existing style';styles.set(style.id,style);}
 const frame={contentDocument:doc,tagName:'IFRAME',addEventListener(k,v){events.set(k,v)},removeEventListener(k){events.delete(k)}};
 return {doc,frame,classes,styles,events};
}
test('frame adapter styles only same-origin plugin admin documents, updates palette and reverses safely',()=>{
 const own=fixture('https://test.invalid/pluginadmin.ashx?pin=inventory');
 const other=fixture('https://else.invalid/pluginadmin.ashx?pin=inventory');
 const dashboard=fixture('https://test.invalid/pluginadmin.ashx?pin=meshcentralnewlook');
 const unrelated=fixture('https://test.invalid/login');
 const collision=fixture('https://test.invalid/pluginadmin.ashx?pin=scripttask',true);
 const family=new Set(['mcd-family-matrix']); const root={classList:{contains:x=>family.has(x)}}; const list=[own,other,dashboard,unrelated,collision];
 let canvas='#000000'; let disconnected=false;
 const saved={document:global.document,window:global.window,getComputedStyle:global.getComputedStyle,MutationObserver:global.MutationObserver};
 try {
  global.document={body:root,querySelectorAll(){return list.map(x=>x.frame)}};
  global.window={location:{origin:'https://test.invalid'}};
  global.getComputedStyle=()=>({getPropertyValue(k){return k==='--mcd-canvas'?canvas:''}});
  global.MutationObserver=class {observe(){} disconnect(){disconnected=true}};
  theme(true);
  assert(own.classes.has('mcd-plugin-frame')); assert(own.classes.has('mcd-frame-matrix'));
  const style=own.styles.get('mcd-plugin-frame-theme');
  assert(style.textContent.includes('--mcpf-canvas:#000000'));
  for(const x of [other,dashboard,unrelated,collision])assert(!x.classes.has('mcd-plugin-frame'));
  canvas='#1B1E3D';family.delete('mcd-family-matrix');family.add('mcd-family-form');theme(true);assert(!own.classes.has('mcd-frame-matrix'));assert(own.classes.has('mcd-frame-form'));
  assert.equal(own.styles.get('mcd-plugin-frame-theme'),style);
  assert(style.textContent.includes('--mcpf-canvas:#1B1E3D'));
  canvas='#000;} body{display:none';theme(true);
  assert(!style.textContent.includes('body{display:none'));
  assert.equal(own.events.size,1);
  theme(false);
  assert(disconnected);assert(!own.classes.has('mcd-plugin-frame'));assert(!own.classes.has('mcd-frame-form'));assert.equal(own.styles.size,0);
  assert.equal(own.events.size,0);assert.equal(collision.styles.get('mcd-plugin-frame-theme').textContent,'existing style');
 } finally {Object.assign(global,saved);}
});
