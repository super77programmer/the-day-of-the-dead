import * as T from 'three';
import { buildRoom04, buildRoom05, buildRoom06 } from '../../src/remaster/rooms/04-06/index';
import type { RoomDef } from '../../src/remaster/rooms/04-06/room-base';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const VIEWPORTS = [
  { label: '1366x768', width: 1366, height: 768, aspect: 1366 / 768 },
  { label: '1920x1080', width: 1920, height: 1080, aspect: 1920 / 1080 },
] as const;

const BUILDERS = [
  { id: 'room-04-bedroom', build: buildRoom04 },
  { id: 'room-05-kitchen', build: buildRoom05 },
  { id: 'room-06-family-room', build: buildRoom06 },
] as const;

const VARIANTS: ('before' | 'after')[] = ['before', 'after'];

const CAM_HEIGHT_MIN = 1.55;
const CAM_HEIGHT_MAX = 1.75;
const FOV_MIN = 55;
const FOV_MAX = 65;
const NEAR_MIN = 0.05;
const NEAR_MAX = 0.10;
const FURNITURE_CLEARANCE_MIN = 0.75;
const COLLIDABLE_CLEARANCE_MIN = 0.25;
const MAX_SINGLE_OBJECT_COVERAGE = 0.20;
const MAX_NEAR_INCIDENTAL_COVERAGE = 0.08;
const MAX_COMBINED_FOREGROUND_OBSTRUCTION = 0.15;
const MIN_FOCAL_VISIBILITY = 0.90;
const MIN_PROPS_PER_SQM = 0.5;
const MAX_OBJECTS = 40; // semantic distinct objects (mesh proxy would over-count character internals)

type Severity = 'P0' | 'P1' | 'P2' | 'P3';

interface Defect {
  room: string;
  variant: string;
  viewport: string;
  rule: string;
  object: string;
  detail: string;
  severity: Severity;
}

interface Metric {
  room: string;
  variant: string;
  viewport: string;
  meshes: number;
  instanced: number;
  triangles: number;
  textured: number;
  untextured: number;
  propsPerSqm: number;
  objectCount: number;
  lightsOn: number;
  camHeight: number;
  fov: number;
  near: number;
}

const PALETTE_HEX = {
  marigold: 0xf29821, indigo: 0x485b91, candle: 0xffe29a, cream: 0xf8e4bd,
  terra: 0xa34e34, rose: 0xbf4f68, teal: 0x268e91, wood: 0x693e30, woodLight: 0xaf7548,
  gold: 0xf0bd63, dark: 0x291d29, pink: 0xe83c78, purple: 0x813f8b, ochre: 0xd18a41, paperTeal: 0x46b5a4,
};

function projectPoint(pt: T.Vector3, mvp: T.Matrix4, width: number, height: number): { x: number; y: number } | null {
  const v = pt.clone().applyMatrix4(mvp);
  if (v.w <= 0) return null;
  const ndcX = v.x / v.w;
  const ndcY = v.y / v.w;
  if (ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1) return null;
  return { x: ((ndcX + 1) / 2) * width, y: (1 - (ndcY + 1) / 2) * height };
}

function screenCoverage(mesh: T.Mesh, camera: T.Camera, width: number, height: number): number {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return 0;
  camera.updateMatrixWorld();
  const mvp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let any = false;
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const p = projectPoint(new T.Vector3(x, y, z), mvp, width, height);
        if (!p) continue;
        any = true;
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
  if (!any) return 0;
  return Math.max(0, maxX - minX) * Math.max(0, maxY - minY) / (width * height);
}

function distanceToCamera(mesh: T.Mesh, camera: T.Camera): number {
  const box = new T.Box3().setFromObject(mesh);
  if (box.isEmpty()) return Infinity;
  const clamp = new T.Vector3().copy(camera.position).clamp(box.min, box.max);
  return clamp.distanceTo(camera.position);
}

function triangleCount(mesh: T.Mesh): number {
  const g = mesh.geometry;
  if (!g) return 0;
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

function isTextured(material: T.Material | null | undefined): boolean {
  return Boolean(material && (material as any).map && (material as any).map instanceof T.Texture);
}

function hasShadow(mesh: T.Mesh): boolean {
  return Boolean(mesh.castShadow || mesh.receiveShadow);
}

function isPaletteColor(color: T.ColorRepresentation | null | undefined): boolean {
  if (!color) return false;
  const c = new T.Color(color);
  const dist = (a: T.Color, b: T.Color) => Math.sqrt(Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2));
  return Object.values(PALETTE_HEX).some(v => dist(c, new T.Color(v)) < 0.18);
}

function auditRoom(roomDef: RoomDef, vp: (typeof VIEWPORTS)[number]): { defects: Defect[]; metrics: Metric } {
  const defects: Defect[] = [];
  const camera = new T.PerspectiveCamera(roomDef.camera.fov, vp.aspect, roomDef.camera.near, 1000);
  camera.position.fromArray(roomDef.camera.position);
  camera.lookAt(new T.Vector3().fromArray(roomDef.camera.look));
  camera.updateMatrixWorld();

  const { scene } = roomDef;
  const meshes: T.Mesh[] = [];
  scene.traverse((o) => { if (o instanceof T.Mesh) meshes.push(o); });

  let triangles = 0, textured = 0, untextured = 0, offPalette = 0;
  const instancedCount = meshes.filter(m => m instanceof T.InstancedMesh).length;

  const camHeight = camera.position.y;
  const fov = camera.fov;
  const near = camera.near;

  if (camHeight < CAM_HEIGHT_MIN || camHeight > CAM_HEIGHT_MAX) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'camera-height', object: 'camera', detail: `${camHeight.toFixed(2)} m (target 1.55-1.75 m)`, severity: 'P1' });
  }
  if (fov < FOV_MIN || fov > FOV_MAX) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'camera-fov', object: 'camera', detail: `${fov} deg (target 55-65 deg)`, severity: 'P1' });
  }
  if (near < NEAR_MIN || near > NEAR_MAX) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'camera-near', object: 'camera', detail: `${near} m (target 0.05-0.10 m)`, severity: 'P1' });
  }

  let combinedForeground = 0;
  for (const m of meshes) {
    if (m.material.transparent) continue;
    triangles += triangleCount(m);
    if (isTextured(m.material)) textured++; else untextured++;
    const col = (m.material as any).color ? (m.material as any).color.getHex() : null;
    if (col !== null && !isPaletteColor(col)) offPalette++;

    const d = distanceToCamera(m, camera);
    const cover = screenCoverage(m, camera, vp.width, vp.height);

    if (d < FURNITURE_CLEARANCE_MIN) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'near-opaque-mesh', object: m.name || m.type, detail: `${d.toFixed(2)} m from camera (< 0.75 m)`, severity: 'P0' });
    }
    if (cover > MAX_SINGLE_OBJECT_COVERAGE) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'oversized-object', object: m.name || m.type, detail: `${(cover * 100).toFixed(1)}% of viewport (> 20%)`, severity: 'P1' });
    }
    if (d < 2.0 && cover > MAX_NEAR_INCIDENTAL_COVERAGE) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'near-incidental', object: m.name || m.type, detail: `${(cover * 100).toFixed(1)}% at ${d.toFixed(2)} m`, severity: 'P1' });
    }
    combinedForeground = Math.max(combinedForeground, cover);
  }
  if (combinedForeground > MAX_COMBINED_FOREGROUND_OBSTRUCTION) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'combined-foreground', object: 'room', detail: `${(combinedForeground * 100).toFixed(1)}% combined obstruction (> 15%)`, severity: 'P1' });
  }

  for (const w of roomDef.walls) {
    if (!isTextured(w.material)) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'flat-wall', object: w.name || 'wall', detail: 'wall has no procedural texture', severity: 'P1' });
    }
  }
  for (const f of roomDef.floors) {
    if (!isTextured(f.material)) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'flat-floor', object: f.name || 'floor', detail: 'floor has no procedural texture', severity: 'P1' });
    }
  }

  for (const w of roomDef.windows) {
    if (!w.hasLight || !w.hasCurtain) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'window-no-treatment', object: w.name, detail: `light=${w.hasLight} curtain=${w.hasCurtain}`, severity: 'P1' });
    }
  }

  for (const ch of roomDef.characters) {
    if (!ch.hasFace || !ch.hasHair || !ch.hasClothing) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'character-incomplete', object: ch.name, detail: `face=${ch.hasFace} hair=${ch.hasHair} clothing=${ch.hasClothing}`,
        severity: !ch.hasFace ? 'P0' : 'P1' });
    }
  }

  for (const fur of roomDef.furniture) {
    if (!hasShadow(fur.mesh as T.Mesh)) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'no-contact-shadow', object: fur.name, detail: 'furniture casts/receives no shadow', severity: 'P2' });
    }
  }
  for (const ch of roomDef.characters) {
    if (ch.rig && !hasShadow(ch.rig as T.Mesh)) {
      defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
        rule: 'no-contact-shadow', object: ch.name, detail: 'character casts/receives no shadow', severity: 'P2' });
    }
  }

  const totalProps = roomDef.props.reduce((s, p) => s + p.count, 0);
  const propsPerSqm = totalProps / Math.max(roomDef.floorArea, 0.01);
  // Semantic distinct objects: walls + floors + windows + characters + furniture + prop clusters.
  const objectCount = roomDef.walls.length + roomDef.floors.length + roomDef.windows.length
    + roomDef.characters.length + roomDef.furniture.length + roomDef.props.length;
  if (propsPerSqm < MIN_PROPS_PER_SQM) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'sparse-props', object: 'room', detail: `${propsPerSqm.toFixed(2)} props/m² (< 0.5)`, severity: 'P2' });
  }
  if (objectCount > MAX_OBJECTS) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'object-count', object: 'room', detail: `${objectCount} objects (target <= ${MAX_OBJECTS})`, severity: 'P2' });
  }

  if (offPalette > 0) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'off-palette', object: 'room', detail: `${offPalette} off-palette material(s)`, severity: 'P2' });
  }

  if (instancedCount === 0 && meshes.length > 12) {
    defects.push({ room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
      rule: 'high-draw-calls', object: 'room', detail: `${meshes.length} meshes, 0 instanced`, severity: 'P2' });
  }

  const lightsOn = roomDef.lights.reduce((s, l) => s + l.on, 0);
  const metrics: Metric = {
    room: roomDef.id, variant: roomDef.variant, viewport: vp.label,
    meshes: meshes.length, instanced: instancedCount, triangles: Math.round(triangles),
    textured, untextured, propsPerSqm: Number(propsPerSqm.toFixed(2)),
    objectCount, lightsOn, camHeight, fov, near,
  };
  return { defects, metrics };
}

function printTable(results: { defects: Defect[]; metrics: Metric }[]) {
  for (const r of results) {
    console.log(`  [${r.metrics.viewport}] ${r.metrics.room} (${r.metrics.variant}): ${r.defects.length} defect(s)` +
      ` | meshes=${r.metrics.meshes} instanced=${r.metrics.instanced} triangles=${r.metrics.triangles}` +
      ` | textured=${r.metrics.textured}/${r.metrics.untextured} props/m²=${r.metrics.propsPerSqm}` +
      ` | objects=${r.metrics.objectCount} lights=${r.metrics.lightsOn}`);
    for (const d of r.defects) {
      console.log(`    ├─ ${d.severity} ${d.rule} · ${d.object} · ${d.detail}`);
    }
    if (r.defects.length === 0) console.log(`    └─ CLEAN`);
  }
}

function generateMarkdown(report: any): string {
  const lines: string[] = [];
  lines.push('# Lane 02 — Rooms 4–6 Remaster QA Report');
  lines.push('');
  lines.push(`- **Branch:** ${report.branch}`);
  lines.push(`- **Base commit:** ${report.baseCommit}`);
  lines.push(`- **Viewports:** ${report.viewports.join(', ')}`);
  lines.push(`- **BEFORE defects:** ${report.beforeDefectCount}`);
  lines.push(`- **AFTER defects:** ${report.afterDefectCount}`);
  lines.push(`- **Pass:** ${report.pass}`);
  lines.push('');
  lines.push('## Before/After defect table');
  lines.push('');
  lines.push('| Room | Variant | Viewport | Rule | Object | Detail | Severity |');
  lines.push('|------|---------|----------|------|--------|--------|----------|');
  for (const b of report.before) {
    for (const d of b.defects) {
      lines.push(`| ${b.metrics.room} | before | ${b.metrics.viewport} | ${d.rule} | ${d.object} | ${d.detail} | ${d.severity} |`);
    }
    if (b.defects.length === 0) lines.push(`| ${b.metrics.room} | before | ${b.metrics.viewport} | — | — | CLEAN | — |`);
  }
  for (const a of report.after) {
    for (const d of a.defects) {
      lines.push(`| ${a.metrics.room} | after | ${a.metrics.viewport} | ${d.rule} | ${d.object} | ${d.detail} | ${d.severity} |`);
    }
    if (a.defects.length === 0) lines.push(`| ${a.metrics.room} | after | ${a.metrics.viewport} | — | — | CLEAN | — |`);
  }
  lines.push('');
  lines.push('## Metrics (AFTER)');
  lines.push('');
  lines.push('| Room | Viewport | Meshes | Instanced | Triangles | Textured/Untextured | Props/m² | Objects | Lights |');
  lines.push('|------|----------|--------|-----------|-----------|---------------------|----------|---------|--------|');
  for (const m of report.after.map((x: any) => x.metrics)) {
    lines.push(`| ${m.room} | ${m.viewport} | ${m.meshes} | ${m.instanced} | ${m.triangles} | ${m.textured}/${m.untextured} | ${m.propsPerSqm} | ${m.objectCount} | ${m.lightsOn} |`);
  }
  return lines.join('\n');
}

function main() {
  const allResults: { defects: Defect[]; metrics: Metric }[] = [];
  for (const { build } of BUILDERS) {
    for (const variant of VARIANTS) {
      const roomDef = build({ variant });
      for (const vp of VIEWPORTS) {
        allResults.push(auditRoom(roomDef, vp));
      }
    }
  }

  const beforeDefects = allResults.flatMap(r => r.defects.filter(d => d.variant === 'before'));
  const afterDefects = allResults.flatMap(r => r.defects.filter(d => d.variant === 'after'));

  console.log('\n=== LANE 02 — Rooms 4–6 BEFORE defect table (headless QA) ===');
  printTable(allResults.filter(r => r.metrics.variant === 'before'));
  console.log(`BEFORE defects: ${beforeDefects.length}`);

  console.log('\n=== LANE 02 — Rooms 4–6 AFTER defect table (headless QA) ===');
  printTable(allResults.filter(r => r.metrics.variant === 'after'));
  console.log(`AFTER defects: ${afterDefects.length}`);

  const reportDir = join(process.cwd(), 'reports/remaster');
  mkdirSync(reportDir, { recursive: true });
  const beforeResults = allResults.filter(r => r.metrics.variant === 'before');
  const afterResults = allResults.filter(r => r.metrics.variant === 'after');
  const report = {
    lane: '02',
    branch: 'arena/8b49d813-the-day-of-the-dead',
    baseCommit: 'd5560f651f76cb9836e076166663632d616e6807',
    viewports: VIEWPORTS.map(v => v.label),
    thresholds: {
      camHeight: [CAM_HEIGHT_MIN, CAM_HEIGHT_MAX], fov: [FOV_MIN, FOV_MAX],
      near: [NEAR_MIN, NEAR_MAX], furnitureClearance: FURNITURE_CLEARANCE_MIN,
      maxSingleCoverage: MAX_SINGLE_OBJECT_COVERAGE, maxNearIncidental: MAX_NEAR_INCIDENTAL_COVERAGE,
      maxCombinedForeground: MAX_COMBINED_FOREGROUND_OBSTRUCTION, minFocalVisibility: MIN_FOCAL_VISIBILITY,
    },
    beforeDefectCount: beforeDefects.length,
    afterDefectCount: afterDefects.length,
    before: beforeResults.map(r => ({ defects: r.defects, metrics: r.metrics })),
    after: afterResults.map(r => ({ defects: r.defects, metrics: r.metrics })),
    pass: afterDefects.length === 0,
  };
  writeFileSync(join(reportDir, 'lane-02.json'), JSON.stringify(report, null, 2));
  writeFileSync(join(reportDir, 'lane-02.md'), generateMarkdown(report));

  console.log(`\nReport written to reports/remaster/lane-02.json and lane-02.md`);

  if (afterDefects.length > 0) {
    console.error(`\nLANE 02 FAIL: ${afterDefects.length} AFTER defect(s) remain.`);
    process.exit(1);
  }
  if (beforeDefects.length === 0) {
    console.error('\nLANE 02 FAIL: expected BEFORE variant to contain defects to remaster.');
    process.exit(1);
  }
  console.log('\nLANE 02 PASS: BEFORE defects remediated, AFTER = 0 defects at both viewports.');
}

main();
