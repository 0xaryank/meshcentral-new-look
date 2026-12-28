'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const view=fs.readFileSync(require('node:path').join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8');
const source=view.slice(view.indexOf('const clickable ='),view.indexOf('function referenceAttention'));
const element=(tag,props,...children)=>({tag,props:props||{},children:children.flat(3),style:{},events:{},setAttribute(k,v){this.props[k]=v},addEventListener(k,v){this.events[k]=v}});
const nodes=(n)=>n&&typeof n==='object'?[n,...n.children.flatMap(nodes)]:[];
function render(family,filterable=true){
 let selected;
 const ctx={h:element,svg:element,document:{documentElement:{classList:{contains:n=>n==='mcd-family-'+family}}},CSS:{supports:()=>true},me:{tabs:filterable?['devices']:[]},plural:(n,w)=>n+' '+w,platformLabel:x=>x,show:x=>selected=x};
 vm.createContext(ctx);
 const root=vm.runInContext(source+"\nreferenceOS([{label:'Windows',count:3,filter:'os:Windows'},{label:'Linux',count:1,filter:'os:Linux'},{label:'macOS',count:0,filter:'os:macOS'}])",ctx);
 return {root,all:nodes(root),selected:()=>selected};
}
test('Matrix OS distribution is a dotted SVG donut with proportional interactive arcs',()=>{
 const {all,selected}=render('matrix');
 const pattern=all.find(n=>n.tag==='pattern');assert.ok(pattern,'dot pattern missing');
 assert.ok(pattern.children.some(n=>n.tag==='circle'));
 const arcs=all.filter(n=>n.tag==='circle'&&n.props['stroke-dasharray']);
 assert.equal(arcs.length,2);assert.ok(arcs.every(n=>n.props.mask&&n.props['data-tip']&&n.props['aria-label']));
 assert.match(arcs[0].props['data-tip'],/75%/);
 arcs[1].events.click();assert.equal(selected(),'os:Linux');
 arcs[0].events.keydown({key:'Enter',preventDefault(){}});assert.equal(selected(),'os:Windows');
 assert.equal(render('matrix',false).all.filter(n=>n.tag==='circle'&&n.props['stroke-dasharray']).some(n=>n.events.click),false);
});
test('Bento and Form keep their original OS distribution bars',()=>{
 for(const family of ['bento','form']){const {all}=render(family);assert.ok(all.some(n=>n.props.class==='fd-os-stack'));assert.ok(!all.some(n=>n.tag==='pattern'));}
});

test('alternate theme timeline uses its shared accent rather than a second palette',()=>{
 const chartCode=view.slice(view.indexOf('function drawLine()'),view.indexOf('function statCard'));
 for(const family of ['bento','matrix','form']){
  const e={getBoundingClientRect:()=>({width:300,height:150}),replaceChildren(...children){this.children=children}};
  const box={drawUserActivityHistory(){},line:{points:Array.from({length:49},(_,i)=>({t:i*1800000,n:i%4}))},$:(id)=>e,svg:element,matchMedia:()=>({matches:false}),activeFamily:()=>family,document:{documentElement:{classList:{contains:()=>false}}}};
  vm.runInNewContext(chartCode+'\ndrawLine()',box);
  const l=e.children.find(n=>n.tag==='polyline');
  if(family==='bento'){
   assert.equal(l.style.stroke,'url(#fdBentoTimelineGradient)');
   const gradient=e.children.find(n=>n.tag==='defs').children[0];
   assert.equal(gradient.children[0].props['stop-color'],'var(--fd-accent)');
   assert.match(gradient.children[1].props['stop-color'],/var\(--fd-accent\)/);
  }else assert.equal(l.style.stroke,'var(--fd-accent)',family);
 }
});

test('wide sidebar does not crowd timeline axis labels in narrow chart cards',()=>{
 const chartCode=view.slice(view.indexOf('function drawLine()'),view.indexOf('function statCard'));
 const e={getBoundingClientRect:()=>({width:330,height:150}),replaceChildren(...children){this.children=children}};
 const box={drawUserActivityHistory(){},line:{points:Array.from({length:49},(_,i)=>({t:i*1800000,n:i%4}))},$:(id)=>e,svg:element,matchMedia:()=>({matches:false}),activeFamily:()=> 'default',document:{documentElement:{classList:{contains:()=>false}}}};
 vm.runInNewContext(chartCode+'\ndrawLine()',box);
 assert.equal(e.children.filter(n=>n.tag==='text'&&n.props['text-anchor']).length,3);
});

test('OS bars use the immediate shared tooltip instead of delayed native title',()=>{
 for(const family of ['bento','form']){
  const bars=render(family).all.filter(n=>n.props.class==='fd-os-segment');
  assert.equal(bars.length,2);
  assert.ok(bars.every(n=>n.props['data-tip']&&!n.props.title));
  assert.match(bars[0].props['data-tip'],/Windows.*75%/);
 }
});
