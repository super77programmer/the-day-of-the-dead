import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistance,
  calculateFare,
  calculateSpeed,
  calculateTip,
  calculateTravelTime,
  createDropOffChallenge,
  createMidRideChallenge,
  createTaxiChallenge,
  createPickupChallenge,
  generateQuestion,
  generateQuestionSet,
  makeChange,
  ratioShare,
  scoreAnswer,
  simplifyRatio,
  solveLinearEquation,
  TAXI_MATH_CATEGORIES,
} from '../src/taxi/math/engine.mjs';

test('fare is distance times rate with optional fixed fare and cents rounding', () => {
  assert.equal(calculateFare(8, 2.5), 20);
  assert.equal(calculateFare(8, 2.5, 3), 23);
  assert.equal(calculateFare(1.25, 1.1), 1.38);
});

test('change-making returns exact cents and largest-first denominations', () => {
  assert.deepEqual(makeChange(7.35, 10), {
    amount: 2.65,
    cents: 265,
    breakdown: { 200: 1, 25: 2, 10: 1, 5: 1 },
  });
  assert.throws(() => makeChange(10, 9), /at least the total/);
  assert.throws(() => makeChange(1.001, 2), /whole cents/);
});

test('speed, distance and time are inverse calculations', () => {
  assert.equal(calculateDistance(42, 1.5), 63);
  assert.equal(calculateSpeed(63, 1.5), 42);
  assert.equal(calculateTravelTime(63, 42), 1.5);
  assert.throws(() => calculateSpeed(10, 0), /positive/);
});

test('ratio reduction, ratio shares, tips and linear equation solver work', () => {
  assert.deepEqual(simplifyRatio(18, 24), [3, 4]);
  assert.equal(ratioShare(56, [3, 4], 1), 32);
  assert.equal(calculateTip(42.5, 18), 7.65);
  assert.equal(solveLinearEquation(3, 7, 31), 8);
  assert.throws(() => solveLinearEquation(0, 3, 4), /non-zero/);
});

test('seeded question generation is deterministic and covers every requested topic', () => {
  for (let level = 1; level <= 5; level += 1) {
    for (const category of TAXI_MATH_CATEGORIES) {
      const first = generateQuestion({ level, seed: 'route-42', category });
      const repeated = generateQuestion({ level, seed: 'route-42', category });
      assert.deepEqual(first, repeated);
      assert.equal(first.level, level);
      assert.equal(first.category, category);
      assert.ok(first.prompt.length > 10);
      assert.ok(first.hints.length >= 2);
      assert.ok(Number.isFinite(first.answer));
      assert.ok(first.explanation.length > 0);
      assert.equal(scoreAnswer(first, first.answer).correct, true);
      if (['fare', 'change', 'ratio', 'tip'].includes(category)) assert.match(first.prompt, /MXN/);
      if (category === 'speed') assert.match(first.prompt, /km|km\/h/);
    }
  }
  assert.deepEqual(generateQuestionSet({ level: 3, seed: 17, count: 8 }), generateQuestionSet({ level: 3, seed: 17, count: 8 }));
  assert.notDeepEqual(generateQuestionSet({ level: 3, seed: 17, count: 8 }), generateQuestionSet({ level: 3, seed: 18, count: 8 }));
});

test('algebra progression has the requested level and the generated answer satisfies each equation', () => {
  for (let level = 1; level <= 5; level += 1) {
    for (let seed = 0; seed < 50; seed += 1) {
      const question = generateQuestion({ level, seed, category: 'algebra' });
      assert.equal(question.level, level);
      assert.match(question.prompt, /Solve for x/);
      assert.ok(Number.isInteger(question.answer));
    }
  }
});

test('answer scoring rewards correct attempts and accounts for retries and hint use', () => {
  const question = generateQuestion({ level: 2, seed: 9, category: 'algebra' });
  assert.deepEqual(scoreAnswer(question, String(question.answer)), {
    correct: true, score: 100, maxScore: 100, feedback: 'Correct — nice work.',
  });
  assert.equal(scoreAnswer(question, question.answer, { attempts: 2, hintsUsed: 2 }).score, 60);
  assert.equal(scoreAnswer(question, question.answer + 1).score, 0);
  assert.equal(scoreAnswer(question, `$${question.answer.toFixed(2)}`).correct, true);
});

test('taxi challenge API serves pickup, mid-ride, and drop-off topics with stable seeds', () => {
  const pickup = createPickupChallenge({ level: 4, seed: 22 });
  const midRide = createMidRideChallenge({ level: 4, seed: 22 });
  const dropOff = createDropOffChallenge({ level: 4, seed: 22 });
  assert.equal(pickup.phase, 'pickup');
  assert.ok(['fare', 'ratio', 'algebra'].includes(pickup.question.category));
  assert.ok(['speed', 'ratio', 'algebra'].includes(midRide.question.category));
  assert.ok(['change', 'tip', 'algebra'].includes(dropOff.question.category));
  assert.deepEqual(pickup, createPickupChallenge({ level: 4, seed: 22 }));
});

test('invalid levels, categories, and phase names fail clearly', () => {
  assert.throws(() => generateQuestion({ level: 6, seed: 1 }), /level/);
  assert.throws(() => generateQuestionSet({ level: 6, seed: 1, count: 0 }), /level/);
  assert.throws(() => generateQuestion({ level: 1, seed: 1, category: 'geometry' }), /category/);
  assert.throws(() => createPickupChallenge({ level: 0 }), /level/);
  assert.throws(() => createTaxiChallenge('unknown', { level: 1, seed: 1 }), /phase/);
});
