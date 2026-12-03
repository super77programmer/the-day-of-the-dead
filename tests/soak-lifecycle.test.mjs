// Soak and regression tests for long sessions. "30 minutes" is simulated as counted steps
// (virtual time at a fixed frame or tick rate), not wall-clock waiting. Each test prints what
// it counted through assertions so a regression fails with a concrete leak or drift number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { sourceURL } from './helpers/source-loader.mjs';
import path from 'node:path';
import { createFrameBudget, renderProfile } from '../src/render-policy.mjs';
import { controlForKey, createHeldInputs, shouldAutoPauseOnHide, steerFromHeld } from '../src/input-lifecycle.mjs';
import { attachContextRecovery } from '../src/webgl-recovery.mjs';
import {
  answerQuestion,
  beginCrosscheck,
  createRallyState,
  observeDrive,
  questionFor,
  resetRallyState,
  taskFor,
} from '../src/mathsrally/model.mjs';

const root = path.resolve(import.meta.dirname, '..');

// Deterministic PRNG so every soak run is reproducible.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SESSION_SECONDS = 30 * 60;

// ---------------------------------------------------------------- frame budget + DPR

test('soak: 30 min of 60 fps frames with stalls and visibility flips keeps the frame-budget tier bounded', () => {
  const random = rng(7);
  const budget = createFrameBudget();
  let tierChanges = 0, previous = 0, maxTier = 0, samples = 0;
  let hidden = false;
  for (let second = 0; second < SESSION_SECONDS; second++) {
    if (random() < 0.02) hidden = !hidden; // tab flips a couple of times a minute
    for (let frame = 0; frame < 60; frame++) {
      const stall = random() < 0.01 ? 0.09 + random() * 0.3 : 1 / 60;
      const changed = budget.sample(stall, { quality: 'auto', active: !hidden, fps: 60 });
      if (changed) tierChanges++;
      const tier = budget.tier;
      assert.ok(Number.isInteger(tier) && tier >= 0 && tier <= 2, `tier ${tier} out of range at second ${second}`);
      if (tier !== previous) previous = tier;
      maxTier = Math.max(maxTier, tier);
      samples++;
    }
    if (second % 300 === 299) budget.reset(); // a mode switch resets the policy
  }
  assert.equal(samples, SESSION_SECONDS * 60);
  assert.ok(tierChanges < samples / 20, `tier thrash: ${tierChanges} changes over ${samples} samples`);
  assert.ok(maxTier <= 2);
});

test('soak: resizing across the desktop range keeps the pixel budget and DPR finite (no drift)', () => {
  const random = rng(11);
  for (let i = 0; i < 20000; i++) {
    const width = 320 + Math.floor(random() * 3520);
    const height = 240 + Math.floor(random() * 1920);
    const dpr = [1, 1.25, 1.5, 2, 3][Math.floor(random() * 5)];
    const quality = ['auto', 'balanced', 'high', 'low'][Math.floor(random() * 4)];
    const tier = Math.floor(random() * 3);
    const { ratio } = renderProfile({ width, height, dpr, quality, tier });
    assert.ok(Number.isFinite(ratio) && ratio >= 0.1 && ratio <= 2, `ratio ${ratio} for ${width}x${height} dpr ${dpr} ${quality}`);
    if (quality === 'auto' && ratio > 0.1) {
      const budget = tier === 2 ? 1200000 * 0.62 : tier === 1 ? 1200000 * 0.8 : 1200000;
      const constrained = (renderProfile({ width, height, dpr, quality, tier, coarse: true }).ratio);
      assert.ok(ratio * ratio * width * height <= budget * 1.0001 + 1, `auto pixel budget exceeded at ${width}x${height}`);
      assert.ok(constrained <= ratio + 1e-9, 'coarse/limited devices never get more pixels than desktop');
    }
  }
  // The two target desktop viewports stay at or below the desktop auto cap.
  assert.ok(renderProfile({ width: 1366, height: 768, dpr: 2 }).ratio <= 1.25);
  assert.ok(renderProfile({ width: 1920, height: 1080, dpr: 2 }).ratio <= 1.25);
});

// ---------------------------------------------------------------- held input + tab flips

test('soak: 30 min of random keys, pads, blur and tab flips never leaves a control stuck or steering out of range', () => {
  const random = rng(23);
  const inputs = createHeldInputs();
  const keys = ['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'ArrowUp', 'w', 'ArrowDown', 's', 'S'];
  const pressed = new Map(); // independent model of what the user physically holds
  let maxHeld = 0, autoPauses = 0;
  let started = true, paused = false, dialogOpen = false, autoPaused = false;
  for (let tick = 0; tick < SESSION_SECONDS * 10; tick++) {
    const roll = random();
    if (roll < 0.35) {
      const key = keys[Math.floor(random() * keys.length)];
      const control = controlForKey(key);
      inputs.set('key:' + key.toLowerCase(), control, true);
      pressed.set('key:' + key.toLowerCase(), control);
    } else if (roll < 0.7) {
      const key = keys[Math.floor(random() * keys.length)];
      inputs.set('key:' + key.toLowerCase(), controlForKey(key), false);
      pressed.delete('key:' + key.toLowerCase());
    } else if (roll < 0.72) {
      inputs.releaseAll(); pressed.clear(); // window blur
    } else if (roll < 0.74) {
      // Hidden tab: release everything, auto-pause only a live drive.
      inputs.releaseAll(); pressed.clear();
      if (shouldAutoPauseOnHide({ started, paused, dialogOpen })) { paused = true; autoPaused = true; autoPauses++; }
    } else if (roll < 0.75) {
      // Visible again: a pause that the tab caused reopens as a deliberate pause (dialog).
      if (autoPaused) { autoPaused = false; dialogOpen = true; }
    } else if (roll < 0.76) {
      // Deliberate pause / resume through the card; never clears a manual pause on tab flips.
      if (!dialogOpen) { paused = true; dialogOpen = true; } else if (paused) { paused = false; dialogOpen = false; }
    }
    const steer = steerFromHeld(inputs);
    assert.ok([-1, 0, 1].includes(steer), `steer ${steer}`);
    assert.equal(inputs.size, pressed.size, 'held map diverged from the physical model');
    maxHeld = Math.max(maxHeld, inputs.size);
  }
  assert.ok(maxHeld <= keys.length, `held sources grew without bound: ${maxHeld}`);
  assert.ok(autoPauses > 0, 'the soak exercised hidden-tab auto-pause');
  inputs.releaseAll();
  assert.equal(inputs.size, 0);
  assert.equal(inputs.active('gas') || inputs.active('brake') || inputs.active('left') || inputs.active('right'), false);
});

// ---------------------------------------------------------------- WebGL context recovery wiring

test('soak: 10,000 attach / context loss / restore / detach cycles leave no listeners behind', () => {
  class CountingTarget extends EventTarget {
    constructor() { super(); this.live = new Map(); }
    addEventListener(type, fn, opts) { if (!this.live.has(type)) this.live.set(type, new Set()); this.live.get(type).add(fn); return super.addEventListener(type, fn, opts); }
    removeEventListener(type, fn, opts) { this.live.get(type)?.delete(fn); return super.removeEventListener(type, fn, opts); }
    count() { let n = 0; for (const set of this.live.values()) n += set.size; return n; }
  }
  const canvas = new CountingTarget();
  let lost = 0, restored = 0;
  for (let i = 0; i < 10000; i++) {
    const detach = attachContextRecovery(canvas, { onLost: () => lost++, onRestored: () => restored++ });
    if (i % 3 === 0) {
      const event = new Event('webglcontextlost', { cancelable: true });
      canvas.dispatchEvent(event);
      assert.equal(event.defaultPrevented, true);
      canvas.dispatchEvent(new Event('webglcontextrestored'));
    }
    detach();
    assert.equal(canvas.count(), 0, `listeners left after cycle ${i}`);
  }
  assert.equal(lost, 3334);
  assert.equal(restored, 3334);
});

// ---------------------------------------------------------------- rally restart loop

function playFullRun(state) {
  for (let guard = 0; guard < 500 && !state.won; guard++) {
    const task = taskFor(state);
    if (task.type === 'gate') { observeDrive(state, { x: task.x, speed: 1 }); continue; }
    if (task.type === 'station') { observeDrive(state, { x: task.x, speed: 0 }); continue; }
    if (task.type === 'final-lap') { beginCrosscheck(state); observeDrive(state, { x: 24, speed: 1 }); continue; }
    const question = questionFor(state);
    if (!question) throw new Error(`stuck at task ${task.type}`);
    const result = answerQuestion(state, question.answer);
    assert.equal(result.correct, true, `correct answer rejected for ${question.type}`);
  }
  return state.won;
}

test('soak: 500 rally restart loops finish, reset to a fresh state, and keep the notebook arrays bounded', () => {
  const state = createRallyState();
  const fresh = createRallyState();
  let completedRuns = 0;
  for (let run = 0; run < 500; run++) {
    if (playFullRun(state)) completedRuns++;
    assert.ok(state.answers.length <= 40, `answers grew to ${state.answers.length}`);
    assert.ok(state.completedPieces.length <= 6, 'completed pieces bounded');
    const same = state;
    resetRallyState(same);
    assert.deepEqual(state, fresh, `restart run ${run} left stale state`);
  }
  assert.equal(completedRuns, 500);
});

test('rally restart keeps the same state object (the controller and HUD hold references to it)', () => {
  const state = createRallyState();
  const answers = state.answers, completed = state.completedPieces;
  playFullRun(state);
  resetRallyState(state);
  assert.equal(state.answers, answers, 'answers array is reused, not replaced');
  assert.equal(state.completedPieces, completed);
  assert.equal(state.won, false);
});

// ---------------------------------------------------------------- shared audio: start/stop + nodes

function makeAudioWorld() {
  const contexts = [];
  class Node {
    constructor(kind) { this.kind = kind; this.connections = new Set(); }
    connect(target) { this.connections.add(target); return target; }
    disconnect() { this.connections.clear(); }
  }
  class Param {
    constructor(value = 0) { this.value = value; }
    setValueAtTime(v) { this.value = v; }
    linearRampToValueAtTime(v) { this.value = v; }
    exponentialRampToValueAtTime(v) { if (v <= 0) throw new RangeError('target must be > 0'); this.value = v; }
    setTargetAtTime(v) { this.value = v; }
  }
  class Ctx {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = new Node('destination');
      this.nodes = [];
      this.compressors = 0;
      contexts.push(this);
    }
    make(kind, extra = {}) {
      if (this.state === 'closed') throw new Error(`${kind} created on a closed context`);
      const node = Object.assign(new Node(kind), extra);
      this.nodes.push(node);
      return node;
    }
    createOscillator() { return this.make('osc', { frequency: new Param(), type: 'sine', start() {}, stop() { this.onended?.(); } }); }
    createGain() { return this.make('gain', { gain: new Param(1) }); }
    createBiquadFilter() { return this.make('filter', { frequency: new Param(), Q: new Param(), type: 'lowpass' }); }
    createDynamicsCompressor() { this.compressors++; return this.make('compressor', { threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param() }); }
    resume() { this.state = 'running'; return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }
  return { contexts, Ctx };
}

test('soak: 30 min of beeps, gestures and session close/reopen cycles leave no audio nodes connected and no beeps on closed contexts', async () => {
  const { contexts, Ctx } = makeAudioWorld();
  globalThis.window = { AudioContext: Ctx };
  const audio = await import('../src/audio-manager.ts');
  const random = rng(31);
  let sessionCloses = 0;
  for (let second = 0; second < SESSION_SECONDS; second++) {
    const ctx = audio.getSharedAudioContext();
    if (ctx) ctx.currentTime = second;
    for (let beep = 0; beep < 3; beep++) {
      audio.sharedBeep(300 + beep * 110, 0.18, beep % 2 ? 'sawtooth' : 'sine', 0.05);
    }
    if (second % 10 === 0) audio.resumeSharedAudio();
    if (random() < 0.002) { audio.closeSharedAudio(); sessionCloses++; }
  }
  audio.closeSharedAudio();
  assert.equal(contexts.length, sessionCloses + 1, 'one live context per session, each closed once');
  for (const ctx of contexts) {
    assert.equal(ctx.state, 'closed');
    const stale = ctx.nodes.filter(node => node.connections.size > 0);
    assert.equal(stale.length, 0, `${stale.length} audio nodes still connected on a context (kinds: ${[...new Set(stale.map(n => n.kind))].join(',')})`);
    assert.ok(ctx.compressors <= 1, 'at most one limiter per context');
  }
  delete globalThis.window;
});

// ---------------------------------------------------------------- PS5 racing: mode switching in jsdom

test('soak: 30 min of PS5 racing open/close cycles (no-WebGL teacher path) leaves no window/document listeners, timers or animation frames', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
    url: 'https://example.test/',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  const globalsToCopy = ['window', 'document', 'HTMLElement', 'HTMLButtonElement', 'Element', 'Node', 'SVGElement', 'localStorage', 'getComputedStyle', 'KeyboardEvent', 'PointerEvent', 'Event', 'CustomEvent', 'navigator'];
  for (const key of globalsToCopy) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: key === 'window' ? window : window[key] });
  }

  // Count listeners on window/document and every timer/frame the module schedules.
  const listeners = { add: 0, remove: 0 };
  for (const target of [window, window.document]) {
    const add = target.addEventListener.bind(target), remove = target.removeEventListener.bind(target);
    target.addEventListener = (type, fn, opts) => { listeners.add++; return add(type, fn, opts); };
    target.removeEventListener = (type, fn, opts) => { listeners.remove++; return remove(type, fn, opts); };
  }
  const liveFrames = new Set(), liveTimers = new Set();
  const realRaf = window.requestAnimationFrame.bind(window), realCancelRaf = window.cancelAnimationFrame.bind(window);
  // Node's own timers sit underneath jsdom; wrappers must call them directly (jsdom calls the global timers).
  const nodeSetTimeout = globalThis.setTimeout, nodeClearTimeout = globalThis.clearTimeout;
  const realSetTimeout = nodeSetTimeout, realClearTimeout = nodeClearTimeout;
  const raf = cb => { let id; id = realRaf(t => { liveFrames.delete(id); cb(t); }); liveFrames.add(id); return id; };
  const caf = id => { liveFrames.delete(id); realCancelRaf(id); };
  const st = (fn, ms) => { let id; id = nodeSetTimeout(() => { liveTimers.delete(id); fn(); }, ms); liveTimers.add(id); return id; };
  const ct = id => { liveTimers.delete(id); nodeClearTimeout(id); };
  // Patch only the global bindings the module uses. Patching window.setTimeout itself would recurse,
  // because jsdom's own timer implementation calls window.setTimeout internally.
  globalThis.requestAnimationFrame = raf; globalThis.cancelAnimationFrame = caf;
  globalThis.setTimeout = st; globalThis.clearTimeout = ct;

  const { mountPs5RacingGame } = await import(await sourceURL(path.join(root, 'src/ps5-racing-game.ts')));
  const host = window.document.getElementById('host');
  const CYCLES = 60; // each cycle stands for a 30 s visit; 60 cycles ≈ 30 minutes of mode switching
  // Warm-up: jsdom's selector engine lazily registers its own document listeners on first query.
  // Measure only what the racing module registers, after that one-time setup.
  const warm = mountPs5RacingGame(host, () => {}, { startMath: true });
  warm.dispose();
  host.replaceChildren();
  const baseline = { add: listeners.add, remove: listeners.remove };
  for (let cycle = 0; cycle < CYCLES; cycle++) {
    const session = mountPs5RacingGame(host, () => {}, { startMath: true });
    // Let the drive run a few frames, as a visit would.
    await new Promise(resolve => realSetTimeout(resolve, 20));
    session.dispose();
    session.dispose(); // idempotent
    assert.equal(liveFrames.size, 0, `animation frame left running after cycle ${cycle}`);
    assert.equal(liveTimers.size, 0, `timer left running after cycle ${cycle}`);
    assert.equal(listeners.add - baseline.add, listeners.remove - baseline.remove, `listener imbalance after cycle ${cycle}`);
    host.replaceChildren();
  }
  assert.equal(listeners.add - baseline.add, listeners.remove - baseline.remove);
  globalThis.requestAnimationFrame = realRaf; globalThis.cancelAnimationFrame = realCancelRaf;
  globalThis.setTimeout = nodeSetTimeout; globalThis.clearTimeout = nodeClearTimeout;
  dom.window.close();
});

// ---------------------------------------------------------------- PS5 source guard: keep the shared context alive

test('the racing game does not tear down the shared audio context on dispose (city music and other modes share it)', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(path.join(root, 'src/ps5-racing-game.ts'), 'utf8');
  const dispose = source.slice(source.indexOf('dispose() {'));
  assert.ok(!dispose.includes('closeSharedAudio()'), 'dispose must not close the shared context');
  assert.ok(source.includes('resumeSharedAudio()'), 'the racing game still unlocks shared audio on gestures');
});
