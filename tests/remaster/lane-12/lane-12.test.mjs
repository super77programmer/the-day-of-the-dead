// LANE 12 — lighting, windows and sky: proof tests.
// Run: node --test tests/remaster/lane-12/lane-12.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from '../../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// Headless canvas stub: enough for CanvasTexture and gradient construction.
const gradient = {addColorStop() {}};
globalThis.document ??= {
  createElement: () => ({width: 64, height: 64, getContext: () => ({
    createLinearGradient: () => gradient, createRadialGradient: () => gradient,
    fillRect() {}, set fillStyle(_v) {},
  })}),
};

const presets = await import(await sourceURL(path.join(root, 'src/remaster/assets/lighting/presets.ts')));
const windows = await import(await sourceURL(path.join(root, 'src/remaster/assets/windows/window.ts')));
const sky = await import(await sourceURL(path.join(root, 'src/remaster/assets/sky/sky.ts')));
const contact = await import(await sourceURL(path.join(root, 'src/remaster/assets/lighting/contact-shadow.ts')));

const palette = () => new Proxy({}, {
  get: (o, k) => o[k] ?? (o[k] = new T.MeshStandardMaterial({color: '#cccccc', roughness: .8})),
});

function lightsOf(group) {
  const out = [];
  group.traverse(o => { if (o.isLight) out.push(o); });
  return out;
}

test('the lane 12 audit reports zero defects (HEADLESS_PASS)', () => {
  const run = spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/remaster/audit-lane-12.ts', '--no-write'], {cwd: root, encoding: 'utf8'});
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /defects: 0 {2}verdict: HEADLESS_PASS/);
});

test('every preset materialises real ambient, hemisphere and key lights, deterministically', () => {
  for (const id of presets.LIGHTING_PRESET_IDS) {
    for (const tier of ['high', 'low']) {
      const a = new T.Group(), b = new T.Group();
      presets.applyLightingPreset(a, id, tier);
      presets.applyLightingPreset(b, id, tier);
      const kinds = lightsOf(a).map(l => l.type).sort();
      assert.deepEqual(kinds, ['AmbientLight', 'DirectionalLight', 'HemisphereLight'], `${id} ${tier}`);
      const sig = g => lightsOf(g).map(l => [l.type, l.color.getHexString(), l.intensity, l.castShadow]);
      assert.deepEqual(sig(a), sig(b), `${id} ${tier} deterministic`);
    }
  }
});

test('shadow casters respect the tier budget and map sizes stay in range', () => {
  for (const id of presets.LIGHTING_PRESET_IDS) {
    const high = new T.Group(), low = new T.Group();
    presets.applyLightingPreset(high, id, 'high');
    presets.applyLightingPreset(low, id, 'low');
    const hi = lightsOf(high).filter(l => l.castShadow), lo = lightsOf(low).filter(l => l.castShadow);
    assert.ok(hi.length <= presets.QUALITY_TIERS.high.shadowLights);
    assert.equal(lo.length, 0, 'low tier casts no shadows');
    for (const l of hi) assert.ok(l.shadow.mapSize.x >= 1024 && l.shadow.mapSize.x <= 2048, `${id} map ${l.shadow.mapSize.x}`);
  }
});

test('Warm Hearth Glow is warmer than Dusk Cool and reads red-dominant', () => {
  const hearth = presets.LIGHTING_PRESETS['warm-hearth-glow'];
  const dusk = presets.LIGHTING_PRESETS['dusk-cool'];
  const h = new T.Color(hearth.key.color), d = new T.Color(dusk.key.color);
  assert.ok(h.r > h.g && h.g > h.b, 'hearth key is warm');
  assert.ok(h.b < d.b, 'hearth key has less blue than dusk');
  assert.ok(hearth.candle.intensity > 0 && hearth.candle.distance > 0, 'candle falloff configured');
});

test('preset disposal removes the lights from the room group', () => {
  const g = new T.Group();
  const h = presets.applyLightingPreset(g, 'candle-warm', 'high');
  assert.equal(lightsOf(g).length, 3);
  h.dispose();
  assert.equal(lightsOf(g).length, 0);
});

test('a window is a constructed object: frame, glazing, view, curtains and a shaft', () => {
  for (const tier of ['high', 'low']) {
    const parent = new T.Group();
    const w = windows.buildWindow(parent, {x: 0, y: 1.4, z: 0, width: 1, height: 1.4, angle: 0, lit: true, seed: 5}, palette(), {tier});
    assert.ok(w.glass.userData.windowGlass, 'glazing is tagged');
    assert.ok(w.outsideView.userData.windowOutsideView, 'outside view present');
    assert.ok(w.shaft.userData.windowShaft, 'shaft proxy present');
    assert.ok(w.curtains.children.length >= 2, 'curtain rod and cloth present');
    let meshes = 0;
    w.group.traverse(o => { if (o instanceof T.Mesh) meshes++; });
    assert.ok(meshes <= 8, `${tier}: at most 8 draw calls per window (got ${meshes})`);
    assert.ok(w.glass.material.emissiveIntensity >= .3 && w.glass.material.emissiveIntensity <= 1.05);
    w.update(1.2, true, .5);
    assert.ok(Number.isFinite(w.glass.material.emissiveIntensity));
    w.dispose();
  }
});

test('the shaft field merges every window shaft into one draw', () => {
  const street = new T.Group();
  for (let i = 0; i < 5; i++) windows.buildWindow(street, {x: i * 1.5, y: 1.4, z: 0, width: 1, height: 1.4, angle: 0, lit: true, seed: i + 1}, palette());
  const field = windows.collectWindowShafts(street, windows.createWindowShaftField());
  assert.equal(field.count, 5);
  assert.equal(field.group.children.length, 1, 'one merged shaft mesh');
  let leftover = 0;
  street.traverse(o => { if (o.userData.windowShaft) leftover++; });
  assert.equal(leftover, 0, 'no per-window shaft meshes left behind');
});

test('the sky gradient runs from a dark indigo zenith to a marigold horizon', () => {
  const stops = sky.SKY_GRADIENT;
  assert.ok(stops.length >= 4);
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i].at > stops[i - 1].at, 'stops ascend');
  assert.equal(stops[0].at, 0);
  assert.equal(stops[stops.length - 1].at, 1);
  const zenith = new T.Color(stops[0].color), horizon = new T.Color(stops[stops.length - 2].color);
  assert.ok(zenith.b > zenith.r, 'indigo zenith');
  assert.ok(horizon.r > horizon.b, 'marigold horizon');
  assert.ok(sky.MOON_DISC.radius > 0);
  assert.ok(sky.SKY_TIERS.high.stars > sky.SKY_TIERS.low.stars);
});

test('the sky texture is a single shared allocation in sRGB', () => {
  const a = sky.skyGradientTexture(), b = sky.skyGradientTexture();
  assert.equal(a, b);
  assert.equal(a.colorSpace, T.SRGBColorSpace);
});

test('contact shadows are transparent, never depth-write, and never colliders', () => {
  const g = new T.Group();
  const decal = contact.addContactShadow(g, 0, 0, 1, .5);
  assert.equal(decal.material.transparent, true);
  assert.equal(decal.material.depthWrite, false);
  assert.ok(decal.position.y > 0 && decal.position.y <= .02);
  const hits = [];
  decal.raycast(new T.Raycaster(new T.Vector3(0, 1, 0), new T.Vector3(0, -1, 0)), hits);
  assert.equal(hits.length, 0);
});
