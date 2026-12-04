/**
 * RC23-02 route evidence: guided-tour traversal (tour2.html over the production
 * createNeighborhood factory) + player-entry smoke, in a fresh real browser.
 * Writes reports/rc23-02/route-evidence.json and patches stop-manifest.json.
 */
import {createRequire} from 'node:module';
import {writeFile, mkdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const auditRequire = createRequire(path.join(process.env.AUDIT_TOOLS ?? '/home/user/audit-tools', 'index.js'));
const chromium = auditRequire('@sparticuz/chromium');
const puppeteer = auditRequire('puppeteer-core');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const root = fileURLToPath(new URL('../', import.meta.url));
const BASE = process.env.QA_BASE ?? 'http://127.0.0.1:5173';
const OUT = path.join(root, 'reports/rc23-02');
const SHOTS = path.join(OUT, 'screenshots');

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  headless: 'shell',
  protocolTimeout: 600000,
  args: [...chromium.args, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});

const tour2 = {route: 'tour2.html (R35 guided tour preview over production createNeighborhood)', stops: [], pageProblems: []};
try {
  const page = await browser.newPage();
  await page.setViewport({width: 1024, height: 576});
  page.on('pageerror', e => tour2.pageProblems.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') tour2.pageProblems.push(`console: ${m.text().slice(0, 300)}`); });
  await page.goto(`${BASE}/tour2.html`, {waitUntil: 'load', timeout: 300000});
  console.log('[tour2] loaded');
  // Mirror the sequence proven in the first evidence run: wait for the director to post a
  // non-loading status (main thread free), then skip the arrival and walk the stops.
  await page.waitForFunction(() => {
    const el = document.getElementById('tour2-status');
    const t = el ? el.textContent ?? '' : '';
    return t.length > 0 && !t.includes('loading the town');
  }, {timeout: 300000});
  console.log('[tour2] director active');
  await page.click('#tour2-skip').catch(() => {});
  await sleep(5000);
  console.log('[tour2] arrival skipped');
  for (let i = 0; i < 14; i++) {
    const status = await page.$eval('#tour2-status', el => el.textContent);
    const shotRel = `reports/rc23-02/screenshots/tour2-stop-${String(i).padStart(2, '0')}.png`;
    await page.screenshot({path: path.join(root, shotRel)});
    tour2.stops.push({step: i, status: (status ?? '').trim(), screenshotPath: shotRel});
    console.log(`[tour2] step ${i}: ${(status ?? '').trim().slice(0, 80)}`);
    const advanced = await page.click('#tour2-advance').then(() => true).catch(() => false);
    if (!advanced) break;
    await sleep(3500);
  }
  await page.close();
} catch (error) {
  tour2.pageProblems.push(`traversal error: ${String(error)}`);
}

const routeSmoke = [];
if (!process.env.QA_TOUR2_ONLY) for (const route of ['index.html', 'game.html']) {
  const problems = [];
  try {
    const p = await browser.newPage();
    await p.setViewport({width: 1024, height: 576});
    p.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text().slice(0, 300)}`); });
    await p.goto(`${BASE}/${route}`, {waitUntil: 'load', timeout: 300000});
    await sleep(15000);
    const shotRel = `reports/rc23-02/screenshots/route-${route.replace('.html', '')}.png`;
    await p.screenshot({path: path.join(root, shotRel)});
    routeSmoke.push({route, loaded: true, screenshotPath: shotRel, problems});
    await p.close();
  } catch (error) {
    routeSmoke.push({route, loaded: false, problems: [...problems, String(error)]});
  }
}
await browser.close();

const evidence = {generatedAt: new Date().toISOString(), tour2, routeSmoke};
await writeFile(path.join(OUT, 'route-evidence.json'), JSON.stringify(evidence, null, 2));

const manifest = JSON.parse(await readFile(path.join(OUT, 'stop-manifest.json'), 'utf8'));
manifest.tour2Traversal = tour2;
if (!process.env.QA_TOUR2_ONLY) manifest.routeSmoke = routeSmoke;
else evidence.routeSmoke = manifest.routeSmoke;
await writeFile(path.join(OUT, 'stop-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`tour2 steps: ${tour2.stops.length}`);
for (const s of tour2.stops) console.log(`  ${s.step}: ${s.status}`);
console.log('route smoke:', routeSmoke.map(r => `${r.route}=${r.loaded ? 'loaded' : 'FAILED'}`).join(' '));
if (tour2.pageProblems.length) console.log('tour2 problems:', tour2.pageProblems.slice(0, 5));
for (const r of routeSmoke) if (r.problems.length) console.log(`${r.route} problems:`, r.problems.slice(0, 5));
