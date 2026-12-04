import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Loads the real vendored three.js r149 (UMD, global THREE) into this process with a stub canvas,
// then builds the brochure prop. No browser is needed; this checks wiring, draw count and disposal.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function stubCanvas() {
  const ctx = {
    font: '', fillStyle: '', strokeStyle: '', lineWidth: 0, textBaseline: '',
    measureText(t) { const px = parseFloat(this.font.match(/(\d+)px/)[1]); return { width: t.length * px * 0.5 }; },
    fillRect() {}, strokeRect() {}, fillText() {},
  };
  return { width: 0, height: 0, getContext() { return ctx; } };
}

test('brochure prop builds from the real three.js r149: 3 draws, hidden until arrival, disposes cleanly', async () => {
  const canvas = stubCanvas();
  const doc = { createElement: () => canvas };
  const saved = { window: globalThis.window, THREE: globalThis.THREE };
  globalThis.window = globalThis;
  vm.runInThisContext(readFileSync(join(root, 'vendor', 'three.min.js'), 'utf8'));
  const THREE = globalThis.THREE;
  try {
    assert.equal(THREE.REVISION, '149');
    const { createBrochureDisplay } = await import('../src/brochure/brochure3d.mjs');
    const d = createBrochureDisplay(THREE, doc);
    assert.equal(d.group.visible, false, 'zero cost until the visitor arrives');
    assert.equal(d.group.children.length, 3);
    assert.equal(d.stats.drawCalls, 3);
    assert.ok(d.stats.drawCalls < 15);
    assert.equal(d.stats.triangles, 24);
    assert.equal(d.stats.textureBytes, 1920 * 960 * 4);
    assert.ok(d.stats.textureBytes < 24 * 1024 * 1024);
    assert.deepEqual(d.stats.panels.map((p) => p.id), ['cover', 'timeline', 'causes']);
    assert.ok(d.stats.panels.every((p) => p.fits));
    d.dispose();
    assert.equal(d.group.children.length, 0);
  } finally {
    if (saved.window === undefined) delete globalThis.window; else globalThis.window = saved.window;
    if (saved.THREE === undefined) delete globalThis.THREE; else globalThis.THREE = saved.THREE;
  }
});
