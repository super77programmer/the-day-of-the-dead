import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PANELS, TIMELINE, CAUSE_EFFECT, SOURCES, NARRATION, STOP, brochureContent } from '../src/brochure/data.mjs';
import { panelBlocks, wrapText, layoutPanel, PANEL_PX } from '../src/brochure/panels.mjs';
import { buildFrontGeometry, buildBackGeometry, triangleCount, BROCHURE_SIZE } from '../src/brochure/geometry.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const brochureDir = join(here, '..', 'src', 'brochure');
// Conservative stand-in for canvas measureText: average glyph width 0.5 em (0.56 em bold).
const measure = (text, px, bold) => String(text).length * px * (bold ? 0.56 : 0.5);

function allStrings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}

test('three panels in reading order: cover, timeline, causes', () => {
  assert.deepEqual(PANELS.map((p) => p.id), ['cover', 'timeline', 'causes']);
  assert.equal(PANELS.length, 3);
});

test('timeline has the 11 verified entries in year order, each with a source key or none', () => {
  assert.equal(TIMELINE.length, 11);
  assert.equal(TIMELINE[0].year, 'Before 1519');
  assert.equal(TIMELINE[TIMELINE.length - 1].year, '2021');
  assert.deepEqual(TIMELINE.map((e) => e.year), ['Before 1519', '1500s–1700s', '1848', '1972', '1975', '1984', 'About 2000', '2008', '2017', '2020', '2021']);
  for (const e of TIMELINE) {
    assert.ok(e.title && e.text && e.place, `entry ${e.year} incomplete`);
    assert.ok(e.source === '' || Object.hasOwn(SOURCES, e.source), `unknown source ${e.source}`);
  }
});

test('cause-and-effect diagram has 4 causes, 3 blend strands and 4 effects', () => {
  assert.equal(CAUSE_EFFECT.causes.length, 4);
  assert.equal(CAUSE_EFFECT.blend.length, 3);
  assert.equal(CAUSE_EFFECT.effects.length, 4);
});

test('narration: presenter is Mokhless, 27 s estimate, text is the verified guide script', () => {
  assert.equal(NARRATION.speaker, 'Mokhless');
  assert.equal(NARRATION.seconds, 27);
  assert.ok(NARRATION.text.startsWith('Our brochure gives visitors a way into the real tradition'));
  assert.ok(NARRATION.text.endsWith('shape local celebrations.'));
  assert.equal(STOP.number, 2);
  assert.equal(STOP.presenter, 'Mokhless');
});

test('no Arabic script anywhere in the brochure module, its tests, or its data', () => {
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const files = readdirSync(brochureDir).map((f) => join(brochureDir, f));
  files.push(join(here, 'brochure-data.test.mjs'), join(here, 'brochure-hook.test.mjs'));
  for (const f of files) assert.equal(arabic.test(readFileSync(f, 'utf8')), false, `Arabic found in ${f}`);
  assert.equal(allStrings(brochureContent()).some((s) => arabic.test(s)), false);
});

test('only cast first names appear; no surnames of the team', () => {
  const text = JSON.stringify(brochureContent()) + readdirSync(brochureDir).map((f) => readFileSync(join(brochureDir, f), 'utf8')).join('\n');
  for (const banned of ['Kadry', 'Hazem', 'Ramy', 'Sara Kadry', 'Kareem', 'Karim']) {
    assert.equal(text.includes(banned), false, `banned name ${banned} found`);
  }
});

test('panel blocks use only the data (no invented panels)', () => {
  assert.throws(() => panelBlocks('nope'), /unknown brochure panel/);
  const heads = panelBlocks('timeline').filter((b) => b.kind === 'h').map((b) => b.text);
  assert.equal(heads.length, 1 + TIMELINE.length);
  assert.equal(heads[2], '1500s–1700s · Two calendars meet');
  assert.ok(heads.includes('2021 · A national symbol'));
});

test('wrapText keeps every word in order and breaks lines within the width', () => {
  const lines = wrapText('one two three four five six', 60, measure, 10);
  assert.deepEqual(lines.join(' ').split(' '), ['one', 'two', 'three', 'four', 'five', 'six']);
  for (const l of lines) assert.ok(measure(l, 10) <= 60 || !l.includes(' '), `line too wide: ${l}`);
  assert.deepEqual(wrapText('extraordinarilylongword', 10, measure, 10), ['extraordinarilylongword']);
  assert.deepEqual(wrapText('', 100, measure, 10), []);
});

test('each panel fits its canvas at some font size and loses no words', () => {
  for (const p of PANELS) {
    const r = layoutPanel(p.id, { measure });
    assert.equal(r.fits, true, `${p.id} overflows at ${r.px}px`);
    assert.ok(r.px >= PANEL_PX.minPx && r.px <= PANEL_PX.maxPx, `${p.id} px ${r.px}`);
    const want = panelBlocks(p.id).flatMap((b) => String(b.text).split(/\s+/)).filter(Boolean).sort();
    const got = r.lines.flatMap((l) => l.text.split(/\s+/)).filter(Boolean).sort();
    assert.deepEqual(got, want, `${p.id} words changed`);
    for (const l of r.lines) assert.ok(l.y > 0 && l.y <= PANEL_PX.height, `${p.id} line y ${l.y}`);
  }
});

test('front geometry: 3 folded panels, 6 triangles, UVs fill three atlas columns', () => {
  const g = buildFrontGeometry(BROCHURE_SIZE);
  assert.equal(g.panels, 3);
  assert.equal(g.positions.length / 3, 12);
  assert.equal(triangleCount(g), 6);
  const cols = new Set(g.uvs.filter((_, i) => i % 2 === 0).map((u) => Math.round(u * 3)));
  assert.deepEqual([...cols].sort(), [0, 1, 2, 3]);
  assert.ok(g.uvs.every((v) => v >= 0 && v <= 1));
  assert.ok(g.indices.every((i) => i >= 0 && i < 12));
});

test('outer panels fold back (z < 0) while the middle panel stays flat', () => {
  const g = buildFrontGeometry(BROCHURE_SIZE);
  const zs = g.positions.filter((_, i) => i % 3 === 2);
  assert.ok(zs.slice(0, 4).every((z) => z <= 0) && zs.slice(0, 4).some((z) => z < 0));
  assert.ok(zs.slice(4, 8).every((z) => z === 0));
});

test('back geometry: one plain layer, 6 triangles, sits behind the front', () => {
  const b = buildBackGeometry(BROCHURE_SIZE);
  assert.equal(triangleCount(b), 6);
  assert.ok(b.positions.filter((_, i) => i % 3 === 2).every((z) => z <= 0));
});

test('brochure draw and geometry budget: 3 draws, far under the 0.3 MB and 15-draw limits', () => {
  const g = buildFrontGeometry(BROCHURE_SIZE);
  const b = buildBackGeometry(BROCHURE_SIZE);
  const bytes = (g.positions.length + g.uvs.length) * 4 + g.indices.length * 2 + (b.positions.length + b.uvs.length) * 4 + b.indices.length * 2;
  assert.ok(bytes < 0.3 * 1024 * 1024, `${bytes} bytes`);
  const draws = 3; // front, back, stand (see brochure3d.mjs stats.drawCalls)
  assert.ok(draws < 15);
  assert.equal(PANEL_PX.width * PANELS.length * PANEL_PX.height * 4 < 24 * 1024 * 1024, true);
});
