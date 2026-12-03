import * as T from 'three';

/**
 * Body-panel deformation from real contact points.
 *
 * Each impact adds a dent source at its local contact point (in the body's own
 * frame, x across and z along, as the collision module reports it). Vertices
 * near a source move inward along the outward normal, with a smooth falloff
 * out to `radius`. A source keeps a plastic part (stays after the hit) and an
 * elastic part (springs back over time). The shape is written into the body
 * geometry's existing position buffer, so the cost is one pass over the
 * vertices, and only when a dent has changed.
 */
export interface DamageOptions {
  /** Dent sources kept per body; the weakest is recycled past this. */
  maxSources?: number;
  /** Dent reach in metres. */
  radius?: number;
  /** Largest total inward push on one vertex, in metres. */
  maxDepth?: number;
  /** Elastic part springs back at this rate (1/s). */
  recoverRate?: number;
  /** Share of each new dent that springs back. */
  elasticShare?: number;
}

export interface BodyDamage {
  /** True when the geometry no longer matches the last `apply`. */
  readonly dirty: boolean;
  /** Live dent sources. */
  readonly sources: number;
  /** 0 (pristine) to 1 (every source at its maximum): a damage readout for the HUD. */
  readonly total: number;
  /** Record an impact. (lx, lz) is the contact in body space; (ox, oz) the outward normal. */
  addImpact(lx: number, lz: number, ox: number, oz: number, severity: number): number;
  /** Advance the elastic recovery. */
  update(dt: number): void;
  /** Write the deformed positions if dirty. Returns true when the geometry changed. */
  apply(): boolean;
  /** Restore the pristine shape and clear all sources. */
  reset(): void;
}

/** Inward dent depth for a closing speed: nothing below a light bump, capped by `maxDepth`. */
export function dentDepth(severity: number, maxDepth = 0.22): number {
  if (!Number.isFinite(severity)) return 0;
  return Math.min(maxDepth, Math.max(0, severity - 3) * 0.014);
}

/** Smooth dent falloff: 1 at the contact, 0 at `radius`, with zero slope at both ends. */
export function dentFalloff(distance: number, radius: number): number {
  if (!(radius > 0) || distance >= radius) return 0;
  const t = 1 - Math.max(0, distance) / radius;
  return t * t;
}

export function createBodyDamage(geometry: T.BufferGeometry, options: DamageOptions = {}): BodyDamage {
  const maxSources = Math.max(1, Math.floor(options.maxSources ?? 8));
  const radius = options.radius ?? 0.55;
  const maxDepth = options.maxDepth ?? 0.22;
  const recoverRate = options.recoverRate ?? 0.35;
  const elasticShare = Math.min(1, Math.max(0, options.elasticShare ?? 0.3));

  const position = geometry.getAttribute('position') as T.BufferAttribute | undefined;
  if (!position || position.itemSize !== 3) throw new RangeError('damage needs a position attribute with three components');
  const pristine = Float32Array.from(position.array as ArrayLike<number>);
  const vertexCount = position.count;

  const lx = new Float32Array(maxSources);
  const lz = new Float32Array(maxSources);
  const nx = new Float32Array(maxSources);
  const nz = new Float32Array(maxSources);
  const plastic = new Float32Array(maxSources);
  const elastic = new Float32Array(maxSources);
  let count = 0;
  let dirty = false;

  const sourceDepth = (s: number) => plastic[s] + elastic[s];

  return {
    get dirty() {
      return dirty;
    },
    get sources() {
      return count;
    },
    get total() {
      let sum = 0;
      for (let s = 0; s < count; s++) sum += sourceDepth(s);
      return Math.min(1, sum / (maxDepth * maxSources));
    },
    addImpact(x, z, ox, oz, severity) {
      const depth = dentDepth(severity, maxDepth);
      if (depth <= 0 || !Number.isFinite(x) || !Number.isFinite(z)) return 0;
      const len = Math.hypot(ox, oz) || 1;
      const nnx = ox / len, nnz = oz / len;
      // Merge into a nearby source with the same facing, so repeated scrapes stack in one place.
      let target = -1;
      for (let s = 0; s < count; s++) {
        if (Math.hypot(lx[s] - x, lz[s] - z) < 0.25 && nx[s] * nnx + nz[s] * nnz > 0.8) {
          target = s;
          break;
        }
      }
      if (target < 0) {
        if (count < maxSources) {
          target = count++;
        } else {
          // Recycle the weakest source.
          let weakest = 0;
          for (let s = 1; s < count; s++) if (sourceDepth(s) < sourceDepth(weakest)) weakest = s;
          target = weakest;
        }
        lx[target] = x; lz[target] = z; nx[target] = nnx; nz[target] = nnz;
        plastic[target] = 0; elastic[target] = 0;
      }
      const capped = Math.max(0, Math.min(maxDepth, sourceDepth(target) + depth) - sourceDepth(target));
      plastic[target] += capped * (1 - elasticShare);
      elastic[target] += capped * elasticShare;
      dirty = true;
      return capped;
    },
    update(dt) {
      const h = Math.max(0, Math.min(0.25, dt));
      if (h === 0 || count === 0) return;
      const keep = Math.exp(-recoverRate * h);
      for (let s = 0; s < count; s++) {
        const before = elastic[s];
        elastic[s] *= keep;
        if (before - elastic[s] > 1e-5) dirty = true;
      }
    },
    apply() {
      if (!dirty) return false;
      const out = position.array as Float32Array;
      for (let v = 0; v < vertexCount; v++) {
        const i = v * 3;
        const px = pristine[i], py = pristine[i + 1], pz = pristine[i + 2];
        let dx = 0, dz = 0;
        for (let s = 0; s < count; s++) {
          const depth = sourceDepth(s);
          if (depth <= 0) continue;
          const ddx = px - lx[s], ddz = pz - lz[s];
          if (Math.abs(ddx) >= radius || Math.abs(ddz) >= radius) continue;
          const f = dentFalloff(Math.hypot(ddx, ddz), radius) * depth;
          dx -= nx[s] * f;
          dz -= nz[s] * f;
        }
        const mag = Math.hypot(dx, dz);
        if (mag > maxDepth) {
          const k = maxDepth / mag;
          dx *= k;
          dz *= k;
        }
        out[i] = px + dx;
        out[i + 1] = py;
        out[i + 2] = pz + dz;
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      dirty = false;
      return true;
    },
    reset() {
      count = 0;
      const out = position.array as Float32Array;
      out.set(pristine);
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      dirty = false;
    },
  };
}
