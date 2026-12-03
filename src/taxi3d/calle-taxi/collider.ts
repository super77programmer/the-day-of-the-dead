/**
 * Axis-aligned bounding-box (AABB) collider utilities for Calle Taxi.
 * Colliders are horizontal boxes in the XZ plane (Y is ignored — all gameplay
 * happens on the ground plane). Pure functions, no Three.js or DOM.
 */

import type { Collider, ColliderKind } from './types.ts';

/** Build a collider from min/max corners. */
export function makeCollider(
  minX: number,
  minZ: number,
  maxX: number,
  maxZ: number,
  kind: ColliderKind,
  id?: string,
): Collider {
  return {
    min: { x: Math.min(minX, maxX), z: Math.min(minZ, maxZ) },
    max: { x: Math.max(minX, maxX), z: Math.max(minZ, maxZ) },
    kind,
    id,
  };
}

/** Build a square collider centered on (x, z) with the given half-size. */
export function boxCollider(
  x: number,
  z: number,
  halfSize: number,
  kind: ColliderKind,
  id?: string,
): Collider {
  return makeCollider(
    x - halfSize, z - halfSize,
    x + halfSize, z + halfSize,
    kind,
    id,
  );
}

/** Test whether two AABBs overlap (touching edges count as a collision). */
export function overlaps(a: Collider, b: Collider): boolean {
  return (
    a.min.x <= b.max.x && a.max.x >= b.min.x &&
    a.min.z <= b.max.z && a.max.z >= b.min.z
  );
}

/** Test whether a point (x, z) lies inside a collider. */
export function containsPoint(c: Collider, x: number, z: number): boolean {
  return (
    x >= c.min.x && x <= c.max.x &&
    z >= c.min.z && z <= c.max.z
  );
}

/** Clamp a point into a collider, returning the closest point inside it. */
export function clampPoint(c: Collider, x: number, z: number): { x: number; z: number } {
  return {
    x: Math.max(c.min.x, Math.min(c.max.x, x)),
    z: Math.max(c.min.z, Math.min(c.max.z, z)),
  };
}

/** Distance from a point to the closest point on a collider (0 if inside). */
export function distanceTo(c: Collider, x: number, z: number): number {
  const { x: cx, z: cz } = clampPoint(c, x, z);
  const dx = x - cx;
  const dz = z - cz;
  return Math.sqrt(dx * dx + dz * dz);
}

/** Expand a collider by a margin on all sides. */
export function inflate(c: Collider, margin: number): Collider {
  return makeCollider(
    c.min.x - margin, c.min.z - margin,
    c.max.x + margin, c.max.z + margin,
    c.kind,
    c.id,
  );
}

/** Find all colliders in a list that overlap a given collider. */
export function queryOverlaps(colliders: readonly Collider[], target: Collider): Collider[] {
  const hits: Collider[] = [];
  for (const c of colliders) {
    if (overlaps(target, c)) hits.push(c);
  }
  return hits;
}

/** Find the single nearest collider of a given kind to a point. */
export function nearestOfKind(
  colliders: readonly Collider[],
  kind: ColliderKind,
  x: number,
  z: number,
): Collider | null {
  let best: Collider | null = null;
  let bestDist = Infinity;
  for (const c of colliders) {
    if (c.kind !== kind) continue;
    const d = distanceTo(c, x, z);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}
