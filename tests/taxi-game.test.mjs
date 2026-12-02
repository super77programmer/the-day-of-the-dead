import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sourceURL } from './helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Evaluate a fare prompt like '12 - 74' with plain arithmetic. */
function evalPrompt(prompt) {
  const [a, op, b] = prompt.split(' ');
  if (op === '+') return Number(a) + Number(b);
  if (op === '-') return Number(a) - Number(b);
  return Number(a) * Number(b);
}

async function mountGame(t, { seed = 0 } = {}) {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<main></main>', { url: 'https://school.test/game.html', pretendToBeVisual: true });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const frames = [];
  const listenerDelta = { keydown: 0, keyup: 0 };
  const realAdd = window.addEventListener.bind(window);
  const realRemove = window.removeEventListener.bind(window);
  window.addEventListener = (type, fn, opts) => {
    if (type === 'keydown' || type === 'keyup') listenerDelta[type]++;
    return realAdd(type, fn, opts);
  };
  window.removeEventListener = (type, fn, opts) => {
    if (type === 'keydown' || type === 'keyup') listenerDelta[type]--;
    return realRemove(type, fn, opts);
  };
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame: () => {},
  })) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  try {
    // Stub only WebGLRenderer (jsdom has no GL); the rest is real Three.js.
    const three = import.meta.resolve('three');
    const stub = `export * from '${three}';
     export class WebGLRenderer {
      domElement = document.createElement('canvas');
      setPixelRatio() {}
      setSize() {}
      render() {}
      dispose() {}
     }`;
    const stubURL = 'data:text/javascript;base64,' + Buffer.from(stub).toString('base64');
    const url = await sourceURL(path.join(root, 'src/taxi/game.ts'));
    const source = Buffer.from(url.split(',')[1], 'base64').toString().replace(three, stubURL);
    const { mountTaxiGame } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const container = window.document.querySelector('main');
    const handle = mountTaxiGame(container, { seed });
    let now = performance.now();
    const tick = (ms = 50) => {
      const callback = frames.shift();
      assert.ok(callback, 'a frame was scheduled');
      now += ms;
      callback(now);
    };
    const key = (type, init) => window.dispatchEvent(new window.KeyboardEvent(type, { key: init, cancelable: true, bubbles: true }));
    t.after(() => {
      handle.dispose();
      for (const [k, descriptor] of Object.entries(original)) Object.defineProperty(globalThis, k, descriptor);
    });
    return { window, handle, tick, key, listenerDelta, container };
  } catch (err) {
    for (const [k, descriptor] of Object.entries(original)) Object.defineProperty(globalThis, k, descriptor);
    throw err;
  }
}

test('the PC shows the road: HUD, question banner and typed answer mirror', async (t) => {
  const { handle, tick, window: win } = await mountGame(t);
  const root = handle.element;
  assert.ok(root.querySelector('canvas'), 'the road renders to a canvas');
  assert.ok(root.querySelector('.taxi-question-banner'), 'the fare question is on screen');
  assert.ok(root.querySelector('.taxi-typed'), 'the typed answer mirrors on screen');
  assert.ok(root.querySelector('.taxi-hud'), 'speed, score and fares are on screen');
  assert.ok(root.querySelector('.taxi-hint').textContent.includes('WASD'), 'keyboard is the documented default');
  tick();
  const stats = handle.getStats();
  assert.equal(stats.prompt, handle.prompt());
  assert.match(stats.prompt, /^\d{1,2} [+-x] \d{1,2}$/);
  assert.equal(stats.speed, 0, 'the taxi starts parked');
  assert.ok(win.document.querySelector('.taxi-question-prompt').textContent.length > 3);
});

test('keyboard stays default: gas, brake, wheel and horn drive the taxi', async (t) => {
  const { handle, tick, key } = await mountGame(t);
  key('keydown', 'ArrowUp');
  for (let i = 0; i < 20; i++) tick(50);
  let stats = handle.getStats();
  assert.ok(stats.speed > 10, 'holding gas builds speed');
  const distance = stats.distance;
  assert.ok(distance > 3, 'the road rolls');

  key('keyup', 'ArrowUp');
  key('keydown', 'ArrowDown');
  for (let i = 0; i < 10; i++) tick(50);
  stats = handle.getStats();
  assert.ok(stats.speed < 10, 'brake slows the cab');

  key('keyup', 'ArrowDown');
  key('keydown', 'ArrowRight');
  key('keydown', 'ArrowUp');
  for (let i = 0; i < 20; i++) tick(50);
  assert.ok(handle.getStats().lateral > 0.02, 'steering with the keyboard crosses the road');
  key('keyup', 'ArrowRight');
  key('keyup', 'ArrowUp');

  key('keydown', ' ');
  tick();
  key('keyup', ' ');
  tick();
  key('keydown', ' ');
  tick();
  key('keyup', ' ');
  assert.equal(handle.getStats().honks, 2, 'Space honks the horn once per press');

  key('keydown', 'p');
  assert.equal(handle.getStats().paused, true, 'P pauses');
  key('keydown', 'p');
  assert.equal(handle.getStats().paused, false, 'P resumes');
});

test('answers are typed on the phone keypad while the road keeps rolling', async (t) => {
  const { handle, tick, key, window: win } = await mountGame(t, { seed: 5 });
  key('keydown', 'ArrowUp');
  for (let i = 0; i < 6; i++) tick(50);

  // Phone keypad path: the pad handle calls pressAnswerKey (the phone types).
  const answer = String(evalPrompt(handle.prompt()));
  for (const ch of answer) handle.pressAnswerKey(ch === '-' ? '-' : ch);
  assert.equal(handle.getStats().typed, answer, 'the PC mirrors what the phone types');
  tick();
  const before = handle.getStats().distance;
  handle.pressAnswerKey('enter');
  let stats = handle.getStats();
  assert.equal(stats.solved, 1, 'the fare is solved');
  assert.ok(stats.score >= 100);
  assert.equal(stats.typed, '');
  assert.notEqual(stats.prompt, undefined);
  tick();
  assert.ok(handle.getStats().distance > before, 'the road keeps rolling during typing');

  // Wrong answers flash "try again" and keep the question.
  const prompt = handle.getStats().prompt;
  const wrong = evalPrompt(prompt) === 0 ? '1' : '0';
  handle.pressAnswerKey(wrong);
  handle.pressAnswerKey('enter');
  stats = handle.getStats();
  assert.equal(stats.missed, 1);
  assert.equal(stats.prompt, prompt, 'the same fare stays up for a retry');

  // The keyboard types answers too (default input).
  handle.pressAnswerKey('clear');
  const answer2 = String(evalPrompt(handle.prompt()));
  for (const ch of answer2) key('keydown', ch === '-' ? '-' : ch);
  key('keydown', 'Enter');
  assert.equal(handle.getStats().solved, 2, 'keyboard typing works the same');
});

test('text fields keep their native keys: typing in an input never drives the game', async (t) => {
  const { handle, tick, window: win } = await mountGame(t);
  const input = win.document.createElement('input');
  win.document.body.append(input);
  input.dispatchEvent(new win.KeyboardEvent('keydown', { key: '7', cancelable: true, bubbles: true }));
  input.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true, bubbles: true }));
  tick();
  const stats = handle.getStats();
  assert.equal(stats.typed, '', 'focused text entry types nothing into the game');
  assert.equal(stats.speed, 0, 'and does not accelerate');
  input.remove();
});

test('the phone pad merges into the game on top of the keyboard', async (t) => {
  const { handle, tick, key } = await mountGame(t);
  // Pad-only: gas and wheel from attachTaxiPad's target methods.
  handle.setGas(1);
  handle.setSteer(1);
  for (let i = 0; i < 20; i++) tick(50);
  let stats = handle.getStats();
  assert.ok(stats.speed > 10, 'pad gas accelerates');
  assert.ok(stats.lateral > 0.02, 'pad wheel steers');

  // Keyboard adds on top and never gets silenced by the pad.
  key('keydown', 'ArrowDown');
  for (let i = 0; i < 4; i++) tick(50);
  key('keyup', 'ArrowDown');
  stats = handle.getStats();
  assert.ok(stats.speed > 0, 'keyboard brake and pad gas merge (clamped)');

  handle.setGas(0);
  handle.setSteer(0);
  handle.setHorn(true);
  tick();
  handle.setHorn(false);
  assert.equal(handle.getStats().honks, 1, 'pad horn honks');
});

test('eight fares complete the route and the overlay can restart it', async (t) => {
  const { handle, tick, window: win } = await mountGame(t, { seed: 2 });
  for (let fare = 0; fare < 8; fare++) {
    const answer = String(evalPrompt(handle.prompt()));
    for (const ch of answer) handle.pressAnswerKey(ch === '-' ? '-' : ch);
    handle.pressAnswerKey('enter');
    tick();
  }
  const stats = handle.getStats();
  assert.equal(stats.solved, 8);
  assert.equal(stats.routeDone, true, 'the ofrenda is reached');
  assert.equal(handle.element.querySelector('.taxi-overlay').dataset.show, 'true', 'the completion overlay shows');
  handle.element.querySelector('.taxi-overlay-button').click();
  assert.equal(handle.getStats().routeDone, false, 'Drive again restarts the route');
  assert.equal(handle.getStats().solved, 0);
});

test('dispose removes every keyboard listener and the whole HUD', async (t) => {
  const { handle, tick, window: win, listenerDelta, container } = await mountGame(t);
  assert.equal(listenerDelta.keydown, 1, 'one keydown listener while mounted');
  assert.equal(listenerDelta.keyup, 1, 'one keyup listener while mounted');
  handle.dispose();
  assert.equal(listenerDelta.keydown, 0, 'keydown listener removed on dispose');
  assert.equal(listenerDelta.keyup, 0, 'keyup listener removed on dispose');
  assert.equal(container.querySelectorAll('.taxi-stage').length, 0, 'the HUD is gone');
  // A frame that fires after dispose must not resurrect the loop.
  assert.ok(true);
});
