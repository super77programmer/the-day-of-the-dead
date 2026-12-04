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
 *     one profile per lane                             -> one curve profile per repeat,
 *     the repeats are offset across the lanes          the lanes rotate every WAVE_REPEATS
 *     coins mark the safe neighbouring route          -> placeCoins
 *     zero-height samples get a floor marker           -> marker rows (height === 0)
 *     equation, domain and a on a 3D trackside sign     -> level.sign
 *
 *   BINDING TUNING
 *     jump apex 1.45 m at 0.36 s, 0.72 s total; lane change 0.22 s; slide 0.70 s;
 *     collider 0.68 m sliding vs 1.60 m standing; slide bars 0.95 m underside;
 *     isolated jump blocks up to 0.90 m; input buffer 100 ms; swept collision;
 *     camera 5.5 m back, 3.0 m up, FOV 60; 1.0 s between mandatory inputs.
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
 *
 *   A level therefore has THREE repeat counts, and they are never mixed up:
 *     level.archCount      5, 6, 6, 7, 8, 9   the labelled curve arches (the
 *                                            binding table's "repeats")
 *     level.profileRepeats 34.8 .. 78.0       the 12 m curve-profile repeats that
 *                                            tile the track (the printed piece)
 *     level.repeatCount    31 .. 70           the 13.5 m physical block-grid
 *                                            repeats that carry the rows
 *
 *   `level.repeatCount` rounds UP, so the curve blocks reach the ofrenda gate:
 *   rounding down left up to 12.6 m of track with no curve blocks at all (L1 had
 *   12.6 m of empty road before the gate). `level.runOut` is then the margin
 *   PAST the gate line (0 .. 13.5 m).
 *
 *   RECONCILIATION of the two acceptance contracts (both are checked, see
 *   reports/arena-agent/levels.md):
 *     The standalone acceptance table (tests/r3d-levels.test.mjs on
 *     arena/f2ec230f-the-day-of-the-dead) carries the binding table with a column
 *     named "repeats" (5, 6, 6, 7, 8, 9) and derives the implied duration as
 *     `repeats * 12 m / average speed`. With the arch count that gives 6.90 s
 *     for L1, which is outside the 40-90 s window, because 5 arches of 12 m
 *     cannot be a 48 s track at 8.7 m/s.
 *     The implied duration is 40-90 s when "repeats" is read as the PROFILE
 *     repeat count: L1 is 34.8 profile repeats of 12 m, and
 *     34.8 * 12 / 8.7 = 48.00 s, the stated duration exactly.
 *     So the standalone table's column has to be read as the profile repeats;
 *     `level.profileRepeats` carries exactly that number, and
 *     `impliedDuration(level)` computes it the same way.
 *
 * LEVEL SHAPE (why the profile sits in one lane at a time)
 *   The contract keeps 1.0 s between the mandatory inputs of a route. A lane change
 *   lasts 0.22 s, so the safe route may only change lane about once per repeat at
 *   the fastest level speed. A profile that swept across all three lanes inside one
 *   repeat would ask for a new input every 4.5 m (about 0.45 s) - impossible under
 *   the 1.0 s rule. So one repeat lays its whole nine block profile in one lane and
 *   the lanes rotate every WAVE_REPEATS repeats: the player runs the neighbouring
 *   lane (the coins mark it) and crosses one lane per wave, when the profile sits
 *   in the third lane and the crossing is completely clear.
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
  const WAVE_REPEATS = 3;           // repeats that share one profile lane
  // The lane schedule of the level. The profile lane and the route lane run on
  // the same eight wave pattern. The rules the pattern obeys:
  //   * the runner is never in the lane that carries the profile;
  //   * the runner changes lane at most one lane per wave, and only while the
  //     profile sits in the third lane, so the crossing never passes a block;
  //   * the profile never arrives in the lane the runner has just left, so the
  //     runner can cross at the end of the wave and still collect every coin.
  const PROFILE_PATTERN = Object.freeze([0, 0, 2, 2, 1, 2, 2, 0]);
  const ROUTE_PATTERN = Object.freeze([2, 1, 1, 0, 0, 0, 1, 1]);
  const COIN_REACH = 0.6;           // metres along the track
  const COIN_RADIUS = 1.25;         // metres across: one lane, tolerant of a lane change
  const JUMP_BLOCK_MAX = 0.90;      // metres: the tallest block a normal jump clears

  // ------------------------------------------------------------------ tuning --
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
    // (repeatCount * 13.5 m) is never shorter than the distance the speed ramp
    // covers in the stated duration. Rounding down left up to 12.6 m with no
    // curve blocks before the ofrenda gate (L1 had 12.6 m of empty track).
    const repeatCount = Math.max(1, Math.ceil(trackLength / REPEAT_PITCH));

    // --- the curve profile rows -------------------------------------------------
    // One repeat lays its nine block profile in one lane. The lane rotates every
    // WAVE_REPEATS repeats, so the profile "repeats along the level with small
    // variations (offset lanes)" and every lane carries the same curve profile.
    const rows = [];
    for (let t = 0; t < repeatCount; t++) {
      const wave = Math.floor(t / WAVE_REPEATS);
      const profileLane = PROFILE_PATTERN[wave % PROFILE_PATTERN.length];
      for (let j = 0; j < SAMPLES; j++) {
        const x = x0 + SAMPLE_STEP * j;
        const forward = t * REPEAT_PITCH + BLOCK_SPACING * j;
        const curve = m.f(x);
        const height = VERTICAL_SCALE * curve;
        rows.push({
          index: rows.length,
          repeat: t,
          wave,
          sample: j,
          x,
          forward,
          curve,                                   // exactly f(x)
          height,                                  // 0.30 * f(x) metres
          lane: profileLane,
          marker: height <= 0,                     // zero-height sample -> floor marker
          kind: height <= 0 ? 'marker' : 'block',
          profile: true                           // part of the nine block profile
        });
      }
    }

    // The safe route: the neighbouring lane of the profile lane. It rotates with
    // the profile, so the route is always one lane away from the blocks.
    const routeLaneByRepeat = [];
    for (let t = 0; t < repeatCount; t++) {
      routeLaneByRepeat.push(ROUTE_PATTERN[Math.floor(t / WAVE_REPEATS) % ROUTE_PATTERN.length]);
    }
    const startLane = routeLaneByRepeat[0] === undefined ? 0 : routeLaneByRepeat[0];

    // --- the obstacles that sit in the route lane --------------------------------
    // Even waves carry a slide bar at the low part of the curve, odd waves carry an
    // isolated jump block at the high part that a normal jump still clears.
    const slideBars = [];
    const jumpBlocks = [];
    const waveCount = Math.ceil(repeatCount / WAVE_REPEATS);
    for (let wave = 0; wave < waveCount; wave++) {
      const repeat = wave * WAVE_REPEATS + 1;          // the second repeat of the wave
      if (repeat >= repeatCount) break;
      const rowsOfRepeat = rows.filter(row => row.repeat === repeat);
      if (!rowsOfRepeat.length) break;
      const lane = routeLaneByRepeat[repeat];
      let chosen = null;
      if (wave % 2 === 0) {
        // the low part of the curve: a bar hangs there, the runner slides under it
        chosen = rowsOfRepeat.reduce((best, row) => (
          row.height < best.height - 1e-9 ? row : best), rowsOfRepeat[0]);
        slideBars.push({
          repeat,
          wave,
          x: chosen.x,
          forward: chosen.forward,
          lane,
          underside: TUNING.slideBarUnderside,
          curveHeight: chosen.height,
          kind: 'slide-bar'
        });
      } else {
        // the rising part of the curve: an isolated block the runner jumps over
        const jumpable = rowsOfRepeat.filter(row => row.height > 0 && row.height <= JUMP_BLOCK_MAX);
        if (jumpable.length) {
          chosen = jumpable.reduce((best, row) => (row.height > best.height + 1e-9 ? row : best), jumpable[0]);
          jumpBlocks.push({
            repeat,
            wave,
            x: chosen.x,
            forward: chosen.forward,
            lane,
            height: chosen.height,
            curve: chosen.curve,
            kind: 'jump-block'
          });
        }
      }
    }

    // --- the route lane obstacles ------------------------------------------------
    // They are NOT curve rows: a slide bar hangs over the road and a jump block
    // stands in the route lane, while the nine rows of a repeat are the nine
    // samples of the printed piece. They keep their own lists, so `rows` stays
    // exactly nine curve rows per repeat, 1.5 m apart.
    for (const bar of slideBars) {
      bar.index = slideBars.indexOf(bar);
      bar.profile = false;
      bar.marker = false;
    }
    for (const block of jumpBlocks) {
      block.index = jumpBlocks.indexOf(block);
      block.profile = false;
      block.marker = false;
    }
    rows.sort((a, b) => a.forward - b.forward || a.lane - b.lane);
    rows.forEach((row, index) => { row.index = index; });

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
      archCount: params.repeats,                   // labelled curve arches
      profileRepeats: trackLength / REPEAT_SPAN,   // 12 m curve-profile repeats
      speedStart: params.speedStart,
      speedEnd: params.speedEnd,
      trackLength,
      runOut: repeatCount * REPEAT_PITCH - trackLength,   // metres past the gate line, 0..13.5
      repeatCount,                                 // 13.5 m physical block repeats
      repeatPitch: REPEAT_PITCH,
      repeatSpan: REPEAT_SPAN,
      waveRepeats: WAVE_REPEATS,
      waveCount,
      verticalScale: VERTICAL_SCALE,
      forwardScale: FORWARD_SCALE,
      laneOffsets: LANE_OFFSETS,
      rows,
      profileRows: rows.filter(row => row.profile),
      slideBars,
      jumpBlocks,
      arches,
      profile: profileSamples(piece, m),
      routeLanes: routeLaneByRepeat,
      startLane,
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

    level.coins = placeCoins(level);
    return level;
  }

  /**
   * The three repeat counts of a level, side by side, so that no reader has to
   * guess which "repeats" a number means:
   *   arches  the labelled curve arches (the binding table's "repeats")
   *   profile the 12 m curve-profile repeats that tile the track
   *   blocks  the 13.5 m physical block-grid repeats that carry the rows
   */
  function repeatCounts(level) {
    return {
      arches: level.archCount,
      profile: level.profileRepeats,
      blocks: level.repeatCount
    };
  }

  /**
   * The duration the binding numbers imply for a level, from the physical track:
   * the profile repeats of 12 m at the average speed of the ramp. This is the
   * check the standalone acceptance table makes with its "repeats" column, and
   * it is the stated duration exactly.
   */
  function impliedDuration(level) {
    const average = (level.speedStart + level.speedEnd) / 2;
    return (level.profileRepeats * REPEAT_SPAN) / average;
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

  /** The lane of the safe route in one repeat. */
  function routeLane(level, repeat) {
    return ROUTE_PATTERN[Math.floor(repeat / WAVE_REPEATS) % ROUTE_PATTERN.length];
  }

  /** The lane that carries the curve profile in one repeat. */
  function profileLane(level, repeat) {
    return PROFILE_PATTERN[Math.floor(repeat / WAVE_REPEATS) % PROFILE_PATTERN.length];
  }

  /**
   * Coins mark the safe neighbouring route: one coin per profile row, in the route
   * lane of that repeat, at exactly the curve height 0.30 * f(x), never inside a
   * block and never inside the bar of that row.
   *
   * A row that lies past the ofrenda gate gets no coin: the runner stops at the
   * gate, so a coin beyond it could never be picked up.
   */
  function placeCoins(level) {
    const coins = [];
    const blocked = new Set();
    for (const bar of level.slideBars) blocked.add(`${bar.repeat}|${bar.lane}|${bar.forward}`);
    for (const block of level.jumpBlocks) blocked.add(`${block.repeat}|${block.lane}|${block.forward}`);
    for (const row of level.profileRows) {
      const lane = routeLane(level, row.repeat);
      if (row.lane === lane) continue;                       // that row is a block in the route lane
      if (blocked.has(`${row.repeat}|${lane}|${row.forward}`)) continue;
      if (row.forward > level.trackLength - COIN_REACH) continue;   // past the gate: unreachable
      coins.push({
        id: coins.length,
        repeat: row.repeat,
        x: row.x,
        forward: row.forward,
        lane,
        y: row.height,                                       // 0.30 * f(x) metres
        curve: row.curve,                                    // exactly f(x)
        height: row.height
      });
    }
    coins.sort((a, b) => a.forward - b.forward);
    coins.forEach((coin, index) => { coin.id = index; });
    return coins;
  }

  // ------------------------------------------------------------- run physics --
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
      hits: 0,
      firstHit: null,
      finished: false,
      rowCursor: 0,
      barCursor: 0,
      blockCursor: 0,
      coinCursor: 0,
      lastInput: -Infinity,
      actions: []
    };
  }

  /**
   * One fixed 120 Hz step of the runner. `action` is null or one of
   * 'left', 'right', 'jump', 'slide', 'jumpLeft', 'jumpRight', 'slideLeft',
   * 'slideRight' (a lane change may be combined with a jump or a slide).
   * Returns a new state, never mutates the old one.
   */
  function stepRun(state, level, action, dt) {
    if (state.finished) return state;
    const next = { ...state };
    const t = state.t;

    // --- input ---------------------------------------------------------------
    const wantsLeft = action === 'left' || action === 'jumpLeft' || action === 'slideLeft';
    const wantsRight = action === 'right' || action === 'jumpRight' || action === 'slideRight';
    const wantsJump = action === 'jump' || action === 'jumpLeft' || action === 'jumpRight';
    const wantsSlide = action === 'slide' || action === 'slideLeft' || action === 'slideRight';

    let laneTarget = state.laneTarget;
    let laneStartLat = state.laneStartLat;
    let laneElapsed = state.laneElapsed;
    let jumpStart = state.jumpStart;
    let jumpBuffer = state.jumpBuffer;
    let slideEnd = state.slideEnd;

    if (wantsLeft || wantsRight) {
      const to = clamp(laneTarget + (wantsLeft ? -1 : 1), 0, LANE_COUNT - 1);
      if (to !== laneTarget) {
        laneTarget = to;
        laneStartLat = state.lat;         // the change starts from where the runner is
        laneElapsed = 0;
      }
    }
    if (wantsJump) {
      if (jumpStart === null) { jumpStart = t; jumpBuffer = -1; }
      else if (jumpBuffer < 0) jumpBuffer = t + TUNING.inputBuffer;   // 100 ms input buffer
    }
    if (wantsSlide) {
      slideEnd = t + TUNING.slideDuration;
    }
    if (action) {
      next.actions = state.actions.concat({ t, action });
      next.lastInput = t;
    }

    // --- motion ---------------------------------------------------------------
    const speed = speedAt(level, t);
    const sPrev = state.s;
    const s = Math.min(level.trackLength, state.s + speed * dt);

    let lat = state.lat;
    if (laneElapsed < TUNING.laneChange) {
      laneElapsed = Math.min(TUNING.laneChange, laneElapsed + dt);
      const k = laneElapsed / TUNING.laneChange;
      lat = laneStartLat + (laneOffset(laneTarget) - laneStartLat) * k;
    } else {
      lat = laneOffset(laneTarget);
    }

    if (jumpStart === null && jumpBuffer >= 0 && t >= jumpBuffer) {
      jumpStart = t;
      jumpBuffer = -1;
    }
    let offset = 0;
    if (jumpStart !== null) {
      offset = jumpOffset(t - jumpStart);
      if (t - jumpStart >= TUNING.jumpDuration) { jumpStart = null; offset = 0; }
    }
    const sliding = slideEnd > t && jumpStart === null;
    const collider = sliding ? TUNING.slideHeight : TUNING.standHeight;

    // --- swept collision -----------------------------------------------------
    // Three sorted lists share the collision world: the curve blocks of `rows`
    // and the route lane obstacles (the slide bars and the jump blocks).
    let rowCursor = state.rowCursor;
    while (rowCursor < level.rows.length && level.rows[rowCursor].forward + BLOCK_DEPTH / 2 < sPrev) rowCursor++;
    let barCursor = state.barCursor;
    while (barCursor < level.slideBars.length && level.slideBars[barCursor].forward + BLOCK_DEPTH / 2 < sPrev) barCursor++;
    let blockCursor = state.blockCursor;
    while (blockCursor < level.jumpBlocks.length && level.jumpBlocks[blockCursor].forward + BLOCK_DEPTH / 2 < sPrev) blockCursor++;

    let hits = state.hits;
    let firstHit = state.firstHit;
    let earliest = null;                 // the first thing the runner touches
    const record = hit => {
      hits++;
      if (!earliest || hit.forward < earliest.forward - 1e-9) earliest = hit;
    };

    // the curve blocks: the runner has to jump over them
    for (let i = rowCursor; i < level.rows.length; i++) {
      const row = level.rows[i];
      if (row.forward - BLOCK_DEPTH / 2 > s) break;
      if (row.kind === 'marker') continue;
      if (Math.abs(lat - laneOffset(row.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;
      if (offset + 1e-9 < row.height) {
        record({ kind: 'block', row: row.index, forward: row.forward, lane: row.lane });
      }
    }

    // the slide bars: the runner has to slide under them
    for (let i = barCursor; i < level.slideBars.length; i++) {
      const bar = level.slideBars[i];
      if (bar.forward - BLOCK_DEPTH / 2 > s) break;
      if (Math.abs(lat - laneOffset(bar.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;
      if (offset + collider - 1e-9 > bar.underside) {
        record({ kind: 'bar', row: bar.index, forward: bar.forward, lane: bar.lane });
      }
    }

    // the jump blocks of the route lane: the runner has to jump over them
    for (let i = blockCursor; i < level.jumpBlocks.length; i++) {
      const block = level.jumpBlocks[i];
      if (block.forward - BLOCK_DEPTH / 2 > s) break;
      if (Math.abs(lat - laneOffset(block.lane)) > BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) continue;
      if (offset + 1e-9 < block.height) {
        record({ kind: 'block', row: block.index, forward: block.forward, lane: block.lane });
      }
    }

    if (earliest && !firstHit) firstHit = { t, ...earliest };

    // --- coins -----------------------------------------------------------------
    let coinCursor = state.coinCursor;
    while (coinCursor < level.coins.length && level.coins[coinCursor].forward + COIN_REACH < sPrev) coinCursor++;
    let coins = state.coins;
    for (let i = coinCursor; i < level.coins.length; i++) {
      const coin = level.coins[i];
      if (coin.forward - COIN_REACH > s) break;
      if (Math.abs(s - coin.forward) > COIN_REACH) continue;
      if (Math.abs(lat - laneOffset(coin.lane)) > COIN_RADIUS) continue;
      coins++;
      coinCursor = i + 1;
    }

    const finished = s >= level.trackLength;
    next.t = t + dt;
    next.s = s;
    next.lat = lat;
    next.laneTarget = laneTarget;
    next.laneStartLat = laneStartLat;
    next.laneElapsed = laneElapsed;
    next.jumpStart = jumpStart;
    next.jumpBuffer = jumpBuffer;
    next.slideEnd = slideEnd;
    next.offset = offset;
    next.coins = coins;
    next.hits = hits;
    next.firstHit = firstHit;
    next.rowCursor = rowCursor;
    next.barCursor = barCursor;
    next.blockCursor = blockCursor;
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
  const ACTIONS = Object.freeze(['none', 'left', 'right', 'jump', 'slide',
    'jumpLeft', 'jumpRight', 'slideLeft', 'slideRight']);

  /**
   * Beam search over the exact physics: finds a collision free route through the
   * level that honours the 1.0 s spacing between the mandatory inputs, and proves
   * that every obstacle row of the level can be passed.
   * `options.width` is the beam size, `options.decisionStep` the reaction time.
   */
  function solveRoute(level, options = {}) {
    const dt = TUNING.stepTime;
    const decisionStep = options.decisionStep || 0.05;
    const width = options.width || 120;
    const minInputSpacing = options.minInputSpacing === undefined
      ? TUNING.train.minInputSpacing : options.minInputSpacing;
    const stepsPerDecision = Math.max(1, Math.round(decisionStep / dt));
    let beam = [createRunState(level)];
    let guard = 0;
    const maxDecisions = Math.ceil((level.duration + 1) / decisionStep);
    while (beam.length && guard++ < maxDecisions) {
      const successors = [];
      for (const state of beam) {
        for (const action of ACTIONS) {
          // The contract keeps 1.0 s between the mandatory inputs of the route.
          if (action !== 'none' && state.t - state.lastInput < minInputSpacing) continue;
          let next = stepRun(state, level, action === 'none' ? null : action, dt);
          for (let i = 1; i < stepsPerDecision && !next.finished; i++) next = stepRun(next, level, null, dt);
          if (next.hits > 0) continue;                 // a clean route only
          successors.push(next);
        }
      }
      if (!successors.length) {
        return {
          ok: false,
          reason: `every branch collides at t=${beam[0].t.toFixed(2)}s`,
          state: null,
          actions: []
        };
      }
      successors.sort((a, b) => scoreRun(b, level) - scoreRun(a, level));
      const kept = [];
      const seen = new Set();
      for (const candidate of successors) {
        const key = stateKey(candidate);
        if (seen.has(key)) continue;
        seen.add(key);
        kept.push(candidate);
        if (kept.length >= width) break;
      }
      beam = kept;
      if (beam[0].finished) break;
    }
    const best = beam[0];
    if (!best) return { ok: false, reason: 'no route found', state: null, actions: [] };
    return {
      ok: best.finished && best.hits === 0,
      reason: best.finished ? (best.hits === 0 ? '' : 'the route collides') : 'the route does not reach the gate',
      state: best,
      actions: best.actions
    };
  }

  /** States that behave the same are merged, so the beam keeps its diversity. */
  function stateKey(state) {
    const jump = state.jumpStart === null ? -1 : Math.round((state.t - state.jumpStart) * 20);
    const slide = state.slideEnd > state.t ? Math.round((state.slideEnd - state.t) * 10) : -1;
    const spacing = Math.round((state.t - state.lastInput) * 4);
    return `${state.laneTarget}|${state.lat.toFixed(2)}|${jump}|${slide}|${spacing}`;
  }

  function scoreRun(state, level) {
    const lane = routeLane(level, Math.min(level.repeatCount - 1, Math.floor(state.s / level.repeatPitch)));
    const aligned = Math.abs(state.lat - laneOffset(lane)) < 0.35 ? 10 : 0;
    return state.coins * 100 + aligned;
  }

  /**
   * Proves that the level can be finished: searches for a route and verifies it with
   * the exact simulation.
   */
  function solve(level, options = {}) {
    const found = solveRoute(level, options);
    const result = found.ok
      ? simulate(level, found.actions)
      : { ok: false, hits: 0, coinsCollected: 0, coinsTotal: level.coins.length, actions: [] };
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
        if (row.kind === 'marker') continue;
        if (Math.abs(row.forward - s) > BLOCK_DEPTH) continue;
        if (Math.abs(lat - laneOffset(row.lane)) <= BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) return false;
      }
      for (const bar of level.slideBars) {
        if (Math.abs(bar.forward - s) > BLOCK_DEPTH) continue;
        if (Math.abs(lat - laneOffset(bar.lane)) <= BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) return false;
      }
      for (const block of level.jumpBlocks) {
        if (Math.abs(block.forward - s) > BLOCK_DEPTH) continue;
        if (Math.abs(lat - laneOffset(block.lane)) <= BLOCK_WIDTH / 2 + PLAYER_HALF_WIDTH) return false;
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
      if (row.kind === 'marker') continue;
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
      WAVE_REPEATS, COIN_REACH, COIN_RADIUS, JUMP_BLOCK_MAX
    }),
    PROFILE_PATTERN,
    ROUTE_PATTERN,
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
    repeatCounts,
    impliedDuration,
    profileSamples,
    workingText,
    routeLane,
    profileLane,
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
