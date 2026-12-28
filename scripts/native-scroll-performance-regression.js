'use strict';
// Browser-only synthetic device fixture. No network, server or real devices.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {styleDeviceList,osIcon}=require('../lib/browser-appearance');
const cases=[{view:2,count:600},{view:1,count:600}];
(async()=>{const b=await chromium.launch({executablePath:process.env.MCD_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 for(const {view,count} of cases){
 const p=await b.newPage({viewport:{width:1280,height:650}});
 await p.setContent('<style>#xdevices{height:420px;overflow:auto;overflow-anchor:auto}#xdevices table{border-spacing:0;width:100%}tr[name=xxdevice2]{height:38px}tr[name=xxdevice2]:empty{height:var(--mcd-native-row-height,var(--mcd-native-list-row-height,38px))!important}tr>td{height:38px;padding:0} .mcd-flat-device-grid{display:flex;flex-wrap:wrap} [name=xxdevice1]{box-sizing:border-box;width:150px;height:100px;flex:none} .deviceBarIcon{width:12px} .mcd-os-icon{width:12px;height:12px} .hidden{display:none!important}</style><select id=viewselect><option value=1>Tiles</option><option value=2>List</option></select><div id=xdevices onscroll="onDevicesScroll()"></div>');
 await p.evaluate(({view,count})=>{
  window.nodes=Array.from({length:count},(_,i)=>({_id:'node//demo-'+String(i).padStart(4,'0'),name:'DEMO-'+i,osdesc:'Windows 11',mtype:2}));
  window.nodeById=new Map(nodes.map(n=>[n._id,n]));window.getNodeFromId=id=>nodeById.get(id);
  window.onDevicesTouchActive=false;window.onDevicesScrollnagleTimer=null;window.renderCalls=0;window.measureCalls=0;
  window.updateDeviceViewHtml=(v,div,node)=>{renderCalls++; if(v===2){div.innerHTML='<td><input type="checkbox" class="DeviceCheckbox" value="devid_'+node._id+'"><span class="deviceBarIcon"></span>'+node.name+'</td><td title="Windows 11">Windows 11</td>';}
   else div.innerHTML='<input type="checkbox" class="DeviceCheckbox" value="devid_'+node._id+'"><div class="e2t"><span class="e1t">'+node.name+'</span><span></span></div>';};
  let x=document.getElementById('xdevices');document.getElementById('viewselect').value=String(view);
  const holder=view===2?document.createElement('table'):x, container=view===2?holder.createTBody():holder;if(view===2)x.append(holder);
  nodes.forEach((n,i)=>{let row=document.createElement(view===2?'tr':'div');row.name='xxdevice'+view;row.setAttribute('name','xxdevice'+view);row.id='xv'+view+n._id;if(i>=20&&i<40)row.classList.add('hidden');container.append(row)});
  window.nativeScrollEx=()=>{onDevicesScrollnagleTimer=null;let region=x.getBoundingClientRect();for(let row of x.querySelectorAll('[name=xxdevice'+view+']')){let rect=row.getBoundingClientRect();if(rect.height&&rect.bottom>region.top-200&&rect.top<region.bottom+200)updateDeviceViewHtml(view,row,getNodeFromId(row.id.slice(3)));else row.innerHTML='';}};
  window.onDevicesScroll=function(top){if(top)x.scrollTop=0;if(onDevicesScrollnagleTimer!=null||onDevicesTouchActive)return;onDevicesScrollnagleTimer=setTimeout(nativeScrollEx,250)};
  window.originalScroll=onDevicesScroll;
  nativeScrollEx();
 },{view,count});
 await p.evaluate(({fn,iconFn})=>{window.pluginHandler={meshcentralnewlook:{osIcon:eval('('+iconFn+')')}};window.api=eval('('+fn+')');api(true)},{fn:styleDeviceList.toString(),iconFn:osIcon.toString()});
 await p.waitForTimeout(100);
 let start=await p.evaluate(({view})=>{const x=document.getElementById('xdevices');return {height:x.scrollHeight,visible:x.querySelectorAll('[name=xxdevice'+view+']:not(:empty)').length,hidden:[...x.querySelectorAll('.hidden')].every(r=>!r.innerHTML)}},{view});
 assert.ok(start.height>420);assert.ok(start.visible>0);assert.ok(start.hidden);
 await p.evaluate(()=>{let x=document.getElementById('xdevices');renderCalls=0;x.scrollTop=x.scrollHeight;window.onDevicesScroll()});
 // The native 250ms wait makes the last item blank for this entire interval.
 await p.waitForTimeout(145);
 let end=await p.evaluate(({view})=>{let x=document.getElementById('xdevices'),last=x.querySelector('[name=xxdevice'+view+']:last-child');let rows=[...x.querySelectorAll('[name=xxdevice'+view+']')];last=rows.at(-1);let r=last.getBoundingClientRect(),v=x.getBoundingClientRect();return{populated:!!last.innerHTML,lastVisible:!!last.innerHTML&&r.bottom<=v.bottom+2&&r.top>=v.top-2,top:x.scrollTop,max:x.scrollHeight-x.clientHeight,renderCalls,hidden:[...x.querySelectorAll('.hidden')].every(r=>!r.innerHTML),text:last.textContent}},{view});
 assert.ok(end.populated&&end.lastVisible,'Last device must appear within 145ms: '+JSON.stringify(end));assert.ok(end.hidden);assert.ok(Math.abs(end.top-end.max)<=2);assert.match(end.text,/DEMO-599/);
 await p.waitForTimeout(350);let stable=await p.evaluate(()=>({top:document.getElementById('xdevices').scrollTop,renderCalls}));assert.ok(Math.abs(stable.top-end.top)<=2,'No scroll jump');
 await p.evaluate(()=>{window.onDevicesScroll();window.onDevicesScroll();window.onDevicesScroll();});await p.waitForTimeout(130);assert.equal(await p.evaluate(()=>renderCalls),stable.renderCalls,'Retain already populated visible items, no rerender');
 await p.evaluate(()=>{api(false)});assert.equal(await p.evaluate(()=>onDevicesScroll===originalScroll),true,'Native scroll function restored');
 console.log('PASS', view===2?'list':'tiles',JSON.stringify({start,end,stable}));await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
