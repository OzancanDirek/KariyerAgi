// Ölçüm: ekran açılışı, ikinci açılış ve düğme geri bildirimi. Kullanım: node perf.mjs http://localhost:4173
import { chromium } from '@playwright/test';
import { richCandidate, signIn, settled } from './e2e/helpers.mjs';
const base = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
const user = await richCandidate();
const median = (list) => Math.round([...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]);
const context = await browser.newContext({ baseURL: base }); const page = await context.newPage();
await signIn(page, user, { screen: 'dashboard' });
const network = await context.newCDPSession(page); await network.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 4e6 / 8, uploadThroughput: 1e6 / 8 });
for (const cold of [true, false]) { const times = [], bytes = []; for (let round = 0; round < 5; round++) { if (cold) await network.send('Network.clearBrowserCache'); await page.goto('about:blank'); const start = Date.now(); await page.goto('/dashboard'); await page.locator('#dash-wishes').waitFor(); times.push(Date.now() - start); bytes.push(await page.evaluate(() => performance.getEntriesByType('resource').filter((item) => item.name.includes('/assets/')).reduce((sum, item) => sum + item.transferSize, 0))); } console.log(`${cold ? 'ilk açılış' : 'ikinci açılış'} (4 Mbit, 100 ms): ${median(times)} ms, kod dosyaları ${Math.round(median(bytes) / 1024)} KB`); }
await network.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
for (const screen of ['dashboard', 'candidate-jobs', 'roadmap', 'skill-map', 'learning-resources', 'cv-builder', 'cv-analysis', 'profile-overview']) { const times = []; for (let round = 0; round < 3; round++) { const start = Date.now(); await page.goto(`/${screen}`); await settled(page); times.push(Date.now() - start - 500); } console.log(`${screen}: ${median(times)} ms`); }
await browser.close();
