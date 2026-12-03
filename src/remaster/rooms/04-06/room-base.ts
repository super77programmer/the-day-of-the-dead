import * as T from 'three';
import { PALETTE, tex, mat } from './palette';

/** Room descriptor produced by every builder. */
export interface RoomDef {
  id: string;
  variant: 'before' | 'after';
  scene: T.Group;
  camera: { position: [number, number, number]; look: [number, number, number]; fov: number; near: number };
  walls: T.Mesh[];
  floors: T.Mesh[];
  windows: { mesh: T.Group; hasLight: boolean; hasCurtain: boolean; name: string }[];
  characters: { name: string; hasFace: boolean; hasHair: boolean; hasClothing: boolean; rig?: T.Object3D }[];
  furniture: { name: string; mesh: T.Object3D }[];
  props: { count: number; instanced: number; name: string }[];
  lights: { count: number; on: number }[];
  floorArea: number;
}

export function base(id: string, variant: 'before' | 'after', floorArea: number,
              camPos: [number, number, number], camLook: [number, number, number], fov = 60): RoomDef {
  const scene = new T.Group(); scene.name = id;
  return { id, variant, scene,
    camera: { position: camPos, look: camLook, fov, near: 0.05 },
    walls: [], floors: [], windows: [], characters: [], furniture: [], props: [], lights: [], floorArea };
}

export function addBox(room: RoomDef, parent: T.Group, material: T.Material, x: number, y: number, z: number,
                w: number, h: number, d: number, name: string, shadow = true): T.Mesh {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.name = name;
  m.castShadow = shadow; m.receiveShadow = shadow;
  parent.add(m); return m;
}

export function character(room: RoomDef, parent: T.Group, name: string, variant: 'before' | 'after',
                   { x = 0, y = 0, z = 0, color = PALETTE.rose, hairColor = PALETTE.dark }: { x?: number; y?: number; z?: number; color?: T.ColorRepresentation; hairColor?: T.ColorRepresentation } = {}) {
  const rig = new T.Group(); rig.name = name; rig.position.set(x, y, z);
  rig.castShadow = true; rig.receiveShadow = true;
  parent.add(rig);

  const torso = new T.Mesh(new T.BoxGeometry(0.42, 0.72, 0.30), mat(color as number | string, 0.95));
  torso.position.set(0, 0.9, 0); torso.castShadow = true; torso.receiveShadow = true;
  torso.name = `${name} clothing`;
  rig.add(torso);

  const head = new T.Group(); head.position.set(0, 1.32, 0); head.name = `${name} head`; rig.add(head);
  const skull = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), mat(PALETTE.cream));
  skull.castShadow = true; skull.receiveShadow = true; head.add(skull);

  let hasFace = false, hasHair = false;
  if (variant === 'after') {
    hasFace = true; hasHair = true;
    addFaceParts(head, name);
    const hairMesh = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), mat(hairColor as number | string, 0.85));
    hairMesh.position.set(0, 0.10, 0.02); hairMesh.castShadow = true; hairMesh.receiveShadow = true;
    hairMesh.name = `${name} hair`;
    head.add(hairMesh);
  } else {
    // BEFORE: blank sphere head — an automatic failure per QA bar 1.5.
    skull.name = `${name} blank head`;
  }
  // Hands / feet represented at appropriate detail.
  const hands = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.05), mat(PALETTE.cream));
  hands.position.set(0, 0.4, 0.22); hands.name = `${name} hands`; rig.add(hands);
  const feet = new T.Mesh(new T.BoxGeometry(0.06, 0.04, 0.09), mat(PALETTE.wood));
  feet.position.set(0, 0.02, 0.16); feet.name = `${name} feet`; rig.add(feet);

  room.characters.push({ name, hasFace, hasHair, hasClothing: true, rig });
  return rig;
}

function addFaceParts(head: T.Group, name: string) {
  const parts = [
    [new T.SphereGeometry(0.018, 6, 4), PALETTE.dark, -0.045, 0.02, 0.105, 'left eye'] as const,
    [new T.SphereGeometry(0.018, 6, 4), PALETTE.dark,  0.045, 0.02, 0.105, 'right eye'] as const,
    [new T.BoxGeometry(0.05, 0.012, 0.02), PALETTE.dark, -0.05, 0.05, 0.11, 'left brow'] as const,
    [new T.BoxGeometry(0.05, 0.012, 0.02), PALETTE.dark,  0.05, 0.05, 0.11, 'right brow'] as const,
    [new T.BoxGeometry(0.02, 0.025, 0.02), PALETTE.terra,  0, -0.01, 0.12, 'nose'] as const,
    [new T.BoxGeometry(0.04, 0.008, 0.01), PALETTE.dark,   0, -0.045, 0.118, 'mouth'] as const,
  ];
  for (const [geo, color, x, y, z, label] of parts) {
    const m = new T.Mesh(geo as T.BufferGeometry, mat(color));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    m.name = `${name} ${label}`;
    head.add(m);
  }
}

export function window(room: RoomDef, parent: T.Group, name: string, variant: 'before' | 'after',
                { x = 0, y = 1.6, z = 0, w = 1.4, h = 1.1, angle = 0 } = {}) {
  const win = new T.Group(); win.name = name; win.position.set(x, y, z); win.rotation.y = angle;
  parent.add(win);
  const frame = new T.Mesh(new T.BoxGeometry(w + 0.14, h + 0.14, 0.10), mat(PALETTE.wood, 0.85, tex('wood')));
  frame.position.set(0, 0, -0.05); frame.name = `${name} frame`;
  win.add(frame);
  const glazing = new T.Mesh(new T.BoxGeometry(w, h, 0.04), mat(PALETTE.cream, 0.35));
  glazing.position.set(0, 0, 0.03); glazing.name = `${name} glazing`;
  win.add(glazing);

  let hasLight = false, hasCurtain = false;
  if (variant === 'after') {
    hasLight = true; hasCurtain = true;
    const glow = new T.Mesh(new T.BoxGeometry(w * 0.9, h * 0.9, 0.02), mat(PALETTE.candle, 0.2));
    glow.position.set(0, 0, 0.05); glow.name = `${name} glow`;
    win.add(glow);
    for (const sx of [-1, 1]) {
      const cur = new T.Mesh(new T.BoxGeometry(0.12, h, 0.03), mat(PALETTE.indigo, 0.85, tex('plaster')));
      cur.position.set(sx * (w / 2 + 0.09), 0, 0.01); cur.castShadow = true; cur.receiveShadow = true;
      cur.name = `${name} ${sx < 0 ? 'left' : 'right'} curtain`;
      win.add(cur);
    }
    const light = new T.PointLight(PALETTE.candle, 12, 8, 1.5);
    light.position.set(0, 0, 0.06); light.name = `${name} light`;
    win.add(light);
  }
  room.windows.push({ mesh: win, hasLight, hasCurtain, name });
  return win;
}

export function instancedProps(room: RoomDef, parent: T.Group, geo: T.BufferGeometry, material: T.Material,
                        spots: { x: number; y: number; z: number; s?: number; ry?: number }[],
                        name: string, shadow = true) {
  const im = new T.InstancedMesh(geo, material, Math.max(1, spots.length));
  im.name = name; im.castShadow = shadow; im.receiveShadow = shadow;
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  spots.forEach((p, i) => {
    e.set(0, p.ry ?? 0, 0); q.setFromEuler(e);
    m.compose(new T.Vector3(p.x, p.y, p.z), q, new T.Vector3(p.s ?? 1, p.s ?? 1, p.s ?? 1));
    im.setMatrixAt(i, m);
  });
  im.instanceMatrix.needsUpdate = true;
  parent.add(im);
  room.props.push({ count: spots.length, instanced: 1, name });
  return im;
}
