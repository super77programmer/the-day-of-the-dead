// Lane 05 remaster audit. Headless: no GL, no DOM beyond a canvas stub.
//
//   node --experimental-strip-types scripts/remaster/audit-lane-05.ts          # AFTER: Rooms 13-15, both tiers
//   node --experimental-strip-types scripts/remaster/audit-lane-05.ts --before # BEFORE: current home builders
//
// Prints a defect table and writes reports/remaster/lane-05.{json,md}. Exits 1 on any defect.
import {writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from '../../tests/helpers/source-loader.mjs';
import {journeyPose} from '../../src/world/journey.mjs';
import type {AuditScene, AuditView, RoomResult, Defect, V3} from '../../src/remaster/rooms/13-15/audit-metrics.ts';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const before = process.argv.includes('--before');

// Canvas stub: the home builders paint procedural textures with a 2D context. Geometry and metadata are what is audited.
function installCanvasStub() {
  const ctx: any = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') return () => ({addColorStop() {}});
      if (prop === 'measureText') return () => ({width: 0});
      if (prop === 'getImageData') return () => ({data: new Uint8ClampedArray(4)});
      return () => ctx;
    },
    set() {
      return true;
    },
  });
  const makeCanvas = () => ({width: 0, height: 0, getContext: () => ctx});
  (globalThis as any).document = {createElement: makeCanvas};
  (globalThis as any).window ??= {};
  (globalThis as any).window.matchMedia ??= () => ({matches: false, addEventListener() {}, removeEventListener() {}});
}

async function load(rel: string): Promise<any> {
  return import(await sourceURL(path.join(repo, rel)));
}

function localFootprint(root: T.Object3D, at: V3, radius = 7) {
  root.updateMatrixWorld(true);
  const fp = {minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity};
  root.traverse(o => {
    if (!(o as T.Mesh).isMesh) return;
    const b = new T.Box3().setFromObject(o);
    if (b.isEmpty()) return;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    if (Math.hypot(cx - at[0], cz - at[2]) > radius) return;
    fp.minX = Math.min(fp.minX, b.min.x);
    fp.maxX = Math.max(fp.maxX, b.max.x);
    fp.minZ = Math.min(fp.minZ, b.min.z);
    fp.maxZ = Math.max(fp.maxZ, b.max.z);
  });
  return fp;
}

async function beforeScenes(): Promise<AuditScene[]> {
  installCanvasStub();
  // Image textures are not decoded headlessly; the audit reads only whether a material has a map.
  (T.TextureLoader.prototype as any).load = function () {
    return new T.Texture();
  };
  const {createPalette} = await load('src/world/materials.ts');
  const family = await load('src/world/family-home.ts');
  const upper = await load('src/world/upper-home.ts');
  const palette = createPalette();
  const pose = (p: number) => {
    const r = journeyPose(p);
    return {position: r.position as V3, target: r.target as V3, fov: r.fov as number};
  };
  const scenes: AuditScene[] = [];
  const build = (label: string, fn: (s: T.Group, d: T.Group, p: any) => void, views: AuditView[]) => {
    const staticRoot = new T.Group(), dynamic = new T.Group();
    staticRoot.add(dynamic);
    fn(staticRoot, dynamic, palette);
    const v = views[0];
    const fp = localFootprint(staticRoot, v.position);
    scenes.push({id: label, label, tier: 'current', root: staticRoot, footprint: fp, views});
  };
  const fam = pose(0.54), over = pose(0.674), play = pose(0.64);
  build('BEFORE family-home', family.buildFamilyHome, [{id: 'family', room: 'Family dining (BEFORE)', position: fam.position, target: fam.target, fov: fam.fov, stop: 'family'}]);
  build('BEFORE upper-home', upper.buildUpperHome, [
    {id: 'overlook', room: 'Bedroom & lounge (BEFORE)', position: over.position, target: over.target, fov: over.fov, stop: 'overlook'},
    {id: 'playroom', room: 'Playroom (BEFORE)', position: play.position, target: play.target, fov: play.fov, stop: 'playroom'},
  ]);
  return scenes;
}

async function afterScenes(): Promise<AuditScene[]> {
  const {roomScene} = await load('src/remaster/rooms/13-15/scenes.ts');
  const builders = [
    (await load('src/remaster/rooms/13-15/family-room.ts')).buildFamilyRoom,
    (await load('src/remaster/rooms/13-15/bedroom.ts')).buildBedroom,
    (await load('src/remaster/rooms/13-15/playroom.ts')).buildPlayroom,
  ];
  const scenes: AuditScene[] = [];
  for (const build of builders) for (const tier of ['high', 'low'] as const) scenes.push(roomScene(build(tier), tier));
  return scenes;
}

function table(rows: string[][]): string {
  const widths = rows[0].map((_, i) => Math.min(60, Math.max(...rows.map(r => (r[i] ?? '').length))));
  return rows.map(r => r.map((c, i) => (c ?? '').padEnd(widths[i]).slice(0, widths[i])).join(' | ')).join('\n');
}

async function main() {
  const m = await load('src/remaster/rooms/13-15/audit-metrics.ts');
  const scenes = before ? await beforeScenes() : await afterScenes();
  const results: RoomResult[] = [];
  for (const s of scenes) {
    const t0 = Date.now();
    const r = m.auditScene(s);
    results.push(r);
    console.log(`${s.label}: ${r.meshes} meshes, ${r.objects} objects, ${r.props} props (${r.propsPerM2.toFixed(2)}/m²), ${r.defects.length} defects [${Date.now() - t0} ms]`);
  }
  const defects: Defect[] = results.flatMap(r => r.defects);
  const label = before ? 'BEFORE' : 'AFTER';
  // Printed table groups repeats (same room, view, viewport and rule) with a count; the report files list every defect.
  const groups = new Map<string, {d: Defect; n: number}>();
  for (const d of defects) {
    const key = [d.room, d.view, d.viewport, d.rule].join('\u0001');
    const g = groups.get(key);
    if (g) g.n++;
    else groups.set(key, {d, n: 1});
  }
  const rows: string[][] = [['Room', 'View', 'Viewport', 'Rule', 'Count', 'Sample object', 'Sample detail'], ...[...groups.values()].map(({d, n}) => [d.room, d.view, d.viewport, d.rule, String(n), d.object, d.detail])];
  console.log(`\n${label} defect table (${defects.length} defects, ${groups.size} rule groups)`);
  console.log(defects.length ? table(rows) : '(none)');

  const cameraOf = new Map(scenes.flatMap(s => s.views.map(v => [v.id, v] as const)));
  const summary = results.map(r => ({
    room: r.label, tier: r.tier, meshes: r.meshes, objects: r.objects, props: r.props, propsPerM2: +r.propsPerM2.toFixed(2),
    characters: r.characters, windows: r.windows, texturedArch: r.texturedArch, untexturedArch: r.untexturedArch,
    untexturedProps: r.untexturedProps, shadowLights: r.shadowLights, pointLights: r.pointLights,
    contact: `${r.contactObjects}/${r.contactRequired}`, defects: r.defects.length,
    views: r.views.map(v => ({view: v.view, camera: cameraOf.get(v.view), viewport: v.viewport, flatCoverage: +(v.flatCoverage * 100).toFixed(1), maxCoverage: +(v.coverageMax * 100).toFixed(1), maxCoverageObject: v.coverageObject, nearestMetres: +v.nearestMetres.toFixed(2), nearestObject: v.nearestObject, visibleObjects: v.visibleObjects})),
  }));
  const dir = path.join(repo, 'reports/remaster');
  await mkdir(dir, {recursive: true});
  const name = before ? 'lane-05.before' : 'lane-05.after';
  await writeFile(path.join(dir, `${name}.json`), JSON.stringify({mode: label, defects: defects.length, rooms: summary, defectList: defects}, null, 2) + '\n');
  const md = [`# Lane 05 remaster audit (${label})`, '', `Total defects: **${defects.length}**`, '', '| Room | View | Viewport | Rule | Object | Detail |', '| --- | --- | --- | --- | --- | --- |', ...defects.map(d => `| ${d.room} | ${d.view} | ${d.viewport} | ${d.rule} | ${d.object} | ${d.detail} |`), ''];
  await writeFile(path.join(dir, `${name}.md`), md.join('\n'));
  if (defects.length) {
    console.error(`\n${label}: ${defects.length} defect(s)`);
    process.exitCode = 1;
  } else console.log(`\n${label}: 0 defects`);
}

await main();
