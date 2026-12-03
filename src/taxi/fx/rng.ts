/**
 * Small seeded generator (mulberry32). Effects draw from one of these so a
 * given seed replays the same sparks, petals and streaks, which keeps tests and
 * captured runs repeatable.
 */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = (Math.floor(Number.isFinite(seed) ? seed : 1) >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform number in [min, max). */
export function between(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}
