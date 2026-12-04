import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../pathmodel.js';

const { f, feel, stepTime, simulateJump, jumpStep, createGame, step, pieceInfo, pieces, followCamera } = model;
const near = (actual, expected, eps = 1e-9) => assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);
const none = Object.freeze([]);

function run(state, steps, input = {}, items = none) {
  for (let i = 0; i < steps; i++) state = step(state, typeof input === 'function' ? input(i, state) : input, stepTime, items);
  return state;
}

test('held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0', () => {
  const full = simulateJump(10);
  const short = simulateJump(0.06);
  near(full.peak, 1.3, 0.02);
  assert.ok(full.airtime > 0.4 && full.airtime < 0.6);
  assert.ok(short.peak < full.peak * 0.7 && short.airtime < full.airtime);
  const fall = jumpStep(1, 0, true, 0.01);
  const rise = jumpStep(1, 1, true, 0.01);
  assert.ok(1 - fall.offset > (1 + 0.01 - rise.offset) - 1e-12, 'falling gravity is stronger than rising gravity');
});

test('grounded hero stays exactly on f(x) and a jump returns exactly to f(x)', () => {
  let s = createGame();
  for (let i = 0; i < 300; i++) {
    s = step(s, { jumpPressed: i === 20, jumpHeld: i >= 20 && i < 60 }, stepTime, none);
    if (!s.airborne) assert.equal(s.offset, 0);
    assert.ok(s.offset >= 0);
  }
  assert.equal(s.airborne, false);
  near(f(s.x) + s.offset, f(s.x));
});

test('jump buffering: a press up to about 110 ms before landing still jumps on landing', () => {
  const falling = { ...createGame(), x: 1, airborne: true, jumping: true, cut: true, offset: 0.3, vy: -4 };
  let s = step(falling, { jumpPressed: true, jumpHeld: true }, stepTime, none);
  let fired = false;
  for (let i = 0; i < 30 && !fired; i++) {
    s = step(s, { jumpHeld: true }, stepTime, none);
    fired = s.events.includes('jump');
  }
  assert.ok(fired, 'buffered jump fired after landing');
  const stale = { ...createGame(), buffer: feel.buffer + 0.02 };
  assert.equal(step(stale, {}, stepTime, none).airborne, false);
  const early = { ...falling, offset: 1.2, vy: 0 };
  let e = step(early, { jumpPressed: true }, stepTime, none);
  for (let i = 0; i < 60 && e.airborne; i++) e = step(e, {}, stepTime, none);
  e = run(e, 3);
  assert.equal(e.airborne, false, 'a press long before landing is dropped');
});

test('coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed', () => {
  const base = { ...createGame(), x: 1, airborne: true, jumping: false, offset: 0.2, vy: 1 };
  const ok = step({ ...base, sinceGround: feel.coyote - 0.01 }, { jumpPressed: true }, stepTime, none);
  assert.ok(ok.vy > feel.jumpVelocity * 0.8);
  const late = step({ ...base, sinceGround: feel.coyote + 0.01 }, { jumpPressed: true }, stepTime, none);
  assert.ok(late.vy < 1);
  const jumping = step({ ...base, jumping: true, sinceGround: 0 }, { jumpPressed: true }, stepTime, none);
  assert.ok(jumping.vy < 1, 'no double jump');
});

test('every jump lands by the end of its piece and the join stays on f', () => {
  for (const speed of [3.5, 4, 4.5]) {
    for (const start of [3.3, 3.45, 3.5]) {
      let s = { ...createGame({ runSpeed: speed }), x: start };
      s = step(s, { jumpPressed: true, jumpHeld: true }, stepTime, none);
      while (s.x < 4) {
        s = step(s, { jumpHeld: true }, stepTime, none);
        if (s.x === 4) { assert.equal(s.offset, 0); assert.equal(s.airborne, false); }
      }
    }
  }
  const blocked = step({ ...createGame(), x: 3.9 }, { jumpPressed: true }, stepTime, none);
  assert.equal(blocked.airborne, false);
});

test('landing creates a short squash and emits jump and land events', () => {
  let s = createGame();
  const events = [];
  for (let i = 0; i < 120; i++) {
    s = step(s, { jumpPressed: i === 0, jumpHeld: i < 30 }, stepTime, none);
    events.push(...s.events);
    if (s.events.includes('land')) near(s.squash, feel.squash);
  }
  assert.deepEqual(events.filter(e => e === 'jump' || e === 'land'), ['jump', 'land']);
});

test('piece info reports slope for lines and a for parabolas', () => {
  assert.deepEqual(pieces.map(p => pieceInfo(p).value), [0.5, -0.5, -0.25, -0.5, 0.25, -0.5]);
  assert.deepEqual(pieces.map(p => pieceInfo(p).label), ['slope', 'a', 'slope', 'a', 'slope', 'a']);
});

test('camera follow is smooth and converges on the target', () => {
  const c = followCamera(0, 10, 1 / 60);
  assert.ok(c > 0 && c < 10);
  near(followCamera(0, 10, 10), 10, 1e-6);
});

const { buildCourse, course, courseRules, courseTypes, obstacleCollision, end } = model;
const joins = [4, 8, 12, 16, 20];

function bot(speed, items, lead = 0.8) {
  let s = createGame({ runSpeed: speed });
  let holding = false;
  for (let i = 0; i < 20000 && !s.finished; i++) {
    const next = items.find(o => o.x + o.width / 2 + 0.1 > s.x);
    let jumpPressed = false;
    let slidePressed = false;
    if (next) {
      const d = next.x - s.x;
      if (next.type !== 'banner' && !s.airborne && d < lead * speed / 4 && d > 0.2) { jumpPressed = true; holding = true; }
      if (next.type === 'banner' && d < 0.6 && !s.sliding) slidePressed = true;
    }
    if (!s.airborne && !jumpPressed) holding = false;
    s = step(s, { jumpPressed, jumpHeld: jumpPressed || holding, slidePressed }, stepTime, items);
  }
  return s;
}

test('slide lasts about 0.6 s and lowers the body under a banner', () => {
  let s = step(createGame(), { slidePressed: true }, stepTime, none);
  assert.ok(s.sliding);
  s = run(s, Math.round(0.55 / stepTime));
  assert.ok(s.sliding);
  s = run(s, Math.round(0.1 / stepTime));
  assert.equal(s.sliding, false);
  const banner = course.find(o => o.type === 'banner');
  assert.equal(obstacleCollision(banner.x, 0, true, banner), false);
  assert.equal(obstacleCollision(banner.x, 0, false, banner), true);
  for (let h = 0; h <= 1.4; h += 0.05) assert.equal(obstacleCollision(banner.x, h, false, banner), true, 'banners cannot be jumped');
  const air = step({ ...createGame(), x: 1, airborne: true, jumping: true, offset: 1, vy: 2 }, { slidePressed: true }, stepTime, none);
  assert.ok(air.vy < -feel.fastFall + 1, 'down in the air fast-falls');
});

test('seeded course mixes banners and hurdles, deterministic, clear of joins and the altar', () => {
  assert.deepEqual(buildCourse(2024), course);
  assert.notDeepEqual(buildCourse(7), course);
  for (let seed = 0; seed < 300; seed++) {
    const items = buildCourse(seed);
    assert.ok(items.filter(o => o.type === 'banner').length >= 2, `seed ${seed} banners`);
    assert.ok(items.filter(o => o.type !== 'banner').length >= 3, `seed ${seed} hurdles`);
    for (const [i, o] of items.entries()) {
      assert.equal(o.id, i);
      near(o.y, f(o.x));
      assert.ok(o.x - o.width / 2 > 0);
      assert.ok(o.x + o.width / 2 <= end - courseRules.altarClear, 'not in the last 1.5 units');
      for (const j of joins) assert.ok(Math.abs(o.x - j) > o.width / 2 + 0.3, `seed ${seed} near join ${j}`);
      if (i) assert.ok(o.x - items[i - 1].x >= courseRules.minGap - 1e-9, 'spacing at least 2.2');
    }
  }
});

test('a scripted player clears 300 seeded courses at every pace without a hit', () => {
  for (let seed = 0; seed < 300; seed++) {
    for (const speed of [3.5, 4, 4.5]) {
      const s = bot(speed, buildCourse(seed));
      assert.equal(s.finished, true);
      assert.equal(s.hits, 0, `seed ${seed} speed ${speed}`);
      assert.equal(s.collected.length, 23);
    }
  }
  const idle = run(createGame(), 3000, {}, course);
  assert.ok(idle.hits > 0, 'doing nothing gets hit');
});

test('three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable', () => {
  assert.deepEqual(Object.keys(courseTypes).filter(k => courseTypes[k].ground), ['candles', 'sugarSkull', 'crate']);
  const seen = new Set();
  for (let seed = 0; seed < 50; seed++) for (const o of buildCourse(seed)) seen.add(o.type);
  assert.deepEqual([...seen].sort(), ['banner', 'candles', 'crate', 'sugarSkull']);
  const crate = { id: 0, type: 'crate', x: 2, y: f(2), ...courseTypes.crate };
  assert.equal(obstacleCollision(2, 0, false, crate), true);
  assert.equal(obstacleCollision(2, crate.height + 0.01, false, crate), false);
  assert.equal(obstacleCollision(2 + crate.width / 2 + 0.09, 0, false, crate), false);
  let s = { ...createGame(), x: 1.5 };
  let hits = 0;
  for (let i = 0; i < Math.round(feel.invulnerable / stepTime) - 2; i++) {
    s = step(s, {}, stepTime, [crate]);
    hits += s.events.filter(e => e === 'hit').length;
    if (hits) assert.ok(s.invulnerable > 0 || s.x > 2.3);
  }
  assert.equal(hits, 1);
  assert.equal(s.lives, 2);
  const last = step({ ...createGame(), x: 1.9, lives: 1, collected: [1] }, {}, stepTime, [crate]);
  assert.deepEqual([last.lives, last.x, last.restarts, last.offset], [3, 0, 1, 0]);
  assert.deepEqual(last.collected, [1]);
  assert.ok(last.events.includes('restart') && last.invulnerable > 0);
});
