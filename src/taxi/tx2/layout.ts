/**
 * tx2 (city and art) — procedural night-town layout for the taxi game.
 *
 * Pure maths, no three.js: the road grid, blocks, lane rules, traffic ring
 * loops and fare-stop spots that every other tx2 module builds from. Keeping
 * this dependency-free lets the lane test assert drive geometry numerically.
 *
 * Coordinates: +X east, +Z south, +Y up. Mexico drives on the right, so every
 * lane keeps its block (or its roadside) on the right of its heading.
 */

/** Centre lines of the four two-way streets on each axis. */
export const ROAD_LINES = [-60, -20, 20, 60] as const;
/** Driveable half-width of a street: two 3 m lanes plus parking margin. */
export const ROAD_HALF = 6;
/** Lane offset from a street centre line (right-hand traffic). */
export const LANE = 3;
/** Kerb face offset from a street centre line. */
export const KERB = 6;
/** Sidewalk width from the kerb face to the building line. */
export const WALK_DEPTH = 3;
/** Sidewalk top height (kerb rise). */
export const WALK_Y = 0.15;
/** Building frontage line offset from a street centre line. */
export const FRONTAGE = KERB + WALK_DEPTH;
/** How deep a house body reaches into its block. */
export const HOUSE_DEPTH = 5;
/** Pull-over lane position for a fare stop, measured from the street centre line. */
export const STOP_OFFSET = 4.8;
/** Where a fare-stop ofrenda altar stands on the sidewalk, from the street centre line. */
export const ALTAR_OFFSET = 7.4;

export type Side = 'north' | 'east' | 'south' | 'west';

export type Block = {
  id: string;
  /** Buildable interior bounds (between the two sidewalks of each side). */
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Bounding street centre lines. */
  xLo: number;
  xHi: number;
  zLo: number;
  zHi: number;
  plaza: boolean;
};

const INTERVALS: [number, number, number, number, number, number][] = [];
for (let i = 0; i < ROAD_LINES.length - 1; i++) {
  for (let j = 0; j < ROAD_LINES.length - 1; j++) {
    const xLo = ROAD_LINES[i], xHi = ROAD_LINES[i + 1];
    const zLo = ROAD_LINES[j], zHi = ROAD_LINES[j + 1];
    INTERVALS.push([xLo, xHi, zLo, zHi, i, j]);
  }
}

const IDS = [
  ['nw', 'w', 'sw'],
  ['n', 'plaza', 's'],
  ['ne', 'e', 'se'],
] as const;

/** The 3x3 block grid: eight house blocks around a central plaza block. */
export const BLOCKS: Block[] = INTERVALS.map(([xLo, xHi, zLo, zHi, col, row]) => {
  const id = IDS[col][row];
  return {
    id,
    x0: xLo + FRONTAGE,
    x1: xHi - FRONTAGE,
    z0: zLo + FRONTAGE,
    z1: zHi - FRONTAGE,
    xLo, xHi, zLo, zHi,
    plaza: id === 'plaza',
  };
});

export function block(id: string): Block {
  const found = BLOCKS.find(b => b.id === id);
  if (!found) throw new Error(`tx2 layout: unknown block ${id}`);
  return found;
}

/** Midpoint of a block side, on the building line. */
export function sideMidpoint(b: Block, side: Side): [number, number] {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  return side === 'north' ? [cx, b.z0] : side === 'south' ? [cx, b.z1] : side === 'west' ? [b.x0, cz] : [b.x1, cz];
}

/** Street centre line that a block side faces. */
export function sideRoad(b: Block, side: Side): number {
  return side === 'north' ? b.zLo : side === 'south' ? b.zHi : side === 'west' ? b.xLo : b.xHi;
}

/**
 * A fare stop on a block side: the pull-over lane point (where the taxi stops,
 * ground level), the taxi heading for that lane, and the ofrenda altar spot on
 * the sidewalk facing the street.
 */
export type StopSpot = {
  position: [number, number, number];
  heading: number;
  altar: { x: number; z: number; yaw: number };
  /** Two waiting-passenger spots beside the altar. */
  passengers: [number, number][];
};

export function stopSpot(b: Block, side: Side): StopSpot {
  const [mx, mz] = sideMidpoint(b, side);
  const road = sideRoad(b, side);
  let position: [number, number, number], heading: number, altar: { x: number; z: number; yaw: number };
  if (side === 'north') {
    position = [mx, 0, road + STOP_OFFSET];
    heading = Math.PI / 2; // ring lane runs +X on the north side of a block
    altar = { x: mx, z: road + ALTAR_OFFSET, yaw: Math.PI };
  } else if (side === 'south') {
    position = [mx, 0, road - STOP_OFFSET];
    heading = -Math.PI / 2; // ring lane runs -X
    altar = { x: mx, z: road - ALTAR_OFFSET, yaw: 0 };
  } else if (side === 'east') {
    position = [road - STOP_OFFSET, 0, mz];
    heading = 0; // ring lane runs +Z (yaw 0 faces +Z)
    altar = { x: road - ALTAR_OFFSET, z: mz, yaw: Math.PI / 2 };
  } else {
    position = [road + STOP_OFFSET, 0, mz];
    heading = Math.PI; // ring lane runs -Z (yaw PI faces -Z)
    altar = { x: road + ALTAR_OFFSET, z: mz, yaw: -Math.PI / 2 };
  }
  const alongX = side === 'north' || side === 'south';
  const passengers: [number, number][] = [-1.25, 1.25].map(offset =>
    alongX ? [altar.x + offset, altar.z + (side === 'north' ? -0.4 : 0.4)] : [altar.x + (side === 'east' ? 0.4 : -0.4), altar.z + offset],
  );
  return { position, heading, altar, passengers };
}

/* ------------------------------------------------------------- traffic rings */

export type RingLoop = {
  cx: number;
  cz: number;
  /** Half-extents of the lane rectangle (corner arcs sit inside these). */
  hx: number;
  hz: number;
  r: number;
  length: number;
};

/** Right-hand circulation loop around one block: corner-arc rounded rectangle. */
export function ringLoop(b: Block, r = 2.6): RingLoop {
  const x0 = b.xLo + LANE, x1 = b.xHi - LANE, z0 = b.zLo + LANE, z1 = b.zHi - LANE;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  const straight = 2 * (hx - r) + 2 * (hz - r);
  return { cx, cz, hx, hz, r, length: straight + 2 * Math.PI * r };
}

export type RingPose = { x: number; z: number; yaw: number };

/**
 * Pose at arc distance along the loop, starting at the midpoint of the north
 * straight heading +X. Yaw follows the three.js convention (yaw 0 faces +Z).
 */
export function ringPose(loop: RingLoop, dist: number): RingPose {
  const { cx, cz, hx, hz, r, length } = loop;
  let d = ((dist % length) + length) % length;
  const straightX = hx - r, straightZ = hz - r, arc = (Math.PI / 2) * r;
  // 1. north straight (+X)
  if (d < straightX) return { x: cx - straightX + d, z: cz - hz, yaw: Math.PI / 2 };
  d -= straightX;
  // 2. north-east arc: centre (cx+hx-r, cz-hz+r), angle -PI/2 -> 0
  if (d < arc) {
    const a = -Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return { x: cx + hx - r + Math.cos(a) * r, z: cz - hz + r + Math.sin(a) * r, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
  }
  d -= arc;
  // 3. east straight (+Z)
  if (d < straightZ) return { x: cx + hx, z: cz - hz + r + d, yaw: Math.PI };
  d -= straightZ;
  // 4. south-east arc: centre (cx+hx-r, cz+hz-r), angle 0 -> PI/2
  if (d < arc) {
    const a = (d / arc) * (Math.PI / 2);
    return { x: cx + hx - r + Math.cos(a) * r, z: cz + hz - r + Math.sin(a) * r, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
  }
  d -= arc;
  // 5. south straight (-X)
  if (d < straightX) return { x: cx + straightX - d, z: cz + hz, yaw: -Math.PI / 2 };
  d -= straightX;
  // 6. south-west arc: centre (cx-hx+r, cz+hz-r), angle PI/2 -> PI
  if (d < arc) {
    const a = Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return { x: cx - hx + r + Math.cos(a) * r, z: cz + hz - r + Math.sin(a) * r, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
  }
  d -= arc;
  // 7. west straight (-Z)
  if (d < straightZ) return { x: cx - hx, z: cz + hz - r - d, yaw: 0 };
  d -= straightZ;
  // 8. north-west arc: centre (cx-hx+r, cz-hz+r), angle PI -> 3PI/2
  const a = Math.PI + (d / arc) * (Math.PI / 2);
  return { x: cx - hx + r + Math.cos(a) * r, z: cz - hz + r + Math.sin(a) * r, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
}

/** True when (x,z) lies on a driveable street surface (not on a sidewalk or block). */
export function onRoad(x: number, z: number, tolerance = 0.001): boolean {
  const near = (v: number) => ROAD_LINES.some(line => Math.abs(v - line) <= ROAD_HALF + tolerance);
  return near(x) || near(z);
}

/** Distance from (x,z) to the nearest lane centre line of the street it is on. */
export function laneDistance(x: number, z: number): number {
  let best = Infinity;
  for (const line of ROAD_LINES) {
    best = Math.min(best, Math.abs(Math.abs(x - line) - LANE), Math.abs(Math.abs(z - line) - LANE));
  }
  return best;
}

/** Dashed centre-line marking segments per street (axis, line, from, to). */
export function laneDashes(axis: 'x' | 'z', line: number, dash = 2.4, gap = 2.6): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  const span = 132;
  for (let t = -span; t < span; t += dash + gap) {
    out.push(axis === 'x' ? { x: t + dash / 2, z: line } : { x: line, z: t + dash / 2 });
  }
  return out;
}
