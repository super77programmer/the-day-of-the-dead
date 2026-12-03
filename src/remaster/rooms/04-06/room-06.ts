import * as T from 'three';
import { PALETTE, tex, mat } from './palette';
import { RoomDef, base, addBox, character, window, instancedProps } from './room-base';

/** Build Room 6 — Family Room (the Family Room from the tour, first priority). */
export function buildRoom({ variant = 'after' }: { variant: 'before' | 'after' } = { variant: 'after' }): RoomDef {
  const room = base('room-06-family-room', variant, 30,
    [0, 1.65, -4.0], [0, 1.6, 0.5], 60);
  const { scene } = room;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, tex('plaster')) : mat(PALETTE.marigold);
  const floorMat = variant === 'after' ? mat(PALETTE.wood, 0.86, tex('wood')) : mat(0x8b5a30);

  // Floor.
  const floor = addBox(room, scene, floorMat, 0, 0, 0, 6, 0.13, 5, 'family room floor', false);
  floor.receiveShadow = true; room.floors.push(floor);
  if (variant === 'after') {
    const rug = addBox(room, scene, mat(PALETTE.rose, 0.9, tex('rug')), 0, 0.065, 0, 3.8, 0.02, 3.2, 'family room rug', false);
    room.floors.push(rug);
  }

  // Walls — angled so no single wall dominates the viewport.
  const wallNames = ['family room west wall', 'family room east wall', 'family room south wall', 'family room north wall'];
  const wallPos = [[-3, 1.6, 0, 0.12, 3.2, 5], [3, 1.6, 0, 0.12, 3.2, 5], [0, 1.6, -2.5, 6, 3.2, 0.12], [0, 1.6, 2.5, 6, 3.2, 0.12]];
  for (let i = 0; i < wallPos.length; i++) {
    const [x, y, z, w, h, d] = wallPos[i];
    const m = addBox(room, scene, wallMat, x, y, z, w, h, d, wallNames[i]);
    room.walls.push(m);
  }

  // BEFORE: three huge flat yellow rectangles occupying the foreground (the critical defect).
  // Camera at z = -4.0 looking toward +z; rectangles at z = -3.4 are 0.6 m from camera (< 0.75 m clearance)
  // and 2.2 m tall so they blanket the viewport at 60 deg FOV. South wall stays at z = -2.5 (1.5 m away, safe).
  if (variant === 'before') {
    for (const [i, ox] of [-1.5, 0, 1.5].entries()) {
      const rect = addBox(room, scene, mat(PALETTE.marigold), ox, 1.6, -3.4, 2.2, 2.2, 0.06,
        `family room yellow rectangle ${i + 1}`, false);
      room.walls.push(rect);
    }
  }

  // Window: after has frame, recess, glazing, glow, curtains, light.
  window(room, scene, 'family room window', variant, { x: 0, y: 1.6, z: -2.5, w: 2.0, h: 1.4 });

  // Sofa: after textured & to the side; before a flat block in the sightline.
  const sofaMat = variant === 'after' ? mat(PALETTE.indigo, 0.85, tex('cloth')) : mat(PALETTE.marigold);
  const sofa = addBox(room, scene, sofaMat,
    variant === 'after' ? -2.4 : -0.4, variant === 'after' ? 0.42 : 1.4, variant === 'after' ? 1.0 : -0.8,
    variant === 'after' ? 1.7 : 3.6, variant === 'after' ? 0.8 : 2.8, variant === 'after' ? 0.7 : 0.12,
    'family room sofa');
  room.furniture.push({ name: 'family room sofa', mesh: sofa });
  if (variant === 'after') {
    const throwP = addBox(room, scene, mat(PALETTE.marigold, 0.9, tex('cloth')), -2.4, 0.88, 1.0, 0.5, 0.12, 0.5, 'sofa throw', true);
    room.furniture.push({ name: 'sofa throw', mesh: throwP });
  }

  // Coffee table.
  const table = addBox(room, scene, mat(PALETTE.wood, 0.85, tex('wood')),
    variant === 'after' ? -1.4 : -0.4, variant === 'after' ? 0.28 : 1.4, variant === 'after' ? 1.0 : -0.8,
    0.7, 0.06, 0.9, 'coffee table');
  room.furniture.push({ name: 'coffee table', mesh: table });

  // Character: after has face/hair/clothing; before blank sphere (automatic failure).
  character(room, scene, 'family room resident', variant,
    { x: 0.6, y: 0, z: -0.2, color: PALETTE.rose, hairColor: PALETTE.wood });

  // Lights: warm candle chandelier + corner lamp.
  const chandelier = new T.PointLight(PALETTE.candle, 18, 10, 1.5);
  chandelier.position.set(0, 2.4, 0); chandelier.name = 'family room chandelier';
  scene.add(chandelier);
  const lamp = new T.PointLight(PALETTE.candle, 10, 6, 1.5);
  lamp.position.set(2.6, 1.2, -1.6); lamp.name = 'family room lamp';
  scene.add(lamp);
  room.lights.push({ count: 2, on: variant === 'after' ? 2 : 0 });

  // Props: dense, instanced clusters (one draw call per cluster).
  instancedProps(room, scene, new T.SphereGeometry(0.07, 8, 6), mat(PALETTE.marigold), [
    { x: -2.5, y: 0.12, z: 1.4 }, { x: 2.5, y: 0.12, z: -1.4 }, { x: -2.2, y: 0.12, z: -1.2 },
    { x: 2.2, y: 0.12, z: 1.2 }, { x: 0.0, y: 0.12, z: 2.0 }, { x: -1.5, y: 0.12, z: -1.8 },
    { x: -2.0, y: 0.12, z: -1.5 }, { x: 2.0, y: 0.12, z: 1.6 }, { x: -1.0, y: 0.12, z: -2.0 },
    { x: 1.0, y: 0.12, z: 2.0 }, { x: -2.6, y: 0.12, z: 0.5 }, { x: 2.6, y: 0.12, z: -0.5 },
  ], 'family room marigolds');
  instancedProps(room, scene, new T.BoxGeometry(0.07, 0.07, 0.07), mat(PALETTE.terra), [
    { x: 2.8, y: 0.12, z: 0.8 }, { x: -2.8, y: 0.12, z: -0.8 }, { x: 1.5, y: 0.12, z: -1.9 },
    { x: -1.0, y: 0.12, z: 2.2 }, { x: 1.0, y: 0.12, z: -2.2 }, { x: -2.0, y: 0.12, z: 2.0 },
    { x: 2.0, y: 0.12, z: -2.0 },
  ], 'family room pots');

  return room;
}
