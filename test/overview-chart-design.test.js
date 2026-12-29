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

test('optional charts have metric-aware defaults and every populated row reflows to full width',()=>{
    const {ctx}=setup();
    const ids=['userActivity','deviceActivity','groups','osVersions','patch','disk','uptime','makers','models','location'];
    const defaults=ids.map(id=>Array.from(ctx.optionalChartDefaults(id)));
    assert.deepEqual(defaults.map(x=>x[0]),['timeline','line','line','treemap','donut','columns','columns','line','line','split']);
    assert.equal(defaults[0][1],'large');
    const sizes=defaults.map(x=>x[1]);
    for(const width of [1600,1240,1100,900,800,620,619,390]){
        const spans=Array.from(ctx.optionalChartLayout(sizes,width));
        assert.equal(spans.length,ids.length);
        let sum=0;
        for(const span of spans){assert.ok(span>0&&span<=12);sum+=span;assert.ok(sum<=12);if(sum===12)sum=0;}
        assert.equal(sum,0,'complete rows at '+width);
    }
    assert.deepEqual(Array.from(ctx.optionalChartLayout(['large','small'],1600)),[9,3]);
    assert.deepEqual(Array.from(ctx.optionalChartLayout(['large','small'],1100)),[8,4]);
    assert.deepEqual(Array.from(ctx.optionalChartLayout(['medium'],1600)),[6]);
});
test('Matrix optional donut matches native thick dotted style and location has trusted/remote split',()=>{
    const {ctx}=setup();
    ctx.activeFamily=()=> 'matrix';
    const c={id:'makers',title:'Manufacturers',rows:[{label:'Dell',count:5,filter:'maker:Dell'}]};
    const parts=nodes(ctx.chartAlternativeBody(c,'donut',()=>{}));
    assert.ok(parts.some(n=>n.tag==='mask'&&n.props.id==='fd-alt-mask-makers'));
    assert.ok(parts.some(n=>n.tag==='circle'&&n.props['stroke-width']===21.5&&n.props.mask==='url(#fd-alt-mask-makers)'));
    ctx.me.locationCard=true;ctx.me.admin=false;
    const tree=ctx.renderOptionalOverview({extraCharts:[{id:'location'}],places:[{label:'Trusted',count:3,filter:'place:Trusted'},{label:'Remote',count:1,filter:'place:Remote'}]});
    const all=nodes(tree);
    assert.ok(all.some(n=>n.props['data-overview-design']==='split'));
    assert.equal(all.filter(n=>n.props.class==='fd-location-piece').length,2);
    assert.ok(all.some(n=>n.children.includes('3 · 75%')));
    assert.ok(all.some(n=>n.children.includes('1 · 25%')));
});

test('OS version treemap allocates proportional non-overlapping rectangles and omits zero cells',()=>{
  const {ctx}=setup();
  const rows=[{label:'A',count:14},{label:'B',count:5},{label:'C',count:5},{label:'D',count:0}];
  const layout=Array.from(ctx.osTreemapLayout(rows));assert.equal(layout.length,3);
  for(const t of layout){assert.ok(t.w>0&&t.h>0&&t.x>=0&&t.y>=0&&t.x+t.w<=1+1e-9&&t.y+t.h<=1+1e-9);assert.ok(Math.abs(t.w*t.h-t.row.count/24)<1e-9);}
  for(let i=0;i<layout.length;i++)for(let j=i+1;j<layout.length;j++){const a=layout[i],b=layout[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<1e-9||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<1e-9);}
  assert.equal(ctx.osTreemapLayout([]).length,0);
  assert.deepEqual(Array.from(ctx.chartDesignOptions('osVersions'),x=>x[0]),['default','columns','line']);assert.equal(Array.from(ctx.chartDesignOptions('osVersions'))[0][1],'Treemap');
});
