'use strict';
const { text, UserError } = require('./util');
const { parseRange } = require('./network');

// New installs open Dashboard and have no trusted networks.
const DEFAULTS = { startPage: 'dashboard', networks: [], diskCritical: 5, diskSerious: 10, goneDays: 30, bootDays: 30, drops: 5, refresh: 60 };
const LIMITS = {
    diskCritical: ['Low disk space, critical', 1, 50], diskSerious: ['Low disk space, high', 2, 80], goneDays: ['Inactive device', 1, 365],
    bootDays: ['Maximum uptime', 1, 365], drops: ['Frequent disconnects', 2, 100], refresh: ['Refresh interval', 15, 3600]
};

function clean(input) {
    const out = Object.assign({}, DEFAULTS, { networks: [] });
    if (!input || typeof input !== 'object') return out;
    if (input.startPage === 'dashboard' || input.startPage === 'devices') out.startPage = input.startPage;
    for (const key of Object.keys(LIMITS)) if (Number.isInteger(input[key]) && input[key] >= LIMITS[key][1] && input[key] <= LIMITS[key][2]) out[key] = input[key];
    if (out.diskSerious <= out.diskCritical) { out.diskCritical = DEFAULTS.diskCritical; out.diskSerious = DEFAULTS.diskSerious; }
    if (Array.isArray(input.networks)) for (const n of input.networks) {
        const range = n && parseRange(n.range);
        if (range) out.networks.push({ name: text(n.name, 60) || range.text, range: range.text, office: n.office === true });
    }
    return out;
}

// Same as clean(), but says what is wrong instead of silently using defaults.
function validate(input) {
    if (!input || typeof input !== 'object') throw new UserError('No settings received.');
    for (const key of Object.keys(LIMITS)) {
        const [label, min, max] = LIMITS[key];
        if (!Number.isInteger(input[key]) || input[key] < min || input[key] > max) throw new UserError(`${label} must be a whole number from ${min} to ${max}.`);
    }
    if (input.diskSerious <= input.diskCritical) throw new UserError('The high threshold for low disk space must be greater than the critical threshold.');
    if (!Array.isArray(input.networks) || input.networks.length > 200) throw new UserError('You can add up to 200 trusted networks.');
    const seen = new Set();
    for (const n of input.networks) {
        const range = n && parseRange(n.range);
        if (!range) throw new UserError(`"${text(n && n.range, 60)}" is not a valid subnet. Use CIDR notation, for example 192.168.1.0/24.`);
        const key = `${range.family}/${range.prefix}/${range.base}`;
        if (seen.has(key)) throw new UserError(`${range.text} is listed twice.`);
        seen.add(key);
    }
    return clean(input);
}

module.exports = { DEFAULTS, LIMITS, clean, validate };
