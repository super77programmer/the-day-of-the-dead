import * as T from 'three';
import { PALETTE, tex, mat } from './palette';
import { RoomDef, base, addBox, character, window, instancedProps } from './room-base';

/** Build Room 4 — Bedroom (a quiet resting room off the family quarters). */
export function buildRoom({ variant = 'after' }: { variant: 'before' | 'after' } = { variant: 'after' }): RoomDef {
  const room = base('room-04-bedroom', variant, 16,
    [0, 1.65, -3.0], [0, 1.6, 0.0], 60);
  const { scene } = room;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, tex('plaster')) : mat(0xddaa55);
  const floorMat = variant === 'after' ? mat(PALETTE.wood, 0.86, tex('wood')) : mat(0x8b5a30);

  const floor = addBox(room, scene, floorMat, 0, 0, 0, 4, 0.13, 4, 'bedroom floor', false);
  floor.receiveShadow = true; room.floors.push(floor);
  if (variant === 'after') {
    const rug = addBox(room, scene, mat(PALETTE.rose, 0.9, tex('rug')), 0, 0.065, 0, 2.6, 0.02, 2.2, 'bedroom rug', false);
    room.floors.push(rug);
  }

  const wallNames = ['bedroom west wall', 'bedroom east wall', 'bedroom south wall', 'bedroom north wall'];
  const wallPos = [[-2, 1.6, 0, 0.12, 3.2, 4], [2, 1.6, 0, 0.12, 3.2, 4], [0, 1.6, -2, 4, 3.2, 0.12], [0, 1.6, 2, 4, 3.2, 0.12]];
  for (let i = 0; i < wallPos.length; i++) {
    const [x, y, z, w, h, d] = wallPos[i];
    const m = addBox(room, scene, wallMat, x, y, z, w, h, d, wallNames[i]);
    room.walls.push(m);
  }

  // Window: after has frame, recess, glazing, glow, curtains, light.
  window(room, scene, 'bedroom window', variant, { x: 0, y: 1.6, z: -2, w: 1.4, h: 1.1 });

  // Wardrobe: after properly scaled & textured to the side; before a giant flat block near camera.
  const wardrobeMat = variant === 'after' ? mat(PALETTE.wood, 0.85, tex('wood')) : mat(0xffe066);
  const wardrobe = addBox(room, scene, wardrobeMat,
    variant === 'after' ? 1.9 : 0.0, variant === 'after' ? 1.0 : 1.6, variant === 'after' ? 1.2 : -0.9,
    variant === 'after' ? 1.0 : 3.4, variant === 'after' ? 2.0 : 3.2, variant === 'after' ? 0.6 : 0.12,
    'bedroom wardrobe');
  room.furniture.push({ name: 'bedroom wardrobe', mesh: wardrobe });

  // Bed.
  const bedFrame = addBox(room, scene, mat(PALETTE.wood, 0.85, tex('wood')), -1.4, 0.28, 0.6, 1.6, 0.5, 2.0, 'bed frame');
  const mattress = addBox(room, scene, mat(PALETTE.cream, 0.9, tex('plaster')), -1.4, 0.6, 0.6, 1.5, 0.12, 1.9, 'mattress');
  const cover = addBox(room, scene, mat(PALETTE.marigold, 0.9, tex('cloth')), -1.4, 0.72, 0.6, 1.4, 0.1, 1.7, 'bed cover', false);
  room.furniture.push({ name: 'bed', mesh: bedFrame }, { name: 'mattress', mesh: mattress });

  // Character: after has face/hair/clothing; before blank.
  character(room, scene, 'bedroom resident', variant,
    { x: -0.6, y: 0, z: -0.4, color: PALETTE.teal, hairColor: PALETTE.dark });

  const lamp = new T.PointLight(PALETTE.candle, 10, 6, 1.5);
  lamp.position.set(-1.6, 1.2, 0.8); lamp.name = 'bedroom lamp';
  scene.add(lamp);
  room.lights.push({ count: 1, on: variant === 'after' ? 1 : 0 });

  instancedProps(room, scene, new T.SphereGeometry(0.06, 8, 6), mat(PALETTE.marigold), [
    { x: -1.1, y: 0.62, z: 0.5 }, { x: -0.9, y: 0.62, z: 0.5 }, { x: -0.7, y: 0.62, z: 0.5 },
    { x: 1.1, y: 0.62, z: -0.4 }, { x: 1.3, y: 0.62, z: -0.4 },
  ], 'bedroom marigolds');
  instancedProps(room, scene, new T.BoxGeometry(0.08, 0.08, 0.08), mat(PALETTE.terra), [
    { x: -1.8, y: 0.12, z: 1.2 }, { x: 1.7, y: 0.12, z: -1.2 }, { x: -1.7, y: 0.12, z: -1.3 },
  ], 'bedroom pots');

  return room;
}
