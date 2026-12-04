/**
 * RC23-02 real-browser audit sweep (Lead Integrator evidence run).
 *
 * Plays every Academic Tour stop through the production scene resolver in a real
 * Chromium/WebGL session, captures per-stop screenshots and renderer statistics,
 * then traverses the tour2 guided route (production `createNeighborhood` factory)
 * and smoke-loads the player entry pages.
 *
 * Usage: AUDIT_TOOLS=/home/user/audit-tools LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/rc23-02-browser-sweep.mjs
 * Requires the vite dev server on QA_BASE (default http://127.0.0.1:5173).
 * Output: reports/rc23-02/stop-manifest.json + reports/rc23-02/screenshots/*.png
 */
import {createRequire} from 'node:module';
import {writeFile, mkdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {judge, VISUAL_REVIEW, ANCHORS, LANDMARK_ANCHORS, STOP_IDS, STOP_NAMES} from './rc23-02-review.mjs';

// Browser tooling lives outside the repo (sandbox npm registry install); override with AUDIT_TOOLS.
const auditRequire = createRequire(path.join(process.env.AUDIT_TOOLS ?? '/home/user/audit-tools', 'index.js'));
const chromium = auditRequire('@sparticuz/chromium');
const puppeteer = auditRequire('puppeteer-core');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const root = fileURLToPath(new URL('../', import.meta.url));
const BASE = process.env.QA_BASE ?? 'http://127.0.0.1:5173';
const OUT = path.join(root, 'reports/rc23-02');
const SHOTS = path.join(OUT, 'screenshots');


async function main() {
  await mkdir(SHOTS, {recursive: true});
  const browser = await puppeteer.launch({
    executablePath: await chromium.executablePath(),
    headless: 'shell',
    protocolTimeout: 600000,
    args: [...chromium.args, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  const page = await browser.newPage();
  const pageProblems = [];
  page.on('pageerror', e => pageProblems.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') pageProblems.push(`console: ${m.text().slice(0, 300)}`); });

  console.log(`[sweep] base=${BASE}`);
  await page.goto(`${BASE}/index.html?qa=1&stop=threshold`, {waitUntil: 'load', timeout: 120000});
  await page.waitForFunction(() => window.__qaReady === true || window.__qaInfo?.state === 'FAILED', {timeout: 180000});
  console.log('[sweep] QA module warm');

  const only = (process.env.QA_ONLY ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const targets = only.length
    ? only.map(name => name.startsWith('opera-') ? {kind: 'landmark', landmark: name} : {kind: 'stop', stop: name})
    : [
        ...STOP_IDS.map(stop => ({kind: 'stop', stop})),
        {kind: 'landmark', landmark: 'opera-exterior'},
        {kind: 'landmark', landmark: 'opera-interior'},
      ];
  // Install the capture helper in the page (module cached: world builds once).
  await page.evaluate(async () => {
    const mod = await import('/src/qa-screenshot.mjs');
    window.__qaCapture = (t) => {
      document.querySelectorAll('#qa-screenshot-canvas').forEach(c => c.remove());
      let res;
      try {
        res = t.landmark ? mod.runQA({landmark: t.landmark}) : mod.runQA({stop: t.stop});
      } catch (error) {
        return {state: 'FAILED', info: {error: String(error)}, pixelStats: null, dataUrl: null};
      }
      const info = {...res.info};
      const dataUrl = info.dataUrl;
      delete info.dataUrl;
      let pixelStats = null;
      const canvas = document.getElementById('qa-screenshot-canvas');
      if (canvas) {
        const probe = document.createElement('canvas');
        probe.width = 160; probe.height = 90;
        const ctx = probe.getContext('2d');
        ctx.drawImage(canvas, 0, 0, 160, 90);
        const d = ctx.getImageData(0, 0, 160, 90).data;
        const n = 160 * 90;
        let sum = 0, sum2 = 0;
        const colors = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          sum += l; sum2 += l * l;
          const key = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4);
          colors.set(key, (colors.get(key) || 0) + 1);
        }
        const mean = sum / n;
        const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
        let modal = 0;
        for (const count of colors.values()) if (count > modal) modal = count;
        pixelStats = {
          meanLuminance: Number(mean.toFixed(2)),
          stdLuminance: Number(std.toFixed(2)),
          uniqueQuantizedColors: colors.size,
          backgroundDominance: Number((modal / n).toFixed(4)),
          nonBackgroundFraction: Number((1 - modal / n).toFixed(4)),
        };
      }
      return {state: res.state, info, pixelStats, dataUrl};
    };
  });
  const raw = [];
  for (const t of targets) {
    const item = await page.evaluate(tt => window.__qaCapture(tt), t);
    raw.push({target: t, ...item});
    console.log(`[sweep] ${t.stop ?? t.landmark}: ${item.state}${item.info?.error ? ` (${item.info.error})` : ''}`);
  }
  console.log(`[sweep] captured ${raw.length} QA targets`);

  // ── Compose manifest entries ──
  const entries = [];
  const landmarkEntries = [];
  for (const item of raw) {
    const t = item.target;
    const info = item.info ?? {};
    const id = t.landmark ?? t.stop;
    const isLandmark = t.kind === 'landmark';
    const pattern = isLandmark ? LANDMARK_ANCHORS[t.landmark] : ANCHORS[t.stop];
    const present = info.presentSemanticObjectIds ?? [];
    const expectedMatched = present.filter(name => pattern.test(name));
    const shotRel = `reports/rc23-02/screenshots/${id}.png`;
    if (item.dataUrl?.startsWith('data:image/png;base64,')) {
      await writeFile(path.join(root, shotRel), Buffer.from(item.dataUrl.split(',')[1], 'base64'));
    }
    const entry = {
      stopId: t.stop ?? null,
      landmark: t.landmark ?? null,
      stopName: t.stop ? STOP_NAMES[t.stop] : (t.landmark === 'opera-exterior' ? 'Grand Opera · exterior landmark' : 'Grand Opera · interior landmark'),
      roomLocationId: info.locationId ?? null,
      actualFactoryId: info.factoryId ?? null,
      factorySource: info.factorySource ?? null,
      legacyOrRemaster: isLandmark ? 'production-afterlife-factory (world-of-the-dead)' : 'production-living-neighborhood (shared QA/runtime factory)',
      factoryEquivalence: isLandmark
        ? info.factoryId === 'world-of-the-dead' && info.rootId === 'World of the Dead'
        : info.factoryId === 'living-neighborhood' && info.rootId === 'Living World realm',
      sceneReadyStatus: item.state,
      readiness: {constructionComplete: info.constructionComplete ?? false, lightingReady: info.lightingReady ?? false, completedRender: info.completedRender ?? false},
      renderableObjectCount: info.renderableObjectCount ?? null,
      visibleMeshCount: info.visibleMeshCount ?? null,
      expectedSemanticObjectIds: expectedMatched,
      expectedContentPattern: pattern.source,
      expectedSemanticSource: 'tour-definition keyword patterns authored before this run (ANCHORS in scripts/rc23-02-browser-sweep.mjs)',
      anchorMatched: expectedMatched.length > 0,
      presentSemanticObjectIds: present,
      cameraPosition: info.cameraPos ?? null,
      cameraTarget: info.cameraTarget ?? null,
      fov: info.fov ?? null,
      estimatedDrawCalls: info.visibleMeshCount ?? null,
      estimatedDrawCallsSource: 'visible mesh count (no universal draw-call floor; instancing can render rich content in few calls)',
      browserDrawCalls: info.drawCalls ?? null,
      browserTriangles: info.triangles ?? null,
      drawCallsSource: info.drawCallsSource ?? null,
      frameTimeMs: info.frameTimeMs ?? null,
      screenshotPath: item.dataUrl?.startsWith('data:image') ? shotRel : null,
      pixelStats: item.pixelStats,
      error: info.error ?? null,
    };
    Object.assign(entry, judge(entry));
    (isLandmark ? landmarkEntries : entries).push(entry);
  }

  let tour2 = null;
  let routeSmoke = [];
  if (!only.length) {
  // ── tour2 guided-route traversal (production createNeighborhood factory) ──
  tour2 = {route: 'tour2.html (R35 guided tour preview over production createNeighborhood)', stops: [], pageProblems: []};
  try {
    const tour2Page = await browser.newPage();
    await tour2Page.setViewport({width: 1024, height: 576});
    tour2Page.on('pageerror', e => tour2.pageProblems.push(`pageerror: ${e.message}`));
    tour2Page.on('console', m => { if (m.type() === 'error') tour2.pageProblems.push(`console: ${m.text().slice(0, 300)}`); });
    await tour2Page.goto(`${BASE}/tour2.html`, {waitUntil: 'load', timeout: 120000});
    await tour2Page.waitForFunction(() => (document.getElementById('tour2-status')?.textContent ?? '').length > 0, {timeout: 180000});
    // Skip the cinematic arrival first, then walk the guided stops.
    await tour2Page.click('#tour2-skip').catch(() => {});
    await sleep(4000);
    for (let i = 0; i < 14; i++) {
      const status = await tour2Page.textContent('#tour2-status');
      const shotRel = `reports/rc23-02/screenshots/tour2-stop-${String(i).padStart(2, '0')}.png`;
      await tour2Page.screenshot({path: path.join(root, shotRel)});
      tour2.stops.push({step: i, status: (status ?? '').trim(), screenshotPath: shotRel});
      const advanced = await tour2Page.click('#tour2-advance').then(() => true).catch(() => false);
      if (!advanced) break;
      await sleep(3500);
    }
    await tour2Page.close();
    console.log(`[sweep] tour2 traversal: ${tour2.stops.length} steps`);
  } catch (error) {
    tour2.pageProblems.push(`traversal error: ${String(error)}`);
  }

  // ── player-entry route smoke ──
  for (const route of ['index.html', 'game.html']) {
    const problems = [];
    try {
      const p = await browser.newPage();
      await p.setViewport({width: 1024, height: 576});
      p.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text().slice(0, 300)}`); });
      await p.goto(`${BASE}/${route}`, {waitUntil: 'load', timeout: 120000});
      await sleep(9000);
      const shotRel = `reports/rc23-02/screenshots/route-${route.replace('.html', '')}.png`;
      await p.screenshot({path: path.join(root, shotRel)});
      routeSmoke.push({route, loaded: true, screenshotPath: shotRel, problems});
      await p.close();
    } catch (error) {
      routeSmoke.push({route, loaded: false, problems: [...problems, String(error)]});
    }
  }
  }

  await browser.close();

  if (only.length) {
    // Patch mode: merge fresh captures into the existing manifest and re-judge everything.
    const old = JSON.parse(await readFile(path.join(OUT, 'stop-manifest.json'), 'utf8'));
    const byStop = new Map(old.stops.map(e => [e.stopId, e]));
    const byLandmark = new Map(old.operaLandmarks.map(e => [e.landmark, e]));
    for (const e of entries) byStop.set(e.stopId, e);
    for (const e of landmarkEntries) byLandmark.set(e.landmark, e);
    const stops = STOP_IDS.map(id => ({...byStop.get(id), ...judge(byStop.get(id))}));
    const operaLandmarks = ['opera-exterior', 'opera-interior'].map(id => ({...byLandmark.get(id), ...judge(byLandmark.get(id))}));
    const stopPass = stops.filter(e => e.result === 'PASS').length;
    const manifest = {...old, generatedAt: new Date().toISOString(), stopCount: stops.length, passCount: stopPass, failCount: stops.length - stopPass, stops, operaLandmarks};
    await writeFile(path.join(OUT, 'stop-manifest.json'), JSON.stringify(manifest, null, 2));
    console.log(`[sweep] manifest patched: ${stopPass}/${stops.length} stops PASS`);
    for (const e of [...stops, ...operaLandmarks]) {
      if (e.result !== 'PASS') console.log(`  FAIL ${e.stopId ?? e.landmark}: ${e.resultReasons.join('; ')}`);
    }
    return;
  }

  const stopPass = entries.filter(e => e.result === 'PASS').length;
  const manifest = {
    candidate: 'RC23-02',
    baseline: 'RC23-01 @ 9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb',
    generatedFrom: 'real Chromium/WebGL capture of the production scene resolver (src/world/production-scene.ts) via src/qa-screenshot.mjs',
    generatedAt: new Date().toISOString(),
    browser: 'Chromium (@sparticuz/chromium binary, puppeteer-core CDP driver) with SwiftShader software WebGL',
    stopCount: entries.length,
    passCount: stopPass,
    failCount: entries.length - stopPass,
    knownFailures: 'Four confirmed pre-existing failing areas are outside this audit (afterlife-remaster, escort-clock, gran-mercado, maths3d-game plus earlier documented set); none suppressed.',
    stops: entries,
    operaLandmarks: landmarkEntries,
    tour2Traversal: tour2,
    routeSmoke,
    qaPageProblems: pageProblems.slice(0, 40),
  };
  await writeFile(path.join(OUT, 'stop-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`[sweep] manifest written: ${stopPass}/${entries.length} stops PASS`);
  for (const e of [...entries, ...landmarkEntries]) {
    if (e.result !== 'PASS') console.log(`  FAIL ${e.stopId ?? e.landmark}: ${e.resultReasons.join('; ')}${e.error ? ` (${e.error})` : ''}`);
  }
}

await main();
