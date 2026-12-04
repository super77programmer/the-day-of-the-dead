(function () {
  'use strict';

  function getPathModel() {
    if (globalThis.PathModel) {
      return globalThis.PathModel;
    }

    if (typeof require === 'function') {
      const model = require('../pathmodel.js');
      return model.default || model;
    }

    throw new Error('PathModel is not available');
  }

  const LANE_COUNT = 3;
  const LANE_WIDTH = 2.2;
  const START_LANE = 1;
  const BASE_SPEED = 4;
  const MAX_SPEED = 8;
  const GRAVITY = 30;
  const JUMP_VELOCITY = 9;
  const JUMP_DURATION = 0.6;
  const JUMP_HEIGHT = 1.35;
  const SLIDE_DURATION = 0.6;
  const MAX_LIVES = 3;
  const COIN_SCORE = 10;
  const COIN_RADIUS = 0.6;
  const OBSTACLE_DEPTH = 0.5;
  const INVULNERABLE = 1.0;
  const BARRIER_HEIGHT = 0.8;

  const OBSTACLE_TYPES = Object.freeze({
    barrier: Object.freeze({
      height: 0.8,
      jumpable: true,
      slidePass: false,
      blocksLane: false
    }),
    banner: Object.freeze({
      height: 2.2,
      jumpable: false,
      slidePass: true,
      blocksLane: false
    }),
    train: Object.freeze({
      blocksLane: true,
      jumpable: false,
      slidePass: false
    }),
    cart: Object.freeze({
      blocksLane: true,
      jumpable: false,
      slidePass: false
    })
  });

  function clampLane(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(LANE_COUNT - 1, Math.round(value)));
  }

  function laneOffset(lane) {
    return (clampLane(lane) - START_LANE) * LANE_WIDTH;
  }

  function heightAt(x) {
    return getPathModel().f(x);
  }

  function xForDistance(distance) {
    return Math.min(getPathModel().end, Math.max(0, distance));
  }

  function speedAt(x) {
    const endX = getPathModel().end;
    const progress = Math.min(1, Math.max(0, x / endX));

    return BASE_SPEED + (MAX_SPEED - BASE_SPEED) * progress;
  }

  function coinPosition(x, lane) {
    return {
      x,
      lane: clampLane(lane),
      y: heightAt(x)
    };
  }

  function collides(player, obstacle) {
    if (player.lane !== obstacle.lane) return false;

    if (Math.abs(player.x - obstacle.x) > OBSTACLE_DEPTH) {
      return false;
    }

    switch (obstacle.type) {
      case 'train':
      case 'cart':
        return true;

      case 'barrier':
        return player.offset < BARRIER_HEIGHT;

      case 'banner':
        return !player.sliding;

      default:
        return false;
    }
  }

  function createRandom(seed) {
    let state = Number(seed) >>> 0;

    return function random() {
      state = (state + 0x6D2B79F5) >>> 0;

      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateRows(seed = 1, options = {}) {
    const {
      startX = 4,
      endX = getPathModel().end,
      minGap = 5,
      maxGap = 8
    } = options;

    if (
      !Number.isFinite(startX) ||
      !Number.isFinite(endX) ||
      !Number.isFinite(minGap) ||
      !Number.isFinite(maxGap) ||
      minGap <= 0 ||
      maxGap < minGap
    ) {
      throw new RangeError('Invalid row generation options');
    }

    const random = createRandom(seed);
    const types = Object.keys(OBSTACLE_TYPES);
    const rows = [];

    let x = startX;
    let coinId = 0;

    while (x < endX) {
      const lanes = [0, 1, 2];

      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const obstacleCount = 1 + Math.floor(random() * 2);
      const obstacles = [];
      const coins = [];

      for (let i = 0; i < obstacleCount; i++) {
        obstacles.push({
          lane: lanes[i],
          type: types[Math.floor(random() * types.length)]
        });
      }

      for (let i = obstacleCount; i < LANE_COUNT; i++) {
        coins.push({
          id: coinId++,
          ...coinPosition(x, lanes[i])
        });
      }

      rows.push({
        id: rows.length,
        x,
        obstacles,
        coins
      });

      const nextX = x + minGap + random() * (maxGap - minGap);

      if (nextX <= x) break;

      x = nextX;
    }

    return rows;
  }

  function createGame(options = {}) {
    const {
      seed = 1,
      lives = MAX_LIVES,
      rows = null,
      speed = null
    } = options;

    return {
      seed,
      lane: START_LANE,
      targetLane: START_LANE,
      x: 0,
      speed: speed === null ? BASE_SPEED : speed,

      offset: 0,
      vy: 0,
      airborne: false,
      jumping: false,

      sliding: false,
      slideTimer: 0,

      lives,
      score: 0,
      coins: 0,
      coinsCollected: [],

      status: 'running',
      time: 0,
      invulnerable: 0,
      hits: 0,

      rows: rows === null ? generateRows(seed) : rows,
      rowIndex: 0,
      events: []
    };
  }

  function step(game, input = {}, dt = 1 / 120) {
    const next = {
      ...game,
      coinsCollected: [...game.coinsCollected],
      events: []
    };

    if (next.status !== 'running') {
      return next;
    }

    const endX = getPathModel().end;

    next.time += dt;

    // Lane movement.
    if (input.right && !input.left) {
      next.lane = clampLane(next.lane + 1);
    } else if (input.left && !input.right) {
      next.lane = clampLane(next.lane - 1);
    }

    next.targetLane = next.lane;

    // Slide initiation.
    if (input.slide && !next.airborne) {
      next.slideTimer = SLIDE_DURATION;
      next.events.push('slide');
    }

    // Jump initiation.
    if (input.jump && !next.airborne) {
      next.vy = JUMP_VELOCITY;
      next.airborne = true;
      next.jumping = true;
      next.events.push('jump');
    }

    // Vertical physics.
    if (next.airborne) {
      next.offset += next.vy * dt;
      next.vy -= GRAVITY * dt;

      if (next.offset <= 0) {
        next.offset = 0;
        next.vy = 0;
        next.airborne = false;
        next.jumping = false;
        next.events.push('land');
      }
    }

    next.slideTimer = Math.max(0, next.slideTimer - dt);
    next.sliding = !next.airborne && next.slideTimer > 0;

    // Forward movement.
    next.x = Math.min(endX, next.x + speedAt(next.x) * dt);
    next.speed = speedAt(next.x);

    if (next.x >= endX) {
      next.x = endX;
      next.speed = MAX_SPEED;
      next.status = 'finished';
      next.events.push('finish');
    }

    // Collision detection and invulnerability.
    next.invulnerable = Math.max(0, next.invulnerable - dt);

    if (next.invulnerable === 0) {
      let hit = false;

      for (const row of next.rows) {
        if (Math.abs(row.x - next.x) > OBSTACLE_DEPTH) {
          continue;
        }

        for (const obstacle of row.obstacles) {
          if (collides(next, {
            ...obstacle,
            x: row.x
          })) {
            hit = true;
            break;
          }
        }

        if (hit) break;
      }

      if (hit) {
        next.hits++;
        next.lives--;
        next.invulnerable = INVULNERABLE;
        next.events.push('hit');

        if (next.lives <= 0) {
          next.status = 'crashed';
          next.events.push('crash');
        }
      }
    }

    // Coin collection.
    for (const row of next.rows) {
      for (const coin of row.coins) {
        if (
          coin.lane === next.lane &&
          Math.abs(coin.x - next.x) <= COIN_RADIUS &&
          !next.coinsCollected.includes(coin.id)
        ) {
          next.coinsCollected.push(coin.id);
          next.coins++;
          next.score += COIN_SCORE;
          next.events.push('pickup');
        }
      }
    }

    // Advance past rows that can no longer be interacted with.
    while (next.rowIndex < next.rows.length) {
      const row = next.rows[next.rowIndex];

      if (next.x <= row.x + OBSTACLE_DEPTH) break;

      const remainingCoins = row.coins.some(
        coin =>
          !next.coinsCollected.includes(coin.id) &&
          next.x <= coin.x + COIN_RADIUS
      );

      if (remainingCoins) break;

      next.rowIndex++;
    }

    return next;
  }

  const api = {
    LANE_COUNT,
    LANE_WIDTH,
    START_LANE,

    get END_X() {
      return getPathModel().end;
    },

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
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (typeof window !== 'undefined') {
    window.R3D = window.R3D || {};
    window.R3D.Core = api;
  }
})();
