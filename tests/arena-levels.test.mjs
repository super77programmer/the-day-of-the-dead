/*
 * tests/arena-levels.test.mjs - the 3D lane runner levels of this branch.
 *
 * These tests are the proof that the levels are exact and fair:
 *   * the binding numbers of every level (duration, repeats, speed ramp);
 *   * the binding geometry (block top = 0.30 * f(x), forward = 3 * (x - start),
 *     nine blocks 1.5 m apart per repeat, 0.60 m deep, lanes at -2.4 / 0 / +2.4);
 *   * every block height is exactly the height pathmodel.js gives (nobody edited it);
 *   * every obstacle row of every level can be passed (no unfair spawn);
 *   * the timed route of every level: no hit, every coin, and 1.0 s between the
 *     mandatory inputs.
 *
 * Run with: node --test tests/
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../pathmodel.js';
import engine from '../src/levels/engine.js';
import level1 from '../src/levels/level1.js';
import level3 from '../src/levels/level3.js';
import level4 from '../src/levels/level4.js';
import level5 from '../src/levels/level5.js';
import level6 from '../src/levels/level6.js';

const { f, pieces } = model;
const { buildLevel, simulate, solveRoute, TUNING, GEOMETRY } = engine;

const near = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);

/** The binding table of R3D_CONTRACT.md for the levels of this branch. */
const BINDING = [
  { params: level1, id: 1, piece: 1, duration: 48, repeats: 5, speedStart: 8.0, speedEnd: 9.4 },
  { params: level3, id: 3, piece: 3, duration: 56, repeats: 6, speedStart: 9.2, speedEnd: 10.6 },
  { params: level4, id: 4, piece: 4, duration: 64, repeats: 7, speedStart: 9.8, speedEnd: 11.2 },
  { params: level5, id: 5, piece: 5, duration: 72, repeats: 8, speedStart: 10.4, speedEnd: 11.8 },
  { params: level6, id: 6, piece: 6, duration: 80, repeats: 9, speedStart: 11.0, speedEnd: 12.4 }
];

const built = BINDING.map(entry => ({ ...entry, level: buildLevel(entry.params, model) }));

test('the five levels of this branch carry the binding numbers', () => {
  for (const { params, id, piece, duration, repeats, speedStart, speedEnd, level } of built) {
    assert.equal(params.id, id, 'level file id');
    assert.equal(params.piece, piece, 'level file piece');
    assert.equal(level.id, id);
    assert.equal(level.piece, piece);
    assert.equal(level.duration, duration, `L${id} duration`);
    assert.equal(level.repeats, repeats, `L${id} labelled repeats`);
    assert.equal(level.speedStart, speedStart, `L${id} start speed`);
    assert.equal(level.speedEnd, speedEnd, `L${id} end speed`);
    assert.equal(level.equation, pieces[piece - 1].equation, `L${id} equation comes from pathmodel`);
    assert.deepEqual(level.domain, [pieces[piece - 1].min, pieces[piece - 1].max], `L${id} domain`);
    assert.equal(level.verticalScale, 0.30, 'the vertical scale is shown in the level');
    assert.equal(level.forwardScale, 3, 'the forward scale is shown in the level');
  }
});

test('the track length follows the binding duration and speed ramp', () => {
  for (const { id, duration, speedStart, speedEnd, level } of built) {
    const expected = (speedStart + speedEnd) / 2 * duration;
    near(level.trackLength, expected, 1e-9);
    assert.ok(level.repeatCount >= 1, `L${id} has repeats`);
  }
});

test('every block top is exactly 0.30 * f(x) and every forward is 3 * (x - domain start)', () => {
  for (const { id, level } of built) {
    const start = level.domain[0];
    const profile = level.profileRows;
    assert.ok(profile.length >= 9, `L${id} has a profile`);
    for (const row of profile) {
      near(row.height, 0.30 * f(row.x), 1e-12);            // block top in metres
      near(row.curve, f(row.x), 1e-12);                   // exactly the printed curve
      // the domain maps to 12 m of track, the repeats tile the track on the 1.5 m grid
      near(row.forward - row.repeat * 13.5, 3 * (row.x - start), 1e-12);
    }
  }
});

test('one repeat spans 12 m: nine blocks, 1.5 m apart, 0.60 m deep, sampled every 0.5 x-unit', () => {
  assert.equal(GEOMETRY.SAMPLES, 9);
  assert.equal(GEOMETRY.BLOCK_SPACING, 1.5);
  assert.equal(GEOMETRY.BLOCK_DEPTH, 0.60);
  assert.equal(GEOMETRY.REPEAT_SPAN, 12);
  assert.equal(GEOMETRY.SAMPLE_STEP, 0.5);
  assert.deepEqual([...GEOMETRY.LANE_OFFSETS], [-2.4, 0, 2.4]);
  for (const { id, level } of built) {
    const start = level.domain[0];
    for (let repeat = 0; repeat < level.repeatCount; repeat++) {
      const rows = level.profileRows.filter(row => row.repeat === repeat);
      assert.equal(rows.length, 9, `L${id} repeat ${repeat} has nine profile blocks`);
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        near(row.x, start + 0.5 * j, 1e-12);
        near(row.forward, repeat * 13.5 + 1.5 * j, 1e-12);
        assert.ok(row.lane >= 0 && row.lane < 3, 'a row sits in one of the three lanes');
        assert.ok(Math.abs(level.laneOffsets[row.lane]) === 2.4 || level.laneOffsets[row.lane] === 0,
          'lanes are at -2.4, 0 and +2.4 metres');
      }
      // the nine blocks of a repeat are 1.5 m apart and the repeat spans 12 m
      near(rows[8].forward - rows[0].forward, 12, 1e-12);
    }
  }
});

test('a zero-height sample is a floor marker, never a block', () => {
  for (const { id, level } of built) {
    for (const row of level.profileRows) {
      if (row.height <= 0) assert.equal(row.kind, 'marker', `L${id} marker at ${row.forward}`);
      else assert.notEqual(row.kind, 'marker', `L${id} block at ${row.forward}`);
    }
    for (const row of level.rows) {
      if (row.profile) continue;
      assert.ok(['slide-bar', 'jump-block'].includes(row.kind), `L${id} obstacle kind at ${row.forward}`);
    }
  }
  // level 1 starts at y = 0, so the first sample of every repeat is a marker
  const first = built.find(entry => entry.id === 1).level;
  const markers = first.profileRows.filter(row => row.repeat === 0);
  assert.equal(markers[0].height, 0);
  assert.equal(markers[0].kind, 'marker');
});

test('the trackside sign carries the equation, the domain and the coefficient a', () => {
  for (const { id, level } of built) {
    assert.equal(level.sign.equation, level.equation, `L${id} sign equation`);
    assert.equal(level.sign.domain, `${level.domain[0]} <= x <= ${level.domain[1]}`, `L${id} sign domain`);
    assert.ok(level.sign.working.length > 0, `L${id} sign working`);
    if (pieces[level.piece - 1].type === 'parabola') {
      assert.equal(level.a, pieces[level.piece - 1].a, `L${id} a comes from pathmodel`);
      assert.ok(level.sign.working.includes(`a = ${level.a}`), `L${id} the sign shows a`);
    }
  }
});

test('the coins mark the safe neighbouring route, one per profile row', () => {
  for (const { id, level } of built) {
    const route = new Set(level.routeLanes);
    assert.equal(route.size, 3, `L${id} the route uses every lane`);
    for (const coin of level.coins) {
      assert.equal(coin.lane, level.routeLanes[coin.repeat], `L${id} coin lane`);
      assert.notEqual(coin.lane, level.profileRows.find(r => r.forward === coin.forward).lane,
        `L${id} the coin lane is the neighbouring lane, not the block lane`);
      near(coin.y, 0.30 * f(coin.x), 1e-12);              // the coin sits on the curve
    }
    const blocked = new Set(level.slideBars.map(bar => `${bar.repeat}|${bar.lane}|${bar.forward}`));
    for (const block of level.jumpBlocks) blocked.add(`${block.repeat}|${block.lane}|${block.forward}`);
    const expected = level.profileRows.filter(row => {
      const lane = level.routeLanes[row.repeat];
      return !blocked.has(`${row.repeat}|${lane}|${row.forward}`);
    }).length;
    assert.equal(level.coins.length, expected, `L${id} coin count`);
  }
});

test('every obstacle row of every level can be passed - no unfair spawn', () => {
  for (const { id, level } of built) {
    const forwardOf = row => row.forward;
    const rowsByForward = new Map();
    for (const row of level.rows) {
      const key = row.forward.toFixed(3);
      if (!rowsByForward.has(key)) rowsByForward.set(key, []);
      rowsByForward.get(key).push(row);
    }
    for (const row of level.rows) {
      const near2 = level.rows.filter(other =>
        Math.abs(forwardOf(other) - forwardOf(row)) <= GEOMETRY.BLOCK_DEPTH);
      // the runner always has a lane to run in: never all three lanes are blocked
      const blockedLanes = new Set(near2.filter(other => other.kind !== 'marker').map(other => other.lane));
      assert.ok(blockedLanes.size <= 2,
        `L${id} row ${row.forward}: lanes ${[...blockedLanes].join(',')} are blocked, the runner has no lane`);
      // and every blocked lane can still be cleared with the allowed moves
      for (const other of near2) {
        if (other.kind === 'marker') continue;
        if (other.kind === 'slide-bar') {
          assert.ok(TUNING.slideHeight < other.underside,
            `L${id} the bar at ${other.forward} can be slid under`);
        } else {
          assert.ok(other.height <= TUNING.jumpApex,
            `L${id} the block at ${other.forward} is ${other.height} m, a normal jump clears ${TUNING.jumpApex} m`);
        }
      }
    }
  }
});

test('the timed route of every level: no hit, every coin, 1.0 s between the inputs', () => {
  for (const { id, level } of built) {
    const solved = solveRoute(level, { width: 120, decisionStep: 0.05 });
    assert.ok(solved.ok, `L${id} has a clean route (${solved.reason})`);
    assert.ok(solved.actions.length > 0, `L${id} the route is not empty`);

    const times = solved.actions.map(action => action.t);
    for (let i = 1; i < times.length; i++) {
      assert.ok(times[i] - times[i - 1] >= TUNING.train.minInputSpacing - 1e-9,
        `L${id} inputs ${i - 1} and ${i} are only ${(times[i] - times[i - 1]).toFixed(3)} s apart`);
    }
    for (const action of solved.actions) {
      assert.ok(['left', 'right', 'jump', 'slide', 'jumpLeft', 'jumpRight', 'slideLeft', 'slideRight']
        .includes(action.action), `L${id} action ${action.action}`);
    }

    // the route is replayed through the exact physics, not trusted from the search
    const run = simulate(level, solved.actions);
    assert.equal(run.hits, 0, `L${id} the timed route hits something: ${JSON.stringify(run.firstHit)}`);
    assert.equal(run.coinsCollected, level.coins.length, `L${id} the timed route misses coins`);
    assert.ok(run.finishTime >= level.duration - 0.5, `L${id} the route reaches the gate`);
    assert.ok(run.distance >= level.trackLength - 0.5, `L${id} the route covers the track`);
  }
});

test('the physics keep the binding tuning', () => {
  const level = built[0].level;
  const dt = 1 / 120;
  const advance = (state, steps, action = null) => {
    let next = state;
    for (let i = 0; i < steps; i++) next = engine.stepRun(next, level, action, dt);
    return next;
  };

  // jump: apex 1.45 m, 0.72 s in the air
  let state = engine.createRunState(level);
  let maxOffset = 0;
  let airTime = 0;
  for (let i = 0; i < 200; i++) {
    state = engine.stepRun(state, level, i === 0 ? 'jump' : null, dt);
    maxOffset = Math.max(maxOffset, state.offset);
    if (state.offset > 0) airTime += dt;
  }
  near(maxOffset, TUNING.jumpApex, 0.01);
  near(airTime, TUNING.jumpDuration, 0.02);

  // lane change: 0.22 s from one lane centre to the next, never a teleport
  const moveLeft = level.startLane > 0;
  const start = engine.laneOffset(level.startLane);
  const target = engine.laneOffset(moveLeft ? level.startLane - 1 : level.startLane + 1);
  state = engine.createRunState(level);
  state = engine.stepRun(state, level, moveLeft ? 'left' : 'right', dt);
  const half = advance(state, 11);
  assert.ok(half.lat > Math.min(start, target) && half.lat < Math.max(start, target),
    'the runner moves over the lane change');
  const done = advance(state, 26);
  near(done.lat, target, 1e-9);
  near(done.t - state.t, TUNING.laneChange, 0.02);

  // slide: 0.70 s
  state = engine.createRunState(level);
  state = engine.stepRun(state, level, 'slide', dt);
  near(state.slideEnd, TUNING.slideDuration, 1e-9);      // the slide ends 0.70 s after the press

  // a combined action changes the lane and jumps in the same input
  state = engine.createRunState(level);
  state = engine.stepRun(state, level, moveLeft ? 'jumpLeft' : 'jumpRight', dt);
  assert.equal(state.laneTarget, moveLeft ? level.startLane - 1 : level.startLane + 1);
  assert.notEqual(state.jumpStart, null);
});

test('a hit is counted once, and the first hit says what it was', () => {
  const level = built.find(entry => entry.id === 1).level;
  const bar = level.slideBars[0];
  const dt = 1 / 120;
  let state = engine.createRunState(level);
  state = {
    ...state,
    lat: engine.laneOffset(bar.lane),
    laneTarget: bar.lane,
    laneStartLat: engine.laneOffset(bar.lane)
  };
  let first = null;
  while (!state.finished && state.t < 20) {
    const before = state.hits;
    state = engine.stepRun(state, level, null, dt);
    if (state.hits > before && !first) first = { hits: state.hits, hit: state.firstHit };
  }
  assert.ok(first, 'the runner hits the bar');
  assert.equal(first.hits, 1, 'the bar is counted once');
  assert.equal(first.hit.kind, 'bar');
  assert.equal(first.hit.forward, bar.forward);
});

test('the shared engine builds every level file, and the browser build exposes it', () => {
  for (const { id, params, level } of built) {
    const again = buildLevel(params, model);
    assert.equal(again.rows.length, level.rows.length, `L${id} is deterministic`);
    assert.deepEqual(again.coins.map(coin => coin.forward), level.coins.map(coin => coin.forward));
  }
  assert.equal(typeof engine.buildLevel, 'function');
  assert.equal(typeof engine.solveRoute, 'function');
  assert.equal(typeof engine.simulate, 'function');
});
