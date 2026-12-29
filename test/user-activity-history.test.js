'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createActivityHistory,ACTIVITY_STATES,ACTIVITY_INTERVAL}=require('../lib/tracker');
const {createService}=require('../lib/service');
const {fakeServer,windows,linux,admin,session}=require('./helpers');
test('activity timeline contains actual samples only; device and domain scope are enforced',()=>{
 let t=100*ACTIVITY_INTERVAL,history=createActivityHistory(()=>t);
 assert.equal(history.due(''),true);
 history.sample('',[['node//a','Active'],['node//b','Locked'],['node//offline',null]]);
 history.sample('other',[['node/other/a','Idle']]);
 const active=ACTIVITY_STATES.indexOf('Active'),locked=ACTIVITY_STATES.indexOf('Locked');
 assert.equal(history.due(''),false);
 t+=ACTIVITY_INTERVAL/2;
 assert.equal(history.sample('',[['node//a','Idle']]),false);
 let points=history.timeline('', ['node//a']).points;
 assert.equal(points.length,1);assert.equal(points[0].counts[active],1);assert.equal(points[0].counts[locked],0);
 assert.deepEqual(history.timeline('other',['node//a']).points[0].counts,ACTIVITY_STATES.map(()=>0));
 t+=2*ACTIVITY_INTERVAL;history.sample('',[['node//a','Idle'],['node//b','Locked']]);
 points=history.timeline('', ['node//a']).points;
 assert.equal(points.length,2);assert.equal(points[1].t-points[0].t,2.5*ACTIVITY_INTERVAL);
 assert.equal(points[1].counts[ACTIVITY_STATES.indexOf('Idle')],1);
 t+=24*60*60*1000+1;history.prune();assert.deepEqual(history.timeline('', ['node//a']).points,[]);
});
test('Overview User activity receives sampled time history without changing Statistics or leaking restricted nodes',async()=>{
 const {handler,docs}=fakeServer([windows('a'),windows('b'),linux('c')]);
 let t=Date.now();const s=createService({pluginHandler:handler,log(){},now:()=>t});
 await s.handle({pluginaction:'saveOverviewCards',cards:['userActivity']},session(admin));
 const req=(action,user=admin)=>s.handle({pluginaction:action},session(user));
 let overview=await req('overview'),statistics=await req('statistics');
 assert.ok(overview.extraCharts[0].history);assert.equal(overview.extraCharts[0].history.points.length,1);
 assert.deepEqual(overview.extraCharts[0].rows,statistics.charts[0].rows);
 assert.equal(Object.hasOwn(statistics.charts[0],'history'),false);
 const user={...admin,_id:'user//limited',siteadmin:0,links:{'node//a':{rights:0xffffffff}}};
 await s.handle({pluginaction:'saveOverviewCards',cards:['userActivity']},session(user));
 const limited=await req('overview',user);
 assert.equal(limited.extraCharts[0].history.points[0].counts.reduce((a,b)=>a+b,0),1);
 const d=docs.get('node//a');d.idletime=1200;docs.set('node//a',d);t+=ACTIVITY_INTERVAL;
 overview=await req('overview');
 assert.equal(overview.extraCharts[0].history.points.length,2);
 assert.equal(overview.extraCharts[0].history.points[1].counts[ACTIVITY_STATES.indexOf('Idle')],1);
});

test('enabling user activity records an observation immediately; background history samples while Overview is closed',async(t)=>{
    const {handler,docs,calls}=fakeServer([windows('a'),windows('b')]);
    let now=Date.now();
    t.mock.timers.enable({apis:['setInterval']});
    const s=createService({pluginHandler:handler,log(){},isActive:()=>true,now:()=>now});
    s.start();
    try{
        await s.handle({pluginaction:'saveOverviewCards',cards:['userActivity']},session(admin));
        const first=now;
        docs.get('node//a').idletime=1200;
        now+=ACTIVITY_INTERVAL;
        const before=calls.filter(c=>c[0]==='All'&&c[1]==='node').length;
        t.mock.timers.tick(60000);
        await new Promise(resolve=>setImmediate(resolve));
        assert.ok(calls.filter(c=>c[0]==='All'&&c[1]==='node').length>before,'background timer read actual device data');
        docs.get('node//a').idletime=0;
        const result=await s.handle({pluginaction:'overview'},session(admin));
        const points=result.extraCharts[0].history.points;
        assert.equal(points.length,2);
        assert.equal(points[0].t,first);
        assert.equal(points[1].t,now);
        assert.equal(points[1].counts[ACTIVITY_STATES.indexOf('Idle')],1);
        assert.equal(ACTIVITY_INTERVAL,5*60000);
    }finally{s.stop();}
});
