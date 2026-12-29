/* Pure presentation on MeshCentral login2 template. No form handling. */
// Seed the loading canvas before the login body is parsed; scoped CSS only.
try {
 if(localStorage.getItem('meshcentralnewlook.loginMode.v1')==='light')document.documentElement?.classList?.add('mcd-login-seed-light');
 if(/\/terms\/?$/.test(window.location?.pathname||''))document.documentElement?.classList?.add('mcd-info-seed');
}catch(error){}
document.addEventListener('DOMContentLoaded',async function(){
 if(!document.body.classList.contains('login')||!document.getElementById('loginpanelform')){await mcdNativeInfo();return;}
 const release=()=>document.body.classList.add('mcd-login-release');
 const cell=document.getElementById('logincell');if(!cell){release();return;}
 // An uncached, owned preference document must be present before applying any login styling.
 let value, timer;
 const controller=typeof AbortController==='function'?new AbortController():null;
 try {
  if(controller)timer=setTimeout(()=>controller.abort(),5000);
  const response=await fetch('styles/mcd-login-text.json?v='+Date.now(),{cache:'no-store',...(controller?{signal:controller.signal}:{})});
  if(!response.ok){release();return;}value=await response.json();
 }catch(error){release();return;}finally{if(timer)clearTimeout(timer);}
 if(value?.schema!=='mcd-login-copy-v1'){release();return;}
 const title=Array.from(cell.children).find(n=>n.tagName==='DIV'&&n.style.fontSize==='46px');
 if(title)title.classList.add('mcd-original-brand');
 document.body.classList.add('mcd-auth','mcd-default-wallpaper');
 // This public preference is local to this login origin and never changes
 // an authenticated user's account settings or the administrator's defaults.
 const modeKey='meshcentralnewlook.loginMode.v1';
 let savedMode;
 try{savedMode=localStorage.getItem(modeKey);}catch(error){}
 let mode=['dark','light'].includes(savedMode)?savedMode:(value?.appearance?.mode==='light'?'light':'dark');
 const modeToggle=document.createElement('button');modeToggle.type='button';modeToggle.id='mcd-login-mode-toggle';
 function applyMode(){
  const light=mode==='light', target=light?'dark':'light';
  // This only seeds the next document's loading screen in this tab. It
  // does not save the server's default into the user's account preference.
  try{window.sessionStorage?.setItem('meshcentralnewlook.authRenderMode.v1',mode);}catch(error){}
  document.body.classList.toggle('mcd-auth-light',light);
  const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42"/>';
  const moon='<path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/>';
  modeToggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(light?moon:sun)+'</svg>';
  modeToggle.setAttribute('aria-label','Switch to '+target+' mode');
  modeToggle.title='Switch to '+target+' mode';
 }
 applyMode();
 modeToggle.addEventListener('click',function(){
  mode=mode==='light'?'dark':'light';applyMode();applyLoginBackdrop();
  try{localStorage.setItem(modeKey,mode);localStorage.setItem('meshcentralnewlook.loginModePending',mode);}catch(error){}
 });
 document.body.append(modeToggle);
 const bgLink=document.createElement('link');bgLink.rel='stylesheet';bgLink.href='styles/mcd-login-background.css?v='+Date.now();
 function applyLoginBackdrop(){
  let custom=false,animated=false;
  try{
   for(const rule of Array.from(bgLink.sheet?.cssRules||[])){
    const image=rule.style?.getPropertyValue('background-image')||'';
    if(!image.includes('url('))continue;
    const selector=rule.selectorText||'';
    const darkOnly=selector.includes(':not(.mcd-auth-light)');
    const lightOnly=!darkOnly&&selector.includes('.mcd-auth-light');
    if((darkOnly&&mode!=='dark')||(lightOnly&&mode!=='light'))continue;
    custom=true;animated=image.includes('image/gif');
   }
  }catch(error){custom=false;}
  const reduced=custom&&animated&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.toggle('mcd-login-picture',custom);
  document.body.classList.toggle('mcd-login-gif',custom&&animated&&!reduced);
  document.body.classList.toggle('mcd-login-background-hidden',reduced);
  document.body.classList.toggle('mcd-default-wallpaper',!custom||reduced);
  bgToggle.textContent='Hide background';
 }
 const bgToggle=document.createElement('button');bgToggle.type='button';bgToggle.id='mcd-login-background-toggle';bgToggle.textContent='Hide background';
 bgToggle.addEventListener('click',function(){const hidden=document.body.classList.toggle('mcd-login-background-hidden');document.body.classList.toggle('mcd-default-wallpaper',hidden);bgToggle.textContent=hidden?'Show background':'Hide background';});
 bgLink.addEventListener('load',applyLoginBackdrop,{once:true});
 bgLink.addEventListener('error',applyLoginBackdrop,{once:true});
 document.head.append(bgLink);
 document.body.append(bgToggle);

 const subtitle=typeof value.subtitle==='string'&&value.subtitle.length<=64&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value.subtitle)?value.subtitle.trim():'MeshCentral';
 for(const [id,heading] of [['loginpanel',"This is the login you’re looking for."],['tokenpanel','One more step.']]){
  const panel=document.getElementById(id);if(!panel)continue;
  const b=document.createElement('div');b.className='mcd-brand';b.textContent=subtitle;
  const h=document.createElement('h1');h.className='mcd-auth-heading';h.textContent=heading;
  panel.prepend(...(subtitle?[b,h]:[h]));
 }
  const text=value?.heading;
  if(value?.schema==='mcd-login-copy-v1'&&typeof text==='string'&&text.trim().length>0&&text.length<=64&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text)){
   const heading=document.querySelector('#loginpanel .mcd-auth-heading');if(heading)heading.textContent=text;
  }
 const login=document.getElementById('loginButton');if(login)login.value='Log in';
 const token=document.getElementById('tokenOkButton');if(token)token.value='Verify and continue';
});


// Match only MeshCentral's standalone document and result templates. Keep all
// native legal text, links, translations, result data and control handlers.
async function mcdNativeInfo(){
 const body=document.body,root=document.documentElement,byId=id=>document.getElementById(id);
 const column=byId('column_l'),masthead=byId('masthead'),central=byId('centralTable');
 const terms=/\/terms\/?$/.test(window.location?.pathname||'')&&column&&masthead;
 const error=byId('text1')?.textContent?.trim()==='404'&&byId('text2')&&byId('text3')&&(column||central);
 const message=byId('mainTitle')&&byId('mainMessage')&&(column||central);
 const download=byId('message')&&byId('filetable')&&central;
 const kind=terms?'terms':error?'error':message?'message':download?'download':null;
 const release=()=>root?.classList?.remove('mcd-info-seed');
 if(!kind){release();return;}
 let own, timer;
 // Native 404 responses deliberately forbid fetch/connect-src. Verify the
 // existing managed stylesheet through style-src instead of weakening CSP.
 if(kind==='error'){
  const active=await new Promise(resolve=>{
   const link=document.createElement('link');link.rel='stylesheet';link.href='/styles/mcd-login-background.css?v='+Date.now();
   const finish=value=>{clearTimeout(timer);link.remove();resolve(value);};
   link.addEventListener('load',()=>finish(true),{once:true});
   link.addEventListener('error',()=>finish(false),{once:true});
   timer=setTimeout(()=>finish(false),2500);document.head.append(link);
  });
  if(active)own={schema:'mcd-login-copy-v1'};
 }else{
  const controller=typeof AbortController==='function'?new AbortController():null;
  try{
   if(controller)timer=setTimeout(()=>controller.abort(),2500);
   const response=await fetch('/styles/mcd-login-text.json?v='+Date.now(),{cache:'no-store',...(controller?{signal:controller.signal}:{})});
   if(response.ok)own=await response.json();
  }catch(error){}finally{if(timer)clearTimeout(timer);}
 }
 if(own?.schema!=='mcd-login-copy-v1'){release();return;}
 let cached=null,savedMode=null;
 try{cached=JSON.parse(localStorage.getItem('meshcentralnewlook.startupCanvas.v1')||'null');savedMode=localStorage.getItem('meshcentralnewlook.loginMode.v1');}catch(error){}
 const known=['default','bento','matrix','form'];
 const family=known.includes(cached?.family)?cached.family:known.includes(own.appearance?.family)?own.appearance.family:'default';
 let mode=['light','dark'].includes(savedMode)?savedMode:cached?.mode==='light'||(!cached&&own.appearance?.mode==='light')?'light':'dark';
 // Use exact rendered theme colors if available. Only plain hex colors are
 // accepted; never interpret stored values as HTML, CSS declarations or URLs.
 const fields={canvas:'canvas',ink:'ink',muted:'muted',edge:'edge',line:'line',focus:'focus',panel:'panel'};
 const toggle=document.createElement('button');toggle.type='button';toggle.id='mcd-info-mode-toggle';
 function apply(){
  body.dataset.mcdInfo=kind;body.dataset.mcdInfoFamily=family;body.dataset.mcdInfoMode=mode;
  for(const key of Object.keys(fields)){
   const value=key==='canvas'?cached?.canvas:cached?.palette?.[key];
   if(cached?.mode===mode&&typeof value==='string'&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value))body.style.setProperty('--mcd-doc-'+key,value);
   else body.style.removeProperty('--mcd-doc-'+key);
  }
  if(!cached&&family==='default'&&own.appearance?.mode===mode){
   const canvas={black:'#000000',charcoal:'#191B1D',midnight:'#1B1E3D',white:'#FFFFFF',ice:'#E0F5FF',mint:'#F0FFF3'}[own.appearance.background];
   const focus=(mode==='light'?{gray:'#405D7A',olive:'#465400',blue:'#123DA0'}:{blue:'#8FAAFF',green:'#83F33D',purple:'#D59AFF'})[own.appearance.accent];
   if(canvas)body.style.setProperty('--mcd-doc-canvas',canvas);if(focus)body.style.setProperty('--mcd-doc-focus',focus);
  }
  const light=mode==='light',target=light?'dark':'light';
  toggle.setAttribute('aria-label','Switch to '+target+' mode');toggle.title='Switch to '+target+' mode';
  toggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(light?'<path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M6.35 17.65l-1.42 1.42M17.65 6.35l1.42-1.42"/>')+'</svg>';
 }
 toggle.addEventListener('click',()=>{mode=mode==='light'?'dark':'light';apply();});
 if(terms&&masthead){
  const footer=byId('footer'),back=byId('backLink')||footer?.querySelector('a[href="/"]');
  if(back){back.classList.add('mcd-doc-back');masthead.append(back);}
  // All footer links other than Back (including certificate links and custom
  // notices) stay exactly where MeshCentral put them.
 }
 if(download){
  const image=byId('fileimage'),link=byId('fileimagelink');
  if(image&&link){
   const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
   icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','mcd-doc-file-icon');icon.setAttribute('aria-hidden','true');
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d','M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.6');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');
   icon.append(path);link.append(icon);link.setAttribute('aria-label',image.title||'File');
   image.hidden=true;
  }
 }
 if(masthead)masthead.append(toggle);else body.append(toggle);
 if(!column&&central){
  const main=central.rows?.[0]?.cells?.[0];
  if(main){const card=document.createElement('section');card.className='mcd-doc-result';card.append(...main.childNodes);main.append(card);}
 }
 body.classList.add('mcd-native-info');apply();release();
}
