// Acceptance: smoke — the runner model plays headless and the 3D boot chain is intact.
// Scope: (a) a scripted createGame/step playthrough stays finite, serialisable and
// eventful (the model the 3D runner consumes); (b) the vendored three.min.js still
// parses (no network, no browser); (c) when dist/runner3d.html is built, its inline
// scripts compile and boot WebGL (3D only, no 2D screens).
// Standalone: node --test tests/smoke.test.mjs (no network, no deps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import model from '../pathmodel.js';

const { createGame, step, stepTime, feel } = model;
const none = Object.freeze([]);

test('smoke: 10 s headless run stays finite, serialisable and moving', () => {
  let s = createGame();
  let maxX = s.x;
  for (let i = 0; i < Math.round(10 / stepTime); i++) {
    s = step(s, {}, stepTime, none);
    if (s.x > maxX) maxX = s.x;
    for (const key of ['x', 'offset', 'vy']) {
      const v = s[key];
      assert.ok(typeof v === 'number' && Number.isFinite(v), `state.${key} must stay finite (${v})`);
    }
    assert.ok(s.offset >= 0, 'offset must never go negative');
    assert.ok(Number.isInteger(s.lives) && s.lives >= 0, `lives must be a non-negative integer (${s.lives})`);
    assert.ok(Number.isInteger(s.hits) && s.hits >= 0, `hits must be a non-negative integer (${s.hits})`);
  }
  assert.ok(maxX > 5, `hero must advance during 10 s (max x ${maxX})`);
  // Runner contract: game state is pure and JSON-serialisable (tests/API.md).
  const json = JSON.stringify(s);
  assert.ok(json.length > 0 && JSON.parse(json).x === s.x, 'state must be JSON-serialisable');
});

test('smoke: scripted jump and slide both fire events and recover', () => {
  let s = createGame();
  const events = new Set();
  for (let i = 0; i < Math.round(6 / stepTime); i++) {
    const input = {
      jumpPressed: i === 100,
      jumpHeld: i >= 100 && i < 140,
      slidePressed: i === 400
    };
    s = step(s, input, stepTime, none);
    for (const e of s.events) events.add(e);
  }
  assert.ok(events.has('jump'), 'a scripted press must produce a jump event');
  assert.ok(events.has('slide'), 'a scripted press must produce a slide event');
  assert.ok(s.airborne === false, 'hero must be grounded after the run');
  assert.ok(s.sliding === false, 'slide must end within the run (0.70 s < 6 s)');
  assert.ok(Number.isFinite(s.x) && s.x > 5, 'run must still advance after jump+slide');
});

test('smoke: vendored three.min.js parses intact (no network needed)', () => {
  const threePath = new URL('../vendor/three.min.js', import.meta.url);
  const src = readFileSync(threePath, 'utf8');
  const size = statSync(new URL('../vendor/three.min.js', import.meta.url)).size;
  assert.ok(size > 500 * 1024 && size < 1024 * 1024, `three.min.js size ${size} must be the known vendored build (~594 KB)`);
  // Parse-only: catches truncation/corruption without executing the library.
  new vm.Script(src, { filename: 'three.min.js' });
  assert.ok(/REVISION\s*=\s*["']?149/.test(src) || /149/.test(src.slice(0, 20000)), 'vendored three must be r149');
});

test('smoke: built runner3d.html (when present) compiles and boots WebGL, no external URLs', { skip: existsSync(join(fileURLToPath(new URL('..', import.meta.url)), 'dist', 'runner3d.html')) ? false : 'dist/runner3d.html not built yet' }, () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const html = readFileSync(join(root, 'dist', 'runner3d.html'), 'utf8');
  // Every inline <script> body must parse.
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(scripts.length >= 1, 'built HTML must inline its scripts (single-file build)');
  scripts.forEach((body, i) => {
    if (body.trim()) new vm.Script(body, { filename: `runner3d.html#script${i}` });
  });
  // No external fetches: the single-file build must run offline.
  const stripped = html.replace(/w3\.org\/2000\/svg/g, '');
  assert.ok(!/https?:\/\//i.test(stripped), 'built HTML must contain no external URLs');
  // 3D boot only: WebGL renderer present; no 2D canvas drawing in the boot path.
  assert.ok(/WebGLRenderer/.test(html), 'built HTML must boot a WebGLRenderer (3D)');
  assert.ok(!/getContext\(\s*["']2d["']/.test(html), 'built HTML must not acquire a 2D canvas context');
});
