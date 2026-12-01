/**
 * Node tests for the Driving Game maths model
 * Six functions, domains, joins, gate positions, answer checking, hints, state machine.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAPH_SEGMENTS,
  DOMAIN_GATES,
  EVAL_POINTS,
  JOIN_POINTS,
  createGameState,
  checkAnswer,
  getHint,
  processAction,
  resetState,
} from '../src/mathsdrive/model.mjs';

test('six functions follow the Task Sheet 2 path and joins are continuous', () => {
  // y=0.5x on [0,4]
  assert.equal(GRAPH_SEGMENTS[0].at(0), 0);
  assert.equal(GRAPH_SEGMENTS[0].at(4), 2);
  
  // y=-0.5(x-6)^2+4 on [4,8]
  assert.equal(GRAPH_SEGMENTS[1].at(4), 2);
  assert.equal(GRAPH_SEGMENTS[1].at(8), 2);
  
  // y=-0.25x+4 on [8,12]
  assert.equal(GRAPH_SEGMENTS[2].at(8), 2);
  assert.equal(GRAPH_SEGMENTS[2].at(12), 1);
  
  // y=-0.5(x-14)^2+3 on [12,16]
  assert.equal(GRAPH_SEGMENTS[3].at(12), 1);
  assert.equal(GRAPH_SEGMENTS[3].at(16), 1);
  
  // y=0.25x-3 on [16,20]
  assert.equal(GRAPH_SEGMENTS[4].at(16), 1);
  assert.equal(GRAPH_SEGMENTS[4].at(20), 2);
  
  // y=-0.5(x-22)^2+4 on [20,24]
  assert.equal(GRAPH_SEGMENTS[5].at(20), 2);
  assert.equal(GRAPH_SEGMENTS[5].at(24), 2);
  
  // Joins
  assert.equal(GRAPH_SEGMENTS[0].at(4), GRAPH_SEGMENTS[1].at(4), 'Join at x=4');
  assert.equal(GRAPH_SEGMENTS[1].at(8), GRAPH_SEGMENTS[2].at(8), 'Join at x=8');
  assert.equal(GRAPH_SEGMENTS[2].at(12), GRAPH_SEGMENTS[3].at(12), 'Join at x=12');
  assert.equal(GRAPH_SEGMENTS[3].at(16), GRAPH_SEGMENTS[4].at(16), 'Join at x=16');
  assert.equal(GRAPH_SEGMENTS[4].at(20), GRAPH_SEGMENTS[5].at(20), 'Join at x=20');
});

test('state machine initializes and tracks progress', () => {
  const state = createGameState();
  assert.equal(state.currentPiece, 1);
  assert.equal(state.completedCount, 0);
  assert.equal(state.hearts, 3);
  assert.equal(state.won, false);
});

test('checkAnswer validates domain gates, eval points, and joins', () => {
  // Correct gate for piece 1 at x=0, value=0
  const state1 = createGameState();
  assert.ok(checkAnswer(state1, 'gate', 0, 0));
  
  // Incorrect gate
  assert.ok(!checkAnswer(state1, 'gate', 0, 1));
  
  // Correct eval for piece 2 at x=6, value=4
  const state2 = createGameState();
  state2.currentPiece = 2;
  assert.ok(checkAnswer(state2, 'eval', 6, 4));
  
  // Correct join for piece 1 at x=4, value=2
  const state3 = createGameState();
  assert.ok(checkAnswer(state3, 'join', 4, 2));
});

test('processAction updates state and handles hints/retries', () => {
  const state = createGameState();
  
  // Correct gate
  const ok1 = processAction(state, 'gate', 0, 0);
  assert.ok(ok1);
  assert.equal(state.score, 100);
  assert.equal(state.lastAction, 'gate');
  
  // Incorrect gate (retry, heart loss)
  const ok2 = processAction(state, 'gate', 1, 99);
  assert.ok(!ok2);
  assert.equal(state.hearts, 2);
  
  // Correct join for piece 1 (completes piece)
  const state4 = createGameState();
  const ok3 = processAction(state4, 'join', 4, 2);
  assert.ok(ok3);
  assert.equal(state4.completedCount, 1);
  assert.equal(state4.currentPiece, 2);
});

test('getHint returns appropriate guidance', () => {
  assert.ok(getHint(1, 'gate').includes('domain endpoints'));
  assert.ok(getHint(2, 'eval').includes('read f(x)'));
  assert.ok(getHint(3, 'join').includes('checkpoint at the join'));
  assert.ok(getHint(4, null).includes('Drive the road'));
});

test('resetState clears progress', () => {
  const state = createGameState();
  state.score = 500;
  state.hearts = 1;
  state.currentPiece = 4;
  state.completedPieces = [1, 2, 3];
  state.won = true;
  
  resetState(state);
  
  assert.equal(state.score, 0);
  assert.equal(state.hearts, 3);
  assert.equal(state.currentPiece, 1);
  assert.equal(state.completedCount, 0);
  assert.equal(state.completedPieces.length, 0);
  assert.equal(state.won, false);
});
