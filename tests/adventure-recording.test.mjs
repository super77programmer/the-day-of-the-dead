import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecordingCanvas } from '../src/adventure/recording-canvas.mjs';

function fixture() {
  const source = { width: 640, height: 360 };
  const draws = [], cancelled = [], errors = [];
  let heartbeat;
  const canvas = { getContext: () => ({ drawImage: (...args) => draws.push(args) }), captureStream() {} };
  const surface = createRecordingCanvas(source, {
    document: { createElement: () => canvas },
    setInterval: fn => { heartbeat = fn; return 17; },
    clearInterval: id => cancelled.push(id),
    onError: error => errors.push(error),
  });
  return { source, canvas, surface, draws, cancelled, errors, beat: () => heartbeat() };
}

test('recording surface copies live WebGL only on rendered frames and repeats stationary shots', () => {
  const f = fixture();
  f.surface.startHeartbeat();
  f.surface.startHeartbeat();
  f.beat();
  assert.equal(f.draws.length, 0);
  f.surface.captureFrame();
  assert.deepEqual(f.draws[0], [f.source, 0, 0, 640, 360]);
  f.source.width = 320; // fixed export size even if the live renderer resizes
  f.surface.captureFrame();
  assert.deepEqual(f.draws[1], [f.source, 0, 0, 640, 360]);
  f.beat();
  assert.deepEqual(f.draws[2], [f.canvas, 0, 0]);
  assert.equal(f.surface.frames, 2);
  f.surface.dispose(); f.surface.dispose(); f.surface.captureFrame(); f.beat();
  assert.deepEqual(f.cancelled, [17]);
  assert.equal(f.draws.length, 3);
});

test('capture failure stops the heartbeat and reports exactly once', () => {
  let tick, calls = 0, cancelled = 0;
  const surface = createRecordingCanvas({ width: 5, height: 5 }, {
    document: { createElement: () => ({ getContext: () => ({ drawImage() { throw Error('context lost'); } }), captureStream() {} }) },
    setInterval: fn => { tick = fn; return 1; }, clearInterval: () => cancelled++, onError: () => calls++,
  });
  surface.startHeartbeat(); surface.captureFrame(); surface.captureFrame(); tick();
  assert.equal(calls, 1); assert.equal(cancelled, 1); assert.equal(surface.frames, 0);
});

test('recording rejects missing dimensions and unsupported capture', () => {
  assert.throws(() => createRecordingCanvas({ width: 0, height: 0 }, { document: {} }), /visible size/);
  assert.throws(() => createRecordingCanvas({ width: 1, height: 1 }, { document: { createElement: () => ({ getContext: () => null }) } }), /unavailable/);
});
