import * as T from 'three';
import { PALETTE, tex, mat } from './palette';
import { RoomDef, base, addBox, character, window, instancedProps } from './room-base';

/** Build Room 5 — Kitchen / bread preparation court. */
export function buildRoom({ variant = 'after' }: { variant: 'before' | 'after' } = { variant: 'after' }): RoomDef {
  const room = base('room-05-kitchen', variant, 20,
    [0, 1.65, -3.2], [0, 1.6, 0.0], 60);
  const { scene } = room;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, tex('plaster')) : mat(0xcc8844);
  const floorMat = variant === 'after' ? mat(PALETTE.terra, 0.9, tex('tile')) : mat(0xa66a4a);

  const floor = addBox(room, scene, floorMat, 0, 0, 0, 5, 0.13, 4, 'kitchen floor', false);
  floor.receiveShadow = true; room.floors.push(floor);

  const wallNames = ['kitchen west wall', 'kitchen east wall', 'kitchen south wall', 'kitchen north wall'];
  const wallPos = [[-2.5, 1.6, 0, 0.12, 3.2, 4], [2.5, 1.6, 0, 0.12, 3.2, 4], [0, 1.6, -2, 5, 3.2, 0.12], [0, 1.6, 2, 5, 3.2, 0.12]];
  for (let i = 0; i < wallPos.length; i++) {
    const [x, y, z, w, h, d] = wallPos[i];
    const m = addBox(room, scene, wallMat, x, y, z, w, h, d, wallNames[i]);
    room.walls.push(m);
  }

  // Window: after has frame, recess, glazing, glow, curtains, light.
  window(room, scene, 'kitchen window', variant, { x: 0, y: 1.6, z: -2, w: 1.6, h: 1.2 });

  // Table: after properly scaled & textured to the side; before a giant flat block near camera.
  const tableMat = variant === 'after' ? mat(PALETTE.wood, 0.85, tex('wood')) : mat(0xffe066);
  const table = addBox(room, scene, tableMat,
    variant === 'after' ? 1.4 : 0.0, variant === 'after' ? 0.42 : 1.6, variant === 'after' ? 0.8 : -0.6,
    variant === 'after' ? 1.1 : 3.6, variant === 'after' ? 0.06 : 3.2, variant === 'after' ? 0.7 : 0.12,
    'kitchen table');
  room.furniture.push({ name: 'kitchen table', mesh: table });
  for (const dx of [-0.45, 0.45]) {
    const leg = addBox(room, scene, tableMat, variant === 'after' ? 1.4 + dx : dx, variant === 'after' ? 0.22 : 1.6, variant === 'after' ? 0.8 : -0.6, 0.05, 0.72, 0.05, 'table leg');
    room.furniture.push({ name: 'table leg', mesh: leg });
  }

  // Counter with shelves: after detailed with props; before empty.
  if (variant === 'after') {
    const counter = addBox(room, scene, mat(PALETTE.wood, 0.85, tex('wood')), -1.9, 0.45, -1.4, 1.4, 0.9, 0.5, 'kitchen counter');
    const top = addBox(room, scene, mat(PALETTE.terra, 0.9, tex('tile')), -1.9, 0.92, -1.4, 1.4, 0.06, 0.5, 'counter top');
    room.furniture.push({ name: 'kitchen counter', mesh: counter }, { name: 'counter top', mesh: top });
    instancedProps(room, scene, new T.SphereGeometry(0.05, 7, 5), mat(PALETTE.marigold), [
      { x: -1.6, y: 0.97, z: -1.4 }, { x: -1.3, y: 0.97, z: -1.4 }, { x: -1.0, y: 0.97, z: -1.4 },
    ], 'kitchen bread loaves');
  }

  // Character: after has face/hair/clothing; before blank.
  character(room, scene, 'kitchen resident', variant,
    { x: 0.4, y: 0, z: 0.2, color: PALETTE.ochre, hairColor: PALETTE.wood });

  const lamp = new T.PointLight(PALETTE.candle, 14, 8, 1.5);
  lamp.position.set(-1.6, 1.3, -1.2); lamp.name = 'kitchen lamp';
  scene.add(lamp);
  room.lights.push({ count: 1, on: variant === 'after' ? 1 : 0 });

  instancedProps(room, scene, new T.CylinderGeometry(0.05, 0.05, 0.12, 8), mat(PALETTE.terra), [
    { x: -2.1, y: 0.14, z: 1.0 }, { x: 2.1, y: 0.14, z: -0.8 }, { x: -1.9, y: 0.14, z: -1.1 },
    { x: 1.8, y: 0.14, z: 1.1 }, { x: 0.0, y: 0.14, z: 1.6 },
  ], 'kitchen jars');
  instancedProps(room, scene, new T.SphereGeometry(0.04, 7, 5), mat(PALETTE.marigold), [
    { x: -1.1, y: 0.12, z: 0.6 }, { x: 1.2, y: 0.12, z: -0.4 },
  ], 'kitchen fruit');

  return room;
}
