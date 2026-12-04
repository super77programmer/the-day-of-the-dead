/*
 * Level 2 runner - level model (pure logic, no THREE, no DOM).
 * arena-agent, arena-api/r3d base, Day of the Dead maths runner.
 *
 * Maths source of truth: pathmodel.js (never modified here).
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   forward metres = 3 * (x - domain start)
 *   block top     = 0.30 * f(x)
 *   one repeat spans 12 m, sampled every 0.5 x-unit, nine blocks 1.5 m apart, 0.60 m deep
 *   lanes at -2.4, 0, +2.4 m
 *   Level 2 = parabola with vertex (14, 3): y = -0.5(x - 14)^2 + 3, 12 <= x <= 16, 64 s,
 *   speed 9.8 -> 11.2 m/s, 7 section repeats (the "repeats" of the binding table).
 *   Jump apex 1.45 m at 0.36 s (0.72 s total); lane change 0.22 s.
 *   Trains one lane each, never all three, 1.2 s warning, 1.0 s between mandatory inputs.
 *
 * Reconciliation note (see reports/arena-agent/level-2-runner.md):
 *   64 s at 9.8..11.2 m/s ramps linearly in time = exactly 672 m of track.
 *   672 m / 12 m per curve repeat = 56 curve repeats = 7 sections x 8 repeats,
 *   so the binding "7 repeats" reads as 7 sections of 8 curve repeats each.
 */
(function (root, factory) {
  'use strict';
  const api = factory(
    typeof require === 'function' ? require('../../pathmodel.js') : root.PathModel
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.R3D = root.R3D || {}; root.R3D.Level2 = api; }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (PathModel) {
  'use strict';

  // ---- constants (binding numbers only; chosen values flagged) ----
  const LANE_COUNT = 3;
  const LANE_SPACING = 2.4;                 // lanes at -2.4, 0, +2.4 (binding)
  const LANE_X = Object.freeze([-2.4, 0, 2.4]);
  const START_LANE = 1;

  const FORWARD_SCALE = 3;                  // forward metres = 3 * (x - start)
  const BLOCK_TOP_SCALE = 0.30;             // block top = 0.30 * f(x)
  const SAMPLE_STEP_X = 0.5;                // x-units between rows
  const ROW_SPACING = FORWARD_SCALE * SAMPLE_STEP_X;  // 1.5 m
  const BLOCK_DEPTH = 0.60;                 // metres along z (binding)
  const BLOCK_WIDTH = 1.8;                  // chosen: fits between 2.4 m lane centres

  const REPEAT_LENGTH = 12;                 // metres per curve repeat (binding)
  const PROFILE_SAMPLES = 9;                // nine blocks 1.5 m apart per repeat (binding)
  const SECTION_COUNT = 7;                  // binding "repeats" = sections (reconciled)
  const REPEATS_PER_SECTION = 8;
  const SECTION_LENGTH = REPEAT_LENGTH * REPEATS_PER_SECTION;  // 96 m

  const DURATION = 64;                      // seconds (task + binding)
  const SPEED_START = 9.8;                  // m/s (binding for vertex (14,3) 64 s)
  const SPEED_END = 11.2;                   // m/s
  const LEVEL_LENGTH = DURATION * (SPEED_START + SPEED_END) / 2;  // 672 m exactly

  const JUMP_APEX = 1.45;                   // metres (binding)
  const JUMP_APEX_TIME = 0.36;              // seconds (binding)
  const JUMP_TOTAL = 0.72;                  // seconds (binding)
  const JUMP_GRAVITY = 8 * JUMP_APEX / (JUMP_TOTAL * JUMP_TOTAL);  // 22.3765 m/s^2
  const JUMP_LAUNCH = 4 * JUMP_APEX / JUMP_TOTAL;                  // 8.0556 m/s
  const LANE_CHANGE_TIME = 0.22;            // seconds (binding)
  const FIXED_STEP = 1 / 120;               // 120 Hz fixed step (binding)
  const MAX_CATCHUP_STEPS = 4;              // binding

  const CAMERA_BACK = 5.5;                  // metres behind (binding)
  const CAMERA_UP = 3.0;                    // metres up (binding)
  const CAMERA_FOV = 60;                    // binding, no roll, no bob

  const TRAIN_LENGTH = 6.0;                 // chosen: 4 row slots, pool of 8 cars (binding pool)
  const TRAIN_HEIGHT = 2.6;                 // metres: not clearable by a 1.45 m jump
  const TRAIN_MIN_GAP = 13.0;               // metres: >= 1.0 s between mandatory inputs at vmax
  const TRAIN_WARNING_TIME = 1.2;           // seconds of warning (binding)
  const MANDATORY_GAP_TIME = 1.0;           // seconds between mandatory inputs (binding)

  const PLAYER_HALF_W = 0.35;               // chosen
  const PLAYER_HEIGHT = 1.60;               // standing collider (binding context)
  const COIN_RADIUS = 1.05;                 // chosen lateral collect band
  const COIN_HOVER = 0.25;                  // render-only hover over the curve value

  // Pacing rules derived from the binding tuning. The dense curve profile lives in
  // one lane per phase ("one profile per lane") and steps to an adjacent lane every
  // 24 m ("small variations (offset lanes)"); the two transition rows block both
  // the old and the new lane so coins mark the safe third lane. Mid-phase carries
  // one isolated event (a jump block or a train). Mandatory inputs therefore land
  // every 12 m = 1.07 s at full speed (binding: 1.0 s between mandatory inputs),
  // and an isolated 0.90 m jump block stays well inside the 0.447 s clearance
  // window of the 0.72 s jump (binding: isolated jump blocks up to 0.90 m).
  const PHASE_ROWS = 16;                    // 24 m = 2 curve repeats per phase
  const MID_ROW = 6;                        // isolated event row inside a phase
  const TRANSITION_ROWS = 2;                // double-block rows at each phase edge
  const EVENT_GAP_ROWS = 8;                 // 12 m between mandatory inputs
  const ROW_WARMUP = 8;                     // first 12 m: no blocks (start line is safe)

  // Chunked recycling (binding: six recycled 24 m chunks; pools sized to the window).
  const CHUNK_LENGTH = 24;
  const CHUNK_COUNT = 6;
  const ROWS_PER_CHUNK = CHUNK_LENGTH / ROW_SPACING;              // 16
  const OBSTACLE_POOL = 144;          // 6 chunks x 24 block slots (16 rows + doubles)
  const COIN_POOL = CHUNK_COUNT * ROWS_PER_CHUNK * 2;             // 192 (binding)
  const TRAIN_POOL = 8;                                           // binding
  const WARNING_POOL = 8;

  // ---- level 2 identity (pathmodel piece with vertex (14, 3)) ----
  const piece = PathModel.pieces.find(p => p.vertex && p.vertex[0] === 14 && p.vertex[1] === 3);
  if (!piece) throw new Error('Level 2: pathmodel.js piece with vertex (14, 3) not found');
  const DOMAIN_START = piece.min;           // 12
  const DOMAIN_END = piece.max;             // 16
  const pieceInfo = PathModel.pieceInfo(piece);  // { label: 'a', value: -0.5, text: 'a = -0.5' }

  const LEVEL_2 = Object.freeze({
    name: 'Level 2',
    title: 'Parabola with vertex (14, 3)',
    pieceNumber: piece.number,
    equation: piece.equation,               // 'y = -0.5(x - 14)² + 3'
    domainStart: DOMAIN_START,
    domainEnd: DOMAIN_END,
    a: piece.a,                             // -0.5 (calculated value of a, shown on the sign)
    aText: pieceInfo.text,                  // 'a = -0.5' (working reused from pathmodel.js)
    duration: DURATION,
    speedStart: SPEED_START,
    speedEnd: SPEED_END,
    length: LEVEL_LENGTH,
    sections: SECTION_COUNT,
    repeatsPerSection: REPEATS_PER_SECTION,
    repeatLength: REPEAT_LENGTH
  });

  // ---- maths mapping (exact, tested) ----
  function f(x) { return piece.f(x); }
  function forward(x) { return FORWARD_SCALE * (x - DOMAIN_START); }
  function blockTop(x) { return BLOCK_TOP_SCALE * f(x); }

  // Row k sits at z = 1.5 k and samples x = 12 + 0.5 (k mod 8): eight samples per
  // 12 m repeat; the ninth block of a repeat is the repeat joint at z = 12 r + 12,
  // carrying the next repeat's first sample. f(12) = f(16) = 1 closes the shape
  // seamlessly, so a repeat still shows nine blocks 1.5 m apart spanning 12 m with
  // samples every 0.5 x-unit (binding geometry).
  function sampleX(k) { return DOMAIN_START + SAMPLE_STEP_X * (k % (PROFILE_SAMPLES - 1)); }
  function rowZ(k) { return ROW_SPACING * k; }

  function speedAt(t) {
    const u = Math.min(1, Math.max(0, t / DURATION));
    return SPEED_START + (SPEED_END - SPEED_START) * u;
  }

  function clampLane(lane) {
    if (!Number.isFinite(lane)) return 0;
    return Math.min(LANE_COUNT - 1, Math.max(0, Math.round(lane)));
  }
  function laneX(lane) { return LANE_X[clampLane(lane)]; }

  function kindForTop(top) { return top <= 0.05 ? 'marker' : 'block'; }

  // time to reach forward distance z under the linear-in-time speed ramp
  function timeAtZ(z) {
    if (z <= 0) return 0;
    const ramp = (SPEED_END - SPEED_START) / (2 * DURATION);
    if (ramp === 0) return z / SPEED_START;
    return (-SPEED_START + Math.sqrt(SPEED_START * SPEED_START + 4 * ramp * z)) / (2 * ramp);
  }

  // ---- seeded rows --------------------------------------------------------------
  // The curve profile is dense: every row (one per 1.5 m) has one block whose top is
  // exactly 0.30*f(x_k), living in the current phase lane ("one profile per lane").
  // Every 16 rows (24 m) the profile steps to an adjacent lane; the two transition
  // rows block both the old and the new lane, so the coins mark the safe third lane
  // ("coins mark the safe neighbouring route", "small variations (offset lanes)").
  // Mid-phase carries one isolated event in a free lane: an isolated jump block
  // (top = 0.30 f(x) <= 0.90 m) on odd phases, a train car (one lane, never all
  // three, 1.2 s warning) on even phases. Mandatory inputs therefore stay >= 12 m
  // apart = >= 1.0 s at full speed.
  function generateRows(seed = 2) {
    let value = seed >>> 0;
    const random = () => {
      value = (Math.imul(1664525, value) + 1013904223) >>> 0;
      return value / 4294967296;
    };

    const rowCount = Math.round(LEVEL_LENGTH / ROW_SPACING);       // 448
    const phaseCount = Math.ceil(rowCount / PHASE_ROWS);           // 28
    const sectionOf = k => Math.min(SECTION_COUNT - 1, Math.floor(rowZ(k) / SECTION_LENGTH));

    // phase lanes: the curve wall alternates between the two OUTER lanes so the
    // track never splits into disconnected halves (every lane change stays
    // adjacent and solvable); the middle lane always connects both sides
    const phaseLane = new Array(phaseCount);
    {
      const side = random() < 0.5 ? 0 : 2;
      for (let p = 0; p < phaseCount; p++) {
        phaseLane[p] = p % 2 === 0 ? side : 2 - side;
      }
    }

    // mid-phase events: one per phase, in a lane that is not the phase lane
    const midEvent = new Array(phaseCount).fill(null);
    const trains = [];
    for (let p = 1; p < phaseCount - 1; p++) {
      const free = [0, 1, 2].filter(l => l !== phaseLane[p]);
      const lane = free[Math.floor(random() * free.length) % free.length];
      const k = p * PHASE_ROWS + MID_ROW;
      if (p % 2 === 0) {
        // train car: fills its lane for TRAIN_LENGTH (4 rows), warning 1.2 s ahead
        const zStart = rowZ(k);
        const zEnd = zStart + TRAIN_LENGTH;
        trains.push(Object.freeze({
          id: trains.length, lane, zStart, zEnd,
          zWarn: zStart - TRAIN_WARNING_TIME * SPEED_END,
          height: TRAIN_HEIGHT, length: TRAIN_LENGTH
        }));
        midEvent[p] = { lane, kind: 'train', kStart: k, kEnd: k + Math.round(TRAIN_LENGTH / ROW_SPACING) - 1 };
      } else {
        // isolated jump block (top = 0.30 f(x), clearable, neighbours free)
        midEvent[p] = { lane, kind: 'jump', kStart: k, kEnd: k };
      }
    }

    const trainAt = (lane, z) => {
      for (let i = 0; i < trains.length; i++) {
        const t = trains[i];
        if (t.lane === lane && z > t.zStart - 0.3 && z < t.zEnd + 0.3) return true;
      }
      return false;
    };

    const rows = [];
    for (let k = 0; k < rowCount; k++) {
      const z = rowZ(k);
      const x = sampleX(k);
      const top = blockTop(x);
      const section = sectionOf(k);
      const p = Math.floor(k / PHASE_ROWS);
      const j = k - p * PHASE_ROWS;
      const blocked = new Array(LANE_COUNT).fill(false);
      const trainBlocked = [trainAt(0, z), trainAt(1, z), trainAt(2, z)];

      if (k >= ROW_WARMUP) {
        // dense curve profile in the phase lane
        blocked[phaseLane[p]] = true;
        // transition rows: old lane and new lane both blocked (coins mark the third)
        if (j >= PHASE_ROWS - TRANSITION_ROWS && p + 1 < phaseCount) {
          blocked[phaseLane[p + 1]] = true;
        }
        // isolated mid-phase jump block
        const ev = midEvent[p];
        if (ev && ev.kind === 'jump' && j === ev.kStart - p * PHASE_ROWS) {
          blocked[ev.lane] = true;
        }
      }

      const freeLanes = [];
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        if (!blocked[lane] && !trainBlocked[lane]) freeLanes.push(lane);
      }
      if (freeLanes.length === 0) {
        throw new Error('Level 2: generated row with no free lane (unsolvable) at z=' + z);
      }

      const obstacles = [];
      const coins = [];
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        if (blocked[lane]) {
          obstacles.push(Object.freeze({ lane, x, z, top, kind: kindForTop(top), depth: BLOCK_DEPTH }));
        } else if (!trainBlocked[lane] && coins.length < 2) {
          // coins mark the safe neighbouring route (max 2 per row: pool 192 exact)
          coins.push(Object.freeze({ id: rows.length * LANE_COUNT + lane, lane, x, z, y: blockTop(x) }));
        }
      }
      rows.push(Object.freeze({
        id: k, k, x, z, top, section, phase: p,
        freeLanes: Object.freeze(freeLanes.slice()),
        obstacles: Object.freeze(obstacles),
        coins: Object.freeze(coins)
      }));
    }
    return Object.freeze({ rows: Object.freeze(rows), trains: Object.freeze(trains) });
  }

  // ---- timed route validation (solvability proof used by tests) -----------------
  // Simulates the run at the real speed ramp with the real lane-change time and the
  // real jump arc. Policy: steer to a lane that stays free, jump isolated blocks,
  // tight-jump a short run when no lane frees up in time. Any hit fails the route.
  function validateRoute(seed = 2, options = {}) {
    const level = generateRows(seed);
    const dt = FIXED_STEP;
    const maxT = options.maxT ?? DURATION;
    // jump clearance window above the worst (0.90 m) block, as fractions of the
    // exact parabola: y = JUMP_LAUNCH t - 0.5 g t^2 >= 0.9 for t in (0.138, 0.585)
    const CLEAR_IN = 0.140, CLEAR_OUT = 0.582;
    let lane = START_LANE;
    let lat = laneX(lane);
    let switchFrom = lat, switchT = LANE_CHANGE_TIME;
    let footY = 0, vy = 0, airborne = false;
    let z = 0, t = 0;
    let hits = 0, jumps = 0, laneChanges = 0;
    let hitLockZ = -Infinity;
    let lastMandatoryT = -Infinity;
    let minMandatoryGap = Infinity;
    const hitRows = [];
    let rowCursor = 0, trainCursor = 0;

    while (t < maxT) {
      const speed = speedAt(t);

      // ---- decision: look 1.0 s ahead on the target lane ----
      const lookZ = z + speed * 1.0;
      if (!airborne) {
        let firstRowZ = Infinity, runLen = 0, trainSoonZ = Infinity;
        for (let i = 0; i < level.rows.length; i++) {
          const row = level.rows[i];
          if (row.z < z - 1) continue;
          if (row.z > lookZ) break;
          const has = row.obstacles.some(o => o.lane === lane);
          if (has) {
            if (firstRowZ === Infinity) { firstRowZ = row.z; runLen = 1; }
            else if (Math.abs(row.z - (firstRowZ + runLen * ROW_SPACING)) < 0.01) runLen++;
          } else if (firstRowZ !== Infinity) break;
        }
        for (let i = 0; i < level.trains.length; i++) {
          const tr = level.trains[i];
          if (tr.zEnd < z) continue;
          if (tr.zStart > lookZ) break;
          if (tr.lane === lane && tr.zStart < trainSoonZ) trainSoonZ = tr.zStart;
        }

        let switched = false;
        const switchLead = speed * (LANE_CHANGE_TIME + 0.12);
        const triggerZ = Math.min(trainSoonZ, firstRowZ);
        const mustYield = trainSoonZ < Infinity || runLen >= 2;
        if (mustYield && triggerZ - z > switchLead && switchT >= LANE_CHANGE_TIME) {
          // safest other lane: the one whose first obstacle (block or train) is
          // farthest ahead; the lane must also stay clear while we cross into it
          const horizon = speed * 1.4;
          const entryZ = z + speed * (LANE_CHANGE_TIME + 0.30);
          let best = -1, bestDist = -1, bestPen = Infinity, bestClear = false;
          for (let c = 0; c < LANE_COUNT; c++) {
            if (c === lane) continue;
            let dist = horizon, clearEntry = true;
            for (let i = 0; i < level.rows.length; i++) {
              const row = level.rows[i];
              if (row.z < z - 1) continue;
              if (row.z > z + horizon) break;
              if (row.obstacles.some(o => o.lane === c)) {
                if (row.z < entryZ + 0.65) clearEntry = false;
                if (row.z > z && row.z - z < dist) dist = row.z - z;
              }
            }
            for (let i = 0; i < level.trains.length; i++) {
              const tr = level.trains[i];
              if (tr.zEnd < z - 1) continue;
              if (tr.zStart > z + horizon) break;
              if (tr.lane === c) {
                if (tr.zEnd > z) clearEntry = false;
                if (tr.zStart > z && tr.zStart - z < dist) dist = tr.zStart - z;
              }
            }
            const pen = Math.abs(c - lane);
            const better = clearEntry !== bestClear
              ? (clearEntry || !bestClear)
              : (dist > bestDist || (dist === bestDist && pen < bestPen));
            if (best < 0 || better) {
              bestDist = dist; bestPen = pen; bestClear = clearEntry; best = c;
            }
          }
          // wait for a lane we can actually cross into, unless the hit is imminent
          const forced = triggerZ - z <= switchLead + speed * 0.25;
          if (best >= 0 && best !== lane && (bestClear || forced)) {
            lane = best; switchFrom = lat; switchT = 0; laneChanges++; switched = true;
            const since = t - lastMandatoryT;
            if (since > 0) minMandatoryGap = Math.min(minMandatoryGap, since);
            lastMandatoryT = t;
          }
        }
        if (!switched && firstRowZ < Infinity) {
          // launch a jump that carries the whole swept span of the run
          const spanStart = firstRowZ - BLOCK_DEPTH / 2 - PLAYER_HALF_W;
          const spanEnd = firstRowZ + (runLen - 1) * ROW_SPACING + BLOCK_DEPTH / 2 + PLAYER_HALF_W;
          const canCover = spanEnd - z <= speed * CLEAR_OUT && spanStart - z >= speed * CLEAR_IN;
          if (canCover) {
            airborne = true; vy = JUMP_LAUNCH; footY = 1e-9; jumps++;
            const since = t - lastMandatoryT;
            if (since > 0) minMandatoryGap = Math.min(minMandatoryGap, since);
            lastMandatoryT = t;
          }
        }
      }

      // ---- physics: exact constant-acceleration integration (no drift) ----
      if (airborne) {
        footY += vy * dt - 0.5 * JUMP_GRAVITY * dt * dt;
        vy -= JUMP_GRAVITY * dt;
        if (footY <= 0) { footY = 0; vy = 0; airborne = false; }
      }
      if (switchT < LANE_CHANGE_TIME) {
        switchT = Math.min(LANE_CHANGE_TIME, switchT + dt);
        const u = switchT / LANE_CHANGE_TIME;
        lat = switchFrom + (laneX(lane) - switchFrom) * (u * u * (3 - 2 * u));
        if (switchT >= LANE_CHANGE_TIME) lat = laneX(lane);
      }
      const zPrev = z;
      z += speed * dt;
      t += dt;

      // ---- collisions (same rules as state.js, one hit per obstacle passage) ----
      if (z > hitLockZ) {
        while (rowCursor < level.rows.length && level.rows[rowCursor].z < zPrev - BLOCK_DEPTH) rowCursor++;
        outer:
        for (let i = rowCursor; i < level.rows.length; i++) {
          const row = level.rows[i];
          if (row.z > z + BLOCK_DEPTH) break;
          for (let o = 0; o < row.obstacles.length; o++) {
            const ob = row.obstacles[o];
            const overlapZ = zPrev - BLOCK_DEPTH / 2 <= ob.z + ob.depth / 2 &&
                             z + BLOCK_DEPTH / 2 >= ob.z - ob.depth / 2;
            const overlapX = Math.abs(lat - laneX(ob.lane)) < (BLOCK_WIDTH / 2 + PLAYER_HALF_W);
            const clears = airborne && footY >= ob.top - 1e-6;
            if (overlapZ && overlapX && !clears) {
              hits++; hitRows.push(row.id);
              hitLockZ = ob.z + BLOCK_DEPTH + 0.3;
              break outer;
            }
          }
        }
        while (trainCursor < level.trains.length && level.trains[trainCursor].zEnd < zPrev) trainCursor++;
        for (let i = trainCursor; i < level.trains.length; i++) {
          const tr = level.trains[i];
          if (tr.zStart > z) break;
          const overlapZ = zPrev <= tr.zEnd && z >= tr.zStart;
          const overlapX = Math.abs(lat - laneX(tr.lane)) < (BLOCK_WIDTH / 2 + PLAYER_HALF_W + 0.5);
          if (overlapZ && overlapX) {
            hits++; hitRows.push('train' + tr.id);
            hitLockZ = tr.zEnd + 0.3;
            break;
          }
        }
      }
      if (hits > 0 && options.stopOnHit) break;
    }
    return Object.freeze({
      ok: hits === 0, hits, hitRows: Object.freeze(hitRows.slice()),
      jumps, laneChanges, minMandatoryGap,
      finishedTime: t, endZ: z
    });
  }

  const api = Object.freeze({
    LEVEL_2, LANE_COUNT, LANE_SPACING, LANE_X, START_LANE,
    FORWARD_SCALE, BLOCK_TOP_SCALE, SAMPLE_STEP_X, ROW_SPACING, BLOCK_DEPTH, BLOCK_WIDTH,
    REPEAT_LENGTH, PROFILE_SAMPLES, SECTION_COUNT, REPEATS_PER_SECTION, SECTION_LENGTH,
    DURATION, SPEED_START, SPEED_END, LEVEL_LENGTH,
    JUMP_APEX, JUMP_APEX_TIME, JUMP_TOTAL, JUMP_GRAVITY, JUMP_LAUNCH, LANE_CHANGE_TIME,
    FIXED_STEP, MAX_CATCHUP_STEPS,
    CAMERA_BACK, CAMERA_UP, CAMERA_FOV,
    TRAIN_LENGTH, TRAIN_HEIGHT, TRAIN_MIN_GAP, TRAIN_WARNING_TIME, MANDATORY_GAP_TIME,
    PLAYER_HALF_W, PLAYER_HEIGHT, COIN_RADIUS, COIN_HOVER,
    CHUNK_LENGTH, CHUNK_COUNT, ROWS_PER_CHUNK, OBSTACLE_POOL, COIN_POOL, TRAIN_POOL, WARNING_POOL,
    PHASE_ROWS, MID_ROW, TRANSITION_ROWS, EVENT_GAP_ROWS, ROW_WARMUP,
    piece, pieceInfo,
    f, forward, blockTop, sampleX, rowZ, speedAt, timeAtZ, clampLane, laneX, kindForTop,
    generateRows, validateRoute
  });
  return api;
}));
