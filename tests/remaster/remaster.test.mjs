import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from '../helpers/source-loader.mjs';
import {auditViews, VIEWS, VIEWPORTS, formatDefectTable} from './remaster-audit.mjs';

// --- Headless DOM stub so three.js and the scene modules import without GL ---
const context = new Proxy(
  {createLinearGradient: () => ({addColorStop() {}}), measureText: value => ({width: String(value).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true)},
);
globalThis.document = {
  createElement: () => ({width: 512, height: 512, getContext: () => context}),
  createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(v) {}}),
};
T.TextureLoader.prototype.load = function () { return new T.Texture(); };

const {createNeighborhood} = await import(
  await sourceURL(new URL('../../src/world/neighborhood.ts', import.meta.url).pathname)
);

test('remaster: Rooms 16-18 interior views have zero defects at 1366x768 and 1920x1080', () => {
  const scene = new T.Scene();
  const world = createNeighborhood(scene);
  try {
  const {defects, notes, summary} = auditViews(scene, VIEWS, VIEWPORTS);
  // Print the defect table to stdout so BEFORE / AFTER counts are captured.
  console.log(formatDefectTable({defects, notes, summary}));
  assert.equal(defects.length, 0, `remaster audit found ${defects.length} defect(s) across ${summary.views} views × ${summary.viewports} viewports`);
  } finally {
    if (typeof world.dispose === 'function') world.dispose();
  }
});
