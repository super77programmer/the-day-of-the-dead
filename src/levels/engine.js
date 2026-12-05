/*
 * src/levels/engine.js - shared engine for the 3D lane runner levels.
 *
 * Pure logic. No THREE, no DOM, no network, no timers.
 * The maths comes from pathmodel.js (the source of truth, nobody edits it).
 *
 * Everything here is taken from R3D_CONTRACT.md on branch arena-api/r3d:
 *
 *   BINDING GEOMETRY
 *     forward metres = 3 * (x - domain start)          -> FORWARD_SCALE
 *     block top (m)  = 0.30 * f(x)                     -> VERTICAL_SCALE
 *     one repeat spans 12 m, sampled every 0.5 x-unit,
 *     nine blocks 1.5 m apart, 0.60 m deep             -> SAMPLES / BLOCK_SPACING / BLOCK_DEPTH
 *     lanes at -2.4, 0, +2.4 m                         -> LANE_OFFSETS
 *     one profile per lane                             -> every lane carries one copy of the curve
 *     zero-height samples get a floor marker           -> marker rows (height === 0)
 *     equation, domain and a on a 3D trackside sign     -> level.sign
 *
 *   BINDING TUNING
 *     jump apex 1.45 m at 0.36 s, 0.72 s total; lane change 0.22 s; slide 0.70 s;
 *     collider 0.68 m sliding vs 1.60 m standing; slide bars 0.95 m underside;
 *     input buffer 100 ms; swept collision; camera 5.5 m back, 3.0 m up, FOV 60.
 *
 *   BINDING LEVEL TABLE (advisor Dot, Dec 4 8:30 PM)
 *     L1 line [0,4] 48 s, 5 repeats, 8.0 -> 9.4 m/s
 *     L2 parabola vertex (6,4) 56 s, 6 repeats, 8.6 -> 10.0 m/s   (another agent's level)
 *     L3 line [8,12] 56 s, 6 repeats, 9.2 -> 10.6 m/s
 *     L4 parabola vertex (14,3) 64 s, 7 repeats, 9.8 -> 11.2 m/s
 *     L5 line [16,20] 72 s, 8 repeats, 10.4 -> 11.8 m/s
 *     L6 parabola vertex (22,4) 80 s, 9 repeats, 11.0 -> 12.4 m/s
 *
 * NOTE ON "repeats" (documented in reports/arena-agent/levels.md):
 *   The binding duration and the binding speed ramp fix the length of the track
 *   (L = (v0 + v1) / 2 * duration). With one curve repeat spanning 12 m that track
 *   holds far more than five curve repeats, so "repeats" is used here as the number of
 *   LABELLED CURVE ARCHES (the contract: "the last repeat has the full labelled
 *   curve as a glowing arch") placed along the track, the last one at the ofrenda
 *   gate. The nine-sample curve profile itself tiles the whole track.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- geometry --
  const FORWARD_SCALE = 3;          // metres of track per x-unit
  const VERTICAL_SCALE = 0.30;      // metres of block height per y-unit
  const SAMPLE_STEP = 0.5;          // x-units between two samples of the curve
  const SAMPLES = 9;                // nine blocks per repeat
  const BLOCK_SPACING = 1.5;        // metres between two block centres
  const BLOCK_DEPTH = 0.60;         // metres along the track
  const BLOCK_WIDTH = 2.4;          // metres across one lane (the block fills its lane)
  const REPEAT_SPAN = (SAMPLES - 1) * BLOCK_SPACING;  // 12 m: first to last block centre
  const REPEAT_PITCH = SAMPLES * BLOCK_SPACING;       // 13.5 m: uniform 1.5 m block grid
  const LANE_OFFSETS = Object.freeze([-2.4, 0, 2.4]);
  const LANE_COUNT = 3;
  const PLAYER_HALF_WIDTH = 0.35;   // metres
  const WINDOW_ROWS = 3;            // rows per lane window inside one repeat
  const PHASE_REPEATS = 3;          // repeats before the wave changes lane (offset lanes)
  const PHASE_SEQUENCE = Object.freeze([0, 1, 2, 1]);  // bouncing offset, one lane step at a time

  // ------------------------------------------------------------------ tuning --
  const INVULNERABLE = 1.0;

  const TUNING = Object.freeze({
    jumpApex: 1.45,
    jumpApexTime: 0.36,
    jumpDuration: 0.72,
    laneChange: 0.22,
    slideDuration: 0.70,
    standHeight: 1.60,
    slideHeight: 0.68,
    slideBarUnderside: 0.95,
    isolatedJumpBlock: 0.90,
    inputBuffer: 0.100,
    invulnerable: INVULNERABLE,
    stepTime: 1 / 120,
    camera: Object.freeze({ back: 5.5, up: 3.0, fov: 60, roll: 0, bob: 0 }),
    train: Object.freeze({ warning: 1.2, minInputSpacing: 1.0 })
  });

  // ----------------------------------------------------------- binding table --
  const LEVEL_TABLE = Object.freeze({
    1: Object.freeze({ id: 1, piece: 1, duration: 48, repeats: 5, speedStart: 8.0, speedEnd: 9.4,
      name: 'Rising staircase', subtitle: 'line 1' }),
    2: Object.freeze({ id: 2, piece: 2, duration: 56, repeats: 6, speedStart: 8.6, speedEnd: 10.0,
      name: 'First arch', subtitle: 'parabola 2' }),
    3: Object.freeze({ id: 3, piece: 3, duration: 56, repeats: 6, speedStart: 9.2, speedEnd: 10.6,
      name: 'Falling staircase', subtitle: 'line 3' }),
    4: Object.freeze({ id: 4, piece: 4, duration: 64, repeats: 7, speedStart: 9.8, speedEnd: 11.2,
      name: 'Low arch', subtitle: 'parabola 4' }),
    5: Object.freeze({ id: 5, piece: 5, duration: 72, repeats: 8, speedStart: 10.4, speedEnd: 11.8,
      name: 'Gentle climb', subtitle: 'line 5' }),
    6: Object.freeze({ id: 6, piece: 6, duration: 80, repeats: 9, speedStart: 11.0, speedEnd: 12.4,
      name: 'Tall arch', subtitle: 'parabola 6' })
  });

  // ------------------------------------------------------------ path model --
  function getPathModel() {
    if (typeof module !== 'undefined' && module.exports) {
      try { return require('../pathmodel.js'); } catch (error) { /* browser build */ }
    }
    if (typeof globalThis !== 'undefined' && globalThis.PathModel) return globalThis.PathModel;
    if (typeof window !== 'undefined' && window.PathModel) return window.PathModel;
    return undefined;
  }

  // ------------------------------------------------------------- small maths --
  function clamp(value, low, high) { return value < low ? low : value > high ? high : value; }

  function laneOffset(lane) { return LANE_OFFSETS[clamp(lane | 0, 0, LANE_COUNT - 1)]; }

  /** Jump height above the road, metres, u seconds after the jump started. */
  function jumpOffset(u) {
    if (u <= 0 || u >= TUNING.jumpDuration) return 0;
    const s = u / TUNING.jumpDuration;
    return TUNING.jumpApex * 4 * s * (1 - s);
  }

  /**
   * Times (relative to the jump start) at which the feet are at or above `height`.
   * Returns [t1, t2] or null when the jump never reaches that height.
   */
  function jumpWindow(height) {
    if (height <= 0) return [0, TUNING.jumpDuration];
    if (height > TUNING.jumpApex) return null;
    const peak = TUNING.jumpApex;
    // offset(s) = 4 * peak * s * (1 - s) = height  ->  s = (1 - sqrt(1 - height/peak)) / 2
    const s = (1 - Math.sqrt(Math.max(0, 1 - height / peak))) / 2;
    return [s * TUNING.jumpDuration, (1 - s) * TUNING.jumpDuration];
  }

  // ------------------------------------------------------------ speed / time --
  /** Forward speed in m/s at time t (linear ramp between the binding speeds). */
  function speedAt(level, t) {
    const span = level.duration;
    if (span <= 0) return level.speedEnd;
    return level.speedStart + (level.speedEnd - level.speedStart) * clamp(t / span, 0, 1);
  }

  /** Forward distance in metres at time t (integral of the linear ramp). */
  function forwardAt(level, t) {
    const span = level.duration;
    const ramp = (level.speedEnd - level.speedStart) / span;
    return level.speedStart * t + 0.5 * ramp * t * t;
  }

  /** Time at which the runner reaches forward distance `s` (closed form). */
  function timeAtForward(level, s) {
    const span = level.duration;
    const ramp = (level.speedEnd - level.speedStart) / span;
    if (Math.abs(ramp) < 1e-9) return s / level.speedStart;
    const a = 0.5 * ramp;
    const b = level.speedStart;
    return (-b + Math.sqrt(b * b + 4 * a * s)) / (2 * a);
  }

  // ------------------------------------------------------------ level build --
  /**
   * Builds the full level description. `params` is one entry of LEVEL_TABLE
   * (see src/levels/levelN.js).
   */
  function buildLevel(params, model) {
    const m = model || getPathModel();
    if (!m) throw new Error('pathmodel.js is required before the level engine');
    const piece = m.pieces[params.piece - 1];
    if (!piece) throw new Error(`unknown piece ${params.piece}`);
    const x0 = piece.min;
    const duration = params.duration;
    const trackLength = (params.speedStart + params.speedEnd) / 2 * duration;
    // Round UP so the block rows reach the end of the track: the physical track
    // (repeatCount * 13.5 m) is never shorter than the distance the speed ramp covers
    // in the stated duration. Rounding down left up to 12.6 m with no blocks.
    const repeatCount = Math.max(1, Math.ceil(trackLength / REPEAT_PITCH));

    // The three lane windows of one repeat carry the three thirds of the curve.
    const windowHeight = [[], [], []];
    for (let j = 0; j < SAMPLES; j++) {
      windowHeight[Math.floor(j / WINDOW_ROWS)].push(VERTICAL_SCALE * m.f(x0 + SAMPLE_STEP * j));
    }
    const windowMax = windowHeight.map(list => Math.max(...list));
    // The safest window is the one whose blocks are the lowest.
    let safestWindow = 0;
    for (let w = 1; w < windowHeight.length; w++) {
      if (windowMax[w] < windowMax[safestWindow]) safestWindow = w;
    }

    const rows = [];
    for (let t = 0; t < repeatCount; t++) {
      const phase = PHASE_SEQUENCE[Math.floor(t / PHASE_REPEATS) % PHASE_SEQUENCE.length];
      for (let j = 0; j < SAMPLES; j++) {
        const x = x0 + SAMPLE_STEP * j;
        const forward = t * REPEAT_PITCH + BLOCK_SPACING * j;
        const curve = m.f(x);
        const height = VERTICAL_SCALE * curve;
        const window = Math.floor(j / WINDOW_ROWS);
        rows.push({
          index: rows.length,
          repeat: t,
          sample: j,
          x,
          forward,
          curve,
          height,
          window,
          lane: (window + phase) % LANE_COUNT,   // the lane that carries this window
          marker: height <= 0,                   // zero-height sample -> floor marker
          kind: height <= 0 ? 'marker' : 'block'
        });
      }
    }

    // Labelled curve arches: the binding repeat count, evenly spread, last at the gate.
    const arches = [];
    for (let a = 0; a < params.repeats; a++) {
      const repeat = Math.min(repeatCount - 1, Math.round((a * repeatCount) / params.repeats));
      arches.push({
        index: a,
        repeat,
        forward: repeat * REPEAT_PITCH,
        x: x0,
        labelled: a === params.repeats - 1
      });
    }

    const info = m.pieceInfo(piece);
    const level = {
      id: params.id,
      name: params.name,
      subtitle: params.subtitle,
      piece: piece.number,
      type: piece.type,
      equation: piece.equation,
      domain: [piece.min, piece.max],
      a: piece.type === 'parabola' ? piece.a : undefined,
      vertex: piece.vertex,
      info,                                        // { label, value, text } from pathmodel
      working: workingText(piece, info),
      duration,
      repeats: params.repeats,
      speedStart: params.speedStart,
      speedEnd: params.speedEnd,
      trackLength,
      runOut: repeatCount * REPEAT_PITCH - trackLength,   // metres of block-free margin past the gate line, 0..13.5
      repeatCount,
      repeatPitch: REPEAT_PITCH,
      repeatSpan: REPEAT_SPAN,
      verticalScale: VERTICAL_SCALE,
      forwardScale: FORWARD_SCALE,
      laneOffsets: LANE_OFFSETS,
      windowMax,
      safestWindow,
      rows,
      slideBars: [],
      arches,
      profile: profileSamples(piece, m),
      // The runner starts in the lane next to the first window: the first window
      // sits on the first three rows of the level (forward 0, 1.5, 3 m), so the start
      // lane has to be a lane that is free there.
      startLane: (0 + PHASE_SEQUENCE[0] + 1) % LANE_COUNT,
      sign: {
        equation: piece.equation,
        domain: `${piece.min} <= x <= ${piece.max}`,
        value: info.text,
        working: workingText(piece, info)
      },
      title: {
        title: `Level ${params.id} - ${params.name}`,
        equation: piece.equation,
        domain: `${piece.min} <= x <= ${piece.max}`,
        value: info.text,
        working: workingText(piece, info)
      }
    };
    level.routeLanes = greedyRoute(level);

    // Slide bar at the low part of the curve. It hangs in a lane that is free on
    // that row and that the safe route does not use, so the route never has to slide
    // and never meets two inputs at once.
    const slideBars = [];
    for (let t = 0; t < repeatCount; t++) {
      const phase = PHASE_SEQUENCE[Math.floor(t / PHASE_REPEATS) % PHASE_SEQUENCE.length];
      const routeLane = level.routeLanes[t];
      const order = [];
      for (let j = 0; j < SAMPLES; j++) order.push({ j, height: VERTICAL_SCALE * m.f(x0 + SAMPLE_STEP * j) });
      order.sort((a, b) => a.height - b.height);
      let bar = null;
      for (const candidate of order) {
        if (t === 0 && candidate.j === 0) continue;              // never on the start line
        const solidLane = (Math.floor(candidate.j / WINDOW_ROWS) + phase) % LANE_COUNT;
        const free = [0, 1, 2].filter(l => l !== solidLane);
        const preferred = free.filter(l => l !== routeLane && !(t === 0 && l === level.startLane));
        const pool = preferred.length ? preferred : free.filter(l => l !== routeLane);
        if (!pool.length) continue;
        bar = { j: candidate.j, lane: pool[0], height: candidate.height };
        break;
      }
      if (!bar) continue;
      slideBars.push({
        repeat: t,
        x: x0 + SAMPLE_STEP * bar.j,
        forward: t * REPEAT_PITCH + BLOCK_SPACING * bar.j,
        lane: bar.lane,
        underside: TUNING.slideBarUnderside,
        curveHeight: bar.height
      });
    }
    level.slideBars = slideBars;

    level.coins = placeCoins(level);
    return level;
  }

  /** The nine x samples of the printed piece and the block height they produce. */
  function profileSamples(piece, m) {
    const model = m || getPathModel();
    const out = [];
    for (let j = 0; j < SAMPLES; j++) {
      const x = piece.min + SAMPLE_STEP * j;
      out.push({ sample: j, x, y: model.f(x), height: VERTICAL_SCALE * model.f(x) });
    }
    return out;
  }

  /** The equation / domain / a or slope, with the working, for the HUD and the sign. */
  function workingText(piece, info) {
    if (piece.type === 'parabola') {
      const [vx, vy] = piece.vertex;
      return `${piece.equation}  |  vertex (${vx}, ${vy})  |  a = ${piece.a}` +
        `  |  a = (${vy} - ${piece.f(piece.min)}) / (${piece.min} - ${vx})^2 = ${piece.a}`;
    }
    const m = piece.f(piece.min);
    const slope = (piece.f(piece.max) - piece.f(piece.min)) / (piece.max - piece.min);
    return `${piece.equation}  |  m = (${piece.f(piece.max)} - ${m}) / (${piece.max} - ${piece.min})` +
      ` = ${slope}  |  ${info.text}`;
  }

  /**
   * Greedy safe route: the lowest lane window, but only one lane step away from the
   * lane the runner is in, so every change is a single 0.22 s lane change.
   */
  function greedyRoute(level) {
    const route = [];
    let lane = level.startLane;
    for (let t = 0; t < level.repeatCount; t++) {
      const phase = PHASE_SEQUENCE[Math.floor(t / PHASE_REPEATS) % PHASE_SEQUENCE.length];
      const candidates = [lane - 1, lane, lane + 1].filter(l => l >= 0 && l < LANE_COUNT);
      let best = lane;
      let bestHeight = Infinity;
      for (const candidate of candidates) {
        const window = (candidate - phase + LANE_COUNT) % LANE_COUNT;
        // The window that holds the very first rows of the level cannot be used at
        // the start: the runner would begin inside a block.
        if (t === 0 && window === 0) continue;
        if (level.windowMax[window] < bestHeight - 1e-9) { bestHeight = level.windowMax[window]; best = candidate; }
      }
      route.push(best);
      lane = best;
    }
    return route;
  }

  /**
   * Coins mark the safe neighbouring route: one coin per row, in the route lane of
   * that repeat, at exactly f(x) (the curve), never inside a block.
   */
  function placeCoins(level) {
    const coins = [];
    const route = level.routeLanes || greedyRoute(level);
    const byRepeat = new Map();
    for (const row of level.rows) {
      if (!byRepeat.has(row.repeat)) byRepeat.set(row.repeat, []);
      byRepeat.get(row.repeat).push(row);
    }
    for (const [repeat, rowsOfRepeat] of byRepeat) {
      const lane = route[repeat];
      for (const row of rowsOfRepeat) {
        if (row.lane === lane) continue;          // that row is a block in the route lane
        coins.push({
          id: coins.length,
          repeat,
          x: row.x,
          forward: row.forward,
          lane,
          y: row.curve,                           // exactly f(x)
          height: row.height
        });
      }
    }
    return coins;
  }

  // ------------------------------------------------------------- run physics --
  const JUMP_XP = 25;
  const SLIDE_XP = 20;

  function createRunState(level) {
    return {
      t: 0,
      s: 0,
      lat: laneOffset(level.startLane),
      laneTarget: level.startLane,
      laneStartLat: laneOffset(level.startLane),
      laneElapsed: TUNING.laneChange,
      jumpStart: null,
      jumpBuffer: -1,
      slideEnd: -1,
      offset: 0,
      coins: 0,
      xp: 0,
      jumpClears: 0,
      slideClears: 0,
      awardSeq: 0,
      lastAward: null,
      hits: 0,
      firstHit: null,
      invulnerableUntil: 0,
      finished: false,
      rowCursor: 0,
      barCursor: 0,
      coinCursor: 0,
      actions: []
    };
  }

  /**
   * One fixed 120 Hz step of the runner. `action` is null or one of
   * 'left', 'right', 'jump', 'slide'. Returns a new state, never mutates the old one.
   */
  function stepRun(state, level, action, dt) {
    if (state.finished) return state;
    const next = { ...state };
    let t = state.t;

    // --- input ---------------------------------------------------------------
    if (action === 'left' || action === 'right') {
      const from = Math.round((state.lat + 2.4) / 2.4);
      const to = clamp(from + (action === 'left' ? -1 : 1), 0, LANE_COUNT - 1);
      if (to !== from) {
        next.laneTarget = to;
        next.laneStartLat = state.lat;
        next.laneElapsed = 0;
        next.actions = state.actions.concat({ t, action });
      }
    } else if (action === 'jump') {
      if (state.jumpStart === null) { next.jumpStart = t; next.jumpBuffer = -1; next.actions = state.actions.concat({ t, action }); }
      else next.jumpBuffer = t + TUNING.inputBuffer;     // 100 ms input buffer
    } else if (action === 'slide') {
      next.slideEnd = t + TUNING.slideDuration;
      next.actions = state.actions.concat({ t, action });
    }

    // --- motion --------------------------------------------------------------
    const speed = speedAt(level, t);
    const sPrev = state.s;
    let s = Math.min(level.trackLength, state.s + speed * dt);

    let lat = state.lat;
    let laneElapsed = state.laneElapsed;
    if (laneElapsed < TUNING.laneChange) {
      laneElapsed = Math.min(TUNING.laneChange, laneElapsed + dt);
      const k = laneElapsed / TUNING.laneChange;
      lat = state.laneStartLat + (laneOffset(state.laneTarget) - state.laneStartLat) * k;
    } else {
      lat = laneOffset(state.laneTarget);
    }

    let jumpStart = state.jumpStart;
    let jumpBuffer = state.jumpBuffer;
    if (jumpStart === null && jumpBuffer >= 0 && t >= jumpBuffer) { jumpStart = t; jumpBuffer = -1; }
    let offset = 0;
    if (jumpStart !== null) {
      offset = jumpOffset(t - jumpStart);
      if (t - jumpStart >= TUNING.jumpDuration) { jumpStart = null; offset = 0; }
    }
    const sliding = state.slideEnd > t && jumpStart === null;
    const collider = sliding ? TUNING.slideHeight : TUNING.standHeight;

    // --- swept collision with the curve blocks --------------------------------
    let rowCursor = state.rowCursor;
    while (rowCursor < level.rows.length && level.rows[rowCursor].forward + BLOCK_DEPTH / 2 < sPrev) rowCursor++;
    let hits = state.hits;
    let firstHit = state.firstHit;
    let invulnerableUntil = state.invulnerableUntil || 0;
    let canHit = t >= invulnerableUntil;
    for (let i = rowCursor; i < level.rows.length; i++) {
      const row = level.rows[i];
      if (row.forward - BLOCK_DEPTH / 2 > s) break;
      if (row.kind !== 'block') continue;
      if (Math.abs(lat - laneOffset(row.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;
      if (offset + 1e-9 < row.height) {
        if (canHit) {
          hits++;
          canHit = false;
          invulnerableUntil = t + INVULNERABLE;
          if (!firstHit) firstHit = { t, kind: 'block', row: row.index, forward: row.forward, lane: row.lane };
        }
      }
    }

    // --- swept collision with the slide bars ---------------------------------
    let barCursor = state.barCursor;
    while (barCursor < level.slideBars.length && level.slideBars[barCursor].forward + BLOCK_DEPTH / 2 < sPrev) barCursor++;
    for (let i = barCursor; i < level.slideBars.length; i++) {
      const bar = level.slideBars[i];
      if (bar.forward - BLOCK_DEPTH / 2 > s) break;
      if (Math.abs(lat - laneOffset(bar.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;
      if (offset + collider - 1e-9 > bar.underside) {
        if (canHit) {
          hits++;
          canHit = false;
          invulnerableUntil = t + INVULNERABLE;
          if (!firstHit) firstHit = { t, kind: 'bar', row: i, forward: bar.forward, lane: bar.lane };
        }
      }
    }

    // --- XP for clean clears -------------------------------------------------
    let xp = state.xp || 0;
    let jumpClears = state.jumpClears || 0;
    let slideClears = state.slideClears || 0;
    let awardSeq = state.awardSeq || 0;
    let lastAward = state.lastAward || null;

    for (let i = rowCursor; i < level.rows.length; i++) {
      const row = level.rows[i];
      const back = row.forward + BLOCK_DEPTH / 2;

      if (back > s) break;
      if (back < sPrev || row.kind !== 'block') continue;
      if (Math.abs(lat - laneOffset(row.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;

      if (offset > row.height + 1e-6) {
        xp += JUMP_XP;
        jumpClears++;
        awardSeq++;
        lastAward = { seq: awardSeq, kind: 'jump', amount: JUMP_XP, t: t + dt };
      }
    }

    for (let i = barCursor; i < level.slideBars.length; i++) {
      const bar = level.slideBars[i];
      const back = bar.forward + BLOCK_DEPTH / 2;

      if (back > s) break;
      if (back < sPrev) continue;
      if (Math.abs(lat - laneOffset(bar.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;

      if (sliding && offset + collider <= bar.underside + 1e-9) {
        xp += SLIDE_XP;
        slideClears++;
        awardSeq++;
        lastAward = { seq: awardSeq, kind: 'slide', amount: SLIDE_XP, t: t + dt };
      }
    }

    // --- coins ---------------------------------------------------------------
    let coinCursor = state.coinCursor;
    while (coinCursor < level.coins.length && level.coins[coinCursor].forward + 0.6 < sPrev) coinCursor++;
    let coins = state.coins;
    for (let i = coinCursor; i < level.coins.length; i++) {
      const coin = level.coins[i];
      if (coin.forward - 0.6 > s) break;
      if (Math.abs(s - coin.forward) > 0.6) continue;
      if (Math.abs(lat - laneOffset(coin.lane)) > 0.6) continue;
      coins++;
      coinCursor = i + 1;
    }

    const finished = s >= level.trackLength;
    next.t = t + dt;
    next.s = s;
    next.lat = lat;
    next.laneElapsed = laneElapsed;
    next.jumpStart = jumpStart;
    next.jumpBuffer = jumpBuffer;
    next.offset = offset;
    next.coins = coins;
    next.xp = xp;
    next.jumpClears = jumpClears;
    next.slideClears = slideClears;
    next.awardSeq = awardSeq;
    next.lastAward = lastAward;
    next.hits = hits;
    next.firstHit = firstHit;
    next.invulnerableUntil = invulnerableUntil;
    next.rowCursor = rowCursor;
    next.barCursor = barCursor;
    next.coinCursor = coinCursor;
    next.finished = finished;
    return next;
  }

  /** Runs a fixed action list through the exact physics and reports the run. */
  function simulate(level, actions, options = {}) {
    const dt = options.dt || TUNING.stepTime;
    const actionList = [...(actions || [])].sort((a, b) => a.t - b.t);
    let next = 0;
    let state = createRunState(level);
    const log = [];
    while (!state.finished && state.t <= level.duration + 0.001) {
      let action = null;
      while (next < actionList.length && actionList[next].t <= state.t + 1e-9) {
        action = actionList[next].action;
        next++;
      }
      state = stepRun(state, level, action, dt);
    }
    return {
      ok: state.hits === 0,
      hits: state.hits,
      firstHit: state.firstHit,
      coinsCollected: state.coins,
      coinsTotal: level.coins.length,
      finishTime: state.t,
      distance: state.s,
      lane: state.laneTarget,
      actions: state.actions
    };
  }

  // --------------------------------------------------------------- solver ----
  const ACTIONS = Object.freeze(['none', 'left', 'right', 'jump', 'slide']);

  /**
   * Beam search over the exact physics: finds a collision free route through the
   * level and proves that every obstacle row of the level can be passed.
   * `options.width` is the beam size, `options.decisionStep` the reaction time.
   */
  function solveRoute(level, options = {}) {
    const dt = TUNING.stepTime;
    const decisionStep = options.decisionStep || 0.05;
    const width = options.width || 80;
    const stepsPerDecision = Math.max(1, Math.round(decisionStep / dt));
    let beam = [createRunState(level)];
    let guard = 0;
    const maxDecisions = Math.ceil((level.duration + 1) / decisionStep);
    while (beam.length && guard++ < maxDecisions) {
      const successors = [];
      for (const state of beam) {
        for (const action of ACTIONS) {
          let next = stepRun(state, level, action === 'none' ? null : action, dt);
          for (let i = 1; i < stepsPerDecision && !next.finished; i++) next = stepRun(next, level, null, dt);
          if (next.hits > 0) continue;                 // a clean route only
          successors.push(next);
        }
      }
      if (!successors.length) {
        return { ok: false, reason: `every branch collides at t=${beam[0].t.toFixed(2)}s`, state: null };
      }
      successors.sort((a, b) => scoreRun(b, level) - scoreRun(a, level));
      const kept = [];
      const seen = new Set();
      for (const candidate of successors) {
        const key = `${candidate.laneTarget}|${candidate.jumpStart === null ? -1 : Math.round((candidate.t - candidate.jumpStart) * 100)}|` +
          `${candidate.slideEnd > candidate.t ? 1 : 0}|${Math.round(candidate.s / 3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        kept.push(candidate);
        if (kept.length >= width) break;
      }
      beam = kept;
      if (beam[0].finished) break;
    }
    const best = beam[0];
    if (!best) return { ok: false, reason: 'no route found', state: null };
    return {
      ok: best.finished && best.hits === 0,
      reason: best.finished ? (best.hits === 0 ? '' : 'the route collides') : 'the route does not reach the gate',
      state: best,
      actions: best.actions
    };
  }

  function scoreRun(state, level) {
    return state.s + state.coins * 2.5 + (state.hits === 0 ? 1000 : 0);
  }

  /**
   * Proves that the level can be finished: searches for a route and verifies it with
   * the exact simulation.
   */
  function solve(level, options = {}) {
    const found = solveRoute(level, options);
    const result = found.ok ? simulate(level, found.actions) : { ok: false, hits: 0, coinsCollected: 0, actions: [] };
    return {
      ok: found.ok && result.ok,
      reason: found.ok ? (result.ok ? '' : 'the planned route collides') : found.reason,
      actions: found.actions,
      result
    };
  }

  // --------------------------------------------------------------- helpers ---
  /** Rows of one repeat that carry the blocks of `lane`. */
  function stretchRows(level, repeat, lane) {
    return level.rows.filter(row => row.repeat === repeat && row.lane === lane);
  }

  /** True when a lane change from `from` to `to` is safe at time `t` (no blocked lane crossed). */
  function laneChangeSafe(level, from, to, t) {
    if (from === to) return true;
    const start = laneOffset(from);
    const end = laneOffset(to);
    const steps = Math.ceil(TUNING.laneChange / (1 / 120));
    for (let i = 0; i <= steps; i++) {
      const u = Math.min(1, (i / steps));
      const lat = start + (end - start) * u;
      const time = t + (i / steps) * TUNING.laneChange;
      const s = forwardAt(level, time);
      for (const row of level.rows) {
        if (row.kind !== 'block') continue;
        if (Math.abs(row.forward - s) > BLOCK_DEPTH) continue;
        if (Math.abs(lat - laneOffset(row.lane)) <= BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) return false;
      }
      for (const bar of level.slideBars) {
        if (Math.abs(bar.forward - s) > BLOCK_DEPTH) continue;
        if (Math.abs(lat - laneOffset(bar.lane)) <= BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) return false;
      }
    }
    return true;
  }

  /**
   * Earliest jump start time that clears every block of the stretch.
   * Returns null when the stretch cannot be cleared at the level speed.
   */
  function jumpTimeFor(level, rows, notBefore) {
    let low = -Infinity;          // earliest possible jump start
    let high = Infinity;           // latest possible jump start
    for (const row of rows) {
      if (row.kind !== 'block') continue;
      const window = jumpWindow(row.height);
      if (!window) return null;
      const front = timeAtForward(level, row.forward - BLOCK_DEPTH / 2);
      const back = timeAtForward(level, row.forward + BLOCK_DEPTH / 2);
      low = Math.max(low, back - window[1]);
      high = Math.min(high, front - window[0]);
    }
    if (!isFinite(low) || !isFinite(high) || low > high) return null;
    return Math.max(low, notBefore);
  }

  // ---------------------------------------------------------------- exports --
  const api = Object.freeze({
    GEOMETRY: Object.freeze({
      FORWARD_SCALE, VERTICAL_SCALE, SAMPLE_STEP, SAMPLES, BLOCK_SPACING, BLOCK_DEPTH,
      BLOCK_WIDTH, REPEAT_SPAN, REPEAT_PITCH, LANE_OFFSETS, LANE_COUNT, PLAYER_HALF_WIDTH,
      WINDOW_ROWS, PHASE_REPEATS, PHASE_SEQUENCE
    }),
    TUNING,
    LEVEL_TABLE,
    getPathModel,
    clamp,
    laneOffset,
    jumpOffset,
    jumpWindow,
    speedAt,
    forwardAt,
    timeAtForward,
    buildLevel,
    profileSamples,
    workingText,
    greedyRoute,
    placeCoins,
    createRunState,
    stepRun,
    simulate,
    solveRoute,
    solve,
    stretchRows,
    jumpTimeFor,
    laneChangeSafe
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    window.R3D = window.R3D || {};
    window.R3D.Levels = api;
  }
}());
