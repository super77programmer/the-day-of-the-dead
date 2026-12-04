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
