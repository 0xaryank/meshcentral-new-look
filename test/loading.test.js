'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const view = fs.readFileSync(path.join(__dirname, '../views/meshcentralnewlook.handlebars'), 'utf8');
const loadingCode = view.slice(view.indexOf('let loadingWait='), view.indexOf('const LABELS ='));
test('loading waits 280ms, identifies initial load and keeps existing content interactive only once ready', () => {
    for (const children of [0, 2]) {
        const attrs = {}, loader = { hidden: true, toggleAttribute(name, on) { this[name] = on; } };
        const app = { childElementCount: children, inert: false, setAttribute: (k, v) => { attrs[k] = v; } };
        let delay, show;
        const sandbox = { app, $: () => loader, setTimeout: (fn, ms) => { delay = ms; show = fn; return 1; }, clearTimeout() {} };
        vm.createContext(sandbox); vm.runInContext(loadingCode, sandbox);
        vm.runInContext('beginLoading()', sandbox);
        assert.equal(delay, 280);
        assert.equal(loader.hidden, true);
        assert.equal(loader['data-initial'], children === 0);
        assert.equal(app.inert, true);
        assert.equal(attrs['aria-busy'], 'true');
        show(); assert.equal(loader.hidden, false);
        vm.runInContext('endLoading()', sandbox);
        assert.equal(loader.hidden, true); assert.equal(app.inert, false);
        assert.equal(attrs['aria-busy'], 'false');
    }
});
test('changing tabs keeps the current DOM until the new view is ready', () => {
    let cleared = false, requested = false;
    const code = view.slice(view.indexOf('function open(id,'), view.indexOf('function show(filter)'));
    const sandbox = {
        me: { tabs: ['overview', 'statistics'], hostTheme: true, appearance: {} }, tab: 'statistics',
        LABELS: { overview: 'Overview', statistics: 'Statistics' }, app: { replaceChildren() { cleared = true; } },
        $: () => ({ style: {} }), applyAppearance() {}, sessionStorage: { setItem() {} },
        document: { body: { classList: { toggle() {} } } }, menu() {}, closeDialog() {},
        beginLoading() {}, window: { scrollTo() {} }, refresh(first) { requested = first; }
    };
    vm.createContext(sandbox);vm.runInContext(code + "\nopen('overview')", sandbox);
    assert.equal(requested, true);assert.equal(cleared, false);
});

test('initial iframe seeds the host canvas before its first paint', () => {
    const script = /<script id="fdThemeSeed">([\s\S]*?)<\/script>/.exec(view);
    assert.ok(script, 'missing first-paint theme seed');
    const tokens = {};
    const parent = { document: {body: {classList:{contains:name=>name==='meshcentralnewlook-theme'||name==='mcd-family-matrix'}}}, getComputedStyle:()=>({getPropertyValue:(name)=>({'--mcd-canvas':'#1B1E3D','--mcd-surface':'70 72 89','--mcd-accent':'#5900A4','--mcd-focus':'#d59aff','--mcd-gradient':'linear-gradient(95deg, #5900A4, #8F02E0)'})[name]||''}) };
    const familyClasses=new Set();
    const document = { documentElement:{classList:{toggle:(name,value)=>value?familyClasses.add(name):familyClasses.delete(name)},style:{setProperty:(k,v)=>{tokens[k]=v}}} };
    vm.runInNewContext(script[1],{window:{parent},document});
    assert(familyClasses.has('mcd-family-matrix'));
    assert.equal(tokens['--mcd-canvas'],'#1B1E3D');
    assert.equal(tokens['--mcd-surface'],'70 72 89');
    assert.match(tokens['--mcd-gradient'],/^linear-gradient/);
});
