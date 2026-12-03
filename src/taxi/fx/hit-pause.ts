/**
 * Hard-hit pause. A closing speed at or above the threshold freezes the ride
 * simulation for `pauseSeconds`, after a short hit-stop. The clock is real time
 * (the caller passes unscaled frame time), so the pause still runs out while
 * the simulation is frozen. A cooldown stops a scrape from re-triggering it.
 */
export interface HitPauseOptions {
  /** Closing speed (m/s) that counts as a hard hit. */
  threshold?: number;
  /** Total frozen time for a hard hit. */
  pauseSeconds?: number;
  /** The first part of the freeze, for a sharper impact beat. */
  hitStopSeconds?: number;
  /** Minimum real time between two triggers. */
  cooldownSeconds?: number;
}

export interface HitPause {
  /** Returns true when this impact starts a pause. */
  hit(severity: number): boolean;
  update(realDt: number): void;
  /** True while the simulation must not advance. */
  readonly paused: boolean;
  /** True during the first, sharper part of the freeze. */
  readonly hitStop: boolean;
  /** Simulation time scale to apply this frame: 0 while frozen, 1 otherwise. */
  readonly simulationScale: number;
  readonly triggers: number;
  reset(): void;
}

export function createHitPause(options: HitPauseOptions = {}): HitPause {
  const threshold = options.threshold ?? 8;
  const pauseSeconds = Math.max(0, options.pauseSeconds ?? 0.8);
  const hitStopSeconds = Math.min(pauseSeconds, Math.max(0, options.hitStopSeconds ?? 0.09));
  const cooldownSeconds = Math.max(0, options.cooldownSeconds ?? 2.5);
  let remaining = 0;
  let stop = 0;
  let cooldown = 0;
  let triggers = 0;
  return {
    hit(severity) {
      if (!Number.isFinite(severity) || severity < threshold || cooldown > 0) return false;
      remaining = Math.max(remaining, pauseSeconds);
      stop = Math.max(stop, hitStopSeconds);
      cooldown = cooldownSeconds;
      triggers++;
      return true;
    },
    update(realDt) {
      const h = Math.max(0, Math.min(0.25, realDt));
      remaining = Math.max(0, remaining - h);
      stop = Math.max(0, stop - h);
      cooldown = Math.max(0, cooldown - h);
    },
    get paused() {
      return remaining > 0;
    },
    get hitStop() {
      return stop > 0;
    },
    get simulationScale() {
      return remaining > 0 ? 0 : 1;
    },
    get triggers() {
      return triggers;
    },
    reset() {
      remaining = 0; stop = 0; cooldown = 0;
    },
  };
}
