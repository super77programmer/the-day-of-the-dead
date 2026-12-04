import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const model = (await import('../pathmodel.js')).default;
globalThis.PathModel = model;

const coreUrl = new URL('../src/core.js', import.meta.url);
assert.ok(
  existsSync(fileURLToPath(coreUrl)),
  'src/core.js is missing; Runner Core must implement tests/API.md before these tests can run'
);
const Core = require(fileURLToPath(coreUrl));

const near = (actual, expected, eps = 1e-9, label = '') =>
  assert.ok(Math.abs(actual - expected) <= eps, `${label}${actual} != ${expected} (+/- ${eps})`);
const dt = 1 / 120;
const emptyRows = Object.freeze([]);
const run = (state, steps, input = {}, stepDt = dt) => {
  for (let i = 0; i < steps; i++) state = Core.step(state, typeof input === 'function' ? input(i, state) : input, stepDt);
  return state;
};

test('exports the API names, constants and obstacle table from tests/API.md', () => {
  const names = ['clampLane', 'laneOffset', 'heightAt', 'xForDistance', 'speedAt', 'coinPosition',
    'collides', 'generateRows', 'createGame', 'step'];
  for (const name of names) assert.equal(typeof Core[name], 'function', `missing Core.${name}`);
  assert.equal(Core.LANE_COUNT, 3);
  assert.equal(Core.LANE_WIDTH, 2.2);
  assert.equal(Core.START_LANE, 1);
  assert.equal(Core.END_X, model.end);
  assert.equal(Core.BASE_SPEED, 4);
  assert.equal(Core.MAX_SPEED, 8);
  assert.equal(Core.GRAVITY, 30);
  assert.equal(Core.JUMP_VELOCITY, 9);
  near(Core.JUMP_DURATION, 0.6);
  near(Core.JUMP_HEIGHT, 1.35);
  assert.equal(Core.SLIDE_DURATION, 0.6);
  assert.equal(Core.MAX_LIVES, 3);
  assert.equal(Core.COIN_SCORE, 10);
  assert.equal(Core.COIN_RADIUS, 0.6);
  assert.equal(Core.OBSTACLE_DEPTH, 0.5);
  assert.equal(Core.INVULNERABLE, 1);
  assert.equal(Core.BARRIER_HEIGHT, 0.8);
  assert.deepEqual(Object.keys(Core.OBSTACLE_TYPES).sort(), ['banner', 'barrier', 'cart', 'train']);
  assert.equal(Core.OBSTACLE_TYPES.train.blocksLane, true);
  assert.equal(Core.OBSTACLE_TYPES.cart.blocksLane, true);
  assert.equal(Core.OBSTACLE_TYPES.banner.slidePass, true);
  assert.equal(Core.OBSTACLE_TYPES.barrier.jumpable, true);
});

test('lane changes clamp to 0..2 and lane offsets are -2.2, 0, +2.2', () => {
  assert.equal(Core.clampLane(-9), 0);
  assert.equal(Core.clampLane(0), 0);
  assert.equal(Core.clampLane(1), 1);
  assert.equal(Core.clampLane(2), 2);
  assert.equal(Core.clampLane(9), 2);
  assert.equal(Core.clampLane(1.4), 1);
  assert.equal(Core.laneOffset(0), -2.2);
  assert.equal(Core.laneOffset(1), 0);
  assert.equal(Core.laneOffset(2), 2.2);
  assert.equal(Core.laneOffset(99), 2.2);

  let g = Core.createGame({ rows: emptyRows });
  assert.equal(g.lane, Core.START_LANE);
  g = Core.step(g, { left: true }, dt);
  assert.equal(g.lane, 0);
  g = Core.step(g, { left: true }, dt);
  assert.equal(g.lane, 0, 'cannot move left of lane 0');
  g = Core.step(g, { right: true }, dt);
  assert.equal(g.lane, 1);
  g = Core.step(g, { right: true }, dt);
  assert.equal(g.lane, 2);
  g = Core.step(g, { right: true }, dt);
  assert.equal(g.lane, 2, 'cannot move right of lane 2');
  const before = g.lane;
  g = Core.step(g, { left: true, right: true }, dt);
  assert.equal(g.lane, before, 'opposite directions cancel');
  assert.equal(Core.clampLane(g.lane), g.lane);
});

test('forward distance maps to x, height follows PathModel.f, and the run finishes at END_X', () => {
  assert.equal(Core.xForDistance(-5), 0);
  assert.equal(Core.xForDistance(0), 0);
  assert.equal(Core.xForDistance(12), 12);
  assert.equal(Core.xForDistance(999), Core.END_X);
  for (let i = 0; i <= 96; i++) {
    const x = i * Core.END_X / 96;
    near(Core.heightAt(x), model.f(x), 1e-12, `heightAt(${x}) `);
  }
  assert.ok(Core.xForDistance(3) === 3);

  assert.equal(Core.speedAt(0), Core.BASE_SPEED);
  assert.equal(Core.speedAt(Core.END_X), Core.MAX_SPEED);
  let previous = -Infinity;
  for (let i = 0; i <= 24; i++) {
    const speed = Core.speedAt(i);
    assert.ok(speed >= previous, 'speed ramp is monotonic');
    previous = speed;
  }

  let g = Core.createGame({ rows: emptyRows });
  let lastX = g.x;
  let steps = 0;
  while (g.status === 'running' && steps++ < 5000) {
    g = Core.step(g, {}, dt);
    assert.ok(g.x >= lastX, 'x never moves backwards');
    assert.ok(g.x <= Core.END_X, 'x never passes the altar');
    lastX = g.x;
  }
  assert.equal(g.x, Core.END_X);
  assert.equal(g.status, 'finished');
  assert.ok(g.events.includes('finish'));
  assert.equal(g.speed, Core.MAX_SPEED);
  const frozen = Core.step(g, { right: true, jump: true }, dt);
  assert.equal(frozen.x, Core.END_X, 'a finished run does not move again');
});

test('jump rises above the road, peaks near JUMP_HEIGHT, lands in JUMP_DURATION and forbids double jumps', () => {
  let g = Core.step(Core.createGame({ rows: emptyRows }), { jump: true }, dt);
  assert.equal(g.airborne, true);
  assert.equal(g.jumping, true);
  assert.ok(g.offset > 0);
  assert.ok(g.events.includes('jump'));
  assert.ok(g.vy > 0);
  let peak = g.offset;
  let elapsed = 0;
  let midAir = false;
  while (g.airborne && elapsed < 2) {
    if (!midAir && g.airborne) {
      const vyBefore = g.vy;
      const again = Core.step(g, { jump: true }, dt);
      assert.ok(again.vy < vyBefore + 1e-9, 'pressing jump in the air does not add velocity');
      midAir = true;
      g = again;
    } else {
      g = Core.step(g, {}, dt);
    }
    elapsed += dt;
    peak = Math.max(peak, g.offset);
    assert.ok(g.offset >= 0, 'offset never dips below the road while airborne');
  }
  near(peak, Core.JUMP_HEIGHT, 0.15, 'jump peak ');
  near(elapsed + dt, Core.JUMP_DURATION, 0.12, 'airtime ');
  assert.equal(g.offset, 0);
  assert.equal(g.airborne, false);
  assert.equal(g.jumping, false);

  const grounded = run(Core.createGame({ rows: emptyRows }), 200, {});
  assert.equal(grounded.offset, 0);
  assert.equal(grounded.airborne, false);
});

test('slide starts on the ground, lasts about SLIDE_DURATION and then releases', () => {
  let g = Core.step(Core.createGame({ rows: emptyRows }), { slide: true }, dt);
  assert.equal(g.sliding, true);
  assert.ok(g.slideTimer > 0);
  assert.ok(g.events.includes('slide'));
  g = run(g, Math.floor(0.55 / dt), {});
  assert.equal(g.sliding, true, 'still sliding at 0.55 s');
  g = run(g, Math.ceil(0.10 / dt), {});
  assert.equal(g.sliding, false, 'slide finished after 0.65 s');
  assert.equal(g.slideTimer, 0);

  let air = Core.step(Core.createGame({ rows: emptyRows }), { jump: true }, dt);
  air = Core.step(air, { slide: true }, dt);
  assert.equal(air.sliding, false, 'cannot slide while airborne');
  assert.equal(air.airborne, true);
});

test('collision rules are per obstacle type: jump barriers, slide banners, trains/carts always block', () => {
  const at = (lane, type, extra = {}) => ({ lane, type, x: 2, ...extra });
  const player = (extra = {}) => ({ lane: 1, x: 2, offset: 0, sliding: false, ...extra });

  assert.equal(Core.collides(player(), at(1, 'barrier')), true, 'grounded hits a barrier');
  assert.equal(Core.collides(player({ offset: Core.BARRIER_HEIGHT + 0.01 }), at(1, 'barrier')), false, 'jump clears a barrier');
  assert.equal(Core.collides(player({ offset: Core.BARRIER_HEIGHT - 0.01 }), at(1, 'barrier')), true, 'low jump misses a barrier');
  assert.equal(Core.collides(player(), at(0, 'barrier')), false, 'other lane is safe');

  assert.equal(Core.collides(player(), at(1, 'banner')), true, 'standing hits a banner');
  assert.equal(Core.collides(player({ sliding: true }), at(1, 'banner')), false, 'sliding clears a banner');
  assert.equal(Core.collides(player({ offset: Core.JUMP_HEIGHT, sliding: false }), at(1, 'banner')), true, 'jumping does not clear a banner');

  for (const type of ['train', 'cart']) {
    assert.equal(Core.collides(player(), at(1, type)), true, `${type} blocks a grounded runner`);
    assert.equal(Core.collides(player({ offset: Core.JUMP_HEIGHT }), at(1, type)), true, `${type} cannot be jumped`);
    assert.equal(Core.collides(player({ sliding: true }), at(1, type)), true, `${type} cannot be slid under`);
    assert.equal(Core.collides(player(), at(2, type)), false, `${type} only blocks its own lane`);
  }

  assert.equal(Core.collides(player(), at(1, 'barrier', { x: 9 })), false, 'far away does not collide');
  assert.equal(Core.collides(player(), at(1, 'mystery')), false, 'unknown types are inert');
});

test('a train in the player lane costs exactly one life and a dodge avoids it', () => {
  const rows = [{ id: 0, x: 2, obstacles: [{ lane: 1, type: 'train' }], coins: [] }];
  let hit = Core.createGame({ rows });
  let steps = 0;
  while (hit.hits === 0 && steps++ < 500) hit = Core.step(hit, {}, dt);
  assert.equal(hit.hits, 1);
  assert.equal(hit.lives, Core.MAX_LIVES - 1);
  assert.ok(hit.invulnerable > 0);
  assert.ok(hit.events.includes('hit'));
  const livesAfterHit = hit.lives;
  hit = run(hit, 60, {});
  assert.equal(hit.lives, livesAfterHit, 'invulnerability prevents repeat hits in the same window');

  let dodge = Core.createGame({ rows });
  dodge = Core.step(dodge, { left: true }, dt);
  assert.equal(dodge.lane, 0);
  while (dodge.x < 2.6 && dodge.status === 'running') dodge = Core.step(dodge, {}, dt);
  assert.equal(dodge.hits, 0, 'changing lane avoids a train');
  assert.equal(dodge.lives, Core.MAX_LIVES);
});

test('the last life crashes the run with a crash event', () => {
  const rows = [{ id: 0, x: 2, obstacles: [{ lane: 1, type: 'train' }], coins: [] }];
  let g = Core.createGame({ rows, lives: 1 });
  let steps = 0;
  while (g.status === 'running' && steps++ < 500) g = Core.step(g, {}, dt);
  assert.equal(g.status, 'crashed');
  assert.equal(g.lives, 0);
  assert.equal(g.hits, 1);
  assert.ok(g.events.includes('hit'));
  assert.ok(g.events.includes('crash'));
  const after = Core.step(g, { right: true }, dt);
  assert.equal(after.x, g.x, 'crashed run stops moving');
});

test('coins are exactly on the PathModel curve for every piece, and are collected once', () => {
  const samples = [0.25, 0.5, 0.9];
  for (const piece of model.pieces) {
    for (const fraction of samples) {
      const x = piece.min + (piece.max - piece.min) * fraction;
      for (const lane of [0, 1, 2]) {
        const coin = Core.coinPosition(x, lane);
        assert.equal(coin.x, x);
        assert.equal(coin.lane, lane);
        assert.equal(coin.y, model.f(x), `coin y must equal f(${x}) exactly`);
      }
    }
  }
  assert.equal(Core.coinPosition(4, 0).y, model.f(4));
  assert.equal(Core.coinPosition(8, 2).y, model.f(8));

  const rows = Core.generateRows(11, { startX: 1, endX: Core.END_X, minGap: 2, maxGap: 3 });
  for (const row of rows) {
    for (const coin of row.coins) {
      assert.ok(coin.lane >= 0 && coin.lane <= 2);
      assert.equal(coin.y, model.f(coin.x), 'generated coin y must equal f(x) exactly');
    }
  }
  for (const piece of model.pieces) {
    const inside = rows.flatMap(row => row.coins)
      .some(coin => coin.x >= piece.min && (coin.x < piece.max || (piece.max === Core.END_X && coin.x === piece.max)));
    assert.ok(inside, `seeded coins reach piece ${piece.number} (${piece.min}..${piece.max})`);
  }

  const collectRows = [{ id: 0, x: 2, obstacles: [], coins: [{ id: 0, lane: 1, x: 2, y: model.f(2) }] }];
  let g = Core.createGame({ rows: collectRows });
  let pickupSeen = false;
  while (g.x < 2.4 && g.status === 'running') {
    g = Core.step(g, {}, dt);
    if (g.events.includes('pickup')) pickupSeen = true;
  }
  assert.equal(g.coins, 1);
  assert.equal(g.score, Core.COIN_SCORE);
  assert.deepEqual(g.coinsCollected, [0]);
  assert.ok(pickupSeen, 'a pickup event was emitted when the coin was taken');
  g = run(g, 120, {});
  assert.equal(g.coins, 1, 'the same coin is never collected twice');
  assert.equal(g.score, Core.COIN_SCORE);
});

test('seeded spawns are deterministic and never block all three lanes', () => {
  const a = Core.generateRows(123);
  const b = Core.generateRows(123);
  assert.deepEqual(a, b, 'same seed gives identical rows');
  assert.notDeepEqual(Core.generateRows(124), a, 'a different seed gives different rows');
  assert.deepEqual(Core.createGame({ seed: 7 }).rows, Core.createGame({ seed: 7 }).rows);

  for (let seed = 0; seed < 100; seed++) {
    const rows = Core.generateRows(seed, { startX: 1, endX: Core.END_X, minGap: 2, maxGap: 3 });
    assert.ok(rows.length > 0);
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i].x > rows[i - 1].x, `seed ${seed} rows increase`);
    for (const row of rows) {
      assert.ok(row.obstacles.length >= 1 && row.obstacles.length <= 2,
        `seed ${seed} row ${row.id} has 1-2 obstacles, never 3`);
      const lanes = row.obstacles.map(o => o.lane);
      assert.equal(new Set(lanes).size, lanes.length, `seed ${seed} row ${row.id} uses distinct lanes`);
      for (const lane of lanes) assert.ok(lane >= 0 && lane <= 2);
      const free = [0, 1, 2].filter(lane => !lanes.includes(lane));
      assert.ok(free.length >= 1, `seed ${seed} row ${row.id} must leave a free lane`);
      for (const obstacle of row.obstacles) {
        assert.ok(Object.hasOwn(Core.OBSTACLE_TYPES, obstacle.type), `seed ${seed} known type`);
      }
      for (const coin of row.coins) assert.equal(coin.y, model.f(coin.x));
    }
  }
});

test('stepping is pure and deterministic for a given seed and input sequence', () => {
  const make = () => Core.createGame({ seed: 42 });
  let a = make();
  let b = make();
  const inputAt = i => ({ left: i === 20, right: i === 50, jump: i === 80, slide: i === 150 });
  for (let i = 0; i < 240; i++) {
    const input = inputAt(i);
    const snapshot = { ...input };
    a = Core.step(a, input, dt);
    b = Core.step(b, input, dt);
    assert.deepEqual(input, snapshot, 'input is not mutated');
  }
  assert.deepEqual(a, b, 'identical seed + inputs -> identical state');
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, 'game state is plain JSON data');
});
