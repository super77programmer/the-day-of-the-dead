/**
 * Seeded, periodic (tileable) noise for procedural textures.
 *
 * Only +, -, *, /, floor, abs and sqrt are used. Those are correctly rounded IEEE operations, so the same
 * seed produces bit-identical texture bytes on every JavaScript engine. Math.sin/exp/pow are avoided
 * because their last bits are implementation-defined.
 */

/** Integer hash of a lattice point to [0, 1). */
export function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Positive modulo for lattice wrap-around. */
export function wrap(i: number, cells: number): number {
  const r = i % cells;
  return r < 0 ? r + cells : r;
}

/**
 * Value noise on a torus with `cu` x `cv` lattice cells per unit square. `u` and `v` are in [0, 1).
 * Because the lattice wraps, the texture tiles seamlessly.
 */
export function vnoise(u: number, v: number, cu: number, cv: number, seed: number): number {
  const x = u * cu, y = v * cv;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const ax = wrap(x0, cu), bx = wrap(x0 + 1, cu);
  const ay = wrap(y0, cv), by = wrap(y0 + 1, cv);
  const a = hash2(ax, ay, seed), b = hash2(bx, ay, seed);
  const c = hash2(ax, by, seed), d = hash2(bx, by, seed);
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sy;
}

/** Fractal (fBm) noise: `octaves` layers, each with twice the lattice frequency and half the amplitude. */
export function fbm(u: number, v: number, baseCells: number, octaves: number, seed: number): number {
  let sum = 0, amp = 1, norm = 0, cells = baseCells;
  for (let o = 0; o < octaves; o++) {
    sum += amp * vnoise(u, v, cells, cells, seed + o * 101);
    norm += amp;
    amp *= 0.5;
    cells *= 2;
  }
  return sum / norm;
}

/** Fractional part, always in [0, 1). */
export function fract(x: number): number {
  return x - Math.floor(x);
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Periodic cellular noise. Returns the distances to the nearest and second-nearest feature points.
 * Feature points come from `hash2`, one per cell of a `cells` x `cells` torus.
 */
export function voronoi(u: number, v: number, cells: number, seed: number): { f1: number; f2: number; cell: number } {
  const x = u * cells, y = v * cells;
  const ix = Math.floor(x), iy = Math.floor(y);
  let f1 = 1e9, f2 = 1e9, cell = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = ix + i, cy = iy + j;
      const px = cx + hash2(wrap(cx, cells), wrap(cy, cells), seed);
      const py = cy + hash2(wrap(cx, cells), wrap(cy, cells), seed + 7919);
      const dx = px - x, dy = py - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        cell = hash2(wrap(cx, cells), wrap(cy, cells), seed + 104729);
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return { f1, f2, cell };
}
