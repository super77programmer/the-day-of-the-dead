/**
 * Ground-plane (x/z) rigid-body collisions with impulses.
 *
 * Bodies are oriented boxes: `yaw` turns the box about the vertical axis, with
 * local +x across the car (right) and local +z along it (forward). Detection is
 * separating-axis on the four box axes; the contact manifold holds up to two
 * incident corners. Resolution is sequential impulses with restitution and
 * Coulomb friction, applied at each contact point so an off-centre hit also
 * changes yaw. Static bodies (walls, kerbs, bollards) have zero inverse mass.
 *
 * The host owns motion: integrate pose, call `resolveCollisions`, and read the
 * returned events. Positions and yaw are not advanced inside this module.
 */
export interface Body2D {
  x: number;
  z: number;
  yaw: number;
  readonly hx: number;
  readonly hz: number;
  vx: number;
  vz: number;
  /** Yaw rate in radians per second. */
  w: number;
  readonly invMass: number;
  readonly invInertia: number;
  readonly restitution: number;
  readonly friction: number;
  readonly isStatic: boolean;
}

export interface BodyOptions {
  x?: number;
  z?: number;
  yaw?: number;
  /** Half width (local x) and half length (local z), in metres. */
  hx: number;
  hz: number;
  /** Mass in kilograms (default 1400, a loaded saloon). */
  mass?: number;
  restitution?: number;
  friction?: number;
  vx?: number;
  vz?: number;
  w?: number;
  isStatic?: boolean;
}

/** A contact expressed in a body's own frame (x across, z along), for deformation. */
export interface LocalContact {
  x: number;
  z: number;
  /** Outward surface normal of this body at the contact. */
  nx: number;
  nz: number;
}

export interface ContactEvent {
  /** Indices into the bodies array. */
  a: number;
  b: number;
  /** World contact point (midpoint of the manifold). */
  x: number;
  z: number;
  /** Normal from body a toward body b. */
  nx: number;
  nz: number;
  /** Penetration depth in metres before correction. */
  depth: number;
  /** Closing speed along the normal in m/s, measured before the impulse. */
  closingSpeed: number;
  /** Sum of normal impulses applied (kg·m/s). */
  impulse: number;
  /** Same value as closingSpeed; named for hit-severity readers. */
  severity: number;
  localA: LocalContact;
  localB: LocalContact;
}

export interface CollisionOptions {
  /** Sequential-impulse passes per step (24 converges two-point manifolds to within 1e-3 m/s). */
  iterations?: number;
  /** Contacts closing slower than this emit no event (resting or sliding contact). */
  minEventSpeed?: number;
  /**
   * Push overlapping bodies apart after the impulses (default true). A host that
   * corrects position itself, or a test that checks the pure impulse law, can switch it off.
   */
  correctPositions?: boolean;
}

const REST_SPEED = 0.5;
const SLOP = 0.01;
// Full push-out along the minimum-overlap axis separates the pair exactly; substeps keep routine overlaps small.
const CORRECTION = 1;

export function createBody(options: BodyOptions): Body2D {
  const hx = options.hx, hz = options.hz;
  if (!(hx > 0) || !(hz > 0) || !Number.isFinite(hx) || !Number.isFinite(hz)) {
    throw new RangeError('hx and hz must be finite, positive half extents');
  }
  const isStatic = options.isStatic === true;
  const mass = options.mass ?? 1400;
  if (!isStatic && !(mass > 0)) throw new RangeError('mass must be positive for a dynamic body');
  // Solid box inertia about its centre: m (w² + h²) / 12 with w = 2hx, h = 2hz.
  const inertia = isStatic ? 0 : (mass * (hx * hx + hz * hz)) / 3;
  return {
    x: options.x ?? 0,
    z: options.z ?? 0,
    yaw: options.yaw ?? 0,
    hx,
    hz,
    vx: isStatic ? 0 : (options.vx ?? 0),
    vz: isStatic ? 0 : (options.vz ?? 0),
    w: isStatic ? 0 : (options.w ?? 0),
    invMass: isStatic ? 0 : 1 / mass,
    invInertia: isStatic ? 0 : 1 / inertia,
    restitution: Math.min(1, Math.max(0, options.restitution ?? 0.25)),
    friction: Math.min(2, Math.max(0, options.friction ?? 0.35)),
    isStatic,
  };
}

/** Advance pose by the body's velocity. Call before `resolveCollisions`. */
export function integrateBodies(bodies: readonly Body2D[], dt: number): void {
  const h = Math.max(0, dt);
  for (const b of bodies) {
    if (b.isStatic) continue;
    b.x += b.vx * h;
    b.z += b.vz * h;
    b.yaw += b.w * h;
  }
}

/**
 * How many substeps a frame needs so no body moves more than `maxTravel` metres
 * in one solve. Fast cabs tunnel through thin obstacles otherwise, and a
 * shallow penetration then picks the wrong contact normal.
 */
export function substepCount(maxSpeed: number, dt: number, maxTravel = 0.2): number {
  const travel = Math.max(0, maxSpeed) * Math.max(0, dt);
  return Math.min(16, Math.max(1, Math.ceil(travel / Math.max(1e-6, maxTravel))));
}

/** Half extent of a box measured along the unit direction (nx, nz). */
function extent(b: Body2D, nx: number, nz: number): number {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  // Right axis r = (cos, -sin); forward axis f = (sin, cos).
  return b.hx * Math.abs(nx * c - nz * s) + b.hz * Math.abs(nx * s + nz * c);
}

interface ManifoldPoint {
  x: number;
  z: number;
  depth: number;
  rAx: number; rAz: number;
  rBx: number; rBz: number;
  kN: number; kT: number;
  /** Target separating speed along the normal after the step. */
  target: number;
  jn: number;
  jt: number;
}

interface Manifold {
  a: number;
  b: number;
  nx: number;
  nz: number;
  depth: number;
  closing: number;
  points: ManifoldPoint[];
}

function corners(b: Body2D, out: Float64Array): void {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  const signs: ReadonlyArray<readonly [number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) {
    const [sx, sz] = signs[k];
    const lx = sx * b.hx, lz = sz * b.hz;
    out[k * 2] = b.x + lx * c + lz * s;
    out[k * 2 + 1] = b.z - lx * s + lz * c;
  }
}

const incidentBuffer = new Float64Array(8);

/**
 * Incident-corner contacts against one reference face. `refIndex` 0 means A's
 * face (the incident corners are B's); 1 means B's face. Returns the two deepest
 * corners that lie inside the face and within its lateral extent.
 */
function gatherCorners(A: Body2D, B: Body2D, nx: number, nz: number, refIndex: 0 | 1): Array<{x: number; z: number; depth: number}> {
  const ref = refIndex === 0 ? A : B;
  const inc = refIndex === 0 ? B : A;
  const eRef = extent(ref, nx, nz);
  const tx = -nz, tz = nx;
  const eRefT = extent(ref, tx, tz);
  corners(inc, incidentBuffer);
  const found: Array<{x: number; z: number; depth: number}> = [];
  for (let k = 0; k < 4; k++) {
    const cx = incidentBuffer[k * 2], cz = incidentBuffer[k * 2 + 1];
    const along = (cx - ref.x) * nx + (cz - ref.z) * nz;
    // Penetration of this corner past the reference face, measured along the normal.
    const depth = refIndex === 0 ? eRef - along : eRef + along;
    if (depth <= 0) continue;
    const lateral = (cx - ref.x) * tx + (cz - ref.z) * tz;
    if (Math.abs(lateral) > eRefT + 0.05) continue;
    found.push({x: cx, z: cz, depth});
  }
  found.sort((p, q) => q.depth - p.depth);
  return found.slice(0, 2);
}

/** Separating-axis test. Returns the manifold for an overlapping pair, or null. */
function detect(ia: number, A: Body2D, ib: number, B: Body2D): Manifold | null {
  const dx = B.x - A.x, dz = B.z - A.z;
  const cA = Math.cos(A.yaw), sA = Math.sin(A.yaw);
  const cB = Math.cos(B.yaw), sB = Math.sin(B.yaw);
  // Candidate axes: A's right and forward, then B's right and forward.
  const axes: ReadonlyArray<readonly [number, number, 0 | 1]> = [
    [cA, -sA, 0], [sA, cA, 0], [cB, -sB, 1], [sB, cB, 1],
  ];
  let bestOverlap = Infinity, bestNx = 0, bestNz = 0, bestRef: 0 | 1 = 0;
  for (const [ax, az, ref] of axes) {
    const d = dx * ax + dz * az;
    const overlap = extent(A, ax, az) + extent(B, ax, az) - Math.abs(d);
    if (overlap < 0) return null;
    if (overlap < bestOverlap) {
      const sign = d < 0 ? -1 : 1;
      bestOverlap = overlap;
      bestNx = ax * sign;
      bestNz = az * sign;
      bestRef = ref;
    }
  }

  // Contact corners come from the incident box, measured against the reference
  // face. A tie can pick the wrong reference (a wide wall versus a car's end),
  // so fall back to the other face before resorting to the centre midpoint.
  const first = gatherCorners(A, B, bestNx, bestNz, bestRef);
  const picked = first.length > 0 ? first : gatherCorners(A, B, bestNx, bestNz, bestRef === 0 ? 1 : 0);
  if (picked.length === 0) {
    // Edge-on or grazing overlap with no corner inside either face: use the centre midpoint.
    picked.push({x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, depth: bestOverlap});
  }

  // Tangent of the contact plane, used for friction and the tangent effective mass.
  const tx = -bestNz, tz = bestNx;
  const points: ManifoldPoint[] = picked.map((c) => {
    const rAx = c.x - A.x, rAz = c.z - A.z;
    const rBx = c.x - B.x, rBz = c.z - B.z;
    const crossA = rAz * bestNx - rAx * bestNz;
    const crossB = rBz * bestNx - rBx * bestNz;
    const crossAt = rAz * tx - rAx * tz;
    const crossBt = rBz * tx - rBx * tz;
    const kN = A.invMass + B.invMass + A.invInertia * crossA * crossA + B.invInertia * crossB * crossB;
    const kT = A.invMass + B.invMass + A.invInertia * crossAt * crossAt + B.invInertia * crossBt * crossBt;
    return {x: c.x, z: c.z, depth: c.depth, rAx, rAz, rBx, rBz, kN, kT, target: 0, jn: 0, jt: 0};
  });

  return {a: ia, b: ib, nx: bestNx, nz: bestNz, depth: bestOverlap, closing: 0, points};
}

/** Relative velocity of B's contact point against A's, along the normal and tangent. */
function relative(A: Body2D, B: Body2D, p: ManifoldPoint, nx: number, nz: number): [number, number] {
  const ax = A.vx + A.w * p.rAz, az = A.vz - A.w * p.rAx;
  const bx = B.vx + B.w * p.rBz, bz = B.vz - B.w * p.rBx;
  const rx = bx - ax, rz = bz - az;
  return [rx * nx + rz * nz, rx * -nz + rz * nx];
}

function applyImpulse(A: Body2D, B: Body2D, p: ManifoldPoint, jx: number, jz: number): void {
  // Impulse J on B at its contact offset; the equal and opposite impulse goes to A.
  A.vx -= jx * A.invMass;
  A.vz -= jz * A.invMass;
  A.w -= A.invInertia * (p.rAz * jx - p.rAx * jz);
  B.vx += jx * B.invMass;
  B.vz += jz * B.invMass;
  B.w += B.invInertia * (p.rBz * jx - p.rBx * jz);
}

/**
 * Detect, resolve and separate every overlapping pair. Mutates the dynamic
 * bodies' velocities and positions and returns one event per contact that
 * closes faster than `minEventSpeed`.
 */
export function resolveCollisions(bodies: Body2D[], options: CollisionOptions = {}): ContactEvent[] {
  const iterations = Math.max(1, Math.floor(options.iterations ?? 24));
  const minEventSpeed = options.minEventSpeed ?? 0.6;
  const correctPositions = options.correctPositions !== false;
  const manifolds: Manifold[] = [];

  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const A = bodies[i], B = bodies[j];
      if (A.isStatic && B.isStatic) continue;
      const reach = Math.hypot(A.hx, A.hz) + Math.hypot(B.hx, B.hz);
      if (Math.hypot(B.x - A.x, B.z - A.z) > reach) continue;
      const m = detect(i, A, j, B);
      if (m) manifolds.push(m);
    }
  }
  if (manifolds.length === 0) return [];

  // Initial closing speed and restitution target, measured before any impulse.
  for (const m of manifolds) {
    const A = bodies[m.a], B = bodies[m.b];
    const e = Math.max(A.restitution, B.restitution);
    let closing = 0;
    for (const p of m.points) {
      const [vn] = relative(A, B, p, m.nx, m.nz);
      if (-vn > closing) closing = -vn;
      p.target = vn < -REST_SPEED ? -e * vn : 0;
    }
    m.closing = closing;
  }

  for (let pass = 0; pass < iterations; pass++) {
    for (const m of manifolds) {
      const A = bodies[m.a], B = bodies[m.b];
      for (const p of m.points) {
        const [vn] = relative(A, B, p, m.nx, m.nz);
        // Normal: accumulate and clamp so contacts only push apart.
        const lambda = (p.target - vn) / Math.max(1e-9, p.kN);
        const nextN = Math.max(0, p.jn + lambda);
        const dn = nextN - p.jn;
        p.jn = nextN;
        applyImpulse(A, B, p, m.nx * dn, m.nz * dn);
        // Friction: opposes sliding within the Coulomb cone of the normal impulse.
        const [, vt] = relative(A, B, p, m.nx, m.nz);
        const tx = -m.nz, tz = m.nx;
        const lt = -vt / Math.max(1e-9, p.kT);
        const limit = Math.min(A.friction, B.friction) * p.jn;
        const nextT = Math.max(-limit, Math.min(limit, p.jt + lt));
        const dtImp = nextT - p.jt;
        p.jt = nextT;
        applyImpulse(A, B, p, tx * dtImp, tz * dtImp);
      }
    }
  }

  // Events are built from the pose the contact was resolved in, before the
  // positional correction below moves the bodies apart.
  const events: ContactEvent[] = [];
  for (const m of manifolds) {
    if (m.closing < minEventSpeed) continue;
    const A = bodies[m.a], B = bodies[m.b];
    let px = 0, pz = 0, impulse = 0;
    for (const p of m.points) {
      px += p.x; pz += p.z; impulse += p.jn;
    }
    const count = m.points.length;
    px /= count; pz /= count;
    events.push({
      a: m.a,
      b: m.b,
      x: px,
      z: pz,
      nx: m.nx,
      nz: m.nz,
      depth: m.depth,
      closingSpeed: m.closing,
      impulse,
      severity: m.closing,
      localA: toLocal(A, px, pz, m.nx, m.nz),
      localB: toLocal(B, px, pz, -m.nx, -m.nz),
    });
  }

  if (correctPositions) for (const m of manifolds) {
    const A = bodies[m.a], B = bodies[m.b];
    const over = Math.max(0, m.depth - SLOP) * CORRECTION;
    const inv = A.invMass + B.invMass;
    if (over > 0 && inv > 0) {
      A.x -= m.nx * over * (A.invMass / inv);
      A.z -= m.nz * over * (A.invMass / inv);
      B.x += m.nx * over * (B.invMass / inv);
      B.z += m.nz * over * (B.invMass / inv);
    }
  }
  return events;
}

/** Express a world point and outward normal in a body's own frame. */
export function toLocal(b: Body2D, x: number, z: number, nx: number, nz: number): LocalContact {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  const dx = x - b.x, dz = z - b.z;
  return {
    x: dx * c - dz * s,
    z: dx * s + dz * c,
    nx: nx * c - nz * s,
    nz: nx * s + nz * c,
  };
}
