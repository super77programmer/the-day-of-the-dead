import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrochureStop, keyToAction, isWalkUpInRange, CAP_SECONDS } from '../src/brochure/hook.mjs';

function make(extra = {}) {
  const calls = { continue: 0 };
  const stop = createBrochureStop({ caption: 'Mokhless: Our brochure gives visitors a way in.', onContinue: () => { calls.continue++; }, ...extra });
  return { stop, calls };
}

test('cap is 12 seconds by default', () => {
  assert.equal(CAP_SECONDS, 12);
  assert.equal(make().stop.capSeconds, 12);
});

test('arrival shows the caption at once and keeps Continue disabled', () => {
  const { stop } = make();
  assert.equal(stop.phase, 'idle');
  assert.equal(stop.press('continue'), 'ignored');
  stop.arrive();
  assert.equal(stop.phase, 'listening');
  assert.equal(stop.caption, 'Mokhless: Our brochure gives visitors a way in.');
  assert.equal(stop.canContinue, false);
  assert.equal(stop.press(keyToAction(' ')), 'ignored');
  assert.equal(stop.press(keyToAction('Enter')), 'ignored');
});

test('Continue enables after 12 s when narration never ends', () => {
  const { stop, calls } = make();
  stop.arrive();
  stop.tick(11.9);
  assert.equal(stop.canContinue, false);
  stop.tick(0.1);
  assert.equal(stop.canContinue, true);
  assert.equal(stop.enableReason, 'cap');
  assert.equal(calls.continue, 0, 'must not auto-advance');
  assert.equal(stop.press('continue'), 'continue');
  assert.equal(stop.phase, 'done');
  assert.equal(calls.continue, 1);
});

test('narration end enables Continue immediately, before the 12 s cap', () => {
  const { stop, calls } = make();
  stop.arrive();
  stop.narrationStarted();
  stop.tick(5);
  stop.narrationEnded();
  assert.equal(stop.canContinue, true);
  assert.equal(stop.enableReason, 'narration');
  stop.tick(100);
  assert.equal(stop.phase, 'ready', 'never advances by itself');
  assert.equal(calls.continue, 0);
});

test('narration that ends before arrival still enables Continue on arrival', () => {
  const { stop } = make();
  stop.narrationEnded();
  stop.arrive();
  assert.equal(stop.canContinue, true);
});

test('audio failure never blocks: Continue still enables at the 12 s cap', () => {
  const { stop } = make();
  stop.arrive();
  stop.narrationStarted();
  stop.narrationFailed();
  stop.tick(6);
  assert.equal(stop.canContinue, false);
  stop.tick(6);
  assert.equal(stop.canContinue, true);
  assert.equal(stop.enableReason, 'cap');
  assert.equal(stop.audio, 'failed');
});

test('a failed narration does not enable Continue early', () => {
  const { stop } = make();
  stop.arrive();
  stop.narrationFailed();
  assert.equal(stop.canContinue, false);
});

test('a late narrationEnded after the cap does not change the reason', () => {
  const { stop } = make();
  stop.arrive();
  stop.tick(12);
  stop.narrationEnded();
  assert.equal(stop.enableReason, 'cap');
});

test('Space, Enter and the button all continue, only once enabled; second press is ignored', () => {
  const { stop, calls } = make({ capSeconds: 1 });
  stop.arrive();
  stop.tick(1);
  assert.equal(stop.press(keyToAction('Spacebar')), 'continue');
  assert.equal(stop.press(keyToAction('Enter')), 'ignored');
  assert.equal(calls.continue, 1);
});

test('keys: Enter and Space map to continue, other keys do nothing', () => {
  assert.equal(keyToAction('Enter'), 'continue');
  assert.equal(keyToAction(' '), 'continue');
  assert.equal(keyToAction('a'), null);
  assert.equal(keyToAction('Escape'), null);
});

test('bad time steps are ignored (negative, NaN, infinite)', () => {
  const { stop } = make();
  stop.arrive();
  stop.tick(-5);
  stop.tick(Number.NaN);
  stop.tick(Infinity);
  assert.equal(stop.elapsed, 0);
  assert.equal(stop.canContinue, false);
});

test('tick and press do nothing before arrival or after done', () => {
  const { stop, calls } = make({ capSeconds: 2 });
  stop.tick(10);
  assert.equal(stop.phase, 'idle');
  stop.arrive();
  stop.tick(2);
  stop.press('continue');
  stop.tick(10);
  assert.equal(stop.phase, 'done');
  assert.equal(calls.continue, 1);
});

test('walk-up: in range inside the radius, out of range beyond it', () => {
  const display = { x: 0, z: 0 };
  assert.equal(isWalkUpInRange({ x: 1, z: 2 }, display, 3), true);
  assert.equal(isWalkUpInRange({ x: 3, z: 3 }, display, 3), false);
  assert.equal(isWalkUpInRange({ x: 0, z: 3 }, display), true, 'default radius 3 m');
});
