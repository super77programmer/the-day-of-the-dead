/**
 * Free-roam vistas: an optional fly-over above the rooftops of the living town,
 * and three gentle landmark orbits.
 *
 * Everything here is pure data + pure timing. The runtime owns the camera; this
 * module only says *where the shot is* at a given second, so it can be tested
 * without a renderer and can never fight the visitor for control:
 *
 *  - `flyOverFrame(seconds)` is a bounded Catmull-Rom path over the town that
 *    starts and ends on real standing poses (the threshold at dusk, the memorial),
 *    so entering and leaving the shot never warps the camera.
 *  - `orbitFrame(landmark, seconds)` is a slow circular drift around a landmark
 *    anchor, used when the visitor stands still at that landmark.
 *  - `flightKeyCancels(key)` is the "any key skips" rule, spelled out once.
 *
 * No three.js import: this file stays loadable straight from `node --test`.
 */

/** The dusk fly-over: high enough to clear the rooftops, low enough to read faces. */
export const FLY_OVER = {
  seconds: 9,
  /** Seconds of grace before the shot settles onto the visitor's default view. */
  settleSeconds: 1.2,
  /** The shot starts a little above the threshold so the first frame is legible. */
  startHeight: 3.1,
  peakHeight: 12.4,
  /** The hero vista: the memorial garden with the whole town behind it. */
  vista: { position: [54.5, 7.6, -8.1], target: [57.9, 0.05, -1.06], fov: 50 },
};

const ROOF_LINE = 6.2;

/**
 * Five points over the living town: threshold → Calle de las flores → the villa
 * roofline → the celebration courtyard → the memorial vista. Heights were chosen
 * against the tallest street geometry (roof line ~6 m) so the shot reads as
 * "over the rooftops" without ever clipping a wall.
 */
const FLY_OVER_POINTS = [
  { at: 0, position: [0, 3.1, 7.9], target: [0, 2.35, -2], fov: 46 },
  { at: .24, position: [.4, 11.2, -6.5], target: [.1, 2.2, -30], fov: 50 },
  { at: .48, position: [-9.5, 14.6, -12], target: [-16, 3.4, -30], fov: 52 },
  { at: .68, position: [-13.5, 13.2, -32], target: [-22, 3.2, -40], fov: 52 },
  { at: .85, position: [11, 11.4, -40], target: [38, 2.6, -46], fov: 51 },
  { at: 1, position: FLY_OVER.vista.position, target: FLY_OVER.vista.target, fov: FLY_OVER.vista.fov },
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const p = clamp(t, 0, 1);
  return p * p * (3 - 2 * p);
};

/** Catmull-Rom through four scalars, clamped so the path cannot overshoot its corridor. */
function catmull(p0, p1, p2, p3, t, min, max) {
  const t2 = t * t, t3 = t2 * t;
  const value = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  return clamp(value, min, max);
}

const POSE_KEYS = ['position', 'target'];

function samplePath(points, progress) {
  const p = clamp(progress, 0, 1);
  let index = 0;
  while (index < points.length - 2 && p > points[index + 1].at) index++;
  const current = points[index], next = points[index + 1];
  const previous = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 2)];
  const span = Math.max(1e-6, next.at - current.at);
  const local = clamp((p - current.at) / span, 0, 1);
  const pose = {};
  for (const key of POSE_KEYS) {
    pose[key] = [0, 1, 2].map((axis) => {
      // Clamp the interpolation to the two bracketing keys on every axis: a
      // Catmull-Rom can overshoot on a sharp turn, and this shot must never
      // swing behind a wall or dip below the street.
      const a = current[key][axis], b = next[key][axis];
      return catmull(previous[key][axis], a, b, after[key][axis], local, Math.min(a, b), Math.max(a, b));
    });
  }
  pose.fov = lerp(current.fov, next.fov, local);
  return pose;
}

/**
 * The fly-over shot at a given second. Returns `{position,target,fov,progress,
 * landed,active}`; `landed` is true on the final frame, where the pose is exactly
 * `FLY_OVER.vista`, so the runtime can hand the camera back with no snap.
 */
export function flyOverFrame(seconds, total = FLY_OVER.seconds) {
  const span = Math.max(0.05, finite(total, FLY_OVER.seconds));
  const s = clamp(finite(seconds), 0, span);
  const progress = s / span;
  // The last stretch eases into the vista so the stop is a settle, not a halt.
  // One continuous glide: the last fifth eases in rather than parking early.
  const travel = progress;
  const pose = samplePath(FLY_OVER_POINTS, travel);
  const landed = s >= span;
  return {
    seconds: s,
    progress,
    position: landed ? [...FLY_OVER.vista.position] : pose.position,
    target: landed ? [...FLY_OVER.vista.target] : pose.target,
    fov: landed ? FLY_OVER.vista.fov : pose.fov,
    landed,
    active: !landed,
  };
}

/** Any key at all skips the fly-over; pointer presses and wheel count as "any key" too. */
export function flightKeyCancels(key) {
  if (typeof key !== 'string') return false;
  // Modifier-only presses are part of holding a chord, not a request to skip.
  if (key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta' || key === 'CapsLock') return false;
  return true;
}

/**
 * Three living-town landmarks that earn a slow orbit. Each anchor is a pose the
 * visitor can actually stand in, so an orbit is always a small drift around a view
 * they already chose — never a cut to somewhere new.
 */
export const LANDMARK_VISTAS = [
  {
    id: 'celebration-courtyard',
    name: 'Celebration courtyard',
    anchor: { position: [-9.2, 1.75, -31], target: [-9.2, 1.9, -34.5] },
    radius: 1.15,
    height: 0.32,
    seconds: 26,
    fovSwing: 1.4,
  },
  {
    id: 'lantern-market',
    name: 'The lantern market',
    anchor: { position: [55.8, 1.75, -10.2], target: [55.8, 1.45, -5] },
    radius: 1.05,
    height: 0.26,
    seconds: 30,
    fovSwing: 1.2,
  },
  {
    id: 'memorial-garden',
    name: 'A final light',
    anchor: { position: [54.5, 1.75, -8.1], target: [57.9, 0.05, -1.06] },
    radius: 0.9,
    height: 0.2,
    seconds: 24,
    fovSwing: 1.0,
  },
];

const vistaById = new Map(LANDMARK_VISTAS.map((vista) => [vista.id, vista]));

/** The landmark nearest a standing pose, or null when the visitor is elsewhere. */
export function nearbyVista(position, { maxDistance = 5.5 } = {}) {
  if (!Array.isArray(position) || position.length !== 3) return null;
  // Positions are [x, y, z]: the middle slot is height, never depth.
  const [x, , z] = position;
  let best = null, bestDistance = Infinity;
  for (const vista of LANDMARK_VISTAS) {
    const [ax, , az] = vista.anchor.position;
    const distance = Math.hypot(x - ax, z - az);
    if (distance < bestDistance) { bestDistance = distance; best = vista; }
  }
  return best && bestDistance <= maxDistance ? best : null;
}

/**
 * A landmark orbit. Slow enough to read as breathing, bounded to a metre and a
 * bit so it can never become a cutaway, and it returns exact zeros when idle.
 */
export function orbitFrame(vista, seconds) {
  if (!vista) return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 0, active: false };
  const t = finite(seconds);
  const period = Math.max(4, finite(vista.seconds, 26));
  const angle = (t / period) * Math.PI * 2;
  const radius = finite(vista.radius, 1);
  const anchor = vista.anchor;
  const height = finite(vista.height, .25);
  // A circle in the horizontal plane, plus a slow vertical breath that returns
  // to zero over the same period so the loop has no visible seam.
  // A true circle around the anchor: the radius is the furthest the camera ever
  // leaves the pose the visitor chose, in any direction.
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle * 2) * height,
    z: Math.sin(angle) * radius,
    yaw: Math.sin(angle) * 0.006,
    pitch: Math.cos(angle) * 0.0025,
    fov: Math.sin(angle) * finite(vista.fovSwing, 1) * 0.5,
    active: true,
    anchor,
  };
}

/** Whether the town is currently showing the living world (the fly-over's subject). */
export function flyOverAllowed(state = {}) {
  return !state.underworldExplore && !state.lanternFinale && !state.paused && !state.studies && state.motion !== false;
}
