/**
 * Speed cameras. A camera flashes once when the cab passes it over the limit, then re-arms after
 * the cab has driven well clear. Pure model.
 */
import {KMH_PER_MS} from './constants';
import type {CameraSpot} from './city';
import type {GameEvent, Vec2} from './types';

export const CAMERA_TRIGGER_RADIUS = 12;
export const CAMERA_REARM_RADIUS = 30;
const FINE_BASE = 90;
const FINE_PER_KMH = 10;
const FINE_CAP = 400;

export interface SpeedCamera {
  id: number;
  pos: Vec2;
  /** Limit in m/s. */
  limit: number;
  armed: boolean;
  flashes: number;
}

export function createSpeedCameras(spots: CameraSpot[]): SpeedCamera[] {
  return spots.map((s, id) => ({id, pos: {...s.pos}, limit: s.limit, armed: true, flashes: 0}));
}

/** Fine in pesos for a given overspeed. Zero at or below the limit. */
export function fineFor(speedMs: number, limitMs: number): number {
  const over = (speedMs - limitMs) * KMH_PER_MS;
  if (over <= 0) return 0;
  return Math.min(FINE_CAP, Math.round(FINE_BASE + over * FINE_PER_KMH));
}

export function stepSpeedCameras(
  cams: SpeedCamera[],
  pos: Vec2,
  speed: number,
): {cameras: SpeedCamera[]; events: GameEvent[]; fines: number} {
  const events: GameEvent[] = [];
  let fines = 0;
  const cameras = cams.map((c) => {
    const d = Math.hypot(pos.x - c.pos.x, pos.z - c.pos.z);
    if (!c.armed && d > CAMERA_REARM_RADIUS) return {...c, armed: true};
    if (c.armed && d < CAMERA_TRIGGER_RADIUS && speed > c.limit) {
      const fine = fineFor(speed, c.limit);
      fines += fine;
      events.push({
        type: 'flash',
        camera: c.id,
        kmh: Math.round(speed * KMH_PER_MS),
        limitKmh: Math.round(c.limit * KMH_PER_MS),
        fine,
      });
      return {...c, armed: false, flashes: c.flashes + 1};
    }
    return c;
  });
  return {cameras, events, fines};
}
