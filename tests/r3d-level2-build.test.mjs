/*
 * Runner3D Level 2 — build test.
 * Runs build.mjs and verifies the standalone dist/runner3d.html:
 * one file, everything inlined, no network, no Arabic, scripts parse.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distFile = join(root, 'dist', 'runner3d.html');

function build() {
  return execFileSync(process.execPath, [join(root, 'build.mjs')], {
    encoding: 'utf8',
    cwd: root
  });
}

function scriptBodies(html) {
  const bodies = [];
  const re = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) bodies.push(m[1]);
  return bodies;
}

test('build.mjs produces a single standalone dist/runner3d.html', () => {
  const out = build();
  assert.match(out, /BUILD OK/);
  assert.ok(existsSync(distFile), 'dist/runner3d.html exists');
  assert.ok(statSync(distFile).size > 500 * 1024, 'file carries all inlined sources');
  assert.ok(statSync(distFile).size < 2048 * 1024, 'file stays a reasonable single page');
});

test('everything is inlined: three r149, pathmodel, core, art, scene, hud', () => {
  build();
  const html = readFileSync(distFile, 'utf8');
  assert.match(html, /REVISION/, 'three inlined');
  assert.match(html, /"149"/, 'three REVISION 149 inlined');
  assert.match(html, /PathModel/, 'pathmodel inlined');
  assert.match(html, /R3D\.Core/, 'core inlined');
  assert.match(html, /R3D\.Art/, 'art inlined');
  assert.match(html, /R3D\.Scene\.create/, 'scene inlined');
  assert.match(html, /id="r3d-canvas"/, 'canvas element present');
  assert.match(html, /\.r3d-hud/, 'hud.css inlined');
  assert.match(html, /-0\.5\(x - 6\)|-0\.5\(x-6\)/, 'level equation present');
});

test('no external references: the page opens with no network', () => {
  build();
  const html = readFileSync(distFile, 'utf8');
  assert.equal(/(?:src|href)\s*=\s*["'](?:https?:)?\/\/[^"']*["']/i.test(html), false,
    'no src/href pointing off-page');
  assert.equal(/@import\s+["']https?:/i.test(html), false, 'no CSS @import');
  assert.equal(/url\(\s*["']?https?:/i.test(html), false, 'no url(http...) in CSS');
  /* our own code must never touch the network (three's unused FileLoader
     code is in the bundle but nothing in this game ever calls it) */
  const bodies = scriptBodies(html);
  const ours = bodies.slice(1).join('\n');   /* skip the three.js block */
  assert.equal(/fetch\s*\(/.test(ours), false, 'no fetch() in game code');
  assert.equal(/XMLHttpRequest/.test(ours), false, 'no XHR in game code');
  assert.equal(/sendBeacon|importScripts/.test(ours), false, 'no other network APIs in game code');
});

test('no Arabic anywhere in the output', () => {
  build();
  const html = readFileSync(distFile, 'utf8');
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  assert.equal(arabic.test(html), false, 'Arabic characters absent');
});

test('every inlined script parses and no script body contains </script', () => {
  build();
  const html = readFileSync(distFile, 'utf8');
  const bodies = scriptBodies(html);
  assert.ok(bodies.length >= 6, `expected >= 6 script blocks, got ${bodies.length}`);
  for (let i = 0; i < bodies.length; i++) {
    assert.equal(/<\/script/i.test(bodies[i]), false, `script ${i} would break HTML parsing`);
    assert.doesNotThrow(() => new Function(bodies[i]), `script ${i} parses`);
  }
});

test('the boot script wires canvas -> R3D.Scene.create', () => {
  build();
  const html = readFileSync(distFile, 'utf8');
  const bodies = scriptBodies(html);
  const boot = bodies[bodies.length - 1];
  assert.match(boot, /getElementById\(["']r3d-canvas["']\)/);
  assert.match(boot, /R3D\.Scene\.create/);
  assert.match(boot, /__r3d/);
});
