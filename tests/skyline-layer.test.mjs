import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

// Minimal canvas stub so skyline.ts can paint radial textures under node:test.
const ctx2d = new Proxy(
  {createLinearGradient: () => ({addColorStop: () => {}}), measureText: v => ({width: String(v).length * 12})},
  {get: (o, k) => o[k] ?? (() => {})},
);
globalThis.document = {
  hidden: false,
  createElement: () => ({width: 256, height: 256, getContext: () => ctx2d}),
  createElementNS: () => ({addEventListener: () => {}, removeEventListener: () => {}, set src(v) {}}),
};

const skylineURL = () => sourceURL(new URL('../src/world/skyline.ts', import.meta.url).pathname);

test('skyline placements form a deterministic outer ring on the terrain', async () => {
  const {skylineBuildingPlacements, SKYLINE_BUILDING_COUNT, SKYLINE_CENTER} = await import(await skylineURL());
  const placements = skylineBuildingPlacements();
  assert.equal(placements.length, SKYLINE_BUILDING_COUNT);
  assert.equal(SKYLINE_BUILDING_COUNT, 168);
  // Deterministic: a second call matches exactly.
  assert.deepEqual(skylineBuildingPlacements(), placements);
  const pennants = placements.filter((p) => p.hasPennant);
  assert.equal(pennants.length, 56, 'every third roof carries a pennant');
  for (const p of placements) {
    assert.ok([p.x, p.y, p.z, p.w, p.h, p.d, p.yaw, p.pennantPhase].every(Number.isFinite), 'finite placement');
    const radius = Math.hypot(p.x - SKYLINE_CENTER.x, p.z - SKYLINE_CENTER.z);
    assert.ok(radius >= 130 && radius <= 215, `outer ring radius ${radius.toFixed(1)} stays outside the town fence`);
    assert.ok(p.w >= 6 && p.w <= 11.5 && p.d >= 6 && p.d <= 11.5, 'colonial block footprint');
    assert.ok(p.h >= 7.5 && p.h <= 17, 'colonial block height');
    assert.ok(p.y > -5 && p.y < 40, 'building base follows the terrain');
    assert.ok(Number.isInteger(p.tintIndex) && p.tintIndex >= 0 && p.tintIndex < 6, 'plaster tint index');
  }
  // Full ring coverage: buildings all the way around, not one arc.
  const angles = placements.map((p) => Math.atan2(p.z - SKYLINE_CENTER.z, p.x - SKYLINE_CENTER.x));
  const octants = new Set(angles.map((a) => Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 8));
  assert.equal(octants.size, 8, 'buildings cover all eight compass octants');
});

test('bell swing, wind and hill helpers are pure, bounded and finite', async () => {
  const {bellSwingAngle, skylineWind, hillLiftAt, hillHeightAt, SKYLINE_BELL_SWING} = await import(await skylineURL());
  assert.equal(bellSwingAngle(0), 0);
  assert.equal(bellSwingAngle(Number.NaN), 0);
  assert.equal(bellSwingAngle(Infinity), 0);
  for (let t = -20; t <= 20; t += 0.25) {
    const swing = bellSwingAngle(t);
    assert.ok(Number.isFinite(swing) && Math.abs(swing) <= SKYLINE_BELL_SWING + 1e-9, `swing bounded at ${t}`);
    const wind = skylineWind(t);
    assert.ok(Number.isFinite(wind) && wind >= 0.1 - 1e-9 && wind <= 1 + 1e-9, `wind gust in range at ${t}`);
  }
  assert.ok(Math.abs(bellSwingAngle(1.2)) > 0.1, 'bell actually swings away from rest');
  assert.notEqual(bellSwingAngle(0.4), bellSwingAngle(1.4), 'bell moves over time');
  for (let a = 0; a < Math.PI * 2; a += 0.2) {
    const lift = hillLiftAt(a);
    assert.ok(Number.isFinite(lift) && lift > 0, 'hills always rise above the terrain');
    const height = hillHeightAt(a);
    assert.ok(Number.isFinite(height) && height > 0, 'hill top is finite and above ground');
  }
  assert.equal(hillLiftAt(Number.NaN), 34, 'non-finite angle falls back to the mean lift');
});

test('skyline layer builds eight instanced draws with fog blending', async () => {
  const {createSkylineLayer} = await import(await skylineURL());
  const scene = new T.Scene();
  const layer = createSkylineLayer(scene);
  assert.equal(scene.children.length, 1);
  assert.equal(layer.root.name, 'Skyline layer');
  assert.equal(layer.root.parent, scene);

  const byName = (name) => layer.root.getObjectByName(name);
  const hills = byName('Skyline layer distant hills ring');
  const bodies = byName('Skyline layer colonial buildings');
  const roofs = byName('Skyline layer terracotta roofs');
  const parapets = byName('Skyline layer roof parapets');
  const poles = byName('Skyline layer pennant poles');
  const pennants = byName('Skyline layer wind pennants');
  const tower = byName('Skyline layer bell tower silhouette');
  const bell = byName('Skyline layer swinging bell');
  for (const [name, obj] of [['hills', hills], ['bodies', bodies], ['roofs', roofs], ['parapets', parapets], ['poles', poles], ['pennants', pennants], ['tower', tower], ['bell', bell]]) {
    assert.ok(obj, `${name} exists`);
  }
  // Exactly eight draws for the whole layer.
  let draws = 0;
  layer.root.traverse((o) => { if (o.isMesh || o.isInstancedMesh) draws++; });
  assert.equal(draws, 8, 'hills + bodies + roofs + parapets + poles + pennants + tower + bell');

  // Colonial rooftops with parapets: one instance per building per batch.
  for (const batch of [bodies, roofs, parapets]) {
    assert.ok(batch instanceof T.InstancedMesh, 'rooftop batch is instanced');
    assert.equal(batch.count, 168, 'one instance per outer building');
    assert.equal(batch.frustumCulled, true, 'native frustum culling preserved');
    assert.ok(batch.boundingSphere && batch.boundingSphere.radius > 100, 'ring bounding sphere covers the town');
    assert.equal(batch.castShadow, false, 'distant skyline never pays for shadows');
    assert.equal(batch.receiveShadow, false);
    assert.ok(batch.instanceColor, 'per-instance plaster tint');
  }
  // Parapet ring is a merged four-wall geometry, not four draws per roof.
  assert.ok(parapets.geometry.getAttribute('position').count > 24, 'merged parapet ring geometry');

  // Hills ring: low-poly curtain, fog blended, always drawn.
  assert.equal(hills.frustumCulled, false, 'hills span the full circle');
  assert.equal(hills.material.fog, true, 'hills blend into the scene fog');
  assert.equal(hills.material.vertexColors, true, 'hills carry vertex colours');
  const hillPos = hills.geometry.getAttribute('position');
  assert.equal(hillPos.count, 258, '128 segments, two rows plus the wrap vertex');
  for (let i = 0; i < hillPos.count; i++) {
    assert.ok(Number.isFinite(hillPos.getX(i)) && Number.isFinite(hillPos.getY(i)) && Number.isFinite(hillPos.getZ(i)), 'finite hill vertex');
  }
  const hillIndex = hills.geometry.getIndex();
  assert.equal(hillIndex.count, 128 * 6, 'two triangles per segment');

  // Pennants: instanced shader with wind sway and per-instance phase.
  assert.ok(pennants instanceof T.InstancedMesh);
  assert.equal(pennants.count, 56, 'one pennant per pennanted roof');
  assert.equal(poles.count, 56, 'one pole per pennant');
  assert.ok(pennants.geometry.getAttribute('aPhase'), 'per-instance wind phase');
  assert.equal(pennants.geometry.getAttribute('aPhase').count, 56);
  assert.match(pennants.material.vertexShader, /aPhase/, 'shader reads the wind phase');
  assert.match(pennants.material.vertexShader, /uTime/, 'shader sways with time');
  assert.match(pennants.material.vertexShader, /bend/, 'sway grows toward the pennant tip');
  assert.equal(pennants.material.fog, true, 'pennants blend into fog');
  assert.equal(pennants.material.side, T.DoubleSide, 'pennants read from both sides');

  // Bell tower silhouette: dark unlit tower, bronze bell on a pivot.
  assert.equal(tower.material.fog, true, 'tower silhouette fades with fog');
  assert.equal(bell.material.fog, true, 'bell fades with fog');
  assert.equal(layer.bellPivot.name, 'Skyline layer bell pivot');
  assert.equal(bell.parent, layer.bellPivot, 'bell hangs from the pivot');
  const towerRadius = Math.hypot(tower.position.x - 12, tower.position.z + 34);
  assert.ok(towerRadius > 200 && towerRadius < 260, 'bell tower stands on the horizon ring');
  assert.ok(tower.position.y > 0 && tower.position.y < 60, 'bell tower base follows the terrain');

  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose removes the layer');
});

test('skyline update swings the bell and drives the pennant wind', async () => {
  const {createSkylineLayer, bellSwingAngle} = await import(await skylineURL());
  const scene = new T.Scene();
  const layer = createSkylineLayer(scene);
  layer.update(0);
  assert.equal(layer.bellPivot.rotation.z, 0);
  assert.equal(layer.pennantMaterial.uniforms.uTime.value, 0);
  layer.update(1.2);
  assert.equal(layer.bellPivot.rotation.z, bellSwingAngle(1.2));
  assert.ok(Math.abs(layer.bellPivot.rotation.z) > 0.1, 'bell swings after update');
  assert.equal(layer.pennantMaterial.uniforms.uTime.value, 1.2);
  const first = layer.bellPivot.rotation.z;
  layer.update(2.4);
  assert.notEqual(layer.bellPivot.rotation.z, first, 'bell keeps swinging');
  // Non-finite time rests the bell instead of throwing.
  layer.update(Number.NaN);
  assert.equal(layer.bellPivot.rotation.z, 0);
  assert.equal(layer.pennantMaterial.uniforms.uTime.value, 0);
  layer.dispose();
});

test('free roam polish builds instanced/sprite features and stays on a tiny draw budget', async () => {
  const {createSkylineLayer, SKYLINE_VILLAGE_LIGHT_COUNT, SKYLINE_LANTERN_BALLOON_COUNT, SKYLINE_CLOUD_LAYER_COUNT} = await import(await skylineURL());
  const scene = new T.Scene();
  const layer = createSkylineLayer(scene);
  // Built even when free roam is off, but hidden until activated.
  const villageLights = layer.root.getObjectByName('Skyline layer village lights');
  const lanternBalloons = layer.root.getObjectByName('Skyline layer lantern balloons');
  const moonHalo = layer.root.getObjectByName('Skyline layer moon halo');
  const cloudLayers = [...Array(SKYLINE_CLOUD_LAYER_COUNT).keys()].map(i => layer.root.getObjectByName(`Skyline layer cloud layer ${i}`));
  for (const [name, obj] of [['village lights', villageLights], ['lantern balloons', lanternBalloons], ['moon halo', moonHalo], ...cloudLayers.map((c, i) => [`cloud ${i}`, c])]) {
    assert.ok(obj, `${name} exists`);
  }
  assert.ok(villageLights instanceof T.Points, 'village lights are points');
  assert.equal(villageLights.geometry.getAttribute('position').count, SKYLINE_VILLAGE_LIGHT_COUNT, 'one light instance per village light');
  assert.ok(lanternBalloons instanceof T.Points, 'lantern balloons are points');
  assert.equal(lanternBalloons.geometry.getAttribute('position').count, SKYLINE_LANTERN_BALLOON_COUNT, 'one balloon per lantern balloon');
  assert.ok(moonHalo instanceof T.Sprite, 'moon halo is a sprite');
  assert.ok(moonHalo.material.blending === T.AdditiveBlending, 'moon halo is additive');
  for (const cloud of cloudLayers) {
    assert.ok(cloud instanceof T.Sprite, 'cloud layer is a sprite');
    assert.ok(cloud.material.blending === T.AdditiveBlending, 'cloud is additive');
  }
  // Hidden until free roam is activated.
  const freeRoamGroup = layer.root.getObjectByName('Skyline layer free roam polish');
  assert.equal(freeRoamGroup.visible, false, 'free roam polish starts hidden');
  layer.setFreeRoam(true);
  assert.equal(freeRoamGroup.visible, true, 'free roam polish shows when activated');
  layer.setFreeRoam(false);
  assert.equal(freeRoamGroup.visible, false, 'free roam polish hides when deactivated');

  // Draw budget: 8 base mesh/instanced draws + village lights + balloons + moon halo + clouds.
  let draws = 0;
  layer.root.traverse((o) => { if (o.isMesh || o.isInstancedMesh || o.isPoints || o.isSprite) draws++; });
  assert.ok(draws <= 16, `free roam polish stays on a tiny draw budget (${draws})`);
  // No lights of its own anywhere in the layer.
  let lights = 0;
  layer.root.traverse((o) => { if (o.isLight) lights++; });
  assert.equal(lights, 0, 'skyline adds no lights');
  layer.dispose();
});

test('free roam update animates lantern balloons and clouds only when active', async () => {
  const {createSkylineLayer} = await import(await skylineURL());
  const scene = new T.Scene();
  const layer = createSkylineLayer(scene);
  const balloons = layer.root.getObjectByName('Skyline layer lantern balloons');
  const positions = balloons.geometry.getAttribute('position');
  const cloud1 = layer.root.getObjectByName('Skyline layer cloud layer 0');
  const startY = positions.getY(0);
  const startCloudX = cloud1.position.x;

  // Inactive: nothing rises or drifts.
  layer.update(5);
  assert.equal(positions.getY(0), startY, 'balloons do not rise when free roam is off');
  assert.equal(cloud1.position.x, startCloudX, 'clouds do not drift when free roam is off');

  // Active: balloons rise over time and wrap; clouds drift.
  layer.setFreeRoam(true);
  layer.update(0);
  layer.update(10);
  const endY = positions.getY(0);
  assert.ok(endY !== startY, 'balloons move when free roam is on');
  assert.ok(Math.abs(cloud1.position.x - startCloudX) > 0, 'clouds drift when free roam is on');
  // Balloons stay within the rise band after wrapping.
  for (let i = 0; i < positions.count; i++) {
    assert.ok(Number.isFinite(positions.getY(i)), `balloon ${i} stays finite`);
  }
  layer.dispose();
});

test('skyline reads on a desktop frame without new lights or shadows', async () => {
  const {createSkylineLayer, skylineBuildingPlacements, SKYLINE_CENTER} = await import(await skylineURL());
  const scene = new T.Scene();
  const layer = createSkylineLayer(scene);
  // No lights of its own: the layer is lit by the shared sky and fog.
  let lights = 0;
  layer.root.traverse((o) => { if (o.isLight) lights++; });
  assert.equal(lights, 0, 'skyline adds no lights');
  // Desktop-first framing: from the town centre at eye height, every roof
  // top and the bell tower sit inside the vertical half-field of a 53 degree
  // lens (about 26 degrees), so the layer reads at 1366x768 and 1920x1080.
  const eye = {x: SKYLINE_CENTER.x, y: 1.75, z: SKYLINE_CENTER.z};
  let maxElevation = 0;
  for (const p of skylineBuildingPlacements()) {
    const top = p.y + p.h + 0.83;
    const dist = Math.hypot(p.x - eye.x, p.z - eye.z);
    maxElevation = Math.max(maxElevation, Math.atan2(top - eye.y, dist) * 180 / Math.PI);
  }
  const tower = layer.root.getObjectByName('Skyline layer bell tower silhouette');
  const towerDist = Math.hypot(tower.position.x - eye.x, tower.position.z - eye.z);
  maxElevation = Math.max(maxElevation, Math.atan2(tower.position.y + 46 - eye.y, towerDist) * 180 / Math.PI);
  assert.ok(maxElevation < 20, `skyline tops stay below 20 degrees (got ${maxElevation.toFixed(1)})`);
  assert.ok(maxElevation > 5, 'skyline still rises above the horizon');
  // Everything sits inside the shared 950 metre far plane.
  assert.ok(towerDist < 950, 'bell tower inside the far plane');
  layer.dispose();
});

test('skyline source stays in bounds: no entry flow, no credits, no new assets', async () => {
  const {readFile} = await import('node:fs/promises');
  const skyline = await readFile(new URL('../src/world/skyline.ts', import.meta.url), 'utf8');
  const runtime = await readFile(new URL('../src/world/runtime.ts', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.ok(!main.includes('skyline'), 'entry flow in main.ts is untouched');
  assert.ok(runtime.includes("createSkylineLayer"), 'runtime wires the layer');
  assert.ok(!skyline.includes('TextureLoader'), 'no new texture assets');
  assert.ok(!skyline.includes('PointLight') && !skyline.includes('SpotLight'), 'no new lights');
  assert.ok(!/[\u0600-\u06FF]/.test(skyline), 'no Arabic in the new file');
  // Student names and public credits live outside this layer; the layer must
  // not introduce any personal names.
  assert.ok(!/student|credit|author/i.test(skyline), 'no credits in the new file');
});
