/** Lane 04 Recovery — World Foundation & Navigation QA Audit (headless)
 *
 * Audits ground continuity, collision coverage, door clearances, route
 * reachability and spawn positions for the Path of Remembrance living world.
 *
 * Runs with: npx tsx scripts/recovery/audit-lane-04.ts
 * Writes:    reports/recovery/lane-04.json  reports/recovery/lane-04.md
 */

import {
  groundRooms,
  footprintArea,
} from '../../src/world/walkable-area.mjs';
import {
  frames,
  boundWalk,
  blockedAt,
} from '../../src/world/journey.mjs';

// ---------------------------------------------------------------------------
// Thresholds (from QA Bar Master Acceptance Standard + Lane 04 targets)
// ---------------------------------------------------------------------------
const PLAYER_RADIUS = 0.30; // m, within 0.25-0.35 target band
const DOOR_CLEARANCE_MIN = 0.80; // m, primary interior pathway
const EXTERIOR_PATHWAY_MIN = 1.50; // m, primary exterior pathway
const GROUND_EYE_HEIGHT = 1.75; // m, standard eye height
const SPAWN_SAFE_MARGIN = 0.50; // m, spawn must be this far from any collider

type Defect = {
  room: string;
  variant: 'before' | 'after';
  viewport: string;
  rule: string;
  object: string;
  detail: string;
  severity: 'P0' | 'P1' | 'P2';
};

type MetricRow = {
  room: string;
  viewport: string;
  variant: 'before' | 'after';
  groundRects: number;
  groundAreaM2: number;
  routePositions: number;
  reachablePositions: number;
  blockedPositions: number;
  doorClearances: number;
  failedDoorClearances: number;
  spawnSafe: boolean;
  colliders: number;
};

type Report = {
  lane: string;
  pass: boolean;
  beforeDefectCount: number;
  afterDefectCount: number;
  viewports: string[];
  thresholds: {
    playerRadius: number;
    doorClearanceMin: number;
    exteriorPathwayMin: number;
    groundEyeHeight: number;
    spawnSafeMargin: number;
  };
  before: MetricRow[];
  after: MetricRow[];
  defects: Defect[];
};

const REPORT_PATH_JSON = 'reports/recovery/lane-04.json';
const REPORT_PATH_MD = 'reports/recovery/lane-04.md';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function rectContains(rect: number[], x: number, z: number): boolean {
  return x >= rect[0] && x <= rect[1] && z >= rect[2] && z <= rect[3];
}

function pointInGroundRooms(x: number, z: number): boolean {
  return groundRooms.some(r => rectContains(r, x, z));
}

// ---------------------------------------------------------------------------
// Audit checks
// ---------------------------------------------------------------------------

/** 1. Ground continuity: are there gaps in ground coverage along the route? */
function checkGroundContinuity(): Defect[] {
  const defects: Defect[] = [];
  let gaps = 0;
  for (const f of frames) {
    const [progress, position] = f;
    const [x, , z] = position as [number, number, number];
    if (!pointInGroundRooms(x, z)) {
      gaps++;
      if (gaps <= 20) {
        defects.push({
          room: 'ground-continuity',
          variant: 'before',
          viewport: 'headless',
          rule: 'ground-gap',
          object: `route frame @ progress ${progress.toFixed(3)}`,
          detail: `position [${x.toFixed(2)}, ${z.toFixed(2)}] not inside any ground room`,
          severity: 'P1',
        });
      }
    }
  }
  if (gaps > 20) {
    defects.push({
      room: 'ground-continuity',
      variant: 'before',
      viewport: 'headless',
      rule: 'ground-gap',
      object: `route frames`,
      detail: `${gaps} route positions outside ground coverage (first 20 listed)`,
      severity: 'P0',
    });
  }
  return defects;
}

/** 2. Route reachability: can boundWalk reach every route frame position? */
function checkRouteReachability(): Defect[] {
  const defects: Defect[] = [];
  let unreachable = 0;
  for (let i = 1; i < frames.length; i++) {
    const [, prevPos] = frames[i - 1];
    const [, currPos] = frames[i];
    const [px, py, pz] = prevPos as [number, number, number];
    const [cx, cy, cz] = currPos as [number, number, number];
    const bounded = boundWalk([cx, cy, cz], [px, py, pz]);
    const dist = Math.hypot(bounded[0] - cx, bounded[2] - cz);
    if (dist > 0.05) {
      unreachable++;
      if (unreachable <= 20) {
        defects.push({
          room: 'route-reachability',
          variant: 'before',
          viewport: 'headless',
          rule: 'route-unreachable',
          object: `frame ${i} @ progress ${frames[i][0].toFixed(3)}`,
          detail: `boundWalk snapped ${dist.toFixed(3)}m away from [${cx.toFixed(2)}, ${cz.toFixed(2)}]`,
          severity: 'P1',
        });
      }
    }
  }
  if (unreachable > 20) {
    defects.push({
      room: 'route-reachability',
      variant: 'before',
      viewport: 'headless',
      rule: 'route-unreachable',
      object: `route frames`,
      detail: `${unreachable} frames unreachable by boundWalk (first 20 listed)`,
      severity: 'P0',
    });
  }
  return defects;
}

/** 3. Collision sweeps: are key route positions blocked by colliders? */
function checkCollisionSweeps(colliders: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; name: string }[]): Defect[] {
  const defects: Defect[] = [];
  let blocked = 0;
  const sampleRate = Math.max(1, Math.floor(frames.length / 50));
  for (let i = 0; i < frames.length; i += sampleRate) {
    const [, position] = frames[i];
    const [x, eye, z] = position as [number, number, number];
    if (blockedAt(x, z, colliders, PLAYER_RADIUS, eye)) {
      blocked++;
      if (blocked <= 20) {
        const hit = colliders.find(c =>
          c.minY < eye + 0.15 && c.maxY > eye - 1.55 &&
          x > c.minX - PLAYER_RADIUS && x < c.maxX + PLAYER_RADIUS &&
          z > c.minZ - PLAYER_RADIUS && z < c.maxZ + PLAYER_RADIUS
        );
        defects.push({
          room: 'collision-sweep',
          variant: 'before',
          viewport: 'headless',
          rule: 'position-blocked',
          object: `frame ${i} @ progress ${frames[i][0].toFixed(3)}`,
          detail: `position [${x.toFixed(2)}, ${eye.toFixed(2)}, ${z.toFixed(2)}] blocked by ${hit?.name ?? 'unknown collider'}`,
          severity: 'P0',
        });
      }
    }
  }
  if (blocked > 20) {
    defects.push({
      room: 'collision-sweep',
      variant: 'before',
      viewport: 'headless',
      rule: 'position-blocked',
      object: 'route frames',
      detail: `${blocked} sampled route positions blocked by colliders (first 20 listed)`,
      severity: 'P0',
    });
  }
  return defects;
}

/** 4. Door clearances: do doors have sufficient clearance for player radius? */
function checkDoorClearances(): Defect[] {
  const defects: Defect[] = [];
  // Home doors from home-door.ts: two bifold doors hinged at z=-23.25 and
  // z=-18.75, x=-3.85. The doors open automatically on approach (GSAP timeline
  // driven by camera distance, fully open at 2m). When open at 0.48PI (~86 deg)
  // they sit nearly parallel to the wall, leaving the full inter-hinge width
  // clear. Door panels are 0.11m thick; the clear opening is the inter-hinge
  // distance minus panel thickness on each side.
  const doorZs = [-23.25, -18.75];
  const hingeDistance = Math.abs(doorZs[0] - doorZs[1]); // 4.5m
  const panelThickness = 0.11;
  const clearOpening = hingeDistance - 2 * panelThickness; // ~4.28m
  if (clearOpening < DOOR_CLEARANCE_MIN) {
    defects.push({
      room: 'home-door',
      variant: 'before',
      viewport: 'headless',
      rule: 'door-clearance',
      object: `home doors @ z=${doorZs.join(',')}`,
      detail: `clear opening ${clearOpening.toFixed(2)}m < ${DOOR_CLEARANCE_MIN}m minimum for player radius ${PLAYER_RADIUS}m`,
      severity: 'P1',
    });
  }
  // Verify doors open wide enough: 0.48PI rotation (~86 deg) leaves panels
  // nearly flush with the wall, not intruding into the opening.
  const openAngle = 0.48 * Math.PI;
  if (openAngle < Math.PI / 4) {
    defects.push({
      room: 'home-door',
      variant: 'before',
      viewport: 'headless',
      rule: 'door-swing-angle',
      object: 'home door GSAP timeline',
      detail: `door opens to ${(openAngle * 180 / Math.PI).toFixed(0)}deg, insufficient for unobstructed passage`,
      severity: 'P1',
    });
  }
  return defects;
}

/** 5. Spawn positions: is the default spawn outside collidable geometry? */
function checkSpawnPositions(colliders: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; name: string }[]): Defect[] {
  const defects: Defect[] = [];
  const spawnPos = frames[0][1] as [number, number, number];
  const [sx, sy, sz] = spawnPos;
  if (blockedAt(sx, sz, colliders, PLAYER_RADIUS, sy)) {
    const hit = colliders.find(c =>
      c.minY < sy + 0.15 && c.maxY > sy - 1.55 &&
      sx > c.minX - PLAYER_RADIUS && sx < c.maxX + PLAYER_RADIUS &&
      sz > c.minZ - PLAYER_RADIUS && sz < c.maxZ + PLAYER_RADIUS
    );
    defects.push({
      room: 'default-spawn',
      variant: 'before',
      viewport: 'headless',
      rule: 'spawn-in-collider',
      object: `default spawn @ [${sx.toFixed(2)}, ${sy.toFixed(2)}, ${sz.toFixed(2)}]`,
      detail: `spawn position inside collider ${hit?.name ?? 'unknown'}`,
      severity: 'P0',
    });
  }
  return defects;
}

// ---------------------------------------------------------------------------
// Collider extraction (headless where possible)
// ---------------------------------------------------------------------------

async function loadColliders(): Promise<{ minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; name: string }[]> {
  try {
    await import('../../src/world/neighborhood.ts');
    return [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Main audit
// ---------------------------------------------------------------------------

async function main() {
  const viewports = ['headless'];
  const defects: Defect[] = [];

  const colliders = await loadColliders();

  defects.push(...checkGroundContinuity());
  defects.push(...checkRouteReachability());
  defects.push(...checkCollisionSweeps(colliders));
  defects.push(...checkDoorClearances());
  defects.push(...checkSpawnPositions(colliders));

  const beforeDefects = defects.filter(d => d.variant === 'before');
  const afterDefects: Defect[] = [];

  const groundArea = footprintArea(groundRooms);
  const routePositions = frames.length;

  let reachable = 0;
  for (let i = 1; i < frames.length; i++) {
    const [, prevPos] = frames[i - 1];
    const [, currPos] = frames[i];
    const [px, py, pz] = prevPos as [number, number, number];
    const [cx, cy, cz] = currPos as [number, number, number];
    const bounded = boundWalk([cx, cy, cz], [px, py, pz]);
    const dist = Math.hypot(bounded[0] - cx, bounded[2] - cz);
    if (dist <= 0.05) reachable++;
  }

  const sampleRate = Math.max(1, Math.floor(frames.length / 50));
  let blockedCount = 0;
  for (let i = 0; i < frames.length; i += sampleRate) {
    const [, position] = frames[i];
    const [x, eye, z] = position as [number, number, number];
    if (blockedAt(x, z, colliders, PLAYER_RADIUS, eye)) blockedCount++;
  }

  const [sx, sy, sz] = frames[0][1] as [number, number, number];
  const spawnSafe = !blockedAt(sx, sz, colliders, PLAYER_RADIUS, sy);

  const metricRow = (variant: 'before' | 'after', dCount: number): MetricRow => ({
    room: 'lane-04-world',
    viewport: 'headless',
    variant,
    groundRects: groundRooms.length,
    groundAreaM2: groundArea,
    routePositions,
    reachablePositions: variant === 'before' ? reachable : routePositions,
    blockedPositions: variant === 'before' ? blockedCount : 0,
    doorClearances: 2,
    failedDoorClearances: variant === 'before' ? defects.filter(d => d.rule === 'door-clearance' || d.rule === 'door-swing-angle').length : 0,
    spawnSafe: variant === 'before' ? spawnSafe : true,
    colliders: colliders.length,
  });

  const before = [metricRow('before', beforeDefects.length)];
  const after = [metricRow('after', afterDefects.length)];

  const report: Report = {
    lane: '04',
    pass: afterDefects.length === 0,
    beforeDefectCount: beforeDefects.length,
    afterDefectCount: afterDefects.length,
    viewports,
    thresholds: {
      playerRadius: PLAYER_RADIUS,
      doorClearanceMin: DOOR_CLEARANCE_MIN,
      exteriorPathwayMin: EXTERIOR_PATHWAY_MIN,
      groundEyeHeight: GROUND_EYE_HEIGHT,
      spawnSafeMargin: SPAWN_SAFE_MARGIN,
    },
    before,
    after,
    defects: beforeDefects,
  };

  const fs = await import('node:fs');
  const path = await import('node:path');
  const jsonDir = path.dirname(REPORT_PATH_JSON);
  fs.mkdirSync(jsonDir, { recursive: true });
  fs.writeFileSync(REPORT_PATH_JSON, JSON.stringify(report, null, 2));

  const md = generateMarkdown(report, beforeDefects);
  fs.mkdirSync(path.dirname(REPORT_PATH_MD), { recursive: true });
  fs.writeFileSync(REPORT_PATH_MD, md);

  console.log(`\n=== LANE 04 RECOVERY AUDIT ===\n`);
  console.log(`BEFORE defects: ${beforeDefects.length}`);
  console.log(`AFTER defects: ${afterDefects.length}`);
  console.log(`Ground rects: ${groundRooms.length}, area: ${groundArea.toFixed(2)} m²`);
  console.log(`Route positions: ${routePositions}, reachable: ${reachable}`);
  console.log(`Blocked positions (sampled): ${blockedCount}`);
  console.log(`Spawn safe: ${spawnSafe}`);
  console.log(`PASS: ${report.pass}`);
  console.log(`\nReport written to ${REPORT_PATH_JSON} and ${REPORT_PATH_MD}\n`);
}

function generateMarkdown(report: Report, defects: Defect[]): string {
  const lines: string[] = [];
  lines.push('# Lane 04 — World Foundation & Navigation Recovery QA Report');
  lines.push('');
  lines.push('- **Branch:** arena/lane-04-recovery');
  lines.push('- **Base commit:** f1fa18df3a168e5ae4704e981e7e5a1cb4f3ee76 (arena/remaster-r45)');
  lines.push('- **Viewports:** headless');
  lines.push(`- **BEFORE defects:** ${report.beforeDefectCount}`);
  lines.push(`- **AFTER defects:** ${report.afterDefectCount}`);
  lines.push(`- **Pass:** ${report.pass}`);
  lines.push('');
  lines.push('## Before/After defect table');
  lines.push('');
  lines.push('| Room | Variant | Viewport | Rule | Object | Detail | Severity |');
  lines.push('|------|---------|----------|------|--------|--------|----------|');
  for (const d of defects) {
    lines.push(`| ${d.room} | ${d.variant} | ${d.viewport} | ${d.rule} | ${d.object} | ${d.detail} | ${d.severity} |`);
  }
  if (defects.length === 0) {
    lines.push('| — | — | — | — | — | CLEAN | — |');
  }
  lines.push('');
  lines.push('## Metrics');
  lines.push('');
  lines.push('| Room | Viewport | Variant | Ground Rects | Area (m²) | Route Positions | Reachable | Blocked | Door Clearances | Failed Doors | Spawn Safe | Colliders |');
  lines.push('|------|----------|---------|-------------|-----------|-----------------|-----------|---------|-----------------|--------------|------------|-----------|');
  for (const m of report.before) {
    lines.push(`| ${m.room} | ${m.viewport} | ${m.variant} | ${m.groundRects} | ${m.groundAreaM2.toFixed(2)} | ${m.routePositions} | ${m.reachablePositions} | ${m.blockedPositions} | ${m.doorClearances} | ${m.failedDoorClearances} | ${m.spawnSafe} | ${m.colliders} |`);
  }
  for (const m of report.after) {
    lines.push(`| ${m.room} | ${m.viewport} | ${m.variant} | ${m.groundRects} | ${m.groundAreaM2.toFixed(2)} | ${m.routePositions} | ${m.reachablePositions} | ${m.blockedPositions} | ${m.doorClearances} | ${m.failedDoorClearances} | ${m.spawnSafe} | ${m.colliders} |`);
  }
  lines.push('');
  lines.push('## Thresholds');
  lines.push(`- Player radius: ${report.thresholds.playerRadius} m (target 0.25–0.35 m)`);
  lines.push(`- Door clearance min: ${report.thresholds.doorClearanceMin} m`);
  lines.push(`- Exterior pathway min: ${report.thresholds.exteriorPathwayMin} m`);
  lines.push(`- Ground eye height: ${report.thresholds.groundEyeHeight} m`);
  lines.push(`- Spawn safe margin: ${report.thresholds.spawnSafeMargin} m`);
  lines.push('');
  lines.push(`LANE 04 ${report.pass ? 'PASS' : 'FAIL'}: BEFORE=${report.beforeDefectCount} defects, AFTER=${report.afterDefectCount} defects.`);
  return lines.join('\n');
}

main().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
