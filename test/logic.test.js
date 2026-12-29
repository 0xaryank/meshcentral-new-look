'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseRange, locate, cleanAddress } = require('../lib/network');
const { device, hardware } = require('../lib/device');
const { createTracker } = require('../lib/tracker');
const settings = require('../lib/settings');
const { csvCell, safeJsonForHtml } = require('../lib/util');
const { windows, mac, linux, DAY } = require('./helpers');

test('address ranges: IPv4, IPv6, mapped addresses and the smallest range wins', () => {
    const nets = [{ name: 'office', range: '192.0.2.0/24', office: true }, { name: 'vpn', range: '192.0.2.6/32', office: false }, { name: 'v6', range: '2001:db8::/32', office: true }];
    assert.equal(locate('192.0.2.5', nets).name, 'office');
    assert.equal(locate('::ffff:192.0.2.5', nets).name, 'office');
    assert.equal(locate('192.0.2.6', nets).name, 'vpn');
    assert.equal(locate('10.2.0.1', nets), null);
    assert.equal(locate('2001:db8:1::5', nets).name, 'v6');
    assert.equal(locate('2001:db9::1', nets), null);
    assert.equal(locate('PC-NAME', nets), null);
    assert.equal(cleanAddress('fe80::1%eth0'), 'fe80::1');
    assert.ok(locate('200.1.1.1', [{ range: '0.0.0.0/0' }]));
    for (const bad of ['999.1.1.1/16', '192.0.2.0/33', '192.0.2.0/', 'abc', '', null, '192.0.2.0/24 x', '1.2.3']) assert.equal(parseRange(bad), null, String(bad));
});

test('disk, memory and platform are read from each system\'s own format', () => {
    const arch = { 4: { platform: 'win32' }, 6: { platform: 'linux' }, 16: { platform: 'darwin' } };
    const read = (d) => device(d.node, hardware(d.info), null, arch);
    const w = read(windows('w')), m = read(mac('m')), l = read(linux('l'));
    assert.deepEqual([w.system, m.system, l.system], ['Windows', 'macOS', 'Linux']);
    assert.equal(w.hw.disk.percent, 60); assert.equal(m.hw.disk.percent, 86.4); assert.equal(l.hw.disk.percent, 3);
    assert.equal(l.hw.disk.size, 200000000 * 1024);
    assert.deepEqual([w.hw.ram, m.hw.ram, l.hw.ram].map((v) => v / 1073741824), [16, 16, 32]);
    assert.equal(w.osName, 'Windows 11 Enterprise 25H2'); assert.equal(m.hw.model, 'Apple Mac');
    assert.equal(w.hw.installed, '2026-05-06'); assert.deepEqual(w.hw.build, { version: 26200, revision: 10251, server: false });
    assert.equal(l.address, '198.51.100.4');
});

test('makers are unified and factory placeholders are not names', () => {
    const of = (identifiers) => { const r = hardware({ hardware: { identifiers } }); return [r.maker, r.model]; };
    assert.deepEqual(of({ board_vendor: 'Hewlett-Packard', product_name: 'HP Notebook' }), ['HP', 'HP Notebook']);
    assert.deepEqual(of({ board_vendor: 'FF50', chassis_manufacturer: 'TOSHIBA', product_name: 'Satellite' }), ['Toshiba', 'Satellite']);
    assert.deepEqual(of({ board_vendor: 'Gigabyte Technology Co., Ltd.', chassis_manufacturer: 'Default string', product_name: 'System Product Name' }), ['Gigabyte', null]);
    assert.deepEqual(of({ board_vendor: 'Small Maker', product_name: 'INVALID' }), ['Small Maker', null]);
    assert.deepEqual(of({ board_vendor: 'FF50', chassis_manufacturer: 'OEM Chassis ManuFacturer', product_name: 'Satellite P55' }), ['Toshiba', 'Satellite P55']);
    assert.deepEqual(of({}), [null, null]);
});

test('nothing secret survives reading a hardware report', () => {
    assert.equal(JSON.stringify(hardware(windows('w').info)).includes('fixture-only-'), false);
});

test('broken or missing data never throws', () => {
    for (const hw of [undefined, null, 'x', {}, { windows: null }, { windows: { volumes: { C: {} } } }, { linux: { volumes: 'x', memory: null } }, { darwin: {} }]) assert.doesNotThrow(() => hardware({ hardware: hw }));
    assert.doesNotThrow(() => device({ _id: 'node//x' }, null, null, null));
    assert.equal(hardware({ hardware: { windows: { volumes: { C: { size: 0, sizeremaining: 0 } } } } }).disk, null);
});

test('tracker counts short drops, not sleep, shutdown or server restarts', () => {
    let t = 1800000000000; const min = 60000, tr = createTracker(() => t);
    const go = (id, minutes, on) => { t += minutes * min; tr.add(id, t, on); };
    go('a', 0, true); go('a', 30, false); go('a', 2, true); go('a', 30, false); go('a', 3, true); // two drops
    go('a', 30, false); go('a', 120, true);                                                        // slept for two hours
    assert.equal(tr.drops('a'), 2);
    t += DAY; tr.prune();
    assert.equal(tr.drops('a'), 0, 'older than 24 hours');
    assert.equal(tr.online(['a']).at(-1).n, 1, 'still online after pruning');

    // MeshCentral restart: s 2 = stopping, s 1 = starting, then agents reconnect.
    const start = t, r = createTracker(() => start);
    const at = (m) => new Date(start - m * min);
    r.replay([{ time: at(300), nodeid: 'b', power: 1 }, { time: at(120), nodeid: '*', power: 0, s: 2 }, { time: at(120), nodeid: 'b', power: 0, oldPower: 1 }, { time: at(119), nodeid: '*', power: 0, s: 1 }, { time: at(118), nodeid: 'b', power: 1 }], start - 5 * min);
    assert.equal(r.drops('b'), 0);
    r.add('b', start - 4 * min, true);
    assert.equal(r.drops('b'), 0, 'reconnect after this start');
});

test('tracker: a device first seen going offline was online before, and no data means null', () => {
    const t = 1800000000000, tr = createTracker(() => t);
    assert.equal(tr.online(['x'])[0].n, null);
    tr.replay([{ time: new Date(t - 23.5 * 3600000), nodeid: 'y', power: 1 }, { time: new Date(t - 6 * 3600000), nodeid: 'x', power: 0, oldPower: 1 }], t - 1000);
    const points = tr.online(['x']);
    assert.equal(points[24].n, 1); assert.equal(points.at(-1).n, 0);
});

test('tracker survives a save and load for SQL databases', () => {
    let t = 1800000000000; const a = createTracker(() => t);
    a.add('x', t, true); t += 600000; a.add('x', t, false); t += 60000; a.add('x', t, true);
    const b = createTracker(() => t); b.load(JSON.parse(JSON.stringify(a.save())), t);
    assert.equal(b.drops('x'), 1);
});

test('settings are validated and unusable stored values fall back to defaults', () => {
    const ok = Object.assign({}, settings.DEFAULTS, { networks: [{ name: 'Office', range: '192.0.2.0/24', office: true }] });
    assert.equal(settings.validate(ok).networks[0].range, '192.0.2.0/24');
    for (const bad of [{ diskCritical: 0 }, { diskCritical: 20 }, { goneDays: 1.5 }, { refresh: 1 }, { networks: 'x' }, { networks: [{ range: 'nope' }] }, { networks: [{ range: '10.0.0.0/8' }, { range: '10.9.9.9/8' }] }]) assert.throws(() => settings.validate(Object.assign({}, ok, bad)), { userError: true }, JSON.stringify(bad));
    assert.deepEqual(settings.clean(null), settings.DEFAULTS);
    assert.equal(settings.clean({ diskCritical: 'x' }).diskCritical, 5);
    assert.equal(settings.DEFAULTS.startPage, 'dashboard'); assert.equal(settings.clean({startPage:'devices'}).startPage,'devices'); assert.equal(settings.clean({startPage:'invalid'}).startPage,'dashboard'); assert.deepEqual(settings.DEFAULTS.networks, []);
});

test('CSV cells cannot start a formula, and page data cannot close the script tag', () => {
    assert.equal(csvCell('=cmd()'), '"\'=cmd()"'); assert.equal(csvCell('a"b'), '"a""b"');
    assert.equal(safeJsonForHtml({ a: '</script>' }).includes('<'), false);
});
