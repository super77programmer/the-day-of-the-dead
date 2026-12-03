/**
 * Drift mechanics for Calle Taxi.
 *
 * Drifting is a pure helper: given a car state and controls it computes the
 * drift angle (how sideways the car is sliding) and whether a drift is
 * sustainable. The actual velocity integration lives in `stepCar`; this module
 * provides the drift metrics used by the HUD, audio, and scoring.
 */

import type { CarState, CarControls } from './types.ts';

/** Result of a drift evaluation for one frame. */
export interface DriftEval {
  angle: number;        // radians between car heading and velocity direction
  sustained: boolean;   // true if drifting long enough to count
  scoreRate: number;    // points per second while drifting
}

/** Evaluate drift for a single frame (pure, no state retained). */
export function evaluateDrift(car: CarState, controls: CarControls, dt: number): DriftEval {
  const headingX = Math.sin(car.yaw);
  const headingZ = Math.cos(car.yaw);
  const speed = car.speed;

  // Angle between where the car faces and where it actually moves.
  let angle = 0;
  if (speed > 1.0) {
    const vx = car.vel.x / speed;
    const vz = car.vel.z / speed;
    const cross = headingX * vz - headingZ * vx; // signed sine of angle
    const dot = headingX * vx + headingZ * vz;   // cosine of angle
    angle = Math.atan2(cross, dot);
  }

  const isDrifting = controls.drift && speed > 2.0 && Math.abs(angle) > 0.25;
  const sustained = isDrifting; // single-frame; callers can accumulate over time
  const scoreRate = sustained ? Math.min(10, speed * Math.abs(angle)) : 0;

  return { angle, sustained, scoreRate };
}
