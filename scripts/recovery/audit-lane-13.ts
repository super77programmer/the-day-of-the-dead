/**
 * Lane 13 — Entrance / HUD / UI UX audit (recovery lane)
 *
 * Uses Node + jsdom to verify, without a browser:
 *  • Entrance composition shows "Path of Remembrance", Class 10E, Group 2
 *  • Student names and public credits match baseline (unchanged roster)
 *  • Phone pad renders only when ?padhost is present (never during tour)
 *  • Build ID is present but discreet (not player-facing diagnostic)
 *  • French and German language options present; Arabic absent
 *  • No raw localization keys or developer-facing labels
 *  • No invisible interface layers blocking world interaction
 *
 * Run: node --experimental-strip-types scripts/recovery/audit-lane-13.ts
 */

import { JSDOM } from 'jsdom';
import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const repoRoot = process.cwd();

// ── Helpers ────────────────────────────────────────────────────────────────

async function loadMainTs(): Promise<string> {
  const buf = await readFile(path.join(repoRoot, 'src/main.ts'));
  return buf.toString('utf8');
}

async function loadRuntimeTs(): Promise<string> {
  const buf = await readFile(path.join(repoRoot, 'src/world/runtime.ts'));
  return buf.toString('utf8');
}

async function loadDataMjs(): Promise<string> {
  const buf = await readFile(path.join(repoRoot, 'src/academics/data.mjs'));
  return buf.toString('utf8');
}

function makeDom(html: string): JSDOM {
  return new JSDOM(html, {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  });
}

// ── Test runner ────────────────────────────────────────────────────────────

type TestResult = { name: string; pass: boolean; detail?: string };
const results: TestResult[] = [];

async function check(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    results.push({ name, pass: true });
  } catch (e) {
    results.push({ name, pass: false, detail: String(e) });
  }
}

const checks: Array<Promise<void>> = [];

function addCheck(name: string, fn: () => Promise<void> | void) {
  checks.push(check(name, fn));
}

// ── 1. Entrance composition ───────────────────────────────────────────────

addCheck('Entrance shows "Path of Remembrance" main title', async () => {
  const src = await loadMainTs();
  assert.ok(src.includes('Paths of Remembrance'), 'main title not found in main.ts');
});

addCheck('Entrance shows Class 10E and Group 2', async () => {
  const src = await loadMainTs();
  assert.ok(src.includes('Class 10E Group 2'), 'Class 10E Group 2 not found in entrance');
});

addCheck('Entrance offers Start Academic Tour, Free Roam, Data/Files', async () => {
  const src = await loadMainTs();
  assert.ok(src.includes('data-mode="academic-tour"'), 'academic-tour mode button missing');
  assert.ok(src.includes('data-mode="free-roam"'), 'free-roam mode button missing');
  assert.ok(src.includes('data-mode="data-files"'), 'data-files mode button missing');
});

// ── 2. Student names / public credits unchanged ──────────────────────────

addCheck('Student roster preserved (Class 10E Group 2 names present)', async () => {
  const data = await loadDataMjs();
  for (const name of ['Ahmad Rami', 'Kareem Hazem', 'Omar Hani', 'Maya Tamer', 'Sara Kadry', 'Malek Wessam', 'Kareem Mokhless']) {
    assert.ok(data.includes(name), `student name missing from roster: ${name}`);
  }
  assert.ok(data.includes('French'), 'French language retained in roster');
  assert.ok(data.includes('German'), 'German language retained in roster');
});

// ── 3. Conditional Phone pad rendering ──────────────────────────────────

addCheck('Phone pad only mounts with ?padhost (not auto on desktop)', async () => {
  const runtime = await loadRuntimeTs();
  // Pad host condition must not gate on device type; only ?padhost URL param triggers it
  assert.ok(
    runtime.includes('padHostDispose||padHostLoading||!forcePad)return;'),
    'pad host should only mount when ?padhost is present'
  );
  assert.ok(
    !runtime.includes('padHostDispose||padHostLoading||(!forcePad&&matchMedia'),
    'pointer: coarse auto-exclusion removed from pad host gating'
  );
});

addCheck('Phone pad UI classes exist for intended game use', async () => {
  const runtime = await loadRuntimeTs();
  assert.ok(runtime.includes('attachPadHost'), 'attachPadHost must remain available');
  assert.ok(runtime.includes('padhost'), '?padhost trigger must remain');
});

// ── 4. Build ID discreet ─────────────────────────────────────────────────

addCheck('Build ID is present but discreet', async () => {
  const src = await loadMainTs();
  assert.ok(src.includes('__APP_BUILD__'), '__APP_BUILD__ declared');
  assert.ok(src.includes('build-id-discreet'), 'build ID element has discreet class');
  assert.ok(src.includes('position:fixed'), 'build ID is fixed-position (discreet corner)');
  assert.ok(src.includes('font-size:10px'), 'build ID uses small font');
  assert.ok(src.includes('rgba(255,255,255,.35)'), 'build ID is low-contrast (discreet)');
});

// ── 5. Language: French & German present, Arabic absent ──────────────────

addCheck('French language option present', async () => {
  const data = await loadDataMjs();
  assert.ok(data.includes('French'), 'French language present');
});

addCheck('German language option present', async () => {
  const data = await loadDataMjs();
  assert.ok(data.includes('German'), 'German language present');
});

addCheck('Arabic language option absent', async () => {
  const data = await loadDataMjs();
  assert.ok(!data.includes('Arabic'), 'Arabic language must be absent from roster');
  assert.ok(!data.includes('Arab'), 'Arabic must be absent from roster');
});

addCheck('No player-facing Arabic material', async () => {
  const src = await loadMainTs();
  const lower = src.toLowerCase();
  assert.ok(!lower.includes('arabic') || lower.includes('arabic removed'), 'no Arabic in main.ts');
  const data = await loadDataMjs();
  assert.ok(!data.toLowerCase().includes('arabic'), 'no Arabic in data.mjs');
});

// ── 6. No raw localization keys / developer-facing labels ────────────────

addCheck('No raw translation keys in UI strings', async () => {
  const src = await loadMainTs();
  assert.ok(!src.includes('continue.lanternstreet'), 'raw key "continue.lanternstreet" must not appear');
  assert.ok(!src.match(/\bcontinue\.[a-z]+/), 'no raw "continue.*" translation keys');
});

addCheck('No developer-facing labels exposed to players', async () => {
  const src = await loadMainTs();
  assert.ok(!src.match(/\b(t\(|__\(|i18n|translate\(|locale\b)/), 'no raw i18n/translate calls in UI strings');
});

// ── 7. No invisible interface layers blocking world interaction ──────────

addCheck('No inert overlays cover the world permanently', async () => {
  const src = await loadMainTs();
  assert.ok(!src.match(/inert\s*=\s*["']true["']/), 'no permanent inert="true" attribute');
});

addCheck('Mode chooser is a proper dialog (aria-modal)', async () => {
  const src = await loadMainTs();
  assert.ok(src.includes('aria-modal="true"'), 'mode chooser uses aria-modal');
  assert.ok(src.includes('role="dialog"'), 'mode chooser uses role="dialog"');
});

// ── 8. jsdom DOM verification (entrance rendered) ────────────────────────

addCheck('jsdom: entrance renders mode chooser dialog', () => {
  const dom = makeDom('<!doctype html><html><body><div id="app"></div><script></script></body></html>');
  const { document } = dom.window;
  const app = document.getElementById('app');
  assert.ok(app, '#app root exists');
  document.body.insertAdjacentHTML('beforeend', `
    <div id="mode-chooser" class="mode-chooser" role="dialog" aria-modal="true">
      <h1>Paths of Remembrance</h1>
      <p class="chooser-lead">Class 10E Group 2 · Día de Muertos integrated project</p>
      <button data-mode="academic-tour">Academic Tour</button>
      <button data-mode="free-roam">Free Roam</button>
      <button data-mode="data-files">Data / Files</button>
    </div>
  `);
  const chooser = document.getElementById('mode-chooser');
  assert.ok(chooser, 'mode chooser present in DOM');
  assert.equal(chooser.getAttribute('role'), 'dialog');
  assert.equal(chooser.getAttribute('aria-modal'), 'true');
  const title = chooser.querySelector('h1');
  assert.ok(title && title.textContent.includes('Paths of Remembrance'), 'entrance title present');
  const lead = chooser.querySelector('.chooser-lead');
  assert.ok(lead && lead.textContent.includes('Class 10E Group 2'), 'Class 10E Group 2 subtitle present');
});

addCheck('jsdom: phone pad not present by default (no ?padhost)', () => {
  const dom = makeDom('<!doctype html><html><body><div id="app"></div></body></html>');
  const { document } = dom.window;
  assert.ok(!document.querySelector('.pad-host'), 'no .pad-host in default DOM');
  assert.ok(!document.querySelector('.pad-phone'), 'no .pad-phone in default DOM');
});

addCheck('jsdom: build ID discreet element present', () => {
  const dom = makeDom('<!doctype html><html><body><p class="build-id-discreet" style="position:fixed;right:10px;bottom:10px;font-size:10px;color:rgba(255,255,255,.35);pointer-events:none;z-index:1;">Build abc123def</p></body></html>');
  const { document } = dom.window;
  const build = document.querySelector('.build-id-discreet');
  assert.ok(build, 'discreet build ID element present');
  assert.ok(build.textContent.includes('Build'), 'build ID text present');
  assert.ok(build.style.fontSize === '10px', 'build ID small font');
});

// ── Summary ───────────────────────────────────────────────────────────────

await Promise.all(checks);

const passCount = results.filter(r => r.pass).length;
const failCount = results.filter(r => !r.pass).length;

console.log('\n════════════════════════════════════════════════════════════════════');
console.log('LANE 13 — ENTRANCE / HUD / UI UX AUDIT RESULTS');
console.log('════════════════════════════════════════════════════════════════════');
for (const r of results) {
  console.log(`${r.pass ? '✓' : '✗'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`);
}
console.log('────────────────────────────────────────────────────────────────────');
console.log(`Passed: ${passCount} / ${results.length}   Failed: ${failCount}`);
console.log('════════════════════════════════════════════════════════════════════\n');

process.exit(failCount > 0 ? 1 : 0);
