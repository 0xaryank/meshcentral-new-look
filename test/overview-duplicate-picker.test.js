'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createService } = require('../lib/service');
const { windows, fakeServer, session, admin } = require('./helpers');
const view = fs.readFileSync(path.join(__dirname, '../views/meshcentralnewlook.handlebars'), 'utf8');
const start = view.lastIndexOf("  if (me.tabs.includes('overview')) {",view.indexOf("    const charts = [...(me.tabs.includes('statistics')"));
const pickerCode = view.slice(start, view.indexOf('  // Split personal settings', start));
const designCode=view.slice(view.indexOf('function chartDesignOptions('),view.indexOf('function chartAlternativeBody('));

// Execute the production picker code with the same thin DOM fixture style as the
// existing theme renderer tests, backed by the real settings service.
const element = (tag, props, ...children) => ({
    tag, props, children:children.flat(3), checked:!!props.checked,
    disabled:!!props.disabled, hidden:!!props.hidden, value:props.value,
    replaceChildren(...next){this.children=next;},
    focus(){},
    append(...next){this.children.push(...next);}
});
const descendants = node => node && typeof node==='object' ? [node, ...node.children.flatMap(descendants)] : [];
const rowFor = (mine, label) => descendants(mine).find(n=>n.props.class==='fd-card-picker-row' && descendants(n).some(el=>el.props['aria-label']===label));
const textOf = n => [n.textContent,...n.children.flatMap(c=>typeof c==='string'?[c]:c&&typeof c==='object'?textOf(c):[])].filter(Boolean);
const noticeVisible = row => row.children.some(n=>n&&typeof n==='object'&&!n.hidden&&textOf(n).includes('Already added'));

test('Overview picker shows built-in card already added and keeps optional selection unique and removable', async () => {
    const { handler } = fakeServer([windows('w')]);
    const service = createService({pluginHandler:handler,log(){},isActive:()=>true});
    const request = (action,payload={})=>service.handle({pluginaction:action,...payload},session(admin));
    const render = async () => {
        const mine=element('div',{});
        const d=await request('settings');
        vm.runInNewContext(designCode+'\n'+pickerCode,{
            me:{tabs:['overview','statistics']},d,mine,h:element,
            status:id=>element('span',{id}),request
        });
        return mine;
    };
    let mine=await render();
    const builtIn=rowFor(mine,'Operating systems');
    assert.ok(builtIn,'missing built-in row');
    const builtInSwitch=descendants(builtIn).find(n=>n.tag==='input');
    const builtInDesign=descendants(builtIn).find(n=>n.tag==='select');
    assert.equal(builtInDesign,undefined);
    assert.equal(builtInSwitch.disabled,true);
    assert.equal(builtInSwitch.checked,true);
    assert.equal(noticeVisible(builtIn),true);

    let disk=rowFor(mine,'System drive free space');
    let input=descendants(disk).find(n=>n.tag==='input');
    assert.equal(noticeVisible(disk),false);
    const design=descendants(disk).find(n=>n.props['data-design-id']==='disk');
    const size=descendants(disk).find(n=>n.props['data-size-id']==='disk');
    assert.ok(design&&design.hidden&&size.hidden);
    input.checked=true;
    input.props.on.change();
    assert.equal(noticeVisible(disk),true);
    assert.equal(design.hidden,false);assert.equal(size.hidden,false);
    design.value='line';await design.props.on.change();size.value='large';size.props.on.change();
    input.props.on.change(); // repeated checked event must not duplicate the card
    const save=()=>descendants(mine).find(n=>n.tag==='button'&&n.children.includes('Save dashboard cards')).props.on.click();
    await save();
    assert.deepEqual((await request('settings')).overviewCards,['disk']);
    assert.deepEqual((await request('settings')).chartDesigns,{disk:'line'});
    assert.deepEqual((await request('overview')).chartSizes,{disk:'large'});
    assert.deepEqual((await request('overview')).extraCharts.map(c=>c.id),['disk']);

    mine=await render();
    disk=rowFor(mine,'System drive free space');
    input=descendants(disk).find(n=>n.tag==='input');
    assert.equal(input.checked,true);
    assert.equal(noticeVisible(disk),true);
    input.checked=false;
    input.props.on.change();
    assert.equal(noticeVisible(disk),false);
    assert.equal(descendants(disk).find(n=>n.tag==='select').hidden,true);
    await save();
    assert.deepEqual((await request('overview')).extraCharts,[]);
});
