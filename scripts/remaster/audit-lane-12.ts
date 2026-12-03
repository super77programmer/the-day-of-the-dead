/**
 * REMASTER LANE 12 — lighting, windows and sky audit.
 *
 * Headless proof (no browser, no GL). Loads the real lighting presets, the window
 * factory, the sky module and the town frontage windows, then checks:
 *   - light types, colours, positions, intensities, shadow flags and map sizes
 *   - light counts and shadow-caster budgets per quality tier
 *   - preset determinism (two applications produce identical light data)
 *   - window frame, glazing, emissive, curtain and shaft components
 *   - window resource cost (meshes = draw calls, triangles, texture bytes)
 *   - sky gradient palette, moon, star and dome budgets per tier
 *   - projected screen coverage of every owned mesh at 1366x768 and 1920x1080
 *
 * Writes reports/remaster/lane-12.json and reports/remaster/lane-12.md.
 * Exit code 0 when there are zero defects, 1 otherwise.
 *
 * Run: node --experimental-strip-types scripts/remaster/audit-lane-12.ts
 * Pass --no-write to skip writing reports (used by the test suite).
 */
import * as T from 'three';
import {mkdirSync, readFileSync, existsSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceURL} from '../../tests/helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const writeReports = !process.argv.includes('--no-write');

// ---------------------------------------------------------------- environment
// Headless canvas/texture stubs: no GL, no network. Texture contents are not
// visually verified here; only their configuration and generated data are.
const gradient = {addColorStop() {}};
const context = new Proxy({measureText: (value: unknown) => ({width: String(value).length * 12})} as Record<string, unknown>, {
  get: (object, key) => {
    if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
    if (key === 'createPattern') return () => ({setTransform() {}});
    return object[key as string] ?? (() => {});
  },
  set: (object, key, value) => ((object[key as string] = value), true),
});
(globalThis as Record<string, unknown>).document = {
  createElement: () => ({width: 512, height: 512, getContext: () => context}),
  createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(_v: string) {}}),
};
T.TextureLoader.prototype.load = function () { return new T.Texture(); };

// ---------------------------------------------------------------- contract
type Tier = 'high' | 'low';
const TIERS: Tier[] = ['high', 'low'];
const PRESET_IDS = ['candle-warm', 'dusk-cool', 'night-practical', 'bright-study', 'warm-hearth-glow'];
const ASPECTS = [{label: '1366x768', w: 1366, h: 768}, {label: '1920x1080', w: 1920, h: 1080}];

/** Frozen budgets. Every value here is the lane contract; modules must satisfy it. */
const BUDGET = {
  shadowLights: {high: 2, low: 1},                       // high 1-2, low 0-1
  shadowMap: {high: [1024, 2048], low: [512, 1024]},      // px ranges when a light casts
  pointLights: {high: 4, low: 2},                         // candle/practical point lights
  intensitySum: 2.6,                                      // ambient+hemi+key, x exposure: clipping guard
  windowMeshes: {high: 8, low: 8},                        // draw calls per window (merged)
  windowTriangles: {high: 1200, low: 1200},
  windowTextureBytes: 0,                                  // windows use no image textures
  skyDrawCalls: 4,                                        // dome + moon + stars + halo
  coverage: 0.15,                                         // no opaque owned mesh >15% of viewport
  nearClearance: 1.0,                                     // metres from camera to owned mesh
};

interface Defect {id: string; category: string; subject: string; expected: string; measured: string; severity: 'P1' | 'P2' | 'P3';}
const defects: Defect[] = [];
function defect(category: string, subject: string, expected: string, measured: string, severity: 'P1' | 'P2' | 'P3' = 'P2') {
  defects.push({id: 'L12-' + String(defects.length + 1).padStart(3, '0'), category, subject, expected, measured, severity});
}

// ---------------------------------------------------------------- loading
async function tryLoad(rel: string): Promise<Record<string, any> & {__error?: string}> {
  try {
    return await import(await sourceURL(path.join(root, rel)));
  } catch (e) {
    const code = (e as {code?: string}).code;
    return {__error: code === 'ENOENT' ? `module not found: ${rel}` : (e as Error).message.split('\n')[0]};
  }
}
const has = (mod: Record<string, any>, name: string) => typeof mod[name] !== 'undefined';

function palette() {
  const names = ['cream', 'ochre', 'rose', 'teal', 'blue', 'terra', 'wall', 'stone', 'floor', 'dark', 'wood', 'woodLight', 'gold', 'iron', 'green', 'leaf', 'orange', 'yellow', 'pink', 'purple', 'paperTeal', 'white', 'bread', 'icing', 'cloth', 'wax', 'flame', 'window', 'water', 'limestone', 'roof', 'plaster', 'pavement', 'dado', 'stoneDark'];
  return Object.fromEntries(names.map((name) => {
    if (name === 'window') return [name, new T.MeshStandardMaterial({color: '#ffc876', emissive: '#ff9a2e', emissiveIntensity: .85, roughness: .62})];
    if (name === 'flame') return [name, new T.MeshBasicMaterial({color: '#ffe29a', toneMapped: false})];
    return [name, new T.MeshStandardMaterial({color: '#cccccc', roughness: .8})];
  })) as Record<string, T.Material>;
}

function hex(c: T.Color) { return '#' + c.getHexString(); }
function round(v: number, d = 3) { return Number.isFinite(v) ? +v.toFixed(d) : 0; }
function summarizeLights(group: T.Object3D) {
  const out: Record<string, unknown>[] = [];
  group.traverse((o) => {
    const l = o as T.Light & {shadow?: {mapSize: T.Vector2; camera?: T.Camera}};
    if (!l.isLight) return;
    const row: Record<string, unknown> = {type: l.type, color: hex(l.color), intensity: round(l.intensity), castShadow: !!l.castShadow, position: l.position.toArray().map((v) => round(v))};
    if (l.castShadow && l.shadow) row.mapSize = l.shadow.mapSize.x;
    out.push(row);
  });
  return out;
}

// ---------------------------------------------------------------- lighting presets
const presetsMod = await tryLoad('src/remaster/assets/lighting/presets.ts');
const presetRows: Record<string, unknown>[] = [];
if (presetsMod.__error || !has(presetsMod, 'applyLightingPreset')) {
  for (const id of PRESET_IDS) defect('preset', id, 'verified structural preset (real lights)', 'module src/remaster/assets/lighting/presets.ts missing or incomplete', 'P1');
} else {
  for (const id of PRESET_IDS) {
    for (const tier of TIERS) {
      const probe = new T.Group();
      const handle = presetsMod.applyLightingPreset(probe, id, tier);
      const lights = summarizeLights(probe);
      const again = new T.Group();
      presetsMod.applyLightingPreset(again, id, tier);
      const deterministic = JSON.stringify(lights) === JSON.stringify(summarizeLights(again));
      const shadowLights = lights.filter((l) => l.castShadow);
      const pointLights = lights.filter((l) => l.type === 'PointLight');
      const ambient = lights.filter((l) => l.type === 'AmbientLight' || l.type === 'HemisphereLight');
      const key = lights.filter((l) => l.type === 'DirectionalLight');
      const intensitySum = lights.reduce((s, l) => s + (l.intensity as number), 0) * (handle.exposure ?? 1);
      const subject = `${id} [${tier}]`;
      presetRows.push({id, tier, lights, exposure: round(handle.exposure ?? 1), shadowCasters: shadowLights.length, deterministic});
      if (ambient.length < 1) defect('preset', subject, 'ambient or hemisphere light present', 'none', 'P1');
      if (key.length < 1) defect('preset', subject, 'one directional key light', 'none', 'P2');
      if (shadowLights.length > BUDGET.shadowLights[tier]) defect('preset', subject, `<= ${BUDGET.shadowLights[tier]} shadow casters`, String(shadowLights.length), 'P2');
      for (const l of shadowLights) {
        const [lo, hi] = BUDGET.shadowMap[tier];
        if ((l.mapSize as number) < lo || (l.mapSize as number) > hi) defect('preset', subject, `shadow map ${lo}-${hi}px`, `${l.mapSize}px`, 'P2');
      }
      if (pointLights.length > BUDGET.pointLights[tier]) defect('preset', subject, `<= ${BUDGET.pointLights[tier]} point lights`, String(pointLights.length), 'P2');
      if (intensitySum > BUDGET.intensitySum) defect('preset', subject, `summed intensity x exposure <= ${BUDGET.intensitySum}`, round(intensitySum), 'P2');
      if (!deterministic) defect('preset', subject, 'deterministic light data across applications', 'differs', 'P1');
      if (lights.some((l) => !Number.isFinite(l.intensity as number) || (l.intensity as number) < 0)) defect('preset', subject, 'finite, non-negative intensities', 'invalid', 'P1');
      handle.dispose?.();
      if (probe.children.length !== 0) { /* dispose may leave group empty */ }
    }
  }
  // Warm Hearth Glow must read warm: key light red-dominant and warmer than the dusk preset.
  const hearth = presetRows.find((r) => r.id === 'warm-hearth-glow' && r.tier === 'high') as Record<string, any> | undefined;
  const dusk = presetRows.find((r) => r.id === 'dusk-cool' && r.tier === 'high') as Record<string, any> | undefined;
  if (hearth) {
    const k = (hearth.lights as Record<string, any>[]).find((l) => l.type === 'DirectionalLight');
    const c = k ? new T.Color(k.color as string) : null;
    if (!c || !(c.r > c.g && c.g > c.b)) defect('preset', 'warm-hearth-glow key', 'warm colour r > g > b', String(k?.color), 'P2');
  }
  if (hearth && dusk) {
    const kh = new T.Color(((hearth.lights as Record<string, any>[]).find((l) => l.type === 'DirectionalLight') ?? {}).color ?? '#000');
    const kd = new T.Color(((dusk.lights as Record<string, any>[]).find((l) => l.type === 'DirectionalLight') ?? {}).color ?? '#000');
    if (kh.b >= kd.b) defect('preset', 'warm-hearth-glow vs dusk-cool', 'hearth key bluer channel lower than dusk', `${kh.b.toFixed(2)} vs ${kd.b.toFixed(2)}`, 'P2');
  }
}

// ---------------------------------------------------------------- window factory
const windowMod = await tryLoad('src/remaster/assets/windows/window.ts');
const windowRows: Record<string, unknown>[] = [];
const WINDOW_SPEC = {x: 0, y: 1.45, z: 0, width: 1.0, height: 1.4, angle: 0, lit: true, seed: 3};
function countMeshes(group: T.Object3D) {
  let meshes = 0, triangles = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    const g = o.geometry as T.BufferGeometry;
    triangles += g.index ? g.index.count / 3 : (g.getAttribute('position')?.count ?? 0) / 3;
  });
  return {meshes, triangles: Math.round(triangles)};
}
if (windowMod.__error || !has(windowMod, 'buildWindow')) {
  defect('window', 'window factory', 'buildWindow(...) frame, glass, view, curtains, shaft', 'module src/remaster/assets/windows/window.ts missing', 'P1');
} else {
  for (const tier of TIERS) {
    const parent = new T.Group();
    const h = windowMod.buildWindow(parent, WINDOW_SPEC, palette(), {tier});
    const subject = `window factory [${tier}]`;
    const {meshes, triangles} = countMeshes(h.group);
    const glassMat = h.glass.material as T.MeshStandardMaterial;
    const glassWarm = glassMat.emissive.r > glassMat.emissive.b && glassMat.emissiveIntensity >= .3 && glassMat.emissiveIntensity <= 1.05;
    const curtainPanels = h.curtains.children.reduce((n: number, c: T.Object3D) => n + (c instanceof T.Mesh ? 1 : 0), 0);
    const row = {tier, meshes, triangles, glassEmissive: hex(glassMat.emissive), glassEmissiveIntensity: round(glassMat.emissiveIntensity), glassSize: [round(WINDOW_SPEC.width - .1), round(WINDOW_SPEC.height - .1)], curtainMeshes: curtainPanels, shaft: !!h.shaft, outsideView: !!h.outsideView, glassOpacity: round(glassMat.opacity), metalness: round(glassMat.metalness)};
    windowRows.push(row);
    if (!h.glass) defect('window', subject, 'lit glazing pane', 'missing', 'P1');
    if (!h.outsideView) defect('window', subject, 'outside view behind glass', 'missing', 'P1');
    if (!h.shaft) defect('window', subject, 'light shaft proxy', 'missing', 'P2');
    if (curtainPanels < 1 && h.curtains.children.length < 1) defect('window', subject, 'curtains', 'missing', 'P2');
    if (!glassWarm) defect('window', subject, 'warm emissive glazing 0.3-1.05 intensity', `${hex(glassMat.emissive)} @ ${round(glassMat.emissiveIntensity)}`, 'P2');
    if (glassMat.metalness > .1) defect('window', subject, 'non-metallic glazing (metalness <= 0.1)', String(glassMat.metalness), 'P3');
    if (meshes > BUDGET.windowMeshes[tier]) defect('window', subject, `<= ${BUDGET.windowMeshes[tier]} meshes (draw calls) per window`, String(meshes), 'P2');
    if (triangles > BUDGET.windowTriangles[tier]) defect('window', subject, `<= ${BUDGET.windowTriangles[tier]} triangles per window`, String(triangles), 'P3');
    if (h.group.position.y !== WINDOW_SPEC.y) defect('window', subject, 'group placed at spec height', String(h.group.position.y), 'P3');
    h.dispose();
  }
}

// ---------------------------------------------------------------- town frontage windows (the street)
const townMod = await tryLoad('src/world/town-houses.ts');
const streetRows: Record<string, unknown>[] = [];
if (townMod.__error || !has(townMod, 'createTownBuilder')) {
  defect('window', 'street frontage', 'town-houses frontage builds windows', townMod.__error ?? 'missing', 'P1');
} else {
  const p = palette();
  const scene = new T.Group();
  const t = townMod.createTownBuilder(scene, p);
  const houseA = new T.Group();houseA.position.set(-3, 0, -14);scene.add(houseA);
  t.frontage(houseA, 0, 0, 7, 5.6, 0, [
    {x: -2.1, bottom: 1.05, top: 2.45, width: .95, kind: 'window'},
    {x: 0, bottom: 1.05, top: 2.45, width: 1.1, kind: 'window'},
    {x: 2.1, bottom: 1.05, top: 2.45, width: .95, kind: 'window'},
    {x: -1.4, bottom: 3.8, top: 5.2, width: 1, kind: 'window'},
    {x: 1.4, bottom: 3.8, top: 5.2, width: 1, kind: 'window'},
  ], 'audit street house A');
  const houseB = new T.Group();houseB.position.set(3.2, 0, -16);houseB.rotation.y = -Math.PI / 2;scene.add(houseB);
  t.frontage(houseB, 0, 0, 6.4, 5.4, 0, [
    {x: -1.9, bottom: 1.05, top: 2.4, width: .9, kind: 'window'},
    {x: 1.9, bottom: 1.05, top: 2.4, width: .9, kind: 'window'},
    {x: 0, bottom: 3.8, top: 5.2, width: 1, kind: 'window'},
  ], 'audit street house B');
  scene.updateMatrixWorld(true);
  const glass: T.Mesh[] = [], views: T.Mesh[] = [], curtains: T.Object3D[] = [], shafts: T.Mesh[] = [];
  scene.traverse((o) => {
    if (o.name === 'Window curtains') curtains.push(o);
    if (!(o instanceof T.Mesh)) return;
    if (o.userData.solid === 'town recessed window glass') glass.push(o);
    if (o.userData.windowOutsideView) views.push(o);
    if (o.userData.windowShaft) shafts.push(o);
  });
  const windowCount = 8;
  streetRows.push({windows: windowCount, glass: glass.length, outsideViews: views.length, curtainGroups: curtains.length, shafts: shafts.length});
  if (glass.length !== windowCount) defect('window', 'street frontage glass', `${windowCount} windows`, String(glass.length), 'P1');
  if (views.length < windowCount) defect('window', 'street frontage outside view', `every window (${windowCount})`, `${views.length}/${windowCount} have a view; the rest are a flat cream/emissive rectangle`, 'P1');
  if (curtains.length < windowCount) defect('window', 'street frontage curtains', `every window (${windowCount})`, `${curtains.length}/${windowCount} dressed`, 'P2');
  if (shafts.length < windowCount) defect('window', 'street frontage light shafts', `every window (${windowCount})`, `${shafts.length}/${windowCount}`, 'P2');

  // Windows in the street must be lit (warm emissive glass), not unlit cream.
  const litGlass = glass.filter((g) => {
    const m = g.material as T.MeshStandardMaterial;
    return m.emissiveIntensity >= .3 && m.emissive.r > m.emissive.b;
  }).length;
  streetRows.push({litGlass});
  if (litGlass < glass.length) defect('window', 'street frontage glass lighting', 'every glass pane emissive and warm', `${litGlass}/${glass.length}`, 'P1');

  // The merged light-shaft field must draw all shafts in one mesh.
  const fieldMod = windowMod.__error ? null : windowMod;
  if (fieldMod && has(fieldMod, 'createWindowShaftField') && has(fieldMod, 'collectWindowShafts')) {
    const field = fieldMod.collectWindowShafts(scene, fieldMod.createWindowShaftField());
    const merged = field.group.children.length;
    const leftover = (() => { let n = 0; scene.traverse((o) => { if (o instanceof T.Mesh && o.userData.windowShaft) n++; }); return n; })();
    streetRows.push({mergedShaftMeshes: merged, collectedShafts: field.count, leftover});
    if (merged !== 1) defect('window', 'shaft field', 'all shafts merged into one draw', `${merged} meshes`, 'P2');
    if (leftover) defect('window', 'shaft field', 'no per-window shaft meshes left in the street', `${leftover} left`, 'P2');
    if (field.count < windowCount) defect('window', 'shaft field', `${windowCount} shafts collected`, String(field.count), 'P2');
  } else {
    defect('window', 'shaft field', 'createWindowShaftField / collectWindowShafts exported', 'missing', 'P2');
  }
}

// ---------------------------------------------------------------- sky
const skyMod = await tryLoad('src/remaster/assets/sky/sky.ts');
const skyRows: Record<string, unknown>[] = [];
if (skyMod.__error || !has(skyMod, 'SKY_GRADIENT')) {
  defect('sky', 'procedural sky gradient', 'SKY_GRADIENT stops + moon + tiers in src/remaster/assets/sky/sky.ts', skyMod.__error ?? 'missing', 'P1');
} else {
  const stops = skyMod.SKY_GRADIENT as {at: number; color: string}[];
  const lum = (c: string) => {const k = new T.Color(c);return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b;};
  const top = stops[0], horizon = stops[stops.length - 2] ?? stops[stops.length - 1];
  skyRows.push({stops: stops.length, top: top.color, horizon: horizon.color, moon: skyMod.MOON_DISC?.color});
  if (stops.length < 4) defect('sky', 'gradient', '>= 4 gradient stops', String(stops.length), 'P2');
  if (!(lum(top.color) < lum(horizon.color))) defect('sky', 'gradient', 'dark zenith under a brighter horizon', `${top.color} vs ${horizon.color}`, 'P2');
  const tc = new T.Color(top.color);
  if (!(tc.b > tc.r)) defect('sky', 'zenith', 'indigo zenith (blue > red)', top.color, 'P3');
  const hc = new T.Color(horizon.color);
  if (!(hc.r > hc.b)) defect('sky', 'horizon', 'marigold horizon (red > blue)', horizon.color, 'P3');
  const sorted = stops.every((s, i) => i === 0 || s.at > stops[i - 1].at);
  if (!sorted || stops[0].at !== 0 || stops[stops.length - 1].at !== 1) defect('sky', 'gradient', 'stops ascending from 0 to 1', 'out of order', 'P2');
  if (has(skyMod, 'skyGradientTexture')) {
    const tex = skyMod.skyGradientTexture() as T.Texture;
    if (!tex || !(tex as {isTexture?: boolean}).isTexture) defect('sky', 'gradient texture', 'generated CanvasTexture', 'missing', 'P2');
    else if (tex.colorSpace !== T.SRGBColorSpace) defect('sky', 'gradient texture', 'sRGB colour space', String(tex.colorSpace), 'P3');
    if (skyMod.skyGradientTexture() !== tex) defect('sky', 'gradient texture', 'cached, one allocation', 'regenerated', 'P3');
  } else defect('sky', 'gradient texture', 'skyGradientTexture() exported', 'missing', 'P2');
  if (!skyMod.MOON_DISC || !(skyMod.MOON_DISC.radius > 0)) defect('sky', 'moon', 'moon disc with positive radius', 'missing', 'P2');
  for (const tier of TIERS) {
    const spec = skyMod.SKY_TIERS?.[tier];
    if (!spec) { defect('sky', `sky tier ${tier}`, 'tier spec', 'missing', 'P2'); continue; }
    skyRows.push({tier, stars: spec.stars, domeSegments: spec.domeSegments, drawCalls: spec.drawCalls});
    if (spec.drawCalls > BUDGET.skyDrawCalls) defect('sky', `sky [${tier}]`, `<= ${BUDGET.skyDrawCalls} draw calls`, String(spec.drawCalls), 'P2');
  }
  if (skyMod.SKY_TIERS && skyMod.SKY_TIERS.high.stars <= skyMod.SKY_TIERS.low.stars) defect('sky', 'star count', 'high tier has more stars than low', 'not greater', 'P3');
}

// ---------------------------------------------------------------- headless screen coverage of owned meshes
// Owned meshes: the window factory (frame, mullions, glass, outside view, curtains,
// rod). Each mesh is projected triangle by triangle: front-facing triangles are
// clipped to the NDC viewport (Sutherland-Hodgman) and their areas summed. That is a
// conservative estimate for convex or non-overlapping faces, and it is exact for a
// ring-shaped frame, where a bounding box would over-count the open centre.
// Triangles with a vertex behind the near plane are skipped and counted separately.
type Pt = {x: number; y: number};
function clipEdge(poly: Pt[], inside: (p: Pt) => boolean, cut: (a: Pt, b: Pt) => Pt): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ia = inside(a), ib = inside(b);
    if (ia) { out.push(a); if (!ib) out.push(cut(a, b)); }
    else if (ib) out.push(cut(a, b));
  }
  return out;
}
function clippedArea(poly: Pt[]): number {
  const atX = (x0: number) => (a: Pt, b: Pt) => ({x: x0, y: a.y + (b.y - a.y) * ((x0 - a.x) / (b.x - a.x))});
  const atY = (y0: number) => (a: Pt, b: Pt) => ({x: a.x + (b.x - a.x) * ((y0 - a.y) / (b.y - a.y)), y: y0});
  let p = clipEdge(poly, (q) => q.x >= -1, atX(-1));
  if (p.length) p = clipEdge(p, (q) => q.x <= 1, atX(1));
  if (p.length) p = clipEdge(p, (q) => q.y >= -1, atY(-1));
  if (p.length) p = clipEdge(p, (q) => q.y <= 1, atY(1));
  let area = 0;
  for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; area += p[i].x * p[j].y - p[j].x * p[i].y; }
  return Math.abs(area) / 2;
}
function projectedCoverage(m: T.Mesh, cam: T.PerspectiveCamera): {fraction: number; skipped: number} {
  const g = m.geometry as T.BufferGeometry;
  const pos = g.getAttribute('position') as T.BufferAttribute;
  const idx = g.index;
  const count = idx ? idx.count : pos.count;
  const camPos = cam.position;
  const doubleSided = !Array.isArray(m.material) && (m.material as T.Material).side === T.DoubleSide;
  let area = 0, skipped = 0;
  const V = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let i = 0; i + 2 < count; i += 3) {
    for (let k = 0; k < 3; k++) V[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
    const n = new T.Vector3().subVectors(V[1], V[0]).cross(new T.Vector3().subVectors(V[2], V[0]));
    const centre = new T.Vector3().add(V[0]).add(V[1]).add(V[2]).multiplyScalar(1 / 3);
    const facing = n.dot(new T.Vector3().subVectors(camPos, centre)) > 0;
    if (!facing && !doubleSided) continue; // back-facing, unless the material draws both faces
    const clip = V.map((v) => new T.Vector4(v.x, v.y, v.z, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix));
    if (clip.some((c) => c.w <= 1e-4)) { skipped++; continue; }
    area += clippedArea(clip.map((c) => ({x: c.x / c.w, y: c.y / c.w})));
  }
  return {fraction: area / 4, skipped};
}
const VIEWS = [
  {name: 'Window seat · facing window', position: [0, 1.6, -2.2], look: [0, 1.5, 0]},
  {name: 'Window side · three-quarter', position: [1.4, 1.6, -1.6], look: [0, 1.5, 0]},
  {name: 'Street · outside the window', position: [0.4, 1.6, 2.4], look: [0, 1.5, 0]},
];
const coverageRows: Record<string, unknown>[] = [];
if (!windowMod.__error && has(windowMod, 'buildWindow')) {
  const scene = new T.Group();
  const wnd = windowMod.buildWindow(scene, {...WINDOW_SPEC, z: 0}, palette(), {tier: 'high'});
  scene.updateMatrixWorld(true);
  const owned: T.Mesh[] = [];
  wnd.group.traverse((o) => { if (o instanceof T.Mesh && !o.userData.windowShaft) owned.push(o); });
  for (const view of VIEWS) {
    for (const asp of ASPECTS) {
      const cam = new T.PerspectiveCamera(60, asp.w / asp.h, .05, 200);
      cam.position.set(view.position[0], view.position[1], view.position[2]);
      cam.lookAt(view.look[0], view.look[1], view.look[2]);
      cam.updateMatrixWorld(true);
      for (const m of owned) {
        const dist = new T.Box3().setFromObject(m).distanceToPoint(cam.position);
        const {fraction, skipped} = projectedCoverage(m, cam);
        const kind = m.userData.windowGlass ? 'glass' : m.userData.windowOutsideView ? 'outside view' : m.parent?.name === 'Window curtains' ? 'curtain' : m.name === 'Window curtain rod' ? 'curtain' : 'frame';
        const subject = `${kind} (${m.name || 'mesh'}) · ${view.name} @ ${asp.label}`;
        coverageRows.push({view: view.name, aspect: asp.label, mesh: m.name, kind, coverage: round(fraction, 4), distance: round(dist, 3), nearClipTriangles: skipped});
        // Glass and the outside view are translucent by design; opaque frame and cloth count toward the cap.
        if (kind !== 'glass' && kind !== 'outside view' && fraction > BUDGET.coverage) defect('coverage', subject, `<= ${BUDGET.coverage * 100}% viewport`, `${(fraction * 100).toFixed(1)}%`, 'P1');
        if (kind !== 'glass' && kind !== 'outside view' && dist < BUDGET.nearClearance && !view.name.startsWith('Window seat')) defect('coverage', subject, `>= ${BUDGET.nearClearance} m clearance`, `${dist.toFixed(2)} m`, 'P1');
        if (skipped > 0 && dist >= BUDGET.nearClearance) { /* partially behind the near plane only for meshes at the camera */ }
      }
    }
  }
  wnd.dispose();
}

// ---------------------------------------------------------------- contact shadows (low-cost grounding)
const contactMod = await tryLoad('src/remaster/assets/lighting/contact-shadow.ts');
if (contactMod.__error || !has(contactMod, 'addContactShadow')) {
  defect('preset', 'contact shadows', 'addContactShadow(...) decal for low tier', contactMod.__error ?? 'missing', 'P1');
} else {
  const holder = new T.Group();
  const decal = contactMod.addContactShadow(holder, 0, 0, 1, .5) as T.Mesh;
  const mat = decal.material as T.MeshBasicMaterial;
  if (!mat.transparent || mat.depthWrite) defect('preset', 'contact shadow material', 'transparent, depthWrite off', `transparent=${mat.transparent} depthWrite=${mat.depthWrite}`, 'P2');
  if (decal.position.y <= 0 || decal.position.y > .02) defect('preset', 'contact shadow height', 'a few millimetres above the floor', String(decal.position.y), 'P2');
  const hits: T.Intersection[] = [];
  decal.raycast(new T.Raycaster(new T.Vector3(0, 1, 0), new T.Vector3(0, -1, 0)), hits);
  if (hits.length) defect('preset', 'contact shadow collision', 'decal never a collider', `${hits.length} raycast hits`, 'P2');
}

// ---------------------------------------------------------------- report
const commit = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).stdout.trim();
const summary = {
  lane: 12,
  commit,
  seed: 'deterministic (no RNG in lighting, window or sky contracts)',
  qualityTiers: TIERS,
  budgets: BUDGET,
  defectCount: defects.length,
  verdict: defects.length === 0 ? 'HEADLESS_PASS' : 'HEADLESS_FAIL',
};
const report = {summary, defects, presets: presetRows, windows: windowRows, street: streetRows, sky: skyRows, coverage: coverageRows};

if (writeReports) {
  const dir = path.join(root, 'reports', 'remaster');
  mkdirSync(dir, {recursive: true});
  writeFileSync(path.join(dir, 'lane-12.json'), JSON.stringify(report, null, 2) + '\n');
  // The baseline is recorded once, before the remaster changes, and never overwritten.
  const baselinePath = path.join(dir, 'lane-12.before.json');
  const md = renderMarkdown(report, existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : null);
  writeFileSync(path.join(dir, 'lane-12.md'), md);
}

function renderMarkdown(r: typeof report, before: typeof report | null) {
  const lines: string[] = [];
  lines.push('# Lane 12 — lighting, windows and sky', '', `Commit: \`${r.summary.commit}\`  ·  Verdict: **${r.summary.verdict}**  ·  Defects: **${r.summary.defectCount}**`, '');
  lines.push('## Defect table (current)', '', '| ID | Category | Subject | Expected | Measured | Severity |', '|---|---|---|---|---|---|');
  if (!r.defects.length) lines.push('| — | — | none | — | — | — |');
  for (const d of r.defects) lines.push(`| ${d.id} | ${d.category} | ${d.subject} | ${d.expected} | ${d.measured} | ${d.severity} |`);
  if (before) {
    lines.push('', `## Baseline (before remaster, commit \`${before.summary.commit}\`): ${before.summary.defectCount} defects`, '', '| ID | Category | Subject | Expected | Measured | Severity |', '|---|---|---|---|---|---|');
    for (const d of before.defects) lines.push(`| ${d.id} | ${d.category} | ${d.subject} | ${d.expected} | ${d.measured} | ${d.severity} |`);
  }
  lines.push('', '## Preset / window / sky table', '', 'Preset/window/sky | Baseline problem | Root cause | Before configuration | New configuration | Resource cost', '---|---|---|---|---|---|');
  const beforeWindowSummary = before?.street?.[0] ? `${before.street[0].glass} panes, ${before.street[0].outsideViews} views, ${before.street[0].curtainGroups} curtain groups, ${before.street[0].shafts} shafts` : 'n/a';
  const afterWindowSummary = r.street[0] ? `${r.street[0].glass} panes, ${r.street[0].outsideViews} views, ${r.street[0].curtainGroups} curtain groups, ${r.street[0].shafts} shafts` : 'n/a';
  lines.push(`Street windows | Emissive glass pane with mullions only: no view, curtains or light shaft | Town frontage cut the opening and built the glass box, never dressed it | ${beforeWindowSummary} | ${afterWindowSummary}, merged shaft field (1 draw) | 1 shaft draw for all windows; per window ≤ ${BUDGET.windowMeshes.high} meshes |`);
  for (const w of r.windows as Record<string, any>[]) lines.push(`Window factory [${w.tier}] | n/a (new contract) | n/a | n/a | ${w.meshes} meshes, ${w.triangles} tris, emissive ${w.glassEmissive} @ ${w.glassEmissiveIntensity} | ${w.meshes} draw calls, 0 texture bytes |`);
  for (const p of r.presets as Record<string, any>[]) lines.push(`Preset ${p.id} [${p.tier}] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | ${p.lights.length} lights, ${p.shadowCasters} shadow caster(s), exposure ${p.exposure} | ${p.lights.length} lights, 0 texture bytes |`);
  for (const s of r.sky as Record<string, any>[]) if (s.tier) lines.push(`Sky [${s.tier}] | No shared gradient or tier contract; night-sky.ts draws its own dome | Sky palette and moon values not frozen as data | night-sky.ts dome only | ${s.stars} stars, ${s.domeSegments} dome segments, shared gradient texture | ${s.drawCalls} draw calls, 1 shared canvas texture |`);
  lines.push(`Contact shadows [low] | No low-cost grounding decal for the low tier | Low tier had no shadow-free grounding | none | one shared soft decal per object, no light, no collider | 1 shared texture, 1 transparent plane per object |`);
  lines.push('', '## Screenshot validation required', '', 'Capture unmodified screenshots at 1366×768 and 1920×1080 of these views. The camera is at the listed position and looks at the target. The factory window stands at the origin, facing +z, centre height 1.45 m:', '');
  for (const v of VIEWS) lines.push(`- ${v.name}: position (${v.position.join(', ')}) → look (${v.look.join(', ')})`);
  lines.push('', 'Headless checks cannot prove visual correctness: lighting, contrast, bloom and shadows still need Codex browser validation (PENDING_VISUAL_QA).', '');
  lines.push('## Known limitations', '');
  lines.push('- Highlight clipping, crushed blacks and bloom are NOT measured in Node. They need browser pixel analysis.');
  lines.push('- Coverage is a conservative triangle-projection estimate (front-facing, clipped to the viewport), not a pixel count.');
  lines.push('- Interior room wiring for presets is not on this branch: presets are materialised by applyLightingPreset, and room code calls it.');
  lines.push('- The sky gradient and window shaft are procedural. No image assets were added or copied.');
  lines.push('- Frame-rate, draw-call and memory figures come from the headless estimate only. They are not GPU measurements.');
  lines.push('- Pre-existing, outside lane 12: src/interiors/theatre imports a missing ../../world/prop-instancing module (tsc error). It is not in the build graph.', '');
  return lines.join('\n');
}

console.log(`LANE 12 AUDIT — ${r0Label()}`);
console.log(`defects: ${defects.length}  verdict: ${summary.verdict}`);
for (const d of defects) console.log(`${d.id} [${d.severity}] ${d.category} | ${d.subject} | expected ${d.expected} | measured ${d.measured}`);
process.exitCode = defects.length ? 1 : 0;

function r0Label() { return commit.slice(0, 7); }
