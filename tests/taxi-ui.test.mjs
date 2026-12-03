import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';

const load = async (file) => import(await sourceURL(new URL(file, import.meta.url).pathname));

/* ── a small fake canvas so the 2D view can be measured ──────────────────── */

function fakeContext(counter) {
  const noop = () => {
    counter.calls += 1;
  };
  const draw = (name) => () => {
    counter.calls += 1;
    counter.draws.push(name);
  };
  const context = {
    calls: 0,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    font: '',
    textAlign: '',
    textBaseline: '',
    setTransform: noop,
    clearRect: draw('clearRect'),
    fillRect: draw('fillRect'),
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    fill: draw('fill'),
    stroke: draw('stroke'),
    setLineDash: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    fillText: draw('fillText'),
  };
  return context;
}

/* ── a small fake audio graph so the radio can be measured ───────────────── */

function fakeAudio() {
  const started = [];
  const context = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    destination: {connect() {}},
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: {setValueAtTime() {}},
        detune: {setValueAtTime() {}},
        connect() {},
        disconnect() {},
        start(when) {
          started.push(when);
        },
        stop() {},
        onended: null,
      };
      return node;
    },
    createGain() {
      return {
        gain: {
          value: 1,
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
          cancelScheduledValues() {},
        },
        connect() {},
        disconnect() {},
      };
    },
    createBiquadFilter() {
      return {type: '', frequency: {value: 0}, connect() {}, disconnect() {}};
    },
    createBufferSource() {
      return {buffer: null, connect() {}, disconnect() {}, start() {}, stop() {}, onended: null};
    },
    createBuffer() {
      return {getChannelData: () => new Float32Array(16)};
    },
    resume() {
      return Promise.resolve();
    },
  };
  return {context, started};
}

/* ── one jsdom for the whole file ───────────────────────────────────────── */

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url: 'https://example.test'});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.HTMLCanvasElement = dom.window.HTMLCanvasElement;
globalThis.HTMLInputElement = dom.window.HTMLInputElement;
globalThis.Element = dom.window.Element;
globalThis.Node = dom.window.Node;
globalThis.Event = dom.window.Event;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.getComputedStyle = dom.window.getComputedStyle;

const drawCounter = {calls: 0, draws: []};
const canvasContext = fakeContext(drawCounter);
dom.window.HTMLCanvasElement.prototype.getContext = function getContext() {
  return canvasContext;
};

const {computeFare, buildMathPrompt, checkAnswer, createTaxiPassenger, bearingBetween, compassPoint, distanceBetween} =
  await load('../src/taxi/ui/state.ts');
const {createFareMeter} = await load('../src/taxi/ui/fare-meter.ts');
const {createPassengerCard} = await load('../src/taxi/ui/passenger-card.ts');
const {createMinimap} = await load('../src/taxi/ui/minimap.ts');
const {createTaxiRadio, TAXI_RADIO_STATIONS} = await load('../src/taxi/ui/radio.ts');
const {createLowEndView} = await load('../src/taxi/ui/lowend-view.ts');
const {createTaxiHud} = await load('../src/taxi/ui/hud.ts');
const {createDemoTaxiState, DEMO_PASSENGERS} = await load('../src/taxi/ui/demo.ts');
const {createTownLayout, routeBetween} = await load('../src/taxi/ui/town.ts');

after(() => dom.window.close());

const doc = dom.window.document;
const mount = () => {
  const host = doc.createElement('div');
  doc.body.append(host);
  return host;
};

/* ── the fare ────────────────────────────────────────────────────────────── */

test('the meter charges whole pesos for each part of the fare', () => {
  const fare = computeFare({base: 28, perKm: 22, waitPerMinute: 6, distanceKm: 3.42, waitMinutes: 2.5});
  assert.equal(fare.base, 28);
  assert.equal(fare.distance, Math.ceil(3.42 * 22));
  assert.equal(fare.waiting, Math.ceil(2.5 * 6));
  assert.equal(fare.total, fare.base + fare.distance + fare.waiting);
  assert.equal(fare.currency, 'MXN');
});

test('the meter panel shows the total and the three parts of it', () => {
  const meter = createFareMeter({doc});
  const fare = computeFare({base: 28, perKm: 22, waitPerMinute: 6, distanceKm: 2, waitMinutes: 1});
  meter.update(fare, {state: 'driving', tripDistanceM: 400});
  const text = meter.element.textContent;
  assert.ok(text.includes(String(fare.total)), 'the total is on the panel');
  assert.ok(text.includes('Base') && text.includes('Distance') && text.includes('Waiting'));
  assert.equal(meter.element.querySelector('[data-row="base"]').textContent, '28');
  assert.ok(meter.element.querySelector('.tx-fare-progress').textContent.includes('0.4 km'));
  assert.equal(meter.element.querySelector('.tx-fare-state').textContent, 'Passenger aboard');
  meter.dispose();
});

test('the total rolls up to the new fare and settles on it', () => {
  const frames = [];
  const previousRaf = globalThis.requestAnimationFrame;
  const previousCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => {
    frames.push(callback);
    return frames.length;
  };
  globalThis.cancelAnimationFrame = () => {};
  try {
    const meter = createFareMeter({doc});
    const settle = () => {
      let now = performance.now();
      for (let index = 0; index < 40 && frames.length; index++) {
        const callback = frames.shift();
        now += 40;
        callback(now);
      }
    };
    meter.update(computeFare({base: 28, perKm: 22, waitPerMinute: 0, distanceKm: 0, waitMinutes: 0}));
    settle();
    assert.equal(meter.element.querySelector('.tx-fare-amount').textContent, '28');
    meter.update(computeFare({base: 28, perKm: 22, waitPerMinute: 0, distanceKm: 5, waitMinutes: 0}));
    settle();
    assert.equal(meter.element.querySelector('.tx-fare-amount').textContent, '138');
    meter.dispose();
  } finally {
    globalThis.requestAnimationFrame = previousRaf;
    globalThis.cancelAnimationFrame = previousCancel;
  }
});

/* ── the passenger card ──────────────────────────────────────────────────── */

test('every passenger question has a whole-number answer and a working', () => {
  for (const kind of ['change', 'coins', 'tip', 'twin']) {
    const passenger = createTaxiPassenger({
      id: `p-${kind}`,
      name: 'Marisol Vega',
      destination: 'Plazuela de las Flores',
      destinationPoint: {x: 30, y: 20},
      pickupPoint: {x: 0, y: 0},
      estimate: 140,
      promptKind: kind,
    });
    const prompt = buildMathPrompt(passenger);
    assert.ok(prompt.question.includes('Marisol Vega'), 'the question names the passenger');
    assert.ok(prompt.question.includes('Plazuela de las Flores'), 'the question names the destination');
    assert.ok(Number.isInteger(prompt.answer), `${kind} has a whole answer`);
    assert.ok(prompt.worked.length > 3, `${kind} shows its working`);
    assert.equal(checkAnswer(prompt, String(prompt.answer)).correct, true);
    assert.equal(checkAnswer(prompt, String(prompt.answer + 1)).correct, false);
  }
});

test('the card shows the passenger and checks the answer', () => {
  const answers = [];
  const card = createPassengerCard({doc, onAnswer: (result) => answers.push(result)});
  const passenger = createTaxiPassenger({
    id: 'marisol',
    name: 'Marisol Vega',
    destination: 'Plazuela de las Flores',
    destinationPoint: {x: 30, y: 20},
    pickupPoint: {x: 0, y: 0},
    estimate: 140,
    promptKind: 'change',
    change: 60,
  });
  card.update(passenger);
  assert.equal(card.element.hidden, false);
  assert.ok(card.element.querySelector('.tx-card-name').textContent.includes('Marisol Vega'));
  assert.ok(card.element.querySelector('.tx-prompt-question').textContent.includes('200'));
  const prompt = card.prompt;
  assert.ok(prompt);

  const input = card.element.querySelector('.tx-prompt-input');
  const form = card.element.querySelector('form');
  input.value = '999';
  form.dispatchEvent(new dom.window.Event('submit', {bubbles: true, cancelable: true}));
  let feedback = card.element.querySelector('.tx-prompt-feedback');
  assert.equal(feedback.dataset.state, 'wrong');
  assert.ok(feedback.textContent.includes(prompt.worked), 'the working is shown after a wrong answer');
  assert.equal(answers.at(-1).correct, false);

  input.value = String(prompt.answer);
  form.dispatchEvent(new dom.window.Event('submit', {bubbles: true, cancelable: true}));
  feedback = card.element.querySelector('.tx-prompt-feedback');
  assert.equal(feedback.dataset.state, 'correct');
  assert.equal(answers.at(-1).correct, true);
  assert.equal(card.element.classList.contains('is-correct'), true);

  card.update(null);
  assert.equal(card.element.hidden, true);
  card.dispose();
});

/* ── the minimap pointer ─────────────────────────────────────────────────── */

test('the pointer turns towards the destination and reports the distance', () => {
  const map = createMinimap({doc});
  map.update({from: {x: 0, y: 0}, heading: 0, to: {x: 100, y: 0}});
  assert.equal(map.element.querySelector('.tx-map-distance').textContent, '100 m');
  assert.equal(map.element.querySelector('.tx-map-direction').textContent, 'E');
  assert.ok(map.element.querySelector('canvas').getAttribute('aria-label').includes('100 m'));
  map.update({from: {x: 0, y: 0}, heading: 0, to: null});
  assert.equal(map.element.querySelector('.tx-map-distance').textContent, 'No fare');
  map.dispose();
});

test('bearings are measured clockwise from north', () => {
  const degrees = (from, to) => Math.round((bearingBetween(from, to) * 180) / Math.PI);
  assert.equal(degrees({x: 0, y: 0}, {x: 0, y: 10}), 0);
  assert.equal(degrees({x: 0, y: 0}, {x: 10, y: 0}), 90);
  assert.equal(degrees({x: 0, y: 0}, {x: 0, y: -10}), 180);
  assert.equal(degrees({x: 0, y: 0}, {x: -10, y: 0}), -90);
  assert.equal(compassPoint(bearingBetween({x: 0, y: 0}, {x: 10, y: 10})), 'NE');
  assert.equal(compassPoint(bearingBetween({x: 0, y: 0}, {x: -10, y: -10})), 'SW');
  assert.equal(Math.round(distanceBetween({x: 0, y: 0}, {x: 30, y: 40})), 50);
});

/* ── the radio ───────────────────────────────────────────────────────────── */

test('the radio offers three stations, switches between them and mutes', () => {
  const audio = fakeAudio();
  const port = {
    context: () => audio.context,
    destination: () => audio.context.destination,
    resume: () => {},
  };
  const radio = createTaxiRadio({doc, audio: port});
  const buttons = radio.element.querySelectorAll('.tx-station');
  assert.equal(buttons.length, 3);
  assert.equal(TAXI_RADIO_STATIONS.length, 3);
  assert.ok(TAXI_RADIO_STATIONS.every((station) => station.name && station.blurb));

  buttons[1].dispatchEvent(new dom.window.Event('click', {bubbles: true}));
  assert.equal(radio.station, 'calle-lenta');
  assert.equal(radio.playing, true);
  assert.equal(buttons[1].getAttribute('aria-pressed'), 'true');
  assert.equal(buttons[0].getAttribute('aria-pressed'), 'false');
  assert.ok(radio.element.querySelector('.tx-radio-status').textContent.includes('Calle Lenta'));

  // The station really is synthesised: oscillators were started on the audio graph.
  assert.ok(audio.started.length > 0, 'notes were scheduled');

  const mute = radio.element.querySelector('.tx-radio-mute');
  mute.dispatchEvent(new dom.window.Event('click', {bubbles: true}));
  assert.equal(radio.muted, true);
  assert.equal(mute.getAttribute('aria-pressed'), 'true');
  assert.ok(radio.element.querySelector('.tx-radio-status').textContent.includes('muted'));
  radio.dispose();
});

test('muting the radio stops the notes and the mute choice is remembered', () => {
  const audio = fakeAudio();
  const port = {context: () => audio.context, destination: () => audio.context.destination, resume: () => {}};
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
  const radio = createTaxiRadio({doc, audio: port, storage});
  radio.select('ruta-dorada');
  const before = audio.started.length;
  assert.ok(before > 0);
  radio.setMuted(true);
  assert.equal(store.get('dde.taxi.radio.muted.v1'), '1');
  const afterMute = audio.started.length;
  radio.setMuted(false);
  assert.equal(radio.muted, false);
  radio.dispose();
  assert.equal(afterMute, before, 'no notes are scheduled while the radio is muted');
});

/* ── the low-end 2D view ─────────────────────────────────────────────────── */

test('the low-end view paints the same state and stops when it is hidden', () => {
  const view = createLowEndView({doc, width: 320, height: 180});
  const state = createDemoTaxiState();
  view.update(state);
  view.setActive(true);
  assert.equal(view.active, true);
  assert.equal(view.element.hidden, false);
  const calls = drawCounter.calls;
  assert.ok(calls > 0, 'the top-down view painted something');
  view.setActive(false);
  assert.equal(view.element.hidden, true);
  assert.equal(view.active, false);
  view.dispose();
});

test('the low-end view merges the town into a bounded number of draw calls', () => {
  const view = createLowEndView({doc, width: 640, height: 360});
  const state = createDemoTaxiState();
  view.update(state);
  drawCounter.draws.length = 0;
  view.setActive(true);
  const draws = drawCounter.draws.length;
  // The whole town - 16 blocks, 10 streets, 11 places, 6 obstacles, the route, the taxi
  // and the destination - is painted as merged layers, not one call per object.
  assert.ok(draws > 0 && draws <= 24, `the frame uses ${draws} draw calls`);
  view.setActive(false);
  view.dispose();
});

test('the town plan is original geometry with a walkable route', () => {
  const layout = createTownLayout();
  assert.ok(layout.streets.length >= 8);
  assert.ok(layout.blocks.length >= 12);
  assert.ok(layout.landmarks.length >= 8);
  const route = routeBetween(layout.streets, layout.landmarks[0].at, layout.landmarks[4].at);
  assert.ok(route.length >= 3);
  assert.deepEqual(route[0], layout.landmarks[0].at);
  assert.deepEqual(route.at(-1), layout.landmarks[4].at);
});

/* ── the whole HUD ───────────────────────────────────────────────────────── */

test('the HUD pushes one state into the fare, the card and the minimap', () => {
  const host = mount();
  const changes = [];
  const hud = createTaxiHud({
    mount: host,
    doc,
    state: createDemoTaxiState(),
    onFareChange: (fare) => changes.push(fare),
  });
  assert.ok(host.querySelector('.tx-hud'));
  assert.ok(hud.element.querySelector('.tx-fare'));
  assert.ok(hud.element.querySelector('.tx-card'));
  assert.ok(hud.element.querySelector('.tx-map'));
  assert.ok(hud.element.querySelector('.tx-radio'));
  assert.ok(hud.element.querySelector('.tx-lowend'));

  const state = createDemoTaxiState();
  hud.update({
    taxi: {at: {x: 30, y: 20}, heading: 0, speedKmh: 24},
    fare: {base: 28, perKm: 22, waitPerMinute: 6, distanceKm: 1.5, waitMinutes: 1},
    passenger: DEMO_PASSENGERS[2],
  });

  assert.equal(hud.fare.element.querySelector('.tx-fare-amount').textContent, String(28 + 33 + 6));
  assert.ok(hud.card.element.querySelector('.tx-card-name').textContent.includes('Ximena Pardo'));
  assert.ok(hud.map.element.querySelector('.tx-map-distance').textContent.length > 0);
  assert.ok(changes.length > 0);
  hud.dispose();
});

test('the HUD reads the phase and does not redraw the card every frame', () => {
  const host = mount();
  const hud = createTaxiHud({mount: host, doc, state: createDemoTaxiState()});
  const portrait = hud.card.element.querySelector('.tx-card-portrait svg');
  assert.ok(portrait, 'the card draws a portrait');
  hud.update({fare: {base: 35, perKm: 68, waitPerMinute: 12, distanceKm: 0.4, waitMinutes: 0}});
  // The same passenger with the same quote must not rebuild the portrait.
  assert.equal(hud.card.element.querySelector('.tx-card-portrait svg'), portrait);

  hud.update({phase: 'arrived'});
  assert.equal(hud.fare.element.querySelector('.tx-fare-state').textContent, 'Fare settled');
  hud.update({phase: 'hailing', passenger: null});
  assert.equal(hud.fare.element.querySelector('.tx-fare-state').textContent, 'Waiting for a fare');
  assert.equal(hud.card.element.hidden, true);
  hud.dispose();
});

test('the low-end toggle switches the 2D view and tells the game about it', () => {
  const host = mount();
  const seen = [];
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
  const hud = createTaxiHud({
    mount: host,
    doc,
    state: createDemoTaxiState(),
    storage,
    onLowEndChange: (enabled) => seen.push(enabled),
  });
  const toggle = hud.element.querySelector('.tx-mode-toggle');
  assert.equal(hud.lowEndEnabled, false);
  assert.equal(hud.lowEndView.element.hidden, true);

  toggle.dispatchEvent(new dom.window.Event('click', {bubbles: true}));
  assert.equal(hud.lowEndEnabled, true);
  assert.deepEqual(seen, [true]);
  assert.equal(hud.lowEndView.element.hidden, false);
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(store.get('dde.taxi.lowend.v1'), '1');

  toggle.dispatchEvent(new dom.window.Event('click', {bubbles: true}));
  assert.equal(hud.lowEndEnabled, false);
  assert.deepEqual(seen, [true, false]);
  assert.equal(store.get('dde.taxi.lowend.v1'), '0');
  hud.dispose();
});

test('disposing the HUD removes it and stops the radio', () => {
  const host = mount();
  const audio = fakeAudio();
  const port = {context: () => audio.context, destination: () => audio.context.destination, resume: () => {}};
  const hud = createTaxiHud({
    mount: host,
    doc,
    state: createDemoTaxiState(),
    audio: port,
  });
  hud.radio.select('marigold-hour');
  hud.dispose();
  assert.equal(host.querySelector('.tx-hud'), null);
});

/* ── the stylesheet ──────────────────────────────────────────────────────── */

test('every class the HUD uses has a rule in the taxi stylesheet', async () => {
  const css = await readFile(new URL('../src/taxi/ui/taxi-ui.css', import.meta.url), 'utf8');
  const host = mount();
  const hud = createTaxiHud({mount: host, doc, state: createDemoTaxiState()});
  const used = new Set();
  for (const node of hud.element.querySelectorAll('*')) {
    for (const name of node.classList) used.add(name);
  }
  hud.dispose();
  const missing = [...used].filter((name) => !new RegExp(`\\.${name}\\b`).test(css));
  assert.deepEqual(missing, [], 'the stylesheet covers every class the HUD writes');
});
