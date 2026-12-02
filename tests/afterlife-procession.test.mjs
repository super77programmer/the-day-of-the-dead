import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeWalkable, afterlifeRegion, TERRACE_BOUNDS} from './helpers/afterlife-walkable.mjs';
import {avenueFacades, crossStreet, bellTower, streetBandStage, crossStreetRoundel, districtSolids} from '../src/world/afterlife-layout.mjs';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {createEscortClock, ESCORT_SECONDS} from '../src/world/escort-clock.mjs';
import {concertPosition, concertLook} from '../src/world/afterlife-concert.mjs';
import {
  PROCESSION_WAYPOINTS, PROCESSION_LENGTH, PROCESSION_SECONDS, PROCESSION_PACE, PROCESSION_LEGS,
  processionAtDistance, processionAtProgress, processionProgressAtWaypoint,
} from '../src/world/afterlife-procession.mjs';

/**
 * The lantern procession: the walk the named recipient leads from the Arrival Terrace, through the
 * entrance arch, along the Paseo de las Campanas and back to the opera's north entrance.
 *
 * This replaced a closed-form 16.2 m straight line down x=58 from z=-103.2 to z=-119.4. That line was
 * walkable and collision-free, and it was still wrong: it ran 12 m west of the entrance arch, never
 * entered the cross street the arch was built to open onto, and passed no shops, no street activity
 * and no view of the bell tower. The brief asks for an intentional procession through a festival city
 * with views of the destination along the way, so the route now covers the city - and this file is
 * what keeps it honest, because a longer route through a furnished city has far more ways to be wrong
 * than a straight line down an empty axis.
 *
 * Everything here is checked against the app's own movement model, analytically, with no scene build:
 * `afterlifeWalkable` is the exact predicate runtime.ts applies to a candidate step, and the obstacle
 * set below is the one runtime.ts pushes the visitor out of. So these numbers are the runtime's own
 * rules, not a re-implementation of them.
 *
 * NOT covered here, and not claimed: whether the procession LOOKS right. No browser or renderer was
 * available, so nobody has watched her walk it. See the report.
 */

const BODY = 0.55;          // the recipient's own radius in world-of-the-dead.ts actorSpaces
const CITIZEN_RADIUS = 0.42;
const NO_OVERLAP = BODY + CITIZEN_RADIUS;

// runtime.ts pushes the visitor out of this exact box; it is the terrace altar's collider.
const ALTAR_PUSHOUT = [60.97, 64.23, -107.6, -105.6];
// The altar's DRAWN box, measured from the built scene: y 82.00..82.96, so it is waist high and solid
// to the eye, but it has no collider and the push-out above sits 0.6 m north of it. Walking into the
// drawn altar is invisible to `afterlifeWalkable`, so it is checked separately here.
const ALTAR_DRAWN = [61.20, 64.00, -108.20, -106.90];

// The six citizens who form the guard of honour on the terrace (world-of-the-dead.ts:296-302).
const CITIZENS = [[54.2, -100.5], [61.8, -100.5], [52.8, -105.0], [63.2, -105.0], [55.0, -109.2], [61.0, -109.2]];

/**
 * The ring of columns, candles and flowers around the terrace, derived from the same rule the source
 * uses (world-of-the-dead.ts:220-226) rather than restated as numbers, so a change to the ring moves
 * this test with it. The rule skips the due-east, due-west and due-south sectors, which is what keeps
 * the processional axis clear - the route is built to cross the ring through those gaps.
 */
const TERRACE_RING = (() => {
  const features = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.42 || (Math.abs(Math.sin(a)) > 0.9 && Math.abs(Math.cos(a)) < 0.3)) continue;
    const rx = Math.cos(a) * 9.6, rz = Math.sin(a) * 9.6;
    features.push({kind: 'column', x: 58 + rx, z: -104 + rz, r: 0.26});
    features.push({kind: 'candle', x: 58 + rx * 0.92, z: -104 + rz * 0.92, r: 0.18});
    features.push({kind: 'flower', x: 58 + rx * 0.86, z: -104 + rz * 0.86, r: 0.09});
  }
  return features;
})();

const STEP = 0.05;
const samples = [];
for (let d = 0; d <= PROCESSION_LENGTH + 1e-9; d += STEP) samples.push(processionAtDistance(d));

const segmentDistance = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
};
/** Distance from a point to the route polyline, so an obstacle is tested against the whole walk. */
const distanceToRoute = (x, z) => {
  let min = Infinity;
  for (let i = 1; i < PROCESSION_WAYPOINTS.length; i++) {
    min = Math.min(min, segmentDistance(x, z,
      PROCESSION_WAYPOINTS[i - 1][0], PROCESSION_WAYPOINTS[i - 1][1],
      PROCESSION_WAYPOINTS[i][0], PROCESSION_WAYPOINTS[i][1]));
  }
  return min;
};
const boxGap = (x, z, b) => (x > b[0] && x < b[1] && z > b[2] && z < b[3])
  ? -Math.min(x - b[0], b[1] - x, z - b[2], b[3] - z)
  : Math.max(Math.min(Math.abs(x - b[0]), Math.abs(x - b[1])), Math.min(Math.abs(z - b[2]), Math.abs(z - b[3])));

test('the procession stays on ground the runtime would accept, for its whole length', () => {
  const off = samples.filter(s => !afterlifeWalkable(s.x, s.z));
  assert.equal(off.length, 0, off.slice(0, 6)
    .map(s => `(${s.x.toFixed(2)},${s.z.toFixed(2)}) is ${afterlifeRegion(s.x, s.z)}`).join('; '));
  assert.ok(PROCESSION_LENGTH > 60,
    `the route is only ${PROCESSION_LENGTH.toFixed(1)} m; the point of replacing the 16.2 m straight walk was to cover the city`);
  // Continuity: no teleport. Consecutive samples must be one step apart, and the polyline must be connected.
  for (let i = 1; i < samples.length; i++) {
    const step = Math.hypot(samples[i].x - samples[i - 1].x, samples[i].z - samples[i - 1].z);
    assert.ok(step <= STEP * 1.001, `the route jumps ${step.toFixed(3)} m between samples ${i - 1} and ${i}`);
  }
});

test('the procession goes through the entrance arch and along the cross street it opens onto', () => {
  const gate = avenueFacades.gate;
  // She must pass through the arch twice - out and back. Detected as contiguous runs of samples inside
  // the gate's own 0.7 m depth rather than as sign changes across its centreline, because a waypoint
  // sits exactly on the centreline and a sign test counts that touch as two crossings.
  const runs = [];
  let run = null;
  for (const s of samples) {
    const inside = Math.abs(s.x - gate.x) <= gate.depth / 2;
    if (inside && !run) run = [s];
    else if (inside) run.push(s);
    else if (run) {runs.push(run); run = null;}
  }
  if (run) runs.push(run);
  assert.equal(runs.length, 2,
    `the route passes through the arch ${runs.length} times, expected out and back`);
  // The jambs are 4.2 m apart and districtBlocked inflates every solid by 0.28 m, so the walkable
  // mouth is 3.64 m wide; the whole of each pass must be inside it, not just where it crosses.
  const mouth = gate.opening / 2 - 0.28;
  for (const [i, r] of runs.entries()) {
    const worst = Math.max(...r.map(s => Math.abs(s.z - gate.z)));
    assert.ok(worst <= mouth,
      `pass ${i + 1} through the arch reaches ${(worst).toFixed(3)} m off the gate centreline, `
      + `outside the ${mouth.toFixed(2)} m half-mouth`);
    assert.ok(r.length * STEP > gate.depth * 0.6,
      `pass ${i + 1} only spends ${(r.length * STEP).toFixed(2)} m inside a ${gate.depth} m deep arch`);
  }
  assert.ok(runs[0][0].distance < runs[1][0].distance, 'the outbound pass must come before the return');
  // And it must actually use the cross street, not just clip its corner.
  const onStreet = samples.filter(s => s.x >= crossStreet[0] && s.x <= crossStreet[1]
    && s.z >= crossStreet[2] && s.z <= crossStreet[3]);
  const streetMetres = onStreet.length * STEP;
  assert.ok(streetMetres > 30,
    `only ${streetMetres.toFixed(1)} m of the route is on the Paseo de las Campanas`);
  const farthestEast = Math.max(...samples.map(s => s.x));
  assert.ok(farthestEast > 88,
    `the procession only reaches x ${farthestEast.toFixed(1)}; it should walk the street toward the bell tower`);
  assert.ok(farthestEast < bellTower.front - 1,
    `the procession reaches x ${farthestEast.toFixed(1)}, into the bell tower at ${bellTower.front}`);
});

test('the procession does not walk through the altar, the guard of honour or the terrace ring', () => {
  for (const [name, box] of [['altar collider', ALTAR_PUSHOUT], ['drawn altar', ALTAR_DRAWN]]) {
    const worst = Math.min(...samples.map(s => boxGap(s.x, s.z, box)));
    assert.ok(worst >= BODY,
      `the route comes within ${(worst).toFixed(3)} m of the ${name} box, less than her ${BODY} m body radius`);
  }
  for (const [i, [cx, cz]] of CITIZENS.entries()) {
    const gap = distanceToRoute(cx, cz);
    assert.ok(gap >= NO_OVERLAP,
      `the route passes ${gap.toFixed(3)} m from welcoming citizen ${i} at (${cx},${cz}); their bodies would overlap (need ${NO_OVERLAP})`);
  }
  for (const f of TERRACE_RING) {
    const gap = distanceToRoute(f.x, f.z) - f.r;
    assert.ok(gap >= BODY,
      `the route passes ${(gap + f.r).toFixed(3)} m from the ${f.kind} at (${f.x.toFixed(2)},${f.z.toFixed(2)}), `
      + `leaving ${gap.toFixed(3)} m of clearance for a ${BODY} m body`);
  }
});

test('the final approach uses the central aisle and ends exactly in the reserved seat', () => {
  const doorProgress = processionProgressAtWaypoint(18);   // the opera's north entrance
  for (let p = doorProgress; p <= 1; p += 0.002) {
    const w = underworldRecipientWalk(p);
    // The stalls seat at local x = -(1.8 + col*1.04) either side of a 2.4 m aisle, so the clear aisle
    // in world coordinates is x 56.2..59.8. Arriving anywhere else means arriving through a chair.
    assert.ok(w.x >= 56.2 - 1e-9 && w.x <= 59.8 + 1e-9,
      `at p=${p.toFixed(3)} she is at x ${w.x.toFixed(3)}, outside the central aisle`);
  }
  const end = underworldRecipientWalk(1);
  assert.ok(Math.abs(end.x - 56.2) < 1e-9 && Math.abs(end.z + 119.4) < 1e-9,
    `the walk ends at (${end.x},${end.z}), not the reserved seat (56.2,-119.4)`);
  assert.equal(end.arrived, true, 'she must count as arrived at p=1');
  // She must not count as arrived while still walking: `arrived` is what engages the seated pose.
  assert.equal(underworldRecipientWalk(0.98).arrived, false, 'she is seated before she reaches the chair');
  // Facing the stage when she sits, not still facing west along the slide into the seat.
  assert.ok(Math.abs(Math.cos(end.yaw) + 1) < 1e-9 && Math.abs(Math.sin(end.yaw)) < 1e-9,
    `she arrives facing yaw ${end.yaw.toFixed(3)}; the stage is due south (yaw +/-PI)`);
});

test('the visitor is carried behind her and settles exactly into the reserved-seat view', () => {
  // The camera stands on the route a fixed distance behind her, so it travels her own already-tested
  // path and needs no tolerance at all. That is a change from the heading-relative version it
  // replaced, which swung out through a 2xFOLLOW_BACK circle wherever she turned: at the cross-street
  // turnaround, where she reverses 180 degrees, a heading-pinned camera landed inside the market's
  // district furniture for 32 of 1001 samples, and a chord-pinned one still left walkable ground for
  // 2-3 samples in a hairline corner near (66.95,-108.01). Both are gone; the budget is now zero.
  let offWalkable = 0, minGap = Infinity, peakStep = 0, previous = null;
  const step = PROCESSION_LENGTH / 4000;
  for (let i = 0; i <= 4000; i++) {
    const p = i / 4000, pose = escortFollowPose(p), walk = underworldRecipientWalk(p);
    const [x, , z] = pose.position;
    assert.ok([...pose.position, ...pose.look].every(Number.isFinite), `non-finite follow pose at p=${p}`);
    const region = afterlifeRegion(x, z);
    // The failure that matters is the camera inside a building or a shop's furniture.
    assert.ok(!/interior|furniture/.test(region),
      `at p=${p.toFixed(4)} the following camera is inside ${region} at (${x.toFixed(2)},${z.toFixed(2)})`);
    if (!afterlifeWalkable(x, z)) offWalkable++;
    // It must not overtake her into her own body either. Blending toward the fixed reserved-seat
    // position while she was still walking toward it did exactly that: 0.032 m apart at p=0.9603.
    minGap = Math.min(minGap, Math.hypot(x - walk.x, z - walk.z));
    if (previous) peakStep = Math.max(peakStep, Math.hypot(x - previous[0], z - previous[1]));
    previous = [x, z];
  }
  assert.equal(offWalkable, 0, `the following camera leaves walkable ground at ${offWalkable} of 4001 samples`);
  assert.ok(minGap > 0.55,
    `the following camera clips the companion: closest approach ${minGap.toFixed(3)} m against her 0.55 m body radius`);
  assert.ok(peakStep < step * 2,
    `the following camera moves ${peakStep.toFixed(4)} m per sample against her ${step.toFixed(4)} m - it is swinging, not following`);
  assert.deepEqual(escortFollowPose(1).position, concertPosition, 'the visitor must end in the reserved-seat view');
  assert.deepEqual(escortFollowPose(1).look, concertLook, 'the visitor must end looking at the stage');
});

test('the walk is timed to the route at a processional pace, not run at a fixed duration', () => {
  assert.ok(Math.abs(PROCESSION_SECONDS - PROCESSION_LENGTH / PROCESSION_PACE) < 1e-9);
  assert.equal(ESCORT_SECONDS, PROCESSION_SECONDS, 'the escort clock must be driven by the route, not a constant');
  assert.ok(PROCESSION_PACE >= 0.9 && PROCESSION_PACE <= 1.6,
    `${PROCESSION_PACE} m/s is not a processional pace; the app's own free walk is 2.35-3.6 m/s`);
  const clock = createEscortClock(0, 0);
  assert.ok(Math.abs(clock.sample(ESCORT_SECONDS * 500) - 0.5) < 1e-9, 'halfway through the clock is not halfway along');
  assert.equal(clock.sample(ESCORT_SECONDS * 1000), 1);
  assert.equal(clock.sample(ESCORT_SECONDS * 4000), 1, 'progress must clamp at the seat');
});

test('the route reports legs the tour interface can caption, without breaking the existing contract', () => {
  // main.ts:262 branches on exactly these three values to write the escort tracker's message. Adding a
  // fourth would silently fall through to "Welcomed at Arrival Terrace" mid-procession, so the set is
  // pinned; `place` is the additive field for finer per-leg captions.
  const allowed = new Set(['terrace', 'promenade', 'concert']);
  for (const leg of PROCESSION_LEGS) assert.ok(allowed.has(leg.stage), `leg "${leg.name}" uses stage "${leg.stage}"`);
  for (let i = 0; i <= 1000; i++) {
    const w = underworldRecipientWalk(i / 1000);
    assert.ok(allowed.has(w.stage), `p=${(i / 1000).toFixed(3)} reports stage "${w.stage}"`);
    assert.ok(typeof w.place === 'string' && w.place.length > 0, 'every step must name where she is');
  }
  assert.equal(underworldRecipientWalk(0).stage, 'terrace', 'the walk must start on the terrace');
  assert.equal(underworldRecipientWalk(1).stage, 'concert', 'the walk must end in the opera');
  // The legs must cover the route once, in order, with no gap or overlap.
  let previous = -1;
  for (const leg of PROCESSION_LEGS) {
    assert.ok(leg.to > previous, `leg "${leg.name}" ends at waypoint ${leg.to}, before the previous ${previous}`);
    previous = leg.to;
  }
  assert.equal(previous, PROCESSION_WAYPOINTS.length - 1, 'the legs must end at the last waypoint');
});

test('the procession clears the cross street furniture brought over from the d40 branch', () => {
  // Reconciling the two branches put new furniture on the street this route runs along: a street band
  // on a low stone stage, and a marigold roundel in the paving. Both are drawn geometry with no collider
  // of their own, so afterlifeWalkable says nothing about them - the same trap as the terrace ring and
  // the drawn altar box. The roundel in particular was positioned for the d40 walk at (84.5,-105.65),
  // which this route passes 0.15 m from the centre of, i.e. straight over it; it was relocated to the
  // head of the street for this route. These checks are what stop it drifting back.
  const FLOWER_RING = 0.06;   // pomScatter heads sit radius+0.06 from the roundel centre
  const roundelGap = distanceToRoute(crossStreetRoundel.x, crossStreetRoundel.z);
  assert.ok(roundelGap >= crossStreetRoundel.radius + FLOWER_RING + BODY,
    `the procession cuts the marigold roundel: ${roundelGap.toFixed(3)} m to its centre, needs `
    + `${(crossStreetRoundel.radius + FLOWER_RING + BODY).toFixed(3)} m for the flower ring plus her body`);
  // The band's stage is solid and the three players stand on it, so keep clear of the platform and of
  // the footprint the band group reports to the NPC audit.
  const stageGap = Math.min(...samples.map(s => boxGap(s.x, s.z, streetBandStage)));
  assert.ok(stageGap >= BODY,
    `the procession walks onto the street band's stage: closest approach ${stageGap.toFixed(3)} m against her ${BODY} m body`);
  for (let i = 0; i < 3; i++) {
    const x = streetBandStage[0] + 0.75 + i * 1.25, z = (streetBandStage[2] + streetBandStage[3]) / 2 + 0.05;
    const gap = distanceToRoute(x, z);
    assert.ok(gap >= BODY + 0.42,
      `the procession walks through street musician ${i} at (${x.toFixed(2)},${z.toFixed(2)}): ${gap.toFixed(3)} m`);
  }
  // The roundel must also be inside the street's own paving, and clear of the band's stage.
  assert.ok(crossStreetRoundel.x - crossStreetRoundel.radius > crossStreet[0]
    && crossStreetRoundel.x + crossStreetRoundel.radius < crossStreet[1]
    && crossStreetRoundel.z - crossStreetRoundel.radius > crossStreet[2]
    && crossStreetRoundel.z + crossStreetRoundel.radius < crossStreet[3],
    'the roundel is not inside the cross street paving');
  assert.ok(crossStreetRoundel.x + crossStreetRoundel.radius + FLOWER_RING < streetBandStage[0],
    'the roundel overlaps the street band stage');
});

test('no part of her body cuts a bench, planter, balustrade, band stage or market wall', () => {
  // afterlifeWalkable already rejects the route's centreline within 0.28 m of any district solid, which
  // is the runtime's own push-out margin - but that margin is narrower than she is. Her drawn half-width
  // at the shoulders and hips is about 0.32 m, so there is a band where the centreline is "walkable" and
  // her body is still inside a planter. This measures the drawn distance from the centreline to the raw
  // solid boxes, with no inflation, which is the question the issue actually asks: at procession pace,
  // does any waypoint cut a planter, a candle, a bench, a doorway or the street furniture?
  //
  // It matters more than it used to: reconciling the two branches added the street band's stage, the
  // split north balustrades and the whole Gran Mercado to avenueEdgeSolids, so districtSolids is not the
  // table this route was originally cleared against.
  const DRAWN_HALF_WIDTH = 0.32;
  const dist = (x, z, [x0, x1, z0, z1]) => {
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
    return Math.hypot(dx, dz);
  };
  let worst = Infinity, worstAt = null, worstBox = null;
  for (const s of samples) {
    for (const box of districtSolids) {
      const d = dist(s.x, s.z, box);
      if (d < worst) {worst = d; worstAt = s; worstBox = box;}
    }
  }
  assert.ok(worst >= DRAWN_HALF_WIDTH,
    `the procession comes within ${worst.toFixed(3)} m of a street solid at (${worstAt.x.toFixed(2)},`
    + `${worstAt.z.toFixed(2)}) - box ${worstBox.map(v => v.toFixed(2)).join(',')} - so her body, half-width `
    + `${DRAWN_HALF_WIDTH} m, cuts it`);
  // Name what the tightest case actually is, so the number is not just a number.
  const named = [
    ['the street band stage', streetBandStage],
    ['the marigold roundel', [crossStreetRoundel.x - crossStreetRoundel.radius, crossStreetRoundel.x + crossStreetRoundel.radius,
      crossStreetRoundel.z - crossStreetRoundel.radius, crossStreetRoundel.z + crossStreetRoundel.radius]],
  ];
  for (const [label, box] of named) {
    const d = Math.min(...samples.map(s => dist(s.x, s.z, box)));
    assert.ok(d >= DRAWN_HALF_WIDTH, `the procession cuts ${label}: closest approach ${d.toFixed(3)} m`);
  }
});
