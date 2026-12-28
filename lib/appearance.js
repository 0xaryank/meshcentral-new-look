'use strict';

const { UserError } = require('./util');
const MAX_BYTES = 64 * 1024;
const MAX_SIDE = 512;

// Only canonical base64 and raster containers with a bounded canvas are accepted.
function raster(value) {
    const match = typeof value === 'string' && value.length <= Math.ceil(MAX_BYTES / 3) * 4 + 32 &&
        /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if (!match) return false;
    const [, type, encoded] = match, data = Buffer.from(encoded, 'base64');
    if (data.length > MAX_BYTES || data.toString('base64') !== encoded) return false;
    let width, height;
    if (type === 'png' && data.length >= 45 && data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
        data.readUInt32BE(8) === 13 && data.toString('ascii', 12, 16) === 'IHDR' &&
        data.subarray(-12).equals(Buffer.from('0000000049454e44ae426082', 'hex'))) {
        let imageData = false;
        for (let offset = 8; offset < data.length;) {
            if (offset + 12 > data.length) return false;
            const length = data.readUInt32BE(offset);
            const kind = data.toString('ascii', offset + 4, offset + 8);
            offset += length + 12;
            if (offset > data.length || kind === 'acTL') return false;
            if (kind === 'IDAT' && length) imageData = true;
            if (kind === 'IEND' && offset !== data.length) return false;
        }
        if (!imageData) return false;
        width = data.readUInt32BE(16); height = data.readUInt32BE(20);
    } else if (type === 'jpeg' && data.length > 12 && data.readUInt16BE(0) === 0xffd8 && data.readUInt16BE(data.length - 2) === 0xffd9) {
        for (let at = 2; at + 4 < data.length;) {
            if (data[at++] !== 0xff) break;
            while (data[at] === 0xff) at++;
            const marker = data[at++];
            if (marker === 0xda || marker === 0xd9 || at + 2 > data.length) break;
            const length = data.readUInt16BE(at);
            if (length < 2 || at + length > data.length) break;
            if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker) && length >= 8) {
                height = data.readUInt16BE(at + 3); width = data.readUInt16BE(at + 5); break;
            }
            at += length;
        }
    } else if (type === 'webp' && data.length >= 30 && data.toString('ascii', 0, 4) === 'RIFF' &&
        data.readUInt32LE(4) === data.length - 8 && data.toString('ascii', 8, 12) === 'WEBP') {
        const kind = data.toString('ascii', 12, 16);
        let imageData = false;
        for (let offset = 12; offset < data.length;) {
            if (offset + 8 > data.length) return false;
            const tag = data.toString('ascii', offset, offset + 4);
            const length = data.readUInt32LE(offset + 4);
            if (tag === 'ANIM' || tag === 'ANMF') return false;
            if ((tag === 'VP8 ' && length >= 10) || (tag === 'VP8L' && length >= 5)) imageData = true;
            offset += 8 + length + (length & 1);
            if (offset > data.length) return false;
        }
        if (!imageData) return false;
        if (kind === 'VP8X' && !(data[20] & 2)) {
            width = 1 + data.readUIntLE(24, 3); height = 1 + data.readUIntLE(27, 3);
        } else if (kind === 'VP8 ' && data.subarray(23, 26).equals(Buffer.from('9d012a', 'hex'))) {
            width = data.readUInt16LE(26) & 0x3fff; height = data.readUInt16LE(28) & 0x3fff;
        } else if (kind === 'VP8L' && data[20] === 0x2f) {
            const size = data.readUInt32LE(21);
            width = 1 + (size & 0x3fff); height = 1 + ((size >>> 14) & 0x3fff);
        }
    }
    return Boolean(width > 0 && height > 0 && width <= MAX_SIDE && height <= MAX_SIDE);
}

const ACCENTS = { dark: ['blue','green','purple'], light: ['gray','olive','blue'] };
const BACKGROUNDS = { dark: ['black', 'charcoal', 'midnight'], light: ['white', 'ice', 'mint'] };
const DEFAULTS = { mode: 'dark', dark: { background: 'black', accent: 'blue' }, light: { background: 'white', accent: 'gray' } };
const FAMILIES = Object.freeze({
    default: { dark: {background:'black',accent:'blue'}, light: {background:'white',accent:'gray'} },
    bento: { dark: {background:'black',accent:'green'}, light: {background:'white',accent:'blue'} },
    matrix: { dark: {background:'black',accent:'blue'}, light: {background:'white',accent:'gray'} },
    form: { dark: {background:'charcoal',accent:'blue'}, light: {background:'ice',accent:'blue'} }
});
function familyProfiles(family) {
    if (!Object.hasOwn(FAMILIES,family)) return null;
    return {dark:{...FAMILIES[family].dark},light:{...FAMILIES[family].light}};
}
function modeOf(input) { return input?.mode === 'light' ? 'light' : 'dark'; }
function cleanCustomAccent(value) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : null;
}
function customAccentField(value) {
    const color=cleanCustomAccent(value);
    return color?{customAccent:color}:{};
}

function cleanProfile(input, mode, fallback = DEFAULTS[mode]) {
    return {
        accent: ACCENTS[mode].includes(input?.accent) ? input.accent : fallback.accent,
        background: BACKGROUNDS[mode].includes(input?.background) ? input.background : fallback.background
    };
}
function cleanDefaults(input) {
    const profiles=familyProfiles(input?.family);
    if(profiles) return {mode:modeOf(input), family:input.family, ...profiles};
    return { mode: modeOf(input), dark: cleanProfile(input?.dark, 'dark'), light: cleanProfile(input?.light, 'light') };
}
function validateProfile(input, mode) {
    if (!input || !ACCENTS[mode].includes(input.accent) || !BACKGROUNDS[mode].includes(input.background))
        throw new UserError('Choose an available accent and background for this mode.');
}
function validateDefaults(input) {
    if (!input || !['dark','light'].includes(input.mode)) throw new UserError('Choose a default appearance mode.');
    if (input.customAccent != null || input.dark?.customAccent != null || input.light?.customAccent != null)
        throw new UserError('Custom accents are a personal Default-theme preference.');

    if (Object.hasOwn(input,'family')) {
        const profiles=familyProfiles(input.family);
        if(!profiles)throw new UserError('Choose an available theme.');
        for(const mode of ['dark','light']) if(Object.hasOwn(input,mode) && (input[mode]?.background!==profiles[mode].background || input[mode]?.accent!==profiles[mode].accent))throw new UserError('Choose a complete theme.');
        return cleanDefaults(input);
    }
    validateProfile(input.dark,'dark');
    validateProfile(input.light,'light');
    return cleanDefaults(input);
}
function cleanAppearance(input = {}, defaults = DEFAULTS) {
    if (!input || typeof input !== 'object') input = {};
    const mode = input.mode === 'light' || input.mode === 'dark' ? input.mode : defaults.mode;
    const profiles=familyProfiles(input.family);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    return {
        mode, ...(profiles?{family:input.family,...profiles[mode]}:cleanProfile(input, mode, defaults[mode])),
        ...(input.family==='default'?customAccentField(input.customAccent):{}),
        name: name.length <= 64 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name) ? name : '',
        logo: raster(input.logo) ? input.logo : ''
    };
}
function resolveAppearance(record, defaults) {
    defaults = cleanDefaults(defaults);
    const own = record && record.inherit !== true ? record : null;
    const mode = own ? modeOf(own) : defaults.mode;
    // Explicit families pair the modes. Legacy independent palettes remain unchanged
    // until their owner chooses a family; new accounts inherit the original default.
    const defaultPair=['dark','light'].every(m=>Object.entries(FAMILIES.default[m]).every(([k,v])=>defaults[m][k]===v));
    const family=own ? (familyProfiles(own.family)?own.family:null) : (defaults.family || (defaultPair?'default':null));
    const profiles = familyProfiles(family) || { dark: cleanProfile(own?.profiles?.dark || (own && mode === 'dark' ? own : null),'dark',defaults.dark),
        light: cleanProfile(own?.profiles?.light || (own && mode === 'light' ? own : null),'light',defaults.light) };
    // Personal Default-theme accents are validated independently for both modes.
    if (family==='default' && own) for (const m of ['dark','light']) {
        const record=own.profiles?.[m] || (m===mode?own:null);
        Object.assign(profiles[m],customAccentField(record?.customAccent));
    }
    return { appearance: cleanAppearance({mode, ...(family?{family}:{}), ...profiles[mode], name: own?.name, logo: own?.logo},defaults),
        appearanceDefaults: defaults, appearanceProfiles: profiles };
}
function validateAppearance(input) {
    if (!input || typeof input !== 'object') throw new UserError('Choose an appearance to save.');
    if (Object.hasOwn(input,'mode') && !['dark','light'].includes(input.mode)) throw new UserError('Choose Light or Dark.');
    const mode=modeOf(input);
    if(Object.hasOwn(input,'family')){
        const profiles=familyProfiles(input.family);
        if(!profiles)throw new UserError('Choose an available theme.');
        for(const k of ['background','accent'])if(Object.hasOwn(input,k)&&input[k]!==profiles[mode][k])throw new UserError('Choose a complete theme.');
    }
    if (input.customAccent != null && (input.family !== 'default' || !cleanCustomAccent(input.customAccent)))
        throw new UserError('Choose a six-digit hex accent for the Default theme.');
    if (Object.hasOwn(input, 'accent') && !ACCENTS[mode].includes(input.accent)) throw new UserError('Choose an available accent.');
    if (Object.hasOwn(input, 'background') && !BACKGROUNDS[mode].includes(input.background)) throw new UserError('Choose a background for this mode.');
    const result = cleanAppearance(input);
    if (input.logo && !result.logo) throw new UserError('Choose a PNG, JPEG or WebP up to 64 KB and 512 by 512 pixels.');
    if (input.name && result.name !== String(input.name).trim()) throw new UserError('Enter a plain display name up to 64 characters.');
    return result;
}

module.exports = { cleanAppearance, validateAppearance, cleanDefaults, validateDefaults, resolveAppearance, familyProfiles };
