const TAU = Math.PI * 2;
const ANIMATION_MODES = Object.freeze(['idle', 'walk', 'wave']);
const SIDES = Object.freeze([-1, 1]);

export const SKELETON_BUDGET = Object.freeze({
  maxTriangles: 2000,
  maxDrawCalls: 15,
  maxGeometryBytes: 300_000,
});

export const SKELETON_ANIMATIONS = ANIMATION_MODES;

function assertThree(THREE) {
  if (!THREE?.Group || !THREE?.InstancedMesh || !THREE?.Matrix4) {
    throw new TypeError('Pass a three.js namespace with Group, InstancedMesh, and Matrix4.');
  }
}

function assertAnimation(animation) {
  if (!ANIMATION_MODES.includes(animation)) {
    throw new RangeError(`Unknown skeleton animation: ${animation}`);
  }
}

function fillPose(out, timeSeconds, animation) {
  assertAnimation(animation);
  const time = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  out.animation = animation;

  if (animation === 'walk') {
    const phase = time * TAU * 1.4;
    const stride = Math.sin(phase);
    out.bob = 0.02 * (1 - Math.cos(phase * 2));
    out.armSwing = -stride * 0.34;
    out.legSwing = stride * 0.48;
    out.wave = 0;
    out.headTilt = Math.sin(phase) * 0.025;
    return out;
  }

  if (animation === 'wave') {
    const phase = time * TAU * 2.1;
    out.bob = Math.sin(time * TAU * 0.45) * 0.012;
    out.armSwing = 0;
    out.legSwing = 0;
    out.wave = Math.sin(phase);
    out.headTilt = -0.025;
    return out;
  }

  const breath = Math.sin(time * TAU * 0.55);
  out.bob = breath * 0.012;
  out.armSwing = breath * 0.025;
  out.legSwing = 0;
  out.wave = 0;
  out.headTilt = breath * 0.012;
  return out;
}

/** Pure animation math. Times are seconds; invalid times safely resolve to zero. */
export function calculateSkeletonPose(timeSeconds, animation = 'idle') {
  return fillPose({}, timeSeconds, animation);
}

function triangleCount(geometry) {
  const index = geometry.index;
  const position = geometry.getAttribute?.('position');
  const total = index?.count ?? position?.count ?? 0;
  const start = Math.max(0, geometry.drawRange?.start ?? 0);
  const available = Math.max(0, total - start);
  const requested = geometry.drawRange?.count ?? Infinity;
  const count = Math.min(available, requested);
  return Math.floor(count / 3);
}

function bufferBytes(geometry, seenBuffers) {
  let bytes = 0;
  const add = attribute => {
    const array = attribute?.data?.array ?? attribute?.array;
    const buffer = array?.buffer;
    if (buffer && !seenBuffers.has(buffer)) {
      seenBuffers.add(buffer);
      bytes += buffer.byteLength;
    }
  };

  for (const attribute of Object.values(geometry.attributes ?? {})) add(attribute);
  add(geometry.index);
  return bytes;
}

/** Counts visible mesh submissions and instance-weighted triangles for an Object3D tree. */
export function measureSkeletonCost(root) {
  let triangles = 0;
  let drawCalls = 0;
  let geometryBytes = 0;
  const seenGeometries = new Set();
  const seenBuffers = new Set();
  const seenInstanceBuffers = new Set();

  root?.traverse?.(object => {
    if (!object.isMesh || !object.geometry) return;

    const geometry = object.geometry;
    const instances = object.isInstancedMesh ? object.count : 1;
    triangles += triangleCount(geometry) * instances;
    drawCalls += Array.isArray(object.material)
      ? Math.max(1, geometry.groups?.length ?? 0)
      : 1;

    if (!seenGeometries.has(geometry)) {
      seenGeometries.add(geometry);
      geometryBytes += bufferBytes(geometry, seenBuffers);
    }

    if (object.isInstancedMesh) {
      const buffer = object.instanceMatrix?.array?.buffer;
      if (buffer && !seenInstanceBuffers.has(buffer)) {
        seenInstanceBuffers.add(buffer);
        geometryBytes += buffer.byteLength;
      }
    }
  });

  return { triangles, drawCalls, geometryBytes };
}

function makeMaterial(THREE, color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.82,
    metalness: 0,
    ...extra,
  });
}

function makeInstancedMesh(THREE, geometry, material, count, name) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

function setPointMatrix(THREE, mesh, index, x, y, z, scale, scratch) {
  scratch.position.set(x, y, z);
  scratch.scale.setScalar(scale);
  scratch.matrix.compose(scratch.position, scratch.identityQuaternion, scratch.scale);
  mesh.setMatrixAt(index, scratch.matrix);
}

function setSegmentMatrix(mesh, index, sx, sy, sz, ex, ey, ez, scratch) {
  scratch.direction.set(ex - sx, ey - sy, ez - sz);
  const length = scratch.direction.length();
  if (length < 1e-7) {
    scratch.scale.set(0, 0, 0);
  } else {
    scratch.direction.multiplyScalar(1 / length);
    scratch.quaternion.setFromUnitVectors(scratch.up, scratch.direction);
    scratch.scale.set(1, length, 1);
  }
  scratch.position.set((sx + ex) * 0.5, (sy + ey) * 0.5, (sz + ez) * 0.5);
  scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale);
  mesh.setMatrixAt(index, scratch.matrix);
}

function setArmPoints(side, pose, out) {
  out[0] = side * 0.31;
  out[1] = 1.48;
  out[2] = 0;

  if (pose.animation === 'wave' && side > 0) {
    out[3] = 0.53;
    out[4] = 1.73;
    out[5] = 0.015;
    out[6] = 0.65 + pose.wave * 0.055;
    out[7] = 1.99 + pose.wave * 0.025;
    out[8] = 0.015;
    return;
  }

  const swing = pose.armSwing * side;
  out[3] = side * 0.52;
  out[4] = 1.20;
  out[5] = swing * 0.55;
  out[6] = side * 0.60;
  out[7] = 0.93;
  out[8] = swing * 0.92;
}

function setLegPoints(side, pose, out) {
  const stride = pose.legSwing * side;
  out[0] = side * 0.16;
  out[1] = 0.93;
  out[2] = 0;
  out[3] = side * 0.18;
  out[4] = 0.52;
  out[5] = stride * 0.20;
  out[6] = side * 0.17;
  out[7] = 0.12;
  out[8] = stride * 0.36;
  out[9] = side * 0.17;
  out[10] = 0.08;
  out[11] = stride * 0.36 + 0.15;
}

function disposeTree(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) if (material) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

/**
 * Build a procedural, metre-scale skeleton. Pass the existing three.js namespace;
 * nothing is loaded from the network and no 2D screen or external asset is used.
 */
export function createSkeletonCharacter(THREE, { animation = 'idle' } = {}) {
  assertThree(THREE);
  assertAnimation(animation);

  const root = new THREE.Group();
  root.name = 'procedural-skeleton-character';
  root.userData.unitScale = 1;
  root.userData.description = 'Low-poly bone character with a marigold prop';

  const body = new THREE.Group();
  body.name = 'skeleton-body';
  root.add(body);

  const boneMaterial = makeMaterial(THREE, 0xf3e4c7);
  const socketMaterial = makeMaterial(THREE, 0x261a20, { roughness: 1 });
  const flowerMaterial = makeMaterial(THREE, 0xf28b22);
  const flowerCenterMaterial = makeMaterial(THREE, 0x7b3214);

  const boneGeometry = new THREE.CylinderGeometry(0.026, 0.044, 1, 5, 1);
  const boneMesh = makeInstancedMesh(THREE, boneGeometry, boneMaterial, 19, 'bones-spine-arms-legs');
  body.add(boneMesh);

  const jointGeometry = new THREE.SphereGeometry(0.052, 6, 3);
  const jointMesh = makeInstancedMesh(THREE, jointGeometry, boneMaterial, 12, 'skeletal-joints');
  body.add(jointMesh);

  const ribGeometry = new THREE.TorusGeometry(0.19, 0.018, 3, 6);
  const ribMesh = makeInstancedMesh(THREE, ribGeometry, boneMaterial, 7, 'rib-cage');
  body.add(ribMesh);

  const head = new THREE.Group();
  head.name = 'skull';
  head.position.set(0, 1.73, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), boneMaterial);
  cranium.name = 'cranium';
  cranium.scale.set(1, 1.04, 0.9);
  cranium.castShadow = false;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 4), boneMaterial);
  jaw.name = 'jaw';
  jaw.position.set(0, -0.12, 0.005);
  jaw.scale.set(0.9, 0.56, 0.82);
  jaw.castShadow = false;
  head.add(jaw);

  const socketMesh = makeInstancedMesh(
    THREE,
    new THREE.SphereGeometry(0.047, 6, 3),
    socketMaterial,
    2,
    'eye-sockets',
  );
  const socketScratch = {
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    scale: new THREE.Vector3(),
    identityQuaternion: new THREE.Quaternion(),
  };
  setPointMatrix(THREE, socketMesh, 0, -0.069, 0.017, 0.151, 1, socketScratch);
  setPointMatrix(THREE, socketMesh, 1, 0.069, 0.017, 0.151, 1, socketScratch);
  socketMesh.instanceMatrix.needsUpdate = true;
  head.add(socketMesh);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.031, 0.066, 5), socketMaterial);
  nose.name = 'nose-opening';
  nose.position.set(0, -0.038, 0.157);
  nose.rotation.x = Math.PI / 2;
  nose.castShadow = false;
  head.add(nose);

  const flower = new THREE.Group();
  flower.name = 'marigold-prop';
  body.add(flower);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.2, 5, 1), boneMaterial);
  stem.name = 'marigold-stem';
  stem.position.y = 0.085;
  stem.castShadow = false;
  flower.add(stem);

  const petalGeometry = new THREE.SphereGeometry(0.036, 5, 3);
  const petalMesh = makeInstancedMesh(THREE, petalGeometry, flowerMaterial, 8, 'marigold-petals');
  const petalScratch = {
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    scale: new THREE.Vector3(),
    identityQuaternion: new THREE.Quaternion(),
  };
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU;
    petalScratch.position.set(Math.cos(angle) * 0.052, 0.19, Math.sin(angle) * 0.052);
    petalScratch.scale.set(0.8, 0.55, 1);
    petalScratch.matrix.compose(petalScratch.position, petalScratch.identityQuaternion, petalScratch.scale);
    petalMesh.setMatrixAt(i, petalScratch.matrix);
  }
  petalMesh.instanceMatrix.needsUpdate = true;
  flower.add(petalMesh);

  const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 3), flowerCenterMaterial);
  flowerCenter.name = 'marigold-center';
  flowerCenter.position.y = 0.19;
  flowerCenter.castShadow = false;
  flower.add(flowerCenter);

  const pose = {};
  const leftArm = new Float32Array(9);
  const rightArm = new Float32Array(9);
  const leftLeg = new Float32Array(12);
  const rightLeg = new Float32Array(12);
  const arms = [leftArm, rightArm];
  const legs = [leftLeg, rightLeg];
  const scratch = {
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    scale: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    identityQuaternion: new THREE.Quaternion(),
    up: new THREE.Vector3(0, 1, 0),
  };
  const ribQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const ribScale = new THREE.Vector3(1.1, 0.78, 0.68);
  let currentAnimation = animation;
  let disposed = false;

  function update(timeSeconds = 0) {
    if (disposed) return calculateSkeletonPose(timeSeconds, currentAnimation);

    fillPose(pose, timeSeconds, currentAnimation);
    body.position.y = pose.bob;
    head.rotation.z = pose.headTilt;

    setArmPoints(-1, pose, leftArm);
    setArmPoints(1, pose, rightArm);
    setLegPoints(-1, pose, leftLeg);
    setLegPoints(1, pose, rightLeg);

    let index = 0;
    for (let vertebra = 0; vertebra < 5; vertebra++) {
      const y0 = 0.92 + vertebra * 0.105;
      const y1 = y0 + 0.105;
      setSegmentMatrix(boneMesh, index++, 0, y0, 0, 0, y1, 0, scratch);
    }
    setSegmentMatrix(boneMesh, index++, 0, 1.445, 0, 0, 1.59, 0, scratch);

    for (const side of SIDES) {
      setSegmentMatrix(boneMesh, index++, 0, 1.47, 0, side * 0.31, 1.48, 0, scratch);
    }

    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const arm = arms[sideIndex];
      setSegmentMatrix(boneMesh, index++, arm[0], arm[1], arm[2], arm[3], arm[4], arm[5], scratch);
      setSegmentMatrix(boneMesh, index++, arm[3], arm[4], arm[5], arm[6], arm[7], arm[8], scratch);
    }

    setSegmentMatrix(boneMesh, index++, -0.2, 0.92, 0, 0.2, 0.92, 0, scratch);
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const leg = legs[sideIndex];
      setSegmentMatrix(boneMesh, index++, leg[0], leg[1], leg[2], leg[3], leg[4], leg[5], scratch);
      setSegmentMatrix(boneMesh, index++, leg[3], leg[4], leg[5], leg[6], leg[7], leg[8], scratch);
      setSegmentMatrix(boneMesh, index++, leg[6], leg[7], leg[8], leg[9], leg[10], leg[11], scratch);
    }
    boneMesh.instanceMatrix.needsUpdate = true;

    let jointIndex = 0;
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const side = SIDES[sideIndex];
      const arm = arms[sideIndex];
      const leg = legs[sideIndex];
      setPointMatrix(THREE, jointMesh, jointIndex++, arm[0], arm[1], arm[2], 1, scratch);
      setPointMatrix(THREE, jointMesh, jointIndex++, arm[3], arm[4], arm[5], 1, scratch);
      setPointMatrix(THREE, jointMesh, jointIndex++, arm[6], arm[7], arm[8], 1, scratch);
      setPointMatrix(THREE, jointMesh, jointIndex++, leg[0], leg[1], leg[2], 1, scratch);
      setPointMatrix(THREE, jointMesh, jointIndex++, leg[3], leg[4], leg[5], 1, scratch);
      setPointMatrix(THREE, jointMesh, jointIndex++, leg[6], leg[7], leg[8], 1, scratch);
      if (side === 1) flower.position.set(arm[6], arm[7] - 0.015, arm[8] + 0.035);
    }
    jointMesh.instanceMatrix.needsUpdate = true;

    for (let rib = 0; rib < ribMesh.count; rib++) {
      scratch.position.set(0, 1.075 + rib * 0.058, 0);
      scratch.scale.copy(ribScale);
      scratch.matrix.compose(scratch.position, ribQuaternion, scratch.scale);
      ribMesh.setMatrixAt(rib, scratch.matrix);
    }
    ribMesh.instanceMatrix.needsUpdate = true;
    return pose;
  }

  const character = {
    root,
    group: root,
    update,
    setAnimation(nextAnimation) {
      assertAnimation(nextAnimation);
      currentAnimation = nextAnimation;
      return character;
    },
    getAnimation() {
      return currentAnimation;
    },
    getMetrics() {
      return measureSkeletonCost(root);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeTree(root);
    },
  };

  root.userData.animations = ANIMATION_MODES;
  root.userData.metrics = character.getMetrics();
  update(0);
  return character;
}

function makeChemistrySet(THREE, parent) {
  const tableMaterial = makeMaterial(THREE, 0x604238);
  const glassMaterial = makeMaterial(THREE, 0xb7d8cf, {
    transparent: true,
    opacity: 0.46,
    roughness: 0.18,
    depthWrite: false,
  });
  const liquidMaterial = makeMaterial(THREE, 0xe7a838, { roughness: 0.4 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.54), tableMaterial);
  table.name = 'chemistry-table-top';
  table.position.set(0.82, 0.62, 0);
  table.castShadow = false;
  table.receiveShadow = false;
  parent.add(table);

  const legMesh = makeInstancedMesh(
    THREE,
    new THREE.BoxGeometry(0.055, 0.58, 0.055),
    tableMaterial,
    4,
    'chemistry-table-legs',
  );
  const scratch = {
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    scale: new THREE.Vector3(1, 1, 1),
    identityQuaternion: new THREE.Quaternion(),
  };
  let legIndex = 0;
  for (const x of [0.34, 1.3]) {
    for (const z of [-0.21, 0.21]) {
      setPointMatrix(THREE, legMesh, legIndex++, x, 0.31, z, 1, scratch);
    }
  }
  legMesh.instanceMatrix.needsUpdate = true;
  parent.add(legMesh);

  const vesselGeometry = new THREE.CylinderGeometry(0.065, 0.085, 0.22, 6, 1);
  const vessels = makeInstancedMesh(THREE, vesselGeometry, glassMaterial, 3, 'chemistry-vessels');
  const liquidGeometry = new THREE.CylinderGeometry(0.052, 0.066, 0.07, 6, 1);
  const liquids = makeInstancedMesh(THREE, liquidGeometry, liquidMaterial, 3, 'chemistry-samples');
  const vesselXs = [0.52, 0.82, 1.12];
  for (let i = 0; i < vesselXs.length; i++) {
    setPointMatrix(THREE, vessels, i, vesselXs[i], 0.78, 0, 1, scratch);
    setPointMatrix(THREE, liquids, i, vesselXs[i], 0.72, 0, 1, scratch);
  }
  vessels.instanceMatrix.needsUpdate = true;
  liquids.instanceMatrix.needsUpdate = true;
  parent.add(vessels, liquids);
}

/**
 * A lazy, mountable cemetery chemistry exhibit. Add the returned Group directly
 * to a Three.js scene; call update(seconds) from the tour's animation loop.
 */
export function createChemistryStop(THREE, { animation = 'idle' } = {}) {
  assertThree(THREE);
  const stop = new THREE.Group();
  stop.name = 'cemetery-skeleton-chemistry-stop';
  stop.userData.tourStop = {
    id: 'cemetery-skeleton-chemistry',
    guideName: 'Omar',
    subject: 'biology and chemistry',
    caption: 'Omar: Explore the skeleton and the chemistry of bone.',
  };

  const character = createSkeletonCharacter(THREE, { animation });
  character.root.position.x = -0.45;
  stop.add(character.root);
  makeChemistrySet(THREE, stop);

  let disposed = false;
  stop.character = character;
  stop.root = stop;
  stop.group = stop;
  stop.update = timeSeconds => character.update(timeSeconds);
  stop.setAnimation = nextAnimation => {
    character.setAnimation(nextAnimation);
    return stop;
  };
  stop.mount = scene => {
    if (!scene?.add) throw new TypeError('A Three.js scene or Object3D is required to mount this stop.');
    scene.add(stop);
    return stop;
  };
  stop.getMetrics = () => measureSkeletonCost(stop);
  stop.dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeTree(stop);
  };
  stop.update(0);
  return stop;
}
