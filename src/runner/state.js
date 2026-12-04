/*
 * Level 2 runner - runner state (pure logic, no THREE, no DOM).
 * arena-agent, arena-api/r3d base.
 *
 * Fixed-timestep state machine for the 3D lane runner:
 *   - 3 lanes, smooth lane switching (0.22 s smoothstep, no overshoot)
 *   - jump: apex 1.45 m at 0.36 s, 0.72 s total (binding numbers)
 *   - speed ramp: 9.8 -> 11.2 m/s over 64 s (Level 2, vertex (14, 3) parabola)
 *   - swept collision against curve-shaped blocks (top = 0.30 f(x)) and trains
 *   - coins mark the safe neighbouring route; collected on z-crossing
 *
 * NO PER-FRAME ALLOCATION: step() mutates and returns the same state object and
 * reuses the same events array (cleared with length = 0). Row/train lookups use
 * integer cursors into the pre-generated level arrays. Tested.
 */
(function (root, factory) {
  'use strict';
  const Level2 = typeof require === 'function'
    ? require('./level2.js')
    : (root.R3D && root.R3D.Level2);
  const api = factory(Level2);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.R3D = root.R3D || {}; root.R3D.RunnerState = api; }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (L) {
  'use strict';

  const STATE_VERSION = 1;

  function createState(options = {}) {
    const seed = options.seed ?? 2;
    const level = options.level ?? L.generateRows(seed);
    return {
      version: STATE_VERSION,
      seed,
      rows: level.rows,
      trains: level.trains,
      // player
      lane: L.START_LANE,        // logical target lane 0..2
      lat: L.laneX(L.START_LANE),// lateral metres (smooth)
      switchFrom: L.laneX(L.START_LANE),
      switchT: L.LANE_CHANGE_TIME,  // 0..LANE_CHANGE_TIME, at target when == LANE_CHANGE_TIME
      z: 0,                      // forward metres
      t: 0,                      // seconds elapsed
      footY: 0,                  // jump offset above the road
      vy: 0,
      airborne: false,
      jumpAge: 0,                // seconds since jump start (preallocated)
      // run
      coins: 0,
      score: 0,
      hits: 0,
      finished: false,
      started: false,
      // cursors and locks (allocation-free lookups)
      rowCursor: 0,
      trainCursor: 0,
      coinCursor: 0,
      hitLockZ: -Infinity,       // no repeat hits on the same obstacle passage
      events: [],                // reused array, cleared each step
      input: { left: false, right: false, jump: false, jumpPressed: false, jumpReleased: false }
    };
  }

  function setLane(state, lane) {
    const next = L.clampLane(lane);
    if (next !== state.lane) {
      state.switchFrom = state.lat;
      state.switchT = 0;
      state.lane = next;
      state.events.push('lane');
    }
  }

  function speedAt(state) { return L.speedAt(state.t); }

  function jumpCleared(state, top) {
    return state.airborne && state.footY >= top - 1e-6;
  }

  // vertical ballistic: apex exactly JUMP_APEX at JUMP_APEX_TIME, lands at JUMP_TOTAL
  function jumpYAt(age) {
    if (age <= 0 || age >= L.JUMP_TOTAL) return 0;
    return L.JUMP_LAUNCH * age - 0.5 * L.JUMP_GRAVITY * age * age;
  }

  function step(state, dt = L.FIXED_STEP) {
    const events = state.events;
    events.length = 0;                       // reuse, no allocation
    if (state.finished) { events.push('finish'); return state; }
    const input = state.input;

    // --- input first, so the ease below runs in the same step as the press ---
    if (input.left) { setLane(state, state.lane - 1); input.left = false; }
    if (input.right) { setLane(state, state.lane + 1); input.right = false; }

    // --- lane switching: smoothstep over 0.22 s toward the target lane ---
    if (state.switchT < L.LANE_CHANGE_TIME) {
      state.switchT = Math.min(L.LANE_CHANGE_TIME, state.switchT + dt);
      const u = state.switchT / L.LANE_CHANGE_TIME;
      const eased = u * u * (3 - 2 * u);     // smoothstep: monotone, no overshoot
      state.lat = state.switchFrom + (L.laneX(state.lane) - state.switchFrom) * eased;
      if (state.switchT >= L.LANE_CHANGE_TIME) {
        state.lat = L.laneX(state.lane);     // snap exactly on target
        events.push('lanedone');
      }
    }

    // --- jump ---
    if (input.jumpPressed) {
      input.jumpPressed = false;
      if (!state.airborne) {
        state.airborne = true;
        state.vy = L.JUMP_LAUNCH;
        state.footY = 1e-9;
        state.jumpAge = 0;
        events.push('jump');
      }
    }
    if (state.airborne) {
      state.jumpAge += dt;
      // exact constant-acceleration update: keeps apex 1.45 m at 0.36 s without drift
      state.footY += state.vy * dt - 0.5 * L.JUMP_GRAVITY * dt * dt;
      state.vy -= L.JUMP_GRAVITY * dt;
      if (state.footY <= 0) {
        state.footY = 0; state.vy = 0; state.airborne = false;
        events.push('land');
      }
    }

    // --- forward motion under the speed ramp ---
    const speed = L.speedAt(state.t);
    const zPrev = state.z;
    state.z += speed * dt;
    state.t += dt;

    // --- swept collision against rows crossed this step (one hit per passage) ---
    if (state.z > state.hitLockZ) {
      while (state.rowCursor < state.rows.length && state.rows[state.rowCursor].z < zPrev - L.BLOCK_DEPTH) {
        state.rowCursor++;
      }
      outer:
      for (let i = state.rowCursor; i < state.rows.length; i++) {
        const row = state.rows[i];
        if (row.z > state.z + L.BLOCK_DEPTH) break;
        if (row.z < zPrev - L.BLOCK_DEPTH) continue;
        for (let o = 0; o < row.obstacles.length; o++) {
          const ob = row.obstacles[o];
          // swept z-interval overlap: [zPrev, state.z] vs the 0.60 m deep block
          const overlapZ = zPrev - L.BLOCK_DEPTH / 2 <= ob.z + ob.depth / 2 &&
                           state.z + L.BLOCK_DEPTH / 2 >= ob.z - ob.depth / 2;
          if (!overlapZ) continue;
          const overlapX = Math.abs(state.lat - L.laneX(ob.lane)) < (L.BLOCK_WIDTH / 2 + L.PLAYER_HALF_W);
          if (!overlapX) continue;
          if (ob.kind === 'marker') continue;              // floor marker: passable
          if (jumpCleared(state, ob.top)) continue;        // jumped over the curve block
          events.push('hit');
          state.hits++;
          state.score = Math.max(0, state.score - 25);
          state.hitLockZ = ob.z + L.BLOCK_DEPTH + 0.3;   // one hit per obstacle passage
          break outer;
        }
      }
    }

    // --- trains: fill a lane, cannot be jumped ---
    if (state.z > state.hitLockZ) {
      while (state.trainCursor < state.trains.length && state.trains[state.trainCursor].zEnd < zPrev) {
        state.trainCursor++;
      }
      for (let i = state.trainCursor; i < state.trains.length; i++) {
        const tr = state.trains[i];
        if (tr.zStart > state.z) break;
        const overlapZ = zPrev <= tr.zEnd && state.z >= tr.zStart;
        const overlapX = Math.abs(state.lat - L.laneX(tr.lane)) < (L.BLOCK_WIDTH / 2 + L.PLAYER_HALF_W + 0.5);
        if (overlapZ && overlapX) {
          events.push('hit');
          state.hits++;
          state.score = Math.max(0, state.score - 25);
          state.hitLockZ = tr.zEnd + 0.3;
          break;
        }
      }
    }

    // --- coins: collected on z-crossing within the lateral band (cursor, no alloc) ---
    while (state.coinCursor < state.rows.length && state.rows[state.coinCursor].z < zPrev - 1e-9) {
      state.coinCursor++;
    }
    for (let i = state.coinCursor; i < state.rows.length; i++) {
      const row = state.rows[i];
      if (row.z > state.z) break;
      for (let c = 0; c < row.coins.length; c++) {
        const coin = row.coins[c];
        if (coin.z > zPrev && coin.z <= state.z &&
            Math.abs(state.lat - L.laneX(coin.lane)) < L.COIN_RADIUS) {
          state.coins++;
          state.score += 10;
          events.push('coin');
        }
      }
    }

    if (state.t >= L.DURATION) {
      state.finished = true;
      events.push('finish');
    }
    return state;
  }

  // one input tick from raw keys (the scene feeds this; also unit-testable)
  function applyInput(state, raw) {
    const input = state.input;
    input.left = Boolean(raw.left);
    input.right = Boolean(raw.right);
    if (raw.jumpPressed) input.jumpPressed = true;
    input.jump = Boolean(raw.jump);
    state.started = state.started || Boolean(raw.start);
  }

  const api = Object.freeze({
    STATE_VERSION, createState, step, applyInput, setLane, speedAt, jumpCleared, jumpYAt
  });
  return api;
}));
