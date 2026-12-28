'use strict';
// Every problem the dashboard can show. test() returns:
//   null    the device does not report this, so the check does not apply
//   false   no problem
//   string  the problem, in words, for this device
const { DAY } = require('./util');

const gb = (bytes) => bytes >= 1e13 ? `${Math.round(bytes / 1e12)} TB` : bytes >= 1e10 ? `${Math.round(bytes / 1e9)} GB` : `${(bytes / 1e9).toFixed(1)} GB`;
const days = (ms) => { const n = Math.floor(ms / DAY); return `${n} day${n === 1 ? '' : 's'}`; };
const month = (t) => new Date(t).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const isDefender = (a) => /defender/i.test(a.product);
// Windows turns Defender off by itself when another antivirus is active.
const otherAntivirus = (d) => d.antivirus.some((a) => a.enabled === true && !isDefender(a));
// Uptime counts up to the last contact: an offline laptop is not "running".
const uptime = (d, x) => d.boot === null ? null : Math.max(0, (x.online(d) ? x.now : d.lastSeen || 0) - d.boot);

const CHECKS = [
    {
        id: 'drive', group: 'Storage', severity: 'critical', label: () => 'Predictive drive failure',
        test: (d) => {
            if (!d.hw || !d.hw.drives || !d.hw.drives.length) return null;
            const bad = d.hw.drives.filter((v) => /pred|error|fail|degraded|stressed|nonrecover/i.test(v.status));
            return bad.length ? bad.map((v) => `${v.model || 'A drive'}${v.size ? ', ' + gb(v.size) : ''}, status "${v.status}"`).join('. ') : false;
        },
        means: 'The drive reports that it is likely to fail.', action: 'Back up the device now and replace the drive.'
    },
    {
        id: 'diskCritical', group: 'Storage', severity: 'critical', label: (s) => `Low disk space (below ${s.diskCritical}%)`,
        test: (d, x) => !d.hw || !d.hw.disk ? null : d.hw.disk.percent < x.settings.diskCritical ? `${gb(d.hw.disk.free)} left of ${gb(d.hw.disk.size)} (${d.hw.disk.percent}%)` : false,
        means: 'Windows updates and applications can fail when the system drive is almost full.', action: 'Delete temporary files, empty the Recycle Bin or Trash, or install a larger drive.'
    },
    {
        id: 'diskSerious', group: 'Storage', severity: 'serious', label: (s) => `Low disk space (${s.diskCritical}% to ${s.diskSerious}%)`,
        test: (d, x) => !d.hw || !d.hw.disk ? null : d.hw.disk.percent >= x.settings.diskCritical && d.hw.disk.percent < x.settings.diskSerious ? `${gb(d.hw.disk.free)} left of ${gb(d.hw.disk.size)} (${d.hw.disk.percent}%)` : false,
        means: 'The system drive is running out of space.', action: 'Free up disk space before updates start to fail.'
    },
    {
        id: 'realtime', group: 'Security', severity: 'critical', label: () => 'Real-time protection off',
        test: (d) => !d.defender || typeof d.defender.realtime !== 'boolean' ? null : !d.defender.realtime && !otherAntivirus(d) ? 'Microsoft Defender real-time protection is off and no other antivirus is active' : false,
        means: 'Files are not scanned when they are opened, so malware can run undetected.', action: 'Turn on real-time protection in Windows Security.'
    },
    {
        id: 'antivirus', group: 'Security', severity: 'critical', label: () => 'Antivirus issue',
        test: (d) => {
            const known = d.antivirus.filter((a) => typeof a.enabled === 'boolean');
            if (!known.length) return d.wsc && /^(OK|PROBLEM)$/.test(d.wsc.antivirus) ? (d.wsc.antivirus === 'PROBLEM' ? 'Windows Security Center reports an antivirus issue but gives no details' : false) : null;
            const active = known.filter((a) => a.enabled);
            if (!active.length) return known.map((a) => `${a.product} is turned off`).join('. ');
            const old = active.filter((a) => a.updated === false);
            if (old.length === active.length) return old.map((a) => `${a.product} is on but its security intelligence is out of date`).join('. ');
            return false;
        },
        means: 'The antivirus is off, out of date, or reported as unhealthy by Windows Security Center.', action: 'Turn on the antivirus and update its security intelligence (virus definitions).'
    },
    {
        id: 'firewall', group: 'Security', severity: 'serious', label: () => 'Firewall issue',
        test: (d) => !d.wsc || !/^(OK|PROBLEM)$/.test(d.wsc.firewall) ? null : d.wsc.firewall === 'PROBLEM' ? 'Windows Security Center reports a firewall issue' : false,
        means: 'Windows Security Center reports the firewall as unhealthy. It does not say which network profile is affected.', action: 'Open Windows Security on the device and check the Domain, Private and Public firewall profiles.'
    },
    {
        id: 'tamper', group: 'Security', severity: 'warning', label: () => 'Tamper protection off',
        test: (d) => !d.defender || typeof d.defender.tamper !== 'boolean' ? null : !d.defender.tamper && !otherAntivirus(d) ? `Tamper Protection is off.${d.defender.realtime ? ' Microsoft Defender real-time protection is on.' : ''}` : false,
        means: 'Tamper Protection stops malware and users from changing Microsoft Defender settings. This is a Windows setting and does not mean another antivirus is installed.', action: 'On the device, open Windows Security > Virus & threat protection > Manage settings and turn on Tamper Protection.'
    },
    {
        id: 'behind', group: 'Patching and uptime', severity: 'serious', label: () => 'Outdated Windows build',
        test: (d, x) => {
            const patch = x.patch(d);
            return !patch ? null : patch.behind >= 2 ? `Build ${d.hw.build.version}.${d.hw.build.revision}. Latest build in your fleet for this Windows version: ${d.hw.build.version}.${patch.newest}` : false;
        },
        means: 'Other devices on the same Windows version are at least two updates ahead.', action: 'Check Windows Update on the device for failed or paused updates.'
    },
    {
        id: 'restart', group: 'Patching and uptime', severity: 'warning', label: () => 'Pending restart',
        // "File Rename" alone is set by many ordinary installers and is ignored.
        test: (d) => !d.restart ? null : d.restart.some((r) => r !== 'File Rename') ? `Restart required by: ${d.restart.filter((r) => r !== 'File Rename').join(', ')}` : false,
        means: 'Windows updates are installed but do not take effect until the device restarts.', action: 'Ask the user to restart, or restart the device outside working hours.'
    },
    {
        id: 'uptime', group: 'Patching and uptime', severity: 'warning', label: (s) => `Uptime over ${s.bootDays} days`,
        test: (d, x) => { const up = uptime(d, x); return up === null ? null : up >= x.settings.bootDays * DAY ? `Uptime: ${days(up)}` : false; },
        means: 'Updates that need a restart may not be active yet.', action: 'Schedule a restart.'
    },
    {
        id: 'gone', group: 'Connectivity', severity: 'warning', label: (s) => `Inactive for ${s.goneDays}+ days`,
        test: (d, x) => x.online(d) ? false : d.lastSeen === null ? null : x.now - d.lastSeen >= x.settings.goneDays * DAY ? `Last connected ${days(x.now - d.lastSeen)} ago` : false,
        means: 'The agent has not connected to MeshCentral. The device may be lost, in storage, reimaged or retired.', action: 'Locate the device, or remove it from MeshCentral if it is retired.'
    },
    {
        id: 'drops', group: 'Connectivity', severity: 'warning', label: () => 'Frequent disconnects',
        test: (d, x) => { if (!d.agent) return null; const n = x.drops(d); return n >= x.settings.drops ? `Disconnected ${n} times in 24 hours and reconnected within 10 minutes each time` : false; },
        means: 'The agent repeatedly loses its connection to MeshCentral for a few minutes.', action: 'Check the Wi-Fi signal, power settings and network connection.'
    },
    {
        id: 'agentOld', group: 'Connectivity', severity: 'warning', label: () => 'Outdated agent',
        test: (d, x) => {
            if (!d.agent || !d.hw || !d.hw.agentBuilt) return null;
            const newest = x.newestAgent(d);
            return newest - d.hw.agentBuilt > 30 * DAY ? `Agent build date: ${month(d.hw.agentBuilt)}. Latest in your fleet for this agent type: ${month(newest)}` : false;
        },
        means: 'The MeshCentral agent is older than on other devices of the same type.', action: 'Update the agent from the device page in MeshCentral.'
    },
    {
        id: 'noHardware', group: 'Connectivity', severity: 'warning', label: () => 'No hardware inventory',
        test: (d, x) => !d.agent || !d.hwAllowed ? null : !d.hw && (d.added === null || x.now - d.added > 3600000) ? 'No hardware inventory received, so storage, memory and BIOS details are unavailable' : false,
        means: 'The agent has not sent a hardware inventory.', action: 'Restart the agent. If that does not help, reinstall it.'
    }
];
const RANK = { critical: 0, serious: 1, warning: 2 };
CHECKS.sort((a, b) => RANK[a.severity] - RANK[b.severity]);

const GROUPS = ['Security', 'Storage', 'Patching and uptime', 'Connectivity'];

module.exports = { CHECKS, GROUPS, RANK, uptime };
