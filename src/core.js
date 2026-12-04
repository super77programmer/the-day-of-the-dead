/*
 * src/core.js - Runner3D core logic.
 *
 * Lane state machine, jump and slide physics, forward progress mapped to x, the
 * collision rules, a seeded spawn schedule, coins on the curve, score and lives.
 *
 * Pure logic: no THREE, no DOM, no network, no timers. Under Node it exports
 * `module.exports = api`, in a browser it sets `window.R3D.Core = api`.
 *
 * The maths comes from pathmodel.js (the source of truth, nobody edits it): the
 * road height is `PathModel.f(x)` and the run ends at `PathModel.end`.
 *
 * The contract this file implements is tests/API.md.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------- constants --
  const LANE_COUNT = 3;
  const LANE_WIDTH = 2.2;         // metres between lane centres (art contract)
  const START_LANE = 1;           // centre lane
  const BASE_SPEED = 4;           // forward x-units/second at x = 0
  const MAX_SPEED = 8;            // forward x-units/second at x = END_X
  const GRAVITY = 30;             // y-units/second² during a jump
  const JUMP_VELOCITY = 9;        // initial upward velocity, y-units/second
  const JUMP_DURATION = 2 * JUMP_VELOCITY / GRAVITY;        // 0.6 s of airtime
  const JUMP_HEIGHT = JUMP_VELOCITY * JUMP_VELOCITY / (2 * GRAVITY);  // 1.35 m
  const SLIDE_DURATION = 0.6;     // seconds a slide lasts on the ground
  const MAX_LIVES = 3;
  const COIN_SCORE = 10;
  const COIN_RADIUS = 0.6;        // x-distance that collects a coin
  const OBSTACLE_DEPTH = 0.5;     // half-length of an obstacle along x
  const INVULNERABLE = 1.0;       // seconds of immunity after a hit
  const BARRIER_HEIGHT = 0.8;     // minimum jump offset that clears a barrier
  const DEFAULT_END_X = 24;       // pathmodel.js end, used when it is not loaded yet

  const OBSTACLE_TYPES = Object.freeze({
    barrier: Object.freeze({ height: 0.8, jumpable: true, slidePass: false, blocksLane: false }),
    banner: Object.freeze({ height: 2.2, jumpable: false, slidePass: true, blocksLane: false }),
    train: Object.freeze({ blocksLane: true, jumpable: false, slidePass: false }),
    cart: Object.freeze({ blocksLane: true, jumpable: false, slidePass: false })
  });

  const OBSTACLE_TYPE_NAMES = Object.freeze(Object.keys(OBSTACLE_TYPES));

  // ------------------------------------------------------------ path model --
  let cachedModel = null;

  /**
   * pathmodel.js, from the global the tests set, or from the file next door.
   * Returns undefined when the model is not loaded (the browser build inlines it
   * before this file).
   */
  function getPathModel() {
    if (typeof globalThis !== 'undefined' && globalThis.PathModel) {
      cachedModel = globalThis.PathModel;
      return cachedModel;
    }
    if (cachedModel) return cachedModel;
    if (typeof module !== 'undefined' && module.exports) {
      try {
        cachedModel = require('../pathmodel.js');
      } catch (error) {
        cachedModel = null;
      }
      if (cachedModel) return cachedModel;
    }
    if (typeof window !== 'undefined' && window.PathModel) {
      cachedModel = window.PathModel;
      return cachedModel;
    }
    return undefined;
  }

  const loadedModel = getPathModel();
  const END_X = loadedModel && Number.isFinite(loadedModel.end) ? loadedModel.end : DEFAULT_END_X;

  // ---------------------------------------------------------- pure helpers --
  /** Lanes are the integers 0..2; anything else clamps, anything invalid is 0. */
  function clampLane(value) {
    const lane = Math.round(Number(value));
    if (!Number.isFinite(lane)) return 0;
    if (lane < 0) return 0;
    if (lane > LANE_COUNT - 1) return LANE_COUNT - 1;
    return lane;
  }

  /** Lateral metres of a lane: -2.2, 0, +2.2. */
  function laneOffset(lane) {
    return (clampLane(lane) - 1) * LANE_WIDTH;
  }

  /** The road height at x, exactly `PathModel.f(x)` (NaN outside the run). */
  function heightAt(x) {
    const model = getPathModel();
    return model ? model.f(x) : NaN;
  }

  /** Forward distance in x-units, clamped to the run. */
  function xForDistance(distance) {
    if (!(distance > 0)) return 0;
    return Math.min(END_X, distance);
  }

  /** Forward speed at x: a linear ramp from BASE_SPEED to MAX_SPEED. */
  function speedAt(x) {
    const t = Math.min(1, Math.max(0, x / END_X));
    return BASE_SPEED + (MAX_SPEED - BASE_SPEED) * t;
  }

  /** A coin on the curve. The y is exactly `PathModel.f(x)`; renderers add hover. */
  function coinPosition(x, lane) {
    return { x, lane: clampLane(lane), y: heightAt(x) };
  }

  /**
   * Does the player hit this obstacle?
   * A train or a cart fills its lane, a barrier is jumped, a banner is slid under.
   */
  function collides(player, obstacle) {
    if (!player || !obstacle) return false;
    if (player.lane !== obstacle.lane) return false;
    if (Math.abs(player.x - obstacle.x) > OBSTACLE_DEPTH) return false;
    const type = obstacle.type;
    if (type === 'train' || type === 'cart') return true;
    if (type === 'barrier') return player.offset < BARRIER_HEIGHT;
    if (type === 'banner') return !player.sliding;
    return false;
  }

  // ---------------------------------------------------------- seeded rows --
  /** The deterministic generator of pathmodel.js, so the whole game is stable. */
  function makeRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (Math.imul(1664525, value) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  /** The three lanes in a seeded order. */
  function shuffledLanes(random) {
    const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const swap = lanes[i];
      lanes[i] = lanes[j];
      lanes[j] = swap;
    }
    return lanes;
  }

  /**
   * The spawn schedule of a run: rows of obstacles with the coins of the free
   * lanes on the curve. Deterministic for a seed, and every row leaves at least
   * one lane free, so no row can be impossible.
   */
  function generateRows(seed = 1, options = {}) {
    const startX = options.startX === undefined ? 4 : options.startX;
    const endX = options.endX === undefined ? END_X : options.endX;
    const minGap = options.minGap === undefined ? 5 : options.minGap;
    const maxGap = options.maxGap === undefined ? 8 : options.maxGap;
    const random = makeRandom(seed);
    const rows = [];
    let coinId = 0;
    let x = startX + random() * 0.25;
    while (x < endX) {
      const lanes = shuffledLanes(random);
      const count = random() < 0.45 ? 2 : 1;
      const obstacles = [];
      for (let i = 0; i < count; i++) {
        obstacles.push({
          lane: lanes[i],
          type: OBSTACLE_TYPE_NAMES[Math.floor(random() * OBSTACLE_TYPE_NAMES.length)]
        });
      }
      const blocked = obstacles.map(obstacle => obstacle.lane);
      const coins = [];
      for (const lane of lanes) {
        if (blocked.indexOf(lane) !== -1) continue;
        coins.push({ id: coinId++, lane, x, y: heightAt(x) });
      }
      rows.push({ id: rows.length, x, obstacles, coins });
      const span = Math.max(0, maxGap - minGap);
      x += minGap + random() * span;
    }
    return rows;
  }

  // ----------------------------------------------------------------- game --
  /** A fresh run. `rows` overrides the seeded schedule, `speed` the start speed. */
  function createGame(options = {}) {
    const seed = options.seed === undefined ? 1 : options.seed;
    const rows = (options.rows === undefined || options.rows === null)
      ? generateRows(seed)
      : options.rows;
    return {
      seed,
      lane: START_LANE,
      targetLane: START_LANE,
      x: 0,
      speed: options.speed === undefined ? BASE_SPEED : options.speed,
      offset: 0,
      vy: 0,
      airborne: false,
      jumping: false,
      sliding: false,
      slideTimer: 0,
      lives: options.lives === undefined ? MAX_LIVES : options.lives,
      score: 0,
      coins: 0,
      coinsCollected: [],
      status: 'running',
      time: 0,
      invulnerable: 0,
      hits: 0,
      rows,
      rowIndex: 0,
      events: []
    };
  }

  /**
   * One fixed step of the run. Returns a new game object: the old one and the
   * input are never touched.
   */
  function step(game, input = {}, dt = 1 / 120) {
    if (game.status !== 'running') return Object.assign({}, game, { events: [] });

    const events = [];
    const time = game.time + dt;

    // --- lane ------------------------------------------------------------------
    let lane = game.lane;
    if (input.right && !input.left) lane = clampLane(lane + 1);
    else if (input.left && !input.right) lane = clampLane(lane - 1);

    // --- slide and jump --------------------------------------------------------
    let slideTimer = game.slideTimer;
    let airborne = game.airborne;
    let jumping = game.jumping;
    let vy = game.vy;
    let offset = game.offset;

    if (input.slide && !airborne) {
      slideTimer = SLIDE_DURATION;
      events.push('slide');
    }
    if (input.jump && !airborne) {
      vy = JUMP_VELOCITY;
      airborne = true;
      jumping = true;
      events.push('jump');
    }

    // --- physics ---------------------------------------------------------------
    if (airborne) {
      offset += vy * dt;
      vy -= GRAVITY * dt;
      if (offset <= 0) {
        offset = 0;
        vy = 0;
        airborne = false;
        jumping = false;
        events.push('land');
      }
    }
    slideTimer = Math.max(0, slideTimer - dt);
    const sliding = !airborne && slideTimer > 0;

    // --- forward progress ------------------------------------------------------
    const x = Math.min(END_X, game.x + speedAt(game.x) * dt);
    const speed = speedAt(x);
    let status = game.status;
    if (x >= END_X) {
      status = 'finished';
      events.push('finish');
    }

    // --- the rows that are within reach ----------------------------------------
    const rows = game.rows || [];
    let rowIndex = game.rowIndex || 0;
    while (rowIndex < rows.length && rows[rowIndex].x < x - OBSTACLE_DEPTH) rowIndex++;

    // --- immunity and collisions ------------------------------------------------
    let invulnerable = game.invulnerable - dt;
    if (invulnerable <= 1e-9) invulnerable = 0;
    let lives = game.lives;
    let hits = game.hits;
    if (invulnerable === 0) {
      for (let i = rowIndex; i < rows.length && rows[i].x <= x + OBSTACLE_DEPTH; i++) {
        const row = rows[i];
        let hit = false;
        for (const obstacle of row.obstacles) {
          if (collides({ lane, x, offset, sliding }, obstacle)) {
            hit = true;
            break;
          }
        }
        if (!hit) continue;
        hits += 1;
        lives -= 1;
        invulnerable = INVULNERABLE;
        events.push('hit');
        if (lives <= 0) {
          lives = 0;
          if (status === 'running') {
            status = 'crashed';
            events.push('crash');
          }
        }
        break;
      }
    }

    // --- coins ------------------------------------------------------------------
    let coins = game.coins;
    let score = game.score;
    let coinsCollected = game.coinsCollected;
    for (let i = rowIndex; i < rows.length && rows[i].x <= x + OBSTACLE_DEPTH; i++) {
      for (const coin of rows[i].coins) {
        if (coin.lane !== lane) continue;
        if (Math.abs(coin.x - x) > COIN_RADIUS) continue;
        if (coinsCollected.indexOf(coin.id) !== -1) continue;
        coins += 1;
        score += COIN_SCORE;
        coinsCollected = coinsCollected.concat([coin.id]);
        events.push('pickup');
      }
    }

    return {
      seed: game.seed,
      lane,
      targetLane: lane,
      x,
      speed,
      offset,
      vy,
      airborne,
      jumping,
      sliding,
      slideTimer,
      lives,
      score,
      coins,
      coinsCollected,
      status,
      time,
      invulnerable,
      hits,
      rows,
      rowIndex,
      events
    };
  }

  // ---------------------------------------------------------------- exports --
  const api = Object.freeze({
    LANE_COUNT,
    LANE_WIDTH,
    START_LANE,
    END_X,
    BASE_SPEED,
    MAX_SPEED,
    GRAVITY,
    JUMP_VELOCITY,
    JUMP_DURATION,
    JUMP_HEIGHT,
    SLIDE_DURATION,
    MAX_LIVES,
    COIN_SCORE,
    COIN_RADIUS,
    OBSTACLE_DEPTH,
    INVULNERABLE,
    BARRIER_HEIGHT,
    OBSTACLE_TYPES,
    getPathModel,
    clampLane,
    laneOffset,
    heightAt,
    xForDistance,
    speedAt,
    coinPosition,
    collides,
    generateRows,
    createGame,
    step
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    window.R3D = window.R3D || {};
    window.R3D.Core = api;
  }
}());
