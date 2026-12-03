/**
 * Speed cameras for Calle Taxi.
 *
 * Fixed enforcement cameras placed around the city. If the player passes within
 * radius above the limit, a penalty is applied. Pure logic — the caller renders
 * camera markers and applies the penalty.
 */

import type { Vec3 } from './types.ts';
import { distanceTo } from './collider.ts';

export interface SpeedCamera {
  id: string;
  pos: Vec3;
  limit: number;   // speed limit in m/s
  radius: number;  // detection radius in metres
}

export interface SpeedCameraResult {
  triggered: boolean;
  camera: SpeedCamera | null;
  overBy: number;   // m/s over the limit
  penalty: number;  // pesos deducted
}

/** Default penalty: pesos per m/s over the limit. */
export const PENALTY_PER_MPS = 15;

/** Check whether the car triggers a speed camera this frame. */
export function checkSpeedCamera(
  cameras: readonly SpeedCamera[],
  carX: number,
  carZ: number,
  speed: number,
): SpeedCameraResult {
  for (const cam of cameras) {
    if (distanceTo({ min: { x: cam.pos.x, z: cam.pos.z }, max: { x: cam.pos.x, z: cam.pos.z }, kind: 'speedCamera' }, carX, carZ) <= cam.radius) {
      if (speed > cam.limit) {
        const overBy = speed - cam.limit;
        return { triggered: true, camera: cam, overBy, penalty: Math.floor(overBy * PENALTY_PER_MPS) };
      }
      return { triggered: false, camera: cam, overBy: 0, penalty: 0 };
    }
  }
  return { triggered: false, camera: null, overBy: 0, penalty: 0 };
}

/** Generate speed cameras at fixed city locations. */
export function generateSpeedCameras(count = 8, worldHalf = 260): SpeedCamera[] {
  const cameras: SpeedCamera[] = [];
  const limits = [8, 10, 12]; // m/s (~29, 36, 43 km/h)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = worldHalf * 0.7;
    cameras.push({
      id: `camera-${i}`,
      pos: { x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r },
      limit: limits[i % limits.length],
      radius: 10,
    });
  }
  return cameras;
}
