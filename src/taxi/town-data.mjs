/**
 * Calle Taxi · town data
 * =====================
 *
 * The town the cab drives through is not invented a second time: it is read out of
 * the data the rest of the project already uses.
 *
 *   · `afterlifePlaces` (src/world/afterlife-places.mjs) supplies every landmark and
 *     its real position in the World of the Dead grid, so a stand outside the
 *     Panadería kerbs at the panadería's own door.
 *   · the street grid is derived from those positions: avenues and streets are laid
 *     out on a fixed block pitch that covers the landmarks, and each stand snaps to
 *     the nearest intersection.
 *   · the town's main avenue is the marigold viaduct of Task Sheet 2 — the same six
 *     functions the maths rally drives (`pieceAt` from src/mathsrally/model.mjs) and
 *     the same surveyed spans `src/maths3d/path.mjs` builds in 3D. Six spans, six
 *     blocks: the deck rises and falls exactly as the graph says it should.
 *
 * Everything here is pure: no DOM, no three.js, no time. `tests/taxi-core.test.mjs`
 * exercises it directly, including the claim that the deck follows the sheet.
 */
import {afterlifePlaces} from '../world/afterlife-places.mjs';
import {pieceAt} from '../mathsrally/model.mjs';
import {TOTAL_SPAN, SPAN_TARGETS, PIERS} from '../maths3d/path.mjs';

/**
 * The taxi world keeps the town's own metre grid, shifted so the plaza the cab
 * drives around sits near the origin. `TOWN_ORIGIN` is the tour's Arrival Terrace
 * neighbourhood centre; `TOWN_Y` is the plaza floor the visitors walk on.
 */
export const TOWN_ORIGIN = Object.freeze({x: 72, z: -128});
export const TOWN_Y = 82;

/** One city block, and the half-width of a street. A lot is 10 m deep. */
export const BLOCK = 18;
export const ROAD_HALF = 4;
/** How far a lane sits from the centre of its street (right-hand traffic). */
export const LANE_OFFSET = 1.9;
/**
 * Where a kerb bay sits: `LANE_OFFSET` plus a hand's width, and always inside the road
 * corridor once the building margin is counted (`ROAD_HALF - 1.35`). A cab stopped in
 * the ring is therefore never standing inside a wall.
 */
export const KERB_INSET = LANE_OFFSET + 0.2;
/** The kerb line a cab must stay inside at the edge of town. */
export const TOWN_MARGIN = 7;

/** A cab cannot kerb inside the opera house, so those stops are scenery, not stands. */
const NO_KERB = new Set(['foyer', 'concert', 'upper-galleries', 'sky-crown']);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Town landmarks in taxi space: the tour's own coordinates, relative to the plaza. */
export const TAXI_LANDMARKS = Object.freeze(
  afterlifePlaces
    .filter(place => !NO_KERB.has(place.id))
    .map(place => Object.freeze({
      id: place.id,
      name: place.name,
      short: String(place.name).split('·')[0].trim(),
      x: place.position[0] - TOWN_ORIGIN.x,
      z: place.position[2] - TOWN_ORIGIN.z,
    })),
);

function gridLines(min, max) {
  const first = Math.floor(min / BLOCK) * BLOCK;
  const last = Math.ceil(max / BLOCK) * BLOCK;
  const lines = [];
  for (let value = first; value <= last + 1e-6; value += BLOCK) lines.push(Math.round(value));
  return lines;
}

const extents = TAXI_LANDMARKS.reduce(
  (acc, place) => ({
    x0: Math.min(acc.x0, place.x), x1: Math.max(acc.x1, place.x),
    z0: Math.min(acc.z0, place.z), z1: Math.max(acc.z1, place.z),
  }),
  {x0: -BLOCK, x1: BLOCK, z0: -BLOCK, z1: BLOCK},
);

/** Lines running north–south (a cab drives along z on them) and east–west. */
export const AVENUES_X = Object.freeze(gridLines(extents.x0, extents.x1));
export const STREETS_Z = Object.freeze(gridLines(extents.z0, extents.z1));

/** The town's footprint, kerb to kerb. */
export const TOWN_BOUNDS = Object.freeze({
  x0: AVENUES_X[0], x1: AVENUES_X[AVENUES_X.length - 1],
  z0: STREETS_Z[0], z1: STREETS_Z[STREETS_Z.length - 1],
});

/** The viaduct avenue: the northernmost street, carried on piers over the old riverbed. */
export const VIADUCT_Z = STREETS_Z[STREETS_Z.length - 1];
export const VIADUCT_X0 = TOWN_BOUNDS.x0;
export const VIADUCT_X1 = TOWN_BOUNDS.x1;
/** Metres of town per unit of the Task Sheet graph. Six spans of four units each. */
export const MATH_UNIT = (VIADUCT_X1 - VIADUCT_X0) / TOTAL_SPAN;
/** Metres of climb per unit of graph height. Kept gentle: a cab, not a mountain road. */
export const DECK_RISE = 1.35;

/**
 * The straight line from (0, 0) to (24, 2) — the deck is the graph *minus* its chord,
 * so both ends land flush with the plaza and every arch still rises exactly as the
 * sheet says. This is the one place the taxi touches the maths, and it is the reason
 * the avenue has hills.
 */
const CHORD_RISE = SPAN_TARGETS[SPAN_TARGETS.length - 1].at(TOTAL_SPAN) / TOTAL_SPAN;

/** Task Sheet x for a town x on the viaduct avenue (0 at the west abutment). */
export function mathXAt(x) {
  return clamp((x - VIADUCT_X0) / MATH_UNIT, 0, TOTAL_SPAN);
}

/** Deck height above plaza level, in metres, for a point on the viaduct avenue. */
export function viaductRise(x) {
  if (x < VIADUCT_X0 || x > VIADUCT_X1) return 0;
  const mathX = mathXAt(x);
  const piece = pieceAt(mathX);
  const rise = piece.at(mathX) - CHORD_RISE * mathX;
  // Where the graph dips to or below its chord the avenue simply runs at grade, the way
  // an arch lands on its abutment. Nothing is ever below the old riverbed floor.
  return Math.max(0, rise * DECK_RISE);
}

/** True when a point is on the elevated deck rather than on the plaza streets. */
export function isOnViaduct(x, z) {
  return Math.abs(z - VIADUCT_Z) <= ROAD_HALF && x >= VIADUCT_X0 && x <= VIADUCT_X1;
}

/** Ground height for the cab and everything parked on the street. */
export function groundHeightAt(x, z) {
  return isOnViaduct(x, z) ? viaductRise(x) : 0;
}

/** Which of the six Task Sheet spans a town x sits under, for the HUD and the plaque. */
export function spanAt(x) {
  const mathX = mathXAt(x);
  const index = SPAN_TARGETS.findIndex(target => mathX <= target.hi);
  const safe = index < 0 ? SPAN_TARGETS.length - 1 : index;
  return Object.freeze({
    index: safe,
    id: SPAN_TARGETS[safe].id,
    shape: SPAN_TARGETS[safe].shape,
    equation: SPAN_TARGETS[safe].equation,
    rise: viaductRise(x),
  });
}

/** The surveyed piers, placed in town space: one under each shared pier of the deck. */
export const VIADUCT_PIERS = Object.freeze(
  PIERS.map(pier => Object.freeze({
    index: pier.index,
    x: VIADUCT_X0 + pier.x * MATH_UNIT,
    height: viaductRise(VIADUCT_X0 + pier.x * MATH_UNIT),
  })),
);

/** Snap a point to the nearest intersection index pair. */
export function nearestIntersection(x, z) {
  let ix = 0;
  for (let i = 1; i < AVENUES_X.length; i++) if (Math.abs(AVENUES_X[i] - x) < Math.abs(AVENUES_X[ix] - x)) ix = i;
  let iz = 0;
  for (let i = 1; i < STREETS_Z.length; i++) if (Math.abs(STREETS_Z[i] - z) < Math.abs(STREETS_Z[iz] - z)) iz = i;
  return {ix, iz};
}

export function intersectionAt(ix, iz) {
  return {x: AVENUES_X[clamp(ix, 0, AVENUES_X.length - 1)], z: STREETS_Z[clamp(iz, 0, STREETS_Z.length - 1)]};
}

/**
 * Cab stands: one per landmark, pushed to the next nearest free intersection when two
 * landmarks share a corner so no two stands ever queue at the same kerb.
 */
function buildStands() {
  const taken = new Set();
  return TAXI_LANDMARKS.map(landmark => {
    const candidates = [];
    for (let ix = 0; ix < AVENUES_X.length; ix++) {
      for (let iz = 0; iz < STREETS_Z.length; iz++) {
        const cost = Math.abs(AVENUES_X[ix] - landmark.x) + Math.abs(STREETS_Z[iz] - landmark.z);
        candidates.push({ix, iz, cost});
      }
    }
    candidates.sort((a, b) => a.cost - b.cost || a.ix - b.ix || a.iz - b.iz);
    const chosen = candidates.find(candidate => !taken.has(`${candidate.ix}:${candidate.iz}`)) ?? candidates[0];
    taken.add(`${chosen.ix}:${chosen.iz}`);
    const point = intersectionAt(chosen.ix, chosen.iz);
    // The stand sits just outboard of the nearside lane, the way a real kerb bay does:
    // the cab pulls in from the lane it is already in instead of stopping broadside in
    // the middle of the crossing. `KERB_INSET` is smaller than the block's collision
    // margin, so a cab stopped in the ring is never inside a wall.
    const kerbX = point.x + (chosen.ix === 0 ? KERB_INSET : -KERB_INSET);
    return Object.freeze({
      id: landmark.id,
      name: landmark.name,
      short: landmark.short,
      ix: chosen.ix,
      iz: chosen.iz,
      x: kerbX,
      z: point.z,
      cornerX: point.x,
      cornerZ: point.z,
      landmarkX: landmark.x,
      landmarkZ: landmark.z,
      onViaduct: isOnViaduct(point.x, point.z),
    });
  });
}

export const TAXI_STOPS = Object.freeze(buildStands());
export const TAXI_STOP_COUNT = TAXI_STOPS.length;

/** The main square: the ordinary block nearest the Calle de los Espíritus landmark. */
function buildPlazaCell() {
  const anchor = TAXI_LANDMARKS.find(landmark => landmark.id === 'spirit-street') ?? TAXI_LANDMARKS[0];
  let best = {ix: 0, iz: 0}, bestCost = Number.POSITIVE_INFINITY;
  // Never the row under the viaduct: that is the old riverbed. The square belongs on
  // the level town floor, where the processions actually walk.
  for (let ix = 0; ix < AVENUES_X.length - 1; ix++) {
    for (let iz = 0; iz < STREETS_Z.length - 2; iz++) {
      const cx = (AVENUES_X[ix] + AVENUES_X[ix + 1]) / 2, cz = (STREETS_Z[iz] + STREETS_Z[iz + 1]) / 2;
      const cost = Math.abs(cx - anchor.x) + Math.abs(cz - anchor.z);
      if (cost < bestCost) { bestCost = cost; best = {ix, iz}; }
    }
  }
  return best;
}

/** Blocks between the grid lines: where the houses, stalls and ofrendas stand. */
export const TAXI_BLOCKS = Object.freeze((() => {
  const plaza = buildPlazaCell();
  const blocks = [];
  for (let ix = 0; ix < AVENUES_X.length - 1; ix++) {
    for (let iz = 0; iz < STREETS_Z.length - 1; iz++) {
      const x0 = AVENUES_X[ix] + ROAD_HALF, x1 = AVENUES_X[ix + 1] - ROAD_HALF;
      const z0 = STREETS_Z[iz] + ROAD_HALF, z1 = STREETS_Z[iz + 1] - ROAD_HALF;
      blocks.push(Object.freeze({
        ix, iz, x0, x1, z0, z1,
        cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
        /** The block under the viaduct avenue is a riverbed, not a building lot. */
        kind: ix === plaza.ix && iz === plaza.iz ? 'plaza'
          : iz === STREETS_Z.length - 2 ? 'river' : 'block',
      }));
    }
  }
  return blocks;
})());

/** Solid boxes the cab cannot drive through: every built lot, at full depth. */
export const TAXI_SOLIDS = Object.freeze(
  TAXI_BLOCKS.filter(block => block.kind === 'block').map(block => Object.freeze({
    x0: block.x0, x1: block.x1, z0: block.z0, z1: block.z1,
    cx: block.cx, cz: block.cz,
    name: `block ${block.ix}:${block.iz}`,
  })),
);

/** One intersection-wide trip along the grid: the fare unit the meter counts. */
export function blocksBetween(a, b) {
  return Math.abs(a.ix - b.ix) + Math.abs(a.iz - b.iz);
}

/** True when a point is on a street (or the deck) rather than inside a lot. */
export function isOnStreet(x, z) {
  const onViaduct = isOnViaduct(x, z);
  if (onViaduct) return true;
  const onAvenue = AVENUES_X.some(line => Math.abs(x - line) <= ROAD_HALF);
  const onStreet = STREETS_Z.some(line => Math.abs(z - line) <= ROAD_HALF);
  if (onAvenue || onStreet) return true;
  return TAXI_BLOCKS.some(block => block.kind !== 'block'
    && x >= block.x0 - ROAD_HALF && x <= block.x1 + ROAD_HALF
    && z >= block.z0 - ROAD_HALF && z <= block.z1 + ROAD_HALF);
}

/**
 * The phase offset of an intersection's signals. Two adjacent intersections share a
 * phase, so a cab that catches a green avenue gets a short run of them before the town
 * swaps over — a green wave at the scale of a block pair, not of the whole plaza.
 */
export function signalCycleAt(ix, iz) {
  return (ix >> 1) + (iz >> 1);
}

/** Directed one-block lanes between intersections: the roads town traffic drives on. */
export const TAXI_LANES = Object.freeze((() => {
  const lanes = [];
  const push = (ax, az, bx, bz) => {
    const dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
    const len = Math.abs(bx - ax) + Math.abs(bz - az);
    // Right of the heading, in (x, z): forward (fx, fz) has right (-fz, fx).
    lanes.push(Object.freeze({
      ax, az, bx, bz, dx, dz, len,
      ox: -dz * LANE_OFFSET, oz: dx * LANE_OFFSET,
      yaw: Math.atan2(-dx, -dz),
      ix: AVENUES_X.indexOf(ax), iz: STREETS_Z.indexOf(az),
      jx: AVENUES_X.indexOf(bx), jz: STREETS_Z.indexOf(bz),
      /** Where a car waits: at the near kerb of the far intersection, in lane units. */
      bar: 24 - ((ROAD_HALF - 0.5) * 24) / len,
    }));
  };
  for (let i = 0; i < STREETS_Z.length; i++) {
    const z = STREETS_Z[i];
    if (z === VIADUCT_Z) continue; // the deck carries no town traffic
    for (let j = 0; j < AVENUES_X.length - 1; j++) {
      push(AVENUES_X[j], z, AVENUES_X[j + 1], z);
      push(AVENUES_X[j + 1], z, AVENUES_X[j], z);
    }
  }
  for (let i = 0; i < AVENUES_X.length; i++) {
    const x = AVENUES_X[i];
    for (let j = 0; j < STREETS_Z.length - 1; j++) {
      // A north-south lane may not touch the avenue row either: the deck runs
      // east-west, so a car driven up to it would end up on the bridge going sideways.
      if (STREETS_Z[j] === VIADUCT_Z || STREETS_Z[j + 1] === VIADUCT_Z) continue;
      push(x, STREETS_Z[j], x, STREETS_Z[j + 1]);
      push(x, STREETS_Z[j + 1], x, STREETS_Z[j]);
    }
  }
  return lanes;
})());

/** The lane that continues a lane at its far intersection, or `null` at the edge of town. */
export function nextLaneAfter(lane) {
  const options = TAXI_LANES.filter(candidate => candidate.ax === lane.bx && candidate.az === lane.bz);
  if (!options.length) return null;
  const straight = options.find(candidate => candidate.dx === lane.dx && candidate.dz === lane.dz);
  return straight ?? options[0];
}

/** Distance from a point to the nearest street centreline — how far a cab has strayed. */
export function offStreetDistance(x, z) {
  const avenue = Math.min(...AVENUES_X.map(line => Math.abs(x - line)));
  const street = Math.min(...STREETS_Z.map(line => Math.abs(z - line)));
  return Math.min(avenue, street);
}

export const TAXI_TOWN = Object.freeze({
  avenues: AVENUES_X.length,
  streets: STREETS_Z.length,
  blocks: TAXI_BLOCKS.length,
  stops: TAXI_STOPS.length,
  lanes: TAXI_LANES.length,
  spans: SPAN_TARGETS.length,
  bounds: TOWN_BOUNDS,
});
