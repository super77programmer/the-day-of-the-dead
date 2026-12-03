// One articulated human for the rooms, streets and households: a sculpted head with real eyes,
// brows, nose, mouth and ears (the shared anatomy face), a hair style, layered clothing (shirt or
// blouse, collar, buttons, belt, apron, shawl, trousers or skirt), modelled hands and shoes, a
// contact shadow under the feet, and poses with idle and activity motion.
//
// Draw calls per figure are fixed at 14: the head is one merged mesh plus one blink lid, the torso
// is one mesh, each arm is three (upper arm, forearm, hand: one per rigid bone, so every joint still
// turns) and each leg is two (thigh, and shin with shoe).
// Each bone's parts are merged into one vertex-coloured mesh, so colour comes from the vertices
// and one shared material serves every figure.
import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {
  addHead, detailMaterial, registerCharacterLife, releaseCharacterLife, torsoGeo, neckGeo, sleeveGeo,
  shortSleeveGeo, upperArmGeo, cuffSleeveGeo, forearmGeo, handGeo, thighGeo, shinGeo, trouserThighGeo,
  trouserShinGeo, shoeGeo, skirtGeo, skirtBandGeo, shawlGeo, pelvisGeo,
} from '../world/anatomy';

export const SKIN_TONES = ['#8d5a3b', '#a86f48', '#c28a5f', '#d9a679', '#6f4530', '#e3b58e'] as const;
export const HAIR_TONES = ['#1d1614', '#3a2a22', '#5a3d2c', '#2b2320', '#6b4a2e'] as const;
export type HairStyle = 'crop' | 'bun' | 'long' | 'braids' | 'bob' | 'none';
export type Pose = 'stand' | 'stand-talk' | 'work' | 'play' | 'sit' | 'sit-talk' | 'sit-eat';
/** A colour is a hex string or a material whose base colour is used. */
export type Colour = string | T.Material;

// ---- quality tier -----------------------------------------------------------------------------
/**
 * `high` runs breathing sway, gestures and blinks. `low` keeps every face, garment, shadow and pose,
 * and drops the idle sway and the gesture loop so the crowd costs less on a low-spec device.
 */
export type CharacterQuality = 'high' | 'low';
let quality: CharacterQuality = 'high';
/** Applies the tier. Figures built after this call pick it up; the contact shadow stays in both tiers. */
export function setCharacterQuality(next: CharacterQuality) { quality = next; }
export function characterQuality(): CharacterQuality { return quality; }
/** Maps the render profile (see render-policy.mjs) onto a character tier. */
export function characterQualityFor(profile: {preset?: string; quality?: string} = {}): CharacterQuality {
  return profile.preset === 'low' || profile.preset === 'school' || profile.quality === 'low' ? 'low' : 'high';
}

// ---- helpers ----------------------------------------------------------------------------------
const vertexMaterial = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.8});
const contactMaterial = new T.MeshBasicMaterial({color: '#140a06', transparent: true, opacity: 0.32, depthWrite: false});
const contactGeometry = new T.CircleGeometry(0.3, 18).rotateX(-Math.PI / 2);
/** The soles rest this far above the figure origin, the placement every caller was tuned to. The contact disc sits level with them. */
const SOLE_LIFT = 0.031;
/** The face (skin, hair, eyes, brows, lips) is scaled as one piece, so its proportions hold. */
const FACE_SCALE = 0.8;
const sphereGeometry = new T.SphereGeometry(1, 8, 6);
const unitBoxGeometry = new T.BoxGeometry(1, 1, 1);
const hatConeGeometry = new T.ConeGeometry(0.15, 0.19, 7);
const cylinderGeometry = new T.CylinderGeometry(0.14, 0.142, 0.05, 18, 1, true);
const apronGeometry = (() => {
  const s = new T.Shape();
  s.moveTo(-0.12, 1.16);
  s.lineTo(0.12, 1.16);
  s.lineTo(0.2, 0.86);
  s.quadraticCurveTo(0.1, 0.8, 0, 0.84);
  s.quadraticCurveTo(-0.1, 0.8, -0.2, 0.86);
  s.closePath();
  return new T.ExtrudeGeometry(s, {depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 6}).translate(0, 0, 0.1);
})();

function hexOf(value: Colour | undefined, fallback: string): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  const colour = (value as T.Material & {color?: T.Color}).color;
  return colour ? `#${colour.getHexString()}` : fallback;
}

/** The number of meshes under `root` that `test` accepts. */
function countMeshes(root: T.Object3D, test: (object: T.Mesh) => boolean): number {
  let n = 0;
  root.traverse(object => { if (object instanceof T.Mesh && test(object)) n++; });
  return n;
}

function place(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): T.Matrix4 {
  return new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
    new T.Vector3(sx, sy, sz),
  );
}

interface Piece {geo: T.BufferGeometry; hex: string; matrix?: T.Matrix4; keepColour?: boolean;}

/** A copy of one geometry with position, normal, uv and colour attributes, transformed and coloured. */
function coloured(piece: Piece): T.BufferGeometry {
  // Flat sources share their corner vertices here (the sculpted face is about half the vertices otherwise).
  const source = piece.geo.index ? piece.geo : mergeVertices(piece.geo);
  const position = source.getAttribute('position');
  const count = position.count;
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(new Float32Array(position.array as Float32Array), 3));
  const normal = source.getAttribute('normal');
  out.setAttribute('normal', normal ? new T.BufferAttribute(new Float32Array(normal.array as Float32Array), 3) : new T.BufferAttribute(new Float32Array(count * 3), 3));
  out.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2));
  const own = source.getAttribute('color');
  const colour = new T.Color(piece.hex);
  const rgb = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    if (piece.keepColour && own) {
      rgb[i * 3] = own.getX(i);
      rgb[i * 3 + 1] = own.getY(i);
      rgb[i * 3 + 2] = own.getZ(i);
    } else {
      rgb[i * 3] = colour.r;
      rgb[i * 3 + 1] = colour.g;
      rgb[i * 3 + 2] = colour.b;
    }
  }
  out.setAttribute('color', new T.BufferAttribute(rgb, 3));
  if (!normal) out.computeVertexNormals();
  // Every piece is indexed (flat sources get an identity index), so mergeGeometries always accepts them.
  if (source.index) out.setIndex(new T.BufferAttribute(new Uint32Array(source.index.array as ArrayLike<number>), 1));
  else {
    const identity = new Uint32Array(count);
    for (let i = 0; i < count; i++) identity[i] = i;
    out.setIndex(new T.BufferAttribute(identity, 1));
  }
  if (piece.matrix) out.applyMatrix4(piece.matrix);
  return out;
}

/** Merges pieces into one vertex-coloured geometry. The inputs are not modified. */
function bake(pieces: Piece[]): T.BufferGeometry | null {
  if (!pieces.length) return null;
  const parts = pieces.map(coloured);
  const merged = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  return merged;
}

// ---- the sculpted head ------------------------------------------------------------------------
interface HeadRaw {skin: T.BufferGeometry[]; hair: T.BufferGeometry[]; detail: T.BufferGeometry[]; lid: T.BufferGeometry[];}
const headCache = new Map<string, HeadRaw>();
let registrations = 0;
const bakedParts = new Map<string, T.BufferGeometry | null>();
/**
 * One baked geometry per look: a head, a torso, a sleeve, a leg. Figures that share the inputs share
 * the geometry. These are never owned by a figure, so dispose() leaves them for the figures still using them.
 */
function bakedPart(key: string, make: () => T.BufferGeometry | null): T.BufferGeometry | null {
  let geometry = bakedParts.get(key);
  if (geometry === undefined) {
    geometry = make();
    bakedParts.set(key, geometry);
  }
  return geometry;
}

/**
 * The head parts from addHead(), in head-local space, grouped by role and cached per design.
 * The cache holds uncoloured geometry, so every figure with the same design shares it.
 */
/** A canonical cache key, so every caller with the same design shares one head. */
function headKey(o: {feminine: boolean; variant: number; moustache: boolean; elder: boolean; smile: number}, style: HairStyle): string {
  return JSON.stringify({feminine: o.feminine, variant: o.variant, style, moustache: o.moustache, elder: o.elder, smile: o.smile});
}

function headRaw(key: string, options: {feminine: boolean; variant: number; style: HairStyle; moustache: boolean; elder: boolean; smile: number}): HeadRaw {
  const cached = headCache.get(key);
  if (cached) return cached;
  const skinMaterial = new T.MeshBasicMaterial(), hairMaterial = new T.MeshBasicMaterial();
  const scratch = new T.Group();
  const face = addHead(scratch, {skin: skinMaterial, hair: hairMaterial}, options);
  const raw: HeadRaw = {skin: [], hair: [], detail: [], lid: []};
  const take = (mesh: T.Mesh) => {
    mesh.updateMatrix();
    return coloured({geo: mesh.geometry, hex: '#ffffff', matrix: mesh.matrix, keepColour: true});
  };
  for (const child of face.children) {
    if (child instanceof T.Group && child.name === 'blink') {
      for (const lid of child.children) if (lid instanceof T.Mesh) raw.lid.push(take(lid));
      continue;
    }
    if (!(child instanceof T.Mesh)) continue;
    const list = child.material === hairMaterial ? raw.hair : child.material === detailMaterial ? raw.detail : raw.skin;
    list.push(take(child));
  }
  releaseCharacterLife(scratch);
  headCache.set(key, raw);
  return raw;
}

// ---- the human --------------------------------------------------------------------------------
export interface HumanSpec {
  variant?: number;
  feminine?: boolean;
  elder?: boolean;
  skin?: Colour;
  hair?: Colour;
  hairStyle?: HairStyle;
  moustache?: boolean;
  smile?: number;
  shirt?: Colour;
  sleeves?: 'long' | 'short';
  trousers?: Colour;
  skirt?: boolean;
  shawl?: Colour | false;
  apron?: Colour | false;
  belt?: Colour | false;
  trim?: Colour;
  shoes?: Colour;
  placket?: boolean;
  /** A cone hat worn on the head (market vendors and customers). */
  hat?: Colour;
  name?: string;
  /** Floor height of the feet, and yaw in radians (0 faces +z). */
  x?: number;
  z?: number;
  base?: number;
  facing?: number;
}

export interface HumanAudit {
  root: T.Object3D;
  head: {role: 'skin' | 'hair' | 'detail'; geometry: T.BufferGeometry}[];
  clothing: string[];
  hands: number;
  shoes: number;
  contact: boolean;
  drawCalls: number;
  animate(time: number): void;
}

export interface Human {
  group: T.Group;
  head: T.Group;
  torso: T.Group;
  face: T.Group;
  arms: T.Group[];
  elbows: T.Group[];
  legs: T.Group[];
  knees: T.Group[];
  /** Left then right shoe meshes (each merged with its lower leg; its lowest point is the sole). */
  shoes: T.Mesh[];
  /** The torso mesh, which holds the hips; its lowest point rests on a seat. */
  pelvis: T.Mesh;
  setPose(pose: Pose): void;
  update(time: number, motion?: boolean): void;
  audit(): HumanAudit;
  dispose(): void;
}

export function createHuman(spec: HumanSpec = {}): Human {
  const v = Math.abs(spec.variant ?? 0);
  const feminine = spec.feminine ?? v % 2 === 0;
  const skin = hexOf(spec.skin, SKIN_TONES[v % SKIN_TONES.length]);
  const hair = hexOf(spec.hair, HAIR_TONES[v % HAIR_TONES.length]);
  const shirt = hexOf(spec.shirt, '#b5552c');
  const trousers = hexOf(spec.trousers, v % 2 ? '#485b91' : '#2b2a2d');
  const shoes = hexOf(spec.shoes, '#3b2a20');
  const trim = hexOf(spec.trim, '#f2e6cf');
  const belt = spec.belt === false ? null : hexOf(spec.belt, '#4a2e1d');
  const style: HairStyle = spec.hairStyle ?? (feminine ? (['bun', 'braids', 'long', 'bob'] as const)[v % 4] : 'crop');
  const moustache = spec.moustache ?? (!feminine && v % 4 === 3);
  const longSleeve = (spec.sleeves ?? (v % 4 === 1 || v % 6 === 2 ? 'long' : 'short')) === 'long';
  const skirted = spec.skirt === true;
  const lowerColour = skirted ? skin : trousers;

  const group = new T.Group();
  group.name = spec.name ?? 'Person';
  const torso = new T.Group(), head = new T.Group(), face = new T.Group();
  face.name = 'face';
  group.add(torso);
  torso.add(head);
  head.position.y = 1.53;
  head.add(face);
  // The shared face is sized for close-up figures; at 80% the head is about 1:6 of a standing adult, not 1:4.5.
  face.scale.setScalar(FACE_SCALE);

  // Head: merged skin, hair and detail, plus a lid mesh that the shared blink loop toggles.
  const options = {feminine, variant: v, style, moustache, elder: spec.elder ?? false, smile: spec.smile ?? 0.55};
  const raw = headRaw(headKey(options, style), options);
  // A hat is baked into the same head mesh (head space), so it adds no draw call. The baked head
  // and blink lid depend only on the design, skin, hair and hat, so figures that share them share
  // one geometry: they are cached, not owned, and dispose() leaves them for the others.
  const hatHex = spec.hat ? hexOf(spec.hat, '#f2e6cf') : '';
  const headGeometry = bakedPart(`${headKey(options, style)}|${skin}|${hair}|${hatHex}`, () => bake([
    ...raw.skin.map(geo => ({geo, hex: skin})),
    ...raw.hair.map(geo => ({geo, hex: hair})),
    ...raw.detail.map(geo => ({geo, hex: '#ffffff', keepColour: true})),
    ...(spec.hat ? [{geo: hatConeGeometry, hex: hatHex, matrix: place(0, 0.27, 0)}] : []),
  ]));
  if (headGeometry) face.add(new T.Mesh(headGeometry, vertexMaterial));
  const blink = new T.Group();
  blink.name = 'blink';
  blink.visible = false;
  const lidGeometry = bakedPart(`lid|${headKey(options, style)}|${skin}`, () => bake(raw.lid.map(geo => ({geo, hex: skin}))));
  if (lidGeometry) blink.add(new T.Mesh(lidGeometry, vertexMaterial));
  face.add(blink);
  registerCharacterLife(face, registrations++ * 1.618 + v, blink);

  // Torso bone: one merged mesh of the body, collar, belt, lower garment, apron and shawl.
  const torsoPieces: Piece[] = [
    {geo: torsoGeo(1.25, feminine), hex: shirt},
    {geo: neckGeo, hex: skin, matrix: place(0, 1.305, 0)},
    {geo: sphereGeometry, hex: trim, matrix: place(-0.04, 1.325, 0.058, 0, 0, -0.45, 0.038, 0.016, 0.018)},
    {geo: sphereGeometry, hex: trim, matrix: place(0.04, 1.325, 0.058, 0, 0, 0.45, 0.038, 0.016, 0.018)},
  ];
  if (!feminine && v % 2 === 1 || spec.placket) {
    torsoPieces.push({geo: unitBoxGeometry, hex: trim, matrix: place(0, 1.12, 0.099, 0, 0, 0, 0.034, 0.32, 0.008)});
    for (const y of [1.02, 1.1, 1.18, 1.26]) torsoPieces.push({geo: sphereGeometry, hex: '#b5552c', matrix: place(0, y, 0.105, 0, 0, 0, 0.008, 0.008, 0.004)});
  }
  if (feminine) {
    for (let i = 0; i < 5; i++) torsoPieces.push({geo: sphereGeometry, hex: i % 2 ? '#d9a13a' : trim, matrix: place((i - 2) * 0.035, 1.285 - Math.abs(i - 2) * 0.012, 0.094, 0, 0, 0, 0.012, 0.012, 0.006)});
  }
  if (belt) torsoPieces.push({geo: cylinderGeometry, hex: belt, matrix: place(0, 0.958, 0, 0, 0, 0, 1, 1, 0.66)});
  if (skirted) {
    torsoPieces.push({geo: skirtGeo(0.5, 0.25, 0.148, 7), hex: trousers, matrix: place(0, 0.86, 0)});
    torsoPieces.push({geo: skirtBandGeo(0.5, 0.25, 0.88, 0.97, 0.148, 7), hex: trim, matrix: place(0, 0.86, 0)});
  } else {
    torsoPieces.push({geo: pelvisGeo, hex: trousers, matrix: place(0, 0.875, 0)});
  }
  if (spec.apron !== false) torsoPieces.push({geo: apronGeometry, hex: hexOf(spec.apron, '#f4ead7')});
  if (spec.shawl !== undefined && spec.shawl !== false) torsoPieces.push({geo: shawlGeo(1.25), hex: hexOf(spec.shawl, '#c8476d')});
  const placketOn = (!feminine && v % 2 === 1) || !!spec.placket;
  const torsoGeometry = bakedPart(JSON.stringify({torso: true, feminine, shirt, skin, trousers, trim, belt, skirted, placketOn,
    apron: spec.apron === false ? false : hexOf(spec.apron, '#f4ead7'), shawl: spec.shawl === undefined || spec.shawl === false ? false : hexOf(spec.shawl, '#c8476d')}), () => bake(torsoPieces));
  const pelvis = new T.Mesh(torsoGeometry ?? new T.BufferGeometry(), vertexMaterial);
  torso.add(pelvis);
  const shoeMeshes: T.Mesh[] = [];

  // Arms and legs: each bone is one merged mesh, and each joint is its own group.
  const arms: T.Group[] = [], elbows: T.Group[] = [], legs: T.Group[] = [], knees: T.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.22, 1.25, 0);
    arm.rotation.z = side * 0.12;
    torso.add(arm);
    const upper: Piece[] = [{geo: longSleeve ? sleeveGeo : shortSleeveGeo, hex: shirt}];
    if (!longSleeve) upper.push({geo: upperArmGeo, hex: skin});
    arm.add(new T.Mesh(bakedPart(JSON.stringify(['upper', longSleeve, shirt, skin]), () => bake(upper))!, vertexMaterial));
    const elbow = new T.Group();
    elbow.position.y = -0.27;
    elbow.rotation.x = -0.18;
    arm.add(elbow);
    // The forearm is one mesh; the hand is its own mesh at the wrist, so each arm is three draw calls.
    elbow.add(new T.Mesh(bakedPart(JSON.stringify(['fore', longSleeve, shirt, skin]), () => bake([{geo: longSleeve ? cuffSleeveGeo : forearmGeo, hex: longSleeve ? shirt : skin}]))!, vertexMaterial));
    const hand = new T.Mesh(bakedPart(JSON.stringify(['hand', side, skin]), () => bake([{geo: side < 0 ? handGeo.left : handGeo.right, hex: skin}]))!, vertexMaterial);
    hand.name = (side < 0 ? 'Left' : 'Right') + ' hand';
    hand.position.set(0, -0.232, 0);
    elbow.add(hand);
    arms.push(arm);
    elbows.push(elbow);

    const leg = new T.Group();
    leg.position.set(side * 0.095, 0.86, 0);
    group.add(leg);
    leg.add(new T.Mesh(bakedPart(JSON.stringify(['thigh', skirted, lowerColour]), () => bake([{geo: skirted ? thighGeo : trouserThighGeo, hex: lowerColour}]))!, vertexMaterial));
    const knee = new T.Group();
    knee.position.y = -0.4;
    leg.add(knee);
    const shoe = new T.Mesh(bakedPart(JSON.stringify(['shin', skirted, lowerColour, shoes]), () => bake([
      {geo: skirted ? shinGeo : trouserShinGeo, hex: lowerColour},
      {geo: shoeGeo, hex: shoes, matrix: place(0, -0.425, 0)},
    ]))!, vertexMaterial);
    knee.add(shoe);
    shoeMeshes.push(shoe);
    legs.push(leg);
    knees.push(knee);
  }

  // Contact shadow under the feet: a transparent disc, so it never occludes the figure.
  const contact = new T.Mesh(contactGeometry, contactMaterial);
  contact.name = 'contact shadow';
  contact.renderOrder = -1;
  contact.position.y = SOLE_LIFT + 0.004;
  group.add(contact);

  group.position.set(spec.x ?? 0, spec.base ?? 0, spec.z ?? 0);
  group.rotation.y = spec.facing ?? 0;
  group.userData.anatomy = {
    hands: 2, shoes: 2, clothing: ['shirt', skirted ? 'skirt' : 'trousers', ...(spec.apron !== false ? ['apron'] : []), ...(belt ? ['belt'] : []), ...(spec.shawl ? ['shawl'] : [])],
    contact: true,
  };

  let pose: Pose = 'stand';
  let sitting = false;
  let lowered = 0;
  function setPose(next: Pose) {
    pose = next;
    sitting = next.startsWith('sit');
    lowered = sitting ? -0.41 : 0;
    group.position.y = (spec.base ?? 0) + lowered;
    // The shadow stays on the floor under the feet, whatever the seat height.
    contact.position.y = SOLE_LIFT + 0.004 - lowered;
    update(0, false);
  }

  function update(time: number, motion = true) {
    const live = motion && quality === 'high';
    const t = live ? time : 0;
    torso.position.y = live ? Math.sin(t * 1.9 + v) * 0.004 : 0;
    let armL = {x: 0.03 * Math.sin(t * 0.9), z: -0.12}, armR = {x: 0.03 * Math.sin(t * 0.9 + 1), z: 0.12};
    let elbowL = -0.18, elbowR = -0.18;
    let pitch = 0.02 * Math.sin(t * 0.6), yaw = 0.04 * Math.sin(t * 0.35 + v);
    switch (pose) {
      case 'stand-talk':
        armR = {x: -0.5 + 0.2 * Math.sin(t * 2.4), z: 0.12};
        elbowR = -0.9 + 0.3 * Math.sin(t * 2.4 + 1);
        pitch = 0.04 * Math.sin(t * 1.7);
        yaw = 0.1 * Math.sin(t * 0.7 + v);
        break;
      case 'work':
        armR = {x: -0.95 + 0.45 * Math.sin(t * 2.2), z: 0.1};
        elbowR = -1.25 + 0.4 * Math.sin(t * 2.2 + 0.5);
        armL = {x: -0.55, z: -0.1};
        elbowL = -1.0;
        pitch = 0.18;
        break;
      case 'play':
        armL = {x: -0.85, z: -0.15};
        elbowL = -0.9;
        armR = {x: -0.75 + 0.1 * Math.sin(t * 4), z: 0.12};
        elbowR = -0.95 + 0.15 * Math.sin(t * 4 + 1);
        pitch = 0.08 + 0.02 * Math.sin(t * 2);
        break;
      case 'sit':
        armL = {x: -0.85, z: -0.12};
        armR = {x: -0.85, z: 0.12};
        elbowL = -0.95;
        elbowR = -0.95;
        break;
      case 'sit-talk':
        armL = {x: -0.85, z: -0.12};
        armR = {x: -0.7 + 0.2 * Math.sin(t * 2.4), z: 0.12};
        elbowL = -0.95;
        elbowR = -0.9 + 0.25 * Math.sin(t * 2.4 + 1);
        pitch = 0.05 * Math.sin(t * 1.7);
        yaw = 0.12 * Math.sin(t * 0.8 + v);
        break;
      case 'sit-eat': {
        const c = (1 - Math.cos(t * 1.2)) / 2;
        armL = {x: -0.85, z: -0.12};
        armR = {x: -0.7 - 1.15 * c, z: 0.12};
        elbowL = -1.0;
        elbowR = -1.0 - 1.25 * c;
        pitch = 0.16 * c;
        break;
      }
      default:
        break;
    }
    arms[0].rotation.set(armL.x, 0, armL.z);
    arms[1].rotation.set(armR.x, 0, armR.z);
    elbows[0].rotation.x = elbowL;
    elbows[1].rotation.x = elbowR;
    head.rotation.set(pitch, yaw, 0);
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = sitting ? -Math.PI / 2 : 0;
      knees[i].rotation.x = sitting ? Math.PI / 2 : 0;
    }
  }
  update(0, false);

  function audit(): HumanAudit {
    // Every mesh counts, including the blink lid, so the figure stays inside its budget while blinking.
    let drawCalls = 0;
    group.traverse(object => { if (object instanceof T.Mesh) drawCalls++; });
    return {
      root: group,
      head: [
        ...raw.skin.map(geometry => ({role: 'skin' as const, geometry})),
        ...raw.hair.map(geometry => ({role: 'hair' as const, geometry})),
        ...raw.detail.map(geometry => ({role: 'detail' as const, geometry})),
        ...raw.lid.map(geometry => ({role: 'skin' as const, geometry})),
      ],
      clothing: group.userData.anatomy.clothing,
      // Counted from the built meshes, not declared: one hand mesh per arm, one shoe mesh per leg.
      hands: countMeshes(group, object => object.name.endsWith(' hand')),
      shoes: countMeshes(group, object => shoeMeshes.includes(object)),
      contact: group.getObjectByName('contact shadow') !== undefined,
      drawCalls,
      animate: (time: number) => update(time, true),
    };
  }

  function dispose() {
    releaseCharacterLife(face);
    group.removeFromParent();
    // Geometry is shared through the look cache, so nothing here is freed: the figure only lets go of its life and its place in the scene.
  }

  return {group, head, torso, face, arms, elbows, legs, knees, shoes: shoeMeshes, pelvis, setPose, update, audit, dispose};
}

// ---- instanced faces for crowds ---------------------------------------------------------------
/** Head geometry for instanced crowds, in head-local metres (the face points +z). Built once per design. */
export interface FaceParts {
  /** Skin of the head, ears and nose. Tinted per instance. */
  skin: T.BufferGeometry;
  /** Eyes, pupils, brows, lips and lashes, in their own vertex colours. */
  detail: T.BufferGeometry;
  /** One hair geometry per style. Tinted per instance. */
  hair: Partial<Record<HairStyle, T.BufferGeometry>>;
  /** The same parts labelled by role, for the audit. */
  audit: {role: 'skin' | 'hair' | 'detail'; geometry: T.BufferGeometry}[];
}
const faceCache = new Map<string, FaceParts>();
export const crowdSkinMaterial = new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.74});
export const crowdHairMaterial = new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.8});
export const crowdDetailMaterial = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.7});

function mergedRole(list: T.BufferGeometry[]): T.BufferGeometry {
  const merged = mergeGeometries(list.map(geo => geo.clone()), false);
  if (!merged) throw new Error('face parts could not be merged');
  return merged;
}

/** A shared face for a crowd member. Callers position and tint instances; they must not modify the geometry. */
export function instancedFace(variant: number, options: {feminine?: boolean; moustache?: boolean; elder?: boolean; smile?: number; styles?: HairStyle[]} = {}): FaceParts {
  const v = Math.abs(variant);
  const feminine = options.feminine ?? v % 2 === 0;
  const styles = options.styles ?? ['crop'];
  const key = `${v}|${feminine}|${options.moustache ?? false}|${options.elder ?? false}|${options.smile ?? 0.55}|${styles.join(',')}`;
  const cached = faceCache.get(key);
  if (cached) return cached;
  const base = {feminine, variant: v, moustache: options.moustache ?? (!feminine && v % 4 === 3), elder: options.elder ?? false, smile: options.smile ?? 0.55};
  const first = headRaw(headKey(base, styles[0]), {...base, style: styles[0]});
  const hair: Partial<Record<HairStyle, T.BufferGeometry>> = {};
  const audit: FaceParts['audit'] = [
    ...first.skin.map(geometry => ({role: 'skin' as const, geometry})),
    ...first.detail.map(geometry => ({role: 'detail' as const, geometry})),
  ];
  for (const style of styles) {
    const raw = headRaw(headKey(base, style), {...base, style});
    hair[style] = mergedRole(raw.hair);
    audit.push(...raw.hair.map(geometry => ({role: 'hair' as const, geometry})));
  }
  const skin = mergedRole(first.skin), detail = mergedRole(first.detail);
  const parts: FaceParts = {skin, detail, hair, audit};
  faceCache.set(key, parts);
  return parts;
}

/**
 * One rigid head for a figure that is posed by its own bones (the band's skinned rig). The geometry
 * is coloured with the given skin and hair and is centred on the head.
 */
export function rigidFace(options: {variant?: number; feminine?: boolean; style?: HairStyle; skin: Colour; hair: Colour; moustache?: boolean; elder?: boolean; smile?: number}) {
  const v = Math.abs(options.variant ?? 0);
  const feminine = options.feminine ?? v % 2 === 0;
  const style = options.style ?? (feminine ? 'bun' : 'crop');
  const base = {feminine, variant: v, moustache: options.moustache ?? (!feminine && v % 4 === 3), elder: options.elder ?? false, smile: options.smile ?? 0.55};
  const raw = headRaw(headKey(base, style), {...base, style});
  const skin = hexOf(options.skin, SKIN_TONES[0]), hair = hexOf(options.hair, HAIR_TONES[0]);
  const geometry = bake([
    ...raw.skin.map(geo => ({geo, hex: skin})),
    ...raw.hair.map(geo => ({geo, hex: hair})),
    ...raw.detail.map(geo => ({geo, hex: '#ffffff', keepColour: true})),
  ]);
  if (!geometry) throw new Error('rigid face is empty');
  const audit: FaceParts['audit'] = [
    ...raw.skin.map(geometry => ({role: 'skin' as const, geometry})),
    ...raw.detail.map(geometry => ({role: 'detail' as const, geometry})),
    ...raw.hair.map(geometry => ({role: 'hair' as const, geometry})),
  ];
  return {geometry, audit};
}

/** One part, coloured, for a rigid mesh such as a hand. The geometry is copied, never modified. */
export function colouredPiece(geometry: T.BufferGeometry, hex: string, matrix?: T.Matrix4): T.BufferGeometry {
  const out = bake([{geo: geometry, hex, matrix}]);
  if (!out) throw new Error('coloured piece is empty');
  return out;
}
