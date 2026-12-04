import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../pathmodel.js';

const { pieces, f, pieceAt, ownsX, playerHeight, marigolds, obstacles, placeObstacles,
  jumpOffset, jumpDuration, jumpPeak, createRun, advance, obstacleCollision, takeHit, stepTime } = model;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const expectedPieces = [
  ['y = 0.5x', 'line', undefined, x => 0.5 * x],
  ['y = -0.5(x - 6)² + 4', 'parabola', -0.5, x => -0.5 * (x - 6) ** 2 + 4],
  ['y = -0.25x + 4', 'line', undefined, x => -0.25 * x + 4],
  ['y = -0.5(x - 14)² + 3', 'parabola', -0.5, x => -0.5 * (x - 14) ** 2 + 3],
  ['y = 0.25x - 3', 'line', undefined, x => 0.25 * x - 3],
  ['y = -0.5(x - 22)² + 4', 'parabola', -0.5, x => -0.5 * (x - 22) ** 2 + 4]
];

for (const [i, [equation, type, a, expectedF]] of expectedPieces.entries()) {
  test(`piece ${i + 1}: equation, domain, type and coefficient`, () => {
    assert.equal(pieces.length, 6);
    const piece = pieces[i];
    assert.deepEqual([piece.number, piece.min, piece.max, piece.equation, piece.type, piece.a],
      [i + 1, i * 4, i * 4 + 4, equation, type, a]);
    for (let sample = 0; sample <= 32; sample++) {
      const x = piece.min + sample / 8;
      near(piece.f(x), expectedF(x));
      near(f(x), expectedF(x));
    }
  });
}

test('endpoints and all five joins have the specified heights and are continuous', () => {
  near(f(0), 0);
  near(f(24), 2);
  [2, 2, 1, 1, 2].forEach((y, i) => {
    const x = 4 * (i + 1);
    near(pieces[i].f(x), pieces[i + 1].f(x));
    near(f(x), y);
  });
});

test('parabola vertices are maxima and vertex plus one point gives a = -0.5', () => {
  for (const [i, vx, vy] of [[1, 6, 4], [3, 14, 3], [5, 22, 4]]) {
    const piece = pieces[i];
    assert.deepEqual(piece.vertex, [vx, vy]);
    near(f(vx), vy);
    assert.ok(f(vx - 1) < vy && f(vx + 1) < vy);
    near(f(vx - 1), f(vx + 1));
    near((f(piece.min) - vy) / (piece.min - vx) ** 2, -0.5);
  }
});

test('grounded player height equals f at 200 evenly spaced samples', () => {
  for (let i = 0; i < 200; i++) {
    const x = i * 24 / 199;
    near(playerHeight(x), f(x));
  }
});

test('each boundary has exactly one lookup owner, including the finish', () => {
  for (let x = 0; x <= 24; x += 4) {
    const owners = pieces.filter(piece => ownsX(piece, x));
    assert.equal(owners.length, 1);
    assert.equal(pieceAt(x), owners[0]);
    assert.equal(owners[0].number, Math.min(6, x / 4 + 1));
  }
  assert.equal(pieceAt(-0.01), undefined);
  assert.equal(pieceAt(24.01), undefined);
});

test('marigolds float above every integer from 1 through 23', () => {
  assert.ok(marigolds.length >= 23);
  for (let x = 1; x <= 23; x++) assert.ok(marigolds.some(flower => flower.x === x));
  for (const { x, y } of marigolds) assert.ok(y > f(x));
});

test('seeded obstacles are anchored to the curve and clear of joins and the altar', () => {
  assert.deepEqual(placeObstacles(102), obstacles);
  assert.notDeepEqual(placeObstacles(103), obstacles);
  for (const seed of [0, 1, 102, 103, 4294967295]) {
    const placed = placeObstacles(seed);
    assert.ok(placed.filter(item => !item.bottom).length >= 12);
    assert.equal(new Set(placed.map(item => item.id)).size, placed.length);
    for (const item of placed) {
      assert.ok(item.x - item.width / 2 > 0 && item.x + item.width / 2 <= 22.5);
      assert.ok([4, 8, 12, 16, 20].every(join => Math.abs(item.x - join) > item.width / 2));
      near(item.y, f(item.x));
    }
  }
});

test('jump arc peaks halfway through and lands back on f', () => {
  near(jumpOffset(0), 0);
  near(jumpOffset(jumpDuration / 2), jumpPeak);
  assert.ok(jumpOffset(jumpDuration / 4) < jumpPeak);
  near(jumpOffset(jumpDuration / 4), jumpOffset(3 * jumpDuration / 4));
  let run = advance(createRun(), { jump: true });
  assert.ok(run.offset > 0);
  for (let i = 1; i < Math.ceil(jumpDuration / stepTime); i++) run = advance(run);
  near(playerHeight(run.x, run.offset), f(run.x));
  near(jumpOffset(jumpDuration), 0);
});

test('a jump next to a join lands before the next piece can be traversed airborne', () => {
  let run = { ...createRun(), x: 3.4 };
  run = advance(run, { jump: true });
  assert.ok(run.offset > 0);
  while (run.x < 4) run = advance(run);
  assert.equal(run.x, 4);
  assert.equal(run.jump, null);
  near(playerHeight(run.x, run.offset), f(run.x));
  const fast = advance({ ...createRun({ runSpeed: 5 }), x: 3.43 }, { jump: true });
  assert.ok(fast.offset > 0);
  near(advance(fast, {}, 0.12).offset, 0);
});

test('pure collision checks distance, ground clearance and sliding under banners', () => {
  const ground = obstacles.find(item => !item.bottom);
  const banner = obstacles.find(item => item.bottom);
  assert.equal(obstacleCollision(ground.x, 0, false, ground), true);
  assert.equal(obstacleCollision(ground.x, ground.height + 0.01, false, ground), false);
  assert.equal(obstacleCollision(ground.x + 1, 0, false, ground), false);
  assert.equal(obstacleCollision(banner.x, 0, false, banner), true);
  assert.equal(obstacleCollision(banner.x, 0, true, banner), false);
});

test('lives drain once per collision, then refill at the current piece without losing flowers', () => {
  const start = { ...createRun(), x: 10, collected: [1, 2] };
  const [one, two, three] = obstacles;
  const hit = takeHit(start, one);
  assert.equal(start.lives, 3);
  assert.equal(hit.lives, 2);
  assert.ok(hit.stumble > 0);
  assert.equal(takeHit(hit, two), hit);
  const recovered = { ...hit, stumble: 0 };
  assert.equal(takeHit(recovered, one), recovered);
  const last = takeHit(recovered, two);
  assert.equal(last.lives, 1);
  const restart = takeHit({ ...last, stumble: 0 }, three);
  assert.equal(restart.lives, 3);
  assert.equal(restart.x, 8);
  assert.equal(restart.restarts, 1);
  assert.equal(restart.offset, 0);
  assert.deepEqual(restart.hit, []);
  assert.deepEqual(restart.collected, [1, 2]);
});

test('runner advances automatically and trace follows the ground to the altar in 25 seconds', () => {
  let runner = createRun();
  for (let i = 0; i < 60; i++) runner = advance(runner);
  assert.ok(runner.x > 1 && runner.x <= 2);
  assert.ok(runner.collected.includes(1));
  assert.equal(runner.lives, 2);
  let trace = createRun({ mode: 'trace' });
  assert.equal(takeHit(trace, obstacles[0]), trace);
  for (let i = 0; i < 25 / stepTime; i++) {
    trace = advance(trace, { jump: true, slide: true });
    near(playerHeight(trace.x, trace.offset), f(trace.x));
  }
  assert.equal(trace.x, 24);
  assert.equal(trace.lives, 3);
  assert.equal(trace.finished, true);
});

test('timed jumps and slides clear the full default course with every life and flower', () => {
  const launchSteps = [[10, 64], [26, 80], [10, 64], [10, 64], [26, 80], [2, 56]];
  let run = createRun();
  for (const piece of pieces) {
    const banner = obstacles.find(item => item.bottom && ownsX(piece, item.x));
    for (let i = 0; i < 120; i++) {
      const jump = launchSteps[piece.number - 1].includes(i);
      const slide = Boolean(banner && run.x < banner.x + banner.width / 2 + 0.08);
      run = advance(run, { jump, slide });
    }
    near(run.x, piece.max);
    assert.equal(run.lives, 3);
  }
  assert.equal(run.finished, true);
  assert.equal(run.restarts, 0);
  assert.deepEqual(run.collected, marigolds.map(flower => flower.x));
});
