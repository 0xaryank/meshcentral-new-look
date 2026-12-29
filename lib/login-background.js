'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { UserError } = require('./util');
const { nativeLoginAssets } = require('./native-login-integration');
const { validateAppearance }=require('./appearance');
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FRAME_PIXELS = 180000000;
const MAX_FRAMES = 180;
const CHUNK = 65536;
const TTL = 180000;
const TYPES = new Set(['image/png', 'image/jpeg', 'image/gif']);
const FILE = 'mcd-login-background.css';
const EMPTY = '/* mcd-login-background v1 empty */\n';
const COPY_FILE='mcd-login-text.json';
const DEFAULT_SUBTITLE='MeshCentral';
const DEFAULT_HEADING="This is the login you’re looking for.";
function validHeading(value) { return typeof value==='string' && value.trim().length>0 && value.trim().length<=64 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value); }

function validSubtitle(value) { return typeof value==='string' && value.trim().length<=64 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value); }

const fail = (message = 'Choose a valid PNG, JPG or GIF, up to 5 MB and 2560 × 1440 pixels.') => { throw new UserError(message); };
const dimensions = (w,h) => Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 && w <= 2560 && h <= 1440;
function validateImage(type, encoded, expected) {
    if (!TYPES.has(type) || typeof encoded !== 'string' || encoded.length !== Math.ceil(expected/3)*4 ||
        !Number.isInteger(expected) || expected <= 0 || expected > MAX_BYTES ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) fail();
    const data = Buffer.from(encoded,'base64');
    if (data.length !== expected || data.toString('base64') !== encoded) fail();
    let width, height, frames = 1;
    if (type === 'image/png') {
        if (data.length < 45 || !data.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) ||
            data.readUInt32BE(8)!==13 || data.toString('ascii',12,16)!=='IHDR') fail();
        width = data.readUInt32BE(16); height = data.readUInt32BE(20);
        if (!dimensions(width,height)) fail();
        let image = false, end = false;
        for (let at=8;at<data.length;) {
            if (at+12>data.length) fail();
            const n=data.readUInt32BE(at), kind=data.toString('ascii',at+4,at+8);
            if (n>MAX_BYTES || at+12+n>data.length || !/^[a-zA-Z]{4}$/.test(kind) || kind==='acTL' || kind==='fcTL' || kind==='fdAT') fail();
            if (kind==='IDAT' && n>0) image=true;
            at+=n+12;
            if (kind==='IEND') { if(n!==0 || at!==data.length) fail(); end=true; break; }
        }
        if (!image || !end) fail();
    } else if (type === 'image/jpeg') {
        if (data.length < 12 || data.readUInt16BE(0)!==0xffd8 || data.readUInt16BE(data.length-2)!==0xffd9) fail();
        let scan=false;
        for (let at=2;at+3<data.length;) {
            if (data[at++]!==0xff) fail();
            while(at<data.length && data[at]===0xff) at++;
            const marker=data[at++];
            if (marker===0xd9 || marker===0x00 || marker===0xd8 || at+2>data.length) fail();
            const n=data.readUInt16BE(at);
            if(n<2 || at+n>data.length) fail();
            if ([0xc0,0xc1,0xc2,0xc3].includes(marker)) {
                if(n<8) fail();
                height=data.readUInt16BE(at+3);width=data.readUInt16BE(at+5);
                if(!dimensions(width,height)) fail();
            }
            if(marker===0xda) { scan=true;break; }
            at+=n;
        }
        if(!scan || !dimensions(width,height)) fail();
    } else {
        if (data.length<20 || !['GIF87a','GIF89a'].includes(data.toString('ascii',0,6))) fail();
        width=data.readUInt16LE(6);height=data.readUInt16LE(8);
        if(!dimensions(width,height)) fail();
        let at=13, budget=0, trailer=false;
        frames=0;
        const packed=data[10]; if(packed&128) at+=3*(1<<((packed&7)+1));
        const subblocks=()=>{ for(;;){if(at>=data.length)fail();const n=data[at++];if(n===0)return;if(at+n>data.length)fail();at+=n;} };
        while(at<data.length){
            const kind=data[at++];
            if(kind===0x3b){trailer=at===data.length;break;}
            if(kind===0x21){if(at>=data.length)fail();at++;subblocks();continue;}
            if(kind!==0x2c || at+9>data.length)fail();
            const x=data.readUInt16LE(at),y=data.readUInt16LE(at+2),w=data.readUInt16LE(at+4),h=data.readUInt16LE(at+6),flags=data[at+8];at+=9;
            if(!dimensions(w,h)||x+w>width||y+h>height)fail();
            if(++frames>MAX_FRAMES || (budget+=width*height)>MAX_FRAME_PIXELS) fail('This GIF has too many frames or is too large to display safely. Shorten or resize it.');
            if(flags&128)at+=3*(1<<((flags&7)+1));
            if(at>=data.length||data[at]<2||data[at]>8)fail();
            at++;subblocks();
        }
        if(!trailer || frames===0)fail();
    }
    return {type,bytes:data.length,width,height,frames};
}
function createLoginBackground(server) {
    const uploads = new Map(), busy = new Set();
    function admin(session) {
        const id=session?.domain?.id, u=session?.user;
        if (typeof id!=='string' || u?.siteadmin!==0xffffffff || typeof u._id!=='string' || !u._id.startsWith('user/'+id+'/')) {
            fail('Only full administrators can change the sign-in background.');
        }
        return id;
    }
    function target(session) {
        const id=admin(session), domains=server.config?.domains;
        if(!domains || !Object.prototype.hasOwnProperty.call(domains,id))return null;
        const d=domains[id], owned=nativeLoginAssets(server,d), local=owned?.root || session.domain.webpublicpath || d.webpublicpath;
        // Never expose one tenant's background through the shared public folder.
        const root=local || (id==='' && Object.keys(domains).length===1 ? server.webPublicOverridePath : null);
        if(typeof root!=='string')return null;
        try {
            const base=fs.realpathSync(root);
            if(local) {
                if(server.webPublicOverridePath && fs.existsSync(server.webPublicOverridePath) && fs.realpathSync(server.webPublicOverridePath)===base)return null;
                for(const [other,cfg] of Object.entries(domains)){
                    if(other!==id && cfg.webpublicpath && fs.existsSync(cfg.webpublicpath) && fs.realpathSync(cfg.webpublicpath)===base)return null;
                }
            }
            const styles=fs.realpathSync(path.join(base,'styles'));
            if(styles!==path.join(base,'styles') || !fs.existsSync(path.join(base,owned?.css || 'styles/custom.css')))return null;
            const script=path.join(base,owned?.script || 'scripts/custom.js');
            if(!fs.existsSync(script)||fs.statSync(script).size>262144||!fs.readFileSync(script,'utf8').includes(FILE))return null;
            fs.accessSync(styles,fs.constants.W_OK);
            const file=path.join(styles,FILE);
            if(fs.existsSync(file)){
                const st=fs.lstatSync(file);
                if(!st.isFile() || st.size>2*Math.ceil(MAX_BYTES/3)*4+8192)return null;
                const buf=Buffer.alloc(256), fd=fs.openSync(file,'r');
                try {fs.readSync(fd,buf,0,buf.length,0);} finally {fs.closeSync(fd);}
                if(!buf.toString('utf8').startsWith('/* mcd-login-background v1 '))return null;
            }
            return file;
        }catch(e){return null;}
    }
    function copyLocation(file) {
        const dest=path.join(path.dirname(file),COPY_FILE);
        if(fs.existsSync(dest)) {
            const st=fs.lstatSync(dest);
            if(!st.isFile()||st.size>2048)fail('The login heading file is not a supported settings file.');
            let data;try{data=JSON.parse(fs.readFileSync(dest,'utf8'));}catch(e){fail('The login heading file is not a supported settings file.');}
            if(data?.schema!=='mcd-login-copy-v1'||!validHeading(data.heading)||(Object.hasOwn(data,'subtitle')&&!validSubtitle(data.subtitle)))fail('The login heading file is not a supported settings file.');
        }
        return dest;
    }
    function loginCopy(file) {
        const defaults={heading:DEFAULT_HEADING,subtitle:DEFAULT_SUBTITLE};
        try {
            const dest=copyLocation(file);
            if(!fs.existsSync(dest))return defaults;
            const data=JSON.parse(fs.readFileSync(dest,'utf8'));
            return {heading:data.heading,subtitle:data.subtitle??DEFAULT_SUBTITLE};
        } catch(e){return defaults;}
    }
    function readWallpapers(file) {
        const empty={dark:null,light:null};
        if(!fs.existsSync(file))return empty;
        const css=fs.readFileSync(file,'utf8');
        const parse=(m)=>{
            if(!m)return null;
            const [,type,bytes,width,height,frames,encoded]=m;
            if(encoded.length!==Math.ceil(Number(bytes)/3)*4||Number(bytes)>MAX_BYTES)return null;
            return {type,bytes:+bytes,width:+width,height:+height,frames:+frames,encoded};
        };
        const legacy=parse(/^\/\* mcd-login-background v1 mime=(image\/(?:png|jpeg|gif)) bytes=(\d+) width=(\d+) height=(\d+) frames=(\d+) \*\/\n[^\n]*url\("data:image\/(?:png|jpeg|gif);base64,([A-Za-z0-9+/=]+)"\)/.exec(css));
        if(legacy)return {dark:legacy,light:legacy};
        for(const mode of ['dark','light']){
            const pattern=new RegExp('/\\* mcd-login-mode '+mode+' mime=(image/(?:png|jpeg|gif)) bytes=(\\d+) width=(\\d+) height=(\\d+) frames=(\\d+) \\*/\\n[^\\n]*url\\("data:image/(?:png|jpeg|gif);base64,([A-Za-z0-9+/=]+)"\\)');
            empty[mode]=parse(pattern.exec(css));
        }
        return empty;
    }
    function wallpaperCss(slots){
        if(!slots.dark&&!slots.light)return EMPTY;
        let css='/* mcd-login-background v1 modes */\n';
        for(const mode of ['dark','light']){
            const m=slots[mode];if(!m)continue;
            const selector='body#body.login.mcd-auth.mcd-login-picture:not(.mcd-login-background-hidden)'+(mode==='dark'?':not(.mcd-auth-light)':'.mcd-auth-light');
            css+='/* mcd-login-mode '+mode+' mime='+m.type+' bytes='+m.bytes+' width='+m.width+' height='+m.height+' frames='+m.frames+' */\n'+selector+' {background-image:linear-gradient(#0006,#0006),url("data:'+m.type+';base64,'+m.encoded+'")!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;background-attachment:fixed!important;}\n';
        }
        if(Object.values(slots).some(m=>m?.type==='image/gif'))css+='@media(prefers-reduced-motion:reduce){body.mcd-auth #mcd-login-background-toggle{display:none!important}}\n';
        return css;
    }
    function publicWallpaper(m){if(!m)return {enabled:false};const {encoded,...meta}=m;return {enabled:true,...meta};}
    function status(session) {
        const file=target(session);
        if(!file)return {available:false,enabled:false,maxBytes:MAX_BYTES,heading:DEFAULT_HEADING,subtitle:DEFAULT_SUBTITLE,wallpapers:{dark:{enabled:false},light:{enabled:false}}};
        const slots=readWallpapers(file),wallpapers={dark:publicWallpaper(slots.dark),light:publicWallpaper(slots.light)};
        return {available:true,maxBytes:MAX_BYTES,...loginCopy(file),...publicWallpaper(slots.dark||slots.light),wallpapers};
    }
    function modeFor(command){const mode=command?.mode;if(mode===undefined)return 'both';if(mode!=='dark'&&mode!=='light')fail('Choose Light or Dark.');return mode;}
    function need(session){const file=target(session);if(!file)fail('Login appearance requires the supported native sign-in integration in a domain-specific, writable public folder.');return file;}
    function discard(id){ const u=uploads.get(id);if(u) clearTimeout(u.timer);uploads.delete(id); }
    function begin(session,command){
        const id=admin(session);need(session);const mode=modeFor(command);
        if(busy.has(id))fail('A background change is already in progress.');
        if(!TYPES.has(command.type)||!Number.isInteger(command.size)||command.size<1||command.size>MAX_BYTES)fail();
        const previous=uploads.get(id);
        if(previous && (previous.user!==session.user._id || previous.ws!==session.ws))fail('Another administrator is uploading a background. Try again shortly.');
        discard(id);
        const upload={token:crypto.randomBytes(24).toString('hex'),user:session.user._id,ws:session.ws,mode,type:command.type,size:command.size,length:Math.ceil(command.size/3)*4,next:0,chunks:[]};
        upload.timer=setTimeout(()=>{if(uploads.get(id)===upload)discard(id);},TTL);upload.timer.unref?.();
        uploads.set(id,upload);
        return {token:upload.token,chunkSize:CHUNK};
    }
    function getUpload(session,command){
        const id=admin(session),u=uploads.get(id);
        if(!u||u.user!==session.user._id||u.ws!==session.ws||u.token!==command.token)fail('Upload expired. Choose the image again.');
        return {id,u};
    }
    function chunk(session,command) {
        const {id,u}=getUpload(session,command),part=command.data;
        if(typeof part!=='string'||!part.length||part.length>CHUNK||part.length%4!==0||command.offset!==u.next||
            u.next+part.length>u.length||!/^[A-Za-z0-9+/]+={0,2}$/.test(part)||(part.includes('=')&&u.next+part.length!==u.length)){
            discard(id);fail('Invalid upload. Choose the image again.');
        }
        u.chunks.push(part);u.next+=part.length;
        return {received:u.next};
    }
    async function atomic(file, css){
        const temp=path.join(path.dirname(file),'.mcd-bg-'+crypto.randomBytes(12).toString('hex')+'.tmp');
        try {await fs.promises.writeFile(temp,css,{flag:'wx',mode:0o644});await fs.promises.rename(temp,file);}
        finally {await fs.promises.unlink(temp).catch(()=>{});}
    }
    async function finish(session,command){
        const {id,u}=getUpload(session,command),file=need(session);
        if(busy.has(id))fail('A background change is already in progress.');
        discard(id);
        if(u.next!==u.length)fail('Incomplete upload. Choose the image again.');
        const encoded=u.chunks.join(''),meta=validateImage(u.type,encoded,u.size);
        busy.add(id);
        try{
            const slots=readWallpapers(file), image={...meta,encoded};
            if(u.mode==='both'){slots.dark=image;slots.light=image;}else slots[u.mode]=image;
            await atomic(file,wallpaperCss(slots));
        }finally{busy.delete(id);}
        return status(session);
    }
    async function reset(session,command){
        const id=admin(session),file=need(session),mode=modeFor(command);
        if(busy.has(id))fail('A background change is already in progress.');
        discard(id);busy.add(id);
        try{const slots=readWallpapers(file);if(mode==='both'){slots.dark=null;slots.light=null;}else slots[mode]=null;await atomic(file,wallpaperCss(slots));}finally{busy.delete(id);}
        return status(session);
    }
    async function saveHeading(session,command) {
        const id=admin(session), file=need(session), dest=copyLocation(file);
        if(!validHeading(command.heading))fail('Enter a plain sign-in heading of 1–64 characters.');
        if(busy.has(id))fail('A background change is already in progress.');
        busy.add(id);
        try{
            const previous=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest,'utf8')):{};
            await atomic(dest,JSON.stringify({...previous,schema:'mcd-login-copy-v1',heading:command.heading.trim()})+'\n');
        }
        finally{busy.delete(id);}
        return status(session);
    }
    async function saveSubtitle(session,command) {
        const id=admin(session),file=need(session),dest=copyLocation(file);
        if(!validSubtitle(command.subtitle))fail('Enter a plain sign-in subtitle of up to 64 characters, or leave it blank to hide.');
        if(busy.has(id))fail('A background change is already in progress.');
        busy.add(id);
        try{
            const previous=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest,'utf8')):{heading:DEFAULT_HEADING};
            await atomic(dest,JSON.stringify({...previous,schema:'mcd-login-copy-v1',subtitle:command.subtitle.trim()})+'\n');
        }finally{busy.delete(id);}
        return status(session);
    }
    async function saveDefaultAppearance(session, input) {
        const id=admin(session), file=target(session);
        if(!file)return false; // A custom sign-in integration may be unsupported; leave it alone.
        const {mode,background,accent,family}=validateAppearance(input), dest=copyLocation(file);
        if(busy.has(id))fail('A background change is already in progress.');
        busy.add(id);
        try {
            const previous=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest,'utf8')):{heading:DEFAULT_HEADING};
            await atomic(dest,JSON.stringify({...previous,schema:'mcd-login-copy-v1',appearance:{mode,background,accent,...(family?{family}:{})}})+'\n');
        } finally {busy.delete(id);}
        return true;
    }
    return {status,begin,chunk,finish,reset,saveHeading,saveSubtitle,saveDefaultAppearance,stop(){for(const id of uploads.keys())discard(id);}};
}
module.exports={createLoginBackground,validateImage,MAX_BYTES};
