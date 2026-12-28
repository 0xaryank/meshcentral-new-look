'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const view=fs.readFileSync(require('node:path').join(__dirname,'../views/meshcentralnewlook.handlebars'),'utf8');
const element=(tag,props,...children)=>({tag,props:props||{},children:children.flat(3),checked:!!props?.checked,disabled:!!props?.disabled,value:props?.value,style:{},events:{},setAttribute(k,v){this.props[k]=v},addEventListener(k,v){this.events[k]=v},append(...next){this.children.push(...next);}});
const nodes=n=>n&&typeof n==='object'?[n,...n.children.flatMap(nodes)]:[];
function setup(){
    const start=view.indexOf('function chartDesignOptions(');
    assert.ok(start>=0,'Overview chart design UI missing');
    const code=view.slice(start,view.indexOf('// ---- pages',start));
    const requests=[],clicks=[],redraws=[];
    const ctx={h:element,svg:element,view:{all:{}},me:{tabs:['devices']},tab:'overview',chartDesignSaves:0,
        clickable:(filter,props)=>Object.assign(props,filter?{on:{click:()=>clicks.push(filter)}}:{disabled:true}),
        plural:(n,w)=>n+' '+w+(n===1?'':'s'),platformLabel:x=>x,osBarPlatform:()=>null,
        request:async(action,payload)=>{requests.push([action,payload]);return payload;},
        window:{scrollY:0,scrollTo(){}},document:{querySelector:()=>null},app:{},DRAW:{overview:d=>redraws.push(d)},
        statCard:c=>element('section',{'data-chart-id':c.id},element('div',{class:'fd-h'},c.title))
    };
    vm.runInNewContext(code,ctx);
    return {ctx,requests,clicks,redraws};
}
test('each Overview chooser exposes four meaningful designs and saves by chart id',async()=>{
    const {ctx,requests,redraws}=setup();
    for(const [id,expected] of [['timeline',['default','step','columns','line']],['systems',['default','bars','columns','line']],['health',['default','columns','line','table']],['deviceActivity',['default','columns','line','table','list']],['userActivity',['default','donut','columns','line']],['makers',['default','donut','columns','line']]]){
        assert.deepEqual(Array.from(ctx.chartDesignOptions(id),x=>x[0]),expected);
    }
    const d={chartDesigns:{}},control=ctx.chartDesignSelect(d,'makers','Manufacturers');
    assert.equal(control.props['aria-label'],'Manufacturers chart design');
    assert.equal(control.children.length,4);
    control.value='columns';
    await control.props.on.change();
    assert.deepEqual(JSON.parse(JSON.stringify(requests)),[['saveOverviewChartDesign',{id:'makers',design:'columns'}]]);
    assert.equal(d.chartDesigns.makers,'columns');
    assert.equal(redraws.length,0);
});
test('alternative categorical renderers retain correct counts, zero values and original filters',()=>{
    const {ctx,clicks}=setup();
    const c={id:'makers',title:'Manufacturers',rows:[{label:'Apple',count:3,filter:'maker:Apple'},{label:'Dell',count:1,filter:'maker:Dell'},{label:'Unknown',count:0,filter:'maker:Unknown'}]};
    for(const design of ['donut','columns','line','table','bars']){
        const chart=ctx.chartAlternativeBody(c,design,()=>{});
        const all=nodes(chart);
        if(design==='donut'){
            assert.ok(all.some(n=>n.tag==='circle'&&n.props['stroke-width']===21.5));
            assert.ok(all.some(n=>n.tag==='linearGradient'));
        }
        if(design==='line'){
            assert.equal(all.filter(n=>n.props.class==='fd-health-row').length,3);
            assert.equal(all.filter(n=>n.props.class==='fd-health-track').length,3);
            assert.ok(all.some(n=>String(n.props.style||'').includes('linear-gradient')));
        }
        const apple=all.find(n=>n.tag==='button'&&n.props['aria-label']==='Apple: 3 devices');
        const dell=all.find(n=>n.tag==='button'&&n.props['aria-label']==='Dell: 1 device');
        const zero=all.find(n=>n.tag==='button'&&n.props['aria-label']==='Unknown: 0 devices');
        assert.ok(apple&&dell&&zero,design);
        assert.equal(zero.props.disabled,true);
        apple.props.on.click();dell.props.on.click();
    }
    assert.deepEqual(clicks,Array.from({length:5},()=>['maker:Apple','maker:Dell']).flat());
});

test('timeline alternatives retain zeroes, avoid inventing unknown samples, and use time order',()=>{
    const code=view.slice(view.indexOf('function drawLine()'),view.indexOf('function statCard'));
    const points=Array.from({length:49},(_,i)=>({t:1700000000000+i*1800000,n:i===0||i===1||i===3?i:null}));
    for(const design of ['columns','line','step']){
        const e={getBoundingClientRect:()=>({width:500,height:175}),replaceChildren(...children){this.children=children}};
        vm.runInNewContext(code+'\ndrawLine()',{drawUserActivityHistory(){},line:{points,design},svg:element,$:()=>e,matchMedia:()=>({matches:false}),activeFamily:()=> 'default'});
        const marks=e.children.filter(n=>design==='columns'?n.tag==='rect'&&n.props.rx===1:n.tag==='polyline');
        assert.equal(marks.length,design==='columns'?3:2,design);
        assert.equal(e.children.filter(n=>n.props['data-tip']).length,3);
    }
});


test('List option is limited to appropriate cards and renderer shows only safe authorized links',()=>{
    const {ctx}=setup();
    for(const id of ['deviceActivity','patch','disk','uptime']){
        assert.ok(Array.from(ctx.chartDesignOptions(id,true),v=>v[0]).includes('list'));
        assert.ok(!Array.from(ctx.chartDesignOptions(id,false),v=>v[0]).includes('list'));
    }
    for(const id of ['makers','models','groups','osVersions','userActivity','systems'])assert.ok(!Array.from(ctx.chartDesignOptions(id,true),v=>v[0]).includes('list'));
    const opened=[];ctx.gotoDevice=id=>opened.push(id);
    const c={id:'disk',title:'System drive free space',rows:[],deviceList:{allowed:true,total:8,rows:[
        {id:'a',name:'Device A',platform:'Windows',on:true,value:'3% free',severity:'critical',canOpen:true},
        {id:'b',name:'Device B',platform:'Linux',on:false,value:'Not reported',severity:null,canOpen:false}
    ]}};
    const body=ctx.chartAlternativeBody(c,'list',()=>{}),all=nodes(body);
    const table=all.find(n=>n.tag==='table');assert.ok(table);
    const links=all.filter(n=>n.tag==='button'&&n.props.class==='fd-link');
    assert.equal(links.length,1);links[0].props.on.click();assert.deepEqual(opened,['a']);
    assert.ok(JSON.stringify(body).includes('Showing 2 of 8 matching devices'));
    assert.ok(JSON.stringify(body).includes('3% free'));assert.ok(JSON.stringify(body).includes('Not reported'));
    assert.ok(JSON.stringify(ctx.chartAlternativeBody({...c,deviceList:{allowed:false,rows:[],total:0}},'list',()=>{})).includes('Device-list permission'));
});
