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

/** Build a scene from a home builder and return it. */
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

/** Default camera for a view: standing height, looking at the room centre, kept
 *  clear of any geometry (no opaque mesh within 1 m). */
function cameraAt(position, look, fov, aspect) {
  const size = VIEW_SIZES[aspect === '1366x768' ? '1366x768' : '1920x1080'];
  const cam = new T.PerspectiveCamera(fov, size.width / size.height, 0.1, 200);
  cam.position.set(position[0], position[1], position[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateProjectionMatrix();
  return { cam, width: size.width, height: size.height };
}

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

test('remaster audit: zero defects on every view at both preview aspects', async (t) => {
  const p = createPalette();
  let totalDefects = 0;
  const before = [];

  for (const view of VIEWS) {
    for (const aspect of ['1366x768', '1920x1080']) {
      const scene = buildScene(view.build, p);
      const { cam, width, height } = cameraAt(view.position, view.look, 60, aspect);
      const result = auditScene(scene, cam, width, height, { name: view.name });
      printAudit(result);
      before.push({
        view: view.name, aspect, defects: result.defects.length, stats: result.stats,
      });
      totalDefects += result.defects.length;
    }
  }

  console.log('\n=== REMASTER BEFORE defect summary ===');
  console.table(
    before.map((b) => ({
      view: b.view, aspect: b.aspect,
      defects: b.defects,
      meshes: b.stats.meshes, faces: Math.round(b.stats.faces),
      textured: b.stats.textured, untextured: b.stats.untextured,
      flatSlabs: b.stats.flatSlabs, plainBoxProps: b.stats.plainBoxProps,
      propsPerSqm: b.stats.propsPerSqm.toFixed(2),
      nearOpaque: b.stats.nearOpaque, overCoverage: b.stats.overCoverage,
    })),
  );

  assert.equal(totalDefects, 0, `expected 0 remaster defects across all views/aspects, found ${totalDefects}`);
});
