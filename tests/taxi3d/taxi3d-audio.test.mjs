import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const audio = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/audio.ts')));

test('createAudio is node-safe: no AudioContext means silent no-ops', () => {
  const a = audio.createAudio();
  assert.ok(typeof a.available === 'boolean', 'available reports a boolean');
  assert.equal(a.available, false, 'no AudioContext in headless Node');
  assert.doesNotThrow(() => a.honk(), 'honk is silent');
  assert.doesNotThrow(() => a.boost(), 'boost is silent');
  assert.doesNotThrow(() => a.cameraFlash(), 'camera flash is silent');
  assert.doesNotThrow(() => a.dispose(), 'dispose is silent');
  assert.doesNotThrow(() => a.dispose(), 'dispose is repeatable');
});
