/*
 * Runner3D core — pure logic for Level 2 (parabola y = -0.5(x - 6)^2 + 4, 4 <= x <= 8).
 * No THREE, no DOM, no timers, no network. Plain JSON data in / out.
 *
 * Numbers come from R3D_CONTRACT.md BINDING NUMBERS (advisor Dot, Dec 4 8:30 PM):
 *   L2 parabola vertex (6, 4), 56 s, 6 repeats, speed 8.6 to 10.0 m/s,
 *   forward metres = 3 x (x - domain start), block top = 0.30 x f(x),
 *   one repeat spans 12 m sampled every 0.5 x-unit, nine blocks 1.5 m apart,
 *   0.60 m deep, lanes at -2.4 / 0 / +2.4 m, jump apex 1.45 m at 0.36 s
 *   (0.72 s total), lane change 0.22 s, slide 0.70 s with 0.68 m collider vs
 *   1.60 m standing, slide bars 0.95 m underside, isolated jump blocks up to
 *   0.90 m, input buffer 100 ms, trains one lane each never all three with a
 *   1.2 s warning and 1.0 s between mandatory inputs, 120 Hz fixed step.
 *
 * pathmodel.js is the maths source of truth and is never modified here.
 */
(function (root, factory) {
  'use strict';
  const model = (root && root.PathModel)
    || (typeof require === 'function' ? require('../pathmodel.js') : null);
  const api = factory(model);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.R3D = root.R3D || {}; root.R3D.Core = api; }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (PathModel) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Constants (BINDING NUMBERS)                                         */
  /* ------------------------------------------------------------------ */
  const LANE_COUNT = 3;
  const LANE_X = Object.freeze([-2.4, 0, 2.4]);
  const LANE_WIDTH = 2.4;
  const START_LANE = 1;

  const PIECE_NUMBER = 2;
  const X_MIN = 4;
  const X_MAX = 8;

  const LEVEL_DURATION = 56;          // seconds
  const REPEATS = 6;
  const SPEED_MIN = 8.6;              // m/s at t = 0
  const SPEED_MAX = 10.0;             // m/s at t = 56

  const METERS_PER_X = 3;             // forward metres = 3 x (x - 4)
  const REPEAT_LENGTH = 12;           // 3 x (8 - 4)
  const SAMPLE_STEP = 0.5;            // x-units between samples
  const SAMPLE_COUNT = 9;             // 4, 4.5, ... 8
  const BLOCK_SPACING = 1.5;          // metres between block centres
  const BLOCK_DEPTH = 0.6;            // metres along the track
  const BLOCK_WIDTH = 1.6;            // metres across the lane
  const HEIGHT_SCALE = 0.30;          // block top = 0.30 x f(x)

  const JUMP_APEX = 1.45;             // m
  const JUMP_APEX_TIME = 0.36;        // s to apex
  const JUMP_AIRTIME = 0.72;          // s total
  const GRAVITY = 2 * JUMP_APEX / (JUMP_APEX_TIME * JUMP_APEX_TIME);
  const JUMP_V0 = GRAVITY * JUMP_APEX_TIME;

  const LANE_CHANGE_TIME = 0.22;      // s
  const SLIDE_TIME = 0.70;            // s
  const SLIDE_COLLIDER = 0.68;        // m while sliding
  const STAND_COLLIDER = 1.60;        // m standing
  const SLIDE_BAR = 0.95;             // m underside of a slide bar
  const INPUT_BUFFER = 0.10;          // s (100 ms)
  const ISOLATED_JUMP_MAX = 0.90;     // m

  const TRAIN_WARNING = 1.2;          // s
  const MIN_INPUT_GAP = 1.0;          // s between mandatory inputs
  const TRAIN_DEPTH = 4.0;            // m
  const TRAIN_WIDTH = 2.0;            // m
  const BANNER_DEPTH = 0.2;           // m
  const PLAYER_HALF_DEPTH = 0.25;     // m
  const PLAYER_HALF_WIDTH = 0.30;     // m

  const MAX_LIVES = 3;
  const COIN_SCORE = 10;
  const COIN_RADIUS = 0.6;            // m along the track
  const COIN_LATERAL = 0.9;           // m across
  const COIN_Y_RADIUS = 0.25;         // m vertical pickup slack
  const INVULNERABLE = 1.0;           // s after a hit

  const FIXED_STEP = 1 / 120;         // 120 Hz fixed timestep
  const MAX_CATCHUP = 4;              // max catch-up steps per frame

  const POOL_COINS = 192;
  const POOL_OBSTACLES = 64;
  const POOL_TRAIN_CARS = 8;
  const POOL_PARTICLES = 64;

  const DRAW_CALL_CAP = 100;
  const TRIANGLE_CAP = 150000;
  const TEXTURE_BUDGET_MIB = 24;

  const CAMERA_BACK = 5.5;            // m behind the runner
  const CAMERA_UP = 3.0;              // m above the track
  const CAMERA_FOV = 60;

  const CHUNK_COUNT = 6;
  const CHUNK_LENGTH = 24;            // m

  /* Level layout: lead-in, six 12 m repeats, gaps between them, ofrenda gate. */
  const LEVEL_LEAD = 40;              // m before the first repeat
  const LEVEL_GAP = 74;               // m between the end of a repeat and the next
  const LEVEL_SEED = 20261204;
  const CLUSTER_SPLIT = 5;            // rows further apart than this start a new cluster

  const PROFILE_HALF = BLOCK_DEPTH / 2 + PLAYER_HALF_DEPTH;          // 0.55
  const BANNER_HALF = BANNER_DEPTH / 2 + PLAYER_HALF_DEPTH;          // 0.35
  const TRAIN_HALF = TRAIN_DEPTH / 2 + PLAYER_HALF_DEPTH;            // 2.25
  const LATERAL_BLOCK = BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH;         // 1.10
  const LATERAL_TRAIN = TRAIN_WIDTH / 2 + PLAYER_HALF_WIDTH;         // 1.30

  /* Closed form of the speed ramp: v(t) = SPEED_MIN + slope * t. */
  const RAMP_SLOPE = (SPEED_MAX - SPEED_MIN) / LEVEL_DURATION;
  const RAMP_A = RAMP_SLOPE / 2;                       // distance = MIN*t + A*t^2
  const END_D = SPEED_MIN * LEVEL_DURATION + RAMP_A * LEVEL_DURATION * LEVEL_DURATION; // 520.8

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function clampLane(value) {
    if (!Number.isFinite(value)) return START_LANE;
    const n = Math.round(value);
    return n < 0 ? 0 : n > LANE_COUNT - 1 ? LANE_COUNT - 1 : n;
  }

  function laneX(lane) { return LANE_X[clampLane(lane)]; }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(list, rand) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Curve mapping (pathmodel.js is the source of truth)                 */
  /* ------------------------------------------------------------------ */
  const piece = PathModel.pieces.find(p => p.number === PIECE_NUMBER);

  function blockHeight(x) { return HEIGHT_SCALE * PathModel.f(x); }

  function sampleX(i) { return X_MIN + i * SAMPLE_STEP; }

  /** The nine samples of one repeat: heights equal 0.30 x f(x) exactly. */
  function profileSamples() {
    const out = [];
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const x = sampleX(i);
      out.push({ i, x, forward: i * BLOCK_SPACING, height: blockHeight(x) });
    }
    return out;
  }

  /**
   * Which lane carries the block of sample i in repeat k.
   * Even repeats: rising wing in lane 0, crown (vertex) in lane 1, falling
   * wing in lane 2. Odd repeats mirror the wings ("offset lanes").
   */
  function profileLane(repeat, sample) {
    const mirror = repeat % 2 === 1;
    if (sample <= 3) return mirror ? 2 : 0;
    if (sample === 4) return 1;
    return mirror ? 0 : 2;
  }

  function speedAtTime(t) {
    return SPEED_MIN + RAMP_SLOPE * clamp(t, 0, LEVEL_DURATION);
  }

  function distanceAtTime(t) {
    const tc = clamp(t, 0, LEVEL_DURATION);
    return SPEED_MIN * tc + RAMP_A * tc * tc;
  }

  function timeAtDistance(d) {
    const dc = clamp(d, 0, END_D);
    return (-SPEED_MIN + Math.sqrt(SPEED_MIN * SPEED_MIN + 4 * RAMP_A * dc)) / (2 * RAMP_A);
  }

  /* ------------------------------------------------------------------ */
  /* Level building                                                      */
  /* ------------------------------------------------------------------ */
  function rowHalfOf(kind) {
    if (kind === 'train') return TRAIN_HALF;
    if (kind === 'banner') return BANNER_HALF;
    return PROFILE_HALF;
  }

  function makeRow(d, kind, obstacles, extra) {
    return Object.assign({
      d, kind, half: rowHalfOf(kind),
      obstacles: obstacles.map(o => Object.assign({}, o))
    }, extra || {});
  }

  function buildLevel(seed = LEVEL_SEED) {
    const rand = mulberry32(seed >>> 0);
    const pick = n => Math.floor(rand() * n);
    const rows = [];
    const coins = [];

    /* --- the six parabola repeats (fixed shape, mirrored odd repeats) --- */
    for (let k = 0; k < REPEATS; k++) {
      const startD = LEVEL_LEAD + k * (REPEAT_LENGTH + LEVEL_GAP);
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const x = sampleX(i);
        const d = startD + i * BLOCK_SPACING;
        const lane = profileLane(k, i);
        rows.push(makeRow(d, 'profile', [{ lane, type: 'block', height: blockHeight(x) }],
          { repeat: k, sample: i, x }));
        for (let l = 0; l < LANE_COUNT; l++) {
          if (l === lane) continue;
          coins.push({ id: coins.length, d, lane: l, y: blockHeight(x), profile: true });
        }
      }
    }

    /* --- filler rows: trains (one lane each), banners, jump barriers --- */
    function addTrain(d) { rows.push(makeRow(d, 'train', [{ lane: pick(LANE_COUNT), type: 'train' }])); }
    function addBanner1(d) {
      /* lead banners stay out of the start lane so the opening stays calm */
      rows.push(makeRow(d, 'banner', [{ lane: pick(2) === 0 ? 0 : 2, type: 'banner', underside: SLIDE_BAR }]));
    }
    function addBanner2(d) {
      const free = pick(LANE_COUNT);
      const obstacles = [0, 1, 2].filter(l => l !== free)
        .map(l => ({ lane: l, type: 'banner', underside: SLIDE_BAR }));
      rows.push(makeRow(d, 'banner', obstacles));
    }
    function addBarrier(d) {
      const height = 0.45 + 0.45 * rand();
      if (rand() < 0.6) {
        rows.push(makeRow(d, 'barrier', [0, 1, 2].map(l => ({ lane: l, type: 'barrier', height }))));
      } else {
        rows.push(makeRow(d, 'barrier', [{ lane: pick(LANE_COUNT), type: 'barrier', height }]));
      }
    }

    addTrain(14);
    addBanner1(27);

    for (let k = 0; k < REPEATS - 1; k++) {
      const base = LEVEL_LEAD + k * (REPEAT_LENGTH + LEVEL_GAP) + REPEAT_LENGTH;
      const kinds = shuffled(['train', 'barrier', 'banner'], rand);
      const offsets = [15, 32, 49];
      for (let j = 0; j < 3; j++) {
        const d = base + offsets[j];
        if (kinds[j] === 'train') addTrain(d);
        else if (kinds[j] === 'banner') addBanner2(d);
        else addBarrier(d);
      }
    }
    addTrain(500); // tail train before the ofrenda gate

    rows.sort((a, b) => a.d - b.d);
    rows.forEach((r, i) => { r.id = i; });

    /* --- gentle coin arcs in the gaps (optional pickups) --- */
    const arcLanes = [1, 1, 0, 2, 1, 0, 2, 1];
    function addArc(fromD, toD, count) {
      const span = toD - fromD;
      for (let i = 0; i < count; i++) {
        const u = (i + 1) / (count + 1);
        const d = fromD + span * u;
        const h = 0.9 + 1.2 * Math.sin(Math.PI * u); /* runnable at the ends, jump at the crest */
        coins.push({ id: coins.length, d, lane: arcLanes[(coins.length + i) % arcLanes.length], y: h, profile: false });
      }
    }
    let prevEnd = 0;
    for (const row of rows) {
      if (row.kind === 'profile') continue;
      if (row.d - prevEnd > 12) addArc(prevEnd + 3, row.d - 3, 6);
      prevEnd = Math.max(prevEnd, row.d + row.half);
    }
    if (END_D - prevEnd > 12) addArc(prevEnd + 3, END_D - 4, 8);
    coins.sort((a, b) => a.d - b.d);

    const meta = {
      pieceNumber: piece.number,
      equation: piece.equation,
      domain: `${X_MIN} \u2264 x \u2264 ${X_MAX}`,
      a: piece.a,
      vertex: [piece.vertex[0], piece.vertex[1]],
      working: buildWorking(),
      heightScale: HEIGHT_SCALE,
      scaleNote: `block top = ${HEIGHT_SCALE} x f(x) m (max ${blockHeight(piece.vertex[0]).toFixed(2)} m, jump apex ${JUMP_APEX} m)`,
      repeats: REPEATS,
      duration: LEVEL_DURATION,
      speedMin: SPEED_MIN,
      speedMax: SPEED_MAX,
      xMin: X_MIN,
      xMax: X_MAX,
      metresPerX: METERS_PER_X,
      repeatLength: REPEAT_LENGTH,
      samples: SAMPLE_COUNT,
      blockSpacing: BLOCK_SPACING,
      blockDepth: BLOCK_DEPTH,
      lanes: LANE_X.slice(),
      camera: { back: CAMERA_BACK, up: CAMERA_UP, fov: CAMERA_FOV }
    };

    return { seed, meta, rows, coins, endDistance: END_D, startLane: START_LANE };
  }

  function buildWorking() {
    const h = piece.vertex[0];
    const k = piece.vertex[1];
    const x0 = piece.min;
    const y0 = piece.f(x0);
    const dx2 = (x0 - h) * (x0 - h);
    const rhs = y0 - k;
    return `y = a(x - ${h})^2 + ${k}; vertex (${h}, ${k}); `
      + `at x = ${x0}, y = ${y0}: ${y0} = a(${x0} - ${h})^2 + ${k} -> `
      + `${dx2}a = ${rhs} -> a = ${rhs / dx2}`;
  }

  function levelSummary(level) { return level.meta; }

  /* ------------------------------------------------------------------ */
  /* Row predicates                                                      */
  /* ------------------------------------------------------------------ */
  function obstacleLateral(type) {
    return type === 'train' ? LATERAL_TRAIN : LATERAL_BLOCK;
  }

  /** Does this step's state collide with this row? Pure, uses swept windows. */
  function rowHits(state, row) {
    const lat = latAt(state);
    if (Math.abs(state.d - row.d) > row.half) return false;
    for (const obs of row.obstacles) {
      if (Math.abs(lat - laneX(obs.lane)) > obstacleLateral(obs.type)) continue;
      if (obs.type === 'train') return true;
      if (obs.type === 'banner') {
        if (state.sliding) continue;
        return true; // standing (or jumping) into a 0.95 m slide bar
      }
      /* block / barrier: cleared only by a jump above its top */
      if (state.offset < obs.height) return true;
    }
    return false;
  }

  function freeLanesOf(row) {
    const blocked = new Set(row.obstacles.map(o => o.lane));
    return [0, 1, 2].filter(l => !blocked.has(l));
  }

  function ownObstacle(row, lane) {
    return row.obstacles.find(o => o.lane === lane) || null;
  }

  function rowJumpable(row, lane) {
    const obs = ownObstacle(row, lane);
    return Boolean(obs) && (obs.type === 'block' || obs.type === 'barrier')
      && obs.height <= JUMP_APEX - 0.05;
  }

  function rowSlideable(row, lane) {
    const obs = ownObstacle(row, lane);
    return Boolean(obs) && obs.type === 'banner';
  }

  /* ------------------------------------------------------------------ */
  /* Game state                                                          */
  /* ------------------------------------------------------------------ */
  function createGame(level, opts = {}) {
    return {
      level,
      t: 0,
      d: 0,
      lane: level.startLane,
      latFrom: laneX(level.startLane),
      latTo: laneX(level.startLane),
      laneT: LANE_CHANGE_TIME, // start settled in the lane
      offset: 0,
      vy: 0,
      airT: 0,
      airborne: false,
      slideT: 0,
      sliding: false,
      jumpBuffer: -1,
      slideBuffer: -1,
      lives: opts.lives === undefined ? MAX_LIVES : opts.lives,
      score: 0,
      coins: 0,
      coinsCollected: [],
      hits: 0,
      status: 'running',
      invulnerable: 0,
      rowIndex: 0,
      events: []
    };
  }

  function latAt(state) {
    const p = clamp(state.laneT / LANE_CHANGE_TIME, 0, 1);
    return state.latFrom + (state.latTo - state.latFrom) * p;
  }

  /* ------------------------------------------------------------------ */
  /* One fixed step of the simulation                                    */
  /* ------------------------------------------------------------------ */
  function step(state, input = {}, dt = FIXED_STEP) {
    if (state.status !== 'running') return Object.assign({}, state, { events: [] });

    const events = [];
    const s = Object.assign({}, state, { events });

    s.t += dt;

    /* --- lane change (edge triggered, one lane per press, clamped) --- */
    const wantLeft = Boolean(input.left);
    const wantRight = Boolean(input.right);
    if (wantLeft !== wantRight) {
      const next = clampLane(s.lane + (wantRight ? 1 : -1));
      s.latFrom = latAt(s);          /* resume the visual slide from where we are */
      s.lane = next;                 /* logical lane commits immediately */
      s.latTo = laneX(next);
      s.laneT = 0;
    }
    if (s.laneT < LANE_CHANGE_TIME) s.laneT = Math.min(LANE_CHANGE_TIME, s.laneT + dt);

    /* --- input buffers (100 ms) --- */
    if (input.jump) s.jumpBuffer = INPUT_BUFFER;
    else if (s.jumpBuffer >= 0) s.jumpBuffer -= dt;
    if (input.slide) s.slideBuffer = INPUT_BUFFER;
    else if (s.slideBuffer >= 0) s.slideBuffer -= dt;

    /* --- actions while grounded --- */
    if (!s.airborne && s.jumpBuffer >= 0) {
      s.vy = JUMP_V0;
      s.airborne = true;
      s.airT = 0;
      s.slideT = 0;
      s.jumpBuffer = -1;
      events.push('jump');
    } else if (!s.airborne && s.slideBuffer >= 0 && s.slideT <= 0) {
      s.slideT = SLIDE_TIME;
      s.slideBuffer = -1;
      events.push('slide');
    }

    /* --- jump: exact parabolic arc so the apex is 1.45 m at 0.36 s --- */
    if (s.airborne) {
      s.airT += dt;
      s.offset = JUMP_V0 * s.airT - 0.5 * GRAVITY * s.airT * s.airT;
      s.vy = JUMP_V0 - GRAVITY * s.airT;
      if (s.offset <= 0) {
        s.offset = 0;
        s.vy = 0;
        s.airT = 0;
        s.airborne = false;
        events.push('land');
        /* a buffered press fires on the landing step */
        if (s.jumpBuffer >= 0) {
          s.vy = JUMP_V0;
          s.airborne = true;
          s.airT = 0;
          s.slideT = 0;
          s.jumpBuffer = -1;
          events.push('jump');
        } else if (s.slideBuffer >= 0) {
          s.slideT = SLIDE_TIME;
          s.slideBuffer = -1;
          events.push('slide');
        }
      }
    }
    s.slideT = Math.max(0, s.slideT - dt);
    s.sliding = !s.airborne && s.slideT > 0;

    /* --- forward progress on the speed ramp --- */
    const v = speedAtTime(s.t);
    s.d = Math.min(levelEnd(s), s.d + v * dt);

    /* --- invulnerability --- */
    if (s.invulnerable > 0) s.invulnerable = Math.max(0, s.invulnerable - dt);

    /* --- swept collisions against every row still in range --- */
    const level = s.level;
    while (s.rowIndex < level.rows.length && level.rows[s.rowIndex].d + level.rows[s.rowIndex].half < s.d - 1e-9) {
      s.rowIndex++;
    }
    if (s.invulnerable <= 0) {
      let i = s.rowIndex;
      while (i < level.rows.length && level.rows[i].d - level.rows[i].half <= s.d) {
        const row = level.rows[i];
        if (rowHits(s, row)) {
          s.lives -= 1;
          s.hits += 1;
          s.invulnerable = INVULNERABLE;
          s.slideT = 0;
          events.push('hit');
          if (s.lives <= 0) {
            s.status = 'crashed';
            events.push('crash');
          }
          break;
        }
        i++;
      }
    }

    /* --- coins (swept forward, lateral and body height must match) --- */
    if (s.status === 'running') {
      const lat = latAt(s);
      const bodyTop = s.offset + (s.sliding ? SLIDE_COLLIDER : STAND_COLLIDER);
      for (const coin of level.coins) {
        if (coin.d > s.d + COIN_RADIUS) break;
        if (coin.d < s.d - COIN_RADIUS) continue;
        if (s.coinsCollected.indexOf(coin.id) !== -1) continue;
        if (Math.abs(lat - laneX(coin.lane)) > COIN_LATERAL) continue;
        if (coin.y < s.offset - COIN_Y_RADIUS || coin.y > bodyTop + COIN_Y_RADIUS) continue;
        s.coinsCollected.push(coin.id);
        s.coins += 1;
        s.score += COIN_SCORE;
        events.push('pickup');
      }
    }

    /* --- finish at the ofrenda gate --- */
    if (s.status === 'running' && s.t >= LEVEL_DURATION - 1e-9) {
      s.t = LEVEL_DURATION;
      s.d = levelEnd(s);
      s.status = 'finished';
      events.push('finish');
    }

    return s;
  }

  function levelEnd(state) {
    return state.level.endDistance;
  }

  /* ------------------------------------------------------------------ */
  /* Fixed-step ticker (120 Hz, max 4 catch-up steps)                    */
  /* ------------------------------------------------------------------ */
  function makeClock() { return { acc: 0 }; }

  function tick(clock, frameDt, maxSteps = MAX_CATCHUP) {
    const dt = Number.isFinite(frameDt) && frameDt > 0 ? frameDt : 0;
    clock.acc = Math.min(clock.acc + dt, maxSteps * FIXED_STEP);
    let steps = 0;
    while (clock.acc >= FIXED_STEP - 1e-12 && steps < maxSteps) {
      clock.acc -= FIXED_STEP;
      steps++;
    }
    return steps;
  }

  /* ------------------------------------------------------------------ */
  /* Route planning: prove every row is solvable on the timed route      */
  /* ------------------------------------------------------------------ */
  function clusterRows(level) {
    const clusters = [];
    for (const row of level.rows) {
      const last = clusters[clusters.length - 1];
      if (last && row.d - last.end <= CLUSTER_SPLIT) {
        last.rows.push(row);
        last.end = row.d + row.half;
      } else {
        clusters.push({ rows: [row], end: row.d + row.half, kind: row.kind === 'profile' ? 'profile' : row.kind });
      }
    }
    for (const c of clusters) {
      if (c.kind === 'profile' && !c.rows.every(r => r.kind === 'profile')) {
        throw new Error('profile cluster mixes row kinds');
      }
      if (c.kind !== 'profile' && c.rows.length !== 1) {
        throw new Error('non-profile cluster must hold a single row');
      }
    }
    return clusters;
  }

  /**
   * Run a span of the level firing planned inputs once each at their times.
   * `endD` is exclusive-ish: the span stops once the player is past it.
   */
  function runSpan(state, actions, endD) {
    let s = state;
    let ai = 0;
    const fired = [];
    let guard = 0;
    while (s.status === 'running' && (endD === undefined || s.d <= endD + 1e-9)) {
      if (++guard > 100000) return { ok: false, state: s, reason: 'guard' };
      let input = {};
      if (ai < actions.length && s.t + FIXED_STEP >= actions[ai].t - 1e-9) {
        input = actions[ai].input;
        fired.push({ t: s.t + FIXED_STEP, rowId: actions[ai].rowId, action: actions[ai].action });
        ai++;
      }
      s = step(s, input, FIXED_STEP);
      if (s.events.indexOf('hit') !== -1) return { ok: false, state: s, reason: 'hit' };
      if (s.status === 'crashed') return { ok: false, state: s, reason: 'crash' };
    }
    if (ai < actions.length) return { ok: false, state: s, reason: 'unfired' };
    return { ok: true, state: s, fired };
  }

  function changeInput(fromLane, toLane) {
    return toLane < fromLane ? { left: true } : { right: true };
  }

  function clusterEarliest(state, lastT) {
    return Math.max(state.t, lastT + MIN_INPUT_GAP + FIXED_STEP);
  }

  /** Candidate action sets for a single-row cluster, in preference order. */
  function singletonOptions(cluster, state, lastT) {
    const row = cluster.rows[0];
    const options = [{ actions: [], label: 'none' }];
    const earliest = clusterEarliest(state, lastT);
    const tEntry = timeAtDistance(Math.max(0, row.d - row.half));
    const tLatestChange = tEntry - LANE_CHANGE_TIME - 2 * FIXED_STEP;
    const lane = state.lane;

    const isTrain = row.kind === 'train';
    const changeEarliest = isTrain ? Math.max(earliest, tEntry - TRAIN_WARNING) : earliest;

    if (row.kind === 'banner' && rowSlideable(row, lane)) {
      const upper = tEntry - 0.05;
      for (const t of dedupe([upper, earliest])) {
        if (t >= earliest - 1e-9 && t <= upper + 1e-9) {
          options.push({ actions: [{ t, input: { slide: true }, rowId: row.id, action: 'slide' }], label: 'slide' });
        }
      }
    }
    if ((row.kind === 'barrier' || row.kind === 'profile') && rowJumpable(row, lane)) {
      const t = timeAtDistance(row.d) - JUMP_APEX_TIME;
      if (t >= earliest - 1e-9) {
        options.push({ actions: [{ t, input: { jump: true }, rowId: row.id, action: 'jump' }], label: 'jump' });
      }
    }
    const free = freeLanesOf(row);
    const adjacent = free.filter(l => Math.abs(l - lane) === 1);
    for (const target of adjacent) {
      for (const t of dedupe([tLatestChange, changeEarliest])) {
        if (t >= changeEarliest - 1e-9 && t <= tLatestChange + 1e-9) {
          options.push({
            actions: [{ t, input: changeInput(lane, target), rowId: row.id, action: `lane${target}` }],
            label: `lane${target}`
          });
        }
      }
    }
    return options;
  }

  function dedupe(list) {
    const out = [];
    for (const v of list) {
      if (v === undefined || v === null || !Number.isFinite(v)) continue;
      if (!out.some(o => Math.abs(o - v) < 1e-9)) out.push(v);
    }
    return out;
  }

  /**
   * Joint plans for a nine-block parabola cluster. The crown (sample 4) sits
   * in lane 1; the wings sit in one other lane each. From any entry lane at
   * least one of these plans passes with a single mandatory input:
   *   A: stay (only when the entry lane is clear of the whole profile)
   *   B: jump the crown (entry lane 1)
   *   C: change into lane 1 early, then jump the crown
   *   D: change only (rejected by simulation whenever it is not enough)
   * Every candidate is validated with the real step() before it is accepted.
   */
  function profileOptions(cluster, state, lastT) {
    const rows = cluster.rows;
    const crown = rows.find(r => r.sample === 4);
    const first = rows[0];
    const last = rows[rows.length - 1];
    const endD = last.d + last.half;
    const earliest = clusterEarliest(state, lastT);
    const jumpT = timeAtDistance(crown.d) - JUMP_APEX_TIME;
    const tEntryFirst = timeAtDistance(Math.max(0, first.d - first.half));
    const tEntryCrown = timeAtDistance(Math.max(0, crown.d - crown.half));
    const mirror = first.repeat % 2 === 1;
    const lane = state.lane;

    const plans = [{ actions: [], label: 'none' }];
    if (jumpT >= earliest - 1e-9) {
      plans.push({ actions: [{ t: jumpT, input: { jump: true }, rowId: crown.id, action: 'jump' }], label: 'jump' });
    }
    if (lane !== 1) {
      /* bound: reach lane 1 early enough to clear the wing that blocks us */
      const wingBound = (lane === (mirror ? 2 : 0) ? tEntryFirst : tEntryCrown) - LANE_CHANGE_TIME;
      const bound = Math.min(wingBound, jumpT - MIN_INPUT_GAP - FIXED_STEP);
      for (const t of dedupe([bound, earliest])) {
        if (t >= earliest - 1e-9 && t <= bound + 1e-9
          && jumpT - t >= MIN_INPUT_GAP + FIXED_STEP - 1e-9) {
          plans.push({
            actions: [
              { t, input: changeInput(lane, 1), rowId: first.id, action: 'lane1' },
              { t: jumpT, input: { jump: true }, rowId: crown.id, action: 'jump' }
            ],
            label: 'change+jump'
          });
        }
      }
      /* change only — usually fails the simulation, kept for completeness */
      for (const target of [0, 1, 2].filter(l => Math.abs(l - lane) === 1)) {
        for (const t of dedupe([bound, earliest])) {
          if (t >= earliest - 1e-9 && t <= bound + 1e-9) {
            plans.push({
              actions: [{ t, input: changeInput(lane, target), rowId: first.id, action: `lane${target}` }],
              label: `change-lane${target}`
            });
          }
        }
      }
    }
    return { plans, endD };
  }

  /**
   * Plan a hit-free route through the whole level.
   * Returns { ok, inputs } where inputs are sorted by time and every pair is
   * at least MIN_INPUT_GAP apart; train inputs land inside the 1.2 s warning
   * window. The plan is validated by replaying the real fixed-step
   * simulation, so a successful plan IS the timed-route proof.
   */
  function planRoute(level, opts = {}) {
    const maxNodes = opts.maxNodes || 4000;
    let nodes = 0;
    const inputs = [];
    const clusters = clusterRows(level);

    function solve(ci, state, lastT) {
      if (ci >= clusters.length) {
        let s = state;
        let guard = 0;
        while (s.status === 'running') {
          if (++guard > 100000) return false;
          s = step(s, {}, FIXED_STEP);
          if (s.events.indexOf('hit') !== -1) return false;
        }
        if (s.status !== 'finished') return false;
        return true;
      }
      if (++nodes > maxNodes) return false;

      const cluster = clusters[ci];
      const candidates = cluster.kind === 'profile'
        ? profileOptions(cluster, state, lastT).plans.map(p => ({ plan: p, endD: profileEnd(cluster) }))
        : singletonOptions(cluster, state, lastT).map(a => ({ plan: a, endD: cluster.end }));

      for (const cand of candidates) {
        const run = runSpan(state, cand.plan.actions, cand.endD);
        if (!run.ok) continue;
        const newLastT = cand.plan.actions.length
          ? cand.plan.actions.reduce((m, a) => Math.max(m, a.t), lastT)
          : lastT;
        const newInputs = cand.plan.actions.map(a => ({
          t: a.t, rowId: a.rowId, action: a.action
        }));
        inputs.push(...newInputs);
        if (solve(ci + 1, run.state, newLastT)) return true;
        inputs.splice(inputs.length - newInputs.length, newInputs.length);
      }
      return false;
    }

    function profileEnd(cluster) {
      const last = cluster.rows[cluster.rows.length - 1];
      return last.d + last.half;
    }

    const ok = solve(0, createGame(level), -Infinity);
    if (!ok) return { ok: false, inputs: [], nodes };
    inputs.sort((a, b) => a.t - b.t);
    return { ok: true, inputs, nodes };
  }

  /** Replay a plan from scratch and return the final state (for tests / T mode). */
  function simulatePlan(level, plan) {
    let s = createGame(level);
    const actions = (plan.inputs || []).slice().sort((a, b) => a.t - b.t);
    let ai = 0;
    let guard = 0;
    while (s.status === 'running') {
      if (++guard > 100000) break;
      let input = {};
      if (ai < actions.length && s.t + FIXED_STEP >= actions[ai].t - 1e-9) {
        input = actions[ai].action === 'jump' ? { jump: true }
          : actions[ai].action === 'slide' ? { slide: true }
            : actions[ai].action === 'lane0' || actions[ai].action === 'lane1' || actions[ai].action === 'lane2'
              ? (Number(actions[ai].action.slice(4)) < s.lane ? { left: true } : { right: true })
              : {};
        ai++;
      }
      s = step(s, input, FIXED_STEP);
      if (s.events.indexOf('hit') !== -1) break;
    }
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Export                                                              */
  /* ------------------------------------------------------------------ */
  return Object.freeze({
    /* constants */
    LANE_COUNT, LANE_X, LANE_WIDTH, START_LANE,
    PIECE_NUMBER, X_MIN, X_MAX,
    LEVEL_DURATION, REPEATS, SPEED_MIN, SPEED_MAX,
    METERS_PER_X, REPEAT_LENGTH, SAMPLE_STEP, SAMPLE_COUNT,
    BLOCK_SPACING, BLOCK_DEPTH, BLOCK_WIDTH, HEIGHT_SCALE,
    JUMP_APEX, JUMP_APEX_TIME, JUMP_AIRTIME, GRAVITY, JUMP_V0,
    LANE_CHANGE_TIME, SLIDE_TIME, SLIDE_COLLIDER, STAND_COLLIDER, SLIDE_BAR,
    INPUT_BUFFER, ISOLATED_JUMP_MAX,
    TRAIN_WARNING, MIN_INPUT_GAP, TRAIN_DEPTH, TRAIN_WIDTH, BANNER_DEPTH,
    PLAYER_HALF_DEPTH, PLAYER_HALF_WIDTH,
    MAX_LIVES, COIN_SCORE, COIN_RADIUS, COIN_LATERAL, COIN_Y_RADIUS, INVULNERABLE,
    FIXED_STEP, MAX_CATCHUP,
    POOL_COINS, POOL_OBSTACLES, POOL_TRAIN_CARS, POOL_PARTICLES,
    DRAW_CALL_CAP, TRIANGLE_CAP, TEXTURE_BUDGET_MIB,
    CAMERA_BACK, CAMERA_UP, CAMERA_FOV,
    CHUNK_COUNT, CHUNK_LENGTH,
    LEVEL_LEAD, LEVEL_GAP, LEVEL_SEED,
    PROFILE_HALF, BANNER_HALF, TRAIN_HALF,
    END_D, RAMP_SLOPE,
    /* helpers */
    clamp, clampLane, laneX, mulberry32,
    blockHeight, sampleX, profileSamples, profileLane,
    speedAtTime, distanceAtTime, timeAtDistance,
    buildLevel, levelSummary,
    createGame, latAt, step, rowHits, freeLanesOf, ownObstacle,
    rowJumpable, rowSlideable, obstacleLateral,
    makeClock, tick,
    clusterRows, planRoute, simulatePlan, runSpan
  });
}));
