import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CURSOR_HOLD_MS, pointerMoveHoldsTour, cursorHoldActive, scoreTimeFromClock, mouseOutLeavesWindow,
} from '../../src/tour/cursor-policy.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** Replays the main.ts pointer rule: a move with no button never extends the hold. */
function replay(events) {
  let holdUntil = 0, pressed = false, transitions = 0, held = false;
  const trace = [];
  for (const e of events) {
    if (e.type === 'down') { pressed = true; holdUntil = e.now + CURSOR_HOLD_MS; }
    if (e.type === 'up') pressed = false;
    if (e.type === 'move' && pointerMoveHoldsTour({buttons: e.buttons, overTourControl: !!e.overTourControl})) holdUntil = e.now + CURSOR_HOLD_MS;
    if (e.type === 'outside') pressed = false;
    const now = e.now ?? 0;
    const active = cursorHoldActive({pointerIsDown: pressed, holdUntil, now, panelOpen: !!e.panelOpen});
    if (active !== held) { transitions++; held = active; }
    trace.push(active);
  }
  return {transitions, trace, held};
}

test('100 mouseenter/mouseleave pairs over the Continue button and the world never hold the tour', () => {
  const events = [];
  for (let i = 0; i < 100; i++) {
    events.push({type: 'move', buttons: 0, overTourControl: true, now: i * 20});   // enter the button
    events.push({type: 'move', buttons: 0, overTourControl: false, now: i * 20 + 5}); // leave it into the world
    events.push({type: 'move', buttons: 0, overTourControl: false, now: i * 20 + 9});
  }
  const r = replay(events);
  assert.equal(r.trace.some(Boolean), false, 'hover must never pause the tour');
  assert.equal(r.transitions, 0);
});

test('stationary and transitioning states: plain pointer motion does not yield', () => {
  for (const frameState of ['stationary', 'transitioning']) {
    const events = Array.from({length: 40}, (_, i) => ({type: 'move', buttons: 0, now: 100 * i, frameState}));
    assert.equal(replay(events).trace.some(Boolean), false, frameState);
  }
});

test('a deliberate press holds the tour for the hold window, then releases it', () => {
  const r = replay([
    {type: 'down', now: 0},
    {type: 'up', now: 50},
    {type: 'move', buttons: 0, now: 2000},
  ]);
  assert.deepEqual(r.trace, [true, true, false], 'release keeps the 1s window, then frees the tour');
  assert.equal(pointerMoveHoldsTour({buttons: 1}), true, 'a drag holds');
  assert.equal(pointerMoveHoldsTour({buttons: 1, overTourControl: true}), false, 'the tour button itself never holds');
});

test('open interaction panels hold the tour until they close', () => {
  const open = replay([{type: 'move', buttons: 0, now: 0, panelOpen: true}, {type: 'move', buttons: 0, now: 5000, panelOpen: true}]);
  assert.deepEqual(open.trace, [true, true]);
  const closed = replay([{type: 'move', buttons: 0, now: 0, panelOpen: true}, {type: 'move', buttons: 0, now: 5000, panelOpen: false}]);
  assert.deepEqual(closed.trace, [true, false]);
  assert.equal(cursorHoldActive({presenterOpen: true}), true);
});

test('repeated intentional pause/resume (press and release, 50 cycles) stays in step with input', () => {
  const events = [];
  for (let i = 0; i < 50; i++) {
    events.push({type: 'down', now: i * 3000});
    events.push({type: 'up', now: i * 3000 + 200});
    events.push({type: 'move', buttons: 0, now: i * 3000 + 2500});
  }
  const r = replay(events);
  assert.equal(r.transitions, 100, 'one hold and one release per cycle');
  assert.equal(r.held, false, 'the tour is free at the end');
});

test('a press released outside the window cannot leave the tour held forever', () => {
  const unreleased = replay([{type: 'down', now: 0}, {type: 'move', buttons: 0, now: 60000}]);
  assert.equal(unreleased.held, true, 'without a window-leave event the press is still believed to be down');
  const stuck = replay([{type: 'down', now: 0}, {type: 'outside', now: 100}, {type: 'move', buttons: 0, now: 60000}]);
  assert.equal(stuck.held, false, 'window-leave clears the press and the tour resumes');
  assert.equal(mouseOutLeavesWindow({relatedTarget: null}), true, 'leaving the window releases the press');
  assert.equal(mouseOutLeavesWindow({relatedTarget: {}}), false, 'moving between elements does not');
});

test('scene time never falls to the opening frame while the concert clock reloads', () => {
  const playing = {state: 1, time: 120, duration: 300, rate: 1, receivedAt: 0};
  assert.equal(scoreTimeFromClock(playing, 0), 120);
  const loading = {state: 3, time: 0, duration: 300, rate: 1, receivedAt: 0};
  assert.equal(scoreTimeFromClock(loading, 0, 120), 120, 'hold the last good frame');
  assert.equal(scoreTimeFromClock(loading, 0, null), null, 'no frame yet: set nothing');
  assert.equal(scoreTimeFromClock({state: -1, time: 0, duration: 300}, 0, 90), 90, 'error holds too');
  assert.equal(scoreTimeFromClock({state: 2, time: 75, duration: 300}, 0), 75, 'paused keeps its place');
  assert.equal(scoreTimeFromClock({state: 1, time: 5, duration: 0}, 0), null, 'no duration: nothing');
});

test('main.ts is wired through the policy (static check)', () => {
  const main = read('src/main.ts');
  assert.match(main, /from '\.\/tour\/cursor-policy\.mjs'/);
  assert.match(main, /pointerMoveHoldsTour\(\{buttons:e\.buttons/);
  assert.doesNotMatch(main, /lastPointerY=e\.clientY;cursorHoldUntil=performance\.now\(\)\+1000;/, 'hover no longer extends the hold');
  assert.match(main, /scoreTimeFromClock\(clock,now,lastGoodScoreTime\)/);
  assert.match(main, /window\.addEventListener\('mouseout'/);
});

test('no Arabic script in the new Lane 11 files', () => {
  for (const f of ['src/tour/cursor-policy.mjs', 'tests/recovery/lane-11.test.mjs', 'scripts/recovery/audit-lane-11.ts']) {
    if (fs.existsSync(path.join(ROOT, f))) assert.equal(ARABIC.test(read(f)), false, f);
  }
});
