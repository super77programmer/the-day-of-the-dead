import * as T from 'three';
import { mat, makeProceduralTexture, PALETTE } from './audit.mjs';

/** Shared texture library (procedural, headless, no DOM). */
const TEX = {
  plaster: makeProceduralTexture('plaster'),
  tile: makeProceduralTexture('tile'),
  wood: makeProceduralTexture('wood'),
  rug: makeProceduralTexture('rug'),
  wainscot: makeProceduralTexture('wainscot'),
};

/** Attach a box to a group, recording it for the auditor. */
function box(g, parent, mat, x, y, z, w, h, d, name, shadow = true) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.name = name;
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  parent.add(m);
  g.boxes.push(m);
  return m;
}

/** Build one character rig: head with face/hair, clothed torso, shadowed. */
function character(g, parent, name, { variant, x, y, z, color, hairColor } = {}) {
  const rig = new T.Group();
  rig.name = name;
  rig.position.set(x, y, z);
  rig.castShadow = true;
  rig.receiveShadow = true;
  parent.add(rig);

  // Torso / clothing detail.
  const torso = new T.Mesh(new T.BoxGeometry(0.42, 0.72, 0.30), mat(color ?? PALETTE.rose));
  torso.position.set(0, 0.9, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torso.name = `${name} clothing`;
  rig.add(torso);

  // Head.
  const head = new T.Group();
  head.position.set(0, 1.32, 0);
  head.name = `${name} head`;
  rig.add(head);
  const skull = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), mat(PALETTE.cream));
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  let hasFace = false, hasHair = false;
  if (variant === 'after') {
    hasFace = true;
    hasHair = true;
    // Eyes.
    (()=>{const m=new T.Mesh(new T.SphereGeometry(0.018, 6, 4), mat(PALETTE.dark));m.position.set(-0.045, 0.02, 0.105);m.castShadow=true;m.receiveShadow=true;m.name=`${name} left eye`;head.add(m);})();
    (()=>{const m=new T.Mesh(new T.SphereGeometry(0.018, 6, 4), mat(PALETTE.dark));m.position.set(0.045, 0.02, 0.105);m.castShadow=true;m.receiveShadow=true;m.name=`${name} right eye`;head.add(m);})();
    // Brows.
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.05, 0.012, 0.02), mat(PALETTE.dark));m.position.set(-0.05, 0.05, 0.11);m.castShadow=true;m.receiveShadow=true;m.name=`${name} left brow`;head.add(m);})();
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.05, 0.012, 0.02), mat(PALETTE.dark));m.position.set(0.05, 0.05, 0.11);m.castShadow=true;m.receiveShadow=true;m.name=`${name} right brow`;head.add(m);})();
    // Nose.
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.02, 0.025, 0.02), mat(PALETTE.terra));m.position.set(0, -0.01, 0.12);m.castShadow=true;m.receiveShadow=true;m.name=`${name} nose`;head.add(m);})();
    // Mouth.
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.04, 0.008, 0.01), mat(PALETTE.dark));m.position.set(0, -0.045, 0.118);m.castShadow=true;m.receiveShadow=true;m.name=`${name} mouth`;head.add(m);})();
    // Hair cap.
    const hair = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), mat(hairColor ?? PALETTE.dark));
    hair.position.set(0, 0.10, 0.02);
    hair.castShadow = true;
    hair.receiveShadow = true;
    hair.name = `${name} hair`;
    head.add(hair);
  }

  return { rig, mesh: rig, hasFace, hasHair, hasClothing: true };
}

/** Build a window group with light/glow + curtains. */
function window(g, parent, name, { variant, x, y, z, w, h, angle = 0 } = {}) {
  const win = new T.Group();
  win.name = name;
  win.position.set(x, y, z);
  win.rotation.y = angle;
  parent.add(win);

  // Glass pane.
  const glass = new T.Mesh(new T.BoxGeometry(w, h, 0.04), mat(PALETTE.cream, 0.35));
  glass.position.set(0, 0, 0.03);
  glass.castShadow = false;
  glass.receiveShadow = false;
  win.add(glass);

  let hasLight = false, hasCurtain = false;
  if (variant === 'after') {
    hasLight = true;
    hasCurtain = true;
    // Warm glow behind the glass (view / glow).
    const glow = new T.Mesh(new T.BoxGeometry(w * 0.9, h * 0.9, 0.02), mat(PALETTE.candle, 0.2));
    glow.position.set(0, 0, 0.05);
    glow.name = `${name} glow`;
    win.add(glow);
    // Curtains on both sides.
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.12, h, 0.03), mat(PALETTE.indigo, 0.85, TEX.plaster));m.position.set(-w / 2 - 0.09, 0, 0.01);m.castShadow=true;m.receiveShadow=true;m.name=`${name} left curtain`;win.add(m);})();
    (()=>{const m=new T.Mesh(new T.BoxGeometry(0.12, h, 0.03), mat(PALETTE.indigo, 0.85, TEX.plaster));m.position.set(w / 2 + 0.09, 0, 0.01);m.castShadow=true;m.receiveShadow=true;m.name=`${name} right curtain`;win.add(m);})();
    // Warm window light.
    const light = new T.PointLight(PALETTE.candle, 12, 8, 1.5);
    light.position.set(0, 0, 0.06);
    light.name = `${name} light`;
    win.add(light);
  }
  win.hasLight = hasLight;
  win.hasCurtain = hasCurtain;
  return { mesh: win, hasLight, hasCurtain };
}

/** Base room skeleton. */
function base(id, variant, floorArea, cameraPos, cameraLook) {
  const scene = new T.Group();
  scene.name = id;
  const g = { boxes: [] };
  g.scene = scene;
  g.walls = [];
  g.floors = [];
  g.windows = [];
  g.characters = [];
  g.furniture = [];
  g.props = [];
  g.lights = [];
  g.floorArea = floorArea;
  g.camera = { position: cameraPos, look: cameraLook };
  g.id = id;
  g.variant = variant;
  return g;
}

/** Add an instanced prop cluster (counts as one draw call, many props). */
function instancedProps(g, parent, geo, mat, spots, name, shadow = true) {
  const im = new T.InstancedMesh(geo, mat, spots.length);
  im.name = name;
  im.castShadow = shadow;
  im.receiveShadow = shadow;
  const m = new T.Matrix4();
  spots.forEach((p, i) => {
    m.compose(new T.Vector3(p.x, p.y, p.z), new T.Quaternion().setFromEuler(new T.Euler(0, p.ry ?? 0, 0)), new T.Vector3(p.s ?? 1, p.s ?? 1, p.s ?? 1));
    im.setMatrixAt(i, m);
  });
  im.instanceMatrix.needsUpdate = true;
  parent.add(im);
  g.props.push(im);
  g.propsCount = (g.propsCount ?? 0) + spots.length;
  return im;
}

// ════════════════════════════════════════════════════════════════════════════
// ROOM 4 — BEDROOM (before: wardrobe dominates, flat surfaces; after: remastered)
// ════════════════════════════════════════════════════════════════════════════
export function buildRoom4({ variant } = { variant: 'before' }) {
  const g = base('room-4-bedroom', variant, 16, [-3.6, 1.7, -3.4], [0.6, 1.6, 0.4]);
  const { scene, walls, floors, windows, characters, furniture, props, lights } = g;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, TEX.plaster) : mat(0xddaa55);
  const floorMat = variant === 'after' ? mat(PALETTE.wood, 0.86, TEX.wood) : mat(0x8b5a30);
  const rugMat = mat(PALETTE.rose, 0.9, TEX.rug);

  // Floor.
  const floor = box(g, scene, floorMat, 0, 0, 0, 4, 0.12, 4, 'bedroom floor');
  g.floors.push(floor);

  // Rug (after only).
  if (variant === 'after') {
    box(g, scene, rugMat, 0, 0.065, 0, 2.6, 0.02, 2.2, 'bedroom rug', false);
  }

  // Walls — angled so no single wall dominates the viewport.
  box(g, scene, wallMat, -2, 1.6, 0, 0.12, 3.2, 4, 'bedroom west wall');
  box(g, scene, wallMat, 2, 1.6, 0, 0.12, 3.2, 4, 'bedroom east wall');
  box(g, scene, wallMat, 0, 1.6, -2, 4, 3.2, 0.12, 'bedroom south wall');
  box(g, scene, wallMat, 0, 1.6, 2, 4, 3.2, 0.12, 'bedroom north wall');
  walls.push(...scene.children.filter(c => c.name && c.name.includes('wall')));

  // Window (after: light + curtains).
  const win = window(g, scene, 'bedroom window', { variant, x: 0, y: 1.6, z: -2, w: 1.4, h: 1.1 });
  g.windows.push(win.mesh);

  // Wardrobe — before: giant, flat, blocks camera; after: properly scaled, textured, to the side.
  const wardrobeMat = variant === 'after' ? mat(PALETTE.wood, 0.85, TEX.wood) : mat(0xffe066);
  const wardrobe = box(g, scene, wardrobeMat,
    variant === 'after' ? 1.9 : 0.0, variant === 'after' ? 1.0 : 1.6, variant === 'after' ? 1.2 : -0.9,
    variant === 'after' ? 1.0 : 3.4, variant === 'after' ? 2.0 : 3.2, variant === 'after' ? 0.6 : 0.12,
    'bedroom wardrobe');
  g.furniture.push({ mesh: wardrobe, name: 'bedroom wardrobe' });

  // Bed.
  box(g, scene, mat(PALETTE.wood, 0.85, TEX.wood), -1.4, 0.28, 0.6, 1.6, 0.5, 2.0, 'bed frame');
  box(g, scene, mat(PALETTE.cream, 0.9, TEX.plaster), -1.4, 0.6, 0.6, 1.5, 0.12, 1.9, 'mattress');
  box(g, scene, mat(PALETTE.marigold, 0.9, TEX.cloth), -1.4, 0.72, 0.6, 1.4, 0.1, 1.7, 'bed cover', false);
  g.furniture.push({ mesh: scene.children[scene.children.length - 3], name: 'bed' });

  // Character — before: faceless cylinder; after: face + hair + clothing.
  const ch = character(g, scene, 'bedroom resident', {
    variant, x: -0.6, y: 0, z: -0.4, color: PALETTE.teal, hairColor: PALETTE.dark,
  });
  g.characters.push(ch);

  // Lights.
  const lamp = new T.PointLight(PALETTE.candle, 10, 6, 1.5);
  lamp.position.set(-1.6, 1.2, 0.8);
  lamp.name = 'bedroom lamp';
  scene.add(lamp);
  g.lights.push(lamp);

  // Props (dense).
  instancedProps(g, scene, new T.SphereGeometry(0.06, 8, 6), mat(PALETTE.marigold), [
    { x: -1.1, y: 0.62, z: 0.5 }, { x: -0.9, y: 0.62, z: 0.5 }, { x: -0.7, y: 0.62, z: 0.5 },
    { x: 1.1, y: 0.62, z: -0.4 }, { x: 1.3, y: 0.62, z: -0.4 },
  ], 'bedroom marigolds');
  instancedProps(g, scene, new T.BoxGeometry(0.08, 0.08, 0.08), mat(PALETTE.terra), [
    { x: -1.8, y: 0.12, z: 1.2 }, { x: 1.7, y: 0.12, z: -1.2 }, { x: -1.7, y: 0.12, z: -1.3 },
  ], 'bedroom pots');

  return g;
}

// ════════════════════════════════════════════════════════════════════════════
// ROOM 5 — KITCHEN / SUPPER COURT (before: flat, giant table; after: remastered)
// ════════════════════════════════════════════════════════════════════════════
export function buildRoom5({ variant } = { variant: 'before' }) {
  const g = base('room-5-kitchen', variant, 20, [-3.6, 1.7, -2.8], [1.0, 1.6, 0.4]);
  const { scene, walls, floors, windows, characters, furniture, props, lights } = g;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, TEX.plaster) : mat(0xcc8844);
  const floorMat = variant === 'after' ? mat(PALETTE.terra, 0.9, TEX.tile) : mat(0xa66a4a);

  const floor = box(g, scene, floorMat, 0, 0, 0, 5, 0.12, 4, 'kitchen floor');
  g.floors.push(floor);

  box(g, scene, wallMat, -2.5, 1.6, 0, 0.12, 3.2, 4, 'kitchen west wall');
  box(g, scene, wallMat, 2.5, 1.6, 0, 0.12, 3.2, 4, 'kitchen east wall');
  box(g, scene, wallMat, 0, 1.6, -2, 5, 3.2, 0.12, 'kitchen south wall');
  box(g, scene, wallMat, 0, 1.6, 2, 5, 3.2, 0.12, 'kitchen north wall');
  walls.push(...scene.children.filter(c => c.name && c.name.includes('wall')));

  const win = window(g, scene, 'kitchen window', { variant, x: 0, y: 1.6, z: -2, w: 1.6, h: 1.2 });
  g.windows.push(win.mesh);

  // Table — before: giant, blocks camera; after: proper scale, textured, to the side.
  const tableMat = variant === 'after' ? mat(PALETTE.wood, 0.85, TEX.wood) : mat(0xffe066);
  const table = box(g, scene, tableMat,
    variant === 'after' ? 1.4 : 0.0, variant === 'after' ? 0.42 : 1.6, variant === 'after' ? 0.8 : -0.6,
    variant === 'after' ? 1.1 : 3.6, variant === 'after' ? 0.06 : 3.2, variant === 'after' ? 0.7 : 0.12,
    'kitchen table');
  g.furniture.push({ mesh: table, name: 'kitchen table' });
  for (const dx of [-0.45, 0.45]) {
    box(g, scene, tableMat, variant === 'after' ? 1.4 + dx : dx, variant === 'after' ? 0.22 : 1.6, variant === 'after' ? 0.8 : -0.6, 0.05, 0.72, 0.05, 'table leg');
  }

  // Counter with shelves (after: detailed props).
  if (variant === 'after') {
    box(g, scene, mat(PALETTE.wood, 0.85, TEX.wood), -1.9, 0.45, -1.4, 1.4, 0.9, 0.5, 'kitchen counter');
    box(g, scene, mat(PALETTE.terra, 0.9, TEX.tile), -1.9, 0.92, -1.4, 1.4, 0.06, 0.5, 'counter top');
    instancedProps(g, scene, new T.SphereGeometry(0.05, 7, 5), mat(PALETTE.marigold), [
      { x: -1.6, y: 0.97, z: -1.4 }, { x: -1.3, y: 0.97, z: -1.4 }, { x: -1.0, y: 0.97, z: -1.4 },
    ], 'kitchen bread loaves');
  }

  // Character.
  const ch = character(g, scene, 'kitchen resident', {
    variant, x: 0.4, y: 0, z: 0.2, color: PALETTE.ochre, hairColor: PALETTE.wood,
  });
  g.characters.push(ch);

  // Lights.
  const lamp = new T.PointLight(PALETTE.candle, 14, 8, 1.5);
  lamp.position.set(-1.6, 1.3, -1.2);
  lamp.name = 'kitchen lamp';
  scene.add(lamp);
  g.lights.push(lamp);

  // Props (dense).
  instancedProps(g, scene, new T.CylinderGeometry(0.05, 0.05, 0.12, 8), mat(PALETTE.terra), [
    { x: -2.1, y: 0.14, z: 1.0 }, { x: 2.1, y: 0.14, z: -0.8 }, { x: -1.9, y: 0.14, z: -1.1 },
    { x: 1.8, y: 0.14, z: 1.1 }, { x: 0.0, y: 0.14, z: 1.6 },
  ], 'kitchen jars');
  instancedProps(g, scene, new T.SphereGeometry(0.04, 7, 5), mat(PALETTE.marigold), [
    { x: -1.1, y: 0.12, z: 0.6 }, { x: 1.2, y: 0.12, z: -0.4 },
  ], 'kitchen fruit');

  return g;
}

// ════════════════════════════════════════════════════════════════════════════
// ROOM 6 — FAMILY ROOM (first priority: before has three flat yellow rectangles)
// ═══════════════════════════════════════════════════════════════════════════
export function buildRoom6({ variant } = { variant: 'before' }) {
  const g = base('room-6-family-room', variant, 30, [-4.2, 1.7, -4.0], [1.4, 1.6, 0.8]);
  const { scene, walls, floors, windows, characters, furniture, props, lights } = g;

  const wallMat = variant === 'after' ? mat(PALETTE.cream, 0.9, TEX.plaster) : mat(0xffe066);
  const floorMat = variant === 'after' ? mat(PALETTE.wood, 0.86, TEX.wood) : mat(0x8b5a30);

  const floor = box(g, scene, floorMat, 0, 0, 0, 6, 0.12, 5, 'family room floor');
  g.floors.push(floor);

  if (variant === 'after') {
    box(g, scene, mat(PALETTE.rose, 0.9, TEX.rug), 0, 0.065, 0, 3.8, 0.02, 3.2, 'family room rug', false);
  }

  // Walls.
  box(g, scene, wallMat, -3, 1.6, 0, 0.12, 3.2, 5, 'family room west wall');
  box(g, scene, wallMat, 3, 1.6, 0, 0.12, 3.2, 5, 'family room east wall');
  box(g, scene, wallMat, 0, 1.6, -2.5, 6, 3.2, 0.12, 'family room south wall');
  box(g, scene, wallMat, 0, 1.6, 2.5, 6, 3.2, 0.12, 'family room north wall');
  walls.push(...scene.children.filter(c => c.name && c.name.includes('wall')));

  // BEFORE: three huge flat yellow rectangles — the defect.
  if (variant === 'before') {
    box(g, scene, mat(PALETTE.marigold), -1.5, 1.6, -1.0, 2.2, 2.2, 0.06, 'family room yellow rectangle 1');
    box(g, scene, mat(PALETTE.marigold), 0.0, 1.6, -1.0, 2.2, 2.2, 0.06, 'family room yellow rectangle 2');
    box(g, scene, mat(PALETTE.marigold), 1.5, 1.6, -1.0, 2.2, 2.2, 0.06, 'family room yellow rectangle 3');
  }

  const win = window(g, scene, 'family room window', { variant, x: 0, y: 1.6, z: -2.5, w: 2.0, h: 1.4 });
  g.windows.push(win.mesh);

  // Sofa — after: textured, to the side, with throw.
  const sofaMat = variant === 'after' ? mat(PALETTE.indigo, 0.85, TEX.cloth) : mat(0xffe066);
  const sofa = box(g, scene, sofaMat,
    variant === 'after' ? -2.4 : -0.4, variant === 'after' ? 0.42 : 1.4, variant === 'after' ? 1.0 : -0.8,
    variant === 'after' ? 1.7 : 3.6, variant === 'after' ? 0.8 : 2.8, variant === 'after' ? 0.7 : 0.12,
    'family room sofa');
  g.furniture.push({ mesh: sofa, name: 'family room sofa' });
  if (variant === 'after') {
    box(g, scene, mat(PALETTE.marigold, 0.9, TEX.cloth), -2.4, 0.88, 1.0, 0.5, 0.12, 0.5, 'sofa throw', false);
  }

  // Coffee table.
  box(g, scene, mat(PALETTE.wood, 0.85, TEX.wood), variant === 'after' ? -1.4 : -0.4, variant === 'after' ? 0.28 : 1.4, variant === 'after' ? 1.0 : -0.8, 0.7, 0.06, 0.9, 'coffee table');
  g.furniture.push({ mesh: scene.children[scene.children.length - 1], name: 'coffee table' });

  // Character.
  const ch = character(g, scene, 'family room resident', {
    variant, x: 0.6, y: 0, z: -0.2, color: PALETTE.rose, hairColor: PALETTE.wood,
  });
  g.characters.push(ch);

  // Lights — warm candle chandelier + lamps.
  const chandelier = new T.PointLight(PALETTE.candle, 18, 10, 1.5);
  chandelier.position.set(0, 2.4, 0);
  chandelier.name = 'family room chandelier';
  scene.add(chandelier);
  g.lights.push(chandelier);
  const lamp = new T.PointLight(PALETTE.candle, 10, 6, 1.5);
  lamp.position.set(2.6, 1.2, -1.6);
  lamp.name = 'family room lamp';
  scene.add(lamp);
  g.lights.push(lamp);

  // Props (dense).
  instancedProps(g, scene, new T.SphereGeometry(0.07, 8, 6), mat(PALETTE.marigold), [
    { x: -2.5, y: 0.12, z: 1.4 }, { x: 2.5, y: 0.12, z: -1.4 }, { x: -2.2, y: 0.12, z: -1.2 },
    { x: 2.2, y: 0.12, z: 1.2 }, { x: 0.0, y: 0.12, z: 2.0 }, { x: -1.5, y: 0.12, z: -1.8 },
    { x: -2.0, y: 0.12, z: -1.5 }, { x: 2.0, y: 0.12, z: 1.6 }, { x: -1.0, y: 0.12, z: -2.0 },
    { x: 1.0, y: 0.12, z: 2.0 }, { x: -2.6, y: 0.12, z: 0.5 }, { x: 2.6, y: 0.12, z: -0.5 },
  ], 'family room marigolds');
  instancedProps(g, scene, new T.BoxGeometry(0.07, 0.07, 0.07), mat(PALETTE.terra), [
    { x: 2.8, y: 0.12, z: 0.8 }, { x: -2.8, y: 0.12, z: -0.8 }, { x: 1.5, y: 0.12, z: -1.9 },
    { x: -1.0, y: 0.12, z: 2.2 }, { x: 1.0, y: 0.12, z: -2.2 },
    { x: -2.0, y: 0.12, z: 2.0 }, { x: 2.0, y: 0.12, z: -2.0 },
  ], 'family room pots');

  return g;
}

/** All rooms in the remaster set (Rooms 4, 5, 6). */
export function buildRooms({ variant } = { variant: 'before' }) {
  return [buildRoom4({ variant }), buildRoom5({ variant }), buildRoom6({ variant })];
}
