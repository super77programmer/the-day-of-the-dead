import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sourceURL} from './helpers/source-loader.mjs';
import {
  BELL_TOWER,
  MARKET_CENTRE,
  STRIDE,
  ambientPresence,
  createStepMeter,
  duskAmount,
  nightAmount,
  surfaceFor,
} from '../src/ambient-soundscape-model.mjs';

const load=f=>sourceURL(new URL('../'+f,import.meta.url).pathname).then(u=>import(u));
const {createAmbientSoundscape}=await load('src/ambient-soundscape.ts');

// ---------- pure model ----------

test('dusk and night are inferred from journey progress and stay in 0..1', () => {
  assert.equal(duskAmount(0.5), 0);
  assert.equal(duskAmount(0.99), 1);
  assert.ok(duskAmount(0.88) > 0 && duskAmount(0.88) < 1);
  let last = -1;
  for (let p = 0.8; p <= 1; p += 0.01) {
    const d = duskAmount(p);
    assert.ok(d >= last - 1e-12 && d >= 0 && d <= 1, `dusk not monotonic at ${p}`);
    last = d;
  }
  assert.equal(nightAmount(0.9), 0, 'no fireworks before night');
  assert.equal(nightAmount(0.98), 1);
});

test('market murmur is strongest in the market and gone far away', () => {
  const inside = ambientPresence({position: [MARKET_CENTRE.x, 1.75, MARKET_CENTRE.z], chapter: 'market'});
  assert.equal(inside.murmur, 1);
  const far = ambientPresence({position: [-60, 1.75, -10], progress: 0.3, chapter: 'street'});
  assert.equal(far.murmur, 0);
});

test('church bells need dusk and sound only near the tower', () => {
  const nearTower = {position: [BELL_TOWER.x, 1.75, BELL_TOWER.z], progress: 0.95, chapter: 'market'};
  assert.ok(ambientPresence(nearTower).bells > 0.99);
  assert.equal(ambientPresence({...nearTower, progress: 0.4}).bells, 0, 'no bells by day');
  assert.equal(ambientPresence({position: [200, 1.75, 200], progress: 0.95, chapter: 'garden'}).bells, 0);
});

test('fireworks only after dark', () => {
  assert.equal(ambientPresence({progress: 0.9}).fireworks, 0);
  assert.equal(ambientPresence({progress: 0.99}).fireworks, 1);
});

test('underworld silences every town layer', () => {
  const p = ambientPresence({position: [BELL_TOWER.x, 0, BELL_TOWER.z], progress: 0.99, chapter: 'market', underworld: true});
  assert.deepEqual([p.murmur, p.bells, p.fireworks], [0, 0, 0]);
});

test('footstep surfaces follow the chapter, with stone as the fallback', () => {
  assert.equal(surfaceFor('market'), 'cobble');
  assert.equal(surfaceFor('playroom'), 'wood');
  assert.equal(surfaceFor('cemetery'), 'grass');
  assert.equal(surfaceFor('no-such-chapter'), 'stone');
});

test('step meter counts whole strides, carries the remainder, and ignores teleports', () => {
  const m = createStepMeter();
  assert.equal(m.feed(STRIDE), 1);
  assert.equal(m.feed(0.4), 0);
  assert.equal(m.feed(0.4), 1, 'remainder carries across updates');
  assert.equal(m.feed(0.2), 0, 'the 0.18 m carry plus 0.2 m is still under a stride');
  assert.equal(m.feed(5), 0, 'a jump larger than the limit is a teleport');
  assert.equal(m.feed(-1), 0);
  assert.equal(m.feed(Number.NaN), 0);
  assert.equal(m.feed(2.6), 0, 'just over the limit is still a teleport');
  assert.equal(m.feed(1.5), 3, 'the largest accepted update yields whole strides only');
  m.reset();
  assert.equal(m.feed(STRIDE * 0.9), 0, 'reset clears the carry');
});

// ---------- audio module with a fake AudioContext ----------

function makeParam(value = 0) {
  return {
    value,
    calls: [],
    setValueAtTime(v){this.value = v;},
    linearRampToValueAtTime(){},
    exponentialRampToValueAtTime(){},
    setTargetAtTime(v, t, tc){this.value = v; this.calls.push({v, t, tc});},
  };
}

function makeFakeContext() {
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    nodes: [],
    sources: [],
    createGain(){return this._node({gain: makeParam(1)}, 'gain');},
    createBiquadFilter(){return this._node({type: 'lowpass', frequency: makeParam(0), Q: makeParam(1)}, 'filter');},
    createStereoPanner(){return this._node({pan: makeParam(0)}, 'panner');},
    createOscillator(){
      const n = this._node({type: 'sine', frequency: makeParam(0)}, 'osc');
      n.start = (t) => {n.startedAt = t;};
      n.stop = (t) => {n.stopAt = t;};
      this.sources.push(n);
      return n;
    },
    createBufferSource(){
      const n = this._node({buffer: null, loop: false, playbackRate: makeParam(1)}, 'buffer');
      n.start = (t) => {n.startedAt = t;};
      n.stop = (t) => {n.stopAt = t;};
      this.sources.push(n);
      return n;
    },
    createBuffer(_c, length){return {getChannelData: () => new Float32Array(length)};},
    _node(props, kind) {
      const n = {...props, kind, outs: [], disconnected: false, onended: null,
        connect(dest){this.outs.push(dest);return dest;},
        disconnect(){this.outs = []; this.disconnected = true;}};
      this.nodes.push(n);
      return n;
    },
  };
  return ctx;
}

/** Fires onended for every source whose scheduled stop has passed, as a real audio graph would. */
function endDue(ctx) {
  for (const s of ctx.sources) {
    if (s.stopAt !== undefined && s.stopAt <= ctx.currentTime && s.onended && !s.ended) {
      s.ended = true;
      s.onended();
    }
  }
}

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const base = {position: [0, 1.75, 0], progress: 0.5, chapter: 'street', underworld: false, paused: false, musicGain: 0.1};

test('creates nothing until an unpaused update arrives (autoplay and enable rules)', () => {
  const ctx = makeFakeContext();
  const dest = {kind: 'limiter'};
  const amb = createAmbientSoundscape(ctx, dest, lcg(1));
  amb.update({...base, paused: true});
  amb.update({...base, musicGain: 0});
  amb.update({...base, underworld: true});
  assert.equal(ctx.nodes.length, 0, 'no audio nodes before a real start');
});

test('routes through the given destination and follows the music gain at half level', () => {
  const ctx = makeFakeContext();
  const dest = {kind: 'limiter'};
  const amb = createAmbientSoundscape(ctx, dest, lcg(2));
  amb.update({...base, musicGain: 0.12});
  const bus = ctx.nodes.find(n => n.kind === 'gain' && n.outs.includes(dest));
  assert.ok(bus, 'bus connects to the master destination');
  assert.ok(Math.abs(bus.gain.value - 0.06) < 1e-9, `bus at ${bus.gain.value}`);
});

test('pause, mute (zero gain), and underworld all fade the bus to zero and stop new events', () => {
  for (const off of [{paused: true}, {musicGain: 0}, {underworld: true}]) {
    const ctx = makeFakeContext();
    const dest = {kind: 'limiter'};
    const amb = createAmbientSoundscape(ctx, dest, lcg(3));
    amb.update(base);
    ctx.currentTime = 1;
    amb.update({...base, ...off});
    const bus = ctx.nodes.find(n => n.kind === 'gain' && n.outs.includes(dest));
    assert.equal(bus.gain.value, 0, `bus fades to zero for ${JSON.stringify(off)}`);
  }
});

test('the voice cap holds over a long walk through night, and every voice releases', () => {
  const ctx = makeFakeContext();
  const amb = createAmbientSoundscape(ctx, {kind: 'limiter'}, lcg(4));
  let peak = 0, created = 0;
  let pos = [BELL_TOWER.x, 1.75, BELL_TOWER.z + 4];
  for (let step = 0; step < 9000; step++) {
    ctx.currentTime = step * 0.12;
    // Walk back and forth near the tower at night: bells, fireworks, and footsteps all overlap.
    pos = [BELL_TOWER.x + Math.sin(step / 40) * 0.4, 1.75, BELL_TOWER.z + 4 + (step % 60) * 0.05];
    amb.update({...base, position: pos, progress: 0.99, chapter: 'cemetery', musicGain: 0.14});
    endDue(ctx);
    peak = Math.max(peak, amb.voices);
    created = ctx.sources.length;
  }
  assert.ok(peak <= 10, `peak voices ${peak} exceeded the cap`);
  assert.ok(peak >= 5, `expected overlapping voices, peak was ${peak}`);
  assert.ok(created > 200, `expected many one-shots, got ${created}`);
  // Let everything finish. Oscillators and buffer sources all have a bounded stop time, so they end.
  ctx.currentTime += 10;
  endDue(ctx);
  assert.equal(amb.voices, 0, 'all voices released');
  // Only bounded one-shots are checked. The noise bed and LFO have no stop time until dispose().
  const oneShots = ctx.sources.filter(s => s.stopAt !== undefined);
  assert.ok(oneShots.length > 200);
  for (const s of oneShots) assert.ok(s.ended, 'every one-shot released its nodes');
});

test('footsteps play only while the camera actually moves, not on a teleport', () => {
  const ctx = makeFakeContext();
  const amb = createAmbientSoundscape(ctx, {kind: 'limiter'}, lcg(5));
  amb.update({...base, position: [0, 1.75, 0], progress: 0.3, chapter: 'playroom'});
  const before = ctx.sources.length;
  for (let i = 0; i < 5; i++) {
    ctx.currentTime += 0.12;
    amb.update({...base, position: [0, 1.75, -0.2 * (i + 1)], progress: 0.3, chapter: 'playroom'});
  }
  assert.ok(ctx.sources.length > before, 'walking makes footstep noise');
  const afterWalk = ctx.sources.length;
  ctx.currentTime += 0.12;
  amb.update({...base, position: [40, 1.75, 40], progress: 0.3, chapter: 'playroom'});
  const teleportNoise = ctx.sources.length - afterWalk;
  assert.equal(teleportNoise, 0, 'a jump creates no footstep');
});

test('dispose stops the bed and disconnects the bus', () => {
  const ctx = makeFakeContext();
  const dest = {kind: 'limiter'};
  const amb = createAmbientSoundscape(ctx, dest, lcg(6));
  amb.update(base);
  const bus = ctx.nodes.find(n => n.kind === 'gain' && n.outs.includes(dest));
  amb.dispose();
  assert.equal(bus.disconnected, true);
  const loops = ctx.sources.filter(s => s.kind === 'buffer' && s.loop);
  assert.equal(loops.length, 1, 'one looping bed');
  assert.equal(amb.voices, 0);
});

test('module uses no per-frame or polling timers (low-CPU)', async () => {
  const text = await readFile(new URL('../src/ambient-soundscape.ts', import.meta.url), 'utf8');
  for (const banned of ['requestAnimationFrame', 'setInterval', 'setTimeout']) {
    assert.equal(text.includes(banned), false, `${banned} must not appear`);
  }
});
