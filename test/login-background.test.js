'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),os=require('os');
const {createLoginBackground,validateImage,MAX_BYTES}=require('../lib/login-background');
const gif=Buffer.from('47494638396101000100800000000000ffffff21ff0b4e45545343415045322e30030100000021f904000a0000002c000000000100010000020244010021f904000a0000002c00000000010001000002024c01003b','hex');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf9sAAAAASUVORK5CYII=','base64');
function fixture(){
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'mcd-bg-test-'));
 fs.mkdirSync(path.join(base,'scripts'));fs.mkdirSync(path.join(base,'styles'));
 fs.writeFileSync(path.join(base,'scripts','custom.js'),'mcd-login-background.css');
 fs.writeFileSync(path.join(base,'styles','custom.css'),'');
 const config={domains:{'':{}}},server={config,webPublicOverridePath:base},svc=createLoginBackground(server);
 const session={domain:{id:''},user:{_id:'user//admin',siteadmin:0xffffffff},ws:{}};
 return {base,server,svc,session,cleanup(){svc.stop();fs.rmSync(base,{recursive:true,force:true})}};
}
test('valid bounded animated GIF and PNG',()=>{
 assert.equal(validateImage('image/gif',gif.toString('base64'),gif.length).frames,2);
 assert.equal(validateImage('image/png',png.toString('base64'),png.length).width,1);
});
test('reject MIME mismatch, SVG, truncation, oversized canvas, frame budget and noncanonical data',()=>{
 assert.throws(()=>validateImage('image/png',gif.toString('base64'),gif.length));
 assert.throws(()=>validateImage('image/svg+xml',gif.toString('base64'),gif.length));
 const truncated=gif.subarray(0,-1);assert.throws(()=>validateImage('image/gif',truncated.toString('base64'),truncated.length));
 const huge=Buffer.from(gif);huge.writeUInt16LE(3000,6);assert.throws(()=>validateImage('image/gif',huge.toString('base64'),huge.length));
 const frames=Buffer.concat([gif.subarray(0,38),...Array.from({length:181},()=>gif.subarray(38,53)),Buffer.from([0x3b])]);assert.throws(()=>validateImage('image/gif',frames.toString('base64'),frames.length));
 assert.throws(()=>validateImage('image/gif',gif.toString('base64')+' ',gif.length));
});
test('admin upload through bounded chunk, CSS constrained, reset',async()=>{
 const x=fixture();try{
 assert.equal(x.svc.status(x.session).available,true);assert.equal(x.svc.status(x.session).enabled,false);
 const start=x.svc.begin(x.session,{type:'image/gif',size:gif.length});
 const data=gif.toString('base64'); x.svc.chunk(x.session,{token:start.token,offset:0,data});
 const result=await x.svc.finish(x.session,{token:start.token});
 assert.equal(result.enabled,true);assert.equal(result.frames,2);
 const css=fs.readFileSync(path.join(x.base,'styles','mcd-login-background.css'),'utf8');
 assert.ok(css.includes('data:image/gif;base64,'+data));assert.ok(css.includes('prefers-reduced-motion'));
 assert.equal((await x.svc.reset(x.session)).enabled,false);
 }finally{x.cleanup()}
});
test('non-admin and cross-domain denied; shared path rejected for multiple domains; byte and offset bounds',async()=>{
 const x=fixture();try{
 const no={...x.session,user:{_id:'user//limited',siteadmin:0}};
 assert.throws(()=>x.svc.begin(no,{type:'image/gif',size:gif.length}),/Only full administrators/);
 await assert.rejects(()=>x.svc.reset(no),/Only full administrators/);
 const cross={...x.session,user:{_id:'user/other/admin',siteadmin:0xffffffff}};
 assert.throws(()=>x.svc.status(cross));
 assert.throws(()=>x.svc.begin(x.session,{type:'image/gif',size:MAX_BYTES+1}));
 const start=x.svc.begin(x.session,{type:'image/gif',size:gif.length});
 assert.throws(()=>x.svc.chunk({...x.session,ws:{}},{token:start.token,offset:0,data:gif.toString('base64')}));
 assert.throws(()=>x.svc.chunk(x.session,{token:start.token,offset:4,data:gif.toString('base64')}));
 x.server.config.domains.other={};
 assert.equal(x.svc.status(x.session).available,false);
 }finally{x.cleanup()}
});
test('admin-only heading, plain text, limits, independent from background reset',async()=>{
 const x=fixture();try{
 assert.equal(x.svc.status(x.session).heading,"This is the login you’re looking for.");
 const result=await x.svc.saveHeading(x.session,{heading:'  Back to the grind.  '});
 assert.equal(result.heading,'Back to the grind.');
 let content=JSON.parse(fs.readFileSync(path.join(x.base,'styles','mcd-login-text.json'),'utf8'));
 assert.equal(content.schema,'mcd-login-copy-v1');assert.equal(content.heading,'Back to the grind.');
 assert.equal((await x.svc.reset(x.session)).heading,'Back to the grind.');
 await assert.rejects(()=>x.svc.saveHeading(x.session,{heading:'a'.repeat(65)}));
 await assert.rejects(()=>x.svc.saveHeading(x.session,{heading:'a\nb'}));
 await assert.rejects(()=>x.svc.saveHeading({...x.session,user:{_id:'user//limited',siteadmin:0}},{heading:'Oops'}));
 assert.equal((await x.svc.saveHeading(x.session,{heading:"This is the login you’re looking for."})).heading,"This is the login you’re looking for.");
 }finally{x.cleanup()}
});
test('public sign-in mode defaults are admin-only, allow-listed and independent of heading',async()=>{
 const x=fixture();try{
  const appearance={mode:'light',background:'ice',accent:'olive'};
  await x.svc.saveDefaultAppearance(x.session,appearance);
  await x.svc.saveHeading(x.session,{heading:'Sign in'});
  let content=JSON.parse(fs.readFileSync(path.join(x.base,'styles','mcd-login-text.json'),'utf8'));
  assert.deepEqual(content.appearance,appearance);assert.equal(content.heading,'Sign in');
  await assert.rejects(()=>x.svc.saveDefaultAppearance({...x.session,user:{_id:'user//limited',siteadmin:0}},appearance));
  await assert.rejects(()=>x.svc.saveDefaultAppearance(x.session,{mode:'light',background:'black',accent:'olive'}));
 }finally{x.cleanup()}
});

test('sign-in subtitle defaults to MeshCentral, supports hide and reset, and preserves other settings',async()=>{
 const x=fixture();try{
  assert.equal(x.svc.status(x.session).subtitle,'MeshCentral');
  await x.svc.saveHeading(x.session,{heading:'Welcome back'});
  await x.svc.saveDefaultAppearance(x.session,{mode:'light',background:'ice',accent:'olive'});
  const result=await x.svc.saveSubtitle(x.session,{subtitle:'  Example IT  '});
  assert.equal(result.subtitle,'Example IT');
  assert.equal(result.heading,'Welcome back');
  const saved=JSON.parse(fs.readFileSync(path.join(x.base,'styles','mcd-login-text.json'),'utf8'));
  assert.deepEqual(saved.appearance,{mode:'light',background:'ice',accent:'olive'});
  assert.equal(saved.subtitle,'Example IT');
  assert.equal((await x.svc.reset(x.session)).subtitle,'Example IT');
  assert.equal((await x.svc.saveSubtitle(x.session,{subtitle:''})).subtitle,'');
  assert.equal((await x.svc.saveHeading(x.session,{heading:'Sign in'})).subtitle,'');
  assert.equal((await x.svc.saveSubtitle(x.session,{subtitle:'MeshCentral'})).subtitle,'MeshCentral');
  for(const subtitle of [null,'a'.repeat(65),'a\nb','a\u202eb']) await assert.rejects(()=>x.svc.saveSubtitle(x.session,{subtitle}));
  await assert.rejects(()=>x.svc.saveSubtitle({...x.session,user:{_id:'user//limited',siteadmin:0}},{subtitle:'Forbidden'}),/Only full administrators/);
  await assert.rejects(()=>x.svc.saveSubtitle({...x.session,user:{_id:'user/other/admin',siteadmin:0xffffffff}},{subtitle:'Forbidden'}));
  assert.equal(x.svc.status(x.session).subtitle,'MeshCentral');
 }finally{x.cleanup()}
});

test('separate light and dark wallpaper uploads and resets preserve the other slot, including legacy migration',async()=>{
 const x=fixture();try{
  async function upload(type,data,mode){const start=x.svc.begin(x.session,{type,size:data.length,...(mode?{mode}:{})});x.svc.chunk(x.session,{token:start.token,offset:0,data:data.toString('base64')});return x.svc.finish(x.session,{token:start.token});}
  let r=await upload('image/png',png);assert(r.wallpapers.dark.enabled);assert(r.wallpapers.light.enabled);
  r=await upload('image/gif',gif,'dark');assert.equal(r.wallpapers.dark.type,'image/gif');assert.equal(r.wallpapers.light.type,'image/png');
  let css=fs.readFileSync(path.join(x.base,'styles','mcd-login-background.css'),'utf8');
  assert.match(css,/:not\(\.mcd-auth-light\)/);assert.match(css,/\.mcd-auth-light\s*\{/);
  r=await x.svc.reset(x.session,{mode:'light'});assert(r.wallpapers.dark.enabled);assert(!r.wallpapers.light.enabled);
  r=await x.svc.reset(x.session,{mode:'dark'});assert(!r.wallpapers.dark.enabled);assert(!r.wallpapers.light.enabled);
  assert.throws(()=>x.svc.begin(x.session,{type:'image/png',size:png.length,mode:'anything'}));
  await assert.rejects(()=>x.svc.reset(x.session,{mode:'anything'}));
 }finally{x.cleanup()}
});

test('managed public appearance remembers the validated theme family for standalone documents',async()=>{
 const x=fixture();try{
  await x.svc.saveDefaultAppearance(x.session,{family:'matrix',mode:'light',background:'white',accent:'gray'});
  const saved=JSON.parse(fs.readFileSync(path.join(x.base,'styles','mcd-login-text.json'),'utf8'));
  assert.deepEqual(saved.appearance,{family:'matrix',mode:'light',background:'white',accent:'gray'});
 }finally{x.cleanup()}
});
