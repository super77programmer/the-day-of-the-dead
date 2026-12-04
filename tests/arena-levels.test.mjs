// Tests for the 3D lane runner levels (src/levels/engine.js). node --test.
// Numbers are the binding table in R3D_CONTRACT.md (advisor Dot, Dec 4 8:30 PM).
import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../pathmodel.js';
import engine from '../src/levels/engine.js';

const {
  GEOMETRY, LEVEL_TABLE, buildLevel, speedAt, forwardAt, timeAtForward, solve
} = engine;
const LEVEL_IDS = [1, 2, 3, 4, 5, 6];
const STATED = { 1: 48, 2: 56, 3: 56, 4: 64, 5: 72, 6: 80 };
const MIN_SECONDS = 40;
const MAX_SECONDS = 90;

const levels = Object.fromEntries(LEVEL_IDS.map(id => [id, buildLevel(LEVEL_TABLE[id], model)]));

test('binding level table: six levels, stated durations 48/56/56/64/72/80 s, all inside 40-90 s', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    assert.equal(p.duration, STATED[id], `level ${id} stated duration`);
    assert.ok(p.duration >= MIN_SECONDS && p.duration <= MAX_SECONDS, `level ${id} duration ${p.duration}`);
    assert.ok(p.speedStart < p.speedEnd, `level ${id} speed ramps up`);
  }
});

test('speed ramp: speedAt hits the binding speeds at the start and end of every level', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    assert.ok(Math.abs(speedAt(p, 0) - p.speedStart) < 1e-9, `level ${id} start speed`);
    assert.ok(Math.abs(speedAt(p, p.duration) - p.speedEnd) < 1e-9, `level ${id} end speed`);
  }
});

test('track length is the integral of the speed ramp: average speed x stated duration, for every level', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    const L = levels[id];
    const expected = (p.speedStart + p.speedEnd) / 2 * p.duration;
    assert.ok(Math.abs(L.trackLength - expected) < 1e-9, `level ${id} track ${L.trackLength} != ${expected}`);
    assert.ok(Math.abs(forwardAt(p, p.duration) - L.trackLength) < 1e-9, `level ${id} forwardAt(duration)`);
  }
});

test('implied duration from the physical block track (repeats x 13.5 m, with ramp) is inside 40-90 s and within one repeat of the stated duration', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    const L = levels[id];
    const physicalLength = L.repeatCount * GEOMETRY.REPEAT_PITCH;
    const implied = timeAtForward(p, physicalLength);
    assert.ok(implied >= MIN_SECONDS && implied <= MAX_SECONDS, `level ${id} implied ${implied.toFixed(2)} s`);
    // The track is rounded up to whole repeats, so it can overshoot by at most one
    // repeat pitch, which takes at most REPEAT_PITCH / speedStart seconds at the slowest speed.
    const slack = GEOMETRY.REPEAT_PITCH / p.speedStart;
    assert.ok(Math.abs(implied - p.duration) <= slack, `level ${id} implied ${implied.toFixed(2)} vs stated ${p.duration}`);
  }
});

test('blocks cover the whole track: repeats x pitch is never shorter than the track, with less than one pitch of margin', () => {
  for (const id of LEVEL_IDS) {
    const L = levels[id];
    assert.ok(L.repeatCount * GEOMETRY.REPEAT_PITCH >= L.trackLength - 1e-9, `level ${id} blocks stop short of the gate`);
    assert.ok(L.runOut >= 0 && L.runOut < GEOMETRY.REPEAT_PITCH, `level ${id} runOut ${L.runOut}`);
  }
});

test('curve geometry: every block top is exactly 0.30 x f(x) on the printed piece, nine samples per repeat', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    const piece = model.pieces[p.piece - 1];
    const L = levels[id];
    assert.equal(L.rows.length, L.repeatCount * GEOMETRY.SAMPLES, `level ${id} row count`);
    for (const row of L.rows) {
      const x = piece.min + GEOMETRY.SAMPLE_STEP * row.sample;
      assert.ok(Math.abs(row.x - x) < 1e-12, `level ${id} x of row ${row.index}`);
      assert.ok(Math.abs(row.height - GEOMETRY.VERTICAL_SCALE * model.f(x)) < 1e-12, `level ${id} height of row ${row.index}`);
      assert.ok(row.x >= piece.min - 1e-12 && row.x <= piece.max + 1e-12, `level ${id} x in domain`);
    }
    for (const sample of L.profile) {
      assert.ok(Math.abs(sample.y - model.f(sample.x)) < 1e-12, `level ${id} profile y`);
    }
  }
});

test('forward positions: every row is exactly 1.5 m after the previous one, including across repeats, and the first row is at the start line', () => {
  for (const id of LEVEL_IDS) {
    const L = levels[id];
    for (let i = 1; i < L.rows.length; i++) {
      const gap = L.rows[i].forward - L.rows[i - 1].forward;
      assert.ok(Math.abs(gap - GEOMETRY.BLOCK_SPACING) < 1e-9, `level ${id} row gap ${gap} at row ${i}`);
    }
    assert.equal(L.rows[0].forward, 0, `level ${id} first row at the start line`);
  }
});

test('no unfair row: every obstacle row leaves at least two lanes free', () => {
  for (const id of LEVEL_IDS) {
    const L = levels[id];
    const byForward = new Map();
    for (const row of L.rows) {
      const key = row.forward.toFixed(6);
      if (!byForward.has(key)) byForward.set(key, new Set());
      if (row.kind === 'block') byForward.get(key).add(row.lane);
    }
    for (const [key, blocked] of byForward) {
      assert.ok(blocked.size <= 1, `level ${id} row at ${key} m blocks ${blocked.size} lanes`);
    }
  }
});

test('every level is solvable: the solver finds a clean route, the exact simulation confirms it, and it finishes at the stated time', () => {
  for (const id of LEVEL_IDS) {
    const p = LEVEL_TABLE[id];
    const result = solve(levels[id], { width: 80 });
    assert.equal(result.ok, true, `level ${id} unsolved: ${result.reason}`);
    assert.equal(result.result.hits, 0, `level ${id} planned route collides`);
    assert.ok(Math.abs(result.result.finishTime - p.duration) < 0.05, `level ${id} finish ${result.result.finishTime}`);
  }
});
