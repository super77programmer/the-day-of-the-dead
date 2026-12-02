import type {TaxiFxBudget} from './quality.ts';

/**
 * Pure speed feel: how fast the cab reads as moving, and what that does to the
 * field of view and the wind streaks. No state and no allocation, so the
 * facade can call these every frame.
 */
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Speed as a 0–1 fraction of the top speed. Reversing reads as its own magnitude. */
export function speedRatio(speed: number, maxSpeed: number): number {
  if (!Number.isFinite(speed) || !(maxSpeed > 0)) return 0;
  return clamp01(Math.abs(speed) / maxSpeed);
}

/**
 * Field-of-view target in degrees. Widening starts late and ramps up, so
 * cruising stays calm and the kick is felt near top speed. A boost adds a
 * shorter extra push that the caller decays.
 */
export function fovTarget(baseFov: number, ratio: number, boost: number, budget: Pick<TaxiFxBudget, 'fovKick'>): number {
  const cruise = budget.fovKick * Math.pow(clamp01(ratio), 2.2);
  const push = 4 * clamp01(boost) * (budget.fovKick / 8);
  return baseFov + cruise + push;
}

/** Wind streaks per second: none below roughly a third of top speed, full near the top. */
export function streakRateFor(ratio: number, budget: Pick<TaxiFxBudget, 'streakRate'>): number {
  return budget.streakRate * smoothstep(0.3, 0.95, ratio);
}

/** Streak opacity: faint at speed, stronger toward top speed. */
export function streakOpacity(ratio: number): number {
  return 0.12 + 0.5 * smoothstep(0.35, 1, ratio);
}

/** Frame-rate-independent approach: moves `current` toward `target` at `rate` (1/s). */
export function approach(current: number, target: number, dt: number, rate: number): number {
  const k = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, dt));
  return current + (target - current) * k;
}
