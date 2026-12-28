'use strict';

const DAY = 86400000;

// Text from devices is untrusted: always a bounded, single-line string.
function text(value, max) {
    if (value == null || typeof value === 'object') return '';
    return String(value).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max || 200);
}

// Accepts numbers, numeric strings, Dates and ISO strings. Returns ms or null.
function time(value) {
    if (value == null || value === '') return null;
    const t = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : /^\d+$/.test(value) ? Number(value) : Date.parse(value);
    return Number.isFinite(t) && t > 0 ? t : null;
}

// Windows management dates look like 20260506095650.000000-240.
function wmiDate(value) {
    const m = /^(\d{4})(\d{2})(\d{2})/.exec(String(value || ''));
    return m && +m[1] > 1980 && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function safeJsonForHtml(value) {
    return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

// A spreadsheet runs cells that start with = + - @ as formulas.
function csvCell(value) {
    let s = value == null ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
}

class UserError extends Error {
    constructor(message) { super(message); this.userError = true; }
}

module.exports = { DAY, text, time, wmiDate, safeJsonForHtml, csvCell, UserError };
