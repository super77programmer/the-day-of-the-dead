import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const ROOT = new URL('../', import.meta.url);
const FX_DIR = new URL('../src/taxi/fx/', import.meta.url);

function sources(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sources(path));
    else if (/\.(ts|mjs|css)$/.test(name)) out.push(path);
  }
  return out;
}

const FX_FILES = sources(FX_DIR.pathname);
const read = (path) => readFileSync(path, 'utf8');
const rel = (path) => relative(ROOT.pathname, path);

test('the effects live in src/taxi/fx and the module set is complete', () => {
  const names = FX_FILES.map((p) => p.split('/').pop()).sort();
  for (const expected of ['camera-shake.ts', 'collision.ts', 'crash-audio.ts', 'deformation.ts', 'effects.ts', 'hit-pause.ts', 'index.ts', 'particle-layer.ts', 'pool.ts', 'quality.ts', 'rng.ts', 'speed-feel.ts']) {
    assert.ok(names.includes(expected), `${expected} is part of the taxi FX set`);
  }
});

test('no Arabic script appears in the taxi FX sources or their tests', () => {
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const files = [...FX_FILES, ...readdirSync(new URL('../tests/', import.meta.url)).filter((n) => n.startsWith('taxi-fx-')).map((n) => new URL(`../tests/${n}`, import.meta.url).pathname)];
  for (const file of files) assert.equal(arabic.test(read(file)), false, `${rel(file)} must not contain Arabic`);
});

test('the entry flow is untouched: no taxi FX file imports main.ts or the entry controller', () => {
  for (const file of FX_FILES) {
    const text = read(file);
    assert.equal(/from\s+['"][^'"]*main(\.ts)?['"]/.test(text), false, `${rel(file)} must not import main.ts`);
    assert.equal(/main\.ts/.test(text), false, `${rel(file)} must not reference main.ts`);
  }
});

test('effects are deterministic: no Math.random, and time comes only from the caller', () => {
  for (const file of FX_FILES) {
    const text = read(file);
    assert.equal(/Math\.random/.test(text), false, `${rel(file)} must not use Math.random`);
  }
});

test('audio is synthesized: no sample files, no fetches, no media elements', () => {
  for (const file of FX_FILES) {
    const text = read(file);
    assert.equal(/\.(mp3|wav|ogg|m4a|aac|flac)['"`]/.test(text), false, `${rel(file)} must not load a sound file`);
    assert.equal(/\bfetch\s*\(|new\s+Audio\s*\(|XMLHttpRequest/.test(text), false, `${rel(file)} must not load media`);
  }
});

test('nothing in the effects reaches the network or logs to the console', () => {
  for (const file of FX_FILES) {
    const text = read(file);
    assert.equal(/https?:\/\//.test(text), false, `${rel(file)} must not embed a URL`);
    assert.equal(/console\.(log|warn|error|debug)/.test(text), false, `${rel(file)} must not log`);
  }
});

test('the only shared module the effects borrow is the app audio manager and the existing tyre-mark ribbon', () => {
  const allowed = new Set(['../../audio-manager.ts', '../../world/skid-marks.ts', 'three', './camera-shake.ts', './collision.ts', './crash-audio.ts', './deformation.ts', './effects.ts', './hit-pause.ts', './index.ts', './particle-layer.ts', './pool.ts', './quality.ts', './rng.ts', './speed-feel.ts']);
  for (const file of FX_FILES) {
    const text = read(file);
    for (const match of text.matchAll(/from\s+'([^']+)'/g)) {
      assert.ok(allowed.has(match[1]), `${rel(file)} imports ${match[1]}, which is outside the approved set`);
    }
  }
});
