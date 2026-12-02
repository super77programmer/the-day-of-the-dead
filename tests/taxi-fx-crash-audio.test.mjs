import test from 'node:test';
import assert from 'node:assert/strict';
import {createCrashSynth, crashVoice, CRASH_SOUND_MIN_SPEED} from '../src/taxi/fx/crash-audio.ts';

test('harder hits map to longer, louder, deeper voices', () => {
  const soft = crashVoice(3);
  const hard = crashVoice(16);
  assert.ok(hard.duration > soft.duration);
  assert.ok(hard.noiseGain > soft.noiseGain);
  assert.ok(hard.thumpHz < soft.thumpHz, 'the thump drops for a heavier hit');
  assert.ok(hard.noiseHz < soft.noiseHz, 'the crunch darkens');
  assert.ok(crashVoice(1000).noiseGain <= 0.73 + 1e-9, 'clamped at the top');
  assert.ok(crashVoice(-5).duration >= 0.36 - 1e-9, 'clamped at zero');
});

function fakeContext(overrides = {}) {
  const made = {buffers: 0, sources: 0, oscillators: 0, gains: 0, filters: 0, started: 0};
  const node = () => {
    const n = {
      connected: [],
      connect(target) { this.connected.push(target); return target; },
      start() { made.started++; },
      stop() {},
      gain: {value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}},
      frequency: {value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}},
    };
    return n;
  };
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 8000,
    destination: {name: 'destination'},
    createBuffer(channels, length) {
      made.buffers++;
      const data = new Float32Array(length);
      return {getChannelData: () => data};
    },
    createBufferSource() { made.sources++; return node(); },
    createOscillator() { made.oscillators++; return node(); },
    createGain() { made.gains++; return node(); },
    createBiquadFilter() { made.filters++; return node(); },
    ...overrides,
  };
  return {ctx, made};
}

test('a synthesized crash starts nodes on the context and reports the voice', () => {
  const {ctx, made} = fakeContext();
  const synth = createCrashSynth({getContext: () => ctx, getDestination: () => ({name: 'limiter'}), now: () => 0});
  assert.equal(synth.onImpact(12), true);
  assert.equal(synth.played, 1);
  assert.equal(made.sources, 1);
  assert.equal(made.oscillators, 2, 'thump and clank');
  assert.ok(made.gains >= 3);
  assert.equal(made.buffers, 1, 'the noise buffer is built once');
  synth.onImpact(12);
  assert.equal(made.buffers, 1, 'and reused afterwards');
});

test('impacts below the crash-sound speed make no sound', () => {
  const {ctx, made} = fakeContext();
  const synth = createCrashSynth({getContext: () => ctx, now: () => 0});
  assert.equal(synth.onImpact(CRASH_SOUND_MIN_SPEED - 0.1), false);
  assert.equal(made.sources, 0);
});

test('no context, a suspended context or a closed context means silence, never an error', () => {
  assert.equal(createCrashSynth({getContext: () => null, now: () => 0}).onImpact(12), false);
  const suspended = fakeContext({state: 'suspended'});
  assert.equal(createCrashSynth({getContext: () => suspended.ctx, now: () => 0}).onImpact(12), false);
  assert.equal(suspended.made.sources, 0, 'nothing queued while suspended');
  const closed = fakeContext({state: 'closed'});
  assert.equal(createCrashSynth({getContext: () => closed.ctx, now: () => 0}).onImpact(12), false);
  assert.equal(createCrashSynth({getContext: () => { throw new Error('no audio'); }, now: () => 0}).onImpact(12), false);
});

test('a context that refuses nodes is contained and does not count as an active voice', () => {
  const broken = fakeContext({createBufferSource() { throw new Error('refused'); }});
  const synth = createCrashSynth({getContext: () => broken.ctx, now: () => 0});
  assert.equal(synth.onImpact(12), false);
  assert.equal(synth.active, 0);
});

test('voices are capped and repeats are throttled, so a scrape cannot stack sound', () => {
  const {ctx} = fakeContext();
  let t = 0;
  const synth = createCrashSynth({getContext: () => ctx, voices: 2, minIntervalMs: 70, now: () => t});
  assert.equal(synth.onImpact(12), true);
  t = 10;
  assert.equal(synth.onImpact(12), false, 'within the minimum interval');
  t = 100;
  assert.equal(synth.onImpact(12), true);
  t = 200;
  assert.equal(synth.onImpact(12), false, 'the voice cap of two is reached');
  assert.equal(synth.active, 2);
});

test('disabled audio stays silent and can be re-enabled', () => {
  const {ctx, made} = fakeContext();
  const synth = createCrashSynth({getContext: () => ctx, now: () => 0});
  synth.setEnabled(false);
  assert.equal(synth.onImpact(12), false);
  assert.equal(made.sources, 0);
  synth.setEnabled(true);
  assert.equal(synth.onImpact(12), true);
});
