'use strict';
// Turns MeshCentral's device document and hardware report into one flat,
// platform-independent record. Fields a device did not report are null, so
// "not reported" can never be mistaken for "OK".
//
// The hardware report also contains BitLocker recovery passwords. Only the
// fields picked in hardware() are kept; everything else is dropped here.
const { text, time, wmiDate } = require('./util');
const { cleanAddress } = require('./network');

const number = (v) => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
const list = (v) => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [];

// "864G", "2901M", "16 GB": base is 1000 for macOS df -H, 1024 for memory.
function sized(value, base) {
    const m = /^([\d.]+)\s*([KMGTP]?)(?:i?B)?$/i.exec(String(value == null ? '' : value).trim());
    if (!m) return null;
    const n = Number(m[1]) * Math.pow(base, ' KMGTP'.indexOf(m[2].toUpperCase() || ' '));
    return Number.isFinite(n) ? n : null;
}

function mainDisk(h) {
    let size = null, free = null;
    if (h.windows && h.windows.volumes) {
        const letter = String((h.windows.osinfo && h.windows.osinfo.SystemDrive) || 'C').charAt(0).toUpperCase();
        for (const key of Object.keys(h.windows.volumes)) {
            if (key.replace(':', '').toUpperCase() !== letter) continue;
            size = number(h.windows.volumes[key].size); free = number(h.windows.volumes[key].sizeremaining);
        }
    } else {
        const mac = !!h.darwin, root = list((h.darwin || h.linux || {}).volumes).find((v) => v && v.mount_point === '/');
        if (root) {
            // Linux reports 1K blocks; macOS reports text such as "864G".
            size = mac ? sized(root.size, 1000) : number(root.size) === null ? null : number(root.size) * 1024;
            free = mac ? sized(root.available, 1000) : number(root.available) === null ? null : number(root.available) * 1024;
        }
    }
    return size > 0 && free !== null && free >= 0 && free <= size ? { size, free, percent: Math.floor(1000 * free / size) / 10 } : null;
}

function memory(h) {
    let total = 0;
    if (h.windows) for (const m of list(h.windows.memory)) total += number(m && m.Capacity) || 0;
    else if (h.linux) for (const m of list(h.linux.memory && h.linux.memory.Memory_Device)) total += sized(m && m.Size, 1024) || 0;
    else if (h.darwin) for (const m of list(h.darwin.memory)) total += sized(m && m.Size, 1024) || 0;
    return total > 0 ? total : null;
}

// Boards and cheap PCs often carry a factory placeholder instead of a name.
const PLACEHOLDER = /^(invalid|default string|none|n\/?a|not (specified|applicable|available)|unknown|system (product name|manufacturer|name)|to be filled.*|(oem )?chassis manufacturer|o\.?e\.?m\.?)$/i;
const real = (value, max) => { const s = text(value, max); return s && !PLACEHOLDER.test(s) ? s : null; };
const MAKERS = [[/lenovo/i, 'Lenovo'], [/\bdell\b|alienware/i, 'Dell'], [/hewlett|^hpe?\b/i, 'HP'], [/asus/i, 'ASUS'], [/acer/i, 'Acer'], [/samsung/i, 'Samsung'], [/micro-star|^msi\b/i, 'MSI'], [/gigabyte/i, 'Gigabyte'], [/apple/i, 'Apple'], [/microsoft/i, 'Microsoft'], [/toshiba|dynabook|^(satellite|tecra)\b/i, 'Toshiba'], [/fujitsu/i, 'Fujitsu'], [/^lg\b/i, 'LG'], [/huawei/i, 'Huawei'], [/intel/i, 'Intel'], [/vmware/i, 'VMware'], [/qemu|kvm/i, 'QEMU']];
function maker(model, ...names) {
    const known = names.map((n) => real(n, 60)).filter(Boolean);
    for (const n of [...known, model || '']) { const m = MAKERS.find(([pattern]) => pattern.test(n)); if (m) return m[1]; }
    return known[0] || null;
}

function hardware(doc) {
    const h = doc && doc.hardware;
    if (!h || typeof h !== 'object') return null;
    const id = h.identifiers || {}, win = h.windows || null, os = (win && win.osinfo) || {};
    const revision = /(\d+)\.(\d+)$/.exec(String(os.BuildRevision || ''));
    const made = maker(text(id.product_name, 80), h.linux && h.linux.sys_vendor, id.chassis_manufacturer, id.board_vendor);
    return {
        time: time(doc.time),
        disk: mainDisk(h),
        ram: memory(h),
        maker: made,
        model: real(id.product_name, 80) || real(h.linux && h.linux.product_name, 80) || (made === 'Apple' ? 'Apple Mac' : null),
        cpu: text(id.cpu_name, 100) || null,
        bios: [text(id.bios_version, 60), wmiDate(id.bios_date) || text(id.bios_date, 20)].filter(Boolean).join(', ') || null,
        biosMode: text(id.bios_mode, 40) || null,
        build: revision ? { version: Number(revision[1]), revision: Number(revision[2]), server: Number(os.ProductType) > 1 } : null,
        installed: wmiDate(os.InstallDate),
        domain: win && typeof os.PartOfDomain === 'boolean' ? (os.PartOfDomain ? text(os.Domain, 80) || 'Joined' : 'Not joined') : null,
        // Windows reports a health status for each physical drive.
        drives: win ? list(win.drives).filter((d) => d && d.Status).map((d) => ({ model: text(d.Model || d.Caption, 80), size: number(d.Size), status: text(d.Status, 30) })) : null,
        agentBuilt: time(h.agentvers && h.agentvers.commitDate)
    };
}

function system(node, architectures) {
    const arch = architectures && node.agent ? architectures[node.agent.id] : null;
    const known = `${(arch && arch.platform) || ''} ${node.osdesc || ''}`.toLowerCase();
    if (/win32|windows/.test(known)) return 'Windows';
    if (/darwin|macos|mac os|apple/.test(known)) return 'macOS';
    if (/linux|ubuntu|debian|red hat|centos|fedora|rocky|alma|suse|arch|raspbian|mint/.test(known)) return 'Linux';
    if (/bsd/.test(known)) return 'BSD';
    return 'Other';
}

function device(node, hw, lastConnect, architectures) {
    const wsc = node.wsc && typeof node.wsc === 'object' ? node.wsc : null;
    const defender = node.defender && typeof node.defender === 'object' ? node.defender : null;
    const names = (v) => Array.isArray(v) ? v.filter((u) => typeof u === 'string').map((u) => text(u, 80)).filter(Boolean) : [];
    const os = text(node.osdesc, 120).replace(/^Microsoft /, '');
    return {
        id: node._id,
        meshid: node.meshid,
        name: text(node.name, 80) || 'Unnamed',
        agent: node.mtype === 2 || (node.mtype == null && !!node.agent),
        arch: node.agent ? node.agent.id : null,
        system: system(node, architectures),
        os: os || null,
        osName: os.replace(/ - ([^/]+)\/\d+.*$/, ' $1') || null, // "Windows 11 Pro - 25H2/26200" -> "Windows 11 Pro 25H2"
        address: cleanAddress(node.ip) || cleanAddress(node.host),
        users: names(node.users),
        locked: names(node.lusers),
        idle: number(node.idletime),
        boot: time(node.lastbootuptime),
        added: node.firstconnect ? time(node.firstconnect) : null,
        lastSeen: lastConnect ? time(lastConnect.time) : null,
        antivirus: Array.isArray(node.av) ? node.av.filter((a) => a && typeof a === 'object').map((a) => ({ product: text(a.product, 60) || 'Antivirus', enabled: a.enabled, updated: a.updated })) : [],
        wsc: wsc ? { antivirus: text(wsc.antiVirus, 20), firewall: text(wsc.firewall, 20) } : null,
        defender: defender ? { realtime: defender.RealTimeProtection, tamper: defender.TamperProtected } : null,
        restart: Array.isArray(node.pr) ? node.pr.map((r) => text(r, 60)).filter(Boolean) : null,
        amt: node.intelamt && typeof node.intelamt === 'object' ? (node.intelamt.state === 2 ? 'Activated' : 'Available') : null,
        hw: hw || null,
        hwAllowed: true
    };
}

module.exports = { device, hardware, sized };
