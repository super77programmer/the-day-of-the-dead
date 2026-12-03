import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSharedAudioContext,
  getSharedMasterDestination,
  closeSharedAudio,
  sharedBeep,
} from '../src/audio-manager.ts';

function createMockAudioContext(initialState = 'running') {
  const created = { oscillators: [], gains: [], filters: [], compressors: [] };
  const makeParam = (initial = 0) => {
    const calls = [];
    return {
      value: initial,
      calls,
      setValueAtTime(v, t) { calls.push(['set', v, t]); this.value = v; },
      linearRampToValueAtTime(v, t) { calls.push(['linear', v, t]); this.value = v; },
      exponentialRampToValueAtTime(v, t) {
        if (v <= 0) throw new RangeError('exponentialRamp target must be > 0');
        calls.push(['exp', v, t]);
        this.value = v;
      },
      setTargetAtTime(v, t, tc) { calls.push(['target', v, t, tc]); this.value = v; },
    };
  };
  class MockAudioContext {
    constructor() {
      this.state = initialState;
      this.currentTime = 1.0;
      this.sampleRate = 44100;
      this.destination = { kind: 'destination' };
      this.closed = false;
      this.resumed = 0;
    }
    resume() { this.resumed++; return Promise.resolve(); }
    close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
    createDynamicsCompressor() {
      const node = {
        kind: 'compressor',
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
        connectedTo: null,
        connect(dest) { this.connectedTo = dest; return dest; },
        disconnect() { this.connectedTo = null; },
      };
      created.compressors.push(node);
      return node;
    }
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: makeParam(440),
        startedAt: null,
        stoppedAt: null,
        connectedTo: null,
        connect(dest) { this.connectedTo = dest; return dest; },
        disconnect() {},
        start(t) { this.startedAt = t; },
        stop(t) { this.stoppedAt = t; },
      };
      created.oscillators.push(node);
      return node;
    }
    createGain() {
      const node = {
        gain: makeParam(1),
        connectedTo: null,
        connect(dest) { this.connectedTo = dest; return dest; },
        disconnect() {},
      };
      created.gains.push(node);
      return node;
    }
    createBiquadFilter() {
      const node = {
        type: 'lowpass',
        frequency: makeParam(350),
        Q: makeParam(1),
        connectedTo: null,
        connect(dest) { this.connectedTo = dest; return dest; },
        disconnect() {},
      };
      created.filters.push(node);
      return node;
    }
  }
  return { MockAudioContext, created };
}

test('shared audio manager reuses one AudioContext and soft-limiting compressor, and closes cleanly', () => {
  const prev = globalThis.AudioContext;
  const { MockAudioContext, created } = createMockAudioContext('running');
  globalThis.AudioContext = MockAudioContext;
  try {
    closeSharedAudio();
    const ctx1 = getSharedAudioContext();
    const ctx2 = getSharedAudioContext();
    assert.ok(ctx1);
    assert.equal(ctx1, ctx2, 'single shared AudioContext');

    const dest1 = getSharedMasterDestination();
    const dest2 = getSharedMasterDestination();
    assert.equal(dest1, dest2, 'single shared limiter bus');
    assert.equal(created.compressors.length, 1);
    assert.equal(dest1.connectedTo, ctx1.destination);

    closeSharedAudio();
    assert.equal(ctx1.closed, true);
    const ctx3 = getSharedAudioContext();
    assert.notEqual(ctx3, ctx1, 'new context created after closeSharedAudio');
    closeSharedAudio();
  } finally {
    globalThis.AudioContext = prev;
  }
});

test('sharedBeep skips suspended (autoplay-blocked) context and uses soft attack + lowpass on sawtooth when running', () => {
  const prev = globalThis.AudioContext;
  const { MockAudioContext, created } = createMockAudioContext('suspended');
  globalThis.AudioContext = MockAudioContext;
  try {
    closeSharedAudio();
    sharedBeep(440, 0.15, 'sine', 0.06);
    assert.equal(created.oscillators.length, 0, 'does not queue stale beeps while suspended');

    const ctx = getSharedAudioContext();
    ctx.state = 'running';

    // Zero volume is a no-op
    sharedBeep(440, 0.15, 'sine', 0);
    assert.equal(created.oscillators.length, 0, 'zero volume does not schedule oscillator');

    // Sawtooth beep uses lowpass filter, clamped gain, soft attack, and limiter destination
    sharedBeep(180, 0.25, 'sawtooth', 0.9);
    assert.equal(created.oscillators.length, 1);
    assert.equal(created.filters.length, 1, 'sawtooth routed through lowpass filter');
    assert.equal(created.gains.length, 1);
    const gainCalls = created.gains[0].gain.calls;
    assert.equal(gainCalls[0][0], 'set');
    assert.equal(gainCalls[0][1], 0.0001, 'starts from near-zero to avoid click');
    assert.equal(gainCalls[1][0], 'linear');
    assert.ok(gainCalls[1][1] <= 0.22, 'volume clamped to prevent clipping');
    assert.equal(gainCalls[2][0], 'exp');
    assert.equal(created.gains[0].connectedTo, getSharedMasterDestination());
    closeSharedAudio();
  } finally {
    globalThis.AudioContext = prev;
  }
});

// Regression: the PS5 game used to call closeSharedAudio() on dispose, which closed the one app-wide context and
// silently stopped city music and ambience (they keep a reference to it). The 3D maths page also opened a second context.
test('academic modules share one audio context: the PS5 game never closes it and the 3D maths page uses the shared manager', async () => {
  const { readFile } = await import('node:fs/promises');
  const { fileURLToPath } = await import('node:url');
  const path = await import('node:path');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const ps5 = await readFile(path.join(root, 'src/ps5-racing-game.ts'), 'utf8');
  assert.ok(!ps5.includes('closeSharedAudio'), 'PS5 game does not close the shared context it shares with the page');
  const maths3d = await readFile(path.join(root, 'src/maths3d/game.ts'), 'utf8');
  assert.ok(maths3d.includes("from '../audio-manager'"), '3D maths page imports the shared audio manager');
  assert.ok(!/new\s+Ctor\(|new\s+AudioContext\(/.test(maths3d), '3D maths page does not create its own AudioContext');
});
