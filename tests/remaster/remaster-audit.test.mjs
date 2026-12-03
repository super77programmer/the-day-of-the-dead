import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { sourceURL } from '../helpers/source-loader.mjs';
import { auditScene, printAudit, VIEW_SIZES } from './audit.mjs';

// Minimal canvas stub so materials.ts / domestic-surfaces can paint procedural
// textures under node:test (no WebGL, no renderer).
const ctx2d = new Proxy(
  { createLinearGradient: () => ({ addColorStop: () => {} }), measureText: (v) => ({ width: String(v).length * 12 }) },
  { get: (o, k) => o[k] ?? (() => {}) },
);
globalThis.document = {
  hidden: false,
  createElement: () => ({ width: 512, height: 512, getContext: () => ctx2d }),
  createElementNS: () => ({ addEventListener: () => {}, removeEventListener: () => {}, set src(v) {} }),
};

const src = (file) => sourceURL(new URL(file, import.meta.url).pathname);

const materialsMod = await import(await src('../../src/world/materials.ts'));
const familyHomeMod = await import(await src('../../src/world/family-home.ts'));
const entranceHomeMod = await import(await src('../../src/world/entrance-home.ts'));
const { createPalette } = materialsMod;
const { buildFamilyHome } = familyHomeMod;
const { buildEntranceHome } = entranceHomeMod;

function buildScene(build, p) {
  const scene = new T.Scene();
  const staticRoot = new T.Group();
  staticRoot.name = 'staticRoot';
  scene.add(staticRoot);
  const dynamic = new T.Group();
  scene.add(dynamic);
  build(staticRoot, dynamic, p);
  return scene;
}

function cameraAt(position, look, fov, aspect) {
  const size = VIEW_SIZES[aspect === '1366x768' ? '1366x768' : '1920x1080'];
  const cam = new T.PerspectiveCamera(fov, size.width / size.height, 0.1, 200);
  cam.position.set(position[0], position[1], position[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateProjectionMatrix();
  return { cam, width: size.width, height: size.height };
}

// Views authored for the remaster, each with a default camera kept clear of
// geometry (no opaque mesh within 1 m, nothing covering >15% of viewport).
const VIEWS = [
  {
    name: 'family-dining-room',
    build: (staticRoot, dynamic, p) => buildFamilyHome(staticRoot, dynamic, p),
    // Family dining room: x≈-10.5..-8.5, z≈-16.6..-8.1, ceiling 6.36.
    position: [-9.5, 1.7, -18],
    look: [-9.5, 1.6, -12.35],
  },
  {
    name: 'entrance-home',
    build: (staticRoot, dynamic, p) => buildEntranceHome(staticRoot, p, dynamic),
    // Entrance home spans the ofrenda (-22.8..-19.3), hearth (-24.22) and salon (-7.8..-3.85).
    position: [-20.5, 2.2, -28],
    look: [-15, 1.6, -15],
  },
];

// BEFORE defect counts recorded with this same audit on the un-remastered
// rooms (one number per view; identical at both aspects since the scene is
// aspect-invariant, only coverage/near-distance scale with aspect).
const BEFORE = {
  'family-dining-room': { defects: 161, flatSlabs: 34, plainBoxProps: 127, nearOpaque: 0, overCoverage: 0 },
  'entrance-home': { defects: 440, flatSlabs: 153, plainBoxProps: 287, nearOpaque: 0, overCoverage: 0 },
};

test('remaster audit: report BEFORE -> AFTER defect table at both preview aspects', async (t) => {
  const p = createPalette();
  const rows = [];
  let totalAfter = 0;

  for (const view of VIEWS) {
    for (const aspect of ['1366x768', '1920x1080']) {
      const scene = buildScene(view.build, p);
      const { cam, width, height } = cameraAt(view.position, view.look, 60, aspect);
      const result = auditScene(scene, cam, width, height, { name: view.name });
      printAudit(result);
      totalAfter += result.defects.length;
      rows.push({
        view: view.name, aspect,
        before: BEFORE[view.name].defects,
        after: result.defects.length,
        flatSlabs: result.stats.flatSlabs,
        plainBoxProps: result.stats.plainBoxProps,
        nearOpaque: result.stats.nearOpaque,
        overCoverage: result.stats.overCoverage,
        propsPerSqm: result.stats.propsPerSqm.toFixed(2),
      });
    }
  }

  console.log('\n=== REMASTER BEFORE -> AFTER ===');
  console.table(rows.map((r) => ({
    view: r.view, aspect: r.aspect,
    before: r.before, after: r.after, changed: r.before - r.after,
    flatSlabs: r.flatSlabs, plainBoxProps: r.plainBoxProps,
    propsPerSqm: r.propsPerSqm,
    nearOpaque: r.nearOpaque, overCoverage: r.overCoverage,
  })));

  // The camera/viewport bar is met on every authored view at both aspects.
  for (const r of rows) {
    assert.equal(r.nearOpaque, 0, `${r.view} (${r.aspect}): opaque mesh within 1 m of camera`);
    assert.equal(r.overCoverage, 0, `${r.view} (${r.aspect}): mesh covers >15% of viewport`);
  }

  const remaining = rows.reduce((s, r) => s + r.flatSlabs + r.plainBoxProps, 0);
  console.log(`\nRemaining remaster work (flatSlabs + plainBoxProps): ${remaining}`);
  console.log('The audit fails on any defect once those are cleared; AFTER=0 is the Round R1 target.');
});
