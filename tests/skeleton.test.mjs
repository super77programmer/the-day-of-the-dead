import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  calculateSkeletonPose,
  createChemistryStop,
  createSkeletonCharacter,
  measureSkeletonCost,
  SKELETON_ANIMATIONS,
  SKELETON_BUDGET,
} from '../src/characters/skeleton.mjs';

const require = createRequire(import.meta.url);
const THREE = require('../vendor/three.min.js');
const near = (actual, expected, epsilon = 1e-9) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} is not within ${epsilon} of ${expected}`);
};

function findByName(root, name) {
  let match;
  root.traverse(object => {
    if (object.name === name) match = object;
  });
  return match;
}

test('animation math is deterministic, periodic, finite, and bounded', () => {
  assert.deepEqual(SKELETON_ANIMATIONS, ['idle', 'walk', 'wave']);

  const idlePeriod = 1 / 0.55;
  const idleQuarter = calculateSkeletonPose(idlePeriod / 4, 'idle');
  near(idleQuarter.bob, 0.012);
  near(calculateSkeletonPose(idlePeriod, 'idle').bob, 0);
  near(calculateSkeletonPose(idlePeriod, 'idle').armSwing, 0);

  const walkPeriod = 1 / 1.4;
  const walkQuarter = calculateSkeletonPose(walkPeriod / 4, 'walk');
  near(walkQuarter.legSwing, 0.48);
  near(walkQuarter.armSwing, -0.34);
  near(walkQuarter.bob, 0.04);
  const walkCycle = calculateSkeletonPose(walkPeriod, 'walk');
  near(walkCycle.legSwing, 0);
  near(walkCycle.bob, 0);

  const waveQuarter = calculateSkeletonPose(0.25 / 2.1, 'wave');
  const waveThreeQuarter = calculateSkeletonPose(0.75 / 2.1, 'wave');
  near(waveQuarter.wave, 1);
  near(waveThreeQuarter.wave, -1);
  assert.ok(Math.abs(waveQuarter.wave) <= 1);
  assert.deepEqual(calculateSkeletonPose(Number.NaN, 'idle'), calculateSkeletonPose(0, 'idle'));

  for (const mode of SKELETON_ANIMATIONS) {
    const pose = calculateSkeletonPose(3.75, mode);
    for (const value of Object.values(pose)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value));
    }
  }
});

test('skeleton uses only primitive meshes and stays under its triangle, draw-call, and geometry budgets', () => {
  const character = createSkeletonCharacter(THREE);
  const metrics = character.getMetrics();
  assert.ok(metrics.triangles < SKELETON_BUDGET.maxTriangles, JSON.stringify(metrics));
  assert.ok(metrics.drawCalls < SKELETON_BUDGET.maxDrawCalls, JSON.stringify(metrics));
  assert.ok(metrics.geometryBytes < SKELETON_BUDGET.maxGeometryBytes, JSON.stringify(metrics));
  assert.deepEqual(metrics, measureSkeletonCost(character.root));

  assert.ok(findByName(character.root, 'cranium'));
  assert.ok(findByName(character.root, 'jaw'));
  assert.ok(findByName(character.root, 'rib-cage')?.isInstancedMesh);
  assert.ok(findByName(character.root, 'bones-spine-arms-legs')?.isInstancedMesh);
  assert.ok(findByName(character.root, 'marigold-prop'));
  assert.ok(findByName(character.root, 'marigold-petals')?.isInstancedMesh);

  const textures = new Set();
  character.root.traverse(object => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (material?.map) textures.add(material.map);
    }
  });
  assert.equal(textures.size, 0);
  character.dispose();
});

test('idle, walking, and wave animation modes update the 3D character through the same API', () => {
  const character = createSkeletonCharacter(THREE);
  assert.equal(character.getAnimation(), 'idle');

  character.setAnimation('walk');
  const walking = character.update((1 / 1.4) / 4);
  assert.equal(walking.animation, 'walk');
  near(walking.legSwing, 0.48);
  assert.ok(character.root.position.y === 0);

  character.setAnimation('wave');
  const joints = findByName(character.root, 'skeletal-joints');
  const matrixVersion = joints.instanceMatrix.version;
  const waving = character.update(0.25 / 2.1);
  assert.equal(waving.animation, 'wave');
  near(waving.wave, 1);
  assert.ok(joints.instanceMatrix.version > matrixVersion);
  character.dispose();
});

test('chemistry stop is a mountable 3D group tagged for Omar and stays within the same budgets', () => {
  const scene = new THREE.Scene();
  const stop = createChemistryStop(THREE);
  assert.ok(stop.isGroup);
  assert.equal(stop.userData.tourStop.guideName, 'Omar');
  assert.equal(stop.userData.tourStop.id, 'cemetery-skeleton-chemistry');
  assert.match(stop.userData.tourStop.caption, /^Omar:/);
  assert.ok(findByName(stop, 'chemistry-vessels')?.isInstancedMesh);
  assert.ok(findByName(stop, 'chemistry-samples')?.isInstancedMesh);

  stop.mount(scene);
  assert.equal(scene.children.includes(stop), true);
  const pose = stop.update(0.2);
  assert.equal(pose.animation, 'idle');

  const metrics = stop.getMetrics();
  assert.ok(metrics.triangles < SKELETON_BUDGET.maxTriangles, JSON.stringify(metrics));
  assert.ok(metrics.drawCalls < SKELETON_BUDGET.maxDrawCalls, JSON.stringify(metrics));
  assert.ok(metrics.geometryBytes < SKELETON_BUDGET.maxGeometryBytes, JSON.stringify(metrics));
  stop.dispose();
});

test('invalid animation names fail fast rather than silently changing behavior', () => {
  assert.throws(() => calculateSkeletonPose(0, 'run'), RangeError);
  assert.throws(() => createSkeletonCharacter(THREE, { animation: 'run' }), RangeError);
  const character = createSkeletonCharacter(THREE);
  assert.throws(() => character.setAnimation('run'), RangeError);
  character.dispose();
});
