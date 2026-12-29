'use strict';
// Browser export for browsers that do not implement customizable native selects.
// The original select remains the form control and the sole source of values.
module.exports = function setSelectFallback(enabled, target) {
    var doc = target || document, win = doc.defaultView;
    var registry = window.__mcdSelectFallbacks;
    if (!enabled) {
        if (!registry) return;
        if (target) { registry.get(doc)?.destroy(); registry.delete(doc); }
        else { registry.forEach(function (state) { state.destroy(); }); registry.clear(); delete window.__mcdSelectFallbacks; }
        return;
    }
    if (!doc.body || !win || win.matchMedia?.('(pointer: coarse)').matches) return;
    // Keep modern browser pickers everywhere except the native remote-desktop
    // shortcut selector. Its toolbar is pinned to the viewport bottom and its
    // native/customizable picker can be clipped or fail to open there.
    var supportsBaseSelect = !!win.CSS?.supports('appearance', 'base-select');
    if (supportsBaseSelect && doc !== document) return;
    if (!registry) registry = window.__mcdSelectFallbacks = new Map();
    registry.forEach(function (state, other) { if (other !== document && !other.defaultView?.frameElement) { state.destroy(); registry.delete(other); } });
    if (registry.has(doc)) return;
    var active = null, sequence = 0, typed = '', typedAt = 0, style = doc.createElement('style');
    style.setAttribute('data-mcd-select-fallback','');
    style.textContent = '.mcd-select-picker{position:fixed!important;inset:auto!important;z-index:2147483646!important;box-sizing:border-box!important;margin:0!important;padding:4px!important;border:1px solid var(--mcd-picker-edge)!important;border-radius:6px!important;overflow:auto!important;overscroll-behavior:contain!important;background:var(--mcd-picker-panel)!important;color:var(--mcd-picker-ink)!important;box-shadow:0 8px 24px #0003!important;outline:0!important;scrollbar-width:none!important}'+
        '.mcd-select-picker .mcd-select-option{display:block!important;box-sizing:border-box!important;padding:5px 9px!important;border-radius:4px!important;min-height:27px!important;cursor:pointer!important;white-space:normal!important;overflow-wrap:anywhere!important;color:var(--mcd-picker-ink)!important;background:transparent!important;outline:0!important}'+
        '.mcd-select-picker .mcd-select-option:not([aria-disabled=true])[aria-selected=true]{background:var(--mcd-picker-gradient)!important;color:var(--mcd-picker-on-accent)!important}'+
        '.mcd-select-picker .mcd-select-option:not([aria-disabled=true],[aria-selected=true]):is(:hover,:focus){background:color-mix(in srgb,var(--mcd-picker-ink) 13%,transparent)!important;color:var(--mcd-picker-ink)!important}'+
        '.mcd-select-picker .mcd-select-option::before{content:"✓";display:inline-block;width:1.2em;visibility:hidden}.mcd-select-picker .mcd-select-option[aria-selected=true]::before{visibility:visible}'+
        '.mcd-select-picker .mcd-select-option[aria-disabled=true]{opacity:.48;cursor:default!important}.mcd-select-picker .mcd-select-group{font-weight:600;padding:5px 9px;color:var(--mcd-picker-ink)}';
    doc.head.append(style);
    function candidate(node) {
        if (!node || node.tagName !== 'SELECT' || node.disabled || node.multiple || node.size > 1 ||
            node.classList.contains('select2-hidden-accessible') || node.getAttribute('aria-hidden') === 'true') return null;
        if (supportsBaseSelect && node.id !== 'deskkeys') return null;
        return node;
    }
    function close(restore) {
        if (!active) return;
        var state = active; active = null; typed = '';
        state.observer?.disconnect();
        try { state.popup.hidePopover?.(); } catch (e) {}
        state.popup.remove();
        for (var key of Object.keys(state.attrs)) {
            if (state.attrs[key] === null) state.select.removeAttribute(key);
            else state.select.setAttribute(key,state.attrs[key]);
        }
        if (restore && state.select.isConnected) state.select.focus({preventScroll:true});
    }
    function focusOption(index) {
        if (!active) return;
        var rows = active.rows, row = rows[index];
        if (!row || row.getAttribute('aria-disabled') === 'true') return;
        row.focus({preventScroll:true}); row.scrollIntoView({block:'nearest',inline:'nearest'}); active.index=index;
    }
    function choose(index) {
        if (!active) return;
        var select = active.select, option = active.options[index];
        if (!option || option.disabled || option.parentElement?.disabled || select.disabled || !select.isConnected || select.options[index] !== option) { close(true); return; }
        var before = select.selectedIndex;
        close(true);
        if (before !== index) {
            select.selectedIndex = index;
            select.dispatchEvent(new win.Event('input',{bubbles:true}));
            select.dispatchEvent(new win.Event('change',{bubbles:true}));
        }
    }
    function open(select) {
        if (active?.select === select) { close(true); return; }
        close(false);
        var rect = select.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var computed = win.getComputedStyle(select), popup = doc.createElement('div');
        var pick = function (names,fallback) { for (var name of names) { var v = computed.getPropertyValue(name).trim(); if (v) return v; } return fallback; };
        popup.className='mcd-select-picker'; popup.id='mcd-select-picker-'+(++sequence); popup.setAttribute('role','listbox'); popup.tabIndex=-1;
        popup.setAttribute('aria-label',select.getAttribute('aria-label') || select.labels?.[0]?.textContent?.trim() || 'Options');
        popup.style.font=computed.font;
        popup.style.setProperty('--mcd-picker-panel',pick(['--fd-head','--mc-panel-raised','--mcpf-panel'],computed.backgroundColor));
        popup.style.setProperty('--mcd-picker-ink',pick(['--fd-ink','--mc-ink','--mcpf-ink'],computed.color));
        popup.style.setProperty('--mcd-picker-edge',pick(['--fd-line','--mc-glass-edge','--mcpf-edge'],'#888'));
        popup.style.setProperty('--mcd-picker-gradient',pick(['--fd-action','--mc-control','--mcpf-gradient'],'#052eb0'));
        popup.style.setProperty('--mcd-picker-on-accent',pick(['--fd-action-ink','--mcd-on-accent','--mcpf-on-accent'],'#fff'));
        var rows=[], options=Array.from(select.options), lastGroup=null;
        options.forEach(function(option,index) {
            var group = option.parentElement?.tagName==='OPTGROUP'?option.parentElement:null;
            if (group && group!==lastGroup) { var label=doc.createElement('div'); label.className='mcd-select-group';label.textContent=group.label; label.setAttribute('role','presentation'); popup.append(label); }
            lastGroup=group;
            var row=doc.createElement('div'); row.className='mcd-select-option'; row.tabIndex=-1; row.setAttribute('role','option'); row.setAttribute('aria-selected',index===select.selectedIndex?'true':'false');
            row.setAttribute('aria-disabled',option.disabled||group?.disabled?'true':'false'); row.textContent=option.label||option.textContent;
            row.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();choose(index);});
            rows.push(row); popup.append(row);
        });
        var attrs={}; for (var key of ['aria-expanded','aria-controls']) attrs[key]=select.getAttribute(key);
        active={select:select,popup:popup,rows:rows,options:options,index:select.selectedIndex,attrs:attrs,observer:null};
        select.setAttribute('aria-expanded','true');select.setAttribute('aria-controls',popup.id);
        var container=select.closest('dialog[open]')||doc.body;
        if (typeof popup.showPopover==='function') popup.setAttribute('popover','manual');
        container.append(popup);
        try { popup.showPopover?.(); } catch (e) { popup.removeAttribute('popover'); }
        var width=Math.min(Math.max(rect.width,140),win.innerWidth-16);
        popup.style.width=width+'px'; popup.style.setProperty('left',Math.max(8,Math.min(rect.left,win.innerWidth-width-8))+'px','important');
        var below=win.innerHeight-rect.bottom-8,above=rect.top-8,up=below<160&&above>below;
        popup.style.maxHeight=Math.max(64,Math.min(320,up?above:below))+'px';
        popup.style.setProperty('top',(up?Math.max(8,rect.top-popup.getBoundingClientRect().height-3):rect.bottom+3)+'px','important');
        var selected=rows.findIndex(function(row,i){return i===select.selectedIndex&&row.getAttribute('aria-disabled')!=='true';});
        if(selected<0)selected=rows.findIndex(function(row){return row.getAttribute('aria-disabled')!=='true';});
        if(selected>=0)focusOption(selected);else popup.focus();
        active.observer=new win.MutationObserver(function(){if(active?.select===select&&(!select.isConnected||select.disabled||options.some(function(o,i){return o!==select.options[i];})||options.length!==select.options.length))close(false);});
        active.observer.observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
    }
    function mouse(event) {
        if(active&&!active.popup.contains(event.target)&&event.target!==active.select)close(false);
        var select=candidate(event.target);
        if(!select||event.button!==0)return;
        event.preventDefault();event.stopPropagation();open(select);
    }
    function click(event) {
        var select=candidate(event.target); if(!select)return;
        event.preventDefault();event.stopPropagation();
        if(event.detail===0)open(select);
    }
    function keydown(event) {
        if(!active) {
            var select=candidate(event.target);
            if(select&&([' ','Enter','F4'].includes(event.key)||(event.altKey&&event.key==='ArrowDown'))) {event.preventDefault();event.stopPropagation();open(select);}
            return;
        }
        if(!active.popup.contains(event.target)&&event.target!==active.select)return;
        var key=event.key, index=active.index, rows=active.rows;
        if(key==='Tab'){close(true);return;}
        if(key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
        if(key==='Enter'||key===' '){event.preventDefault();event.stopPropagation();choose(index);return;}
        if(['ArrowDown','ArrowUp','Home','End'].includes(key)){
            event.preventDefault();event.stopPropagation();var step=key==='ArrowUp'||key==='End'?-1:1;
            var i=key==='Home'?0:key==='End'?rows.length-1:index+step;
            for(;i>=0&&i<rows.length;i+=step){if(rows[i].getAttribute('aria-disabled')!=='true'){focusOption(i);break;}}return;
        }
        if(key.length===1&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
            event.preventDefault();event.stopPropagation();
            var now=Date.now();typed=now-typedAt>800?key.toLowerCase():typed+key.toLowerCase();typedAt=now;
            for(var offset=1;offset<=rows.length;offset++){var n=(Math.max(index,0)+offset)%rows.length;if(rows[n].getAttribute('aria-disabled')!=='true'&&rows[n].textContent.toLowerCase().startsWith(typed)){focusOption(n);break;}}
        }
    }
    function scroll(event){if(active&&!active.popup.contains(event.target))close(false);}
    function resize(){close(false);}
    doc.addEventListener('mousedown',mouse,true);doc.addEventListener('click',click,true);doc.addEventListener('keydown',keydown,true);doc.addEventListener('scroll',scroll,true);win.addEventListener('resize',resize);
    registry.set(doc,{destroy:function(){close(false);style.remove();doc.removeEventListener('mousedown',mouse,true);doc.removeEventListener('click',click,true);doc.removeEventListener('keydown',keydown,true);doc.removeEventListener('scroll',scroll,true);win.removeEventListener('resize',resize);}});
};
