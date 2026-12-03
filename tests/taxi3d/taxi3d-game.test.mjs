import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mod = await import(
  await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/game.ts'))
);
const { Taxi3dGame } = mod;

test('Taxi3dGame constructs headless without WebGL', () => {
  const game = new Taxi3dGame({ seed: 5 });
  assert.equal(game.rendering, false, 'no WebGL in headless Node');
  assert.ok(game.car, 'car state exists');
  assert.equal(game.passengers.length, 6);
  assert.equal(game.cameras.length, 6);
  assert.equal(game.traffic.length, 18);
  assert.equal(game.score, 0);
  assert.equal(game.boostTimer, 0);
  game.dispose();
});

test('step advances the car under controls', () => {
  const game = new Taxi3dGame({ seed: 1 });
  game.setControls({ gas: 1, steer: 0.5 });
  game.step(0.2);
  assert.ok(game.car.speed > 0, 'gas builds speed');
  assert.ok(game.car.distance > 0, 'distance integrates speed');
  assert.notEqual(game.car.yaw, 0, 'steering yaws the car');
  game.dispose();
});

test('brake slows the taxi and speed never goes negative', () => {
  const game = new Taxi3dGame();
  game.setControls({ gas: 1 });
  for (let i = 0; i < 10; i++) game.step(0.1);
  const fast = game.car.speed;
  assert.ok(fast > 0);
  game.setControls({ brake: 1 });
  for (let i = 0; i < 30; i++) game.step(0.1);
  assert.ok(game.car.speed < fast, 'brake slows the taxi');
  assert.ok(game.car.speed >= 0, 'speed never goes negative');
  game.dispose();
});

test('pickup then delivery scores and grants a boost', () => {
  const game = new Taxi3dGame({ seed: 9 });
  const before = game.score;
  const p = game.passengers[0];
  game.car.pos.x = p.pickup.x;
  game.car.pos.z = p.pickup.z;
  game.step(0.1);
  assert.equal(p.state, 'in-car', 'passenger picked up');
  assert.ok(game.score > before, 'fare earned on pickup');

  game.car.pos.x = p.dropoff.x;
  game.car.pos.z = p.dropoff.z;
  game.step(0.1);
  assert.equal(p.state, 'delivered', 'passenger delivered');
  assert.ok(game.boostTimer > 0, 'delivery grants a boost');
  game.dispose();
});

test('dispose is safe to repeat', () => {
  const game = new Taxi3dGame();
  game.dispose();
  assert.doesNotThrow(() => game.dispose(), 'dispose is repeatable');
});
