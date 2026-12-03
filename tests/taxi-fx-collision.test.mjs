import test from 'node:test';
import assert from 'node:assert/strict';
import {createBody, integrateBodies, resolveCollisions, substepCount, toLocal} from '../src/taxi/fx/collision.ts';

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);
const momentum = (bodies) => bodies.reduce((s, b) => ({x: s.x + b.vx / b.invMass, z: s.z + b.vz / b.invMass}), {x: 0, z: 0});
const angular = (bodies) => bodies.reduce((s, b) => s + (b.z * b.vx - b.x * b.vz) / b.invMass + b.w / b.invInertia, 0);

test('boxes that are apart produce no contact and no change', () => {
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 5});
  const b = createBody({x: 0, z: 9, hx: 1, hz: 2, vz: -5});
  const bodies = [a, b];
  integrateBodies(bodies, 0.1);
  assert.deepEqual(resolveCollisions(bodies), []);
  near(a.vz, 5, 1e-9);
  near(b.vz, -5, 1e-9);
});

test('a resting pair in light contact emits no hit event', () => {
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2});
  const b = createBody({x: 0, z: 3.995, hx: 1, hz: 2});
  assert.deepEqual(resolveCollisions([a, b]), []);
});

test('a head-on hit between equal masses exchanges velocity at the restitution ratio', () => {
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, mass: 1000, vz: 10, restitution: 0.5});
  const b = createBody({x: 0, z: 4.5, hx: 1, hz: 2, mass: 1000, vz: -10, restitution: 0.5});
  const bodies = [a, b];
  integrateBodies(bodies, 0.1);
  const events = resolveCollisions(bodies);
  assert.equal(events.length, 1);
  const [event] = events;
  near(event.closingSpeed, 20, 1e-6);
  near(event.nz, 1, 1e-9);
  near(event.nx, 0, 1e-9);
  near(a.vz, -5, 1e-3);
  near(b.vz, 5, 1e-3);
  near(momentum(bodies).z, 0, 1e-6);
  assert.ok(event.impulse > 0);
  assert.ok(b.z - a.z >= 4 - 0.02, 'after correction the cabs no longer overlap');
});

test('a perfectly elastic head-on hit conserves kinetic energy', () => {
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, mass: 1200, vz: 12, restitution: 1});
  const b = createBody({x: 0, z: 4.4, hx: 1, hz: 2, mass: 900, vz: 0, restitution: 1});
  const bodies = [a, b];
  const energy = () => bodies.reduce((s, x) => s + 0.5 * (x.vx * x.vx + x.vz * x.vz) / x.invMass, 0);
  const before = energy();
  integrateBodies(bodies, 0.1);
  resolveCollisions(bodies);
  near(energy() / before, 1, 2e-3);
});

test('unequal masses conserve momentum and angular momentum exactly through the impulse law', () => {
  const cases = [
    {A: {x: 0, z: 0, yaw: 0.2, vz: 12, vx: 1.5, w: 0.3, mass: 1400, hx: 1, hz: 2}, B: {x: 1.2, z: 4, yaw: -0.4, vz: -3, mass: 1000, hx: 0.9, hz: 2.2}},
    {A: {x: 0, z: 0, vz: 15, vx: -2, mass: 1400, hx: 1, hz: 2}, B: {x: 0.5, z: 3.9, vz: 0, mass: 1600, hx: 1, hz: 2, yaw: 0.5}},
  ];
  for (const c of cases) {
    const a = createBody({...c.A, restitution: 0.3, friction: 0.4});
    const b = createBody({...c.B, restitution: 0.3, friction: 0.4});
    const bodies = [a, b];
    integrateBodies(bodies, 0.2);
    const p0 = momentum(bodies), l0 = angular(bodies);
    resolveCollisions(bodies, {iterations: 48, correctPositions: false});
    const p1 = momentum(bodies), l1 = angular(bodies);
    near(p1.x, p0.x, 1e-6);
    near(p1.z, p0.z, 1e-6);
    near(l1, l0, 1e-6);
  }
});

test('an off-centre corner hit spins the cab and reports the contact on the struck side', () => {
  // A narrow wall end overlapping only the cab's front-right corner, with the shallow axis along the cab's length.
  const cab = createBody({x: 0, z: 0, hx: 1, hz: 2, mass: 1400, vz: 12, restitution: 0.2, friction: 0.4});
  const wall = createBody({x: 1.4, z: 4, hx: 0.6, hz: 0.5, isStatic: true});
  cab.z = 1.55;
  const bodies = [cab, wall];
  const events = resolveCollisions(bodies);
  assert.equal(events.length, 1);
  assert.ok(events[0].localA.x > 0.5, 'contact on the right-hand side of the cab');
  assert.ok(Math.abs(cab.w) > 0.05, 'the corner hit yaws the cab');
  assert.ok(cab.vz < 12, 'the cab loses forward speed');
});

test('a fast cab hitting a static wall bounces at the restitution ratio', () => {
  const cab = createBody({x: 0, z: 0, hx: 1, hz: 2, mass: 1400, vz: 12, restitution: 0.2});
  const wall = createBody({x: 0, z: 4, hx: 10, hz: 0.5, isStatic: true});
  const bodies = [cab, wall];
  integrateBodies(bodies, 0.2);
  const events = resolveCollisions(bodies);
  assert.equal(events.length, 1);
  near(events[0].closingSpeed, 12, 1e-6);
  // Restitution is the larger of the two bodies' values (0.25 default on the wall).
  near(cab.vz, -3, 0.02);
  assert.equal(wall.vz, 0, 'a static body never moves');
  assert.equal(wall.w, 0);
});

test('a static body keeps its place while a dynamic body is pushed clear of it', () => {
  const cab = createBody({x: 0, z: 0, hx: 1, hz: 2, mass: 1400, vz: 8});
  const post = createBody({x: 0, z: 3.5, hx: 0.3, hz: 0.3, isStatic: true});
  const bodies = [cab, post];
  integrateBodies(bodies, 0.1);
  resolveCollisions(bodies);
  assert.equal(post.x, 0);
  assert.equal(post.z, 3.5);
  assert.ok(cab.z + cab.hz <= post.z - 0.3 + 0.05, 'the cab ends behind the post after correction');
});

test('a rotated obstacle contacts through the rotated face and reports its normal', () => {
  const cab = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 10});
  const block = createBody({x: 0, z: 3.6, hx: 1, hz: 2, yaw: Math.PI / 4, isStatic: true});
  const events = resolveCollisions([cab, block]);
  assert.equal(events.length, 1);
  assert.ok(events[0].depth > 0.4);
  assert.ok(events[0].nz > 0.99);
});

test('toLocal maps the forward direction onto +z of the cab frame, even when turned', () => {
  const cab = createBody({x: 2, z: 3, yaw: 0.6, hx: 1, hz: 2});
  const p = {x: cab.x + Math.sin(0.6) * 1.5, z: cab.z + Math.cos(0.6) * 1.5};
  const local = toLocal(cab, p.x, p.z, Math.sin(0.6), Math.cos(0.6));
  near(local.x, 0, 1e-9);
  near(local.z, 1.5, 1e-9);
  near(local.nz, 1, 1e-9);
});

test('contact indices and normals agree with the reported direction', () => {
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 10});
  const b = createBody({x: 0, z: 3.9, hx: 1, hz: 2, vz: 0});
  const events = resolveCollisions([a, b]);
  assert.equal(events[0].a, 0);
  assert.equal(events[0].b, 1);
  assert.ok(events[0].nz > 0, 'normal points from a toward b');
  near(events[0].localB.nz, -1, 1e-9, 'b’s outward normal faces back toward a');
});

test('a closed jam of dynamic cabs settles without NaN and conserves total momentum', () => {
  const bodies = [];
  for (let i = 0; i < 6; i++) bodies.push(createBody({x: (i % 2) * 2.2 - 1.1, z: i * 3.6, hx: 1, hz: 2, vz: i % 2 ? -4 : 6, mass: 1100 + 100 * i, restitution: 0.1}));
  const p0 = momentum(bodies);
  for (let step = 0; step < 240; step++) {
    integrateBodies(bodies, 1 / 60);
    resolveCollisions(bodies, {correctPositions: true});
  }
  for (const b of bodies) {
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z) && Number.isFinite(b.vx) && Number.isFinite(b.vz) && Number.isFinite(b.w), 'finite state');
    assert.ok(Math.abs(b.vz) < 60 && Math.abs(b.w) < 60, 'speeds stay plausible');
  }
  const p1 = momentum(bodies);
  near(p1.x, p0.x, 1e-4);
  near(p1.z, p0.z, 1e-4);
});

test('a jam against a static wall stays finite; the wall may change total momentum, the cabs cannot tunnel', () => {
  const bodies = [];
  for (let i = 0; i < 4; i++) bodies.push(createBody({x: (i % 2) * 2.2 - 1.1, z: i * 3.6, hx: 1, hz: 2, vz: 9, mass: 1300, restitution: 0.2}));
  bodies.push(createBody({x: 0, z: 30, hx: 10, hz: 0.5, isStatic: true}));
  const steps = 360;
  for (let step = 0; step < steps; step++) {
    const n = substepCount(9, 1 / 60);
    for (let k = 0; k < n; k++) {
      integrateBodies(bodies, 1 / 60 / n);
      resolveCollisions(bodies);
    }
  }
  for (const b of bodies.slice(0, 4)) {
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z) && Number.isFinite(b.vz) && Number.isFinite(b.w), 'finite state');
    assert.ok(b.z < 30 - 0.5, 'no cab tunnelled through the wall');
  }
});

test('substepCount keeps travel per solve under the limit and is bounded', () => {
  assert.equal(substepCount(27, 1 / 60), 3);
  assert.equal(substepCount(27, 1 / 120), 2);
  assert.equal(substepCount(0, 1 / 60), 1);
  assert.equal(substepCount(1e6, 1), 16);
});

test('invalid geometry is rejected rather than silently simulated', () => {
  assert.throws(() => createBody({hx: 0, hz: 2}), RangeError);
  assert.throws(() => createBody({hx: 1, hz: 2, mass: 0}), RangeError);
});
