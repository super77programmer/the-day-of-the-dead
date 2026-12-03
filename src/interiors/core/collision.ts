import type {Bounds, Rect, Vec3} from './types.ts';
import {insideRect} from './geometry.ts';

export interface Walkable {
  readonly bounds: Bounds;
  readonly obstacles: readonly Rect[];
}

export interface MoveResult {
  readonly position: Vec3;
  /** True when a step along x was refused by a wall or obstacle. */
  readonly blockedX: boolean;
  /** True when a step along z was refused by a wall or obstacle. */
  readonly blockedZ: boolean;
}

/** A circle of `radius` centred on (x, z) fits inside the room and clears every obstacle. */
export function footprintFree(w: Walkable, x: number, z: number, radius: number): boolean {
  const b = w.bounds;
  if (x < b.minX + radius || x > b.maxX - radius || z < b.minZ + radius || z > b.maxZ - radius) return false;
  for (const o of w.obstacles) {
    const grown: Rect = {minX: o.minX - radius, maxX: o.maxX + radius, minZ: o.minZ - radius, maxZ: o.maxZ + radius};
    if (insideRect(grown, x, z)) return false;
  }
  return true;
}

/**
 * Move a footprint from `from` towards `to`. The segment is split into sub-steps no longer than
 * half the radius, so thin obstacles cannot be tunnelled through in one frame. Each axis is tried
 * separately, which gives wall sliding: a blocked x step still lets z move, and vice versa.
 */
export function moveFootprint(w: Walkable, from: Vec3, to: Vec3, radius: number): MoveResult {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / Math.max(0.05, radius * 0.5)));
  const sx = dx / steps;
  const sz = dz / steps;
  let x = from[0];
  let z = from[2];
  let blockedX = false;
  let blockedZ = false;
  for (let i = 0; i < steps; i++) {
    const nx = x + sx;
    if (sx === 0 || footprintFree(w, nx, z, radius)) x = nx;
    else blockedX = true;
    const nz = z + sz;
    if (sz === 0 || footprintFree(w, x, nz, radius)) z = nz;
    else blockedZ = true;
  }
  return {position: [x, from[1], z], blockedX, blockedZ};
}
