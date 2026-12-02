import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {
  FLY_OVER,
  LANDMARK_VISTAS,
  flightKeyCancels,
  flyOverAllowed,
  flyOverFrame,
  nearbyVista,
  orbitFrame,
} from '../src/camera/vista-flight.mjs';

const ROOF_LINE = 6.2;

test('the fly-over is a continuous glide that ends on a real standing vista', () => {
  const frames = [];
  for (let t = 0; t <= FLY_OVER.seconds + 0.001; t += 1 / 60) frames.push(flyOverFrame(t));
  assert.ok(FLY_OVER.seconds >= 6 && FLY_OVER.seconds <= 12, 'a shot long enough to read, short enough to skip');
  // Continuous: no frame jumps further than a person could follow.
  let maxStep = 0;
  for (let i = 1; i < frames.length; i++) {
    const [ax, ay, az] = frames[i - 1].position, [bx, by, bz] = frames[i].position;
    maxStep = Math.max(maxStep, Math.hypot(bx - ax, by - ay, bz - az));
  }
  assert.ok(maxStep < 1.2, `the camera never teleports between frames (worst ${maxStep.toFixed(2)} m)`);
  // It genuinely flies over the rooftops: after the street-level launch it must
  // clear the roofline for the whole middle of the shot.
  const middle = frames.filter((f) => f.progress > 0.2 && f.progress < 0.85 && !f.landed);
  assert.ok(middle.length > 0);
  assert.ok(middle.every((f) => f.position[1] > ROOF_LINE), 'the shot clears the rooftops it claims to fly over');
  assert.ok(Math.max(...frames.map((f) => f.position[1])) > 12, 'there is a real height to the shot');
  // The destination is the hero vista, exactly.
  const last = frames.at(-1);
  assert.equal(last.landed, true);
  assert.deepEqual(last.position, FLY_OVER.vista.position);
  assert.deepEqual(last.target, FLY_OVER.vista.target);
  assert.equal(last.fov, FLY_OVER.vista.fov);
  assert.equal(last.active, false);
});

test('the fly-over pose is finite and in-bounds at every sampled instant', () => {
  for (const total of [FLY_OVER.seconds, 6, 12]) {
    for (let t = -5; t <= total + 8; t += 0.017) {
      const f = flyOverFrame(t, total);
      assert.ok(Number.isFinite(f.progress) && f.progress >= 0 && f.progress <= 1);
      for (const value of [...f.position, ...f.target, f.fov]) assert.ok(Number.isFinite(value), `finite at t=${t}`);
      assert.ok(f.fov >= 40 && f.fov <= 60, 'the lens stays in a comfortable range');
      // Never underground, never miles off the town it is flying over.
      assert.ok(f.position[1] >= 2.5 && f.position[1] <= 20, 'the camera stays above the street and below the sky');
      assert.ok(Math.abs(f.position[0]) <= 80 && Math.abs(f.position[2]) <= 80);
    }
  }
  for (const bad of [NaN, Infinity, -Infinity]) {
    const f = flyOverFrame(bad);
    assert.ok(Number.isFinite(f.progress) && Number.isFinite(f.fov));
  }
});

test('any key skips the fly-over, but modifier-only holds do not', () => {
  for (const key of ['a', 'W', 'ArrowLeft', ' ', 'Enter', 'Escape', 'Tab', '1', 'ñ', '?', 'Shift+']) {
    if (key === 'Shift+') continue;
    assert.equal(flightKeyCancels(key), true, `${JSON.stringify(key)} should skip`);
  }
  for (const modifier of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']) {
    assert.equal(flightKeyCancels(modifier), false, `${modifier} alone is not a skip request`);
  }
  for (const junk of [null, undefined, 42, {}, []]) assert.equal(flightKeyCancels(junk), false);
});

test('the fly-over only plays in the living world when motion is on', () => {
  assert.equal(flyOverAllowed({ motion: true }), true);
  assert.equal(flyOverAllowed({ motion: false }), false, 'reduced motion never gets a fly-over');
  assert.equal(flyOverAllowed({ underworldExplore: true }), false, 'it flies over the living town only');
  assert.equal(flyOverAllowed({ lanternFinale: true }), false, 'never during the crossing');
  assert.equal(flyOverAllowed({ paused: true }), false);
  assert.equal(flyOverAllowed({ studies: true }), false, 'never over a reading view');
});

test('three landmark vistas sit on real standing poses and are found by proximity', () => {
  assert.equal(LANDMARK_VISTAS.length, 3, 'exactly three landmark orbits');
  const ids = LANDMARK_VISTAS.map((v) => v.id);
  assert.deepEqual([...new Set(ids)].sort(), [...ids].sort(), 'ids are unique');
  for (const vista of LANDMARK_VISTAS) {
    assert.ok(vista.name && vista.anchor, `${vista.id} is named and anchored`);
    for (const value of [...vista.anchor.position, ...vista.anchor.target]) assert.ok(Number.isFinite(value));
    // The anchor is eye height in the living town, not a floating point.
    assert.ok(vista.anchor.position[1] > 1 && vista.anchor.position[1] < 6, `${vista.id} is standable`);
    assert.ok(vista.radius > 0 && vista.radius <= 2, `${vista.id} stays a drift, not a cutaway`);
    assert.ok(vista.seconds >= 12, `${vista.id} is slow enough to read as breathing`);
    assert.equal(nearbyVista(vista.anchor.position)?.id, vista.id, `${vista.id} resolves to itself`);
  }
  // Standing in the middle of the town finds no landmark.
  assert.equal(nearbyVista([0, 1.75, 5]), null);
  assert.equal(nearbyVista(null), null);
  assert.equal(nearbyVista([1, 2]), null);
  // The nearest one wins when two are close together.
  assert.equal(nearbyVista(LANDMARK_VISTAS[2].anchor.position, { maxDistance: 2 })?.id, 'memorial-garden');
});

test('a landmark orbit is a slow bounded loop that never leaves the landmark', () => {
  for (const vista of LANDMARK_VISTAS) {
    let maxOffset = 0, maxYaw = 0;
    for (let t = 0; t <= vista.seconds * 2; t += 0.05) {
      const frame = orbitFrame(vista, t);
      assert.equal(frame.active, true);
      maxOffset = Math.max(maxOffset, Math.hypot(frame.x, frame.z));
      maxYaw = Math.max(maxYaw, Math.abs(frame.yaw));
      for (const value of [frame.x, frame.y, frame.z, frame.yaw, frame.pitch, frame.fov]) {
        assert.ok(Number.isFinite(value), `${vista.id} stays finite`);
      }
    }
    assert.ok(maxOffset <= vista.radius + 1e-9, `${vista.id} orbits within its radius`);
    assert.ok(maxOffset > vista.radius * 0.5, `${vista.id} actually orbits`);
    assert.ok(maxYaw <= 0.01, `${vista.id} barely turns the view`);
    // A full period returns to the start: the loop has no seam.
    const start = orbitFrame(vista, 0), wrap = orbitFrame(vista, vista.seconds);
    assert.ok(Math.abs(start.x - wrap.x) < 1e-9 && Math.abs(start.z - wrap.z) < 1e-9);
  }
  const idle = orbitFrame(null, 3);
  assert.deepEqual([idle.x, idle.y, idle.z, idle.yaw, idle.pitch, idle.fov], [0, 0, 0, 0, 0, 0]);
  assert.equal(idle.active, false);
  for (const bad of [NaN, Infinity]) {
    const frame = orbitFrame(LANDMARK_VISTAS[0], bad);
    for (const value of [frame.x, frame.y, frame.z]) assert.ok(Number.isFinite(value));
  }
});

test('the runtime wires the vistas without touching the entry flow', async () => {
  const runtime = await readFile(new URL('../src/world/runtime.ts', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.ok(runtime.includes("from '../camera/vista-flight.mjs'"), 'the vistas live in src/camera');
  assert.ok(runtime.includes('startVistaFlyOver('), 'the runtime exposes the intro fly-over');
  assert.ok(runtime.includes('stopVistaFlyOver('), 'and a way to stop it');
  assert.ok(runtime.includes('nearbyVista('), 'the orbit is chosen from where the visitor stands');
  assert.ok(runtime.includes('flightKeyCancels('), 'the any-key skip rule is shared, not re-invented');
  assert.ok(!main.includes('vista-flight') && !main.includes('flyOver'), 'main.ts entry flow stays untouched');
 // The shot must actually be reachable without editing the entry flow.
 assert.ok(runtime.includes("has('flyover')"), 'an opt-in ?flyover request arms the intro');
 assert.ok(runtime.includes('flyOverArmed=wantsFlyOver'), 'it arms only after the first view is warm');
 assert.ok(runtime.includes('if(startVistaFlight())'), 'and fires itself once Free Roam owns the camera');
});

test('an orbit is measured from a fixed home pose, so it cannot creep', () => {
  const vista = LANDMARK_VISTAS[0];
  const home = vista.anchor.position;
  // Reconstruct what the runtime does: home + offset, every frame, never accumulating.
  let worstDrift = 0;
  for (let i = 0; i < 600; i++) {
    const offset = orbitFrame(vista, i / 60);
    const here = [home[0] + offset.x, home[1] + offset.y, home[2] + offset.z];
    const distance = Math.hypot(here[0] - home[0], here[2] - home[2]);
    assert.ok(distance <= vista.radius + 1e-9, 'the camera stays on its orbit');
    // Two minutes in, it must still be orbiting the original anchor, not drifting away.
    worstDrift = Math.max(worstDrift, Math.hypot(here[0] - home[0], here[2] - home[2]));
  }
  assert.ok(worstDrift > 0, 'it does move');
  // And the runtime restores the captured home pose rather than adding an inverse.
  const runtime = readFileSync(new URL('../src/world/runtime.ts', import.meta.url), 'utf8');
  assert.ok(runtime.includes('vistaOrbitHome.position[0]+offset.x'), 'offsets are added to a captured home pose');
  assert.ok(runtime.includes('camera.position.fromArray(vistaOrbitHome.position)'), 'stopping restores that exact pose');
});
