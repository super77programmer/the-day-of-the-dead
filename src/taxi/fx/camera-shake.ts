/**
 * Trauma-based camera shake. Impacts add trauma (0–1); trauma decays linearly
 * and the shake amplitude follows trauma squared, so small bumps stay subtle and
 * hard hits really jolt. The motion is a deterministic blend of sines, so it
 * allocates nothing and replays exactly for the same inputs.
 */
export interface ShakeOffset {
  x: number;
  y: number;
  z: number;
  roll: number;
}

export interface CameraShake {
  add(amount: number): void;
  update(dt: number): void;
  /** Writes the current offset into `out` (metres and radians). */
  sample(out: ShakeOffset): ShakeOffset;
  readonly trauma: number;
  /** Change the overall multiplier without losing trauma (level or reduced-motion change). */
  setScale(scale: number): void;
  reset(): void;
}

export interface ShakeOptions {
  /** Trauma lost per second. */
  decay?: number;
  /** Maximum lateral and vertical offset in metres at full trauma. */
  maxOffset?: number;
  /** Maximum roll in radians at full trauma. */
  maxRoll?: number;
  /** Overall multiplier (budget.shakeScale, reduced-motion scale). */
  scale?: number;
}

export function createCameraShake(options: ShakeOptions = {}): CameraShake {
  const decay = options.decay ?? 1.6;
  const maxOffset = options.maxOffset ?? 0.16;
  const maxRoll = options.maxRoll ?? 0.03;
  let scale = Math.max(0, options.scale ?? 1);
  let trauma = 0;
  let clock = 0;
  return {
    add(amount) {
      if (!Number.isFinite(amount) || amount <= 0) return;
      trauma = Math.min(1, trauma + amount);
    },
    update(dt) {
      const h = Math.max(0, Math.min(0.1, dt));
      clock += h;
      trauma = Math.max(0, trauma - decay * h);
    },
    sample(out) {
      const s = trauma * trauma * scale;
      if (s <= 0) {
        out.x = 0; out.y = 0; out.z = 0; out.roll = 0;
        return out;
      }
      out.x = maxOffset * s * (0.65 * Math.sin(clock * 37.1) + 0.35 * Math.sin(clock * 61.7 + 1.3));
      out.y = maxOffset * s * (0.6 * Math.sin(clock * 43.3 + 2.1) + 0.4 * Math.sin(clock * 29.9));
      out.z = 0;
      out.roll = maxRoll * s * Math.sin(clock * 33.7 + 0.7);
      return out;
    },
    get trauma() {
      return trauma;
    },
    setScale(next) {
      scale = Math.max(0, Number.isFinite(next) ? next : 1);
    },
    reset() {
      trauma = 0;
      clock = 0;
    },
  };
}
