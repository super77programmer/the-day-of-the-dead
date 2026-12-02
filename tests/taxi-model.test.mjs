import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from './helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const model = await import(await sourceURL(path.join(root, 'src/taxi/model.ts')));

/** Recompute a fare prompt with plain arithmetic (checks determinism AND truth). */
function evalPrompt(prompt) {
  const [a, op, b] = prompt.split(' ');
  if (op === '+') return Number(a) + Number(b);
  if (op === '-') return Number(a) - Number(b);
  return Number(a) * Number(b);
}

test('fare questions are deterministic, integer, and honest maths', () => {
  for (let id = 0; id < 24; id++) {
    const q = model.makeTaxiQuestion(id);
    assert.equal(q.id, id);
    assert.deepEqual(model.makeTaxiQuestion(id), q, `question ${id} is deterministic`);
    assert.match(q.prompt, /^\d{1,2} [+-x] \d{1,2}$/, 'prompt is school arithmetic in English symbols');
    assert.ok(Number.isInteger(q.answer), 'answers are integers');
    assert.equal(evalPrompt(q.prompt), q.answer, 'the answer matches the prompt');
    assert.ok(q.answer >= -90 && q.answer <= 810, 'answers fit in the keypad buffer');
  }
  // Subtraction can go negative so the minus key is real.
  assert.ok(Array.from({ length: 60 }, (_, i) => model.makeTaxiQuestion(i)).some((q) => q.answer < 0));
});

test('the keypad typing rules: digits, minus first only, buffer limits', () => {
  let r = model.applyAnswerKey('', '4');
  assert.deepEqual(r, { typed: '4', submit: false, applied: true });
  r = model.applyAnswerKey('4', '2');
  assert.equal(r.typed, '42');
  r = model.applyAnswerKey('42', 'backspace');
  assert.deepEqual(r, { typed: '4', submit: false, applied: true });
  r = model.applyAnswerKey('', 'backspace');
  assert.deepEqual(r, { typed: '', submit: false, applied: false });
  r = model.applyAnswerKey('4', 'clear');
  assert.equal(r.typed, '');
  r = model.applyAnswerKey('', '-');
  assert.equal(r.typed, '-', 'minus starts a negative answer');
  r = model.applyAnswerKey('-', '-');
  assert.equal(r.applied, false, 'minus only once');
  r = model.applyAnswerKey('4', '-');
  assert.equal(r.applied, false, 'minus only first');
  r = model.applyAnswerKey('999', '9');
  assert.equal(r.typed, '9999', 'a fourth character fits');
  r = model.applyAnswerKey('9999', '9');
  assert.equal(r.applied, false, 'buffer holds at most 4 characters');
  r = model.applyAnswerKey('-99', '9');
  assert.equal(r.typed, '-999', '4 characters including the minus fit');
  r = model.applyAnswerKey('-999', '9');
  assert.equal(r.applied, false, 'and no more');
  r = model.applyAnswerKey('', 'enter');
  assert.equal(r.submit, false, 'nothing to submit');
  r = model.applyAnswerKey('-', 'enter');
  assert.equal(r.submit, false, 'a lone minus is not an answer');
  r = model.applyAnswerKey('42', 'enter');
  assert.deepEqual(r, { typed: '42', submit: true, applied: true });
  r = model.applyAnswerKey('bogus', '3');
  assert.equal(r.typed, '3', 'garbage buffers reset cleanly');
});

test('keyboard keys map onto the same keypad (keyboard stays default)', () => {
  for (const d of '0123456789') assert.equal(model.taxiKeyFromKeyboard(d), d);
  assert.equal(model.taxiKeyFromKeyboard('-'), '-');
  assert.equal(model.taxiKeyFromKeyboard('_'), '-');
  assert.equal(model.taxiKeyFromKeyboard('Backspace'), 'backspace');
  assert.equal(model.taxiKeyFromKeyboard('Enter'), 'enter');
  assert.equal(model.taxiKeyFromKeyboard('Delete'), 'clear');
  assert.equal(model.taxiKeyFromKeyboard('Escape'), 'clear');
  assert.equal(model.taxiKeyFromKeyboard('a'), null);
  assert.equal(model.taxiKeyFromKeyboard('ArrowUp'), null);
  assert.equal(model.taxiKeyFromKeyboard(''), null);
});

test('gas accelerates, brake decelerates, drag bleeds speed, caps hold', () => {
  const state = model.createTaxiState();
  for (let i = 0; i < 10; i++) model.stepTaxi(state, 0.1, { gas: 1 });
  assert.ok(state.speed > 5, 'one second of gas builds real speed');
  assert.ok(state.distance > 2, 'distance integrates speed');

  const speeding = state.speed;
  for (let i = 0; i < 5; i++) model.stepTaxi(state, 0.1, { brake: 1 });
  assert.ok(state.speed < speeding - 4, 'brake slows the taxi');
  model.stepTaxi(state, 0.1, {});
  assert.ok(state.speed >= 0, 'speed never goes negative');

  const coast = model.createTaxiState();
  coast.speed = 20;
  model.stepTaxi(coast, 0.1, {});
  assert.ok(coast.speed < 20, 'rolling drag always bleeds speed');

  const capped = model.createTaxiState();
  capped.speed = model.TAXI_PHYSICS.maxSpeed + 5;
  model.stepTaxi(capped, 0.1, { gas: 1 });
  assert.ok(capped.speed <= model.TAXI_PHYSICS.maxSpeed, 'cruise cap holds');
  capped.speed = model.TAXI_PHYSICS.maxSpeed + 5;
  capped.boostTimer = 1;
  model.stepTaxi(capped, 0.1, { gas: 1 });
  assert.ok(capped.speed > model.TAXI_PHYSICS.maxSpeed, 'the marigold boost raises the cap');
  assert.ok(capped.speed <= model.TAXI_PHYSICS.boostMax);
});

test('the wheel steers across the road and the curb slows the taxi', () => {
  const state = model.createTaxiState();
  for (let i = 0; i < 20; i++) model.stepTaxi(state, 0.1, { gas: 1, steer: 1 });
  assert.ok(state.lateral > 0.05, 'steering right moves the taxi right');
  assert.ok(state.lateral <= model.TAXI_PHYSICS.curbLimit, 'the curb holds the road edge');

  const parked = model.createTaxiState();
  model.stepTaxi(parked, 0.1, { steer: 1 });
  assert.equal(parked.lateral, 0, 'a stopped taxi cannot drift');

  const offRoad = model.createTaxiState();
  offRoad.speed = 20;
  offRoad.lateral = model.TAXI_PHYSICS.roadHalfWidth + 0.2;
  const before = offRoad.speed;
  model.stepTaxi(offRoad, 0.1, {});
  const slow = model.createTaxiState();
  slow.speed = before;
  model.stepTaxi(slow, 0.1, {});
  assert.ok(offRoad.speed < slow.speed, 'touching the curb outside the road costs speed');
});

test('the horn honks once per press and checkpoints tick with distance', () => {
  const state = model.createTaxiState();
  model.stepTaxi(state, 0.1, { horn: true });
  model.stepTaxi(state, 0.1, { horn: true });
  model.stepTaxi(state, 0.1, { horn: false });
  model.stepTaxi(state, 0.1, { horn: true });
  assert.equal(state.honks, 2, 'holding the horn honks once, pressing again honks again');
  assert.equal(state.horn, true);

  state.distance = model.CHECKPOINT_METRES - 1;
  state.speed = 30;
  model.stepTaxi(state, 0.1, {});
  assert.equal(state.checkpoint, 1, 'checkpoint arches pass every CHECKPOINT_METRES');
});

test('answers are judged on the phone keypad: boost on correct, retry on wrong', () => {
  const state = model.createTaxiState(3);
  const answer = String(state.question.answer);
  for (const ch of answer) model.pressTaxiKey(state, ch === '-' ? '-' : ch);
  assert.equal(state.typed, answer);
  model.pressTaxiKey(state, 'enter');
  assert.equal(state.solved, 1, 'correct answer solves the fare');
  assert.equal(state.missed, 0);
  assert.ok(state.score >= 100, 'score grows');
  assert.ok(state.boostTimer > 0, 'marigold boost');
  assert.equal(state.typed, '');
  assert.notEqual(state.question.id, 3, 'the next fare is up');

  const prompt = state.question.prompt;
  const wrong = state.question.answer === 0 ? '1' : '0';
  model.pressTaxiKey(state, wrong);
  model.pressTaxiKey(state, 'enter');
  assert.equal(state.missed, 1, 'a wrong answer counts a miss');
  assert.equal(state.question.prompt, prompt, 'the same question stays for a retry');
  assert.equal(state.feedback, 'wrong');
});

test('the route completes after ROUTE_FARES correct fares', () => {
  const state = model.createTaxiState(11);
  assert.equal(state.routeDone, false);
  for (let fare = 0; fare < model.ROUTE_FARES; fare++) {
    const answer = String(state.question.answer);
    for (const ch of answer) model.pressTaxiKey(state, ch === '-' ? '-' : ch);
    model.pressTaxiKey(state, 'enter');
  }
  assert.equal(state.solved, model.ROUTE_FARES);
  assert.equal(state.routeDone, true, 'the ofrenda is reached');
});

test('keyboard and pad controls merge additively without silencing each other', () => {
  assert.deepEqual(model.mergeTaxiControls({ steer: 0.5, gas: 1 }, { steer: 0.5 }), { steer: 1, gas: 1, brake: 0, horn: false });
  assert.deepEqual(model.mergeTaxiControls({ steer: -1 }, { steer: -1 }), { steer: -1, gas: 0, brake: 0, horn: false });
  assert.deepEqual(model.mergeTaxiControls({ gas: 0.4 }, { gas: 0.8 }), { steer: 0, gas: 0.8, brake: 0, horn: false });
  assert.deepEqual(model.mergeTaxiControls({ brake: 0.6 }, { brake: 0.2 }), { steer: 0, gas: 0, brake: 0.6, horn: false });
  assert.deepEqual(model.mergeTaxiControls({}, { horn: true }), { steer: 0, gas: 0, brake: 0, horn: true });
  assert.deepEqual(model.mergeTaxiControls({ horn: true }, {}), { steer: 0, gas: 0, brake: 0, horn: true });
  assert.deepEqual(model.mergeTaxiControls({ steer: 2 }, { steer: 2 }), { steer: 1, gas: 0, brake: 0, horn: false });
});

test('the answer display marks the next digit', () => {
  assert.equal(model.formatAnswerForHud(''), '_');
  assert.equal(model.formatAnswerForHud('4'), '4_');
  assert.equal(model.formatAnswerForHud('-42'), '-42_');
  assert.equal(model.formatAnswerForHud('-421'), '-421');
  assert.equal(model.formatAnswerForHud('nope'), '_');
});
