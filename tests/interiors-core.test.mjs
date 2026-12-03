import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../src/interiors/core/index.ts';

const {
  clamp, lerp, smoothstep, lerpAngle, lerpPose, insideBounds, insideRect, isFiniteVec,
  footprintFree, moveFootprint, LIGHTING_PRESETS, resolveLighting, blendLighting,
  toMapUnit, interiorMinimapMarker, exteriorMinimapMarker, doorwayMinimapMarker,
  exitPrompt, EXIT_PROMPT_MARGIN, SAVE_KEY, savePosition, loadPosition,
  SCHOOL_PC_BUDGET, resolveBudget, checkBudget, createLoadQueue,
  createInteriorRegistry, validateInterior,
  createTransitionController, transitionEndPose, FADE_OUT_SECONDS, FADE_IN_SECONDS, CAMERA_SECONDS,
  beginInterior, stepInterior, atExit, PLAYER_RADIUS, EYE_HEIGHT,
} = core;

// A 6 x 4 m room with a 1 m block in the middle-left.
function makeRoom(id = 'casa-test', overrides = {}) {
  return {
    id,
    label: 'Casa de prueba',
    building: 'Family home',
    doorway: { id: `${id}-door`, position: [10, 0, 10], yaw: 0, radius: 1.2 },
    exteriorSpawn: [10, 0, 12],
    spawn: { position: [0, 0, 0], yaw: Math.PI },
    bounds: { minX: -3, maxX: 3, minZ: -2, maxZ: 2, floorY: 0, ceilingY: 3 },
    obstacles: [{ minX: -2.5, maxX: -1.5, minZ: 0.5, maxZ: 1.5 }],
    exit: { position: [2.4, 0, -1.6], radius: 0.5 },
    lighting: 'candle-warm',
    ...overrides,
  };
}

function memoryStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    raw: m,
  };
}

test('geometry helpers clamp, interpolate and check bounds', () => {
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(clamp(-5, 0, 1), 0);
  assert.equal(lerp(0, 10, 0.25), 2.5);
  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(1), 1);
  assert.equal(smoothstep(0.5), 0.5);
  // Shortest arc: from 350deg to 10deg goes through 0, not through 180.
  const a = (350 * Math.PI) / 180;
  const b = (10 * Math.PI) / 180;
  assert.ok(Math.abs(lerpAngle(a, b, 0.5) - 0) < 1e-9 || Math.abs(lerpAngle(a, b, 0.5) - 2 * Math.PI) < 1e-9);
  const p = lerpPose({ x: 0, y: 0, z: 0, yaw: 0 }, { x: 2, y: 4, z: 6, yaw: 1 }, 0.5);
  assert.deepEqual([p.x, p.y, p.z, p.yaw], [1, 2, 3, 0.5]);
  assert.equal(insideBounds(makeRoom().bounds, 3, -2), true);
  assert.equal(insideBounds(makeRoom().bounds, 3.01, 0), false);
  assert.equal(insideRect({ minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, 0.5, 0.5), true);
  assert.equal(isFiniteVec([1, 2, 3]), true);
  assert.equal(isFiniteVec([1, NaN, 3]), false);
});

test('constants match the documented player body', () => {
  assert.equal(PLAYER_RADIUS, 0.35);
  assert.equal(EYE_HEIGHT, 1.6);
});

test('collision blocks walls and obstacles, and keeps the radius clear', () => {
  const w = { bounds: makeRoom().bounds, obstacles: makeRoom().obstacles };
  assert.equal(footprintFree(w, 0, 0, PLAYER_RADIUS), true);
  assert.equal(footprintFree(w, 2.9, 0, PLAYER_RADIUS), false, 'too close to the east wall');
  assert.equal(footprintFree(w, -2.0, 1.0, PLAYER_RADIUS), false, 'inside the obstacle');
  assert.equal(footprintFree(w, -1.0, 1.0, PLAYER_RADIUS), true);
});

test('movement slides along a wall when only one axis is blocked', () => {
  const w = { bounds: makeRoom().bounds, obstacles: [] };
  const r = moveFootprint(w, [0, 0, 0], [5, 0, 1], PLAYER_RADIUS);
  assert.equal(r.blockedX, true);
  assert.equal(r.blockedZ, false);
  assert.ok(r.position[0] <= 3 - PLAYER_RADIUS + 1e-9);
  assert.ok(r.position[2] > 0.9, 'z still advanced while x was blocked');
});

test('a thin obstacle cannot be tunnelled through in one long move', () => {
  const room = makeRoom('thin', { obstacles: [{ minX: -0.05, maxX: 0.05, minZ: -2, maxZ: 2 }] });
  const w = { bounds: room.bounds, obstacles: room.obstacles };
  const r = moveFootprint(w, [-2.5, 0, 0], [2.5, 0, 0], PLAYER_RADIUS);
  assert.ok(r.position[0] < -0.05 - PLAYER_RADIUS + 1e-6, 'stopped on the near side of the wall');
});

test('lighting presets are complete and intensity is clamped', () => {
  for (const id of ['candle-warm', 'dusk-cool', 'night-practical', 'bright-study']) {
    assert.equal(LIGHTING_PRESETS[id].id, id);
    assert.ok(LIGHTING_PRESETS[id].label.length > 0);
  }
  assert.equal(resolveLighting('candle-warm', 99).key.intensity, LIGHTING_PRESETS['candle-warm'].key.intensity * 1.5);
  assert.equal(resolveLighting('candle-warm', -1).ambient.intensity, 0);
  assert.equal(resolveLighting('candle-warm', NaN).ambient.intensity, LIGHTING_PRESETS['candle-warm'].ambient.intensity);
});

test('lighting blend is endpoint exact and monotonic in colour', () => {
  const a = resolveLighting('candle-warm');
  const b = resolveLighting('dusk-cool');
  assert.deepEqual(blendLighting(a, b, 0), a);
  assert.equal(blendLighting(a, b, 1).ambient.color, b.ambient.color);
  const mid = blendLighting(a, b, 0.5).ambient.intensity;
  assert.ok(mid > Math.min(a.ambient.intensity, b.ambient.intensity) && mid < Math.max(a.ambient.intensity, b.ambient.intensity));
});

test('minimap maps floor to unit square with +z up and reports visibility', () => {
  const r = { minX: -3, maxX: 3, minZ: -2, maxZ: 2 };
  const top = toMapUnit(r, 0, 2);
  assert.deepEqual([top.x, top.y, top.visible], [0.5, 0, true]);
  const outside = toMapUnit(r, 10, 0);
  assert.equal(outside.visible, false);
  assert.equal(outside.x, 1);
  const def = makeRoom();
  const m = interiorMinimapMarker(def, { x: 0, z: 0, yaw: 0 });
  assert.deepEqual([m.x, m.y, m.visible], [0.5, 0.5, true]);
  // yaw 0 faces +z, which is map-up, so the heading is 0.
  assert.equal(m.heading, 0);
  // yaw +pi/2 faces +x, which is clockwise, so the heading is 90.
  assert.ok(Math.abs(interiorMinimapMarker(def, { x: 0, z: 0, yaw: Math.PI / 2 }).heading - 90) < 1e-9);
  const ex = exteriorMinimapMarker({ minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, { x: 10, y: 0, z: 10, yaw: 0 });
  assert.equal(ex.x, 0.5);
  const dm = doorwayMinimapMarker({ minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, def);
  assert.equal(dm.visible, true);
});

test('exit prompt appears within radius plus margin and names the room', () => {
  const def = makeRoom();
  const near = exitPrompt(def, [2.4, 0, -1.6]);
  assert.equal(near.visible, true);
  assert.equal(near.text, 'Press E to leave Casa de prueba');
  const far = exitPrompt(def, [0, 0, 0]);
  assert.equal(far.visible, false);
  assert.equal(far.text, '');
  const edge = exitPrompt(def, [2.4 + def.exit.radius + EXIT_PROMPT_MARGIN - 0.01, 0, -1.6]);
  assert.equal(edge.visible, true);
});

test('position persistence round-trips and rejects bad data', () => {
  const def = makeRoom();
  const reg = createInteriorRegistry([def]);
  const store = memoryStorage();
  assert.equal(savePosition(store, { interiorId: def.id, position: [1, 0, 0.5], yaw: 0.25 }), true);
  assert.deepEqual(loadPosition(store, reg), { interiorId: def.id, position: [1, 0, 0.5], yaw: 0.25 });

  assert.equal(savePosition(null, { interiorId: null, position: [0, 0, 0], yaw: 0 }), false);
  assert.equal(loadPosition(null, reg), null);

  assert.equal(loadPosition(memoryStorage({ [SAVE_KEY]: '{not json' }), reg), null);
  assert.equal(loadPosition(memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 9, interiorId: null, position: [0, 0, 0], yaw: 0 }) }), reg), null);
  assert.equal(loadPosition(memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, interiorId: null, position: [NaN, 0, 0], yaw: 0 }) }), reg), null);
  assert.equal(loadPosition(memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, interiorId: 'gone', position: [0, 0, 0], yaw: 0 }) }), reg), null, 'unknown room');
});

test('a saved position outside the room falls back to the spawn', () => {
  const def = makeRoom();
  const reg = createInteriorRegistry([def]);
  const store = memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, interiorId: def.id, position: [99, 0, 99], yaw: 1 }) });
  const loaded = loadPosition(store, reg);
  assert.equal(loaded.interiorId, def.id);
  assert.deepEqual(loaded.position, def.spawn.position);
  assert.equal(loaded.yaw, def.spawn.yaw);
});

test('a throwing storage never throws out of the API', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); } };
  assert.equal(savePosition(bad, { interiorId: null, position: [0, 0, 0], yaw: 0 }), false);
  assert.equal(loadPosition(bad, createInteriorRegistry([])), null);
});

test('budget limits match the school-PC document and overrides are validated', () => {
  assert.equal(SCHOOL_PC_BUDGET.drawCalls, 1200);
  assert.equal(SCHOOL_PC_BUDGET.triangles, 1750000);
  assert.equal(SCHOOL_PC_BUDGET.lights, 16);
  assert.equal(SCHOOL_PC_BUDGET.particles, 3000);
  assert.equal(SCHOOL_PC_BUDGET.textureMiB, 24);
  assert.equal(resolveBudget({ drawCalls: 300 }).drawCalls, 300);
  assert.equal(resolveBudget({ drawCalls: -1 }).drawCalls, 1200);
  assert.equal(resolveBudget({ drawCalls: NaN }).drawCalls, 1200);
  assert.equal(resolveBudget(undefined).lights, 16);
});

test('checkBudget reports every line that is over, not just the first', () => {
  const ok = checkBudget({ drawCalls: 1000, triangles: 1000, lights: 4, particles: 0, textureMiB: 1 }, resolveBudget());
  assert.equal(ok.ok, true);
  const over = checkBudget({ drawCalls: 2000, triangles: 1, lights: 20, particles: 0, textureMiB: 30 }, resolveBudget());
  assert.equal(over.ok, false);
  assert.equal(over.violations.length, 3);
});

test('load queue spends at most the frame budget, always progresses, and drops failing steps', () => {
  let now = 0;
  const clock = () => now;
  const q = createLoadQueue({ frameBudgetMs: 4, clock });
  let steps = 0;
  q.enqueue([
    { name: 'slow', step: () => { steps++; now += 3; return steps >= 4; } },
    { name: 'boom', step: () => { throw new Error('bad asset'); } },
    { name: 'after', step: () => true },
  ]);
  const finished = q.pump();
  assert.equal(steps >= 1, true, 'at least one step ran');
  assert.ok(steps <= 2, 'budget stopped the first frame early');
  assert.equal(finished, 0);
  for (let i = 0; i < 10 && q.pending() > 0; i++) q.pump();
  assert.equal(q.pending(), 0);
  assert.equal(q.failed, 1);
  assert.equal(q.completed, 2);
  q.clear();
  assert.equal(q.pending(), 0);
});

test('registry validates definitions and rejects duplicates', () => {
  const reg = createInteriorRegistry([makeRoom('a-home'), makeRoom('b-home')]);
  assert.equal(reg.list().length, 2);
  assert.equal(reg.get('a-home').id, 'a-home');
  assert.equal(reg.get('missing'), undefined);
  assert.throws(() => createInteriorRegistry([makeRoom('dup'), makeRoom('dup')]), /duplicate interior id/);
  const shared = makeRoom('x');
  assert.throws(() => createInteriorRegistry([shared, makeRoom('y', { doorway: shared.doorway })]), /duplicate doorway id/);
});

test('validation names each problem: bad id, blocked spawn, outside exit, unknown lighting', () => {
  const problems = validateInterior(makeRoom('Bad Id', {
    spawn: { position: [0, 0, 0], yaw: 0 },
    obstacles: [{ minX: -0.5, maxX: 0.5, minZ: -0.5, maxZ: 0.5 }],
    exit: { position: [50, 0, 0], radius: 0.5 },
    lighting: 'nope',
  }));
  assert.ok(problems.some(p => /lowercase/.test(p)));
  assert.ok(problems.some(p => /spawn is blocked/.test(p)));
  assert.ok(problems.some(p => /exit is outside/.test(p)));
  assert.ok(problems.some(p => /unknown lighting/.test(p)));
  assert.deepEqual(validateInterior(makeRoom()), []);
  assert.throws(() => createInteriorRegistry([makeRoom('bad', { lighting: 'nope' })]), /Invalid interior registry/);
});

test('registry finds the nearest doorway within range only', () => {
  const near = makeRoom('near', { doorway: { id: 'd-near', position: [10, 0, 10], yaw: 0, radius: 1 } });
  const far = makeRoom('far', { doorway: { id: 'd-far', position: [30, 0, 30], yaw: 0, radius: 1 } });
  const reg = createInteriorRegistry([near, far]);
  assert.equal(reg.nearestDoorway([10.5, 0, 10], 2).id, 'near');
  assert.equal(reg.nearestDoorway([0, 0, 0], 2), null);
});

test('transition runs fade-out, camera, fade-in and swaps exactly once at black', () => {
  const def = makeRoom();
  const t = createTransitionController();
  assert.equal(t.start({ kind: 'enter', def }, { x: 10, y: EYE_HEIGHT, z: 12, yaw: 0 }), true);
  assert.equal(t.start({ kind: 'enter', def }, { x: 0, y: 0, z: 0, yaw: 0 }), false, 'no double start');
  assert.equal(t.state().locked, true);

  let swaps = 0;
  let sawCamera = false;
  let last;
  for (let i = 0; i < 200; i++) {
    const out = t.update(1 / 60);
    if (out.swapped) swaps++;
    if (out.state.phase === 'camera' && out.state.camera) sawCamera = true;
    last = out.state;
    if (last.phase === 'idle') break;
  }
  assert.equal(swaps, 1);
  assert.equal(sawCamera, true);
  assert.equal(last.phase, 'idle');
  assert.equal(last.locked, false);
  assert.equal(last.camera, null);
});

test('a single long frame cannot skip the swap or the fades', () => {
  const def = makeRoom();
  const t = createTransitionController();
  t.start({ kind: 'exit', def }, { x: 0, y: 1.6, z: 0, yaw: 0 });
  const out = t.update(10);
  assert.equal(out.swapped, true);
  assert.equal(out.state.phase, 'idle');
});

test('fade is 0 at start, reaches 1 at black, and clears during fade-in', () => {
  const def = makeRoom();
  const t = createTransitionController();
  t.start({ kind: 'enter', def }, { x: 0, y: 0, z: 0, yaw: 0 });
  assert.equal(t.state().fade, 0);
  const black = t.update(FADE_OUT_SECONDS);
  assert.equal(black.state.fade, 1);
  t.update(CAMERA_SECONDS);
  const mid = t.update(FADE_IN_SECONDS / 2);
  assert.ok(mid.state.fade > 0 && mid.state.fade < 1);
});

test('camera ends at the doorway pose for the target', () => {
  const def = makeRoom();
  const enter = transitionEndPose({ kind: 'enter', def });
  assert.deepEqual([enter.x, enter.z, enter.yaw], [0, 0, Math.PI]);
  const exit = transitionEndPose({ kind: 'exit', def });
  assert.deepEqual([exit.x, exit.z], [10, 12]);
  assert.equal(exit.y, EYE_HEIGHT);
});

test('cancel returns to idle at once', () => {
  const t = createTransitionController();
  t.start({ kind: 'enter', def: makeRoom() }, { x: 0, y: 0, z: 0, yaw: 0 });
  t.cancel();
  assert.equal(t.state().phase, 'idle');
  assert.equal(t.state().locked, false);
});

test('player moves stay in the room, ignore bad input, and detect the exit', () => {
  const def = makeRoom();
  let p = beginInterior(def);
  assert.deepEqual(p.position, def.spawn.position);
  p = stepInterior(def, p, [1, 0, 0.5], 0.3);
  assert.equal(p.yaw, 0.3);
  assert.ok(insideBounds(def.bounds, p.position[0], p.position[2]));
  const before = p.position;
  assert.equal(stepInterior(def, p, [NaN, 0, 0], 0), p);
  assert.equal(stepInterior(def, p, before, NaN), p);
  p = stepInterior(def, p, [100, 0, 0], 0);
  assert.ok(p.position[0] <= def.bounds.maxX - PLAYER_RADIUS + 1e-9, 'clamped to the wall');
  assert.equal(atExit(def, { interiorId: def.id, position: [2.4, 0, -1.6], yaw: 0 }), true);
  assert.equal(atExit(def, { interiorId: def.id, position: [0, 0, 0], yaw: 0 }), false);
});

test('public barrel exports the API other interior lanes need', () => {
  for (const name of [
    'createInteriorRegistry', 'createTransitionController', 'stepInterior', 'beginInterior',
    'resolveLighting', 'interiorMinimapMarker', 'exitPrompt', 'savePosition', 'loadPosition',
    'createLoadQueue', 'checkBudget', 'resolveBudget', 'SCHOOL_PC_BUDGET', 'PLAYER_RADIUS', 'EYE_HEIGHT',
  ]) {
    assert.notEqual(core[name], undefined, name);
  }
});
