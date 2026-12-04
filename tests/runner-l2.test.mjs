/*
 * Level 2 runner tests (arena-agent): lane logic, collision, solvability.
 * Pure node --test, no browser, no THREE. Never weakens any existing test.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import PathModel from '../pathmodel.js';
import Level2 from '../src/runner/level2.js';
import RunnerState from '../src/runner/state.js';

const L = Level2;
const near = (actual, expected, eps = 1e-9, msg = '') =>
  assert.ok(Math.abs(actual - expected) < eps, `${msg} ${actual} != ${expected}`);
const here = path.dirname(fileURLToPath(import.meta.url));
const read = rel => fs.readFileSync(path.join(here, '..', rel), 'utf8');

// ---------------------------------------------------------------------------
// Level identity: Level 2 = the vertex (14, 3) parabola from pathmodel.js, 64 s
// ---------------------------------------------------------------------------
test('Level 2 is the vertex (14, 3) parabola with domain 12..16, a = -0.5, 64 s', () => {
  const lv = L.LEVEL_2;
  assert.equal(lv.pieceNumber, 4);
  assert.deepEqual([...L.piece.vertex], [14, 3]);
  assert.equal(lv.equation, 'y = -0.5(x - 14)² + 3');
  assert.equal(lv.domainStart, 12);
  assert.equal(lv.domainEnd, 16);
  assert.equal(lv.a, -0.5);
  assert.equal(lv.aText, 'a = -0.5');
  assert.equal(lv.duration, 64);
  assert.equal(lv.speedStart, 9.8);
  assert.equal(lv.speedEnd, 11.2);
  assert.equal(lv.name, 'Level 2');
});

// ---------------------------------------------------------------------------
// Curve mapping: block top = 0.30 f(x), forward = 3 (x - start)
// ---------------------------------------------------------------------------
test('block top is exactly 0.30 f(x) and forward is exactly 3 (x - 12) for every sample', () => {
  for (let k = 0; k < 8; k++) {
    const x = L.sampleX(k);
    near(x, 12 + 0.5 * k, 1e-12, 'sample step 0.5 x-unit');
    near(L.forward(x), 3 * (x - 12), 1e-12, 'forward = 3(x - start)');
    near(L.blockTop(x), 0.30 * PathModel.f(x), 1e-12, 'block top = 0.30 f(x)');
    near(L.rowZ(k), L.forward(x), 1e-12, 'row z equals forward(x)');
    assert.ok(PathModel.f(x) > 0);
  }
  // the ninth block of each repeat is the repeat joint at z = 12 r + 12; the
  // sample wraps x = 16 -> 12 and f(16) = f(12) closes the shape seamlessly
  near(L.rowZ(8), L.REPEAT_LENGTH, 1e-12);
  near(L.forward(16), 12, 1e-12);
  near(PathModel.f(16), PathModel.f(12), 1e-12, 'the joint closes the curve');
  assert.equal(L.PROFILE_SAMPLES, 9);
  near(L.ROW_SPACING, 1.5, 1e-12);
  near(L.BLOCK_DEPTH, 0.60, 1e-12);
  // tallest block of this level is the vertex: 0.30 * 3 = 0.90 m (jump apex is 1.45 m)
  near(L.blockTop(14), 0.90, 1e-12);
  assert.ok(L.blockTop(14) < L.JUMP_APEX);
});

test('every repeat of generated rows shows the nine-sample curve heights 0.30 f(x)', () => {
  const level = L.generateRows(2);
  for (let r = 0; r < 4; r++) {
    for (let j = 0; j < 9; j++) {
      const row = level.rows[r * 8 + j];
      const x = 12 + 0.5 * j;
      near(row.z, 12 * r + 1.5 * j, 1e-12, 'nine blocks 1.5 m apart span 12 m');
      near(row.top, 0.30 * PathModel.f(x), 1e-12, 'block top = 0.30 f(x) at the sample');
      near(row.top, 0.30 * PathModel.f(row.x), 1e-12);
    }
  }
});

test('speed ramp: 9.8 -> 11.2 m/s over 64 s, linear, and the run spans exactly 672 m', () => {
  near(L.speedAt(0), 9.8, 1e-12);
  near(L.speedAt(64), 11.2, 1e-12);
  near(L.speedAt(32), 10.5, 1e-12);
  for (let i = 0; i < 64; i++) assert.ok(L.speedAt(i + 1) >= L.speedAt(i), 'monotone');
  near(L.timeAtZ(L.LEVEL_LENGTH), 64, 1e-9, '672 m is reached at t = 64 s');
  near(L.LEVEL_LENGTH, 672, 1e-9);
  // 672 m = 56 curve repeats = 7 sections x 8 repeats (binding "7 repeats")
  near(L.SECTION_COUNT * L.REPEATS_PER_SECTION * L.REPEAT_LENGTH, 672, 1e-9);
});

// ---------------------------------------------------------------------------
// Lane logic
// ---------------------------------------------------------------------------
test('clampLane and laneX: lanes are 0..2 at -2.4, 0, +2.4 m', () => {
  assert.equal(L.clampLane(-3), 0);
  assert.equal(L.clampLane(3), 2);
  assert.equal(L.clampLane(0.4), 0);
  assert.equal(L.clampLane(1.6), 2);
  assert.equal(L.clampLane(NaN), 0);
  assert.equal(L.clampLane(Infinity), 0);
  near(L.laneX(0), -2.4); near(L.laneX(1), 0); near(L.laneX(2), 2.4);
});

test('smooth lane switching: 0.22 s smoothstep, monotone, no overshoot, exact landing', () => {
  const s = RunnerState.createState();
  near(s.lat, 0, 1e-12);
  s.input.right = true;
  const track = [s.lat];
  for (let i = 0; i < 27; i++) {                // 27 steps = 0.225 s > 0.22 s
    RunnerState.step(s);
    track.push(s.lat);
  }
  near(s.lat, 2.4, 1e-12, 'lands exactly on lane +2.4');
  assert.equal(s.lane, 2);
  for (let i = 1; i < track.length; i++) {
    assert.ok(track[i] >= track[i - 1] - 1e-12, 'monotone');
    assert.ok(track[i] <= 2.4 + 1e-12, 'never overshoots');
  }
  // halfway through the switch the runner is strictly between lanes (smooth, not teleported)
  const s2 = RunnerState.createState();
  s2.input.right = true;
  for (let i = 0; i < 13; i++) RunnerState.step(s2);  // 0.1083 s ~ half of 0.22 s
  assert.ok(s2.lat > 0.2 && s2.lat < 2.2, `mid-switch lateral ${s2.lat}`);
  // clamped at the edge lane
  const s3 = RunnerState.createState();
  s3.input.right = true; RunnerState.step(s3);
  for (let i = 0; i < 30; i++) RunnerState.step(s3);
  s3.input.right = true; RunnerState.step(s3);
  for (let i = 0; i < 30; i++) RunnerState.step(s3);
  assert.equal(s3.lane, 2);
  near(s3.lat, 2.4, 1e-12, 'cannot pass lane 2');
  // a retarget mid-switch eases from the current position (still no teleport)
  const s4 = RunnerState.createState();
  s4.input.right = true; RunnerState.step(s4);
  for (let i = 0; i < 6; i++) RunnerState.step(s4);
  const mid = s4.lat;
  s4.input.left = true; RunnerState.step(s4);
  assert.ok(Math.abs(s4.lat - mid) < 0.2, 'no teleport when retargeting');
});

// ---------------------------------------------------------------------------
// Jump
// ---------------------------------------------------------------------------
test('jump reaches apex 1.45 m at 0.36 s and lands at 0.72 s; clearance window clears a 0.90 m block', () => {
  const s = RunnerState.createState();
  s.input.jumpPressed = true;
  let peak = 0, peakAge = 0, landAge = 0, clearedFor = 0;
  for (let i = 1; i <= 120; i++) {
    RunnerState.step(s);
    if (s.footY > peak) { peak = s.footY; peakAge = s.jumpAge; }
    if (s.footY >= 0.90 - 1e-6) clearedFor += L.FIXED_STEP;
    if (!s.airborne && landAge === 0) landAge = s.jumpAge;
  }
  near(peak, 1.45, 0.02, 'apex');
  near(peakAge, 0.36, 0.02, 'apex time');
  near(landAge, 0.72, 0.02, 'airtime');
  assert.ok(clearedFor > 0.40, `clearance window above 0.90 m lasts ${clearedFor} s`);
  // crossing the deepest block at max speed needs far less than the window
  assert.ok(clearedFor * L.SPEED_END > 0.60 + 2 * L.PLAYER_HALF_W * 2, 'window covers the block at vmax');
  near(RunnerState.jumpYAt(0.36), 1.45, 0.005);
  near(RunnerState.jumpYAt(0), 0, 1e-12);
  near(RunnerState.jumpYAt(0.72), 0, 1e-6);
});

// ---------------------------------------------------------------------------
// Collision
// ---------------------------------------------------------------------------
// fixture: an isolated mid-phase jump block (its lane stays clear for +/- 8.5 m,
// guaranteed by the event pacing) and the free lane of that row
function findFixture(seed = 2) {
  const level = L.generateRows(seed);
  for (const row of level.rows) {
    if (row.z < 30 || row.z > 300) continue;
    if (row.k % L.PHASE_ROWS !== L.MID_ROW || row.obstacles.length !== 2) continue;
    const around = level.rows.filter(q => Math.abs(q.z - row.z) < 8.5 && q.id !== row.id);
    const isolated = row.obstacles.find(ob =>
      around.every(q => q.obstacles.every(o => o.lane !== ob.lane)));
    const freeLane = row.freeLanes[0];
    const freeQuiet = around.every(q => q.obstacles.every(o => o.lane !== freeLane)) &&
      level.trains.every(tr => tr.lane !== freeLane || tr.zStart > row.z + 8.5 || tr.zEnd < row.z - 8.5);
    if (isolated && freeQuiet) return { level, row, ob: isolated, freeLane };
  }
  throw new Error('no isolated jump-block fixture found');
}

test('collision: a grounded runner hits the curve block; a timed jump and another lane do not', () => {
  const { level, row, ob, freeLane } = findFixture(2);

  const hit = RunnerState.createState({ level });
  hit.lane = ob.lane; hit.lat = L.laneX(ob.lane); hit.switchFrom = hit.lat; hit.switchT = L.LANE_CHANGE_TIME;
  hit.z = row.z - 5; hit.t = L.timeAtZ(hit.z);
  while (hit.z < row.z + 2) RunnerState.step(hit);
  assert.equal(hit.hits, 1, 'grounded runner must hit exactly once');

  const jump = RunnerState.createState({ level });
  jump.lane = ob.lane; jump.lat = L.laneX(ob.lane); jump.switchFrom = jump.lat; jump.switchT = L.LANE_CHANGE_TIME;
  jump.z = row.z - 5; jump.t = L.timeAtZ(jump.z);
  while (jump.z < row.z - 2.6) RunnerState.step(jump);   // launch inside the clear band
  jump.input.jumpPressed = true;
  while (jump.z < row.z + 2) RunnerState.step(jump);
  assert.equal(jump.hits, 0, 'a well-timed jump passes over the curve block');

  const dodge = RunnerState.createState({ level });
  dodge.lane = freeLane; dodge.lat = L.laneX(freeLane); dodge.switchFrom = dodge.lat; dodge.switchT = L.LANE_CHANGE_TIME;
  dodge.z = row.z - 5; dodge.t = L.timeAtZ(dodge.z);
  while (dodge.z < row.z + 2) RunnerState.step(dodge);
  assert.equal(dodge.hits, 0, 'the free neighbouring lane passes');
});

test('collision is swept: one huge step (tunneling case) still registers the hit', () => {
  const { level, row, ob } = findFixture(2);
  const s = RunnerState.createState({ level });
  s.lane = ob.lane; s.lat = L.laneX(ob.lane); s.switchFrom = s.lat; s.switchT = L.LANE_CHANGE_TIME;
  s.z = row.z - 1.0; s.t = L.timeAtZ(s.z);
  RunnerState.step(s, 0.25);      // one 0.25 s step jumps ~2.5 m: past the 0.60 m block
  assert.ok(s.z > row.z + 0.5, 'the step really crossed the block');
  assert.equal(s.hits, 1, 'swept collision must catch tunneled blocks');
});

test('trains fill one lane and cannot be jumped; the other lanes stay free', () => {
  const level = L.generateRows(2);
  assert.ok(level.trains.length > 3, 'level 2 includes trains');
  for (const tr of level.trains) {
    assert.ok(tr.zEnd - tr.zStart === L.TRAIN_LENGTH);
    assert.ok(tr.lane >= 0 && tr.lane < 3);
  }
  const tr = level.trains[0];
  // isolate the train rule: strip row blocks so only the train can hit
  const bare = {
    rows: level.rows.map(r => ({ ...r, obstacles: [] })),
    trains: level.trains
  };
  const hit = RunnerState.createState({ level: bare });
  hit.lane = tr.lane; hit.lat = L.laneX(tr.lane); hit.switchFrom = hit.lat; hit.switchT = L.LANE_CHANGE_TIME;
  hit.z = tr.zStart - 2; hit.t = L.timeAtZ(hit.z);
  hit.airborne = true; hit.vy = 4; hit.footY = 1.30; hit.jumpAge = 0.35;   // at jump apex
  while (hit.z < tr.zEnd + 1 && hit.hits === 0) RunnerState.step(hit);
  assert.equal(hit.hits, 1, 'even at apex a train hits exactly once');

  const safe = RunnerState.createState({ level: bare });
  const other = (tr.lane + 1) % 3;
  safe.lane = other; safe.lat = L.laneX(other); safe.switchFrom = safe.lat; safe.switchT = L.LANE_CHANGE_TIME;
  safe.z = tr.zStart - 2; safe.t = L.timeAtZ(safe.z);
  while (safe.z < tr.zEnd + 1) RunnerState.step(safe);
  assert.equal(safe.hits, 0, 'a neighbouring lane passes the train');
});

test('coins sit exactly on the scaled curve and only in free lanes', () => {
  const level = L.generateRows(2);
  let checked = 0;
  for (const row of level.rows) {
    for (const coin of row.coins) {
      near(coin.y, 0.30 * PathModel.f(coin.x), 1e-12, 'coin y = 0.30 f(x)');
      near(coin.y, L.blockTop(coin.x), 1e-12);
      assert.ok(row.freeLanes.includes(coin.lane), 'coins only in safe lanes');
      checked++;
    }
  }
  assert.ok(checked > 600, `checked ${checked} coins`);
});

// ---------------------------------------------------------------------------
// Solvability: every row is passable, and the TIMED route survives the level
// ---------------------------------------------------------------------------
test('every generated row keeps at least one free lane and only jumpable curve blocks', () => {
  for (const seed of [2, 7, 99, 1234, 65535]) {
    const level = L.generateRows(seed);
    for (const row of level.rows) {
      assert.ok(row.freeLanes.length >= 1, `row ${row.id} of seed ${seed} has a free lane`);
      assert.ok(row.obstacles.length <= 2, 'never three blocked lanes');
      for (const ob of row.obstacles) {
        near(ob.top, 0.30 * PathModel.f(ob.x), 1e-12, 'obstacle top = 0.30 f(x)');
        assert.ok(ob.top <= 0.90 + 1e-12, 'curve blocks are clearable by a 1.45 m jump');
        assert.ok(ob.depth === L.BLOCK_DEPTH);
      }
    }
  }
});

test('mandatory events are spaced >= 12 m (>= 1.0 s at full speed): transitions, jump blocks, trains', () => {
  for (const seed of [2, 7, 99, 1234]) {
    const level = L.generateRows(seed);
    const events = [];
    for (const row of level.rows) {
      if (row.k < L.ROW_WARMUP) continue;
      const j = row.k % L.PHASE_ROWS;
      if (j === L.PHASE_ROWS - L.TRANSITION_ROWS && row.obstacles.length === 2) {
        events.push({ z: row.z, kind: 'transition' });
      } else if (j === L.MID_ROW && row.obstacles.length === 2) {
        events.push({ z: row.z, kind: 'jump' });
      }
    }
    for (const tr of level.trains) events.push({ z: tr.zStart, kind: 'train' });
    events.sort((a, b) => a.z - b.z);
    assert.ok(events.length > 30, `seed ${seed}: the level is paced with events (${events.length})`);
    for (let i = 1; i < events.length; i++) {
      const gap = events[i].z - events[i - 1].z;
      assert.ok(gap >= 12 - 1e-9, `seed ${seed}: ${events[i - 1].kind}->${events[i].kind} ${gap} m apart`);
      const gapTime = L.timeAtZ(events[i].z) - L.timeAtZ(events[i - 1].z);
      assert.ok(gapTime >= 1.0, `seed ${seed}: ${events[i - 1].kind}->${events[i].kind} ${gapTime}s apart`);
    }
    // the curve wall alternates between the outer lanes so the track never splits
    for (const row of level.rows) {
      if (row.k < L.ROW_WARMUP) continue;
      const j = row.k % L.PHASE_ROWS;
      if (j < L.PHASE_ROWS - L.TRANSITION_ROWS && row.obstacles.length === 1) {
        const wall = row.obstacles[0].lane;
        assert.ok(wall === 0 || wall === 2, `seed ${seed}: wall lane ${wall} is outer at row ${row.k}`);
      }
    }
  }
});

test('train schedule: one lane each, never overlapping, 1.2 s warning, >= 1.0 s between mandatory inputs', () => {
  const level = L.generateRows(2);
  assert.ok(level.trains.length > 3);
  for (let i = 0; i < level.trains.length; i++) {
    const t = level.trains[i];
    near(t.zWarn, t.zStart - 1.2 * L.SPEED_END, 1e-9, 'warning placed for 1.2 s at worst-case speed');
    assert.ok((t.zStart - t.zWarn) / L.SPEED_END >= 1.2 - 1e-9, 'warning lead >= 1.2 s');
    if (i > 0) {
      const prev = level.trains[i - 1];
      assert.ok(t.zStart - prev.zEnd >= L.TRAIN_MIN_GAP, 'trains never overlap');
      const gapTime = L.timeAtZ(t.zStart) - L.timeAtZ(prev.zEnd);
      assert.ok(gapTime >= 1.0, `mandatory inputs ${gapTime}s apart (>= 1.0 s)`);
    }
  }
  // rows inside a train footprint never block or coin the train lane
  for (const row of level.rows) {
    for (const tr of level.trains) {
      if (row.z > tr.zStart - 0.3 && row.z < tr.zEnd + 0.3) {
        for (const ob of row.obstacles) assert.notEqual(ob.lane, tr.lane, 'no block inside a train lane');
        for (const coin of row.coins) assert.notEqual(coin.lane, tr.lane, 'no coin inside a train lane');
      }
    }
  }
});

test('the timed route is solvable for several seeds: 64 s without a single hit', () => {
  for (const seed of [2, 7, 99, 1234, 65535, 11]) {
    const result = L.validateRoute(seed);
    assert.equal(result.ok, true, `seed ${seed} timed route hits: ${JSON.stringify(result.hitRows.slice(0, 8))}`);
    assert.equal(result.hits, 0);
    near(result.endZ, L.LEVEL_LENGTH, 3, `seed ${seed} end z`);
    assert.ok(result.finishedTime >= 64 - 1e-9, 'runs the full 64 s');
    assert.ok(result.jumps >= 2, `seed ${seed}: the timed route exercises the jump mechanic (${result.jumps} jumps)`);
    assert.ok(result.laneChanges >= 5, `seed ${seed}: the timed route exercises lane changes (${result.laneChanges})`);
    assert.ok(result.laneChanges + result.jumps > 10, 'the route really plays the level');
  }
});

test('row generation is deterministic per seed and different across seeds', () => {
  const a = L.generateRows(2), b = L.generateRows(2), c = L.generateRows(3);
  assert.deepEqual(a.rows, b.rows, 'same seed -> identical rows');
  assert.deepEqual(a.trains, b.trains);
  assert.notDeepEqual(a.rows.map(r => r.freeLanes), c.rows.map(r => r.freeLanes), 'seeds differ');
});

// ---------------------------------------------------------------------------
// No per-frame allocation: step mutates and returns the same state object
// ---------------------------------------------------------------------------
test('step() returns the same state object and reuses the events array (no per-frame allocation)', () => {
  const s = RunnerState.createState();
  const eventsRef = s.events;
  const inputRef = s.input;
  for (let i = 0; i < 500; i++) {
    if (i === 20) s.input.jumpPressed = true;
    if (i === 100) s.input.left = true;
    if (i === 200) s.input.right = true;
    const r = RunnerState.step(s);
    assert.equal(r, s, 'same object returned');
    assert.equal(s.events, eventsRef, 'events array reused');
    assert.equal(s.input, inputRef, 'input object reused');
    assert.ok(Array.isArray(s.events));
  }
  assert.ok(s.t > 4, 'time advanced');
});

// ---------------------------------------------------------------------------
// Hygiene: 3D only (no 2D context anywhere), no Arabic, local scripts only
// ---------------------------------------------------------------------------
test('new files contain no Arabic script', () => {
  const files = ['src/runner/level2.js', 'src/runner/state.js', 'src/runner/scene.js', 'runner-l2.html'];
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  for (const file of files) {
    assert.ok(!arabic.test(read(file)), `${file} must contain no Arabic`);
  }
});

test('scene.js is 3D only (WebGL, never a 2D canvas context) and compiles', () => {
  const src = read('src/runner/scene.js');
  assert.ok(/WebGLRenderer/.test(src), 'renders with WebGL');
  assert.ok(!/getContext\(\s*['"]2d['"]/.test(src), 'no 2D canvas context');
  assert.ok(!/CanvasRenderingContext2D/.test(src));
  new vm.Script(src, { filename: 'scene.js' });   // parse check, no execution
  new vm.Script(read('src/runner/level2.js'), { filename: 'level2.js' });
  new vm.Script(read('src/runner/state.js'), { filename: 'state.js' });
});

test('runner-l2.html loads only local scripts, has the 3D canvas and no fallback screen', () => {
  const html = read('runner-l2.html');
  assert.ok(/vendor\/three\.min\.js/.test(html), 'local vendored three.js');
  assert.ok(/src\/runner\/level2\.js/.test(html) && /src\/runner\/state\.js/.test(html) && /src\/runner\/scene\.js/.test(html));
  assert.ok(!/src="https?:/.test(html), 'no remote scripts');
  assert.ok(!/getContext\(\s*['"]2d['"]/.test(html), 'no 2D fallback screen');
  assert.ok(!/2D/.test(html), 'the page never offers a flat version');
  assert.ok(/<canvas/.test(html));
});

test('level 2 keeps the binding pools and tuning: 192 coins, 8 train cars, six 24 m chunks', () => {
  assert.equal(L.COIN_POOL, 192);
  assert.equal(L.TRAIN_POOL, 8);
  assert.equal(L.CHUNK_COUNT, 6);
  assert.equal(L.CHUNK_LENGTH, 24);
  assert.equal(L.ROWS_PER_CHUNK, 16);
  near(L.JUMP_APEX, 1.45, 1e-12);
  near(L.JUMP_APEX_TIME, 0.36, 1e-12);
  near(L.JUMP_TOTAL, 0.72, 1e-12);
  near(L.LANE_CHANGE_TIME, 0.22, 1e-12);
  near(L.CAMERA_BACK, 5.5, 1e-12);
  near(L.CAMERA_UP, 3.0, 1e-12);
  assert.equal(L.CAMERA_FOV, 60);
  assert.equal(L.FIXED_STEP, 1 / 120);
  assert.equal(L.MAX_CATCHUP_STEPS, 4);
});

// ---------------------------------------------------------------------------
// Scene wiring smoke test: boots the three.js scene against a stub renderer and
// runs ~12 s of frames with real input (no browser in this sandbox, so this
// verifies wiring and runtime errors, not pixels or fps).
// ---------------------------------------------------------------------------
test('scene.js boots and runs frames with input: lane change and jump reach the state', () => {
  // minimal object3d-style stub for every three.js class the scene touches
  function vec() {
    return { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } };
  }
  function obj3d() {
    return {
      position: vec(), rotation: { x: 0, y: 0, z: 0 }, scale: vec(), aspect: 1,
      add() { return this; }, lookAt() {}, updateProjectionMatrix() {}
    };
  }
  const T = {
    WebGLRenderer: class { constructor() { this.info = { render: { calls: 0, triangles: 0 } }; }
      setPixelRatio() {} setClearColor() {} compile() {} render() { this.info.render.calls = 12; this.info.render.triangles = 8000; }
      setSize() {} dispose() {} },
    Scene: class { constructor() { Object.assign(this, obj3d()); this.fog = null; } },
    Fog: class {},
    PerspectiveCamera: class { constructor() { Object.assign(this, obj3d()); } },
    Mesh: class { constructor() { Object.assign(this, obj3d()); } },
    Group: class { constructor() { Object.assign(this, obj3d()); } },
    Line: class { constructor() { Object.assign(this, obj3d()); } },
    InstancedMesh: class { constructor() { Object.assign(this, obj3d()); this.instanceMatrix = { needsUpdate: false }; }
      setMatrixAt() {} },
    SphereGeometry: class {}, BoxGeometry: class {}, PlaneGeometry: class {},
    CylinderGeometry: class {}, CapsuleGeometry: class {},
    BufferGeometry: class { setFromPoints() { return this; } },
    LineBasicMaterial: class {}, MeshBasicMaterial: class {}, MeshLambertMaterial: class {},
    TextureLoader: class { load() { return {}; } },
    Matrix4: class { compose() { return this; } makeScale() { return this; } },
    Quaternion: class {},
    Vector3: class { constructor() { Object.assign(this, vec()); } },
    HemisphereLight: class { constructor() { Object.assign(this, obj3d()); } },
    DirectionalLight: class { constructor() { Object.assign(this, obj3d()); } }
  };

  // stub the browser surface the scene uses
  const rafQueue = [];
  const winHandlers = {};
  const saved = {};
  for (const key of ['requestAnimationFrame', 'cancelAnimationFrame', 'addEventListener', 'removeEventListener', 'THREE', 'R3D']) {
    saved[key] = globalThis[key];
  }
  globalThis.THREE = T;
  globalThis.R3D = { Level2: L, RunnerState };
  globalThis.requestAnimationFrame = cb => { rafQueue.push(cb); return rafQueue.length; };
  globalThis.cancelAnimationFrame = () => { rafQueue.length = 0; };
  globalThis.addEventListener = (type, fn) => { (winHandlers[type] = winHandlers[type] || []).push(fn); };
  globalThis.removeEventListener = (type, fn) => {
    winHandlers[type] = (winHandlers[type] || []).filter(f => f !== fn);
  };

  let app = null;
  try {
    const req = createRequire(import.meta.url);
    const SceneApi = req('../src/runner/scene.js');
    const canvasHandlers = {};
    const canvas = {
      clientWidth: 960, clientHeight: 540,
      addEventListener(type, fn) { (canvasHandlers[type] = canvasHandlers[type] || []).push(fn); },
      removeEventListener() {}
    };
    app = SceneApi.createRunnerScene(canvas, { seed: 2 });
    app.start();

    let clock = performance.now();
    const pump = frames => {
      for (let i = 0; i < frames; i++) {
        clock += 16.7;
        const cbs = rafQueue.splice(0, rafQueue.length);
        for (const cb of cbs) cb(clock);
      }
    };

    pump(60);
    assert.ok(app.state.z > 0, 'the fixed-step loop advances the run');
    assert.ok(app.state.t > 0.5, 'time advances');

    for (const fn of winHandlers.keydown) fn({ code: 'ArrowRight', preventDefault() {} });
    pump(40);
    assert.equal(app.state.lane, 2, 'ArrowRight reaches the state machine');
    assert.ok(app.state.lat > 1.5, 'the runner eases to the right lane');

    for (const fn of winHandlers.keydown) fn({ code: 'Space', preventDefault() {} });
    pump(10);
    assert.ok(app.state.footY > 0, 'Space makes the runner jump');

    pump(700);                                    // ~12 s of play: chunk recycling, transitions
    const stats = app.getStats();
    assert.ok(stats.drawCalls > 0 && stats.drawCalls <= 100, 'draw calls reported within budget: ' + stats.drawCalls);
    assert.ok(stats.triangles > 0 && stats.triangles <= 150000, 'triangles reported within budget');
    assert.ok(stats.t > 10, 'the run keeps simulating');
    assert.equal(typeof stats.fpsEstimate, 'number');

    app.pause();
    app.dispose();
    app = null;
  } finally {
    if (app) { try { app.pause(); app.dispose(); } catch { /* keep cleanup best-effort */ } }
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete globalThis[key];
      else globalThis[key] = saved[key];
    }
  }
});
