// Pure model for the place-reactive ambient layers (no Web Audio here, so it is cheap to test).
// Ambient layers: market murmur, church bells at dusk, distant fireworks thumps, footstep surfaces.

/** Virtual bell tower north of the plaza. No church is modelled; the bells come from off-camera. */
export const BELL_TOWER = { x: -6, z: -82 };
/** Lantern Market court: the murmur source. Matches the market music stage. */
export const MARKET_CENTRE = { x: 35, z: -55.8 };
/** Metres walked per footstep. */
export const STRIDE = 0.62;
/** Largest per-update move treated as walking. Bigger jumps are teleports (jumpTo, travel) and do not step. */
export const MAX_STEP_DISTANCE = 1.5;

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Smoothstep from a to b. */
export function smooth(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * There is no time-of-day system, so journey progress stands in for it.
 * Dusk fades in over the celebration, plazuela, and market stops (progress 0.865 to 0.925).
 * Night comes after the market, in the workshop and kitchen stretch.
 */
export const DUSK_RANGE = [0.84, 0.92];
export const NIGHT_RANGE = [0.93, 0.97];

export function duskAmount(progress) {
  return smooth(DUSK_RANGE[0], DUSK_RANGE[1], progress);
}

/** Night is the evening after dusk. Fireworks are heard only then. */
export function nightAmount(progress) {
  return smooth(NIGHT_RANGE[0], NIGHT_RANGE[1], progress);
}

/** Footstep surface for a chapter. Unknown chapters fall back to stone. */
const SURFACES = {
  market: 'cobble',
  'artisan-courtyard': 'tile',
  garden: 'grass',
  cemetery: 'grass',
  graves: 'grass',
  tomb: 'grass',
  tombs: 'grass',
  home: 'wood',
  family: 'wood',
  playroom: 'wood',
  'hearth-parlor': 'wood',
  hearthParlor: 'wood',
  kitchen: 'wood',
  workshop: 'wood',
  'music-salon': 'wood',
  musicSalon: 'wood',
  overlook: 'wood',
  upper: 'wood',
  preparation: 'wood',
};
export function surfaceFor(chapter) {
  return SURFACES[chapter] ?? 'stone';
}

/**
 * How strongly each layer should sound at a place and time (0..1 each).
 * Underworld silences the town layers entirely.
 */
export function ambientPresence({ position = [0, 0, 0], progress = 0, chapter = '', underworld = false }) {
  if (underworld) return { murmur: 0, bells: 0, fireworks: 0, surface: surfaceFor(chapter) };
  const dMarket = Math.hypot(position[0] - MARKET_CENTRE.x, position[2] - MARKET_CENTRE.z);
  const dBells = Math.hypot(position[0] - BELL_TOWER.x, position[2] - BELL_TOWER.z);
  const murmur = chapter === 'market' ? 1 : 1 - smooth(3, 26, dMarket);
  const bells = duskAmount(progress) * (1 - smooth(20, 95, dBells));
  const fireworks = nightAmount(progress);
  return { murmur, bells, fireworks, surface: surfaceFor(chapter) };
}

/** Turns walked distance into whole footsteps, carrying the remainder to the next update. */
export function createStepMeter(stride = STRIDE) {
  let carried = 0;
  return {
    /** Returns the number of steps (0..4) for this update's distance. Teleports count as zero. */
    feed(distance) {
      if (!(distance > 0) || distance > MAX_STEP_DISTANCE) return 0;
      carried += distance;
      const steps = Math.floor(carried / stride);
      carried -= steps * stride;
      return Math.min(steps, 4);
    },
    reset() {
      carried = 0;
    },
  };
}

/** Uniform random interval in [min, max] seconds. */
export function nextInterval(min, max, random = Math.random) {
  return min + (max - min) * random();
}
