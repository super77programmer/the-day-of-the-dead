/**
 * Fixed-capacity particle pool with structure-of-arrays storage.
 *
 * Every field lives in a preallocated Float32Array, and alive particles are
 * packed into indices [0, alive). A death swaps the last live particle into the
 * hole, so the renderer can upload exactly `alive` instances with no gaps and
 * no per-frame allocation. A spawn past the live limit is dropped, never grown.
 */
export interface ParticleSpec {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  /** Apparent direction and speed for stretched streaks; defaults to the velocity at spawn. */
  sx?: number;
  sy?: number;
  sz?: number;
  life: number;
  size0: number;
  size1?: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  /** Air drag (per second). */
  drag?: number;
  /** Vertical acceleration (m/s², negative pulls down). */
  gravity?: number;
  angle?: number;
  /** Spin in radians per second. */
  spin?: number;
  /** Lateral flutter amplitude (m/s²) and its angular frequency. */
  sway?: number;
  swayFreq?: number;
  phase?: number;
}

const FIELDS = [
  'px', 'py', 'pz', 'vx', 'vy', 'vz', 'sx', 'sy', 'sz', 'age', 'life', 'size0', 'size1',
  'cr', 'cg', 'cb', 'alpha', 'drag', 'gravity', 'angle', 'spin', 'sway', 'swayFreq', 'phase',
] as const;
type Field = (typeof FIELDS)[number];

export class ParticlePool {
  readonly capacity: number;
  private limitValue: number;
  private count = 0;
  private readonly store: Record<Field, Float32Array>;

  readonly px: Float32Array; readonly py: Float32Array; readonly pz: Float32Array;
  readonly vx: Float32Array; readonly vy: Float32Array; readonly vz: Float32Array;
  readonly sx: Float32Array; readonly sy: Float32Array; readonly sz: Float32Array;
  readonly age: Float32Array; readonly life: Float32Array;
  readonly size0: Float32Array; readonly size1: Float32Array;
  readonly cr: Float32Array; readonly cg: Float32Array; readonly cb: Float32Array;
  readonly alpha: Float32Array; readonly drag: Float32Array; readonly gravity: Float32Array;
  readonly angle: Float32Array; readonly spin: Float32Array;
  readonly sway: Float32Array; readonly swayFreq: Float32Array; readonly phase: Float32Array;

  constructor(capacity: number, limit = capacity) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.limitValue = Math.max(0, Math.min(this.capacity, Math.floor(limit)));
    const arrays = {} as Record<Field, Float32Array>;
    for (const field of FIELDS) arrays[field] = new Float32Array(this.capacity);
    this.store = arrays;
    this.px = arrays.px; this.py = arrays.py; this.pz = arrays.pz;
    this.vx = arrays.vx; this.vy = arrays.vy; this.vz = arrays.vz;
    this.sx = arrays.sx; this.sy = arrays.sy; this.sz = arrays.sz;
    this.age = arrays.age; this.life = arrays.life;
    this.size0 = arrays.size0; this.size1 = arrays.size1;
    this.cr = arrays.cr; this.cg = arrays.cg; this.cb = arrays.cb;
    this.alpha = arrays.alpha; this.drag = arrays.drag; this.gravity = arrays.gravity;
    this.angle = arrays.angle; this.spin = arrays.spin;
    this.sway = arrays.sway; this.swayFreq = arrays.swayFreq; this.phase = arrays.phase;
  }

  get alive(): number {
    return this.count;
  }

  get limit(): number {
    return this.limitValue;
  }

  /** Lower or raise the live limit; raising never exceeds the allocated capacity. */
  setLimit(limit: number): void {
    this.limitValue = Math.max(0, Math.min(this.capacity, Math.floor(limit)));
    if (this.count > this.limitValue) this.count = this.limitValue;
  }

  /** Returns false (and spawns nothing) when the pool is at its live limit. */
  spawn(spec: ParticleSpec): boolean {
    if (this.count >= this.limitValue) return false;
    const i = this.count++;
    const vx = spec.vx ?? 0, vy = spec.vy ?? 0, vz = spec.vz ?? 0;
    this.px[i] = spec.x; this.py[i] = spec.y; this.pz[i] = spec.z;
    this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
    this.sx[i] = spec.sx ?? vx; this.sy[i] = spec.sy ?? vy; this.sz[i] = spec.sz ?? vz;
    this.age[i] = 0;
    this.life[i] = Math.max(1e-3, spec.life);
    this.size0[i] = spec.size0;
    this.size1[i] = spec.size1 ?? spec.size0;
    this.cr[i] = spec.r; this.cg[i] = spec.g; this.cb[i] = spec.b;
    this.alpha[i] = spec.alpha;
    this.drag[i] = spec.drag ?? 0;
    this.gravity[i] = spec.gravity ?? 0;
    this.angle[i] = spec.angle ?? 0;
    this.spin[i] = spec.spin ?? 0;
    this.sway[i] = spec.sway ?? 0;
    this.swayFreq[i] = spec.swayFreq ?? 0;
    this.phase[i] = spec.phase ?? 0;
    return true;
  }

  /** Advance every live particle; dead ones are removed by swap-with-last. */
  step(dt: number): void {
    const h = Math.max(0, Math.min(0.1, dt));
    if (h === 0) return;
    let i = 0;
    while (i < this.count) {
      const age = this.age[i] + h;
      if (age >= this.life[i]) {
        this.removeAt(i);
        continue;
      }
      this.age[i] = age;
      const damping = Math.max(0, 1 - this.drag[i] * h);
      let vx = this.vx[i] * damping;
      let vy = this.vy[i] * damping + this.gravity[i] * h;
      let vz = this.vz[i] * damping;
      const sway = this.sway[i];
      if (sway !== 0) {
        const wave = Math.sin(age * this.swayFreq[i] + this.phase[i]);
        vx += wave * sway * h;
        vz += Math.cos(age * this.swayFreq[i] + this.phase[i]) * sway * h * 0.5;
      }
      this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
      this.px[i] += vx * h;
      this.py[i] += vy * h;
      this.pz[i] += vz * h;
      this.angle[i] += this.spin[i] * h;
      i++;
    }
  }

  /** Drop every particle without touching the allocation. */
  clear(): void {
    this.count = 0;
  }

  private removeAt(i: number): void {
    const last = this.count - 1;
    if (i !== last) {
      for (const field of FIELDS) {
        const array = this.store[field];
        array[i] = array[last];
      }
    }
    this.count = last;
  }
}
