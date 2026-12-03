#!/usr/bin/env node
/**
 * Startup profile of the live 3D world, measured in headless Chromium with SOFTWARE WebGL (SwiftShader).
 *
 *   CHROMIUM_KIT=/path/with/@sparticuz/chromium  node scripts/perf/startup-profile.mjs <url> <out.json> [maxMs]
 *
 * It opens the page, clicks #return-world (the 3D world is only built on that click), then records a CPU
 * profile and long tasks until shader warm-up reports 'ready'. The numbers are ESTIMATES for relative
 * comparison. SwiftShader rasterises on the CPU, so driver shader-compile waits and frame times are NOT
 * representative of a GPU. Main-thread JS self-time and long-task totals are the metrics to compare.
 */
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';

const kit = process.env.CHROMIUM_KIT;
if (!kit) { console.error('Set CHROMIUM_KIT to a folder with node_modules/@sparticuz/chromium and playwright-core.'); process.exit(2); }
const req = createRequire(kit.replace(/\/?$/, '/index.js'));
const chromium = req('@sparticuz/chromium').default ?? req('@sparticuz/chromium');
const {chromium: pw} = req(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
if (process.env.LIBS_DIR) process.env.LD_LIBRARY_PATH = `${process.env.LIBS_DIR}/lib:/tmp`;

const [url, out = 'startup-profile.json', maxArg = '220000'] = process.argv.slice(2);
const MAX = Number(maxArg);
const browser = await pw.launch({executablePath: await chromium.executablePath(), args: chromium.args, headless: true});
const ctx = await browser.newContext({viewport: {width: 1366, height: 768}});
await ctx.addInitScript(() => {
  const S = window.__trace = {longtasks: [], draws: 0, tris: 0, programs: 0, frames: 0};
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) S.longtasks.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({type: 'longtask', buffered: true}); } catch {}
  const wrap = P => {
    const de = P.drawElements, da = P.drawArrays, lp = P.linkProgram;
    P.drawElements = function (m, c) { S.draws++; S.tris += m === 4 ? c / 3 : 0; return de.apply(this, arguments); };
    P.drawArrays = function (m, f, c) { S.draws++; S.tris += m === 4 ? c / 3 : 0; return da.apply(this, arguments); };
    P.linkProgram = function () { S.programs++; return lp.apply(this, arguments); };
  };
  if (window.WebGL2RenderingContext) wrap(WebGL2RenderingContext.prototype);
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => { S.frames++; cb(t); });
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.goto(url, {waitUntil: 'commit', timeout: 120000});
await page.waitForSelector('#return-world', {state: 'attached', timeout: 60000});
await new Promise(r => setTimeout(r, 1500));
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', {interval: 1000});
await cdp.send('Profiler.start');
const t0 = Date.now();
await page.evaluate(() => document.querySelector('#return-world')?.click());
let ready = false;
while (Date.now() - t0 < MAX) {
  await new Promise(r => setTimeout(r, 5000));
  try { ready = await page.evaluate(() => document.querySelector('#world')?.dataset?.shaderWarm === 'ready' && window.__trace.draws > 0 && window.__trace.frames > 120); } catch {}
  if (ready) break;
}
const elapsedMs = Date.now() - t0;
const {profile} = await cdp.send('Profiler.stop');
const T = await page.evaluate(() => window.__trace);
const D = await page.evaluate(() => ({...document.querySelector('#world').dataset}));
const byNode = new Map(profile.nodes.map(n => [n.id, n.callFrame]));
const self = new Map();
let sampled = 0;
profile.samples.forEach((id, i) => {
  const cf = byNode.get(id), d = (profile.timeDeltas[i] || 0) / 1000;
  sampled += d;
  const key = (cf.functionName || '(anon)') + ' @' + (cf.url || '').split('/').pop().replace(/\?.*$/, '') + ':' + (cf.lineNumber + 1);
  self.set(key, (self.get(key) || 0) + d);
});
const lt = T.longtasks;
const result = {
  url, ready, elapsedMs, sampledMs: Math.round(sampled),
  readyMs: D.readyMs ?? null, warmQueue: D.shaderWarmQueue ?? null, warmCompiled: D.shaderWarmCount ?? null,
  programsLinked: T.programs, draws: T.draws, trianglesSubmitted: Math.round(T.tris), frames: T.frames,
  longtasks: lt.length, longtaskTotalMs: lt.reduce((a, x) => a + x[1], 0), longtaskMaxMs: Math.max(0, ...lt.map(x => x[1])),
  topSelf: [...self].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, Math.round(v)]),
};
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(JSON.stringify({ready, elapsedMs, readyMs: result.readyMs, warmQueue: result.warmQueue, programsLinked: result.programsLinked, longtasks: result.longtasks, longtaskTotalMs: result.longtaskTotalMs, longtaskMaxMs: result.longtaskMaxMs}));
await browser.close().catch(() => {});
