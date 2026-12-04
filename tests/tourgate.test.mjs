import assert from 'node:assert/strict';
import test from 'node:test';
import {createTourGate} from '../src/tourgate.mjs';

function setup(requiresGame = false) {
  let time = 100;
  const gate = createTourGate({requiresGame, now: () => time});
  return {gate, advance: ms => { time += ms; return gate.tick(); }};
}

const finish = {reachedFinish:true, completedPieces:[1, 2, 3, 4, 5, 6]};

test('arrival and narration end enable manual Continue, once', () => {
  const {gate, advance} = setup();
  assert.equal(gate.state, 'ARRIVED');
  assert.equal(gate.continue(), false);
  assert.equal(gate.startNarration(), true);
  assert.equal(gate.state, 'LISTENING');
  assert.equal(gate.startNarration(), false);
  assert.equal(gate.continue(), false);
  assert.equal(gate.endNarration(), true);
  assert.equal(gate.canContinue, true);
  assert.equal(advance(1_000_000), 'READY');
  assert.equal(gate.continue(), true);
  assert.equal(gate.state, 'DONE');
  assert.equal(gate.canContinue, false);
  assert.equal(gate.continue(), false);
  assert.equal(gate.startNarration(), false);
  assert.equal(gate.endNarration(), false);
  assert.equal(advance(1_000_000), 'DONE');
});

test('missing or never-ending narration cannot block past 12 seconds after arrival', () => {
  for (const started of [false, true]) {
    for (const requiresGame of [false, true]) {
      const {gate, advance} = setup(requiresGame);
      assert.equal(advance(5_000), 'ARRIVED');
      if (started) assert.equal(gate.startNarration(), true);
      assert.equal(advance(6_999), started ? 'LISTENING' : 'ARRIVED');
      assert.equal(advance(1), requiresGame ? 'GATED' : 'READY');
      assert.equal(gate.endNarration(), false);
    }
  }
});

test('manual Skip passes narration but does not bypass the maths game', () => {
  for (const requiresGame of [false, true]) {
    const {gate} = setup(requiresGame);
    gate.startNarration();
    assert.equal(gate.skipNarration(), true);
    assert.equal(gate.skipNarration(), false);
    assert.equal(gate.state, requiresGame ? 'GATED' : 'READY');
    assert.equal(gate.continue(), !requiresGame);
  }
});

test('a gated stop requires an active game, the finish and all six distinct pieces', () => {
  const {gate} = setup(true);
  assert.equal(gate.startGame(), false);
  assert.equal(gate.endNarration(), true);
  assert.equal(gate.state, 'GATED');
  assert.equal(gate.finishGame(finish), false);
  assert.equal(gate.startGame(), true);
  assert.equal(gate.startGame(), false);
  assert.equal(gate.finishGame({...finish, reachedFinish:false}), false);
  assert.equal(gate.finishGame({...finish, completedPieces:[1, 2, 3, 4, 5, 5]}), false);
  assert.equal(gate.continue(), false);
  assert.equal(gate.closeGame(), true);
  assert.equal(gate.finishGame(finish), false);
  assert.equal(gate.startGame(), true);
  assert.equal(gate.finishGame(finish), true);
  assert.equal(gate.state, 'READY');
  assert.equal(gate.finishGame(finish), false);
  assert.equal(gate.continue(), true);
});

test('the third failed attempt offers the solution across game closes', () => {
  const {gate} = setup(true);
  gate.endNarration();
  assert.equal(gate.failAttempt(), false);
  assert.equal(gate.watchSolution(), false);
  gate.startGame();
  assert.equal(gate.failAttempt(), true);
  assert.equal(gate.failAttempt(), true);
  assert.equal(gate.canWatchSolution, false);
  gate.closeGame();
  gate.startGame();
  assert.equal(gate.failAttempt(), true);
  assert.equal(gate.canWatchSolution, true);
  assert.equal(gate.state, 'GATED');
  assert.equal(gate.canContinue, false);
  gate.closeGame();
  assert.equal(gate.canWatchSolution, true);
});

test('four minutes in the game offers the solution even with no game events', () => {
  const {gate, advance} = setup(true);
  gate.endNarration();
  advance(240_000);
  assert.equal(gate.canWatchSolution, false);
  gate.startGame();
  advance(120_000);
  gate.closeGame();
  advance(240_000);
  assert.equal(gate.canWatchSolution, false);
  gate.startGame();
  assert.equal(advance(119_999), 'GATED');
  assert.equal(gate.canWatchSolution, false);
  assert.equal(advance(1), 'GATED');
  assert.equal(gate.canWatchSolution, true);
});

test('either fail-safe plays a bounded trace and opens Continue without a finish callback', () => {
  for (const byTime of [false, true]) {
    const {gate, advance} = setup(true);
    gate.endNarration();
    gate.startGame();
    if (byTime) advance(240_000);
    else for (let i = 0; i < 3; i++) gate.failAttempt();
    assert.equal(gate.solutionProgress, null);
    assert.equal(gate.watchSolution(), true);
    assert.equal(gate.solutionProgress, 0);
    assert.equal(gate.canWatchSolution, false);
    assert.equal(gate.watchSolution(), false);
    assert.equal(gate.finishGame(finish), false);
    assert.equal(gate.failAttempt(), false);
    assert.equal(advance(6_000), 'GATED');
    assert.equal(gate.solutionProgress, .5);
    assert.equal(advance(5_999), 'GATED');
    assert.equal(gate.continue(), false);
    assert.equal(advance(1), 'READY');
    assert.equal(gate.solutionProgress, 1);
    assert.equal(gate.continue(), true);
    assert.equal(advance(1_000_000), 'DONE');
    assert.equal(gate.watchSolution(), false);
  }
});

test('the watchdog catches up in one tick after a long interruption', () => {
  const {gate, advance} = setup(true);
  assert.equal(advance(1_000_000), 'GATED');
  gate.startGame();
  assert.equal(advance(1_000_000), 'GATED');
  assert.equal(gate.watchSolution(), true);
  gate.closeGame();
  assert.equal(gate.startGame(), false);
  assert.equal(advance(1_000_000), 'READY');
  assert.equal(gate.solutionProgress, 1);
});
