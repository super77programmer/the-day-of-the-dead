import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from './helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const taxiPad = await import(await sourceURL(path.join(root, 'src/taxi/pad-taxi.ts')));
const pad = await import(await sourceURL(path.join(root, 'src/pad.ts')));
const model = await import(await sourceURL(path.join(root, 'src/taxi/model.ts')));

const padTaxiTs = await readFile(path.join(root, 'src/taxi/pad-taxi.ts'), 'utf8');
const gameTs = await readFile(path.join(root, 'src/taxi/game.ts'), 'utf8');
const modelTs = await readFile(path.join(root, 'src/taxi/model.ts'), 'utf8');
const indexTs = await readFile(path.join(root, 'src/taxi/index.ts'), 'utf8');
const taxiCss = await readFile(path.join(root, 'src/taxi/taxi.css'), 'utf8');
const taxiPadHtml = await readFile(path.join(root, 'taxi-pad.html'), 'utf8');
const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');

function fakeTarget() {
  const calls = { steer: [], gas: [], brake: [], horn: [], keys: [] };
  return {
    calls,
    setSteer(v) { calls.steer.push(v); },
    setGas(v) { calls.gas.push(v); },
    setBrake(v) { calls.brake.push(v); },
    setHorn(on) { calls.horn.push(on); },
    pressAnswerKey(key) { calls.keys.push(key); },
  };
}

test('taxi pad messages encode and decode with clamping and validation', () => {
  const message = { ...taxiPad.emptyTaxiPadMessage(7, 1234), steer: 0.5, gas: 0.8, brake: 0.3, horn: true, key: '4' };
  const decoded = taxiPad.decodeTaxiPadMessage(taxiPad.encodeTaxiPadMessage(message));
  assert.equal(decoded.steer, 0.5);
  assert.equal(decoded.gas, 0.8);
  assert.equal(decoded.brake, 0.3);
  assert.equal(decoded.horn, true);
  assert.equal(decoded.key, '4');
  assert.equal(decoded.seq, 7);
  assert.equal(decoded.t, 1234);

  const wild = taxiPad.decodeTaxiPadMessage('{"steer":5,"gas":9,"brake":-3,"horn":"yes","key":"launch","seq":3,"t":9}');
  assert.equal(wild.steer, 1);
  assert.equal(wild.gas, 1);
  assert.equal(wild.brake, 0);
  assert.equal(wild.horn, false, 'horn must be a real boolean');
  assert.equal(wild.key, null, 'unknown keypad keys are dropped');

  assert.equal(taxiPad.decodeTaxiPadMessage('not json'), null);
  assert.equal(taxiPad.decodeTaxiPadMessage('42'), null);
  assert.equal(taxiPad.decodeTaxiPadMessage('null'), null);
  assert.equal(taxiPad.decodeTaxiPadMessage(''), null);
  assert.equal(taxiPad.decodeTaxiPadMessage('{"gas":1}').horn, false);

  const keepalive = taxiPad.decodeTaxiPadMessage(taxiPad.encodeTaxiPadMessage(taxiPad.emptyTaxiPadMessage(1, 2)));
  assert.equal(keepalive.key, null, 'keepalives carry no keypad event');
  assert.equal(keepalive.gas, 0);
});

test('the existing phone pad messages drive the taxi (pad.ts compatibility)', () => {
  // A stock pad sample from src/pad.ts: throttle forward, Interact held.
  const legacy = pad.encodePadMessage({
    ...pad.emptyPadInput(9, 555),
    steer: -0.25,
    throttle: 0.75,
    buttons: { interact: true },
  });
  const decoded = taxiPad.decodeTaxiPadMessage(legacy);
  assert.equal(decoded.steer, -0.25);
  assert.equal(decoded.gas, 0.75, 'pad throttle up becomes gas');
  assert.equal(decoded.brake, 0, 'no brake on forward throttle');
  assert.equal(decoded.horn, true, 'pad Interact becomes the horn');
  assert.equal(decoded.key, null, 'the stock pad has no keypad');

  const reversing = taxiPad.decodeTaxiPadMessage(pad.encodePadMessage({ ...pad.emptyPadInput(), throttle: -0.5 }));
  assert.equal(reversing.gas, 0);
  assert.equal(reversing.brake, 0.5, 'pad throttle down becomes brake');

  // And a taxi message stays readable as a pad message (legacy mirror).
  const taxi = taxiPad.encodeTaxiPadMessage({ ...taxiPad.emptyTaxiPadMessage(), gas: 1, brake: 0, horn: true, steer: 0.5 });
  const asPad = pad.decodePadMessage(taxi);
  assert.equal(asPad.steer, 0.5);
  assert.equal(asPad.throttle, 1, 'gas mirrors to the pad throttle axis');
  assert.equal(asPad.buttons.interact, true, 'horn mirrors to pad Interact');
  assert.equal(asPad.buttons.boost, true, 'gas mirrors to pad Boost');

  const target = fakeTarget();
  taxiPad.applyTaxiPadMessage(target, decoded);
  assert.deepEqual(target.calls.steer, [-0.25]);
  assert.deepEqual(target.calls.gas, [0.75]);
  assert.deepEqual(target.calls.horn, [true]);

  const keyed = fakeTarget();
  taxiPad.applyTaxiPadMessage(keyed, taxiPad.decodeTaxiPadMessage(taxiPad.encodeTaxiPadMessage({ ...taxiPad.emptyTaxiPadMessage(), key: 'backspace' })));
  assert.deepEqual(keyed.calls.keys, ['backspace'], 'keypad events fire once');

  taxiPad.neutralizeTaxiTarget(target);
  assert.deepEqual(target.calls.steer, [-0.25, 0]);
  assert.deepEqual(target.calls.gas, [0.75, 0]);
  assert.deepEqual(target.calls.brake, [0, 0], 'neutralise releases the brake pedal too');
  assert.deepEqual(target.calls.horn, [true, false]);
});

test('host->phone notice frames round-trip and reject garbage', () => {
  const q = taxiPad.decodeTaxiNotice(taxiPad.encodeTaxiNotice({ kind: 'question', prompt: '7 x 8' }));
  assert.deepEqual(q, { kind: 'question', prompt: '7 x 8' });
  const f = taxiPad.decodeTaxiNotice(taxiPad.encodeTaxiNotice({ kind: 'feedback', ok: true }));
  assert.deepEqual(f, { kind: 'feedback', ok: true });
  assert.deepEqual(taxiPad.decodeTaxiNotice(taxiPad.encodeTaxiNotice({ kind: 'feedback', ok: 'yes' })), { kind: 'feedback', ok: false });
  assert.equal(taxiPad.decodeTaxiNotice('not json'), null);
  assert.equal(taxiPad.decodeTaxiNotice('{"kind":"other"}'), null);
  assert.equal(taxiPad.decodeTaxiNotice('{}'), null);
  const long = taxiPad.decodeTaxiNotice(taxiPad.encodeTaxiNotice({ kind: 'question', prompt: 'x'.repeat(200) }));
  assert.ok(long.prompt.length <= 64, 'prompts are capped for the phone strip');
});

test('taxi pad URLs point at the taxi phone page and reuse pad room codes', () => {
  assert.equal(taxiPad.taxiPadUrlForCode('ABCDEF', 'https://example.com'), 'https://example.com/taxi-pad.html?pad=ABCDEF');
  assert.equal(taxiPad.taxiPadUrlForCode('abc-def'), '/taxi-pad.html?pad=ABCDEF');
  assert.equal(pad.parsePadCode(new URL('https://x.test' + taxiPad.taxiPadUrlForCode('XYZ234')).search), 'XYZ234');
  assert.equal(taxiPad.formatAnswerDisplay('42'), '42_');
});

test('the taxi dashboard has wheel, gas, brake, horn and a math keypad', async () => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<main></main>', { url: 'https://school.test/taxi-pad.html?pad=ABCDEF', pretendToBeVisual: true });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [key, value] of Object.entries({ window, document: window.document })) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  let phone = null;
  try {
    phone = taxiPad.createTaxiPadPhone({ mount: window.document.querySelector('main'), code: 'ABCDEF' });
    const root = phone.element;
    assert.equal(root.dataset.state, 'waiting');
    assert.ok(root.querySelector('.taxi-wheel'), 'steering wheel');
    assert.ok(root.querySelector('.taxi-gas'), 'gas pedal');
    assert.ok(root.querySelector('.taxi-brake'), 'brake pedal');
    assert.ok(root.querySelector('.taxi-horn'), 'horn button');
    const keys = [...root.querySelectorAll('.taxi-key')].map((b) => b.dataset.key);
    for (const digit of '0123456789') assert.ok(keys.includes(digit), `keypad has ${digit}`);
    assert.ok(keys.includes('-'), 'keypad has a minus key for negative answers');
    assert.ok(keys.includes('backspace') && keys.includes('clear') && keys.includes('enter'), 'keypad has editing keys');
    assert.equal(root.querySelector('.taxi-phone-code').textContent, 'Room ABCDEF');

    // Typing on the phone mirrors locally, exactly like the model.
    const display = root.querySelector('.taxi-phone-answer');
    assert.equal(display.textContent, '_');
    root.querySelector('[data-key="4"]').click();
    root.querySelector('[data-key="2"]').click();
    assert.equal(display.textContent, '42_');
    root.querySelector('[data-key="backspace"]').click();
    assert.equal(display.textContent, '4_');
    root.querySelector('[data-key="-"]').click();
    assert.equal(display.textContent, '4_', 'minus only lands first');
    root.querySelector('[data-key="clear"]').click();
    assert.equal(display.textContent, '_');
    root.querySelector('[data-key="-"]').click();
    root.querySelector('[data-key="7"]').click();
    assert.equal(display.textContent, '-7_');

    // Feedback from the PC flashes on the phone screen.
    phone.element.querySelector('.taxi-phone-question').textContent = 'Fare asks: 3 + 4';
    phone.dispose();
    phone = null;
    assert.equal(window.document.querySelectorAll('.taxi-phone').length, 0, 'dispose removes the dashboard');
  } finally {
    if (phone) phone.dispose();
    for (const [key, descriptor] of Object.entries(original)) Object.defineProperty(globalThis, key, descriptor);
  }
});

test('the PC host panel pairs by QR and releases controls on dispose', async () => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<main></main>', { url: 'https://school.test', pretendToBeVisual: true });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [key, value] of Object.entries({ window, document: window.document })) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  let handle = null;
  try {
    const target = fakeTarget();
    const seen = [];
    handle = taxiPad.attachTaxiPad(target, {
      mount: window.document.querySelector('main'),
      code: 'ABCDEF',
      onInput: (m) => seen.push(m),
    });
    assert.equal(handle.code, 'ABCDEF');
    assert.equal(handle.url, taxiPad.taxiPadUrlForCode('ABCDEF'), 'the link points at the taxi phone page');
    assert.ok(handle.element.querySelector('.taxi-pad-qr-slot svg'), 'pairing QR is rendered');
    assert.equal(handle.element.querySelector('.taxi-pad-code').textContent, 'ABCDEF');
    assert.equal(handle.isConnected(), false);
    assert.deepEqual(handle.getInput(), taxiPad.emptyTaxiPadMessage(0, 0));
    handle.pushFeedback(true); // no channel: safe no-op
    handle.dispose();
    handle = null;
    assert.equal(window.document.querySelectorAll('.taxi-pad-host').length, 0, 'dispose removes the panel');
    assert.deepEqual(target.calls.steer, [0], 'dispose neutralises the wheel');
    assert.deepEqual(target.calls.horn, [false], 'dispose releases the horn');
    assert.equal(seen.length, 1, 'observers see one neutral sample on release');

    // One hook, and it must run without a game (observer mode).
    assert.ok(typeof taxiPad.attachTaxiPad === 'function');
    assert.throws(() => taxiPad.attachTaxiPad(null, { code: 'I1O0' }), /room code/, 'codes stay strict');
  } finally {
    if (handle) handle.dispose();
    for (const [key, descriptor] of Object.entries(original)) Object.defineProperty(globalThis, key, descriptor);
  }
});

test('the module is standalone: one hook, no Arabic, entry flow untouched, keyboard untouched', () => {
  // THE ONE HOOK for the integrator lives on the pad module, and the folder
  // exposes exactly one mount entry (mountTaxiMode) for the entry flow.
  assert.ok(padTaxiTs.includes('export function attachTaxiPad'), 'attachTaxiPad is the pad hook');
  assert.ok(indexTs.includes('export function mountTaxiMode'), 'mountTaxiMode is the one integrator hook');
  assert.ok(indexTs.includes('attachTaxiPad(game'), 'mountTaxiMode wires the pad hook to the game');

  // Keyboard stays default: pad-taxi.ts adds no keyboard listeners at all.
  assert.ok(!/addEventListener\(\s*['"]key(down|up|press)['"]/i.test(padTaxiTs), 'no keyboard listeners in pad-taxi.ts');
  assert.ok(!padTaxiTs.includes('removeEventListener(\'keydown\''), 'and no keyboard removals either');
  assert.ok(!/addEventListener\(\s*['"]key(down|up|press)['"]/i.test(modelTs), 'the model is pure');

  // The entry flow in main.ts is integrator-only: this work never touches it.
  assert.ok(!padTaxiTs.includes("from '../main") && !padTaxiTs.includes("from './main"), 'no main.ts imports');
  assert.ok(!gameTs.includes("from '../main") && !indexTs.includes("from '../main"), 'no main.ts imports');
  // The integrator adds one clearly separated Calle Taxi link to the site menu,
  // but never imports the taxi module into the entry flow.
  assert.ok(!/from ['\"].*taxi/i.test(mainTs), 'main.ts does not import the taxi module');

  // English only, no Arabic anywhere in the taxi module.
  for (const source of [padTaxiTs, gameTs, modelTs, indexTs, taxiCss, taxiPadHtml]) {
    assert.ok(!/[\u0600-\u06FF]/.test(source), 'no Arabic in taxi files');
  }

  // The pad connection is real: pad-taxi.ts imports the existing pad module.
  assert.ok(padTaxiTs.includes("from '../pad'"), 'pad-taxi.ts connects to src/pad.ts');
  assert.ok(padTaxiTs.includes('stickToInput'), 'reuses the pad touch math for the wheel');
  assert.ok(padTaxiTs.includes('PAD_ICE_SERVERS'), 'reuses the free STUN-only WebRTC setup');
  assert.ok(padTaxiTs.includes('encodeSignal') && padTaxiTs.includes('encodeSignalQrFrames'), 'reuses the pad QR signaling');

  // Phone page wires the auto-init, like pad.html does for the stock pad.
  assert.ok(taxiPadHtml.includes('/src/taxi/pad-taxi.ts'), 'taxi-pad.html loads the taxi pad module');
  assert.ok(taxiPadHtml.includes('autoInitTaxiPad'), 'taxi-pad.html starts the taxi pad');
  assert.ok(padTaxiTs.includes('?pad='), 'the phone opens with ?pad=CODE');

  // Instanced, merged, perf-safe scene.
  assert.ok(gameTs.includes('new T.InstancedMesh'), 'props are instanced');
  assert.ok(gameTs.includes('mergeGeometries'), 'geometry is merged');
  assert.ok(gameTs.includes('frustumCulled'), 'batches cull outside the view');
  assert.ok(gameTs.includes('setPixelRatio'), 'pixel ratio is capped');

  // The keypad speaks the model's key set.
  assert.ok(padTaxiTs.includes('applyAnswerKey'), 'phone typing shares the model rules');
  for (const key of model.TAXI_ANSWER_KEYS) {
    assert.ok(padTaxiTs.includes(`'${key}'`) || key === 'enter' || key === 'backspace' || key === 'clear', `keypad knows ${key}`);
  }
});
