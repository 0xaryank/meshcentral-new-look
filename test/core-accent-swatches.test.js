'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const view=fs.readFileSync(require('node:path').join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8');
const {setAppearance}=require('../lib/browser-appearance');
const source=view.slice(view.indexOf('const defaults ='),view.indexOf('function applyAppearance'))+'\n'+
 view.slice(view.indexOf('function drawSettings(d)'),view.indexOf('// ---- start ---'));
function nodes(n){return n&&typeof n==='object'?[n,...n.children.flatMap(nodes)]:[];}
function element(tag,props,...children){
 const n={tag,props:{...props},children:children.flat(3),value:props?.value,hidden:!!props?.hidden,disabled:false,isConnected:true,
  classList:{contains:c=>(props?.class||'').split(' ').includes(c)},style:{setProperty(k,v){this[k]=v}},focus(){this.focused=true},
  append(...items){this.children.push(...items.flat(3));},replaceChildren(...items){this.children=items.flat(3);},
  setAttribute(k,v){this.props[k]=v;},querySelector(s){return nodes(this).find(x=>x.classList.contains(s.slice(1)));}};
 return n;
}
function settings(mode='dark', customAccent){
 const appearance={mode,family:'default',background:mode==='dark'?'black':'white',accent:mode==='dark'?'blue':'gray',...(customAccent?{customAccent}:{})};
 const app=element('div',{}), previews=[], calls=[];
 const d={appearance,appearanceDefaults:{mode:'dark',dark:{accent:'blue',background:'black'},light:{accent:'gray',background:'white'}},appearanceProfiles:{dark:{accent:'blue',background:'black'},light:{accent:'gray',background:'white'}},hostTheme:true,admin:false};
 if(customAccent)d.appearanceProfiles[mode].customAccent=customAccent;
 const ctx={h:element,structuredClone,app,document:{body:{}},hostPlugin:()=>({setAppearance}),tab:'settings',me:{tabs:[]},applyAppearance:(enabled,v)=>previews.push({...v}),
  request:async(action,payload)=>{calls.push([action,JSON.parse(JSON.stringify(payload))]);return {...d,appearance:{...d.appearance,...payload.appearance}};}};
 vm.runInNewContext(source+'\ndrawSettings(d)',{...ctx,d});
 const all=()=>nodes(app), find=(label)=>all().find(n=>n.props['aria-label']===label);
 const swatches=()=>all().filter(n=>n.classList.contains('fd-accent-swatch')&&!n.hidden);
 const palette=()=>all().find(n=>n.classList.contains('fd-accent-palette'));
 const trigger=()=>find('Choose Core accent');
 return {all,find,swatches,palette,trigger,previews,calls};
}

test('Core opens a collapsed mode-specific shade palette using a named gradient trigger',()=>{
 const s=settings();
 const labels=()=>s.swatches().map(n=>n.props['aria-label']);
 assert.ok(s.trigger(),'palette trigger is missing');
 assert.equal(s.trigger().props['aria-expanded'],'false');
 assert.equal(s.palette().hidden,true);
 s.trigger().props.on.click();
 assert.equal(s.trigger().props['aria-expanded'],'true');
 assert.equal(s.palette().hidden,false);
 assert.deepEqual(labels(),['Royal blue accent','Blue accent','Sky blue accent','Green accent','Forest green accent','Lime green accent','Purple accent','Violet accent','Orchid accent']);
 assert.ok(s.swatches().every(n=>n.tag==='button'&&n.props.type==='button'));
 assert.equal(s.swatches()[0].props['aria-pressed'],'true');
 assert.equal(s.find('Core accent color').value.toUpperCase(),'#0863DB');
 assert.equal(s.swatches()[0].style['--swatch'],'linear-gradient(95deg, #2173DF, #5493E6)');
 s.find('Green accent').props.on.click();
 assert.equal(s.previews.at(-1).customAccent,'#329800');
 const gradient=setAppearance(true,s.previews.at(-1),{body:{}},true).gradient;
 assert.equal(s.find('Green accent').style['--swatch'],gradient);
 assert.equal(s.trigger().style['--swatch'],gradient);
 s.find('Appearance mode').props.on.change({target:{value:'light'}});
 assert.deepEqual(labels(),['Royal blue accent','Blue accent','Denim accent','Ocean blue accent','Gray accent','Slate accent','Graphite accent','Olive accent','Sage accent','Moss accent']);
 assert.equal(s.swatches()[0].style['--swatch'],'linear-gradient(95deg, #064CA9, #0863DB)');
 assert.equal(s.find('Core accent color').value.toUpperCase(),'#0863DB');
 assert.equal(s.swatches()[0].props['aria-pressed'],'true');
 s.find('Olive accent').props.on.click();
 assert.equal(s.previews.at(-1).customAccent,'#465400');
 s.find('Appearance mode').props.on.change({target:{value:'dark'}});
 assert.equal(s.previews.at(-1).customAccent,'#329800');
 s.trigger().props.on.click();
 assert.equal(s.palette().hidden,true);
});
test('custom picker uses the same gradient, saves and resets without leaking to other families',async()=>{
 const s=settings('dark','#5900A4');
 s.trigger().props.on.click();
 assert.equal(s.find('Purple accent').props['aria-pressed'],'true');
 const picker=s.find('Core accent color');
 picker.props.on.input({target:{value:'#123456'}});
 assert.ok(s.swatches().every(n=>n.props['aria-pressed']==='false'));
 assert.equal(s.previews.at(-1).customAccent,'#123456');
 assert.equal(s.trigger().style['--swatch'],setAppearance(true,s.previews.at(-1),{body:{}},true).gradient);
 const save=s.all().find(n=>n.children.includes('Save appearance'));
 await save.props.on.click();
 assert.deepEqual(s.calls.at(-1),['saveAppearance',{appearance:{mode:'dark',family:'default',customAccent:'#123456'}}]);
 s.swatches()[0].props.on.click();
 assert.equal(s.previews.at(-1).customAccent,undefined);
 s.find('Bento theme').props.on.click();
 assert.equal(s.all().find(n=>n.classList.contains('fd-custom-accent')).hidden,true);
 assert.equal(s.palette().hidden,true);
});

test('existing Royal blue custom choice remains selected and unchanged until reset',()=>{
 for(const mode of ['dark','light']){
  const s=settings(mode,'#0863DB');s.trigger().props.on.click();
  assert.equal(s.swatches()[0].props['aria-pressed'],'true');
  assert.equal(s.find('Core accent color').value,'#0863DB');
  s.swatches()[0].props.on.click();
  assert.equal(s.previews.at(-1).customAccent,undefined);
  assert.equal(s.find('Core accent color').value,'#0863DB');
 }
});
