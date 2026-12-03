import type {InteriorDef, Pose, Rect} from './types.ts';

export interface MinimapMarker {
  /** 0..1 across the map, left to right. */
  readonly x: number;
  /** 0..1 down the map, top to bottom. +z (towards the viewer) is up on screen. */
  readonly y: number;
  /** False when the position is outside the mapped rectangle (the marker is clamped to the edge). */
  readonly visible: boolean;
  /** Heading in degrees, 0 = map up (+z), clockwise positive. */
  readonly heading: number;
}

/** Map a floor position into a rectangle's unit square. One marker for the whole interior. */
export function toMapUnit(r: Rect, x: number, z: number): {x: number; y: number; visible: boolean} {
  const w = r.maxX - r.minX, h = r.maxZ - r.minZ;
  const ux = (x - r.minX) / w, uz = (z - r.minZ) / h;
  const visible = ux >= 0 && ux <= 1 && uz >= 0 && uz <= 1;
  return {x: Math.min(1, Math.max(0, ux)), y: 1 - Math.min(1, Math.max(0, uz)), visible};
}

function heading(yaw: number): number {
  // Forward is (sin yaw, cos yaw), so increasing yaw turns clockwise on a map with +z up.
  const deg = (yaw * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/** Marker for the player inside an interior, mapped to that interior's own footprint. */
export function interiorMinimapMarker(def: InteriorDef, pose: {x: number; z: number; yaw: number}): MinimapMarker {
  const b = def.bounds;
  const rect: Rect = {minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ};
  const u = toMapUnit(rect, pose.x, pose.z);
  return {x: u.x, y: u.y, visible: u.visible, heading: heading(pose.yaw)};
}

/** Marker for the player on the exterior town map. `map` is the town's footprint rectangle. */
export function exteriorMinimapMarker(map: Rect, pose: Pose): MinimapMarker {
  const u = toMapUnit(map, pose.x, pose.z);
  return {x: u.x, y: u.y, visible: u.visible, heading: heading(pose.yaw)};
}

/** Marker for a building's doorway on the exterior map, for the minimap's door pins. */
export function doorwayMinimapMarker(map: Rect, def: InteriorDef): MinimapMarker {
  const [x, , z] = def.doorway.position;
  const u = toMapUnit(map, x, z);
  return {x: u.x, y: u.y, visible: u.visible, heading: heading(def.doorway.yaw)};
}
