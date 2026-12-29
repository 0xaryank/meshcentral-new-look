'use strict';

// MeshCentral serializes the browser exports independently.
exports.setAppearance = function setAppearance(enabled, appearance, target, paletteOnly) {
    var doc = target || document, root = doc.body, value = appearance || {};
    if (!root) return;
    var accents = {
        blue: ['#052EB0', '#0463FB', '#8FAAFF', '#fff', '#123da0'],
        green: ['#329800', '#5FE002', '#83f33d', '#101509', '#285b00'],
        purple: ['#5900A4', '#8F02E0', '#d59aff', '#fff', '#7200b5'],
        gray: ['#939393', '#B4B4B4', '#c9c9c9', '#171717', '#454545'],
        olive: ['#465400', '#596900', '#b9cb64', '#fff', '#465400']
    };
    var canvases = { black: '#000000', charcoal: '#191B1D', midnight: '#1B1E3D', white: '#FFFFFF', ice: '#E0F5FF', mint: '#F0FFF3' };
    var light = value.mode === 'light' || ['white','ice','mint'].includes(value.background);
    var surfaces={black:'62 66 71',charcoal:'65 69 73',midnight:'70 72 89',white:'205 210 217',ice:'153 188 204',mint:'173 201 179'};
    var rgbs={black:'0, 0, 0',charcoal:'25, 27, 29',midnight:'27, 30, 61',white:'255, 255, 255',ice:'224, 245, 255',mint:'240, 255, 243'};
    var accent = (light ? ['gray','olive','blue'] : ['blue','green','purple']).includes(value.accent) ? value.accent : (light ? 'gray' : 'blue');
    var colors = accents[accent];
    var background = (light ? ['white','ice','mint'] : ['black','charcoal','midnight']).includes(value.background) ? value.background : (light ? 'white' : 'black');
    var canvas = canvases[background];
    var surface = surfaces[background];
    var rgb = rgbs[background];
    var glassHex='#'+surface.split(' ').map(n=>Number(n).toString(16).padStart(2,'0')).join('');
    var tokens = { 'card-top':glassHex+'4d','card-bottom':glassHex+'30',shine:light?'#ffffff50':'#ffffff05',canvas: canvas, 'canvas-rgb': rgb, surface: surface, accent: colors[0], 'accent-bright': light ? colors[4] : colors[1], focus: colors[light ? 4 : 2],
        scheme: light ? 'light' : 'dark', ink: light ? '#20262e' : '#edf0f2', muted: light ? '#4d5863' : '#b1b9c0',
        edge: light ? '#16273a26' : '#ffffff1e', line: light ? '#16273a22' : '#ffffff16',
        'on-accent': colors[3], gradient: 'linear-gradient(95deg, ' + colors[0] + ', ' + colors[1] + ')' };
    // Explicit family variants own the complete palette; the public release's
    // original defaults and unconverted legacy appearance choices stay as-is.
    var variants={
      bento:{
        dark:{canvas:'#0B0B0D','canvas-rgb':'11, 11, 13',surface:'22 22 24',ink:'#F3F3F5',muted:'#A2A2AC',edge:'#2A2A2E',line:'#29292D',accent:'#C6F65E','accent-bright':'#C6F65E',focus:'#C6F65E','on-accent':'#141908',gradient:'linear-gradient(95deg, #C6F65E, #C6F65E)','card-top':'#161618FF','card-bottom':'#161618FF',shine:'#00000000'},
        light:{canvas:'#EEEEF1','canvas-rgb':'238, 238, 241',surface:'255 255 255',ink:'#18191D',muted:'#60616C',edge:'#E0E0E4',line:'#E0E0E4',accent:'#42654D','accent-bright':'#42654D',focus:'#42654D','on-accent':'#FFFFFF',gradient:'linear-gradient(95deg, #42654D, #4F7056)','card-top':'#FFFFFFFF','card-bottom':'#FFFFFFFF',shine:'#00000000'}
      },
      matrix:{
        dark:{canvas:'#080809','canvas-rgb':'8, 8, 9',surface:'12 12 13',ink:'#F4F4F4',muted:'#A1A1AA',edge:'#2B2B2E',line:'#232326',accent:'#F0F0F0','accent-bright':'#F0F0F0',focus:'#F0F0F0','on-accent':'#101012',gradient:'linear-gradient(95deg, #F0F0F0, #F0F0F0)','card-top':'#0D0D0EFF','card-bottom':'#0D0D0EFF',shine:'#00000000'},
        light:{canvas:'#F7F7F5','canvas-rgb':'247, 247, 245',surface:'255 255 255',ink:'#151619',muted:'#5F6069',edge:'#DCDCD8',line:'#E1E1DD',accent:'#396B70','accent-bright':'#396B70',focus:'#396B70','on-accent':'#FFFFFF',gradient:'linear-gradient(95deg, #396B70, #49777B)','card-top':'#FFFFFFFF','card-bottom':'#FFFFFFFF',shine:'#00000000'}
      },
      form:{
        dark:{canvas:'#101012','canvas-rgb':'16, 16, 18',surface:'16 16 18',ink:'#EFF1F6',muted:'#ABB3C3',edge:'#202024',line:'#303036',accent:'#91A4FF','accent-bright':'#91A4FF',focus:'#A9B9FF','on-accent':'#121722',gradient:'linear-gradient(95deg, #91A4FF, #91A4FF)','card-top':'#101012FF','card-bottom':'#101012FF',shine:'#00000000'},
        light:{canvas:'#E4E8F0','canvas-rgb':'228, 232, 240',surface:'228 232 240',ink:'#202A38',muted:'#4A5668',edge:'#CBD2DE',line:'#B9C2D1',accent:'#485D99','accent-bright':'#485D99',focus:'#485D99','on-accent':'#FFFFFF',gradient:'linear-gradient(95deg, #485D99, #566DA8)','card-top':'#E4E8F0FF','card-bottom':'#E4E8F0FF',shine:'#00000000'}
      }
    };
    var themeFamily=enabled===true&&Object.hasOwn(variants,value.family)?value.family:'default';
    var variant=themeFamily!=='default'?variants[themeFamily][light?'light':'dark']:null;
    if(variant) Object.assign(tokens,variant);
    if(value.family==='default'&&light&&accent==='gray'){
        Object.assign(tokens,{accent:'#506C89','accent-bright':'#405D7A',focus:'#405D7A','on-accent':'#FFFFFF',gradient:'linear-gradient(95deg, #506C89, #607D9A)'});
    }
    // Custom accents are a Default-only personal preference. Keep the raw
    // picker value in storage and derive readable interaction tokens here.
    // This function is serialized by MeshCentral, so helpers stay local.
    if (value.family === 'default' && typeof value.customAccent === 'string' && /^#[0-9a-f]{6}$/i.test(value.customAccent)) {
        var raw=value.customAccent.toUpperCase(), ink=light?'#FFFFFF':'#000000';
        var panel=light?'#E4E4E4':'#2C2C2C', direction=light?0:255;
        var channels=function(hex){return hex.slice(1).match(/../g).map(function(v){return parseInt(v,16);});};
        var mix=function(hex,t,p){return '#'+channels(hex).map(function(v){return Math.round(v+(t-v)*p).toString(16).padStart(2,'0');}).join('').toUpperCase();};
        var luminance=function(hex){
            return channels(hex).map(function(v){v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);})
                .reduce(function(sum,v,i){return sum+v*[0.2126,0.7152,0.0722][i];},0);
        };
        var contrast=function(a,b){var la=luminance(a),lb=luminance(b);return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05);};
        var controlSafe=function(v){return contrast(v,ink)>=4.5 && contrast(v,panel)>=3;};
        var focusSafe=function(v){return contrast(v,panel)>=4.5;};
        var fit=function(hex,safe){for(var i=0;i<=100;i++){var v=mix(hex,direction,i/100);if(safe(v))return v;}return direction===255?'#FFFFFF':'#000000';};
        var base=fit(raw,controlSafe), other=mix(base,direction,.23);
        var difference=channels(base).reduce(function(max,v,i){return Math.max(max,Math.abs(v-channels(other)[i]));},0);
        if(difference<12) other=fit(mix(base,255-direction,.23),controlSafe);
        // Both endpoints contrast with the surface and the same foreground.
        var from=luminance(base)<=luminance(other)?base:other, to=from===base?other:base;
        var focus=fit(raw,focusSafe);
        Object.assign(tokens,{accent:base,'accent-bright':focus,focus:focus,'on-accent':ink,
            gradient:'linear-gradient(95deg, '+from+', '+to+')'});
    }

    // Settings previews use the exact same gradient and contrast logic without changing the DOM.
    if (paletteOnly === true) return tokens;

    for(var family of ['bento','matrix','form']){
        root.classList.toggle('mcd-family-'+family,themeFamily===family);
        if(target)doc.documentElement.classList.toggle('mcd-family-'+family,themeFamily===family);
    }
    for (var key of Object.keys(tokens)) {
        var tokenTarget = target ? doc.documentElement : root;
        if (enabled) tokenTarget.style.setProperty('--mcd-' + key, tokens[key]);
        else tokenTarget.style.removeProperty('--mcd-' + key);
    }
    root.classList.toggle('mcd-custom-appearance', enabled === true);
    root.classList.toggle('mcd-light', enabled === true && light);
    if (target) doc.documentElement.classList.toggle('mcd-light', enabled === true && light);
    if (typeof window !== 'undefined') window.pluginHandler?.meshcentralnewlook?.setSelectFallback?.(enabled === true, target);
    if (target) return;
    // Local presentation only, never a substitute for the account's server settings.
    // Keep the exact last rendered canvas for the next document's loading cover.
    try {
        if (enabled === true) localStorage.setItem('meshcentralnewlook.startupCanvas.v1', JSON.stringify({mode: light ? 'light' : 'dark', family: themeFamily, canvas: tokens.canvas, palette: {ink:tokens.ink,muted:tokens.muted,edge:tokens.edge,line:tokens.line,focus:tokens.focus,panel:tokens['card-top']}}));
        else localStorage.removeItem('meshcentralnewlook.startupCanvas.v1');
    } catch (error) { /* Storage may be unavailable. */ }
    window.pluginHandler?.meshcentralnewlook?.updateModeShortcut?.(enabled === true, light ? 'light' : 'dark');
    window.pluginHandler?.meshcentralnewlook?.stylePluginFrames?.(enabled === true);
    var masthead = doc.getElementById('masthead');
    if (!masthead) return;
    var original = masthead.querySelector('.title'), brand = doc.getElementById('mcd-personal-brand');
    // Remove any obsolete floating name tooltip from an earlier preview.
    doc.getElementById('mcdServerNameTip')?.remove();
    function releaseTitle(el){
        if(!el?.mcdTitleHover)return;
        var state=el.mcdTitleHover;
        el.removeEventListener('pointerenter',state.enter);el.removeEventListener('pointerleave',state.leave);
        el.removeEventListener('focus',state.enter);el.removeEventListener('blur',state.leave);
        el.removeEventListener('click',state.home,true);el.removeEventListener('keydown',state.home,true);
        for(var key of ['role','tabindex','data-mcd-home']){if(state.attrs[key]===null)el.removeAttribute(key);else el.setAttribute(key,state.attrs[key]);}
        window.removeEventListener('resize',state.leave);
        state.leave();delete el.mcdTitleHover;
    }
    function bindTitle(el){
        if(!el||el.mcdTitleHover)return;
        var title=el.getAttribute('title'),frame=null;
        var leave=function(){
            if(frame!==null){window.cancelAnimationFrame(frame);frame=null;}
            el.classList.remove('mcd-title-scrolling');el.scrollLeft=0;
            if(title===null)el.removeAttribute('title');else el.setAttribute('title',title);
        };
        var enter=function(){
            var overflow=el.scrollWidth-el.clientWidth,label=el.textContent.trim();
            if(overflow<=2||!label||!el.getClientRects().length)return;
            if(frame!==null)window.cancelAnimationFrame(frame);
            el.classList.add('mcd-title-scrolling');el.setAttribute('title',label);el.scrollLeft=0;
            // Reveal the same name inline: removing the trailing ellipsis while
            // scrolling lets both the middle and the true ending become visible.
            if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){el.scrollLeft=overflow;return;}
            var started=window.performance.now(),duration=Math.min(3200,Math.max(750,overflow*13));
            var tick=function(now){
                var progress=Math.max(0,Math.min(1,(now-started)/duration));
                el.scrollLeft=Math.round(overflow*progress);
                frame=progress<1?window.requestAnimationFrame(tick):null;
            };
            frame=window.requestAnimationFrame(tick);
        };
        var attrs={role:el.getAttribute('role'),tabindex:el.getAttribute('tabindex'),'data-mcd-home':el.getAttribute('data-mcd-home')};
        var home=function(event){
            if(event.type==='keydown'&&(event.repeat||!['Enter',' '].includes(event.key)))return;
            if(event.type==='click'&&event.button!==0)return;
            var api=window.pluginHandler?.meshcentralnewlook, dashboard=window.__meshcentralNewLookHome;
            if(!api||typeof dashboard!=='boolean'||(dashboard&&typeof api.openDashboard!=='function')||(!dashboard&&typeof go!=='function'))return;
            event.preventDefault();event.stopImmediatePropagation();
            if(dashboard)api.openDashboard('overview');else go(1,event);
        };
        el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('data-mcd-home','1');
        el.addEventListener('click',home,true);el.addEventListener('keydown',home,true);
        el.mcdTitleHover={title,enter,leave,home,attrs};el.addEventListener('pointerenter',enter);el.addEventListener('pointerleave',leave);el.addEventListener('focus',enter);el.addEventListener('blur',leave);
        window.addEventListener('resize',leave);
    }
    if(enabled)bindTitle(original);else{releaseTitle(original);releaseTitle(brand);}

    var name = enabled && typeof value.name === 'string' ? value.name : '';
    var logo = enabled && typeof value.logo === 'string' ? value.logo : '';
    if (brand && brand.textContent === name && (brand.querySelector('img')?.getAttribute('src') || '') === logo) return;
    if (brand) {releaseTitle(brand);brand.remove();}
    masthead.classList.remove('mcd-personal-name', 'mcd-personal-logo');
    if (!enabled || (!value.name && !value.logo)) return;
    brand = doc.createElement('span');
    brand.id = 'mcd-personal-brand';
    if (value.logo && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/u.test(value.logo)) {
        var image = doc.createElement('img');
        image.src = value.logo;
        image.alt = '';
        brand.append(image);
        masthead.classList.add('mcd-personal-logo');
    }
    if (name) {
        brand.append(doc.createTextNode(value.name));
        masthead.classList.add('mcd-personal-name');
    }
    var logoContainer = masthead.querySelector('.masthead-title, :scope > div[style="float:left"]');
    if (logo && logoContainer) {
        logoContainer.insertAdjacentElement('afterend', brand);
    } else if (original && original.parentNode) {
        original.parentNode.insertBefore(brand, original);
    } else {
        masthead.prepend(brand);
    }
    bindTitle(brand);
};

// A configured native title image is served by MeshCentral's own route.
// Don't copy or alter the administrator's image or native title configuration.
exports.styleNativeTitlePicture = function styleNativeTitlePicture(enabled, configured) {
    var masthead = document.getElementById('masthead'), image = document.getElementById('mcd-native-title-picture');
    if (enabled !== true || configured !== true || !masthead) {
        image?.remove();
        return;
    }
    if (image) return;
    var holder = masthead.querySelector('.masthead-left') || masthead.querySelector('.title')?.parentElement || masthead;
    image = document.createElement('img');
    image.id = 'mcd-native-title-picture';
    image.src = 'logo.png';
    image.alt = 'Server logo';
    image.setAttribute('role','button');
    image.setAttribute('tabindex','0');
    image.setAttribute('aria-label','Server logo: go to home page');
    image.setAttribute('data-mcd-home','1');
    var home = function(event) {
        if (event.type==='keydown' && (event.repeat || !['Enter',' '].includes(event.key))) return;
        if (event.type==='click' && event.button!==0) return;
        var api = window.pluginHandler?.meshcentralnewlook, dashboard = window.__meshcentralNewLookHome;
        if (!api || typeof dashboard!=='boolean' || (dashboard && typeof api.openDashboard!=='function') || (!dashboard && typeof go!=='function')) return;
        event.preventDefault();event.stopImmediatePropagation();
        if (dashboard) api.openDashboard('overview'); else go(1,event);
    };
    image.addEventListener('click',home);image.addEventListener('keydown',home);
    holder.prepend(image);
};

exports.osIcon = function osIcon(label, doc = document) {
    var os = String(label || '');
    var family = /\b(?:windows|win32)\b/i.test(os) ? 'windows' :
        /\b(?:macos|mac os|os x|darwin)\b/i.test(os) ? 'macos' :
        /\b(?:linux|ubuntu|debian|red hat|rhel|centos|fedora|rocky|almalinux|suse|opensuse|arch|raspbian|mint|kali)\b/i.test(os) ? 'linux' : '';
    if (!family) return null;
    var ns = 'http://www.w3.org/2000/svg', icon = doc.createElementNS(ns, 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('width', '16');
    icon.setAttribute('height', '16');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    icon.setAttribute('class', 'mcd-os-icon');
    var shapes = {
        windows: [['#0078D4', 'M2 2h9v9H2zm11 0h9v9h-9zM2 13h9v9H2zm11 0h9v9h-9z']],
        macos: [['currentColor', 'M15.4 5c.9-1.1 1.3-2.4 1.2-3.6-1.2.1-2.6.8-3.4 1.8-.8.9-1.3 2.2-1.2 3.4 1.3.1 2.6-.7 3.4-1.6ZM20.5 17c-.6 1.3-2.5 4.9-4.5 4.9-1 0-1.6-.6-3.1-.6s-2.2.6-3.3.6c-1.8 0-3.6-3.1-4.4-4.8-2.1-4.5-.5-8.3 2-9.5 2-.9 3.3.2 5.3.7 1.7-.4 3.3-1.6 5.4-.8 1 .4 1.9 1 2.5 1.9-3.2 1.8-2.9 6 .1 7.6Z']],
        linux: [['#111', 'M12 2c-3.6 0-4.8 3.2-4.6 6.5C6 10.6 4.4 14 4.4 18.8l3.8 2.1h7.6l3.8-2.1c0-4.8-1.6-8.2-3-10.3C16.8 5.2 15.6 2 12 2Z'],
            ['#fff', 'M12 9c-2.7 0-4.8 3.9-4.8 7.9 0 2 2.2 3.4 4.8 3.4s4.8-1.4 4.8-3.4C16.8 12.9 14.7 9 12 9ZM9 6.2a1.2 1.5 0 1 0 2.4 0 1.2 1.5 0 1 0-2.4 0Zm3.6 0a1.2 1.5 0 1 0 2.4 0 1.2 1.5 0 1 0-2.4 0Z'],
            ['#f7c62a', 'm9 8 3-1.4L15 8l-3 2Zm-5.7 12 4.1-2.3L10 21l-4.3 1.3Zm10.7 1 2.6-3.3 4.1 2.3-2.4 2.3Z']]
    };
    for (var shape of shapes[family]) {
        var path = doc.createElementNS(ns, 'path');
        path.setAttribute('fill', shape[0]);
        path.setAttribute('d', shape[1]);
        icon.append(path);
    }
    return icon;
};

exports.styleDeviceList = function styleDeviceList(enabled) {
    var list = document.getElementById('xdevices');
    if (!list) return;
    if (enabled && list.mcdObserver) return;
    if (list.mcdObserver) list.mcdObserver.disconnect();
    if (list.mcdScrollOptimization) list.mcdScrollOptimization.stop();
    delete list.mcdScrollOptimization;
    if (list.mcdTooltipFilter) list.mcdTooltipFilter.stop();
    delete list.mcdTooltipFilter;
    if (list.mcdTileHover) list.mcdTileHover.stop();
    delete list.mcdTileHover;
    if (list.mcdRowResize) window.removeEventListener('resize', list.mcdRowResize);
    if (list.mcdTileResize) list.mcdTileResize.disconnect();
    delete list.mcdTileResize;
    delete list.mcdRowResize;
    list.mcdObserver = null;
    list.querySelectorAll('.mcd-grid-os, svg.mcd-os-icon').forEach(function (icon) { icon.remove(); });
    list.querySelectorAll('[data-mcd-device-os]').forEach(function (sprite) { sprite.removeAttribute('data-mcd-device-os'); if(Object.hasOwn(sprite,'mcdOriginalTitle')){if(sprite.mcdOriginalTitle===null)sprite.removeAttribute('title');else sprite.setAttribute('title',sprite.mcdOriginalTitle);delete sprite.mcdOriginalTitle;} });
    list.querySelectorAll('.mcd-device-status').forEach(function (dot) { dot.remove(); });
    list.querySelectorAll('[data-mcd-device-name-icon]').forEach(function (sprite) { sprite.removeAttribute('data-mcd-device-name-icon'); });
    if (!enabled) {
        delete list.mcdRowWidth;
        list.style.removeProperty('--mcd-native-list-row-height');
        list.querySelectorAll('tr[name="xxdevice2"]').forEach(function (row) { row.style.removeProperty('--mcd-native-row-height'); });
        list.querySelectorAll(':scope > .mcd-flat-device-grid').forEach(function (group) { group.replaceWith(...group.childNodes); });
        var original = list.mcdOriginalColumns;
        if (original && typeof deviceViewSettings !== 'undefined' && typeof getstore === 'function' &&
            getstore('_deviceViewSettings', '{}') === '{}' && deviceViewSettings.devsCols?.join(',') === 'user,ip,conn,os,lastseen') {
            if (original.existed) deviceViewSettings.devsCols = original.value; else delete deviceViewSettings.devsCols;
            if (typeof mainUpdate === 'function' && document.getElementById('viewselect')?.value === '2') mainUpdate(4);
        }
        delete list.mcdOriginalColumns; delete list.mcdDefaultColumns;
        return;
    }
    // Native cells often have an identical title even when their text fits.
    // Check only the hovered label; keep informative and genuinely clipped titles.
    var hiddenTitle=null;
    function restoreTitle() {
        if(!hiddenTitle)return;
        if(!hiddenTitle.element.hasAttribute('title'))hiddenTitle.element.setAttribute('title',hiddenTitle.value);
        hiddenTitle=null;
    }
    function filterTitle(event) {
        var target=event.target;
        if(hiddenTitle && hiddenTitle.element.contains(target))return;
        restoreTitle();
        var element=target?.closest?.('[title]');
        if(!element||!list.contains(element)||!(element instanceof window.HTMLElement)||!element.clientWidth)return;
        var title=element.getAttribute('title'), normalize=function(v){return String(v||'').replace(/\s+/g,' ').trim();};
        if(!title||normalize(title)!==normalize(element.innerText||element.textContent))return;
        var clipped=function(el){return el.clientWidth>0&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2);};
        if(clipped(element)||Array.from(element.querySelectorAll('*')).some(function(el){return el instanceof window.HTMLElement&&clipped(el);}))return;
        hiddenTitle={element:element,value:title};element.removeAttribute('title');
    }
    function leaveTitle(event) {
        if(hiddenTitle&&!hiddenTitle.element.contains(event.relatedTarget))restoreTitle();
    }
    list.addEventListener('pointerover',filterTitle);
    list.addEventListener('pointerout',leaveTitle);
    window.addEventListener('resize',restoreTitle);
    list.mcdTooltipFilter={stop:function(){
        list.removeEventListener('pointerover',filterTitle);list.removeEventListener('pointerout',leaveTitle);
        window.removeEventListener('resize',restoreTitle);restoreTitle();
    }};
    // Native hover branches on the selected view, not the event's element.
    // A tile mouse event can arrive just as the selector switches to List.
    // Themed tiles already have CSS hover; preserve session activity and leave
    // the native list handler intact. Restore the original on disable.
    var nativeHover = window.devMouseHover;
    if (typeof nativeHover === 'function') {
        function themedTileHover(element, over) {
            if (element?.tagName === 'TABLE' && element.id === 'devs') {
                if (typeof setSessionActivity === 'function') setSessionActivity();
                return;
            }
            return nativeHover.apply(this, arguments);
        }
        window.devMouseHover = themedTileHover;
        list.mcdTileHover = {stop:function(){if(window.devMouseHover===themedTileHover)window.devMouseHover=nativeHover;}};
    }
    var rowSelector = '[name="xxdevice1"],tr[name="xxdevice2"]', queueScrollPaint = null;
    function collectRows(node, rows) {
        var element = node?.nodeType === 1 ? node : node?.parentElement;
        if (!element) return;
        var row = element.closest?.(rowSelector);
        if (row && list.contains(row)) { rows.add(row); return; }
        element.querySelectorAll?.(rowSelector).forEach(function (r) { if (list.contains(r)) rows.add(r); });
    }
    function sync(rows, full) {
        // Native ungrouped Tile view emits direct children; preserve the wrapping flow.
        var flat = full || Array.from(rows).some(function (row) { return row.parentElement === list && row.matches('[name="xxdevice1"]'); })
            ? Array.from(list.querySelectorAll(':scope > [name="xxdevice1"]')) : [];
        if (flat.length) {
            var grid = document.createElement('div');
            grid.className = 'mcd-flat-device-grid';
            list.insertBefore(grid, flat[0]);
            flat.forEach(function (tile) { grid.append(tile); });
            // The native refresh has already painted against pre-wrap geometry.
            // After the flat grid is laid out, repaint the actual viewport.
            if(queueScrollPaint)queueScrollPaint();
        }
        var api = window.pluginHandler?.meshcentralnewlook, byId;
        function findNode(id) {
            if (!byId) {
                byId = new Map();
                if (typeof nodes !== 'undefined' && Array.isArray(nodes)) {
                    for (var node of nodes) if (node?._id) byId.set(node._id, node);
                }
            }
            // MeshCentral's getNodeFromId is linear in the fleet size.
            return byId.size ? byId.get(id) : typeof getNodeFromId === 'function' ? getNodeFromId(id) : null;
        }
        // The list's OS column owns the logo; the name row retains only a
        // tiny status dot. Use MeshCentral's native gray classification, not
        // a guessed connectivity bit, and keep the original sprite intact.
        // Tiles have no dedicated OS column, so replace only their artwork.
        function deviceArtwork(row,node,tile) {
            // One OS logo precedes the list device name. Keep its native wrapper,
            // native offline gray class and click handler. The OS column stays text.
            var sprite = tile ? Array.from(row.querySelectorAll('td > div[class]')).find(function(el){return Array.from(el.classList).some(function(c){return /^i\d+$/.test(c);});}) : row.querySelector('.deviceBarIcon > div[class]');
            if (!sprite) return;
            var label = node?.osdesc || '';
            var fallback = node?.mtype === 3 ? ({4:'Windows',6:'Linux',29:'macOS'})[node.agent?.id] :
                typeof agentsStr !== 'undefined' && Array.isArray(agentsStr) ? agentsStr[node?.agent?.id] : '';
            if (fallback === 'Apple Silicon') fallback = 'macOS';
            var existing = sprite.querySelector(':scope > .mcd-device-os-icon'), cached = sprite.getAttribute('data-mcd-device-os');
            var icon = existing && label && cached===label ? existing : api?.osIcon?.(label, document);
            if (!icon && fallback) {label=fallback;icon=existing&&cached===label?existing:api?.osIcon?.(label,document);}
            if (!icon) {
                sprite.querySelector(':scope > .mcd-device-os-icon')?.remove();
                sprite.removeAttribute('data-mcd-device-os');
                return;
            }

            if (!existing || sprite.getAttribute('data-mcd-device-os')!==label) {
                existing?.remove();icon.classList.add('mcd-device-os-icon');
                sprite.setAttribute('data-mcd-device-os',label);sprite.append(icon);existing=icon;
            }
            if (!tile) {
                // Keep the state tooltip in sync with the real native gray class,
                // including when the browser redraws a connected or disconnected device.
                if (!Object.hasOwn(sprite,'mcdOriginalTitle')) sprite.mcdOriginalTitle=sprite.getAttribute('title');
                var state=sprite.classList.contains('gray')?'Offline':node?.mtype===3?'Local device: reachability unreported':'Online';
                sprite.title=label+' — '+state;
                existing.removeAttribute('aria-hidden');existing.setAttribute('role','img');existing.setAttribute('aria-label',label+' — '+state);
            }
        }
        /* Default only when native device columns were never configured. Do not overwrite users' saved settings. */
        if (!list.mcdDefaultColumns && typeof deviceViewSettings !== 'undefined' && typeof getstore === 'function') {
            list.mcdDefaultColumns = true;
            if (getstore('_deviceViewSettings', '{}') === '{}' && (!Array.isArray(deviceViewSettings.devsCols) ||
                deviceViewSettings.devsCols.join(',') === 'user,ip,conn')) {
                list.mcdOriginalColumns = { existed: Object.hasOwn(deviceViewSettings,'devsCols'), value: deviceViewSettings.devsCols };
                deviceViewSettings.devsCols = ['user', 'ip', 'conn', 'os', 'lastseen'];
                if (typeof mainUpdate === 'function' && document.getElementById('viewselect')?.value === '2') mainUpdate(4);
            }
        }
        if (full) rows = new Set(list.querySelectorAll(rowSelector));
        rows.forEach(function (row) {
            if (!list.contains(row) || !row.childNodes.length) return;
            var toggle = row.querySelector('.DeviceCheckbox[value^="devid_"]');
            if (!toggle) return;
            var node = findNode(toggle.value.slice(6));
            var tile = row.matches('[name="xxdevice1"]');
            deviceArtwork(row,node,tile);
            if (tile) {
                var textCell = row.querySelector('.e2t');
                if (!textCell || row.querySelector('.mcd-grid-os')) return;
                var label = node?.osdesc || (node?.mtype === 3 ? ({ 4: 'Windows', 6: 'Linux', 29: 'macOS' })[node.agent?.id] : '');
                if (!label) return;
                var extra = textCell.querySelector('.e1t')?.nextElementSibling;
                if (!extra || extra.textContent.trim()) return;
                var line = document.createElement('span');
                line.className = 'mcd-grid-os'; line.title = label;
                // The tile's large artwork already carries the OS logo.
                // Keep the descriptive label here, without a second logo.
                var labelText = document.createElement('span');
                labelText.className = 'mcd-grid-os-label'; labelText.textContent = label;
                line.append(labelText);
                extra.textContent = "";
                extra.append(line);
            }
        });
        // Read geometry in one pass, then write only changed heights. Retain the
        // measured placeholder height after a row leaves the viewport.
        var width = list.clientWidth, resized = width > 0 && width !== list.mcdRowWidth;
        if (resized) {
            list.mcdRowWidth = width;
            list.querySelectorAll('tr[name="xxdevice2"]').forEach(function (row) { row.style.removeProperty('--mcd-native-row-height'); });
        }
        var targets = resized || full ? Array.from(list.querySelectorAll('tr[name="xxdevice2"]:not(:empty)')) :
            Array.from(rows).filter(function (r) { return list.contains(r) && r.matches('tr[name="xxdevice2"]:not(:empty)'); });
        var measured = targets.map(function (row) { return [row,row.getBoundingClientRect().height]; }).filter(function (v) { return v[1] > 0; });
        measured.forEach(function (v) {
            var height = v[1] + 'px';
            if (v[0].style.getPropertyValue('--mcd-native-row-height') !== height) v[0].style.setProperty('--mcd-native-row-height',height);
        });
        // Establish a stable common height for never-rendered rows. Recompute
        // only after resizing or a full native redraw; do not move placeholders
        // repeatedly while scrolling through different groups.
        if (measured.length && (resized || full || !list.style.getPropertyValue('--mcd-native-list-row-height'))) {
            var heights=measured.map(function(v){return v[1];}).sort(function(a,b){return a-b;});
            var common=heights[Math.floor(heights.length/2)]+'px';
            if(list.style.getPropertyValue('--mcd-native-list-row-height')!==common)list.style.setProperty('--mcd-native-list-row-height',common);
        }
    }
    // Accelerate only native Tile and List scroll events, with a reversible
    // wrapper. Native data refreshes, touch-end, sort and other views keep their
    // own original render paths. A single frame batches all reads before writes.
    var nativeScroll = window.onDevicesScroll, nativeScrollEx = window.onDevicesScrollEx;
    if (typeof nativeScroll === 'function' && typeof updateDeviceViewHtml === 'function' &&
        typeof getNodeFromId === 'function' && typeof window.requestAnimationFrame === 'function') {
        var frame = null, lastPaint = -Infinity;
        function cancelNativeTimer() {
            if (typeof onDevicesScrollnagleTimer !== 'undefined' && onDevicesScrollnagleTimer !== null) {
                window.clearTimeout(onDevicesScrollnagleTimer); onDevicesScrollnagleTimer=null;
            }
        }
        function renderVisible(force) {
            var view = Number(document.getElementById('viewselect')?.value);
            if ((view !== 1 && view !== 2) || !list.isConnected) return false;
            var region = list.getBoundingClientRect();
            if (!region.height || !region.width) return true;
            var top = region.top - 200, bottom = region.bottom + 200;
            var changes = [];
            list.querySelectorAll('[name="xxdevice'+view+'"]').forEach(function (row) {
                if (!row.id?.startsWith('xv'+view)) return;
                var rect = row.getBoundingClientRect();
                var visible = rect.width > 0 && rect.height > 0 && rect.bottom > top && rect.top < bottom;
                var populated = row.childNodes.length !== 0;
                if (visible !== populated || (force && visible)) changes.push([row,visible]);
            });
            var byId;
            changes.forEach(function (v) {
                var row=v[0];
                if (v[1]) {
                    if(!byId) {
                        byId=new Map();
                        if(typeof nodes!=='undefined' && Array.isArray(nodes)) {
                            for(var node of nodes) if(node?._id)byId.set(node._id,node);
                        }
                    }
                    var id=row.id.substring(3);
                    var node=byId.size?byId.get(id):getNodeFromId(id);
                    if(node)updateDeviceViewHtml(view,row,node);else row.innerHTML='';
                } else { row.innerHTML=''; }
            });
            return true;
        }
        function paintVisible(now) {
            frame = null;
            if (now - lastPaint < 32) { frame=window.requestAnimationFrame(paintVisible); return; }
            lastPaint = now;
            if (typeof onDevicesTouchActive !== 'undefined' && onDevicesTouchActive) return;
            if(!renderVisible(false))nativeScroll.call(window);
        }
        // Native mainUpdate, group collapse and touch-end call onDevicesScrollEx
        // directly. Its offsetTop comparison is wrong once a themed wrapping grid
        // changes the offset parent; preserve the native refresh of visible device
        // data while using the same viewport geometry as the accelerated path.
        function themedScrollEx() {
            if (Number(document.getElementById('viewselect')?.value) !== 1) return nativeScrollEx.apply(this,arguments);
            cancelNativeTimer();
            if(!renderVisible(true))return nativeScrollEx.apply(this,arguments);
        }
        function fasterScroll(top) {
            var view=Number(document.getElementById('viewselect')?.value);
            if ((view!==1 && view!==2) || !list.isConnected) return nativeScroll.apply(this,arguments);
            if (top === true) list.scrollTop=0;
            if (typeof onDevicesTouchActive !== 'undefined' && onDevicesTouchActive) return;
            // Cancel a previously scheduled native scroll redraw, but never
            // modify native data-change rendering or the underlying core files.
            cancelNativeTimer();
            if(frame===null)frame=window.requestAnimationFrame(paintVisible);
        }
        queueScrollPaint=function(){if(frame===null)frame=window.requestAnimationFrame(paintVisible);};
        window.onDevicesScroll=fasterScroll;
        if(typeof nativeScrollEx==='function')window.onDevicesScrollEx=themedScrollEx;
        list.mcdScrollOptimization={stop:function(){
            if(frame!==null)window.cancelAnimationFrame(frame);
            frame=null;
            if(window.onDevicesScroll===fasterScroll)window.onDevicesScroll=nativeScroll;
            if(window.onDevicesScrollEx===themedScrollEx)window.onDevicesScrollEx=nativeScrollEx;
        }};
    }
    list.mcdObserver = new MutationObserver(function (changes) {
        var rows = new Set();
        changes.forEach(function (change) {
            var fromHost = [...change.addedNodes, ...change.removedNodes].some(function (node) {
                return !node.matches?.('.mcd-os-icon,.mcd-grid-os,.mcd-device-status');
            });
            if (!fromHost) return;
            // If a row's cells were inserted/removed, revisit just that row.
            // If an entire group/table was replaced, inspect only new subtrees.
            var target = change.target?.closest?.(rowSelector);
            if (target) { if (list.contains(target)) rows.add(target); return; }
            change.addedNodes.forEach(function (node) { collectRows(node,rows); });
        });
        if (rows.size) sync(rows,false);
    });
    list.mcdObserver.observe(list, { childList: true, subtree: true });
    list.mcdRowResize = function () {
        if (list.clientWidth > 0) sync(new Set(),true);
        if (Number(document.getElementById('viewselect')?.value) === 1 && queueScrollPaint) queueScrollPaint();
    };
    // Responsive tracks can reflow when the sidebar toggles, not only when the
    // browser resizes. Repaint the new viewport without re-rendering each tile.
    if (typeof window.ResizeObserver === 'function' && queueScrollPaint) {
        list.mcdTileResize = new window.ResizeObserver(function () {
            if (Number(document.getElementById('viewselect')?.value) === 1 && list.clientWidth > 0) queueScrollPaint();
        });
        list.mcdTileResize.observe(list);
    }
    window.addEventListener('resize', list.mcdRowResize);
    sync(new Set(),true);
};
