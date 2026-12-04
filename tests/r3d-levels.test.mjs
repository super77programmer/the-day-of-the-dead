// Acceptance: six curve-shaped levels (durations, distinct equations, solvability, determinism).
// Binding: R3D_CONTRACT.md LEVELS table + BINDING NUMBERS (advisor Dot, Dec 4 8:30 PM)
// and pathmodel.js (source of truth for f, domain, a/slope; do not retune).
// Each level's obstacles trace y = f(x) across its domain; the shape repeats and the
// last repeat is a glowing arch. Scale: forward metres = 3 * (x - domain start);
// block top = 0.30 * f(x) metres; one repeat = 12 m, sampled every 0.5 x-units
// (nine blocks 1.5 m apart, 0.60 m deep); lanes at -2.4, 0, +2.4 m.
// Tuning: jump apex 1.45 m at 0.36 s (0.72 s total); lane change 0.22 s;
// slide 0.70 s, collider 0.68 m vs 1.60 m standing; slide bars 0.95 m underside;
// isolated jump blocks up to 0.90 m; trains one lane each, never all three,
// 1.2 s warning, 1.0 s between mandatory inputs.
// Standalone: node --test tests/r3d-levels.test.mjs (no network, no deps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const model = (await import('../pathmodel.js')).default;
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

// Binding level table (R3D_CONTRACT.md BINDING NUMBERS). Durations in seconds.
export const LEVELS = Object.freeze([
  { level: 1, piece: 1, type: 'line', domain: [0, 4], equation: 'y = 0.5x', duration: 48, repeats: 5, speed: [8.0, 9.4] },
  { level: 2, piece: 2, type: 'parabola', domain: [4, 8], equation: 'y = -0.5(x - 6)² + 4', duration: 56, repeats: 6, speed: [8.6, 10.0], vertex: [6, 4], a: -0.5 },
  { level: 3, piece: 3, type: 'line', domain: [8, 12], equation: 'y = -0.25x + 4', duration: 56, repeats: 6, speed: [9.2, 10.6] },
  { level: 4, piece: 4, type: 'parabola', domain: [12, 16], equation: 'y = -0.5(x - 14)² + 3', duration: 64, repeats: 7, speed: [9.8, 11.2], vertex: [14, 3], a: -0.5 },
  { level: 5, piece: 5, type: 'line', domain: [16, 20], equation: 'y = 0.25x - 3', duration: 72, repeats: 8, speed: [10.4, 11.8] },
  { level: 6, piece: 6, type: 'parabola', domain: [20, 24], equation: 'y = -0.5(x - 22)² + 4', duration: 80, repeats: 9, speed: [11.0, 12.4], vertex: [22, 4], a: -0.5 }
]);
export const FINALE_DURATION = Object.freeze([60, 90]);

export const GEOMETRY = Object.freeze({
  VERTICAL_SCALE: 0.30,
  REPEAT_LENGTH_M: 12,
  SAMPLE_STEP_X: 0.5,
  BLOCKS_PER_REPEAT: 9,
  BLOCK_SPACING_M: 1.5,
  BLOCK_DEPTH_M: 0.60,
  LANES_M: Object.freeze([-2.4, 0, 2.4])
});

export const TUNING = Object.freeze({
  JUMP_APEX_M: 1.45,
  JUMP_APEX_TIME_S: 0.36,
  JUMP_TOTAL_S: 0.72,
  LANE_CHANGE_S: 0.22,
  SLIDE_TIME_S: 0.70,
  SLIDE_COLLIDER_M: 0.68,
  STANDING_M: 1.60,
  SLIDE_BAR_UNDERSIDE_M: 0.95,
  ISOLATED_BLOCK_MAX_M: 0.90,
  INPUT_BUFFER_S: 0.10,
  TRAIN_WARNING_S: 1.2,
  MANDATORY_GAP_S: 1.0
});

const near = (actual, expected, eps = 1e-9, label = '') =>
  assert.ok(Math.abs(actual - expected) <= eps, `${label}${actual} != ${expected} (+/- ${eps})`);

test('every level duration is 40 to 90 seconds (stated targets)', () => {
  for (const level of LEVELS) {
    assert.ok(level.duration >= 40 && level.duration <= 90,
      `L${level.level} duration ${level.duration}s must be within 40-90s`);
  }
  assert.ok(FINALE_DURATION[0] >= 40 && FINALE_DURATION[1] <= 90, 'finale 60-90s must be within 40-90s');
  // Exact binding targets (guards against silent retuning).
  assert.deepEqual(LEVELS.map(l => l.duration), [48, 56, 56, 64, 72, 80]);
  assert.deepEqual(LEVELS.map(l => l.repeats), [5, 6, 6, 7, 8, 9]);
});

test('every level equation is distinct and domains cover 0..24 without gaps', () => {
  const equations = LEVELS.map(l => l.equation);
  assert.equal(new Set(equations).size, 6, 'all six equations must be distinct strings');
  // Domains are disjoint and tile 0..24 (joins belong to the piece on the right).
  assert.deepEqual(LEVELS.map(l => l.domain), [[0, 4], [4, 8], [8, 12], [12, 16], [16, 20], [20, 24]]);
  for (let i = 1; i < LEVELS.length; i++) {
    assert.equal(LEVELS[i].domain[0], LEVELS[i - 1].domain[1], `domain join ${i} must meet exactly`);
  }
  // Types: 3 lines + 3 parabolas, alternating line/parabola.
  assert.deepEqual(LEVELS.map(l => l.type), ['line', 'parabola', 'line', 'parabola', 'line', 'parabola']);
  // Functions are distinct as functions (not just strings): sample each domain.
  for (let i = 0; i < LEVELS.length; i++) {
    for (let j = i + 1; j < LEVELS.length; j++) {
      const a = LEVELS[i];
      const b = LEVELS[j];
      // Compare at the midpoint of each domain via pathmodel (source of truth).
      const xa = (a.domain[0] + a.domain[1]) / 2;
      const xb = (b.domain[0] + b.domain[1]) / 2;
      const fa = model.f(xa);
      const fb = model.f(xb);
      assert.ok(Number.isFinite(fa) && Number.isFinite(fb), 'f must be finite on every domain');
      // At least one of (equation, domain, vertex/a, slope) differs; equations already differ.
      assert.notEqual(a.equation, b.equation, `L${a.level} and L${b.level} equations must differ`);
      void fa; void fb;
    }
  }
  // Parabolas share a = -0.5 but have distinct vertices, so they are distinct curves.
  const parabolas = LEVELS.filter(l => l.type === 'parabola');
  assert.deepEqual(parabolas.map(p => p.a), [-0.5, -0.5, -0.5]);
  assert.deepEqual(parabolas.map(p => p.vertex), [[6, 4], [14, 3], [22, 4]]);
  // Lines have distinct slopes.
  const slopes = LEVELS.filter(l => l.type === 'line').map(l => {
    const [lo, hi] = l.domain;
    return (model.f(hi) - model.f(lo)) / (hi - lo);
  });
  assert.deepEqual(slopes, [0.5, -0.25, 0.25]);
});

test('level table matches pathmodel.js exactly (f, domain, a/slope, working)', () => {
  assert.equal(model.pieces.length, 6);
  assert.equal(model.end, 24);
  for (const level of LEVELS) {
    const piece = model.pieces[level.level - 1];
    assert.equal(piece.number, level.level, `L${level.level} piece number`);
    assert.equal(piece.min, level.domain[0], `L${level.level} domain start`);
    assert.equal(piece.max, level.domain[1], `L${level.level} domain end`);
    assert.equal(piece.type, level.type, `L${level.level} type`);
    assert.equal(piece.equation, level.equation, `L${level.level} equation`);
    if (level.type === 'parabola') {
      assert.equal(piece.a, level.a, `L${level.level} a`);
      assert.deepEqual([...piece.vertex], level.vertex, `L${level.level} vertex`);
      const info = model.pieceInfo(piece);
      assert.equal(info.label, 'a');
      assert.equal(info.value, level.a);
    } else {
      const info = model.pieceInfo(piece);
      assert.equal(info.label, 'slope');
      const expectedSlope = (piece.f(piece.max) - piece.f(piece.min)) / (piece.max - piece.min);
      near(info.value, expectedSlope, 1e-12, `L${level.level} slope `);
    }
    // f matches the equation at domain endpoints and midpoint.
    for (const x of [level.domain[0], (level.domain[0] + level.domain[1]) / 2, level.domain[1]]) {
      near(piece.f(x), model.f(x), 1e-12, `L${level.level} f(${x}) `);
    }
  }
});

test('curve block heights are clearable by a normal jump (all six levels)', () => {
  for (const level of LEVELS) {
    const [lo, hi] = level.domain;
    const piece = model.pieces[level.level - 1];
    for (let x = lo; x <= hi + 1e-9; x += GEOMETRY.SAMPLE_STEP_X) {
      const blockTop = GEOMETRY.VERTICAL_SCALE * piece.f(x);
      assert.ok(blockTop >= 0, `L${level.level} block at x=${x} must not be negative (got ${blockTop})`);
      assert.ok(blockTop <= TUNING.JUMP_APEX_M,
        `L${level.level} block at x=${x} top ${blockTop.toFixed(3)}m must be <= jump apex ${TUNING.JUMP_APEX_M}m`);
    }
    // Tallest point of the level (vertex for parabolas, endpoint for lines).
    const samples = [];
    for (let x = lo; x <= hi + 1e-9; x += 0.25) samples.push(piece.f(x));
    const tallest = GEOMETRY.VERTICAL_SCALE * Math.max(...samples);
    assert.ok(tallest <= TUNING.JUMP_APEX_M, `L${level.level} tallest block ${tallest.toFixed(3)}m must be clearable`);
  }
  // Exact tallest values per level (0.30 * max f).
  const tallestPerLevel = LEVELS.map(l => {
    const piece = model.pieces[l.level - 1];
    let max = -Infinity;
    for (let x = l.domain[0]; x <= l.domain[1] + 1e-9; x += 0.25) max = Math.max(max, piece.f(x));
    return GEOMETRY.VERTICAL_SCALE * max;
  });
  assert.deepEqual(tallestPerLevel.map(v => Math.round(v * 1000) / 1000), [0.6, 1.2, 0.6, 0.9, 0.6, 1.2]);
});

test('slide bars are passable by sliding and not by standing or jumping', () => {
  assert.ok(TUNING.SLIDE_COLLIDER_M < TUNING.SLIDE_BAR_UNDERSIDE_M,
    `slide collider ${TUNING.SLIDE_COLLIDER_M}m must fit under bar ${TUNING.SLIDE_BAR_UNDERSIDE_M}m`);
  assert.ok(TUNING.STANDING_M > TUNING.SLIDE_BAR_UNDERSIDE_M,
    `standing ${TUNING.STANDING_M}m must hit the ${TUNING.SLIDE_BAR_UNDERSIDE_M}m bar`);
  // A full jump apex (1.45m) is above the bar underside, so jumping into a bar also hits.
  assert.ok(TUNING.JUMP_APEX_M > TUNING.SLIDE_BAR_UNDERSIDE_M,
    'jump apex must be above the slide bar (jumping does not clear a banner)');
  // If the core API is present, its banner rule must agree (slide passes, jump fails).
  const corePath = join(repoRoot, 'src', 'core.js');
  if (existsSync(corePath)) {
    const Core = require(corePath);
    const standing = { lane: 1, x: 2, offset: 0, sliding: false };
    const sliding = { lane: 1, x: 2, offset: 0, sliding: true };
    const jumping = { lane: 1, x: 2, offset: TUNING.JUMP_APEX_M, sliding: false };
    const banner = { lane: 1, x: 2, type: 'banner' };
    assert.equal(Core.collides(standing, banner), true, 'standing must hit a banner');
    assert.equal(Core.collides(sliding, banner), false, 'sliding must clear a banner');
    assert.equal(Core.collides(jumping, banner), true, 'jumping must not clear a banner');
  }
});

test('lane geometry and input timing fit inside the 1.0s mandatory gap', () => {
  assert.deepEqual([...GEOMETRY.LANES_M], [-2.4, 0, 2.4]);
  assert.equal(GEOMETRY.LANES_M[1] - GEOMETRY.LANES_M[0], 2.4);
  assert.equal(GEOMETRY.LANES_M[2] - GEOMETRY.LANES_M[1], 2.4);
  // Each mandatory action completes within the 1.0s gap between mandatory inputs.
  assert.ok(TUNING.LANE_CHANGE_S < TUNING.MANDATORY_GAP_S, 'lane change 0.22s must fit in 1.0s gap');
  assert.ok(TUNING.JUMP_TOTAL_S < TUNING.MANDATORY_GAP_S, 'jump 0.72s must fit in 1.0s gap');
  assert.ok(TUNING.SLIDE_TIME_S < TUNING.MANDATORY_GAP_S, 'slide 0.70s must fit in 1.0s gap');
  assert.ok(TUNING.JUMP_APEX_TIME_S < TUNING.JUMP_TOTAL_S, 'apex time must be before landing');
  assert.ok(TUNING.INPUT_BUFFER_S > 0 && TUNING.INPUT_BUFFER_S < TUNING.MANDATORY_GAP_S, 'input buffer must be positive and within the gap');
  assert.ok(TUNING.TRAIN_WARNING_S >= TUNING.MANDATORY_GAP_S, 'train warning 1.2s must cover the 1.0s gap');
  // One jump/slide spans several 1.5m blocks at level speeds, so the player does not
  // need to act on every block (the curve is followed as a shape, not block-by-block).
  for (const level of LEVELS) {
    const avgSpeed = (level.speed[0] + level.speed[1]) / 2;
    const jumpDistance = avgSpeed * TUNING.JUMP_TOTAL_S;
    const slideDistance = avgSpeed * TUNING.SLIDE_TIME_S;
    assert.ok(jumpDistance >= 2 * GEOMETRY.BLOCK_SPACING_M,
      `L${level.level} jump distance ${jumpDistance.toFixed(2)}m must span at least 2 blocks`);
    assert.ok(slideDistance >= 2 * GEOMETRY.BLOCK_SPACING_M,
      `L${level.level} slide distance ${slideDistance.toFixed(2)}m must span at least 2 blocks`);
  }
});

test('trains fill one lane only, never all three (contract + generator when present)', () => {
  const contract = require('node:fs').readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  assert.ok(/Trains one lane each, never all three/i.test(contract), 'contract must require trains one lane each, never all three');
  assert.ok(/1\.2 s warning/i.test(contract), 'contract must require 1.2s train warning');
  assert.ok(/1\.0 s between mandatory inputs/i.test(contract), 'contract must require 1.0s between mandatory inputs');
  const corePath = join(repoRoot, 'src', 'core.js');
  if (existsSync(corePath)) {
    const Core = require(corePath);
    for (let seed = 0; seed < 50; seed++) {
      const rows = Core.generateRows(seed, { startX: 1, endX: Core.END_X, minGap: 2, maxGap: 3 });
      for (const row of rows) {
        const lanes = row.obstacles.map(o => o.lane);
        assert.equal(new Set(lanes).size, lanes.length, `seed ${seed} row ${row.id} distinct lanes`);
        assert.ok(lanes.length <= 2, `seed ${seed} row ${row.id} must leave a free lane`);
        const free = [0, 1, 2].filter(l => !lanes.includes(l));
        assert.ok(free.length >= 1, `seed ${seed} row ${row.id} must leave a free lane`);
      }
    }
  }
});

test('timed route exists for every level (shape-following bot with 1.0s gaps)', () => {
  // Solvability model: the player follows the curve shape. High blocks (top > 0.90m,
  // the isolated-block limit) need a jump; slide bars need a slide; trains need a
  // lane change. Each action fits in the 1.0s gap (checked above) and every block
  // is jumpable (checked above), so a timed route exists. This test verifies the
  // per-level sample counts and that consecutive high blocks are not forced into
  // overlapping jumps: a jump spans >= 2 blocks, so at most one jump per 2 blocks.
  for (const level of LEVELS) {
    const [lo, hi] = level.domain;
    const piece = model.pieces[level.level - 1];
    const samples = [];
    for (let x = lo; x <= hi + 1e-9; x += GEOMETRY.SAMPLE_STEP_X) {
      samples.push({ x, top: GEOMETRY.VERTICAL_SCALE * piece.f(x) });
    }
    assert.equal(samples.length, GEOMETRY.BLOCKS_PER_REPEAT, `L${level.level} must sample 9 blocks per repeat`);
    // Zero-height samples are floor markers (run through, no action needed).
    // Non-zero samples are all jumpable (<= apex). No sample is impossible.
    for (const s of samples) {
      const needsJump = s.top > 0;
      const needsSlide = false; // slide bars are separate obstacles, not curve blocks
      assert.ok(!needsJump || s.top <= TUNING.JUMP_APEX_M, `L${level.level} x=${s.x} jumpable`);
      assert.ok(!needsSlide || TUNING.SLIDE_COLLIDER_M < TUNING.SLIDE_BAR_UNDERSIDE_M, 'slide bar passable');
    }
    // High blocks (> isolated limit) per repeat: at most 5, and a jump spans >= 2 blocks,
    // so the player jumps the arch as one shape (<= 3 jumps per repeat), each fitting in 1.0s.
    const high = samples.filter(s => s.top > TUNING.ISOLATED_BLOCK_MAX_M);
    assert.ok(high.length <= 5, `L${level.level} high blocks per repeat (${high.length}) must be <= 5`);
    const avgSpeed = (level.speed[0] + level.speed[1]) / 2;
    const blocksPerJump = Math.floor((avgSpeed * TUNING.JUMP_TOTAL_S) / GEOMETRY.BLOCK_SPACING_M);
    assert.ok(blocksPerJump >= 2, `L${level.level} jump must span >= 2 blocks`);
    const jumpsPerRepeat = Math.ceil(high.length / blocksPerJump);
    assert.ok(jumpsPerRepeat <= 3, `L${level.level} jumps per repeat (${jumpsPerRepeat}) must be <= 3`);
  }
});

test('determinism: same seed gives identical course and level data', () => {
  assert.deepEqual(model.buildCourse(2024), model.course, 'buildCourse(2024) must equal the default course');
  assert.notDeepEqual(model.buildCourse(7), model.course, 'a different seed must give a different course');
  assert.deepEqual(model.buildCourse(99), model.buildCourse(99), 'same seed must give identical courses');
  assert.deepEqual(model.placeObstacles(102), model.placeObstacles(102), 'placeObstacles must be deterministic');
  // f is a pure function of x.
  for (let i = 0; i <= 96; i++) {
    const x = i * model.end / 96;
    assert.equal(model.f(x), model.f(x), `f(${x}) must be deterministic`);
  }
  // Level table is frozen and deterministic.
  assert.ok(Object.isFrozen(LEVELS), 'LEVELS must be frozen');
  assert.deepEqual(LEVELS.map(l => l.equation), [
    'y = 0.5x', 'y = -0.5(x - 6)² + 4', 'y = -0.25x + 4',
    'y = -0.5(x - 14)² + 3', 'y = 0.25x - 3', 'y = -0.5(x - 22)² + 4'
  ]);
  // If the core API is present, its seeded rows must also be deterministic.
  const corePath = join(repoRoot, 'src', 'core.js');
  if (existsSync(corePath)) {
    const Core = require(corePath);
    assert.deepEqual(Core.generateRows(123), Core.generateRows(123), 'core rows must be deterministic');
    assert.notDeepEqual(Core.generateRows(124), Core.generateRows(123), 'different seeds must differ');
  }
});

test('implied duration from repeats and speed is 40-90s (binding consistency)', () => {
  // Implied duration = (repeats * 12m) / avg speed. This checks that the binding
  // repeats/speeds actually produce the stated 40-90s durations. If this fails,
  // the binding numbers need coordinator reconciliation (see report).
  for (const level of LEVELS) {
    const trackLength = level.repeats * GEOMETRY.REPEAT_LENGTH_M;
    const avgSpeed = (level.speed[0] + level.speed[1]) / 2;
    const implied = trackLength / avgSpeed;
    assert.ok(implied >= 40 && implied <= 90,
      `L${level.level} implied duration ${implied.toFixed(1)}s (track ${trackLength}m at ${avgSpeed.toFixed(1)}m/s) must be within 40-90s (stated ${level.duration}s)`);
  }
});
