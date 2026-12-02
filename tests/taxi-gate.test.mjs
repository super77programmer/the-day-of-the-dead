import test from 'node:test';
import assert from 'node:assert/strict';
import { answerTaxiGate, createTaxiGateState, isTaxiGateAnswerCorrect, observeTaxiCheckpoint, TAXI_GATE_QUESTIONS } from '../src/taxi/gate/model.mjs';

test('academic taxi checkpoints stop once and resume on a correct response', () => {
  const state = createTaxiGateState({ checkpoints: [10] });
  assert.equal(observeTaxiCheckpoint(state, 9), null);
  const gate = observeTaxiCheckpoint(state, 10);
  assert.equal(gate.checkpoint, 10);
  assert.equal(observeTaxiCheckpoint(state, 20), null);
  assert.deepEqual(answerTaxiGate(state, gate.question, 'y = -0.5x^2 + 8'), { correct: true, resumed: true, complete: true });
  assert.equal(observeTaxiCheckpoint(state, 20), null);
});

test('Free Play skips all gates; wrong answers leave the car stopped', () => {
  const free = createTaxiGateState({ mode: 'FREE_PLAY', checkpoints: [1] });
  assert.equal(observeTaxiCheckpoint(free, 100), null);
  const academic = createTaxiGateState({ checkpoints: [1] });
  const gate = observeTaxiCheckpoint(academic, 1);
  assert.deepEqual(answerTaxiGate(academic, gate.question, 'y=2x'), { correct: false, resumed: false, complete: false });
  assert.equal(academic.stopped, true);
});

test('parabola value challenge accepts numeric input', () => {
  assert.equal(isTaxiGateAnswerCorrect(TAXI_GATE_QUESTIONS[1], '6'), true);
});
