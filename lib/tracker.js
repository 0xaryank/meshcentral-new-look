'use strict';
// Remembers when each device went on and offline during the last 24 hours, for
// the online chart and the frequent disconnects check.
// MeshCentral has no time-limited query for its power history, so this keeps
// its own short list, filled once at startup and then from live events.
const WINDOW = 86400000;
const DROP_GAP = 600000;      // offline for less than 10 minutes = a drop
const MAX_PER_DEVICE = 2000;

function createTracker(now) {
    const devices = new Map(); // node id -> [{ t, on, restart }]
    let since = now();         // start of the data we have

    function add(id, t, on, restart) {
        let list = devices.get(id);
        if (!list) devices.set(id, list = []);
        const last = list[list.length - 1];
        if (last && (last.on === on || t < last.t)) return;
        list.push({ t, on, restart: restart === true });
        if (list.length > MAX_PER_DEVICE) list.shift();
    }

    // A stopping server disconnects every device. Those are not real drops.
    function serverRestart(t) {
        for (const [id, list] of devices) if (list.length && list[list.length - 1].on) add(id, Math.max(t, list[list.length - 1].t), false, true);
    }

    // MeshCentral power records in time order. power 1 = agent connected.
    // nodeid "*" marks the server: s 2 = stopping, s 1 = starting.
    function replay(records, processStart) {
        const live = [];
        for (const [id, list] of devices) for (const e of list) live.push([id, e]);
        devices.clear();
        let stopping = false;
        for (const r of records) {
            const t = new Date(r.time).getTime();
            if (!Number.isFinite(t) || t >= processStart) continue;
            if (r.nodeid === '*') { if (r.s === 2) stopping = true; else { serverRestart(t); stopping = false; } continue; }
            if (typeof r.nodeid !== 'string') continue;
            const on = r.power === 1;
            if (!on && r.oldPower === 1 && !devices.has(r.nodeid)) devices.set(r.nodeid, [{ t: now() - WINDOW, on: true, restart: false }]);
            add(r.nodeid, t, on, stopping);
            if (t < since) since = t;
        }
        serverRestart(processStart);
        // The oldest record is close to the window start on any busy server.
        if (since < now() - WINDOW + 7200000) since = now() - WINDOW;
        live.sort((a, b) => a[1].t - b[1].t).forEach(([id, e]) => add(id, e.t, e.on, e.restart));
    }

    function prune() {
        const start = now() - WINDOW;
        if (since < start) since = start;
        for (const [id, list] of devices) {
            // Keep the last change before the window: it is the state at its start.
            while (list.length > 1 && list[1].t <= start) list.shift();
            if (list.length === 1 && !list[0].on && list[0].t <= start) devices.delete(id);
        }
    }

    function drops(id) {
        const list = devices.get(id), start = now() - WINDOW;
        if (!list) return 0;
        let n = 0;
        for (let i = 1; i < list.length; i++) if (list[i].on && !list[i - 1].on && !list[i - 1].restart && list[i - 1].t >= start && list[i].t - list[i - 1].t < DROP_GAP) n++;
        return n;
    }

    // Online devices every 30 minutes; null before the data starts.
    function online(ids) {
        const end = now(), points = [];
        const lists = ids.map((id) => devices.get(id)).filter(Boolean);
        for (let i = 48; i >= 0; i--) {
            const t = end - i * 1800000;
            if (t < since) { points.push({ t, n: null }); continue; }
            let n = 0;
            for (const list of lists) {
                let on = false;
                for (const e of list) { if (e.t > t) break; on = e.on; }
                if (on) n++;
            }
            points.push({ t, n });
        }
        return points;
    }

    return {
        add, replay, prune, drops, online,
        since: () => since,
        save: () => ({ since, devices: [...devices].map(([id, list]) => [id, list.map((e) => [e.t, e.on ? 1 : 0, e.restart ? 1 : 0])]) }),
        load: (data, processStart) => {
            if (!data || !Array.isArray(data.devices)) return;
            const live = [...devices].flatMap(([id, list]) => list.map((e) => [id, e]));
            devices.clear();
            for (const [id, list] of data.devices) devices.set(id, list.map((e) => ({ t: e[0], on: e[1] === 1, restart: e[2] === 1 })));
            since = Math.min(since, data.since);
            serverRestart(processStart);
            live.forEach(([id, e]) => add(id, e.t, e.on, e.restart));
            prune();
        }
    };
}

// User activity is sampled, unlike connectivity (which has native event history).
// Keep only short-lived device IDs and category codes, never names or input data.
// Browser reloads retain the samples; server/plugin restarts begin a new window.
const ACTIVITY_INTERVAL = 5 * 60000;
const ACTIVITY_STATES = Object.freeze(['Active', 'Idle', 'Locked', 'No user signed in', 'Signed in']);
function createActivityHistory(now) {
    const domains = new Map();
    function prune() {
        const start = now() - WINDOW;
        for (const samples of domains.values()) while (samples.length && samples[0].t < start) samples.shift();
    }
    function due(domain) {
        const samples = domains.get(domain);
        return !samples?.length || now() - samples[samples.length - 1].t >= ACTIVITY_INTERVAL;
    }
    function sample(domain, states) {
        if (!due(domain)) return false;
        prune();
        let samples = domains.get(domain);
        if (!samples) domains.set(domain, samples = []);
        const byState = ACTIVITY_STATES.map(() => []);
        for (const [id, state] of states) {
            const code = ACTIVITY_STATES.indexOf(state);
            if (code !== -1) byState[code].push(id);
        }
        samples.push({ t: now(), byState });
        // Even if the clock changes, cap the rolling history.
        while (samples.length > WINDOW / ACTIVITY_INTERVAL + 1) samples.shift();
        return true;
    }
    function timeline(domain, ids) {
        prune();
        const allowed = new Set(ids), end = now();
        const points = (domains.get(domain) || []).map(({ t, byState }) => ({
            t, counts: byState.map(group => group.reduce((n, id) => n + Number(allowed.has(id)), 0))
        }));
        return { end, since: points[0]?.t ?? null, interval: ACTIVITY_INTERVAL, states: ACTIVITY_STATES.slice(), points };
    }
    return { due, sample, timeline, prune, domains: () => [...domains.keys()] };
}
module.exports = { createTracker, WINDOW, createActivityHistory, ACTIVITY_INTERVAL, ACTIVITY_STATES };
