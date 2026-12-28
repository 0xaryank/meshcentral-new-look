'use strict';
// Address ranges for the trusted/remote decision. IPv4 and IPv6, as BigInt.
const net = require('net');

// "::ffff:192.0.2.3" and "192.0.2.3" are the same device address.
function cleanAddress(value) {
    if (typeof value !== 'string') return null;
    let s = value.trim().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(s);
    if (mapped) s = mapped[1];
    return net.isIP(s) ? s : null;
}

function toNumber(address) {
    if (net.isIPv4(address)) return address.split('.').reduce((n, part) => (n << 8n) | BigInt(part), 0n);
    let s = address;
    const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
    if (v4) {
        const n = toNumber(v4[1]);
        s = s.slice(0, -v4[1].length) + (n >> 16n).toString(16) + ':' + (n & 0xffffn).toString(16);
    }
    const halves = s.split('::');
    const head = halves[0] ? halves[0].split(':') : [];
    const tail = halves.length > 1 && halves[1] ? halves[1].split(':') : [];
    const groups = halves.length > 1 ? [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail] : head;
    return groups.reduce((n, part) => (n << 16n) | BigInt('0x' + part), 0n);
}

// Returns { family, prefix, base, text } or null when the range is not valid.
function parseRange(value) {
    if (typeof value !== 'string') return null;
    const m = /^([^/\s]+)(?:\/(\d{1,3}))?$/.exec(value.trim());
    if (!m) return null;
    const address = cleanAddress(m[1]);
    if (!address) return null;
    const family = net.isIP(address), bits = family === 4 ? 32 : 128;
    const prefix = m[2] === undefined ? bits : Number(m[2]);
    if (prefix > bits) return null;
    return { family, prefix, base: toNumber(address) >> BigInt(bits - prefix), text: `${address}/${prefix}` };
}

// The smallest matching range wins, so a /32 beats a /16.
function locate(value, networks) {
    const address = cleanAddress(value);
    if (!address) return null;
    const family = net.isIP(address), bits = family === 4 ? 32 : 128, number = toNumber(address);
    let best = null;
    for (const network of networks) {
        const range = parseRange(network.range);
        if (!range || range.family !== family || (number >> BigInt(bits - range.prefix)) !== range.base) continue;
        if (!best || range.prefix > best.prefix) best = { prefix: range.prefix, network };
    }
    return best ? best.network : null;
}

module.exports = { cleanAddress, parseRange, locate };
