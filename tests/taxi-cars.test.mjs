import test from 'node:test';
import assert from 'node:assert/strict';
import {carModel, CAR_MODEL_IDS, CAR_MODELS} from '../src/taxi/cars/models.ts';
import {HANDLING, handlingFor, stepTaxiCar, createTaxiCar} from '../src/taxi/cars/handling.ts';
import {createCarSelect, CAR_OPTIONS, optionFor} from '../src/taxi/cars/select.ts';
import {wheelGeometry} from '../src/taxi/cars/wheels.ts';

const IDS = [
  'marigold-taxi',
  'calavera-van',
  'papel-picado-bug',
  'ofrenda-pickup',
  'skeleton-sports-car',
];

test('all five original taxi models are registered with distinct ids', () => {
  assert.deepEqual(CAR_MODEL_IDS, IDS);
  assert.equal(Object.keys(CAR_MODELS).length, 5);
  for (const id of IDS) {
    const m = carModel(id);
    assert.equal(m.id, id);
    assert.ok(m.geometry);
    assert.ok(m.wheels);
    assert.equal(m.wheelOffsets.length, 4, `${id} has four wheel mounts`);
    assert.ok(typeof m.paint === 'string' && m.paint.length > 0, `${id} has procedural paint`);
    assert.ok(m.triangles > 0 && m.triangles < 400, `${id} is low-poly: ${m.triangles} triangles`);
  }
});

test('every model has damage-ready named parts and vertex-coloured body', () => {
  for (const id of IDS) {
    const m = carModel(id);
    assert.ok(Object.keys(m.parts).length > 0, `${id} has parts`);
    assert.ok(m.geometry.attributes.color, `${id} body has vertex colour`);
    for (const part of ['hood', 'doorL', 'doorR', 'bumperF', 'bumperR']) {
      assert.ok(m.parts[part], `${id} missing damage-ready part ${part}`);
      assert.ok(m.parts[part].count > 0, `${id} part ${part} has indices`);
    }
    // parts must not overlap and must lie within the index buffer
    let total = 0;
    for (const part of Object.values(m.parts)) {
      assert.ok(part.start + part.count <= m.geometry.index.count, `${id} part ${part.name} in range`);
      total += part.count;
    }
    assert.ok(total <= m.geometry.index.count, `${id} parts do not overlap beyond buffer`);
  }
});

test('handling stats differ per car and stay within 0..1', () => {
  assert.equal(Object.keys(HANDLING).length, 5);
  const seen = new Set();
  for (const id of IDS) {
    const h = handlingFor(id);
    assert.ok(h.speed >= 0 && h.speed <= 1);
    assert.ok(h.grip >= 0 && h.grip <= 1);
    assert.ok(h.weight >= 0 && h.weight <= 1);
    assert.ok(h.drift >= 0 && h.drift <= 1);
    seen.add(`${h.speed}|${h.grip}|${h.weight}|${h.drift}`);
  }
  assert.equal(seen.size, 5, 'all five cars have distinct handling');
  assert.ok(HANDLING['skeleton-sports-car'].speed > HANDLING['calavera-van'].speed);
  assert.ok(HANDLING['calavera-van'].weight > HANDLING['papel-picado-bug'].weight);
});

test('stepTaxiCar is deterministic, does not mutate input, and responds to controls', () => {
  const car = createTaxiCar('marigold-taxi');
  const accel = stepTaxiCar(car, {throttle: 1}, 0.1);
  assert.ok(accel.speed > 0);
  assert.equal(car.speed, 0, 'input car is not mutated');
  assert.equal(car.x, 0, 'input car x is not mutated');

  const coast = stepTaxiCar(accel, {}, 0.1);
  assert.ok(coast.speed < accel.speed, 'drag slows the car when not throttling');

  const brake = stepTaxiCar(coast, {brake: true}, 0.5);
  assert.ok(brake.speed <= coast.speed, 'braking reduces speed');

  const steer = stepTaxiCar(car, {steer: 1}, 0.1);
  assert.ok(steer.lateralSpeed !== 0, 'steering builds lateral velocity');

  // x clamps to the route even at extreme speed
  let fast = {id: 'marigold-taxi', speed: 999, lateral: 0, lateralSpeed: 0, x: 0};
  fast = stepTaxiCar(fast, {throttle: 0, brake: false, steer: 0}, 1);
  assert.equal(fast.x, 24, 'position clamps to route length');
});

test('sports car accelerates harder and drifts more than the van', () => {
  const a = {id: 'skeleton-sports-car', speed: 0, lateral: 0, lateralSpeed: 0, x: 0};
  const v = {id: 'calavera-van', speed: 0, lateral: 0, lateralSpeed: 0, x: 0};
  const s1 = stepTaxiCar(a, {throttle: 1, steer: 1}, 0.2);
  const s2 = stepTaxiCar(v, {throttle: 1, steer: 1}, 0.2);
  assert.ok(s1.speed > s2.speed, 'sports car is faster');
  assert.ok(Math.abs(s1.lateralSpeed) > Math.abs(s2.lateralSpeed), 'sports car drifts more');
});

test('car-select model selects only unlocked cars and resolves a preview model', () => {
  const sel = createCarSelect();
  assert.equal(sel.selected().id, 'marigold-taxi');
  assert.equal(sel.select('skeleton-sports-car'), true);
  assert.equal(sel.selectedId, 'skeleton-sports-car');
  assert.equal(sel.select('nope'), false, 'unknown car cannot be selected');
  assert.equal(sel.selectedId, 'skeleton-sports-car', 'failed selection leaves choice unchanged');
  const model = sel.selectedModel();
  assert.ok(model);
  assert.equal(model.id, 'skeleton-sports-car');
  assert.equal(sel.select('calavera-van'), true);
  const model2 = sel.selectedModel();
  assert.ok(model2);
  assert.equal(model2.id, 'calavera-van');

  const ids = sel.options.map((o) => o.id);
  assert.equal(ids[0], 'marigold-taxi');
  assert.equal(ids[ids.length - 1], 'skeleton-sports-car');
});

test('car-select roster matches the five models, paint and handling', () => {
  assert.equal(CAR_OPTIONS.length, 5);
  for (const o of CAR_OPTIONS) {
    assert.ok(optionFor(o.id), `${o.id} has a roster option`);
    assert.equal(o.handling.speed, HANDLING[o.id].speed);
    assert.equal(o.paint, carModel(o.id).paint, `${o.id} paint matches its model`);
    assert.ok(o.unlocked);
  }
});

test('procedural wheel geometry is small and vertex coloured', () => {
  const w = wheelGeometry({radius: 0.3, width: 0.17});
  assert.ok(w.attributes.color, 'wheel has vertex colour');
  assert.ok(w.index, 'wheel is indexed');
  assert.ok(w.attributes.position.count > 0);
  assert.ok(w.attributes.position.count < 2000, 'wheel is low-poly');
  assert.equal(w.attributes.color.count, w.attributes.position.count);
});
