'use strict';
// Fully synthetic test fixtures: RFC 5737 documentation-only IPs, example.invalid domain, and deliberately invalid placeholder values. No real hosts, users, credentials or recovery keys.
const GB = 1e9, DAY = 86400000;
const ADMIN = 0xFFFFFFFF;

function windows(id, over = {}) {
    const node = Object.assign({
        _id: `node//${id}`, type: 'node', domain: '', meshid: 'mesh//a', mtype: 2, name: id.toUpperCase(), ip: '192.0.2.5', host: '192.0.2.5', agent: { id: 4, ver: 0 },
        osdesc: 'Microsoft Windows 11 Enterprise - 25H2/26200', users: ['EXAMPLE\\demo-user'], lusers: [], idletime: 5, lastbootuptime: Date.now() - DAY, firstconnect: Date.now() - 100 * DAY,
        av: [{ product: 'Windows Defender', enabled: true, updated: true }], wsc: { antiVirus: 'OK', firewall: 'OK', autoUpdate: 'OK' }, defender: { RealTimeProtection: true, TamperProtected: true }, pr: ['File Rename']
    }, over.node);
    const info = over.info === null ? null : {
        _id: `sinode//${id}`, type: 'sysinfo', domain: '', time: Date.now() - 3600000, hash: 'x',
        hardware: Object.assign({
            identifiers: { product_name: 'Example Laptop', cpu_name: 'Example CPU', bios_version: 'N1', bios_date: '20250102000000.000000+000', bios_mode: 'UEFI' },
            agentvers: { commitDate: '2026-02-16T00:43:44.000Z' },
            windows: {
                osinfo: { BuildRevision: '10.0.26200.10251', ProductType: 1, SystemDrive: 'C:', PartOfDomain: true, Domain: 'example.invalid', InstallDate: '20260506095650.000000-240' },
                volumes: { C: { type: 'NTFS', size: 500 * GB, sizeremaining: 300 * GB, recoveryPassword: 'fixture-only-not-a-key', identifier: 'fixture-only-volume-label' }, q: { type: 'Network Drive' } },
                bitlocker: { '{fixture-only-volume-label}': { rp: 'fixture-only-not-a-key', t: 1 } },
                memory: [{ Capacity: '8589934592' }, { Capacity: 8589934592 }], drives: [{ Model: 'Disk', Size: '512105932800', Status: 'OK' }]
            }
        }, over.hardware)
    };
    return { node, info };
}

const mac = (id) => ({
    node: { _id: `node//${id}`, type: 'node', domain: '', meshid: 'mesh//a', mtype: 2, name: id, ip: '203.0.113.9', agent: { id: 16 }, osdesc: 'macOS 15.8.3', users: ['mia'], lastbootuptime: Date.now() - DAY, firstconnect: Date.now() - 50 * DAY },
    info: { _id: `sinode//${id}`, type: 'sysinfo', domain: '', time: Date.now(), hardware: { identifiers: { board_vendor: 'Apple Inc.', cpu_name: 'Apple M2' }, agentvers: { commitDate: '2026-06-02T00:00:00.000Z' }, darwin: { memory: [{ Size: '16 GB' }], volumes: [{ mount_point: '/dev', size: '192k', available: '0B' }, { mount_point: '/', size: '1000G', available: '864G' }] } } }
});
const linux = (id) => ({
    node: { _id: `node//${id}`, type: 'node', domain: '', meshid: 'mesh//b', mtype: 2, name: id, ip: '::ffff:198.51.100.4', agent: { id: 6 }, osdesc: 'Ubuntu 24.04.5 LTS', lastbootuptime: Date.now() - 40 * DAY, firstconnect: Date.now() - 50 * DAY },
    info: { _id: `sinode//${id}`, type: 'sysinfo', domain: '', time: Date.now(), hardware: { identifiers: { product_name: 'Server X', cpu_name: 'EPYC' }, agentvers: { commitDate: '2026-02-16T00:00:00.000Z' }, linux: { memory: { Memory_Device: [{ Size: '32 GB' }, { Size: 'No Module Installed' }] }, volumes: [{ mount_point: '/boot/efi', size: '1000', available: '900' }, { mount_point: '/', size: '200000000', available: '6000000' }] } } }
});

// A small stand-in for the parts of MeshCentral the plugin uses.
function fakeServer(devices, options = {}) {
    const docs = new Map(), connected = {};
    for (const d of devices) { docs.set(d.node._id, d.node); if (d.info) docs.set(d.info._id, d.info); if (d.last) docs.set('lc' + d.node._id, { _id: 'lc' + d.node._id, type: 'lastconnect', domain: '', time: d.last }); if (d.on !== false) connected[d.node._id] = { connectivity: d.conn || 1, meshid: d.node.meshid }; }
    const listeners = [], calls = [];
    const db = {
        databaseType: 1, powerfile: { find: (q, cb) => cb(null, options.power || []) },
        Get: (id, cb) => { calls.push(['Get', id]); cb(null, docs.has(id) ? [structuredClone(docs.get(id))] : []); },
        Set: (doc, cb) => { docs.set(doc._id, structuredClone(doc)); if (cb) cb(null); },
        GetAllTypeNoTypeField: (type, domain, cb) => { calls.push(['All', type]); cb(null, [...docs.values()].filter((d) => d.type === type && d.domain === domain).map((d) => structuredClone(d))); }
    };
    const parent = {
        db, args: {}, connectivityByNode: connected, GetConnectivityState: (id) => connected[id],
        meshAgentsArchitectureNumbers: { 4: { platform: 'win32' }, 6: { platform: 'linux' }, 16: { platform: 'darwin' } },
        AddEventDispatch: (ids, t) => listeners.push(t), RemoveAllEventDispatch: (t) => { const i = listeners.indexOf(t); if (i >= 0) listeners.splice(i, 1); },
        webserver: {
            meshes: { 'mesh//a': { _id: 'mesh//a', name: 'Laptops' }, 'mesh//b': { _id: 'mesh//b', name: 'Servers' } }, users: {}, userGroups: {}, wsagents: options.agents || {},
            GetAllMeshIdWithRights: (u) => Object.keys(u.links || {}).filter((l) => l.startsWith('mesh/')),
            GetNodeRights: (u, mesh, node) => ((u.links || {})[mesh] || { rights: 0 }).rights | ((u.links || {})[node] || { rights: 0 }).rights
        }
    };
    parent.webserver.GetNodeRights = ((f) => (u, m, n) => f(u, m, n) >>> 0)(parent.webserver.GetNodeRights);
    const denied = options.denied || ['export_csv'];
    const handler = { parent, plugins: {}, registerPermissions() {}, checkPluginPermission: (user, plugin, key, node, mesh) => user.siteadmin === ADMIN || (options.permission ? options.permission(user, key, node, mesh) : !denied.includes(key)) };
    return { handler, parent, docs, connected, listeners, calls };
}
const session = (user) => ({ user, domain: { id: '' }, ws: { send() {} } });
const admin = { _id: 'user//admin', name: 'admin', domain: '', siteadmin: ADMIN, links: { 'mesh//a': { rights: ADMIN }, 'mesh//b': { rights: ADMIN } } };

module.exports = { GB, DAY, ADMIN, windows, mac, linux, fakeServer, session, admin };
