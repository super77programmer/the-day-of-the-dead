/*
 * Runner3D Level 2 tests — lane logic, collision rules, timed-route
 * solvability of every obstacle row, and the binding-number geometry
 * (sampled block heights equal 0.30 x f(x) from pathmodel.js).
 *
 * Run: node --test tests/r3d-level2.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import model from '../pathmodel.js';

const require = createRequire(import.meta.url);
const Core = require('../src/core.js');

const dt = Core.FIXED_STEP;
const near = (a, b, eps, label = '') =>
  assert.ok(Math.abs(a - b) <= eps, `${label}${a} != ${b} (+/- ${eps})`);

const level = Core.buildLevel();
const profileRows = level.rows.filter(r => r.kind === 'profile');

function miniLevel(rows, coins = [], endDistance = 100) {
  return { seed: 0, meta: {}, rows, coins, endDistance, startLane: Core.START_LANE };
}

function makeRow(id, d, kind, obstacles, half) {
  return { id, d, kind, half, obstacles };
}

function settleLat(state, lat) {
  return { ...state, latFrom: lat, latTo: lat, laneT: Core.LANE_CHANGE_TIME };
}

/* ------------------------------------------------------------------ */
/* Binding numbers                                                     */
/* ------------------------------------------------------------------ */
test('binding numbers from R3D_CONTRACT.md are exact', () => {
  assert.equal(Core.LEVEL_DURATION, 56);
  assert.equal(Core.REPEATS, 6);
  assert.equal(Core.SPEED_MIN, 8.6);
  assert.equal(Core.SPEED_MAX, 10.0);
  assert.deepEqual([...Core.LANE_X], [-2.4, 0, 2.4]);
  assert.equal(Core.LANE_WIDTH, 2.4);
  assert.equal(Core.JUMP_APEX, 1.45);
  assert.equal(Core.JUMP_APEX_TIME, 0.36);
  assert.equal(Core.JUMP_AIRTIME, 0.72);
  assert.equal(Core.LANE_CHANGE_TIME, 0.22);
  assert.equal(Core.SLIDE_TIME, 0.70);
  assert.equal(Core.SLIDE_COLLIDER, 0.68);
  assert.equal(Core.STAND_COLLIDER, 1.60);
  assert.equal(Core.SLIDE_BAR, 0.95);
  assert.equal(Core.INPUT_BUFFER, 0.10);
  assert.equal(Core.ISOLATED_JUMP_MAX, 0.90);
  assert.equal(Core.TRAIN_WARNING, 1.2);
  assert.equal(Core.MIN_INPUT_GAP, 1.0);
  assert.equal(Core.HEIGHT_SCALE, 0.30);
  assert.equal(Core.METERS_PER_X, 3);
  assert.equal(Core.REPEAT_LENGTH, 12);
  assert.equal(Core.SAMPLE_STEP, 0.5);
  assert.equal(Core.SAMPLE_COUNT, 9);
  assert.equal(Core.BLOCK_SPACING, 1.5);
  assert.equal(Core.BLOCK_DEPTH, 0.6);
  assert.equal(Core.FIXED_STEP, 1 / 120);
  assert.equal(Core.MAX_CATCHUP, 4);
  assert.equal(Core.POOL_COINS, 192);
  assert.equal(Core.POOL_OBSTACLES, 64);
  assert.equal(Core.POOL_TRAIN_CARS, 8);
  assert.equal(Core.POOL_PARTICLES, 64);
  assert.equal(Core.DRAW_CALL_CAP, 100);
  assert.equal(Core.TRIANGLE_CAP, 150000);
  assert.equal(Core.CAMERA_BACK, 5.5);
  assert.equal(Core.CAMERA_UP, 3.0);
  assert.equal(Core.CAMERA_FOV, 60);
  assert.equal(Core.CHUNK_COUNT, 6);
  assert.equal(Core.CHUNK_LENGTH, 24);
  assert.equal(Core.MAX_LIVES, 3);
  /* derived jump physics: apex 1.45 m at 0.36 s, 0.72 s total */
  near(Core.GRAVITY, 2 * 1.45 / (0.36 * 0.36), 1e-12, 'gravity ');
  near(Core.JUMP_V0, Core.GRAVITY * 0.36, 1e-12, 'jump v0 ');
  near(Core.JUMP_AIRTIME, 2 * Core.JUMP_V0 / Core.GRAVITY, 1e-12, 'airtime ');
  near(Core.JUMP_V0 * Core.JUMP_V0 / (2 * Core.GRAVITY), 1.45, 1e-12, 'apex ');
  /* the run covers 8.6*56 + ramp = 520.8 m */
  near(Core.END_D, 520.8, 1e-9, 'end distance ');
  assert.ok(model.pieces.some(p => p.number === 2 && p.a === -0.5));
});

test('speed ramps 8.6 to 10.0 m/s over the 56 s timed route', () => {
  assert.equal(Core.speedAtTime(0), 8.6);
  assert.equal(Core.speedAtTime(56), 10.0);
  assert.equal(Core.speedAtTime(999), 10.0);
  let prev = -Infinity;
  for (let t = 0; t <= 56; t += 0.5) {
    const v = Core.speedAtTime(t);
    assert.ok(v >= prev, 'speed is monotonically non-decreasing');
    prev = v;
  }
  near(Core.distanceAtTime(0), 0, 1e-12);
  near(Core.distanceAtTime(56), 520.8, 1e-9);
  for (const d of [0, 10, 100, 300, 520.8]) {
    near(Core.timeAtDistance(Core.distanceAtTime(Core.timeAtDistance(d))), Core.timeAtDistance(d), 1e-6, 'roundtrip ');
  }
  /* an empty run finishes exactly at 56 s on the far gate */
  const empty = miniLevel([], [], Core.END_D);
  let g = Core.createGame(empty);
  let steps = 0;
  while (g.status === 'running' && steps++ < 7000) g = Core.step(g, {}, dt);
  assert.equal(g.status, 'finished');
  near(g.t, 56, 1e-9, 'finish time ');
  near(g.d, Core.END_D, 1e-6, 'finish distance ');
});

/* ------------------------------------------------------------------ */
/* Lane logic                                                          */
/* ------------------------------------------------------------------ */
test('lane changes clamp to 0..2 with offsets -2.4, 0, +2.4 and a 0.22 s slide', () => {
  assert.equal(Core.clampLane(-5), 0);
  assert.equal(Core.clampLane(9), 2);
  assert.equal(Core.clampLane(1.4), 1);
  assert.equal(Core.laneX(0), -2.4);
  assert.equal(Core.laneX(1), 0);
  assert.equal(Core.laneX(2), 2.4);

  let g = Core.createGame(level);
  assert.equal(g.lane, Core.START_LANE);
  assert.equal(Core.latAt(g), 0);

  g = Core.step(g, { right: true }, dt);
  assert.equal(g.lane, 2, 'logical lane commits on the press');
  assert.ok(Math.abs(Core.latAt(g)) < 0.35, 'visual lateral still near the old lane');
  let t = dt;
  while (t < Core.LANE_CHANGE_TIME) { g = Core.step(g, {}, dt); t += dt; }
  near(Core.latAt(g), 2.4, 1e-6, 'visual lane settles at 0.22 s ');

  g = Core.step(g, { right: true }, dt);
  assert.equal(g.lane, 2, 'clamped at the right edge');
  g = Core.step(g, { left: true, right: true }, dt);
  assert.equal(g.lane, 2, 'opposite directions cancel');
  g = Core.step(g, { left: true }, dt);
  assert.equal(g.lane, 1);
  g = Core.step(g, { left: true }, dt);
  assert.equal(g.lane, 0);
  g = Core.step(g, { left: true }, dt);
  assert.equal(g.lane, 0, 'clamped at the left edge');
  /* an edge fires once: holding left across two steps moves one lane only */
  let h = Core.createGame(level);
  h = Core.step(h, { left: true }, dt);
  assert.equal(h.lane, 0);
  h = Core.step(h, {}, dt);
  assert.equal(h.lane, 0);
});

test('collision uses the continuous lateral position during a lane change', () => {
  const row = makeRow(0, 10, 'barrier', [{ lane: 1, type: 'barrier', height: 0.6 }], Core.PROFILE_HALF);
  const base = settleLat({ ...Core.createGame(miniLevel([row])), d: 10 }, 0);

  /* settled in the free lanes: safe */
  assert.equal(Core.rowHits(settleLat({ ...base }, -2.4), row), false, 'lane 0 is free');
  assert.equal(Core.rowHits(settleLat({ ...base }, 2.4), row), false, 'lane 2 is free');
  /* settled in the blocked lane, grounded: hit */
  assert.equal(Core.rowHits(settleLat({ ...base }, 0), row), true, 'lane 1 is blocked');

  /* committed to lane 1 but the visual body has only just left lane 0:
     still outside the 1.10 m lateral window of the block */
  const early = { ...base, latFrom: -2.4, latTo: 0, laneT: 0.05 };
  near(Core.latAt(early), -2.4 + 2.4 * (0.05 / Core.LANE_CHANGE_TIME), 1e-9, 'early lateral ');
  assert.ok(Math.abs(Core.latAt(early) - 0) > 1.10, 'not yet inside the block lane');
  assert.equal(Core.rowHits(early, row), false, 'a body still crossing from lane 0 is clear');

  /* most of the way across: the body clips the block */
  const late = { ...base, latFrom: -2.4, latTo: 0, laneT: Core.LANE_CHANGE_TIME * 0.8 };
  assert.ok(Math.abs(Core.latAt(late)) < 1.10, 'inside the block lane');
  assert.equal(Core.rowHits(late, row), true, 'a late change into the blocked lane is a hit');
});

/* ------------------------------------------------------------------ */
/* Jump and slide                                                      */
/* ------------------------------------------------------------------ */
test('jump reaches apex 1.45 m at 0.36 s and lands at 0.72 s, no double jump', () => {
  let g = Core.step(Core.createGame(miniLevel([])), { jump: true }, dt);
  assert.ok(g.airborne);
  assert.ok(g.events.includes('jump'));
  let peak = g.offset;
  let peakT = dt;
  let elapsed = dt;
  let landStep = -1;
  const presses = [];
  while (g.airborne && elapsed < 2) {
    g = Core.step(g, {}, dt);
    elapsed += dt;
    presses.push(g.events.includes('land'));
    if (g.offset > peak) { peak = g.offset; peakT = elapsed; }
    if (g.events.includes('land') && landStep < 0) landStep = presses.length;
  }
  assert.equal(g.airborne, false);
  near(peak, 1.45, 0.01, 'jump peak ');
  near(peakT, 0.36, dt + 1e-9, 'apex time ');
  near(elapsed, 0.72, dt + 1e-9, 'airtime ');
  assert.equal(landStep > 0, true);

  /* no double jump: pressing in mid-air does not restart the arc */
  let a = Core.step(Core.createGame(miniLevel([])), { jump: true }, dt);
  for (let i = 0; i < 40; i++) a = Core.step(a, {}, dt);
  const midVy = a.vy;
  a = Core.step(a, { jump: true }, dt);
  assert.ok(a.vy <= midVy + 1e-9, 'a mid-air press adds no velocity');
  assert.ok(a.offset > 0, 'still on the same arc');

  /* 100 ms input buffer: a press 12 steps before landing still jumps,
     a press 13 steps before landing is dropped */
  const buffered = (lead) => {
    let s = Core.step(Core.createGame(miniLevel([])), { jump: true }, dt);
    let steps = 0;
    while (s.airborne && steps++ < 200) s = Core.step(s, {}, dt);
    const total = steps; /* steps to land without extra input */
    s = Core.step(Core.createGame(miniLevel([])), { jump: true }, dt);
    for (let i = 1; i < total - lead; i++) s = Core.step(s, {}, dt);
    s = Core.step(s, { jump: true }, dt);          /* the buffered press */
    for (let i = 0; i < total && s.airborne; i++) s = Core.step(s, {}, dt);
    return s.airborne;
  };
  assert.equal(buffered(12), true, 'press 12 steps (~100 ms) before landing jumps');
  assert.equal(buffered(13), false, 'press 13 steps before landing is dropped');
});

test('slide lasts 0.70 s with a 0.68 m collider and cannot run while airborne', () => {
  let g = Core.step(Core.createGame(miniLevel([])), { slide: true }, dt);
  assert.ok(g.sliding, 'slide starts on the ground');
  assert.ok(g.events.includes('slide'));
  let steps = 1;
  while (g.sliding && steps++ < 200) g = Core.step(g, {}, dt);
  near(steps * dt, 0.70, dt + 1e-9, 'slide duration ');

  /* a slide pressed in the air inside the 100 ms buffer fires on landing */
  let a = Core.step(Core.createGame(miniLevel([])), { jump: true }, dt);
  assert.equal(a.sliding, false, 'not sliding while airborne');
  for (let i = 0; i < 75; i++) a = Core.step(a, {}, dt);   /* ~0.10 s before touchdown */
  a = Core.step(a, { slide: true }, dt);
  assert.ok(a.airborne, 'still in the air when pressed');
  assert.equal(a.sliding, false, 'sliding cannot start mid-flight');
  let guard = 0;
  while (a.airborne && guard++ < 200) a = Core.step(a, {}, dt);
  assert.ok(a.sliding, 'buffered slide fires on landing');
});

/* ------------------------------------------------------------------ */
/* Collision rules                                                     */
/* ------------------------------------------------------------------ */
test('collision rules: jump blocks clear at height, banners need a slide, trains always block', () => {
  const blockRow = makeRow(0, 10, 'profile', [{ lane: 1, type: 'block', height: 1.2 }], Core.PROFILE_HALF);
  const bannerRow = makeRow(1, 20, 'banner', [{ lane: 1, type: 'banner', underside: Core.SLIDE_BAR }], Core.BANNER_HALF);
  const trainRow = makeRow(2, 30, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF);
  const barrierRow = makeRow(3, 40, 'barrier', [{ lane: 1, type: 'barrier', height: Core.ISOLATED_JUMP_MAX }], Core.PROFILE_HALF);

  const at = (d, offset, sliding = false, lat = 0) =>
    settleLat({ ...Core.createGame(miniLevel([])), d, offset, sliding }, lat);

  /* block / barrier: cleared only with the feet above the top */
  assert.equal(Core.rowHits(at(10, 0), blockRow), true, 'grounded hits a 1.2 m block');
  assert.equal(Core.rowHits(at(10, 1.19), blockRow), true, 'a too-low jump hits');
  assert.equal(Core.rowHits(at(10, 1.2), blockRow), false, 'feet at the top clear it');
  assert.equal(Core.rowHits(at(10, Core.JUMP_APEX), blockRow), false, 'apex clears it');
  assert.equal(Core.rowHits(at(10, 0, true), blockRow), true, 'sliding does not pass under a block');
  assert.equal(Core.rowHits(at(10, 0, false, 2.4), blockRow), false, 'other lane is safe');
  assert.equal(Core.rowHits(at(9.0, 0), blockRow), false, 'outside the 0.55 m window');

  assert.equal(Core.rowHits(at(40, 0), barrierRow), true, 'grounded hits a 0.90 m barrier');
  assert.equal(Core.rowHits(at(40, 0.9), barrierRow), false, '0.90 m jump clears an isolated jump block');
  assert.ok(Core.ISOLATED_JUMP_MAX <= 0.90);

  /* banner: the 0.95 m bar stops standing and jumping runners, slide passes */
  assert.equal(Core.rowHits(at(20, 0), bannerRow), true, 'standing hits the bar');
  assert.equal(Core.rowHits(at(20, 0, true), bannerRow), false, 'sliding (0.68 m) passes under');
  assert.equal(Core.rowHits(at(20, Core.JUMP_APEX), bannerRow), true, 'jumping does not clear a banner');
  assert.equal(Core.rowHits(at(20, 0, false, -2.4), bannerRow), false, 'other lane is safe');

  /* train fills the lane at any height */
  assert.equal(Core.rowHits(at(30, 0), trainRow), true, 'grounded hits a train');
  assert.equal(Core.rowHits(at(30, Core.JUMP_APEX), trainRow), true, 'a train cannot be jumped');
  assert.equal(Core.rowHits(at(30, 0, true), trainRow), true, 'a train cannot be slid under');
  assert.equal(Core.rowHits(at(30, 0, false, 2.4), trainRow), false, 'train only blocks its own lane');
  assert.equal(Core.rowHits(at(27.5, 0), trainRow), false, 'outside the 2.25 m train window');
});

test('a hit costs exactly one life, then invulnerability protects the rest of the window', () => {
  const trainRow = makeRow(0, 10, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF);
  const lvl = miniLevel([trainRow], [], Core.END_D);
  let g = Core.createGame(lvl);
  let steps = 0;
  while (g.hits === 0 && g.status === 'running' && steps++ < 3000) g = Core.step(g, {}, dt);
  assert.equal(g.hits, 1, 'one hit for the train window');
  assert.equal(g.lives, Core.MAX_LIVES - 1);
  assert.ok(g.invulnerable > 0, 'invulnerability starts with the hit');
  /* the invulnerability window keeps costing nothing for the next second */
  for (let i = 0; i < 120; i++) g = Core.step(g, {}, dt);
  assert.equal(g.hits, 1, 'no repeat hit while protected');
  assert.equal(g.lives, Core.MAX_LIVES - 1);

  /* three trains with no dodge ends the run */
  const three = miniLevel([
    makeRow(0, 10, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF),
    makeRow(1, 40, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF),
    makeRow(2, 70, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF)
  ], [], Core.END_D);
  let c = Core.createGame(three);
  steps = 0;
  while (c.status === 'running' && steps++ < 5000) c = Core.step(c, {}, dt);
  assert.equal(c.status, 'crashed');
  assert.equal(c.lives, 0);
  assert.ok(c.events.includes('crash'));
  const after = Core.step(c, { right: true }, dt);
  assert.equal(after.d, c.d, 'a crashed run stops moving');
});

test('swept collision at full speed still registers on the fixed step', () => {
  const rows = [
    makeRow(0, 8, 'barrier', [{ lane: 1, type: 'barrier', height: 0.8 }], Core.PROFILE_HALF),
    makeRow(1, 24, 'banner', [{ lane: 1, type: 'banner', underside: Core.SLIDE_BAR }], Core.BANNER_HALF),
    makeRow(2, 50, 'train', [{ lane: 1, type: 'train' }], Core.TRAIN_HALF)
  ];
  let g = Core.createGame(miniLevel(rows, [], Core.END_D));
  const seen = new Set();
  let steps = 0;
  while (g.status === 'running' && steps++ < 7000) {
    g = Core.step(g, {}, dt);
    for (const e of g.events) if (e === 'hit') seen.add('hit');
  }
  assert.ok(seen.has('hit'), 'running straight into every row registers hits');
  assert.equal(g.hits >= 1, true);
});

/* ------------------------------------------------------------------ */
/* Geometry: 0.30 x f(x) block heights                                 */
/* ------------------------------------------------------------------ */
test('sampled block heights equal 0.30 x f(x) from pathmodel.js', () => {
  const expectedX = [];
  for (let i = 0; i < 9; i++) expectedX.push(4 + i * 0.5);

  for (const seed of [Core.LEVEL_SEED, 1, 2, 3, 42]) {
    const lv = Core.buildLevel(seed);
    const prof = lv.rows.filter(r => r.kind === 'profile');
    assert.equal(prof.length, 54, `seed ${seed}: 6 repeats x 9 samples`);
    for (let k = 0; k < 6; k++) {
      const repeat = prof.filter(r => r.repeat === k);
      assert.equal(repeat.length, 9, `seed ${seed} repeat ${k}`);
      repeat.sort((a, b) => a.sample - b.sample);
      const startD = 40 + k * 86; /* lead + k repeats of (12 m + 74 m gap) */
      for (let i = 0; i < 9; i++) {
        const row = repeat[i];
        assert.equal(row.sample, i);
        assert.equal(row.x, expectedX[i], 'sample x runs 4, 4.5, ... 8');
        assert.equal(row.obstacles.length, 1);
        /* the graded rule: block top = 0.30 x f(x), exactly */
        assert.equal(row.obstacles[0].height, 0.30 * model.f(row.x),
          `seed ${seed} repeat ${k} sample ${i}: height must equal 0.30 x f(${row.x})`);
        assert.equal(row.obstacles[0].height, Core.blockHeight(row.x));
        /* forward metres = 3 x (x - 4), nine blocks 1.5 m apart over 12 m */
        assert.equal(row.d - startD, i * 1.5);
        assert.equal(row.x - 4, (row.d - startD) / 3);
        assert.equal(row.half, Core.PROFILE_HALF, '0.60 m deep blocks');
      }
      /* the arch shape: ends low, vertex (x = 6) tallest at 0.30 x 4 = 1.20 m */
      near(repeat[0].obstacles[0].height, 0.60, 1e-12, 'end height ');
      near(repeat[4].obstacles[0].height, 1.20, 1e-12, 'vertex height ');
      assert.ok(repeat[4].obstacles[0].height <= Core.JUMP_APEX, 'the tallest block stays jumpable');
      assert.ok(repeat[4].obstacles[0].height > repeat[0].obstacles[0].height);
      assert.ok(Math.abs(repeat[0].obstacles[0].height - repeat[8].obstacles[0].height) < 1e-12,
        'the parabola is symmetric');
    }
  }

  /* the helper samples agree with the built rows */
  const samples = Core.profileSamples();
  assert.equal(samples.length, 9);
  for (const s of samples) {
    assert.equal(s.height, 0.30 * model.f(s.x));
    assert.equal(s.forward, s.i * 1.5);
  }

  /* coins on the repeats sit exactly on the scaled curve too */
  for (const coin of level.coins.filter(c => c.profile)) {
    const k = Math.floor((coin.d - 40 + 1e-9) / 86);
    const i = Math.round((coin.d - (40 + k * 86)) / 1.5);
    assert.equal(coin.y, 0.30 * model.f(4 + i * 0.5), 'profile coin lies on the scaled curve');
  }
});

test('profile lane layout: wings offset across lanes, crown in lane 1, coins mark the free lanes', () => {
  for (const k of [0, 1, 2, 3, 4, 5]) {
    const mirror = k % 2 === 1;
    const expected = [];
    for (let i = 0; i < 9; i++) expected.push(Core.profileLane(k, i));
    assert.deepEqual(expected, mirror ? [2, 2, 2, 2, 1, 0, 0, 0, 0] : [0, 0, 0, 0, 1, 2, 2, 2, 2]);
    for (let i = 0; i < 9; i++) {
      assert.equal(Core.profileLane(k, i), expected[i]);
    }
  }
  /* each repeat: coins in both free lanes at every sample */
  for (let k = 0; k < 6; k++) {
    const startD = 40 + k * 86;
    for (let i = 0; i < 9; i++) {
      const d = startD + i * 1.5;
      const blocked = Core.profileLane(k, i);
      const here = level.coins.filter(c => c.profile && Math.abs(c.d - d) < 1e-9);
      assert.equal(here.length, 2, `repeat ${k} sample ${i}: two safe-lane coins`);
      assert.ok(here.every(c => c.lane !== blocked), 'coins mark the safe neighbouring route');
      assert.deepEqual(here.map(c => c.lane).sort(), [0, 1, 2].filter(l => l !== blocked));
    }
  }
});

/* ------------------------------------------------------------------ */
/* Level structure                                                     */
/* ------------------------------------------------------------------ */
test('level structure: trains occupy one lane and never all three lanes are blocked', () => {
  assert.equal(level.rows.length, 72, '54 profile rows + 18 filler rows');
  const trains = level.rows.filter(r => r.kind === 'train');
  assert.ok(trains.length >= 6, 'at least one train per gap plus the tail train');
  for (const row of trains) {
    assert.equal(row.obstacles.length, 1, 'one train per row, one lane each');
    assert.equal(row.obstacles[0].type, 'train');
    assert.ok(row.obstacles[0].lane >= 0 && row.obstacles[0].lane <= 2);
    assert.equal(row.half, Core.TRAIN_HALF);
  }
  for (const row of level.rows) {
    const lanes = row.obstacles.map(o => o.lane);
    assert.equal(new Set(lanes).size, lanes.length, `row ${row.id} uses distinct lanes`);
    if (lanes.length === 3) {
      /* only an all-lane jumpable barrier wall may fill every lane */
      assert.equal(row.kind, 'barrier', `row ${row.id} fills all lanes but is not a barrier wall`);
      for (const o of row.obstacles) {
        assert.ok(o.height <= Core.ISOLATED_JUMP_MAX, 'every lane of a full wall is jumpable');
      }
    }
    if (row.kind === 'banner') assert.ok(lanes.length <= 2, 'banners never fill all three lanes');
    if (row.kind === 'barrier') {
      for (const o of row.obstacles) assert.ok(o.height <= Core.ISOLATED_JUMP_MAX);
    }
  }
  /* rows are strictly ordered along the timed route */
  for (let i = 1; i < level.rows.length; i++) {
    assert.ok(level.rows[i].d > level.rows[i - 1].d, 'rows increase');
  }
  assert.ok(level.rows[level.rows.length - 1].d < Core.END_D, 'all rows sit before the gate');
});

test('deterministic level building and deterministic stepping', () => {
  assert.deepEqual(Core.buildLevel(7), Core.buildLevel(7), 'same seed gives an identical level');
  assert.notDeepEqual(Core.buildLevel(7), Core.buildLevel(8), 'different seeds differ');
  assert.deepEqual(Core.buildLevel(), level, 'the default level is stable');

  const rows = [makeRow(0, 6, 'barrier', [{ lane: 1, type: 'barrier', height: 0.7 }], Core.PROFILE_HALF)];
  const lv = miniLevel(rows, [], Core.END_D);
  let a = Core.createGame(lv);
  let b = Core.createGame(lv);
  const inputAt = i => ({ left: i === 10, right: i === 60, jump: i === 120, slide: i === 300 });
  for (let i = 0; i < 400; i++) {
    const input = inputAt(i);
    const snapshot = { ...input };
    a = Core.step(a, input, dt);
    b = Core.step(b, input, dt);
    assert.deepEqual(input, snapshot, 'input is never mutated');
  }
  assert.deepEqual(a, b, 'identical inputs give identical state');
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, 'state is plain JSON data');
});

/* ------------------------------------------------------------------ */
/* Coins                                                               */
/* ------------------------------------------------------------------ */
test('coins sit on the scaled curve, are collected once, and respect body height', () => {
  const curveCoins = level.coins.filter(c => c.profile);
  assert.equal(curveCoins.length, 108, '6 repeats x 9 samples x 2 safe lanes');
  for (const coin of curveCoins) {
    const k = Math.floor((coin.d - 40 + 1e-9) / 86);
    const i = Math.round((coin.d - (40 + k * 86)) / 1.5);
    assert.equal(coin.y, 0.30 * model.f(4 + i * 0.5), 'coin y equals 0.30 x f(x) exactly');
  }

  const coinRow = [];
  const lv = miniLevel(coinRow, [{ id: 0, d: 5, lane: 1, y: 0.6 }], Core.END_D);
  let g = Core.createGame(lv);
  while (g.d < 6 && g.status === 'running') g = Core.step(g, {}, dt);
  assert.equal(g.coins, 1);
  assert.equal(g.score, Core.COIN_SCORE);
  assert.deepEqual(g.coinsCollected, [0]);
  for (let i = 0; i < 300 && g.status === 'running'; i++) g = Core.step(g, {}, dt);
  assert.equal(g.coins, 1, 'the same coin is never collected twice');

  /* a coin above the head needs a jump; a coin at ground level is taken standing */
  const high = miniLevel([], [{ id: 0, d: 5, lane: 1, y: 3.0 }], Core.END_D);
  let hg = Core.createGame(high);
  while (hg.d < 6 && hg.status === 'running') hg = Core.step(hg, {}, dt);
  assert.equal(hg.coins, 0, '3.0 m is above a 1.60 m standing runner');
  let jg = Core.createGame(high);
  let jumped = false;
  while (jg.d < 6 && jg.status === 'running') {
    if (!jumped && jg.d > 2.5) { jg = Core.step(jg, { jump: true }, dt); jumped = true; }
    else jg = Core.step(jg, {}, dt);
  }
  assert.equal(jg.coins, 1, 'a jump reaches the high coin');
});

/* ------------------------------------------------------------------ */
/* Timed route: every row is solvable                                   */
/* ------------------------------------------------------------------ */
test('every obstacle row is solvable on the timed route (plan + replay, zero hits)', () => {
  const seeds = [Core.LEVEL_SEED, 1, 2, 3, 5, 8, 13, 21, 34, 55, 77, 99];
  for (const seed of seeds) {
    const lv = Core.buildLevel(seed);
    const plan = Core.planRoute(lv);
    assert.ok(plan.ok, `seed ${seed} must have a hit-free route (nodes=${plan.nodes})`);
    assert.ok(plan.inputs.length > 0, `seed ${seed} plans inputs`);

    /* mandatory inputs are at least 1.0 s apart */
    let prev = -Infinity;
    for (const inp of plan.inputs) {
      assert.ok(inp.t >= prev + Core.MIN_INPUT_GAP - 1e-9,
        `seed ${seed}: inputs ${prev.toFixed(3)} -> ${inp.t.toFixed(3)} closer than 1.0 s`);
      prev = inp.t;
    }

    /* every train reaction happens inside the 1.2 s warning window */
    for (const inp of plan.inputs) {
      const row = lv.rows[inp.rowId];
      if (row.kind !== 'train') continue;
      const tEntry = Core.timeAtDistance(row.d - row.half);
      assert.ok(inp.t >= tEntry - Core.TRAIN_WARNING - 1e-9,
        `seed ${seed}: train row ${row.id} reacted before its warning`);
      assert.ok(inp.t <= tEntry - Core.LANE_CHANGE_TIME + 1e-9,
        `seed ${seed}: train row ${row.id} changes lane in time`);
    }

    /* replay the plan on the real 120 Hz simulation */
    const crossed = new Set();
    let s = Core.createGame(lv);
    const actions = plan.inputs.slice().sort((a, b) => a.t - b.t);
    let ai = 0;
    let steps = 0;
    while (s.status === 'running' && steps++ < 7000) {
      let input = {};
      if (ai < actions.length && s.t + dt >= actions[ai].t - 1e-9) {
        const act = actions[ai].action;
        if (act === 'jump') input = { jump: true };
        else if (act === 'slide') input = { slide: true };
        else if (act.startsWith('lane')) {
          input = Number(act.slice(4)) < s.lane ? { left: true } : { right: true };
        }
        ai++;
      }
      s = Core.step(s, input, dt);
      for (const row of lv.rows) {
        if (Math.abs(s.d - row.d) <= row.half) crossed.add(row.id);
      }
      assert.equal(s.events.includes('hit'), false,
        `seed ${seed}: hit at t=${s.t.toFixed(3)} d=${s.d.toFixed(3)}`);
    }
    assert.equal(ai, actions.length, `seed ${seed}: every planned input fired`);
    assert.equal(s.status, 'finished', `seed ${seed}: the run reaches the ofrenda gate`);
    near(s.t, 56, 1e-9, `seed ${seed} finish time `);
    near(s.d, Core.END_D, 1e-6, `seed ${seed} finish distance `);
    assert.equal(s.hits, 0, `seed ${seed}: zero hits`);
    assert.equal(s.lives, Core.MAX_LIVES, `seed ${seed}: all lives kept`);
    assert.equal(crossed.size, lv.rows.length,
      `seed ${seed}: crossed ${crossed.size} of ${lv.rows.length} rows — every row was passed on the timed route`);
  }
});

test('the default plan exercises lanes, jumps and slides and replays identically', () => {
  const plan = Core.planRoute(level);
  assert.ok(plan.ok);
  const kinds = plan.inputs.reduce((acc, i) => {
    const k = i.action === 'jump' ? 'jump' : i.action === 'slide' ? 'slide' : 'lane';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  assert.ok(kinds.lane >= 4, 'the route changes lanes');
  assert.ok(kinds.jump >= 6, 'the route jumps the crowns and barrier walls');
  assert.ok(kinds.slide >= 1, 'the route slides under at least one banner');

  const a = Core.simulatePlan(level, plan);
  const b = Core.simulatePlan(level, plan);
  assert.deepEqual(a, b, 'replaying a plan is deterministic');
  assert.equal(a.status, 'finished');
  assert.equal(a.hits, 0);
  assert.ok(a.coins > 40, `the route collects curve coins (${a.coins})`);
  assert.equal(a.score, a.coins * Core.COIN_SCORE);

  /* the solver refuses to claim success without a real simulation */
  const blocked = miniLevel([makeRow(0, 5, 'train', [{ lane: 0, type: 'train' }, { lane: 1, type: 'train' }, { lane: 2, type: 'train' }], Core.TRAIN_HALF)], [], 50);
  const bad = Core.planRoute(blocked);
  assert.equal(bad.ok, false, 'an impossible all-lane train is never reported solvable');
});

/* ------------------------------------------------------------------ */
/* Fixed timestep                                                      */
/* ------------------------------------------------------------------ */
test('fixed 120 Hz ticker with at most 4 catch-up steps', () => {
  const clock = Core.makeClock();
  assert.equal(Core.tick(clock, 1 / 60), 2, 'a 60 fps frame is two steps');
  assert.ok(clock.acc < Core.FIXED_STEP);
  assert.equal(Core.tick(clock, 1 / 240), 0, 'half a step waits for its pair');
  assert.ok(clock.acc > 0);
  assert.equal(Core.tick(clock, 1 / 240), 1, 'the pair now completes a step');
  assert.equal(Core.tick(clock, 1), 4, 'a huge frame is capped at 4 catch-up steps');
  assert.ok(clock.acc < Core.FIXED_STEP, 'the backlog beyond the cap is dropped');
  assert.equal(Core.tick(clock, -5), 0, 'bad frame times are ignored');
  assert.equal(Core.tick(clock, NaN), 0, 'NaN frame times are ignored');
  /* 56 s of 60 fps frames advances exactly 56 s of simulation */
  const c2 = Core.makeClock();
  let steps = 0;
  for (let i = 0; i < 60 * 56; i++) steps += Core.tick(c2, 1 / 60);
  assert.equal(steps, 120 * 56);
});
