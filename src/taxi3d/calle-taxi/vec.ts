/**
 * Small pure vector helpers. No DOM, no Three.js.
 * Y is up; the car drives on the horizontal X-Z plane.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function vec2(x = 0, z = 0): Vec2 {
  return { x, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function length(a: Vec3): number {
  return Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
}

export function lengthSq(a: Vec3): number {
  return a.x * a.x + a.y * a.y + a.z * a.z;
}

export function distanceSq(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function normalize(a: Vec3): Vec3 {
  const d = length(a);
  if (d === 0) return { x: 0, y: 0, z: 0 };
  return { x: a.x / d, y: a.y / d, z: a.z / d };
}

export function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function length2d(a: Vec2): number {
  return Math.sqrt(a.x * a.x + a.z * a.z);
}

export function normalize2d(a: Vec2): Vec2 {
  const d = length2d(a);
  if (d === 0) return { x: 0, z: 0 };
  return { x: a.x / d, z: a.z / d };
}

/** Unit direction in the X-Z plane for a yaw in radians. Yaw 0 faces +Z. */
export function yawDirection(yaw: number): Vec2 {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

/** Yaw in radians for a unit direction in the X-Z plane. */
export function directionYaw(d: Vec2): number {
  return Math.atan2(d.x, d.z);
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function seededRandom(seed: number): () => number {
  let s = ((Math.floor(seed) * 2654435761) + 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
