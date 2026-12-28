#!/usr/bin/env node
// Builds release-assets/<zip> in the layout MeshCentral's installer expects:
// one top-level folder named after shortName, an explicit directory entry for
// every folder (parents first), forward slashes, fixed timestamps so the same
// sources always produce the same bytes. No dependencies.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const SHORT = config.shortName;
// Runtime files only. Add folders your plugin needs (public/, includes/, ...).
const INCLUDE = [`${SHORT}.js`, 'config.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'lib', 'views', 'optional-native-web'];
const OUT = path.join(root, 'release-assets', process.argv[2] || 'MeshCentral-New-Look.zip');

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

function collect() {
    const entries = new Map(); // zip name -> Buffer | null (directory)
    const addDir = (name) => { if (!entries.has(name)) entries.set(name, null); };
    addDir(`${SHORT}/`);
    const walk = (rel) => {
        const abs = path.join(root, rel);
        if (!fs.existsSync(abs)) return;
        const parts = rel.split(path.sep);
        for (let i = 1; i < parts.length + (fs.statSync(abs).isDirectory() ? 1 : 0); i++) addDir(`${SHORT}/${parts.slice(0, i).join('/')}/`);
        if (fs.statSync(abs).isDirectory()) { for (const child of fs.readdirSync(abs).sort()) walk(path.join(rel, child)); return; }
        let data = fs.readFileSync(abs);
        if (/\.(js|json|md|handlebars|html|css|txt|ps1|sh)$/i.test(rel)) data = Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'));
        entries.set(`${SHORT}/${parts.join('/')}`, data);
    };
    for (const item of INCLUDE) walk(item);
    // Sort so every parent directory precedes its children.
    return [...entries.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function build(entries) {
    const local = [], central = [];
    let offset = 0;
    const DOS_TIME = 0, DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01 00:00
    for (const [name, data] of entries) {
        const nameBuf = Buffer.from(name, 'utf8');
        const isDir = data === null;
        const raw = isDir ? Buffer.alloc(0) : data;
        const deflated = isDir ? raw : zlib.deflateRawSync(raw, { level: 9 });
        const method = isDir ? 0 : 8;
        const crc = isDir ? 0 : crc32(raw);
        const header = Buffer.alloc(30);
        header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x0800, 6); header.writeUInt16LE(method, 8);
        header.writeUInt16LE(DOS_TIME, 10); header.writeUInt16LE(DOS_DATE, 12); header.writeUInt32LE(crc, 14);
        header.writeUInt32LE(deflated.length, 18); header.writeUInt32LE(raw.length, 22); header.writeUInt16LE(nameBuf.length, 26); header.writeUInt16LE(0, 28);
        local.push(header, nameBuf, deflated);
        const cd = Buffer.alloc(46);
        cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(0x031E, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8); cd.writeUInt16LE(method, 10);
        cd.writeUInt16LE(DOS_TIME, 12); cd.writeUInt16LE(DOS_DATE, 14); cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(deflated.length, 20); cd.writeUInt32LE(raw.length, 24);
        cd.writeUInt16LE(nameBuf.length, 28); cd.writeUInt16LE(0, 30); cd.writeUInt16LE(0, 32); cd.writeUInt16LE(0, 34); cd.writeUInt16LE(isDir ? 0x10 : 0, 36);
        cd.writeUInt32LE((isDir ? 0o40755 : 0o100644) << 16 >>> 0, 38); cd.writeUInt32LE(offset, 42);
        central.push(cd, nameBuf);
        offset += 30 + nameBuf.length + deflated.length;
    }
    const cdBuf = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(offset, 16);
    return Buffer.concat([...local, cdBuf, end]);
}

const zip = build(collect());
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, zip);
console.log(`${OUT}\nSHA-256 ${require('crypto').createHash('sha256').update(zip).digest('hex').toUpperCase()}`);
