/**
 * The lantern procession: the walk the named recipient leads from the Arrival Terrace, through the
 * entrance arch and along the Paseo de las Campanas, back across the terrace and down the marigold
 * promenade into the Gran Teatro, ending in the reserved seat beside the visitor.
 *
 * This replaces a 16.2 m straight line down x=58 that never went near the arch, the cross street or
 * any of the festival city, so the procession passed none of the things it was supposed to show. The
 * waypoints below are world x/z and were chosen against the live collision model, not drawn by hand
 * and hoped for: tests/afterlife-procession.test.mjs walks every 0.05 m of the polyline through
 * `afterlifeWalkable` (the exact predicate runtime.ts applies to a candidate step), through
 * `blockedAt` against the drawn scene's colliders at the runtime's own 0.24 m body radius, and
 * through the seat obstacles the auditorium pushes visitors out of. Nothing here is a camera position
 * - the recipient is placed by these coordinates and the visitor follows behind her.
 *
 * Deliberate choices worth keeping:
 *   The route goes out along the NORTH side of the cross street (z -104.4) and returns along the
 *   SOUTH side (z -106.6), so the procession reads as walking down a street and back, not as
 *   retracing one line. Both sides clear the shop back walls at z -103.48 and the marigold planters
 *   at z -108.44.
 *   The turnaround is at x 90.2, past the market/bakery pair, rather than at the foot of the bell
 *   tower. The tower is 13 m tall and already closes the street view from the arch (pinned by
 *   tests/afterlife-remaster.test.mjs), so walking the last 10 m to its base and back added 25 m of
 *   procession for no new view.
 *   The final approach comes down the CENTRAL AISLE at x 58 and only then slides west to the
 *   reserved seat at constant z -119.4. The stalls seat at local x = -(1.8 + col*1.04) with a 0.58 m
 *   obstacle each, so the aisle centre is 1.8 m from the nearest chair - clear of the 0.88 m push-out
 *   the runtime applies - while a diagonal cut to the seat would drive her through the row-9 and
 *   row-7 chairs. The reserved seat itself carries no obstacle, and its neighbours are 1.04 m and
 *   1.08 m away.
 *   The return leg passes SOUTH of the terrace altar (x 60.97..64.23, z -107.6..-105.6) rather than
 *   north of it, because the outbound leg already uses the north side.
 *
 * `stage` keeps exactly the three values main.ts's escort tracker already branches on
 * ('terrace' | 'promenade' | 'concert'), so the caption stays correct without a shared UI change.
 * `place` is additive: a human-readable name for the leg, free for the tour interface to surface as
 * per-leg captions if AI 5 wants finer text than the single "Walking toward Plaza de los Ancestros".
 */

/** World x/z waypoints, in walking order. Arc lengths and progress fractions are derived below. */
export const PROCESSION_WAYPOINTS = [
  [58.00, -103.20],  // the lantern is handed over on the Arrival Terrace
  [63.40, -103.20],  // east across the terrace paving, inside the candle ring
  [67.40, -104.20],  // crossing the ring through its due-east gap
  [69.90, -105.30],  // the arch mouth
  [70.45, -105.50],  // under the arch, on the gate centreline
  [74.00, -105.50],  // through onto the Paseo de las Campanas
  [86.00, -105.50],  // the cross street, with the bell tower closing it ahead
  [88.80, -104.60],  // outbound on the north side, past the market and customs fronts
  [90.20, -105.50],  // turnaround at the east end of the street
  [88.80, -106.50],  // inbound on the south side, past the bakery and cantina fronts
  [74.00, -106.50],  // west along the south side of the cross street
  [70.45, -106.10],  // back under the arch
  [68.20, -106.80],  // south-west off the cross street, east of the altar
  [65.60, -109.10],  // turning west, north of the 315 degree candle group
  [63.15, -109.10],  // west along z -109.1, leaving that flower to the south
  [62.30, -110.40],  // cutting south-west, now west of the candle group
  [60.20, -110.65],  // the promenade mouth
  [58.00, -112.60],  // back on the processional axis the terrace keeps clear
  [58.00, -114.60],  // the opera's north entrance
  [58.00, -119.40],  // down the central aisle of the stalls
  [56.20, -119.40],  // the reserved seat beside the visitor
];

/** Named legs, each ending at the waypoint index given. Used for captions and for view assertions. */
export const PROCESSION_LEGS = [
  {name: 'Arrival Terrace', to: 2, stage: 'terrace'},
  {name: 'Entrance arch', to: 5, stage: 'promenade'},
  {name: 'Paseo de las Campanas', to: 9, stage: 'promenade'},
  {name: 'Return along the cross street', to: 12, stage: 'promenade'},
  {name: 'Arrival Terrace', to: 16, stage: 'promenade'},
  {name: 'Marigold promenade', to: 18, stage: 'promenade'},
  {name: 'Gran Teatro de los Recuerdos', to: 20, stage: 'concert'},
];

/**
 * Ceremonial pace in m/s. The app's own free-explore walk is 2.35-3.6 m/s (runtime.ts:224 and :276),
 * so this is deliberately slower: a procession the visitor is carried along beside, not a commute.
 * The escort duration is derived from it, so lengthening the route lengthens the walk instead of
 * silently making the recipient jog.
 */
export const PROCESSION_PACE = 1.3;

/** Cumulative arc length at each waypoint; entry i is the distance travelled by waypoint i. */
export const PROCESSION_CUMULATIVE = PROCESSION_WAYPOINTS.map((_, i) => {
  let total = 0;
  for (let j = 1; j <= i; j++) {
    total += Math.hypot(PROCESSION_WAYPOINTS[j][0] - PROCESSION_WAYPOINTS[j - 1][0],
      PROCESSION_WAYPOINTS[j][1] - PROCESSION_WAYPOINTS[j - 1][1]);
  }
  return total;
});

/**
 * Heading she settles on in the reserved seat: due south down the auditorium toward the stage.
 * The model faces -z at rotation.y = PI, which is the stage from the stalls.
 */
export const ARRIVAL_YAW = -Math.PI;

/** Total route length in metres. */
export const PROCESSION_LENGTH = PROCESSION_CUMULATIVE[PROCESSION_CUMULATIVE.length - 1];

/** How long the walk takes at `PROCESSION_PACE`, in seconds. escort-clock.mjs drives progress with this. */
export const PROCESSION_SECONDS = PROCESSION_LENGTH / PROCESSION_PACE;

/** The leg a distance along the route falls in. */
export function processionLegAt(distance) {
  for (const leg of PROCESSION_LEGS) {
    if (distance <= PROCESSION_CUMULATIVE[leg.to] + 1e-9) return leg;
  }
  return PROCESSION_LEGS[PROCESSION_LEGS.length - 1];
}

/**
 * Position and heading at a distance along the route. `yaw` follows the tangent using the model's own
 * convention (rotation.y = PI faces -z, so yaw = atan2(dx, dz)), smoothed across a waypoint so she
 * does not snap at each corner.
 */
export function processionAtDistance(distance) {
  const d = Math.max(0, Math.min(PROCESSION_LENGTH, distance));
  let i = 1;
  while (i < PROCESSION_CUMULATIVE.length - 1 && PROCESSION_CUMULATIVE[i] < d) i++;
  const [ax, az] = PROCESSION_WAYPOINTS[i - 1];
  const [bx, bz] = PROCESSION_WAYPOINTS[i];
  const span = PROCESSION_CUMULATIVE[i] - PROCESSION_CUMULATIVE[i - 1] || 1;
  const t = (d - PROCESSION_CUMULATIVE[i - 1]) / span;
  const x = ax + (bx - ax) * t;
  const z = az + (bz - az) * t;
  // Blend this segment's heading with the next one over the last 0.9 m, so corners are rounded.
  const heading = (from, to) => Math.atan2(PROCESSION_WAYPOINTS[to][0] - PROCESSION_WAYPOINTS[from][0],
    PROCESSION_WAYPOINTS[to][1] - PROCESSION_WAYPOINTS[from][1]);
  let yaw = heading(i - 1, i);
  const smoothstep = u => u * u * (3 - 2 * u);
  if (i < PROCESSION_WAYPOINTS.length - 1) {
    const next = heading(i, i + 1);
    let turn = next - yaw;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    yaw += turn * smoothstep(Math.max(0, Math.min(1, (t - (1 - 0.9 / span)) / (0.9 / span))));
  } else {
    // The last 1.8 m is the slide west into the reserved seat. She must not arrive still facing west:
    // she sits facing the stage. Blend to ARRIVAL_YAW across that slide, so the turn happens while she
    // is walking and she is already square to the stage when the seated pose engages. -PI is the same
    // orientation as PI (due south, down the auditorium toward the stage) and is the short way round
    // from heading west, so she turns through south-west rather than spinning three quarters of a turn.
    let turn = ARRIVAL_YAW - yaw;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    yaw += turn * smoothstep(Math.max(0, Math.min(1, t)));
  }
  return {x, z, yaw, distance: d, leg: processionLegAt(d)};
}

/**
 * Position and heading at a normalised progress 0..1, mapped linearly to distance so the pace is
 * constant for the whole walk. Progress fractions are never hardcoded: they follow from the arc
 * lengths above, so editing a waypoint retimes every leg consistently.
 */
export function processionAtProgress(progress) {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  return processionAtDistance(p * PROCESSION_LENGTH);
}

/**
 * The fraction of the walk completed when the recipient reaches waypoint `index`. Lets callers place
 * an event at a landmark ("she is under the arch") without measuring the polyline again.
 */
export function processionProgressAtWaypoint(index) {
  const i = Math.max(0, Math.min(PROCESSION_CUMULATIVE.length - 1, index));
  return PROCESSION_CUMULATIVE[i] / PROCESSION_LENGTH;
}
