// Requires Playwright and Chromium. Optional argument: directory for screenshots.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { windows, mac, linux, fakeServer, admin, ADMIN } = require('../test/helpers');
const { meshcentralnewlook } = require('../meshcentralnewlook');
const { hostThemeFixture } = require('./host-theme-fixture');

async function main() {
    const devices = [windows('demo-windows'), mac('demo-mac'), linux('demo-linux')];
    devices[0].node.defender.RealTimeProtection = false;
    devices[1].on = false;
    const power = devices.map(({ node }, i) => ({ nodeid: node._id, time: Date.now() - (23 - i * 3) * 3600000, power: 1 }));
    const { handler } = fakeServer(devices, { power, permission: (_, key) => key === 'view_overview' });
    const plugin = meshcentralnewlook(handler);
    const chartFixtures = new Map([
        ['uneven', meshcentralnewlook(fakeServer([
            windows('windows-1'), windows('windows-2'), mac('mac-1'),
            linux('linux-1'), linux('linux-2'), linux('linux-3'), linux('linux-4')
        ]).handler)],
        ['empty', meshcentralnewlook(fakeServer([]).handler)]
    ]);
    const limited = { ...admin, _id: 'user//limited', siteadmin: 0, links: { 'mesh//a': { rights: ADMIN } } };
    plugin.server_startup();
    const template = fs.readFileSync(path.join(__dirname, '../views/meshcentralnewlook.handlebars'), 'utf8');
    const functions = plugin.exports.map((name) => `${name}: ${plugin[name]}`).join(',\n');
    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, 'http://localhost');
        const user = url.searchParams.has('limited') ? limited : admin;
        const activePlugin = chartFixtures.get(url.searchParams.get('chart')) || plugin;
        const domain = { id: '', ...(url.searchParams.has('custom-masthead') ? { titlepicture: 'demo-brand.png' } : {}) };
        if (url.pathname === '/images/link5.png') {
            const styles = process.env.MESHCENTRAL_REFERENCE_STYLES;
            if (!styles) return res.writeHead(404).end();
            res.setHeader('content-type', 'image/png');
            return res.end(fs.readFileSync(path.resolve(styles, '../images/link5.png')));
        }
        if (url.pathname === '/fixture-style') {
            const styles = process.env.MESHCENTRAL_REFERENCE_STYLES;
            res.setHeader('content-type', 'text/css; charset=utf-8');
            if (!styles) return res.end();
            const classic = url.searchParams.get('classic') === '1';
            const sheets = classic ? ['style.css'] : ['bootstrap.css', 'style-bootstrap.css'];
            return res.end(sheets.map((sheet) => fs.readFileSync(path.join(styles, sheet), 'utf8')).join('\n'));
        }
        if (url.pathname === '/fixture-logout') return res.end('Native logout destination');
        if (url.pathname === '/fixture-terms') return res.end('Native terms destination');
        if (url.pathname === '/fixture-independent') {
            res.setHeader('content-type', 'text/html; charset=utf-8');
            return res.end('<!doctype html><body style="background:rgb(208, 232, 248)">Independent plugin</body>');
        }
        if (url.pathname === '/fixture-host') {
            res.setHeader('content-type', 'text/html; charset=utf-8');
            return res.end(hostThemeFixture(functions, url.searchParams.has('classic'), url.searchParams.has('custom-masthead')));
        }
        if (url.pathname === '/action') {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            activePlugin.serveraction(JSON.parse(Buffer.concat(chunks)), { user, domain, ws: {
                send(message) { res.setHeader('content-type', 'application/json'); res.end(message); }
            } });
            return;
        }
        res.setHeader('content-type', 'text/html; charset=utf-8');
        if (url.pathname === '/plugin') {
            return activePlugin.handleAdminReq(req, {
                set(headers) { for (const [key, value] of Object.entries(headers)) res.setHeader(key, value); },
                sendStatus(code) { res.writeHead(code).end(); },
                render(_, data) { res.end(template.replace('{{{boot}}}', data.boot)); }
            }, user);
        }
        const classic = url.searchParams.has('classic');
        res.end(`<!doctype html>${classic ? '<style>header,aside,#footer{background:#036;color:white} aside{float:left;width:48px;height:48px} #footer{height:18px} #p43{overflow:hidden}</style>' : '<style id="theme-stylesheet"></style>'}<style>body{margin:0;color:#111;background:white;font:16px system-ui} header{display:flex;align-items:center;height:48px;border-bottom:1px solid #ddd} td{padding:8px 14px;cursor:pointer} iframe{display:block;width:100%;border:0}</style>
<header><table><tr><td id="MainMenuMyDevices">My Devices</td></tr></table><button>Host account</button></header>
${classic ? '<aside aria-label="Host sidebar"><button id="LeftMenuMyDevices">Devices</button></aside>' : ''}
<section id="p43"><iframe id="p43iframe" title="Dashboard plugin"></iframe></section><footer id="footer"></footer>
<script>
const pluginHandler = { meshcentralnewlook: {${functions}} };
let xxcurrentView = 1;
const fixtureParams = new URLSearchParams(window.location.search);
const fixtureQuery = new URLSearchParams();
for (const key of ['limited', 'chart']) if (fixtureParams.has(key)) fixtureQuery.set(key, fixtureParams.get(key));
function goPlugin(name) {
    xxcurrentView = 43;
    document.querySelector('iframe').src = '/plugin?pin=' + name + '&' + fixtureQuery;
}
var meshserver = { State: 2, async send(command) {
    const response = await fetch('/action?' + fixtureQuery, { method: 'POST', body: JSON.stringify(command) });
    pluginHandler.meshcentralnewlook.receiveMessage(this, await response.json());
} };
function getNodeFromId(id) { return { id }; }
function gotoDevice(id) { document.body.dataset.openedDevice = id; }
pluginHandler.meshcentralnewlook.installNavigation();
pluginHandler.meshcentralnewlook.showNavigation(true);
</script>`);
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    let browser;
    try {
        browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const start = async (query = '') => {
            await page.goto(origin + query);
            await page.evaluate(() => sessionStorage.removeItem('meshcentralnewlook.tab'));
            await page.getByRole('cell', { name: 'Dashboard' }).press('Enter');
            return page.frameLocator('iframe');
        };
        const view = await start();
        const tabs = view.getByRole('navigation', { name: 'Dashboard' });
        const choose = (name) => tabs.getByRole('button', { name, exact: true }).press('Enter');
        const screenshots = process.argv[2];
        if (screenshots) fs.mkdirSync(screenshots, { recursive: true });
        const capture = (name) => screenshots && page.screenshot({ path: path.join(screenshots, name + '.png') });

        await view.locator('.fd-platform-paint').waitFor({ state: 'attached', timeout: 6000 }).catch(async (error) => {
            console.error(await page.locator('iframe').getAttribute('src'), await view.locator('body').innerText({ timeout: 3000 }), errors);
            throw error;
        });
        assert.equal(await view.getByRole('heading', { name: 'Dashboard' }).evaluate((el) =>
            getComputedStyle(el).clipPath), 'inset(50%)');
        const tabTop = await tabs.getByRole('button', { name: 'Overview' }).evaluate((el) =>
            el.getBoundingClientRect().top);
        assert.equal(tabTop, 8);
        assert.equal(await tabs.evaluate((el) => el.parentElement.offsetHeight), 55);
        const gap = await view.locator('.fd-top').evaluate((el) =>
            el.getBoundingClientRect().top - document.querySelector('.fd-nav').getBoundingClientRect().bottom);
        assert.equal(gap, 7);
        assert.equal(await view.locator('.fd-platform-ring circle').count(), 3);
        const palette = {
            Linux: [[206, 70, 0], [255, 99, 15]],
            macOS: [[89, 34, 153], [150, 57, 243]],
            Windows: [[8, 72, 170], [4, 99, 251]]
        };
        const readPixels = async (locator, points) => {
            const png = await locator.screenshot({ animations: 'disabled' });
            return page.evaluate(async ({ data, points }) => {
                const img = new Image();
                img.src = 'data:image/png;base64,' + data;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const context = canvas.getContext('2d');
                context.drawImage(img, 0, 0);
                return points.map(([x, y]) => [...context.getImageData(
                    Math.floor(x * img.width), Math.floor(y * img.height), 1, 1).data].slice(0, 3));
            }, { data: png.toString('base64'), points });
        };
        const verifyAngularGradient = async (frame, entries) => {
            const total = entries.reduce((sum, [, count]) => sum + count, 0);
            const figure = frame.locator('.fd-platform-ring figure');
            const samples = [];
            const expected = [];
            let angle = 0;
            for (const [system, count] of entries) {
                const span = 360 * count / total;
                const [from, to] = palette[system];
                await frame.getByRole('button', { name: `${system} ${count}`, exact: true }).waitFor();
                for (const fraction of [.16, .5, .84]) {
                    const rad = (angle + (span - 360 * 2 / (92.5 * Math.PI)) * fraction) * Math.PI / 180;
                    samples.push([.5 + (46.25 / 118) * Math.sin(rad), .5 - (46.25 / 118) * Math.cos(rad)]);
                    expected.push(from.map((v, i) => Math.round(v + (to[i] - v) * fraction)));
                }
                angle += span;
            }
            const pixels = await readPixels(figure, samples);
            for (const [i, actual] of pixels.entries()) {
                assert.ok(actual.every((v, j) => Math.abs(v - expected[i][j]) <= 9),
                    `Angular pixel ${i}: expected ~${expected[i]}, got ${actual}`);
            }
            for (let i = 0; i < pixels.length; i += 3) {
                assert.ok(pixels[i].some((v, j) => Math.abs(v - pixels[i + 2][j]) >= 15),
                    `Angular segment ${entries[i / 3][0]} had no visible shade change`);
            }
        };
        await verifyAngularGradient(view, [['Linux', 1], ['macOS', 1], ['Windows', 1]]);
        const ring = view.locator('.fd-platform-ring figure');
        const circle = ring.locator('circle').first();
        const [radius, stroke] = await circle.evaluate((el) =>
            [Number(el.getAttribute('r')), Number(el.getAttribute('stroke-width'))]);
        assert.equal(radius + stroke / 2, 57, 'same outside radius in the viewBox');
        assert.ok(Math.abs(stroke * 170 / 118 - 31) < .1);
        const radial = await readPixels(ring, [33, 37, 55, 59.5].map((r) => {
            const angle = Math.PI / 3;
            return [.5 + r / 118 * Math.sin(angle), .5 - r / 118 * Math.cos(angle)];
        }));
        assert.ok(radial[0][0] < 55 && radial[3][0] < 55 && radial[1][0] > 200 && radial[2][0] > 200,
            `Painted ring should cover the expanded inner edge without exceeding the outer edge: ${JSON.stringify(radial)}`);
        assert.equal(await view.locator('.fd-platform-ring figure svg').evaluate((el) => el.getBoundingClientRect().width), 170);
        await page.setViewportSize({ width: 1004, height: 900 });
        const platformLayout = await view.locator('.fd-platform-ring').evaluate((ring) => {
            const plot = ring.querySelector('figure').getBoundingClientRect();
            const badges = [...ring.querySelectorAll('.fd-platform-legend .fd-badge')];
            const legendFits = badges.every((badge) => badge.getBoundingClientRect().left > plot.right &&
                badge.getBoundingClientRect().right < badge.closest('button').lastElementChild.getBoundingClientRect().left);
            return { width: plot.width, legendFits };
        });
        assert.ok(platformLayout.width >= 135 && platformLayout.width < 170 && platformLayout.legendFits);
        await page.setViewportSize({ width: 1440, height: 900 });
        await view.locator('#fdLine polyline').waitFor({ state: 'attached' });
        assert.match(await view.locator('#fdLine polyline').getAttribute('style'), /67, 158, 55|#439e37/);
        assert.equal(await page.getByRole('button', { name: 'Host account' }).count(), 1);
        assert.equal(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
        for (const selector of ['html', 'body']) {
            assert.equal(await view.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor),
                'rgb(25, 27, 29)');
        }
        const countStyles = () => view.locator('.fd-check > b').evaluateAll((items) =>
            items.map((item) => {
                const { backgroundColor, backgroundClip, backgroundImage, color, webkitTextFillColor } = getComputedStyle(item);
                return { backgroundColor, backgroundClip, backgroundImage, color, webkitTextFillColor };
            }));
        const gradientCounts = await countStyles();
        assert.ok(gradientCounts.length > 0);
        assert.ok(gradientCounts.every((css) => css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
            css.backgroundClip.split(', ').every((clip) => clip === 'text') && css.backgroundImage.includes('linear-gradient') &&
            css.webkitTextFillColor === 'rgba(0, 0, 0, 0)'));
        assert.ok(gradientCounts.some((css) => css.backgroundImage.includes('219, 40, 2')));
        assert.ok(gradientCounts.some((css) => css.backgroundImage.includes('24, 115, 17')));
        assert.ok(gradientCounts.some((css) => css.backgroundImage.includes('250, 205, 5')));
        await page.emulateMedia({ forcedColors: 'active' });
        assert.ok((await countStyles()).every((css) => css.backgroundImage === 'none' &&
            css.webkitTextFillColor !== 'rgba(0, 0, 0, 0)'));
        await page.emulateMedia({ forcedColors: 'none' });
        const dots = view.locator('.fd-num > i');
        assert.equal(await dots.count(), 4);
        assert.deepEqual(await dots.evaluateAll((items) => items.map((item) => [
            item.offsetWidth, getComputedStyle(item).borderTopWidth, getComputedStyle(item).boxShadow
        ])), Array.from({ length: 4 }, () => [13, '3px', 'none']));
        assert.equal(await view.locator('.fd-platform-legend .fd-badge').count(), 3);
        assert.equal(await view.locator('.fd-platform-legend').nth(1).evaluate((el) =>
            el.getBoundingClientRect().top - el.previousElementSibling.getBoundingClientRect().bottom), 8);
        const devicesTab = tabs.getByRole('button', { name: 'All Devices' });
        assert.equal(await devicesTab.evaluate((el) => getComputedStyle(el).borderTopColor), 'rgba(0, 0, 0, 0)');
        await capture('overview');

        await choose('Statistics');
        await view.getByText('Operating systems', { exact: true }).waitFor();
        const osChart = view.locator('section').filter({ has: view.getByText('Operating systems', { exact: true }) });
        for (const [platform, color] of [['windows', '8, 72, 170'], ['macos', '89, 34, 153'], ['linux', '206, 70, 0']]) {
            const bar = osChart.locator(`u[data-platform=${platform}]`);
            assert.match(await bar.evaluate((el) => getComputedStyle(el).backgroundImage), new RegExp(color));
        }
        await capture('statistics');

        await choose('All Devices');
        await view.getByText('3 of 3 devices').waitFor();
        assert.equal(await devicesTab.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(50, 55, 59)');
        const osBadge = view.locator('td .fd-badge[data-platform=windows]');
        assert.equal(await osBadge.evaluate((el) => getComputedStyle(el).borderTopLeftRadius), '7px');
        await view.getByRole('button', { name: 'Filters', exact: true }).click();
        await view.getByRole('combobox', { name: 'Platform' }).selectOption('Linux');
        await view.getByRole('button', { name: 'OK', exact: true }).click();
        await view.getByText('1 of 3 devices').waitFor();
        await view.getByRole('button', { name: 'Clear all' }).click();
        await view.getByText('3 of 3 devices').waitFor();

        await view.getByRole('button', { name: 'Details' }).first().click();
        await view.getByRole('dialog', { name: /Issues on/ }).waitFor();
        await view.getByRole('button', { name: 'Close' }).click();
        const deviceLink = view.getByRole('button', { name: 'DEMO-WINDOWS' });
        const linkStyle = () => deviceLink.evaluate((el) => {
            const css = getComputedStyle(el);
            return { color: css.color, decoration: css.textDecorationLine,
                focus: el.matches(':focus-visible'), outline: css.outlineStyle };
        });
        await devicesTab.hover();
        assert.equal((await linkStyle()).color, 'rgb(237, 240, 242)');
        await deviceLink.hover();
        assert.equal((await linkStyle()).color, 'rgb(140, 185, 255)');
        assert.equal((await linkStyle()).decoration, 'underline');
        await devicesTab.hover();
        await deviceLink.press('Tab');
        await page.keyboard.press('Shift+Tab');
        assert.deepEqual(await linkStyle(), {
            color: 'rgb(140, 185, 255)', decoration: 'underline', focus: true, outline: 'solid'
        });
        await deviceLink.press('Enter');
        assert.equal(await page.locator('body').getAttribute('data-opened-device'), 'node//demo-windows');
        await page.locator('body').evaluate((el) => { delete el.dataset.openedDevice; });
        await deviceLink.click();
        assert.equal(await page.locator('body').getAttribute('data-opened-device'), 'node//demo-windows');
        await view.getByRole('button', { name: 'Choose columns' }).click();
        await view.getByRole('checkbox', { name: 'Manufacturer' }).check();
        await view.getByRole('button', { name: 'OK', exact: true }).click();
        await view.getByRole('columnheader', { name: 'Manufacturer' }).waitFor();
        const issueStyles = await view.locator('.fd-issue').evaluateAll((badges) => badges.map((el) => {
            const css = getComputedStyle(el);
            return { width: el.offsetWidth, height: el.offsetHeight, image: css.backgroundImage, fill: css.backgroundColor, border: css.borderTopWidth,
                text: el.textContent, clipped: el.scrollWidth > el.clientWidth };
        }));
        assert.ok(issueStyles.some(({ text }) => text.includes('None')));
        assert.ok(issueStyles.some(({ text }) => text.includes('issue')));
        assert.equal(new Set(issueStyles.map(({ width, height }) => `${width}x${height}`)).size, 1);
        assert.ok(issueStyles.every(({ image, fill, border, clipped }) => image === 'none' && fill === 'rgba(0, 0, 0, 0)' && border === '1px' && !clipped));
        await capture('all-devices');
        await view.getByRole('searchbox').fill('demo-mac');
        await view.getByText('1 of 3 devices').waitFor();

        await choose('Settings');
        await view.getByText('Issue thresholds').waitFor();
        await capture('settings');
        // The real Settings picker must never offer the built-in OS chart twice or
        // create a second copy if the same selected optional switch is replayed.
        const builtIn = view.getByRole('switch', { name: 'Operating systems', exact: true });
        assert.equal(await builtIn.isDisabled(), true);
        assert.equal(await builtIn.locator('xpath=../..').getByText('Already added', { exact: true }).isVisible(), true);
        const optional = view.getByRole('switch', { name: 'System drive free space' });
        await optional.check();
        assert.equal(await optional.locator('xpath=../..').getByText('Already added', { exact: true }).isVisible(), true);
        await optional.dispatchEvent('change');
        await view.getByRole('button', { name: 'Save dashboard cards' }).click();
        await view.locator('#fdExtraCardsStatus').filter({ hasText: /^Saved$/ }).waitFor();
        await choose('Overview');
        await view.locator('[data-chart-id="disk"]').waitFor();
        assert.equal(await view.locator('[data-chart-id="disk"]').count(), 1);
        assert.equal(await view.getByText('Operating systems', { exact: true }).count(), 1);
        await choose('Settings');
        await optional.waitFor();
        assert.equal(await optional.isChecked(), true);
        await optional.uncheck();
        await view.getByRole('button', { name: 'Save dashboard cards' }).click();
        await view.locator('#fdExtraCardsStatus').filter({ hasText: /^Saved$/ }).waitFor();
        await view.getByRole('button', { name: 'Add network' }).click();
        await view.getByRole('textbox', { name: 'Network name' }).fill('Demo trusted');
        await view.getByRole('textbox', { name: 'Subnet (CIDR)' }).fill('10.50.20.0/24');
        await view.getByRole('button', { name: 'Save', exact: true }).click();
        await view.getByText('Saved', { exact: true }).waitFor();

        await choose('Overview');
        await view.getByRole('button', { name: 'Windows 1', exact: true }).click();
        await view.getByText('1 of 3 devices').waitFor();

        await page.setViewportSize({ width: 390, height: 760 });
        await choose('Overview');
        await view.locator('#fdLine').waitFor();
        assert.equal(await view.locator('.fd-platform-ring figure svg').evaluate((el) => el.getBoundingClientRect().width), 135);
        await capture('overview-mobile');
        const body = view.locator('body');
        assert.equal(await body.evaluate((el) => el.scrollWidth <= innerWidth), true);
        const assertTabBounds = async (frame) => {
            const edges = await frame.locator('.fd-nav').evaluate((el) => {
                const strip = el.getBoundingClientRect();
                const grid = document.querySelector('#fdApp > :is(.fd-grid, .fd-card, .fd-two)').getBoundingClientRect();
                return [strip.left - grid.left, strip.right - grid.right];
            });
            assert.ok(edges.every((delta) => Math.abs(delta) < .1), `Tab and grid bounds diverge: ${edges}`);
        };
        const verifyStickyTabs = async (frame, down, up, onCompact) => {
            const strip = frame.locator('.fd-nav');
            const content = frame.locator('#fdApp');
            const position = () => content.evaluate((el) => el.getBoundingClientRect().top + scrollY);
            const originalPosition = await position();
            const expectedRadius = '7px';
            const expandedHeight = await strip.evaluate((el) => el.getBoundingClientRect().height);
            const assertTabs = async (height) => {
                const layout = await strip.evaluate((el) => {
                    const rect = el.getBoundingClientRect();
                    return {
                        top: rect.top,
                        height: rect.height,
                        radius: getComputedStyle(el).borderRadius,
                        withinFrame: rect.bottom <= innerHeight,
                        labelsVisible: [...el.querySelectorAll('button')].every((button) => {
                            const box = button.getBoundingClientRect();
                            return box.top >= rect.top && box.bottom <= rect.bottom && box.left >= 0 &&
                                box.right <= innerWidth && button.contains(document.elementFromPoint(
                                    (box.left + box.right) / 2, (box.top + box.bottom) / 2));
                        })
                    };
                });
                assert.deepEqual(layout, { top: 0, height, radius: expectedRadius, withinFrame: true, labelsVisible: true });
                const frameBox = await page.locator('iframe').boundingBox();
                const header = await page.locator('header').boundingBox();
                const tabBox = await strip.getByRole('button', { name: 'Statistics' }).boundingBox();
                assert.ok(tabBox.y >= frameBox.y && tabBox.y >= header.y + header.height);
                assert.equal(await position(), originalPosition);
                await assertTabBounds(frame);
            };
            await assertTabs(expandedHeight);
            await content.evaluate((_, y) => { document.activeElement.blur(); window.scrollTo(0, y); }, down);
            await frame.locator('.fd-nav.fd-collapsed').waitFor({ state: 'attached', timeout: 5000 });
            await assertTabs(expandedHeight - 16);
            if (onCompact) await onCompact(strip);
            await content.evaluate((_, y) => window.scrollTo(0, y), up);
            await frame.locator('.fd-nav.fd-collapsed').waitFor({ state: 'detached', timeout: 5000 });
            await assertTabs(expandedHeight);
        };
        await verifyStickyTabs(view, 320, 240);

        await page.setViewportSize({ width: 1440, height: 900 });
        const classic = await start('/?classic=1');
        await classic.locator('.fd-num').first().waitFor();
        for (const selector of ['header', 'aside', '#footer']) {
            assert.equal(await page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(0, 51, 102)');
        }
        await capture('overview-classic');
        await page.setViewportSize({ width: 1440, height: 540 });
        for (const [tab, content] of [['Statistics', 'Operating systems'], ['All Devices', '3 of 3 devices'], ['Settings', 'Issue thresholds']]) {
            await classic.getByRole('navigation').getByRole('button', { name: tab, exact: true }).press('Enter');
            await classic.getByText(content, { exact: true }).waitFor();
            if (tab === 'Statistics') await verifyStickyTabs(classic, 74, 60);
        }

        const restricted = await start('/?limited=1');
        await restricted.locator('.fd-ring').first().waitFor();
        assert.equal(await restricted.getByRole('button', { name: 'All Devices' }).count(), 0);
        assert.equal(await restricted.getByRole('button', { name: 'Statistics' }).count(), 0);
        await restricted.getByRole('button', { name: 'Settings' }).press('Enter');
        await restricted.getByRole('combobox', { name: 'My start page' }).waitFor();
        assert.equal(await restricted.getByText('Issue thresholds').count(), 0);
        const themedShell = page.locator('body.meshcentralnewlook-theme');
        const approvedTheme = process.env.APPROVED_HOST_THEME_FILE &&
            fs.readFileSync(process.env.APPROVED_HOST_THEME_FILE, 'utf8').replace(/^([\s\S]*?)module\.exports = /, '').trim().replace(/;$/, '');
        const color = (element, property = 'backgroundColor') =>
            element.evaluate((el, key) => getComputedStyle(el)[key], property);
        const verifyGeneralContrast = async (mode) => {
            const general = page.getByRole('heading', { name: /General.*DEMO-LAP-001/ });
            await general.waitFor();
            for (const selector of ['#p10title', '#p10deviceName', '#p10html']) {
                assert.equal(await color(page.locator(selector), 'color'), 'rgb(237, 240, 242)');
            }
            const values = page.locator(mode === 'classic' ? '#p10html td.style9' : '#p10html .row > .col:nth-child(2)');
            const foreground = await values.evaluateAll((cells) => cells.map((cell) => getComputedStyle(cell).color));
            assert.equal(foreground.length, 7);
            assert.ok(foreground.every((value) => value === 'rgb(237, 240, 242)'));
            assert.equal(await color(page.locator('#p10html i').filter({ hasText: /^None$/ }), 'color'), 'rgb(177, 185, 192)');
            assert.equal(await color(page.getByText('OK', { exact: true }), 'color'), 'rgb(117, 206, 100)');
            assert.equal(await color(page.getByText('BAD', { exact: true }), 'color'), 'rgb(255, 121, 94)');
            const edit = page.getByRole('button', { name: /DEMO-LAP-001/ });
            if (mode === 'classic') assert.match(await color(edit.locator('img'), 'filter'), /invert\(0.76\)/);
            else assert.equal(await color(edit.locator('.fa-pencil'), 'color'), 'rgb(177, 185, 192)');
            await edit.press('Enter');
            await page.getByRole('dialog').waitFor();
            await page.keyboard.press('Escape');
            await page.getByRole('dialog').waitFor({ state: 'hidden' });
            await edit.blur();

            const history = page.locator('#p10html2');
            assert.equal(await color(history.getByRole('columnheader', { name: '7 Day Power State' })), 'rgb(43, 48, 52)');
            assert.equal(await color(history.getByRole('columnheader', { name: '7 Day Power State' }), 'color'), 'rgb(237, 240, 242)');
            assert.equal(await color(history.getByRole('cell', { name: 'Monday', exact: true })), 'rgb(36, 40, 43)');
            assert.equal(await color(history.getByRole('cell', { name: 'Sunday', exact: true })), 'rgb(43, 48, 52)');
            assert.equal(await history.locator('tbody tr').count(), 7);
            assert.equal(await history.locator('.pwState').count(), 14);
            assert.equal(await color(history.locator('.pwsBlue').first()), 'rgb(85, 146, 255)');
            const bounds = await history.boundingBox();
            assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width + 1);
        };
        await page.setViewportSize({ width: 1440, height: 900 });
        for (const mode of ['classic', 'pulse']) {
            const hostUrl = `${origin}/fixture-host?mode=${mode}${mode === 'classic' ? '&classic' : ''}`;
            const openThemeSettings = async (side = false) => {
                if (side) await page.locator('#LeftMenuMeshCentralNewLook').click();
                else {
                    const entry = page.locator('#MainMenuMeshCentralNewLook');
                    await entry.waitFor();
                    await entry.press('Enter');
                }
                const panel = page.frameLocator('#p43iframe');
                await panel.getByRole('button', { name: 'Settings', exact: true }).click();
                return panel;
            };
            await page.goto(hostUrl);
            assert.equal(await themedShell.count(), 0);
            const settings = await openThemeSettings();
            const theme = settings.getByRole('switch', { name: 'Match MeshCentral to Dashboard' });
            assert.equal(await theme.isChecked(), false);
            await theme.check();
            await settings.locator('#fdHostThemeStatus').getByText('Saved').waitFor();
            await themedShell.waitFor();
            const assertSubnav = async (surface, inTopbar = true) => {
                await surface.waitFor();
                assert.equal(await color(surface), 'rgba(32, 35, 37, 0.5)');
                assert.equal(await color(surface, 'backgroundImage'), 'none');
                assert.equal(await color(surface, 'borderRadius'), '7px');
                assert.match(await color(surface, 'backdropFilter'), /blur\(12px\)/);
                const geometry = await surface.evaluate((el, inTopbar) => {
                    const column = document.querySelector('#column_l'), rect = column.getBoundingClientRect();
                    const pad = getComputedStyle(column), box = el.getBoundingClientRect();
                    return [box.left - rect.left - parseFloat(pad.paddingLeft),
                        rect.right - box.right - parseFloat(pad.paddingRight),
                        !inTopbar || box.bottom <= rect.top + 1];
                }, inTopbar);
                assert.ok(Math.abs(geometry[0]) < 1 && Math.abs(geometry[1]) < 1 && geometry[2],
                    `Submenu geometry: ${geometry}`);
            };
            const assertGlass = async (surface, opacity = .88) => {
                assert.equal(await color(surface), `rgba(32, 35, 37, ${opacity})`);
                if (opacity === .5) {
                    assert.equal(await color(surface, 'backgroundImage'), 'none');
                    assert.equal(await color(surface.getByRole('button', { name: 'Statistics', exact: true }), 'opacity'), '1');
                } else assert.match(await color(surface, 'backgroundImage'), /linear-gradient/);
                assert.match(await color(surface, 'backdropFilter'), /blur\(12px\)/);
            };
            for (const selector of ['#masthead', '#topbar', '#footer']) await assertGlass(page.locator(selector));
            await assertGlass(settings.locator('.fd-nav'), .5);
            const sheet = page.locator('#MeshCentralNewLookNativeTheme');
            const cssBeforeFallback = await sheet.textContent();
            await sheet.evaluate((el) => {
                el.textContent = el.textContent.replace(
                    '(backdrop-filter: blur(12px)) or (-webkit-backdrop-filter: blur(12px))',
                    '(backdrop-filter: unavailable)');
            });
            assert.equal(await color(page.locator('#masthead')), 'rgb(36, 38, 40)');
            assert.equal(await color(page.locator('#masthead'), 'backdropFilter'), 'none');
            assert.match(await color(page.locator('#masthead'), 'backgroundImage'), /linear-gradient/);
            await sheet.evaluate((el, css) => { el.textContent = css; }, cssBeforeFallback);
            assert.equal(await color(page.locator('#column_l')), 'rgb(25, 27, 29)');
            assert.doesNotMatch(await color(page.locator('#masthead'), 'backgroundImage'), /url\(/);
            assert.equal(await color(page.locator('#masthead .title'), 'fontSize'), '20px');
            assert.equal(await color(page.locator('#masthead .title'), 'textShadow'), 'none');
            assert.equal(await color(page.locator('#masthead'), 'height'), '48px');
            const menuCell = await page.locator('#MainMenuMyDevices').boundingBox();
            assert.ok(menuCell.height >= 34);
            assert.ok(await page.locator('#MainMenuMyDevices').evaluate((el) => {
                const box = el.getBoundingClientRect();
                const bottom = el.closest('#topbar').getBoundingClientRect().bottom;
                return box.bottom <= bottom && el.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 3));
            }));
            const pluginBox = await page.locator('#p43iframe').boundingBox();
            const mastheadBox = await page.locator('#masthead').boundingBox();
            const navigationBox = await page.locator('#topbar').boundingBox();
            assert.ok(navigationBox.y >= mastheadBox.y + mastheadBox.height);
            assert.ok(pluginBox.y >= navigationBox.y + navigationBox.height);
            assert.equal((await color(page.locator('#container'), 'gridTemplateRows')).split(' ')[0], '48px');
            const terms = page.locator('#termsLinkFooter');
            const footer = page.locator('#footer');
            const hittable = (target) => target.evaluate((el) => {
                const rect = el.getBoundingClientRect();
                return el.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
            });
            assert.equal(await terms.getAttribute('href'), '/fixture-terms');
            assert.ok(await terms.evaluate((el) => el === window.originalTerms));
            await assertTabBounds(settings);
            if (mode === 'pulse') {
                await footer.waitFor({ state: 'hidden' });
                assert.equal(await themedShell.getAttribute('data-fixture-footer-space'), '0');
                assert.ok(Math.abs(pluginBox.y + pluginBox.height - page.viewportSize().height) <= 1);
                assert.equal(await page.locator('#userDropdownMenuContainer #termsLinkFooter').count(), 1);
                const account = page.getByRole('button', { name: 'Host account' });
                assert.equal(await color(account, 'color'), 'rgb(237, 240, 242)');
                await account.click();
                assert.ok(await hittable(terms));
                await terms.focus();
                assert.ok(await terms.evaluate((el) => el === document.activeElement));
                const verify = page.locator('#verifyEmailId2');
                await verify.evaluate((el) => { el.style.display = ''; });
                await footer.waitFor();
                assert.equal(await themedShell.getAttribute('data-fixture-footer-space'), '45');
                await verify.evaluate((el) => { el.style.display = 'none'; });
                await footer.waitFor({ state: 'hidden' });
            } else {
                const footerBox = await footer.boundingBox();
                assert.equal(footerBox.height, 36);
                assert.ok(pluginBox.y + pluginBox.height <= footerBox.y + 1);
                assert.ok(await hittable(terms));
            }
            const logoutControl = page.getByText('Logout', { exact: true });
            assert.match(await color(logoutControl, 'backgroundImage'), /184, 35, 4/);
            assert.ok(await hittable(logoutControl), 'native account menu must be above the glass navigation');
            if (mode === 'pulse') {
                await capture('host-pulse-terms-account-menu');
                await page.getByRole('button', { name: 'Host account' }).click();
            }
            await capture(`host-glass-${mode}-top`);
            await page.setViewportSize({ width: 1440, height: 540 });
            await settings.getByRole('button', { name: 'Statistics', exact: true }).press('Enter');
            await settings.getByText('Operating systems', { exact: true }).waitFor();
            await verifyStickyTabs(settings, 74, 60, async (strip) => {
                await assertGlass(strip, .5);
                assert.ok(await strip.evaluate((el) => {
                    const card = document.querySelector('#fdApp .fd-card');
                    const rect = card.getBoundingClientRect();
                    const top = el.getBoundingClientRect();
                    const point = [rect.left + rect.width / 2, top.top + top.height / 2];
                    return document.elementsFromPoint(...point).some((layer) => card.contains(layer)) &&
                        el.contains(document.elementFromPoint(...point));
                }));
                const firstRowRight = settings.locator('#fdApp .fd-card').nth(2);
                const sample = await strip.evaluate((el) => {
                    const rect = el.getBoundingClientRect();
                    const under = document.querySelectorAll('#fdApp .fd-card')[2].getBoundingClientRect();
                    return [(under.left + under.width / 2 - rect.left) / rect.width, .5];
                });
                const [baseline] = await readPixels(strip, [sample]);
                const restore = await firstRowRight.evaluate((el) => {
                    const old = el.style.background;
                    el.style.background = '#e34826';
                    return old;
                });
                const [throughGlass] = await readPixels(strip, [sample]);
                await firstRowRight.evaluate((el, value) => { el.style.background = value; }, restore);
                assert.ok(throughGlass[0] - baseline[0] > 40, 'underlying card color must transmit through the glass');
                await capture(`host-sticky-glass-${mode}-compact`);
            });
            await assertGlass(settings.locator('.fd-nav'), .5);
            if (mode === 'classic') assert.ok(await hittable(terms));
            else await footer.waitFor({ state: 'hidden' });
            await page.setViewportSize({ width: 1440, height: 900 });
            await page.reload();
            await themedShell.waitFor();
            await page.evaluate(() => window.registerFixtureMenuEntries());
            for (const [layout, menu] of [['Top bar', 'MainMenu'], ['Left bar', 'LeftMenu']]) {
                await page.locator('#masthead').getByRole('button', { name: layout, exact: true }).click();
                if (menu === 'MainMenu') {
                    await assertGlass(page.locator('#topbar'));
                    const added = page.locator('#FixturePluginTop');
                    assert.equal(await color(added, 'color'), 'rgb(237, 240, 242)');
                    await added.click();
                    assert.equal(await themedShell.getAttribute('data-fixture-navigation'), 'top');
                    await page.getByRole('button', { name: 'More', exact: true }).click();
                    const overflow = page.getByRole('link', { name: 'Diagnostics overflow' });
                    assert.equal(await color(overflow, 'color'), 'rgb(237, 240, 242)');
                    await capture(`host-spacing-${mode}-more`);
                    await overflow.click();
                    assert.equal(await themedShell.getAttribute('data-fixture-navigation'), 'overflow');
                } else {
                    const sidebar = page.locator('#page_leftbar');
                    const added = page.locator('#FixturePluginSide');
                    assert.equal(await color(added, 'color'), 'rgb(237, 240, 242)');
                    await added.click();
                    assert.equal(await themedShell.getAttribute('data-fixture-navigation'), 'side');
                    assert.equal(await color(sidebar), await color(page.locator('#column_l')));
                    for (const property of ['backgroundImage', 'boxShadow', 'backdropFilter']) {
                        assert.equal(await color(sidebar, property), 'none');
                    }
                    assert.equal(await color(sidebar, 'borderRightColor'), 'rgba(0, 0, 0, 0)');
                    await assertGlass(page.locator('#masthead'));
                    await assertGlass(page.locator('#footer'));
                    if (approvedTheme) {
                        const measurements = () => page.locator('#LeftMenuMyDevices').evaluate((entry) => {
                            const area = entry.closest('#page_leftbar');
                            const icon = entry.querySelector('i');
                            return [area, entry, icon].map((el) => {
                                const box = el.getBoundingClientRect(), css = getComputedStyle(el);
                                return [box.width, box.height, css.padding, css.fontSize, css.transform];
                            });
                        });
                        const current = await measurements();
                        await page.evaluate((source) => {
                            pluginHandler.meshcentralnewlook.setHostTheme(false);
                            const prior = (0, eval)(`(${source})`);
                            prior(true, false);
                        }, approvedTheme);
                        assert.deepEqual(await measurements(), current, `${mode} sidebar geometry`);
                        await page.evaluate(() => {
                            pluginHandler.meshcentralnewlook.setHostTheme(false);
                            pluginHandler.meshcentralnewlook.setHostTheme(true, false);
                        });
                    }
                }
                for (const [name, key] of [['My Devices', 'MyDevices'], ['My Account', 'MyAccount'], ['My Events', 'MyEvents'],
                    ['My Files', 'MyFiles'], ['My Users', 'MyUsers'], ['My Server', 'MyServer']]) {
                    const target = page.locator(`#${menu}${key}`);
                    if (menu === 'MainMenu') await target.press('Enter');
                    else await target.click();
                    await page.getByRole('heading', { name, exact: true }).waitFor();
                    const headingSpacing = await page.getByRole('heading', { name, exact: true }).evaluate((el) => {
                        const column = document.querySelector('#column_l'), rect = column.getBoundingClientRect();
                        const heading = el.getBoundingClientRect();
                        return [heading.left - rect.left, parseFloat(getComputedStyle(column).paddingInlineEnd),
                            heading.top - rect.top];
                    });
                    assert.ok(headingSpacing.every((value, i) => Math.abs(value - [28, 28, 12][i]) <= 1),
                        `${name} gutters/top spacing: ${headingSpacing}`);
                    assert.match(await color(target, 'boxShadow'), /rgb\(5, 46, 176\)/);
                    assert.equal(await color(page.getByRole('heading', { name, exact: true }), 'color'), 'rgb(237, 240, 242)');
                    if (mode === 'pulse') {
                        const heading = page.locator('#column_l .fs-4.fw-bold:visible');
                        assert.equal(await color(heading, 'color'), 'rgb(237, 240, 242)');
                        assert.equal(await color(heading, 'fontWeight'), '600');
                    }
                    if (name === 'My Devices') {
                        for (const selector of ['td.g1t', 'td.g2t']) {
                            assert.equal(await color(page.locator(selector)), 'rgb(36, 40, 43)');
                            assert.equal(await color(page.locator(selector), 'backgroundImage'), 'none');
                        }
                        assert.equal(await color(page.locator('#devViewButton1')), 'rgb(43, 48, 52)');
                    }
                    if (name === 'My Account') {
                        for (const selector of ['#p2 .card.mb-3', '#p2 .card-body', '#p2AccountImageFrame']) {
                            assert.equal(await color(page.locator(selector)), 'rgb(36, 40, 43)');
                        }
                        for (const selector of ['#p2 .card-title.e1', '#p2 .card-text']) {
                            assert.equal(await color(page.locator(selector), 'color'), 'rgb(237, 240, 242)');
                        }
                        assert.match(await page.getByAltText('Demo avatar').getAttribute('src'), /^data:image\/gif/);
                    }
                    if (name === 'My Events') {
                        assert.equal(await color(page.locator('#p3 .fixture-event-icon')), 'rgb(36, 40, 43)');
                    }
                    if (name === 'My Users') {
                        for (const selector of ['#p4 th', '#p4 td.bar']) {
                            assert.equal(await color(page.locator(selector)), 'rgb(36, 40, 43)');
                            assert.equal(await color(page.locator(selector), 'color'), 'rgb(237, 240, 242)');
                        }
                        assert.equal(await color(page.locator('#p4 .userTableHeader')), 'rgb(43, 48, 52)');
                    }
                    const surfaces = {
                        'My Devices': [['#devListToolbarSpan', 'backgroundColor'], ['#p1 .e2t', 'backgroundImage']],
                        'My Account': [['#p2 .e2', 'backgroundImage']],
                        'My Events': [['#p3 .auto-style1', 'backgroundColor']],
                        'My Files': [['#p5toolbarBottom .style6', 'backgroundColor']],
                        'My Users': [['#p4 .bar', 'backgroundColor']],
                        'My Server': [['#p6 .serverStateTableCell', 'backgroundImage']]
                    };
                    for (const [selector, property] of surfaces[name]) {
                        const value = await color(page.locator(selector), property);
                        if (property === 'backgroundImage') assert.match(value, /linear-gradient/);
                        else assert.equal(value, 'rgb(36, 40, 43)');
                    }
                    const subMenu = { 'My Events': 'Events', 'My Users': 'Users', 'My Server': 'Server' }[name];
                    if (subMenu) {
                        const row = page.locator(`#${subMenu}SubMenuSpan`);
                        await assertSubnav(row);
                        assert.equal(await color(page.locator('#topbar')), 'rgba(0, 0, 0, 0)');
                        const [label, heading] = { Events: ['Reports', 'Event reports'], Users: ['Groups', 'My User Groups'],
                            Server: ['Stats', 'Server statistics'] }[subMenu];
                        await row.getByRole('cell', { name: label, exact: true }).press('Enter');
                        await page.getByRole('heading', { name: heading, exact: true }).waitFor();
                        assert.equal(await color(row.getByRole('cell', { name: label, exact: true })), 'rgb(50, 55, 59)');
                        await capture(`host-nested-${mode}-${menu}-${label.toLowerCase()}`);
                        if (menu === 'MainMenu') await target.press('Enter');
                        else await target.click();
                    }
                    if (mode === 'classic' && menu === 'LeftMenu') {
                        assert.equal(await color(page.locator('#LeftMenuMyDevices')), name === 'My Devices' ? 'rgb(43, 48, 52)' : 'rgb(36, 40, 43)');
                    }

                    await capture(`host-polish-${mode}-${menu === 'MainMenu' ? 'top' : 'side'}-${key}`);
                    if (name === 'My Devices') {
                        await page.getByRole('button', { name: 'Demo device', exact: true }).click();
                        await page.setViewportSize({ width: 1250, height: 760 });
                        await verifyGeneralContrast(mode);
                        await capture(`host-general-${mode}-${menu === 'MainMenu' ? 'top' : 'side'}`);
                        await page.setViewportSize({ width: 1440, height: 900 });
                        const detailsNav = page.locator('#MainSubMenuSpan');
                        await assertSubnav(detailsNav);
                        await detailsNav.getByRole('cell', { name: 'Plugins', exact: true }).press('Enter');
                        await page.getByRole('heading', { name: 'Device plugins', exact: true }).waitFor();
                        await assertSubnav(page.locator('#p19headers'), false);
                        await assertSubnav(page.locator('#FixtureNestedSubMenuSpan'));
                        await assertSubnav(page.locator('[data-meshcentralnewlook-subnav]'), false);
                        await capture(`host-tertiary-${mode}-${menu}`);
                        const devicePlugin = page.locator('#p19headers > span');
                        assert.equal(await color(devicePlugin, 'color'), 'rgb(237, 240, 242)');
                        await devicePlugin.click();
                        assert.equal(await themedShell.getAttribute('data-fixture-navigation'), 'device');
                    }
                    if (name === 'My Account') {
                        await page.getByRole('button', { name: 'Edit account', exact: true }).click();
                        await page.getByRole('dialog').getByRole('textbox', { name: 'Account name' }).waitFor();
                        assert.match(await color(page.getByRole('dialog'), 'backgroundImage'), /linear-gradient/);
                        await page.keyboard.press('Escape');
                        await page.getByRole('dialog').waitFor({ state: 'hidden' });
                    }
                }
                const panel = await openThemeSettings(menu === 'LeftMenu');
                await panel.getByText('Issue thresholds').waitFor();
                await assertTabBounds(panel);
                for (const [name, text] of [['Overview', 'Platforms'], ['Statistics', 'Operating systems'], ['All Devices', '3 of 3 devices']]) {
                    await panel.getByRole('button', { name, exact: true }).click();
                    await panel.getByText(text, { exact: true }).waitFor();
                    await assertTabBounds(panel);
                }
                await capture(`host-spacing-${mode}-${menu === 'MainMenu' ? 'top' : 'side'}-dashboard`);
                const serverEntry = page.locator(`#${menu}MyServer`);
                if (menu === 'MainMenu') await serverEntry.press('Enter');
                else await serverEntry.click();
                await page.getByRole('heading', { name: 'My Server', exact: true }).waitFor();
                await capture(`host-theme-${mode}-${menu === 'MainMenu' ? 'top' : 'side'}`);
                if (menu === 'LeftMenu') {
                    const shell = page.locator('#container');
                    const points = await shell.evaluate((el) => {
                        const frame = el.getBoundingClientRect();
                        const side = el.querySelector('#page_leftbar').getBoundingClientRect();
                        const content = el.querySelector('#column_l').getBoundingClientRect();
                        const y = (Math.min(side.bottom, content.bottom) - 40 - frame.top) / frame.height;
                        return [side.right - 4, side.right - 1, content.left + 1, content.left + 4]
                            .map((x) => [(x - frame.left) / frame.width, y]);
                    });
                    assert.deepEqual(await readPixels(shell, points), Array.from({ length: 4 }, () => [25, 27, 29]));
                    await capture(`host-sidebar-canvas-${mode}`);
                }
            }
            await page.getByRole('button', { name: 'Other plugin' }).click();
            const other = page.frameLocator('#p43iframe');
            await other.getByText('Independent plugin').waitFor();
            assert.equal(await color(other.locator('body')), 'rgb(208, 232, 248)');
            assert.equal(await other.locator('#MeshCentralNewLookNativeTheme').count(), 0);
            await page.setViewportSize({ width: 390, height: 760 });
            await page.locator('#masthead').getByRole('button', { name: 'Left bar' }).click();
            await page.locator('#LeftMenuMyEvents').click();
            await assertSubnav(page.locator('#EventsSubMenuSpan'));
            await page.locator('#EventsSubMenuSpan').getByRole('cell', { name: 'Reports' }).press('Enter');
            await page.getByRole('heading', { name: 'Event reports', exact: true }).waitFor();
            await capture(`host-nested-${mode}-narrow`);
            if (mode === 'pulse') {
                await page.evaluate(() => document.body.classList.add('is-mobile'));
                const mobileRow = page.locator('#EventsSubMenuSpan');
                assert.equal(await color(mobileRow, 'position'), 'fixed');
                const mobileBox = await mobileRow.boundingBox();
                assert.ok(Math.abs(mobileBox.y + mobileBox.height - page.viewportSize().height) < 1);
                assert.ok(Math.abs(mobileBox.x - 10) < 1 &&
                    Math.abs(mobileBox.x + mobileBox.width - (page.viewportSize().width - 10)) < 1);
                assert.equal(await color(mobileRow.getByRole('cell', { name: 'Reports' })), 'rgb(50, 55, 59)');
                assert.equal(await color(page.locator('#p60title')), 'rgb(25, 27, 29)');
                assert.equal(await color(mobileRow), 'rgba(32, 35, 37, 0.5)');
                await capture('host-nested-pulse-native-mobile');
                await page.evaluate(() => document.body.classList.remove('is-mobile'));
            }
            await page.locator('#LeftMenuMyDevices').click();
            const overflow = await page.locator('body').evaluate((el) => ({
                width: el.scrollWidth, viewport: innerWidth, offenders: [...el.querySelectorAll('*')].filter((child) =>
                    child.getBoundingClientRect().right > innerWidth && child.getBoundingClientRect().width > 0)
                    .map((child) => [child.id || child.className || child.tagName, child.getBoundingClientRect().right]).slice(0, 15)
            }));
            assert.ok(overflow.width <= overflow.viewport, `${mode}: ${JSON.stringify(overflow)}`);
            await capture(`host-theme-${mode}-mobile`);
            await page.getByRole('button', { name: 'Demo device', exact: true }).click();
            await verifyGeneralContrast(mode);
            await capture(`host-general-${mode}-narrow`);
            await page.locator('#LeftMenuMyDevices').click();
            const narrow = await openThemeSettings(true);
            await narrow.getByText('Issue thresholds').waitFor();
            await assertTabBounds(narrow);
            await capture(`host-spacing-${mode}-mobile-dashboard`);
            await page.setViewportSize({ width: 1440, height: 900 });
            if (mode === 'pulse') {
                await page.getByRole('button', { name: 'Host account' }).click();
                await terms.press('Enter');
                await page.getByText('Native terms destination').waitFor();
                await page.goto(hostUrl);
                await themedShell.waitFor();
                await page.getByRole('button', { name: 'Left bar', exact: true }).click();
            }
            const beforeDisable = await openThemeSettings(true);
            await beforeDisable.getByRole('switch', { name: 'Match MeshCentral to Dashboard' }).uncheck();
            await beforeDisable.locator('#fdHostThemeStatus').getByText('Saved').waitFor();
            assert.equal(await themedShell.count(), 0);
            assert.equal(await page.locator('#MeshCentralNewLookNativeTheme').count(), 0);
            assert.equal(await page.locator('#footer #termsLinkFooter').count(), 1);
            assert.equal(await page.locator('body').getAttribute('data-fixture-footer-space'), '45');
            assert.equal(await color(page.locator('#masthead')), 'rgb(0, 51, 102)');
            assert.match(await color(page.locator('#masthead'), 'backgroundImage'), /\/logo\.png/);
            // The original host control still handles logout after toggling the theme.
            if (mode === 'pulse') await page.getByRole('button', { name: 'Host account' }).click();
            await page.getByText('Logout', { exact: true }).click();
            await page.getByText('Native logout destination').waitFor();
        }
        for (const mode of ['classic', 'pulse']) {
            await page.goto(`${origin}/fixture-host?custom-masthead=1${mode === 'classic' ? '&classic' : ''}`);
            await page.locator('#MainMenuMeshCentralNewLook').waitFor();
            await page.locator('#MainMenuMeshCentralNewLook').press('Enter');
            const custom = page.frameLocator('#p43iframe');
            await custom.getByRole('button', { name: 'Settings', exact: true }).click();
            await custom.getByRole('switch', { name: 'Match MeshCentral to Dashboard' }).check();
            await custom.locator('#fdHostThemeStatus').getByText('Saved').waitFor();
            assert.match(await color(page.locator('#masthead'), 'backgroundImage'), /\/logo\.png/);
            assert.equal(await color(page.locator('#masthead'), 'height'), '66px');
            await page.locator('#footer').getByRole('link', { name: 'Custom legal disclosure' }).waitFor();
            assert.equal(await page.locator('#footer #termsLinkFooter').count(), 1);
            await custom.getByRole('switch', { name: 'Match MeshCentral to Dashboard' }).uncheck();
            await custom.locator('#fdHostThemeStatus').getByText('Saved').waitFor();
        }
        const uneven = await start('/?chart=uneven');
        await verifyAngularGradient(uneven, [['Linux', 4], ['Windows', 2], ['macOS', 1]]);
        await capture('overview-angular-uneven');
        await uneven.getByRole('button', { name: 'Statistics', exact: true }).press('Enter');
        const unevenOS = uneven.locator('section').filter({ has: uneven.getByText('Operating systems', { exact: true }) });
        for (const [platform, system, percent] of [['windows', 'Windows', 50], ['macos', 'macOS', 25], ['linux', 'Linux', 100]]) {
            const bar = unevenOS.locator(`u[data-platform=${platform}]`);
            const { width, height, trackWidth, trackHeight } = await bar.evaluate((el) => {
                const { width, height } = el.getBoundingClientRect();
                const track = el.parentElement.getBoundingClientRect();
                return { width, height, trackWidth: track.width, trackHeight: track.height };
            });
            assert.equal(height, 18);
            assert.equal(trackHeight, 18);
            assert.ok(Math.abs(width - trackWidth * percent / 100) < .1);
            const [first, last] = await readPixels(bar, [[.15, .5], [.85, .5]]);
            const [from, to] = palette[system];
            const favored = from.findIndex((v, i) => Math.abs(v - to[i]) >= 25);
            assert.ok(Math.abs(first[favored] - last[favored]) > 10);
        }
        await capture('statistics-thicker-bars');
        const empty = await start('/?chart=empty');
        await empty.getByText('No devices yet.', { exact: true }).first().waitFor();
        assert.equal(await empty.locator('.fd-platform-paint').count(), 0);
        await empty.getByRole('button', { name: 'Statistics', exact: true }).press('Enter');
        const emptyOS = empty.locator('section').filter({ has: empty.getByText('Operating systems', { exact: true }) });
        await emptyOS.getByText('No data reported.', { exact: true }).waitFor();
        assert.equal(await emptyOS.locator('u').count(), 0);
        assert.deepEqual(errors, []);
        console.log('Dashboard browser regression passed (desktop, mobile, admin and limited user).');
    } finally {
        if (browser) await browser.close();
        server.close();
        plugin.service.stop();
    }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
