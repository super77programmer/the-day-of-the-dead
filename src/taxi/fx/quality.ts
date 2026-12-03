/**
 * Taxi FX quality budgets.
 *
 * `full` is the default desktop budget. `low` is the low-end toggle for school
 * PCs and weak integrated GPUs. Pools are allocated once at the `full` capacity;
 * the level only lowers the live limits and emission rates, so switching levels
 * at runtime never allocates or reshapes GPU buffers.
 */
export type TaxiFxLevel = 'full' | 'low';

export interface TaxiFxBudget {
  readonly level: TaxiFxLevel;
  /** Alive-particle limits per layer (never above the allocated capacity). */
  readonly streakLimit: number;
  readonly smokeLimit: number;
  readonly petalLimit: number;
  readonly sparkLimit: number;
  /** Segments in the merged tyre-mark ribbon. */
  readonly skidSegments: number;
  /** Wind streaks spawned per second at top speed. */
  readonly streakRate: number;
  /** Smoke puffs per second from a fully slipping rear tyre. */
  readonly smokeRate: number;
  /** Petals in one boost burst at full strength. */
  readonly petalsPerBoost: number;
  /** Upper bound on sparks from one impact. */
  readonly sparksPerImpact: number;
  /** Simultaneous synthesized crash voices. */
  readonly audioVoices: number;
  /** Recompute body dents every N frames while they are dirty. */
  readonly deformEvery: number;
  /** Field-of-view widening in degrees at top speed. */
  readonly fovKick: number;
  /** Multiplier on camera shake amplitude. */
  readonly shakeScale: number;
}

const FULL: TaxiFxBudget = Object.freeze({
  level: 'full',
  streakLimit: 240,
  smokeLimit: 120,
  petalLimit: 160,
  sparkLimit: 140,
  skidSegments: 210,
  streakRate: 90,
  smokeRate: 26,
  petalsPerBoost: 36,
  sparksPerImpact: 28,
  audioVoices: 4,
  deformEvery: 1,
  fovKick: 8,
  shakeScale: 1,
});

const LOW: TaxiFxBudget = Object.freeze({
  level: 'low',
  streakLimit: 70,
  smokeLimit: 36,
  petalLimit: 48,
  sparkLimit: 40,
  skidSegments: 96,
  streakRate: 28,
  smokeRate: 9,
  petalsPerBoost: 14,
  sparksPerImpact: 10,
  audioVoices: 2,
  deformEvery: 3,
  fovKick: 5,
  shakeScale: 0.6,
});

/** Allocation ceiling for every pool: the full-level limits. */
export const TAXI_FX_CAPACITY = Object.freeze({
  streaks: FULL.streakLimit,
  smoke: FULL.smokeLimit,
  petals: FULL.petalLimit,
  sparks: FULL.sparkLimit,
  skidSegments: FULL.skidSegments,
});

/**
 * Resolve the level for this page load. An explicit `?taxi-fx=`, `?fx=` or
 * `?quality=` value wins (`low` lowers; `full`, `high`, `adaptive` or `auto`
 * keep the full budget). Otherwise the caller's `lowEnd` decision applies.
 */
export function resolveTaxiFxLevel({search = '', lowEnd = false}: {search?: string; lowEnd?: boolean} = {}): TaxiFxLevel {
  let value = '';
  try {
    const params = new URLSearchParams(search || '');
    value = (params.get('taxi-fx') ?? params.get('fx') ?? params.get('quality') ?? '').trim().toLowerCase();
  } catch {
    value = '';
  }
  if (value === 'low') return 'low';
  if (value === 'full' || value === 'high' || value === 'adaptive' || value === 'auto') return 'full';
  return lowEnd ? 'low' : 'full';
}

/**
 * The budget for a level. Reduced motion keeps the effects but cuts camera
 * shake and the field-of-view kick to a fraction, so motion stays readable.
 */
export function taxiFxBudget(level: TaxiFxLevel, {reducedMotion = false}: {reducedMotion?: boolean} = {}): TaxiFxBudget {
  const base = level === 'low' ? LOW : FULL;
  if (!reducedMotion) return base;
  return Object.freeze({...base, shakeScale: base.shakeScale * 0.3, fovKick: base.fovKick * 0.4});
}
