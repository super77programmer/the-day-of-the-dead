/**
 * Handling stats and a pure physics step for the taxi cars, following the same
 * `stepRallyCar` pattern used by `src/mathsrally/model.mjs`: all state lives in
 * a plain object, the step is deterministic, and nothing touches the DOM or
 * the scene graph.
 *
 * Stats are expressed on a 0..1 scale:
 *   speed  - top speed and acceleration
 *   grip   - how quickly steering settles (higher = less drift)
 *   weight - resistance to acceleration changes and braking drag
 *   drift  - how eagerly the car slides sideways under steering
 */

export interface HandlingStats {
  speed: number;
  grip: number;
  weight: number;
  drift: number;
}

/** Handling per car model. Each car drives differently. */
export const HANDLING: Record<string, HandlingStats> = Object.freeze({
  'marigold-taxi': {speed: 0.60, grip: 0.70, weight: 0.70, drift: 0.40},
  'calavera-van': {speed: 0.45, grip: 0.60, weight: 0.90, drift: 0.30},
  'papel-picado-bug': {speed: 0.55, grip: 0.50, weight: 0.35, drift: 0.60},
  'ofrenda-pickup': {speed: 0.50, grip: 0.65, weight: 0.85, drift: 0.35},
  'skeleton-sports-car': {speed: 0.85, grip: 0.75, weight: 0.40, drift: 0.75},
} as const);

export interface TaxiCar {
  id: string;
  /** Current forward speed (units per second, can be negative when reversing). */
  speed: number;
  /** Lateral offset from the lane centreline. */
  lateral: number;
  /** Lateral velocity (steering integrates into this). */
  lateralSpeed: number;
  /** World x position along the route (clamped to the route length). */
  x: number;
}

export interface TaxiControls {
  throttle?: number; // 0..1 forward
  brake?: boolean;
  steer?: number; // -1..1
}

const DEFAULT_HANDLING: HandlingStats = HANDLING['marigold-taxi'];
const ROUTE_LENGTH = 24;
const MAX_LATERAL = 4;

/** Create a taxi car at the start of the route, idling. */
export function createTaxiCar(id: string): TaxiCar {
  return {id, speed: 0, lateral: 0, lateralSpeed: 0, x: 0};
}

/**
 * Pure simulation step. Returns a new car state (the input is not mutated so
 * callers can hold references and compare frames, matching the rally model).
 *
 * - throttle adds acceleration scaled by the `speed` stat.
 * - drag is stronger for heavier cars (the `weight` stat).
 * - brake brings the car to a halt and allows slow reversing.
 * - steer builds lateral velocity, damped by `grip` and amplified by `drift`,
 *   so low-grip / high-drift cars slide wider.
 * - x is clamped to the route; lateral is clamped to the lane width.
 */
export function stepTaxiCar(car: TaxiCar, controls: TaxiControls = {}, dt: number): TaxiCar {
  const step = Math.max(0, Math.min(0.05, dt));
  const h = HANDLING[car.id] ?? DEFAULT_HANDLING;
  const next: TaxiCar = {...car};

  if (controls.throttle) {
    next.speed = Math.min(h.speed * 6.0, next.speed + (5.0 * h.speed) * step);
  } else {
    next.speed *= Math.exp(-(0.4 + 0.4 * h.weight) * step);
  }
  if (controls.brake) {
    next.speed = next.speed > 0 ? Math.max(0, next.speed - 8.0 * step)
      : Math.max(-1.5, next.speed - 2.5 * step);
  }
  if (!controls.throttle && !controls.brake && Math.abs(next.speed) < 0.015) {
    next.speed = 0;
  }

  next.lateralSpeed += (controls.steer ?? 0) * (10.0 + 6.0 * h.drift) * step;
  next.lateralSpeed *= Math.exp(-(4.0 + 4.0 * h.grip) * step);
  next.lateral = Math.max(-MAX_LATERAL, Math.min(MAX_LATERAL, next.lateral + next.lateralSpeed * step));

  next.x = Math.max(0, Math.min(ROUTE_LENGTH, next.x + next.speed * step));
  return next;
}

export function handlingFor(id: string): HandlingStats {
  return HANDLING[id] ?? DEFAULT_HANDLING;
}
