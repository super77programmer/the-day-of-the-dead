// tx3 lane test — HUD / RADIO / AUDIO / MENUS for the night-shift taxi game.
// Runs the real src/taxi/tx3 modules under jsdom (UI) and against a mock
// AudioContext (radio + engine). Also collects the numeric report figures
// (mount ms, DOM nodes, render µs, audio node budgets) that are transcribed
// into src/taxi/tx3/REPORT.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sourceURL } from './helpers/source-loader.mjs';

const url = (rel) => new URL(rel, import.meta.url).pathname;
const uiMod = await import(await sourceURL(url('../src/taxi/tx3/taxi-ui.ts')));
const radioMod = await import(await sourceURL(url('../src/taxi/tx3/radio.ts')));
const engineMod = await import(await sourceURL(url('../src/taxi/tx3/engine-audio.ts')));
const labelsMod = await import(await sourceURL(url('../src/taxi/tx3/labels.ts')));
const { mountTaxiUI, formatMoney, formatTimer, formatDistance } = uiMod;
const { createRadio } = radioMod;
const { createEngineAudio } = engineMod;
const { getTaxiLabels, allTaxiLabelStrings } = labelsMod;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Mock AudioContext — records every created node and param event so the tests
// can assert the synth graphs and the numeric budgets.
// ---------------------------------------------------------------------------

function createMockAudioContext() {
  const created = { oscillators: [], gains: [], filters: [], compressors: [], bufferSources: [], buffers: [] };
  const makeParam = (initial = 0) => ({
    value: initial,
    events: [],
    setValueAtTime(v, t) { this.events.push(['set', v, t]); this.value = v; return this; },
    linearRampToValueAtTime(v, t) { this.events.push(['linear', v, t]); this.value = v; return this; },
    exponentialRampToValueAtTime(v, t) {
      if (v <= 0) throw new RangeError('exponentialRamp target must be > 0');
      this.events.push(['exp', v, t]); this.value = v; return this;
    },
    setTargetAtTime(v, t, tc) { this.events.push(['target', v, t, tc]); this.value = v; return this; },
    cancelScheduledValues(t) { this.events.push(['cancel', t]); return this; },
  });
  const mixin = (kind) => ({
    kind,
    connectedTo: null,
    connect(dest) { this.connectedTo = dest; return dest; },
    disconnect() { this.connectedTo = null; },
  });
  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.sampleRate = 44100;
      this.destination = { kind: 'destination' };
    }
    resume() { return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createGain() {
      const node = { ...mixin('gain'), gain: makeParam(1) };
      created.gains.push(node);
      return node;
    }
    createDynamicsCompressor() {
      const node = {
        ...mixin('compressor'),
        threshold: makeParam(-24), knee: makeParam(30), ratio: makeParam(12),
        attack: makeParam(0.003), release: makeParam(0.25),
      };
      created.compressors.push(node);
      return node;
    }
    createBiquadFilter() {
      const node = { ...mixin('filter'), type: 'lowpass', frequency: makeParam(350), Q: makeParam(1), gain: makeParam(0) };
      created.filters.push(node);
      return node;
    }
    createOscillator() {
      const ctx = this;
      const node = {
        ...mixin('oscillator'),
        type: 'sine',
        frequency: makeParam(440),
        detune: makeParam(0),
        startedAt: null,
        stoppedAt: null,
        start(t = ctx.currentTime) { this.startedAt = t; },
        stop(t = ctx.currentTime) { this.stoppedAt = t; },
      };
      created.oscillators.push(node);
      return node;
    }
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      const buffer = { channels, length, sampleRate, getChannelData: () => data };
      created.buffers.push(buffer);
      return buffer;
    }
    createBufferSource() {
      const ctx = this;
      const node = {
        ...mixin('bufferSource'),
        buffer: null,
        loop: false,
        startedAt: null,
        stoppedAt: null,
        start(t = ctx.currentTime) { this.startedAt = t; },
        stop(t = ctx.currentTime) { this.stoppedAt = t; },
      };
      created.bufferSources.push(node);
      return node;
    }
  }
  return { ctx: new MockAudioContext(), created };
}

// ---------------------------------------------------------------------------
// jsdom UI harness
// ---------------------------------------------------------------------------

function mountFresh() {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'https://example.test' });
  const root = dom.window.document.getElementById('app');
  const actions = [];
  const state = {
    screen: 'start',
    language: 'en',
    speedKph: 0,
    money: 0,
    fare: null,
    nav: null,
    radio: {
      stationIndex: 0, stationName: 'Cempasúchil FM', genre: 'Marigold cumbia',
      playing: false, volume: 0.8, chatterSpeaker: 'DJ Marisol',
      chatter: 'Buenas noches from the marigold lanes.', chatterKind: 'host',
    },
    stats: { fares: 0, lost: 0, tips: 0, earned: 0, distanceM: 0, shiftS: 0, bestTip: 0 },
    outcome: 'shift-complete',
    notice: '',
    onAction: (action) => actions.push(action),
  };
  const ui = mountTaxiUI(root, state);
  return { dom, root, state, actions, ui };
}

const click = (dom, element) => element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
const key = (dom, k) =>
  dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

const buttonByText = (scope, text) =>
  [...scope.querySelectorAll('button')].find((b) => b.textContent.trim() === text);

// ---------------------------------------------------------------------------
// UI tests
// ---------------------------------------------------------------------------

test('tx3 UI: the start screen shows the shift title, controls and language choice', () => {
  const { dom, root, ui } = mountFresh();
  assert.equal(root.querySelector('.taxi-ui').dataset.screen, 'start');
  assert.ok(root.querySelector('.taxi-title').textContent.includes('Night Shift'));
  assert.ok(buttonByText(root, 'Start shift'), 'start button is labelled');
  const keys = [...root.querySelectorAll('.taxi-controls dt')].map((dt) => dt.textContent);
  assert.deepEqual(keys, ['W ↑ · S ↓', 'A D · ← →', 'Space', 'H', 'R', 'Esc']);
  const langs = [...root.querySelectorAll('.taxi-start-card .taxi-lang-btn')].map((b) => b.dataset.lang);
  assert.deepEqual(langs, ['en', 'fr', 'de']);
  assert.equal(root.querySelector('.taxi-start').hidden, false);
  assert.equal(root.querySelector('.taxi-hud').hidden, true);
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: starting the shift reveals the HUD and emits a start action', () => {
  const { dom, root, state, actions, ui } = mountFresh();
  click(dom, buttonByText(root, 'Start shift'));
  assert.equal(state.screen, 'playing');
  assert.deepEqual(actions, [{ type: 'start' }]);
  assert.equal(root.querySelector('.taxi-start').hidden, true);
  assert.equal(root.querySelector('.taxi-hud').hidden, false);
  assert.ok(root.querySelector('.taxi-speed-value'));
  assert.ok(root.querySelector('.taxi-money-value'));
  assert.ok(root.querySelector('.taxi-timer'));
  assert.ok(root.querySelector('.taxi-compass-arrow'));
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: the HUD paints speed, money, fare timer tiers and the destination arrow', () => {
  const { dom, root, state, ui } = mountFresh();
  state.screen = 'playing';
  state.speedKph = 63.6;
  state.money = 1234.5;
  state.fare = {
    passenger: 'Lucía', creature: 'jaguar-moth alebrije',
    pickup: 'Florería del Cempasúchil', dropoff: 'Teatro de los Recuerdos',
    reward: 80, tipPossible: 25, timerS: 42, totalS: 65, phase: 'pickup',
  };
  state.nav = { angleDeg: 90, distanceM: 240 };
  ui.render();
  assert.equal(root.querySelector('.taxi-speed-value').textContent, '64');
  assert.equal(root.querySelector('.taxi-money-value').textContent, '$1,234.50');
  assert.equal(root.querySelector('.taxi-destination').textContent, 'Florería del Cempasúchil');
  assert.equal(root.querySelector('.taxi-timer-text').textContent, '0:42');
  assert.equal(root.querySelector('.taxi-timer').dataset.tier, 'ok');
  assert.equal(root.querySelector('.taxi-timer-fill').style.width, '64.6%');
  assert.equal(root.querySelector('.taxi-compass-arrow').style.transform, 'rotate(90deg)');
  assert.equal(root.querySelector('.taxi-compass-dist').textContent, '240 m away');
  // Timer tiers: warn under half, urgent under a fifth.
  state.fare = { ...state.fare, timerS: 20 };
  ui.render();
  assert.equal(root.querySelector('.taxi-timer').dataset.tier, 'warn');
  state.fare = { ...state.fare, timerS: 5 };
  ui.render();
  assert.equal(root.querySelector('.taxi-timer').dataset.tier, 'urgent');
  assert.equal(root.querySelector('.taxi-timer-text').textContent, '0:05');
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: the fare panel follows pickup and drop-off phases and shows the waiting state', () => {
  const { dom, root, state, ui } = mountFresh();
  state.screen = 'playing';
  state.fare = {
    passenger: 'Diego', creature: 'fox-serpent alebrije',
    pickup: 'Panadería de los Recuerdos', dropoff: 'Patio de los Faroles',
    reward: 60, tipPossible: 20, timerS: 50, totalS: 65, phase: 'pickup',
  };
  ui.render();
  assert.equal(root.querySelector('.taxi-fare-action').textContent, 'Pick up');
  assert.equal(root.querySelector('.taxi-destination').textContent, 'Panadería de los Recuerdos');
  assert.ok(root.querySelector('.taxi-passenger').textContent.includes('Diego'));
  state.fare = { ...state.fare, phase: 'dropoff' };
  ui.render();
  assert.equal(root.querySelector('.taxi-fare-action').textContent, 'Drop off');
  assert.equal(root.querySelector('.taxi-destination').textContent, 'Patio de los Faroles');
  state.fare = null;
  ui.render();
  assert.equal(root.querySelector('.taxi-fare-action').textContent, 'Cruising · waiting for a fare');
  assert.equal(root.querySelector('.taxi-timer-text').textContent, '--:--');
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: Escape pauses, resume continues, restart and quit route through actions', () => {
  const { dom, root, state, actions, ui } = mountFresh();
  click(dom, buttonByText(root, 'Start shift'));
  actions.length = 0;
  key(dom, 'Escape');
  assert.equal(state.screen, 'paused');
  assert.deepEqual(actions, [{ type: 'pause' }]);
  assert.equal(root.querySelector('.taxi-pause').hidden, false);
  assert.equal(root.querySelector('.taxi-hud').hidden, false, 'HUD stays visible behind the pause menu');
  click(dom, buttonByText(root, 'Resume shift'));
  assert.equal(state.screen, 'playing');
  assert.deepEqual(actions.at(-1), { type: 'resume' });
  key(dom, 'Escape');
  click(dom, buttonByText(root, 'Restart shift'));
  assert.equal(state.screen, 'playing');
  assert.deepEqual(actions.at(-1), { type: 'restart' });
  key(dom, 'Escape');
  click(dom, buttonByText(root, 'Quit to title'));
  assert.equal(state.screen, 'start');
  assert.deepEqual(actions.at(-1), { type: 'quit' });
  // Escape does nothing on the start screen.
  key(dom, 'Escape');
  assert.equal(state.screen, 'start');
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: radio controls and the volume slider emit radio actions', () => {
  const { dom, root, state, actions, ui } = mountFresh();
  state.screen = 'playing';
  ui.render();
  const byAction = (name) => root.querySelector(`.taxi-hud button[data-action="${name}"]`);
  click(dom, byAction('radio-next'));
  click(dom, byAction('radio-prev'));
  click(dom, byAction('radio-toggle'));
  click(dom, byAction('radio-volume-up'));
  click(dom, byAction('radio-volume-down'));
  const slider = root.querySelector('.taxi-radio-volume');
  slider.value = '40';
  slider.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(actions, [
    { type: 'radio-next' },
    { type: 'radio-prev' },
    { type: 'radio-toggle' },
    { type: 'radio-volume', volume: 0.9 },
    { type: 'radio-volume', volume: 0.7 },
    { type: 'radio-volume', volume: 0.4 },
  ]);
  // R cycles the station while driving.
  actions.length = 0;
  key(dom, 'r');
  assert.deepEqual(actions, [{ type: 'radio-next' }]);
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: the language control swaps labels between English, French and German', () => {
  const { dom, root, state, actions, ui } = mountFresh();
  const frButton = root.querySelector('.taxi-start-card .taxi-lang-btn[data-lang="fr"]');
  click(dom, frButton);
  assert.equal(state.language, 'fr');
  assert.deepEqual(actions, [{ type: 'language', language: 'fr' }]);
  assert.equal(root.querySelector('.taxi-title').textContent, getTaxiLabels('fr').title);
  assert.equal(buttonByText(root, getTaxiLabels('fr').startShift).dataset.action, 'start');
  click(dom, root.querySelector('.taxi-start-card .taxi-lang-btn[data-lang="de"]'));
  assert.equal(root.querySelector('.taxi-title').textContent, getTaxiLabels('de').title);
  // The pause menu carries the same translated labels.
  state.screen = 'playing';
  key(dom, 'Escape');
  assert.equal(root.querySelector('.taxi-pause .taxi-menu-title').textContent, getTaxiLabels('de').pauseTitle);
  assert.equal(buttonByText(root, getTaxiLabels('de').resume).dataset.action, 'resume');
  // Back to English for the rest of the suite.
  click(dom, root.querySelector('.taxi-pause .taxi-lang-btn[data-lang="en"]'));
  assert.equal(root.querySelector('.taxi-pause .taxi-menu-title').textContent, 'Paused');
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: no label or rendered UI text contains Arabic script', () => {
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  for (const text of allTaxiLabelStrings()) {
    assert.ok(!arabic.test(text), `label must not contain Arabic script: ${text}`);
  }
  const { dom, root, state, ui } = mountFresh();
  state.screen = 'playing';
  state.fare = {
    passenger: 'Lucía', creature: 'jaguar-moth alebrije',
    pickup: 'Florería del Cempasúchil', dropoff: 'Teatro de los Recuerdos',
    reward: 80, tipPossible: 25, timerS: 42, totalS: 65, phase: 'dropoff',
  };
  state.nav = { angleDeg: 0, distanceM: 100 };
  for (const language of ['en', 'fr', 'de']) {
    state.language = language;
    ui.render();
    state.screen = 'paused';
    ui.render();
    state.screen = 'gameover';
    ui.render();
    state.screen = 'playing';
    assert.ok(!arabic.test(root.textContent), `rendered ${language} UI must not contain Arabic script`);
  }
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: the summary screen reports the night totals and the shift outcome', () => {
  const { dom, root, state, ui } = mountFresh();
  state.stats = { fares: 7, lost: 1, tips: 96, earned: 842, distanceM: 6300, shiftS: 695, bestTip: 24 };
  state.outcome = 'shift-complete';
  state.screen = 'gameover';
  ui.render();
  const rows = [...root.querySelectorAll('.taxi-summary dd')].map((dd) => dd.textContent);
  assert.deepEqual(rows, ['7', '1', '$96.00', '$842.00', '$24.00', '6.3 km', '11:35']);
  assert.equal(root.querySelector('.taxi-gameover .taxi-menu-title').textContent, 'Shift complete');
  state.outcome = 'fired';
  ui.render();
  assert.equal(root.querySelector('.taxi-gameover .taxi-menu-title').textContent, 'Shift over · fares left waiting');
  assert.equal(root.querySelector('.taxi-start').hidden, true);
  assert.equal(root.querySelector('.taxi-hud').hidden, true);
  const again = buttonByText(root, 'Drive again');
  assert.equal(again.dataset.action, 'restart');
  ui.dispose();
  dom.window.close();
});

test('tx3 UI: notices appear as capped, aria-live toasts', () => {
  const { dom, root, state, ui } = mountFresh();
  state.screen = 'playing';
  ui.render();
  const toasts = root.querySelector('.taxi-toasts');
  assert.equal(toasts.getAttribute('aria-live'), 'polite');
  for (let i = 0; i < 6; i += 1) ui.toast(`tip ${i}`, 'tip');
  assert.equal(toasts.childElementCount, 4, 'toasts are capped');
  assert.equal(toasts.lastElementChild.textContent, 'tip 5');
  // state.notice is surfaced once, then not repeated.
  state.notice = 'Fare accepted';
  ui.render();
  ui.render();
  assert.equal(toasts.lastElementChild.textContent, 'Fare accepted');
  assert.equal([...toasts.children].filter((t) => t.textContent === 'Fare accepted').length, 1);
  ui.dispose();
  dom.window.close();
});

test('tx3 format helpers: money, timer and distance strings are deterministic', () => {
  assert.equal(formatMoney(0), '$0.00');
  assert.equal(formatMoney(1234.5), '$1,234.50');
  assert.equal(formatMoney(1234567.891), '$1,234,567.89');
  assert.equal(formatMoney(Number.NaN), '$0.00');
  assert.equal(formatTimer(65), '1:05');
  assert.equal(formatTimer(0), '0:00');
  assert.equal(formatTimer(-4), '0:00');
  assert.equal(formatDistance(240), '240 m');
  assert.equal(formatDistance(999.4), '999 m');
  assert.equal(formatDistance(1234), '1.2 km');
});

// ---------------------------------------------------------------------------
// Radio tests (mock AudioContext)
// ---------------------------------------------------------------------------

test('tx3 radio: three original stations schedule synthesised loops within the voice cap', () => {
  const { ctx, created } = createMockAudioContext();
  const radio = createRadio(ctx, { manual: true, voiceCap: 24 });
  assert.deepEqual(radio.stations.map((s) => s.name), ['Cempasúchil FM', 'Xibalba Radio', 'Alebrije Beat']);
  assert.equal(radio.stations.length, 3);
  radio.play();
  assert.equal(radio.playing, true);
  // Pump two full cumbia loops (32 sixteenths at 104 bpm ≈ 7.4 s).
  for (let i = 0; i < 80; i += 1) {
    ctx.currentTime += 0.12;
    radio.update();
    assert.ok(radio.activeVoices() <= radio.voiceCap, 'voice cap holds');
  }
  assert.ok(radio.scheduledSteps >= 32, 'a full loop was scheduled');
  assert.ok(created.oscillators.length > 30, 'melody and bass voices are synthesised oscillators');
  assert.ok(created.bufferSources.length > 8, 'percussion uses the shared noise buffer');
  assert.equal(created.buffers.length, 1, 'one shared noise buffer for every station');
  // Nodes free themselves: few of the early voices are still sounding.
  const stillSounding = created.oscillators.filter((o) => o.stoppedAt === null).length;
  assert.ok(stillSounding <= radio.voiceCap, 'voices stop themselves after their envelope');
  radio.dispose();
});

test('tx3 radio: switching stations changes the scheduled pattern and chatter rotates host to news', () => {
  const { ctx, created } = createMockAudioContext();
  const radio = createRadio(ctx, { manual: true });
  radio.play();
  const collect = () => {
    const before = created.oscillators.length;
    for (let i = 0; i < 20; i += 1) {
      ctx.currentTime += 0.12;
      radio.update();
    }
    return created.oscillators.slice(before).map((o) => Math.round(o.frequency.events[0]?.[1] ?? 0));
  };
  const cumbia = collect();
  radio.next();
  assert.equal(radio.stationIndex, 1);
  const xibalba = collect();
  assert.notDeepEqual(cumbia, xibalba, 'station two schedules a different pattern');
  radio.setStation(2);
  assert.equal(radio.stationIndex, 2);
  const alebrije = collect();
  assert.notDeepEqual(xibalba, alebrije, 'station three schedules a different pattern');
  radio.prev();
  radio.prev();
  assert.equal(radio.stationIndex, 0, 'wraps backwards through three stations');
  // Chatter: host first, then news, rotating lines every two slots (15 s each).
  const first = radio.chatter();
  assert.equal(first.kind, 'host');
  assert.ok(first.text.length > 10, 'chatter lines are real copy');
  ctx.currentTime += 15;
  const second = radio.chatter();
  assert.equal(second.kind, 'news');
  ctx.currentTime += 15;
  const third = radio.chatter();
  assert.equal(third.kind, 'host');
  assert.notEqual(third.text, first.text, 'host lines rotate');
  radio.dispose();
});

test('tx3 radio: volume, mute and dispose control the output bus cleanly', () => {
  const { ctx, created } = createMockAudioContext();
  const radio = createRadio(ctx, { manual: true });
  const bus = created.gains[0];
  radio.setVolume(0.5);
  assert.ok(Math.abs(bus.gain.value - 0.45) < 1e-6, 'volume maps onto the output bus');
  radio.mute(true);
  assert.equal(bus.gain.value, 0);
  radio.mute(false);
  assert.ok(bus.gain.value > 0.3);
  radio.play();
  for (let i = 0; i < 10; i += 1) {
    ctx.currentTime += 0.12;
    radio.update();
  }
  const before = radio.scheduledSteps;
  radio.dispose();
  radio.update();
  assert.equal(radio.scheduledSteps, before, 'dispose stops all scheduling');
  radio.play();
  assert.equal(radio.playing, false, 'a disposed radio cannot restart');
  assert.equal(bus.connectedTo, null, 'the output bus is disconnected');
  // Voice stealing at a tiny cap keeps the graph bounded.
  const second = createMockAudioContext();
  const tiny = createRadio(second.ctx, { manual: true, voiceCap: 6 });
  tiny.play();
  for (let i = 0; i < 120; i += 1) {
    second.ctx.currentTime += 0.02;
    tiny.update();
    assert.ok(tiny.activeVoices() <= 6, 'voice cap of 6 is enforced');
  }
  assert.ok(second.created.oscillators.length + second.created.bufferSources.length > 20, 'stealing frees old voices, not new ones');
  tiny.dispose();
});

// ---------------------------------------------------------------------------
// Engine + horn tests (mock AudioContext)
// ---------------------------------------------------------------------------

test('tx3 audio: the engine voice set is fixed-size, rpm retunes it and the horn ducks and releases', async () => {
  const { ctx, created } = createMockAudioContext();
  const engine = createEngineAudio(ctx);
  engine.start();
  assert.equal(engine.running, true);
  assert.equal(created.oscillators.length, 3, 'two saws + one sub, fixed at start');
  assert.equal(created.bufferSources.length, 1, 'one looping noise layer');
  engine.setRpm(0.8);
  const saw = created.oscillators[0];
  const tuned = saw.frequency.events.filter((e) => e[0] === 'target' && Math.abs(e[1] - (38 + 0.8 * 96)) < 1e-6);
  assert.ok(tuned.length > 0, 'rpm retunes the saws (38 + rpm·96 Hz)');
  engine.setSpeed(90);
  const noise = created.bufferSources[0];
  assert.equal(noise.loop, true, 'road noise loops');
  // Horn: two square tones that duck the engine bus, then release.
  const master = created.gains[0];
  engine.setVolume(0.5);
  engine.horn(true);
  assert.equal(created.oscillators.length, 5, 'horn adds two oscillators');
  assert.ok(master.gain.value < 0.4, 'the engine bus ducks while the horn sounds');
  engine.horn(false);
  assert.ok(Math.abs(master.gain.value - 0.5) < 1e-6, 'the duck releases with the horn');
  // honk() self-releases.
  engine.honk(0.05);
  assert.equal(created.oscillators.length, 7);
  await wait(420);
  const hornVoices = created.oscillators.slice(5);
  assert.ok(hornVoices.every((o) => o.stoppedAt !== null), 'honk voices stop after release');
  engine.dispose();
  assert.ok(created.oscillators.every((o) => o.stoppedAt !== null), 'dispose stops every voice');
  assert.equal(engine.running, false);
});

// ---------------------------------------------------------------------------
// Numeric report figures (transcribed into src/taxi/tx3/REPORT.md)
// ---------------------------------------------------------------------------

test('tx3 numbers: mount, render and audio node budgets hold', async (t) => {
  // DOM budgets (jsdom).
  const { dom, root, state, ui } = mountFresh();
  const t0 = performance.now();
  const { root: root2, ui: ui2 } = (() => {
    const scratch = dom.window.document.createElement('div');
    dom.window.document.body.append(scratch);
    return { root: scratch, ui: mountTaxiUI(scratch, state) };
  })();
  const mountMs = performance.now() - t0;
  const domNodes = root.querySelectorAll('*').length;

  state.screen = 'playing';
  state.fare = {
    passenger: 'Lucía', creature: 'jaguar-moth alebrije',
    pickup: 'Florería del Cempasúchil', dropoff: 'Teatro de los Recuerdos',
    reward: 80, tipPossible: 25, timerS: 42, totalS: 65, phase: 'dropoff',
  };
  state.nav = { angleDeg: 45, distanceM: 320 };
  for (let i = 0; i < 50; i += 1) ui.render(); // warm-up
  const renderStart = performance.now();
  const RENDERS = 1000;
  for (let i = 0; i < RENDERS; i += 1) {
    state.speedKph = 30 + (i % 80);
    state.fare = { ...state.fare, timerS: 40 - (i % 30) };
    ui.render();
  }
  const renderAvgUs = ((performance.now() - renderStart) * 1000) / RENDERS;

  // Audio budgets (mock graph).
  const radioRun = createMockAudioContext();
  const radio = createRadio(radioRun.ctx, { manual: true });
  radio.play();
  const stepsBefore = radio.scheduledSteps;
  const nodesBefore = radioRun.created.oscillators.length + radioRun.created.bufferSources.length;
  const loopSeconds = (60 / 104 / 4) * 32; // two cumbia bars
  for (let i = 0; i < Math.ceil(loopSeconds / 0.12); i += 1) {
    radioRun.ctx.currentTime += 0.12;
    radio.update();
  }
  const nodesPerLoop =
    radioRun.created.oscillators.length + radioRun.created.bufferSources.length - nodesBefore;
  const stepsPerLoop = radio.scheduledSteps - stepsBefore;
  radio.dispose();

  const engineRun = createMockAudioContext();
  const engine = createEngineAudio(engineRun.ctx);
  engine.start();
  const enginePersistent =
    engineRun.created.oscillators.length + engineRun.created.bufferSources.length;
  engine.dispose();

  const labelCount = allTaxiLabelStrings().length;

  t.diagnostic(`mount_ms=${mountMs.toFixed(2)}`);
  t.diagnostic(`dom_nodes=${domNodes}`);
  t.diagnostic(`render_avg_us=${renderAvgUs.toFixed(1)}`);
  t.diagnostic(`radio_nodes_per_2bar_loop=${nodesPerLoop}`);
  t.diagnostic(`radio_steps_per_2bar_loop=${stepsPerLoop}`);
  t.diagnostic(`radio_shared_noise_buffers=${radioRun.created.buffers.length}`);
  t.diagnostic(`engine_persistent_voices=${enginePersistent}`);
  t.diagnostic(`label_strings=${labelCount}`);

  assert.ok(mountMs < 250, `mount ${mountMs.toFixed(1)} ms stays under 250 ms`);
  assert.ok(domNodes < 500, `DOM stays under 500 nodes (${domNodes})`);
  assert.ok(renderAvgUs < 2000, `render averages ${renderAvgUs.toFixed(1)} µs, well under 2 ms`);
  assert.ok(nodesPerLoop <= 80, `radio creates ${nodesPerLoop} voices per loop (budget 80)`);
  assert.ok(enginePersistent <= 4, `engine keeps ${enginePersistent} persistent voices (budget 4)`);

  ui2.dispose();
  root2.remove();
  ui.dispose();
  dom.window.close();
});

// ---------------------------------------------------------------------------
// Demo harness smoke (no audio in jsdom: the harness must still mount).
// ---------------------------------------------------------------------------

test('tx3 demo harness mounts the full lane without audio support', async () => {
  const dom = new JSDOM(
    '<!doctype html><html><body><div id="taxi-root"></div><div id="demo-explicit"></div></body></html>',
    { url: 'https://example.test' },
  );
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Element = dom.window.Element;
  globalThis.requestAnimationFrame = () => 0;
  const demoMod = await import(await sourceURL(url('../src/taxi/tx3/demo.ts')));
  const autoRoot = dom.window.document.getElementById('taxi-root');
  if (!autoRoot.querySelector('.taxi-ui')) {
    // The module boots on DOMContentLoaded when the page was still parsing.
    dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded', { bubbles: true }));
  }
  assert.ok(autoRoot.querySelector('.taxi-ui'), 'the module auto-boots into #taxi-root');
  // Explicit mount (what the preview page uses) reaches the playing HUD.
  const root = dom.window.document.getElementById('demo-explicit');
  const demo = demoMod.mountTaxiDemo(root);
  assert.ok(root.querySelector('.taxi-ui'), 'the demo mounts the taxi UI');
  assert.equal(demo.state.screen, 'start');
  root.querySelector('[data-action="start"]').click();
  assert.equal(demo.state.screen, 'playing');
  demo.dispose();
  assert.equal(root.querySelector('.taxi-ui'), null, 'dispose removes the overlay');
  dom.window.close();
});
