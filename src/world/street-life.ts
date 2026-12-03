import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {instancedFace, crowdDetailMaterial, crowdHairMaterial, crowdSkinMaterial} from '../characters/human';

/** One of the scheduled street activities a resident can be doing. */
export type StreetLifeRole =
  | 'sweep'
  | 'cook'
  | 'hang'
  | 'guitar'
  | 'dance'
  | 'chat'
  | 'basket'
  | 'play'
  | 'wave';

/** Exterior districts of the living town that schedule street life. */
export type LifeDistrict =
  | 'street'
  | 'celebration'
  | 'plaza'
  | 'supper'
  | 'plazuela'
  | 'market'
  | 'avenue'
  | 'cemetery'
  | 'artisan';

/** A staffed station: one or more residents perform `role` at (x, z) during the progress window. */
export type LifeStation = {
  id: string;
  district: LifeDistrict;
  role: StreetLifeRole;
  x: number;
  z: number;
  yaw: number;
  /** Visit progress when this station opens, inclusive. */
  activeFrom: number;
  /** Visit progress when this station closes, inclusive. */
  activeTo: number;
  /** How many residents the station fields (visiting pairs and dance pairs field two). */
  count: number;
};

/** Authored stations, one per district schedule. Coordinates sit on the living town paving
 *  (Calle de las Flores, the plaza, the market row, the family avenue, the supper court,
 *  Plazuela lanes and the artisan quarter). The cemetery deliberately has no stations: it
 *  keeps its vigil. */
export const lifeStations: readonly LifeStation[] = [
  // ── Calle de las Flores: always staffed ─────────────────────────────────────────
  {id: 'sweep-bakery', district: 'street', role: 'sweep', x: 5.4, z: -11.8, yaw: 0, activeFrom: 0, activeTo: 1, count: 1},
  {id: 'wave-entrance', district: 'street', role: 'wave', x: -2.2, z: -22.0, yaw: 0, activeFrom: 0, activeTo: 1, count: 1},
  {id: 'chat-street-north', district: 'street', role: 'chat', x: -10.5, z: -45.0, yaw: Math.PI / 4, activeFrom: 0, activeTo: 1, count: 2},
  {id: 'basket-street-south', district: 'street', role: 'basket', x: 3.5, z: -59.0, yaw: 0, activeFrom: 0, activeTo: 1, count: 1},
  // ── Santa Cecilia celebration: music and dancing from mid-visit ─────────────────
  {id: 'guitar-celebration', district: 'celebration', role: 'guitar', x: -15.0, z: -28.0, yaw: 0, activeFrom: 0.35, activeTo: 1, count: 1},
  {id: 'dance-celebration', district: 'celebration', role: 'dance', x: -7.0, z: -30.0, yaw: 0, activeFrom: 0.35, activeTo: 1, count: 2},
  // ── Plaza de los Muertos: music, dancing and children with pennants ─────────────
  {id: 'guitar-plaza', district: 'plaza', role: 'guitar', x: 0.0, z: -40.0, yaw: 0, activeFrom: 0.30, activeTo: 1, count: 1},
  {id: 'dance-plaza', district: 'plaza', role: 'dance', x: -4.0, z: -42.0, yaw: 0, activeFrom: 0.30, activeTo: 1, count: 2},
  {id: 'play-plaza', district: 'plaza', role: 'play', x: 6.0, z: -46.0, yaw: 0, activeFrom: 0.30, activeTo: 1, count: 2},
  // ── Supper court: visiting pairs ────────────────────────────────────────────────
  {id: 'chat-supper', district: 'supper', role: 'chat', x: -36.0, z: -52.0, yaw: 0, activeFrom: 0, activeTo: 1, count: 2},
  // ── Plazuela lanes: sweeping and visiting ───────────────────────────────────────
  {id: 'sweep-plazuela', district: 'plazuela', role: 'sweep', x: -28.0, z: -34.0, yaw: 0, activeFrom: 0.20, activeTo: 1, count: 1},
  {id: 'chat-plazuela', district: 'plazuela', role: 'chat', x: -26.0, z: -40.0, yaw: 0, activeFrom: 0.20, activeTo: 1, count: 2},
  // ── Mercado de Recuerdos: cooking, picado tending, sweeping ────────────────────
  {id: 'cook-market', district: 'market', role: 'cook', x: 36.0, z: -46.0, yaw: 0, activeFrom: 0.45, activeTo: 1, count: 1},
  {id: 'hang-market', district: 'market', role: 'hang', x: 22.0, z: -40.0, yaw: 0, activeFrom: 0.45, activeTo: 1, count: 1},
  {id: 'sweep-market', district: 'market', role: 'sweep', x: 30.0, z: -54.0, yaw: 0, activeFrom: 0.45, activeTo: 1, count: 1},
  // ── Family avenue: visiting and market baskets ──────────────────────────────────
  {id: 'chat-avenue', district: 'avenue', role: 'chat', x: 38.0, z: -18.0, yaw: 0, activeFrom: 0, activeTo: 1, count: 2},
  {id: 'basket-avenue', district: 'avenue', role: 'basket', x: 40.0, z: -26.0, yaw: 0, activeFrom: 0, activeTo: 1, count: 1},
  // ── Artisan quarter: late sweeping and picado tending ───────────────────────────
  {id: 'sweep-artisan', district: 'artisan', role: 'sweep', x: 56.0, z: -70.0, yaw: 0, activeFrom: 0.50, activeTo: 1, count: 1},
  {id: 'hang-artisan', district: 'artisan', role: 'hang', x: 64.0, z: -62.0, yaw: 0, activeFrom: 0.50, activeTo: 1, count: 1},
] as const;

/** Hard caps per role; a station may ask for more actors than the budget allows. */
export const lifeRoleCaps: ReadonlyMap<StreetLifeRole, number> = new Map([
  ['sweep', 4],
  ['cook', 2],
  ['hang', 4],
  ['guitar', 2],
  ['dance', 4],
  ['chat', 10],
  ['basket', 4],
  ['play', 4],
  ['wave', 2],
]);

/** Absolute cap on simultaneously animated street actors, whatever the schedule asks for. */
export const MAX_ACTIVE_ACTORS = 20;

/** Roles scheduled for a district at a given visit progress (0 = arrival, 1 = farewell). */
export function districtLifeRoles(district: LifeDistrict, progress: number): StreetLifeRole[] {
  const seen = new Set<StreetLifeRole>();
  for (const s of lifeStations) {
    if (s.district === district && progress >= s.activeFrom && progress <= s.activeTo) seen.add(s.role);
  }
  return [...seen];
}

// ────────────────────────────────────────────────────────────────────────────────

const ACTIVE_RADIUS = 54;
const TAU = Math.PI * 2;
const ZERO = new T.Matrix4().makeScale(0, 0, 0);
const vec = new T.Vector3();
const quat = new T.Quaternion();
const yawQ = new T.Quaternion();
const tiltQ = new T.Quaternion();
const matrix = new T.Matrix4();
const scale = new T.Vector3(1, 1, 1);
const up = new T.Vector3(0, 1, 0);
const xAxis = new T.Vector3(1, 0, 0);
const actorSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.6);

const wrapAngle = (a: number) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/** Two-link leg with fixed thigh/shin lengths and a planted stance foot. */
function legPose(gait: number, strength: number) {
  const amount = T.MathUtils.clamp(strength, 0, 1);
  const lift = Math.max(0, Math.cos(gait)) * 0.055 * amount;
  const hipY = 1.04;
  const ankleY = 0.055 + lift;
  const footZ = Math.sin(gait) * 0.18 * amount;
  const distance = Math.hypot(hipY - ankleY, footZ);
  const angle = Math.atan2(footZ, hipY - ankleY);
  const bend = Math.acos(
    T.MathUtils.clamp((0.42 * 0.42 + distance * distance - 0.40 * 0.40) / (0.84 * distance), -1, 1),
  );
  return {
    hipY,
    kneeY: hipY - 0.42 * Math.cos(angle + bend),
    kneeZ: 0.42 * Math.sin(angle + bend),
    ankleY,
    footZ,
    angle,
  };
}

function merged(parts: T.BufferGeometry[]) {
  const result = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  result.computeVertexNormals();
  return result;
}

function instanced(geometry: T.BufferGeometry, material: T.Material, count: number, name: string) {
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  // Every batch carries a per-instance colour, so a tint never needs a rebuilt batch. White leaves vertex colours as authored.
  const white = new T.Color(1, 1, 1);
  for (let i = 0; i < count; i++) mesh.setColorAt(i, white);
  return mesh;
}

/** One cylinder instance from A to B in world space, aimed with `yaw`. */
function bone(mesh: T.InstancedMesh, index: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number, yaw: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz) || 0.01;
  quat.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(dx / len, dy / len, dz / len));
  yawQ.setFromAxisAngle(up, yaw);
  quat.copy(yawQ).multiply(quat);
  matrix.compose(vec.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), quat, scale.set(radius, len, radius));
  mesh.setMatrixAt(index, matrix);
}

// Rounded torsos at the same proportions the boxes had: a capsule scaled to the body's size.
const torsoCapsule = (w: number, h: number, d: number, centre: number) => new T.CapsuleGeometry(0.5, 1, 4, 8).scale(w, h / 2, d).translate(0, centre, 0);
export const streetBodyShape = 'capsule' as const;
const contactGeo = new T.CircleGeometry(0.3, 14).rotateX(-Math.PI / 2);
const contactMat = new T.MeshBasicMaterial({color: '#140a06', transparent: true, opacity: 0.3, depthWrite: false});
contactMat.name = 'Street life · contact shadow';
const contactMatrix = new T.Matrix4();
const handMatrix = new T.Matrix4();
const handGeo = new T.SphereGeometry(1, 6, 5);
const flat = new T.Quaternion();
const adultBodyGeo = merged([
  torsoCapsule(0.44, 0.72, 0.30, 0.5),
  new T.CylinderGeometry(0.09, 0.09, 0.30, 6).translate(0, 1.05, 0),
]);
/**
 * Body-space height of each head centre. The torso tops out at 1.20 (adult) and 0.94 (child) and the
 * neck cylinder ends at the same height. The head (0.35 tall) sits on the neck with its chin a few
 * centimetres inside the collar, so the face clears the shoulders instead of sinking into them.
 */
const ADULT_HEAD_Y = 1.33;
const CHILD_HEAD_Y = 1.09;
const childBodyGeo = merged([
  torsoCapsule(0.32, 0.54, 0.24, 0.38),
  new T.CylinderGeometry(0.07, 0.07, 0.24, 6).translate(0, 0.82, 0),
]);
// Sculpted faces, shared with every other crowd. Adults and children each get skin, detail and
// one hair batch per style; every actor shows one style and zeroes the other.
const adultFace = instancedFace(0, {feminine: false, styles: ['crop', 'bun']});
const childFace = instancedFace(1, {feminine: false, styles: ['crop', 'bun']});
// The shared face is sized for close-up figures. Walking adults use 80% of it, so a 1.7 m walker reads as a person, not a doll.
const ADULT_HEAD_SCALE = 0.8;
const placeHead = (geo: T.BufferGeometry, y: number, s = 1) => geo.clone().scale(s, s, s).translate(0, y, 0);
const adultSkinGeo = placeHead(adultFace.skin, ADULT_HEAD_Y, ADULT_HEAD_SCALE), adultDetailGeo = placeHead(adultFace.detail, ADULT_HEAD_Y, ADULT_HEAD_SCALE);
const adultHairGeo = [placeHead(adultFace.hair.crop!, ADULT_HEAD_Y, ADULT_HEAD_SCALE), placeHead(adultFace.hair.bun!, ADULT_HEAD_Y, ADULT_HEAD_SCALE)] as const;
const childSkinGeo = placeHead(childFace.skin, CHILD_HEAD_Y), childDetailGeo = placeHead(childFace.detail, CHILD_HEAD_Y);
const childHairGeo = [placeHead(childFace.hair.crop!, CHILD_HEAD_Y), placeHead(childFace.hair.bun!, CHILD_HEAD_Y)] as const;
const hairTones = [new T.Color('#1d1614'), new T.Color('#3a2a22'), new T.Color('#5a3d2c'), new T.Color('#6b4a2e')];
const armGeo = new T.CylinderGeometry(0.042, 0.042, 0.62);
const thighGeo = new T.CylinderGeometry(0.058, 0.05, 0.44);
const shinGeo = new T.CylinderGeometry(0.05, 0.042, 0.40);
const shoeGeo = new T.BoxGeometry(0.15, 0.05, 0.28);
const broomGeo = merged([
  new T.CylinderGeometry(0.013, 0.013, 1.05).translate(0, 0.525, 0),
  new T.BoxGeometry(0.17, 0.05, 0.30).translate(0, -0.475, 0),
]);
const guitarGeo = merged([
  new T.BoxGeometry(0.05, 0.05, 0.85).translate(0, 0, 0.425),
  new T.BoxGeometry(0.30, 0.22, 0.05).translate(0, 0, -0.42),
]);
const basketGeo = new T.CylinderGeometry(0.14, 0.14, 0.14);
const papelPoleGeo = merged([
  new T.CylinderGeometry(0.012, 0.012, 1.35).translate(0, 0.675, 0),
  new T.BoxGeometry(0.16, 0.025, 0.18).translate(0, 1.26, 0),
]);
const pennantGeo = merged([
  (() => {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.34, 0);
    s.lineTo(0.34, 0.24);
    s.lineTo(0.26, 0.21);
    s.lineTo(0.17, 0.24);
    s.lineTo(0.085, 0.21);
    s.lineTo(0, 0.24);
    s.closePath();
    return new T.ShapeGeometry(s);
  })().translate(0, 0.46, 0),
  new T.CylinderGeometry(0.01, 0.01, 0.55).translate(0, 0.275, 0),
]);
const doughGeo = merged([
  new T.BoxGeometry(0.16, 0.03, 0.16),
  new T.CylinderGeometry(0.05, 0.05, 0.30).rotateZ(0.35).translate(0, 0.04, 0.1),
]);

type LifeActor = {
  station: LifeStation;
  index: number;
  role: StreetLifeRole;
  child: boolean;
  slot: number;
  hx: number;
  hz: number;
  hyaw: number;
  x: number;
  z: number;
  yaw: number;
  gait: number;
  phase: number;
  variant: number;
  active: boolean;
};

/**
 * District-scheduled street life for the living town.
 *
 * Residents patrol a small beat around their station with a planted-foot walk cycle,
 * ease their heading toward their target, and play a role animation (sweeping, cooking,
 * tending papel picado, guitar, dancing, visiting gestures, carrying a basket, children
 * with pennants, waving at the visitor). Everything is instanced: one draw per body part
 * and one per prop, actor counts are capped, and motion pauses freeze every matrix.
 */
export function createStreetLife(parent: T.Object3D, p: Palette) {
  const root = new T.Group();
  root.name = 'District street life · Animation and Life';
  parent.add(root);

  let adultTotal = 0, childTotal = 0;
  for (const s of lifeStations) {
    if (s.role === 'play') childTotal += s.count;
    else adultTotal += s.count;
  }
  const roleCap = (role: StreetLifeRole) => lifeRoleCaps.get(role) ?? 0;

  const white = new T.MeshStandardMaterial({color: '#ffffff', roughness: 0.88});
  white.name = 'Street life · cloth';
  const shirtColors = [p.ochre.color, p.rose.color, p.teal.color, p.terra.color, p.blue.color];
  const skinColors = [new T.Color('#a66b49'), new T.Color('#c18a61'), new T.Color('#89583f'), new T.Color('#d3a079')];
  const trouserColors = [new T.Color('#291d29'), new T.Color('#485b91'), new T.Color('#292d36'), new T.Color('#5a483e'), new T.Color('#3b3248')];
  const shoeColor = new T.Color('#685747');
  const propColor = new T.Color('#d3a079');

  const adultTorso = instanced(adultBodyGeo, white, adultTotal, 'Street life · adult bodies');
  const adultHead = instanced(adultSkinGeo, crowdSkinMaterial, adultTotal, 'Street life · adult heads');
  const adultDetail = instanced(adultDetailGeo, crowdDetailMaterial, adultTotal, 'Street life · adult faces');
  const adultHair = adultHairGeo.map((geo, k) => instanced(geo, crowdHairMaterial, adultTotal, `Street life · adult hair ${k ? 'bun' : 'crop'}`));
  const adultArms = instanced(armGeo, white, adultTotal * 2, 'Street life · adult arms');
  const adultHands = instanced(handGeo, crowdSkinMaterial, adultTotal * 2, 'Street life · adult hands');
  const adultThighs = instanced(thighGeo, white, adultTotal * 2, 'Street life · adult thighs');
  const adultShins = instanced(shinGeo, white, adultTotal * 2, 'Street life · adult shins');
  const adultShoes = instanced(shoeGeo, white, adultTotal * 2, 'Street life · adult shoes');
  const childTorso = instanced(childBodyGeo, white, childTotal, 'Street life · child bodies');
  const childHead = instanced(childSkinGeo, crowdSkinMaterial, childTotal, 'Street life · child heads');
  const childDetail = instanced(childDetailGeo, crowdDetailMaterial, childTotal, 'Street life · child faces');
  const childHair = childHairGeo.map((geo, k) => instanced(geo, crowdHairMaterial, childTotal, `Street life · child hair ${k ? 'bun' : 'crop'}`));
  const childArms = instanced(armGeo, white, childTotal * 2, 'Street life · child arms');
  const childHands = instanced(handGeo, crowdSkinMaterial, childTotal * 2, 'Street life · child hands');
  const childThighs = instanced(thighGeo, white, childTotal * 2, 'Street life · child thighs');
  const childShins = instanced(shinGeo, white, childTotal * 2, 'Street life · child shins');
  const childShoes = instanced(shoeGeo, white, childTotal * 2, 'Street life · child shoes');
  const brooms = instanced(broomGeo, white, roleCap('sweep'), 'Street life · brooms');
  const doughs = instanced(doughGeo, white, roleCap('cook'), 'Street life · market dough');
  const papelPoles = instanced(papelPoleGeo, white, roleCap('hang'), 'Street life · papel picado poles');
  const guitars = instanced(guitarGeo, white, roleCap('guitar'), 'Street life · guitars');
  const baskets = instanced(basketGeo, white, roleCap('basket'), 'Street life · market baskets');
  const pennants = instanced(pennantGeo, white, roleCap('play'), 'Street life · children pennants');

  // A contact shadow under every actor: one instanced disc for the whole street.
  const contacts = new T.InstancedMesh(contactGeo, contactMat, adultTotal + childTotal);
  contacts.name = 'Street life · contact shadows';
  contacts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  contacts.castShadow = false;
  contacts.receiveShadow = false;
  contacts.renderOrder = -1;
  for (let i = 0; i < contacts.count; i++) contacts.setColorAt(i, new T.Color(1, 1, 1));
  const allMeshes = [adultTorso, adultHead, adultDetail, ...adultHair, adultArms, adultHands, adultThighs, adultShins, adultShoes, childTorso, childHead, childDetail, ...childHair, childArms, childHands, childThighs, childShins, childShoes, brooms, doughs, papelPoles, guitars, baskets, pennants, contacts];
  root.add(...allMeshes);

  // Expand stations into actors (visiting pairs and dance pairs field two facing residents).
  const actors: LifeActor[] = [];
  let adultSlot = 0;
  let childSlot = 0;
  for (const [si, s] of lifeStations.entries()) {
    for (let k = 0; k < s.count; k++) {
      const side = k === 0 ? -1 : 1;
      const offset = side * 1.15;
      const hx = s.x + Math.cos(s.yaw + Math.PI / 2) * offset;
      const hz = s.z + Math.sin(s.yaw + Math.PI / 2) * offset;
      const hyaw = k === 0 ? s.yaw : wrapAngle(s.yaw + Math.PI);
      const isChild = s.role === 'play';
      const slot = isChild ? childSlot++ : adultSlot++;
      actors.push({
        station: s,
        index: k,
        role: s.role,
        child: isChild,
        slot,
        hx,
        hz,
        hyaw,
        x: hx,
        z: hz,
        yaw: hyaw,
        gait: slot * 2.17,
        phase: slot * 1.73,
        variant: slot % skinColors.length,
        active: false,
      });
    }
  }

  const actorIndex = new Map<LifeActor, number>();
  actors.forEach((a, i) => actorIndex.set(a, i));

  // Per-actor instance colours: shirts, skin, trousers, shoes, props.
  actors.forEach((a) => {
    const cloth = shirtColors[a.variant % shirtColors.length];
    const skin = skinColors[a.variant % skinColors.length];
    const trousers = trouserColors[a.variant % trouserColors.length];
    const bs = batchesOf(a);
    bs.torso.setColorAt(a.slot, cloth);
    bs.head.setColorAt(a.slot, skin);
    const hairTone = hairTones[a.variant % hairTones.length];
    bs.hair[0].setColorAt(a.slot, hairTone);
    bs.hair[1].setColorAt(a.slot, hairTone);
    bs.arms.setColorAt(a.slot * 2, cloth);
    bs.arms.setColorAt(a.slot * 2 + 1, cloth);
    bs.hands.setColorAt(a.slot * 2, skin);
    bs.hands.setColorAt(a.slot * 2 + 1, skin);
    bs.thighs.setColorAt(a.slot * 2, trousers);
    bs.thighs.setColorAt(a.slot * 2 + 1, trousers);
    bs.shins.setColorAt(a.slot * 2, trousers);
    bs.shins.setColorAt(a.slot * 2 + 1, trousers);
    bs.shoes.setColorAt(a.slot * 2, shoeColor);
    bs.shoes.setColorAt(a.slot * 2 + 1, shoeColor);
    const prop = propMesh(a);
    if (prop) prop.setColorAt(a.slot, propColor);
  });
  for (const m of [adultTorso, adultHead, ...adultHair, adultArms, adultHands, adultThighs, adultShins, adultShoes, childTorso, childHead, ...childHair, childArms, childHands, childThighs, childShins, childShoes]) {
    m.instanceColor!.needsUpdate = true;
  }
  for (const m of [brooms, doughs, papelPoles, guitars, baskets, pennants]) {
    m.instanceColor!.needsUpdate = true;
  }

  let lastTime = 0;
  let animationTime = 0;
  let disposed = false;

  function batchesOf(a: LifeActor) {
    return a.child
      ? {torso: childTorso, head: childHead, detail: childDetail, hair: childHair, arms: childArms, hands: childHands, thighs: childThighs, shins: childShins, shoes: childShoes}
      : {torso: adultTorso, head: adultHead, detail: adultDetail, hair: adultHair, arms: adultArms, hands: adultHands, thighs: adultThighs, shins: adultShins, shoes: adultShoes};
  }

  function zeroActor(a: LifeActor) {
    const s = batchesOf(a);
    const i = a.slot;
    s.torso.setMatrixAt(i, ZERO);
    s.head.setMatrixAt(i, ZERO);
    s.detail.setMatrixAt(i, ZERO);
    s.hair[0].setMatrixAt(i, ZERO);
    s.hair[1].setMatrixAt(i, ZERO);
    s.arms.setMatrixAt(i * 2, ZERO);
    s.arms.setMatrixAt(i * 2 + 1, ZERO);
    s.hands.setMatrixAt(i * 2, ZERO);
    s.hands.setMatrixAt(i * 2 + 1, ZERO);
    s.thighs.setMatrixAt(i * 2, ZERO);
    s.thighs.setMatrixAt(i * 2 + 1, ZERO);
    s.shins.setMatrixAt(i * 2, ZERO);
    s.shins.setMatrixAt(i * 2 + 1, ZERO);
    s.shoes.setMatrixAt(i * 2, ZERO);
    s.shoes.setMatrixAt(i * 2 + 1, ZERO);
    contacts.setMatrixAt(contactIndex(a), ZERO);
    propZero(a);
  }

  function contactIndex(a: LifeActor) {
    return a.child ? adultTotal + a.slot : a.slot;
  }

  function propZero(a: LifeActor) {
    const i = a.slot;
    const mesh = propMesh(a);
    if (mesh) mesh.setMatrixAt(i, ZERO);
  }

  function propMesh(a: LifeActor) {
    switch (a.role) {
      case 'sweep': return brooms;
      case 'cook': return doughs;
      case 'hang': return papelPoles;
      case 'guitar': return guitars;
      case 'basket': return baskets;
      case 'play': return pennants;
      default: return null;
    }
  }

  function localWorld(x: number, z: number, yaw: number, lx: number, lz: number) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return {x: x + lx * c + lz * s, z: z - lx * s + lz * c};
  }

  function poseActor(a: LifeActor, t: number, dt: number, camera: T.Vector3 | undefined) {
    const s = a.station;
    const bs = batchesOf(a);
    const scaleS = a.child ? 0.62 : 1;
    const i = a.slot;

    // Patrol a small slow beat around the station.
    const orbitT = t * 0.45 + a.phase;
    const tx = s.x + Math.cos(a.phase) * 1.0 + Math.sin(orbitT) * 0.7;
    const tz = s.z + Math.sin(a.phase) * 1.0 + Math.cos(orbitT) * 0.7;
    const dx = tx - a.x;
    const dz = tz - a.z;
    const d = Math.hypot(dx, dz);
    const walking = d > 0.05;
    if (walking) {
      const ux = dx / d;
      const uz = dz / d;
      const step = Math.min(d, 0.45 * dt);
      a.x += ux * step;
      a.z += uz * step;
      a.gait += step * 9;
    } else {
      a.gait += dt * 2.5;
    }
    a.gait = a.gait % TAU;

    // Heading eases toward the target: walking faces the way, chats face their partner,
    // the greeter faces the visitor, everyone else faces their home yaw.
    let targetYaw = a.hyaw;
    if (walking) targetYaw = Math.atan2(dx, dz);
    else if (a.role === 'chat') {
      const partner = actors.find((o) => o.station === s && o.index !== a.index);
      if (partner) targetYaw = Math.atan2(partner.x - a.x, partner.z - a.z);
    } else if (a.role === 'wave' && camera) targetYaw = Math.atan2(camera.x - a.x, camera.z - a.z);
    let turn = wrapAngle(targetYaw - a.yaw);
    const maxTurn = dt * 2.5;
    if (turn > maxTurn) turn = maxTurn;
    else if (turn < -maxTurn) turn = -maxTurn;
    a.yaw = wrapAngle(a.yaw + turn);

    const bob = Math.abs(Math.sin(a.gait)) * 0.022 * (walking ? 1 : 0.35) + Math.sin(t * 2 + a.phase) * 0.01 * (1 - (walking ? 1 : 0));
    const bodyY = 0.5 + bob;

    // Torso + head share one matrix.
    matrix.compose(vec.set(a.x, bodyY, a.z), yawQ.setFromAxisAngle(up, a.yaw), scale.set(scaleS, scaleS, scaleS));
    bs.torso.setMatrixAt(i, matrix);
    bs.head.setMatrixAt(i, matrix);
    bs.detail.setMatrixAt(i, matrix);
    // Each actor shows one hair style; the other batch holds the actor at zero scale.
    const style = a.slot % 2;
    bs.hair[style].setMatrixAt(i, matrix);
    bs.hair[1 - style].setMatrixAt(i, ZERO);
    contactMatrix.compose(vec.set(a.x, 0.004, a.z), flat, scale.set(scaleS, 1, scaleS));
    contacts.setMatrixAt(contactIndex(a), contactMatrix);

    // Role animation dial 0..1ish, cycled.
    let roleA = 0;
    let waveAmt = 0;
    if (a.role === 'sweep') roleA = Math.sin(t * 3 + a.phase);
    else if (a.role === 'cook') roleA = Math.abs(Math.sin(t * 4 + a.phase));
    else if (a.role === 'hang') roleA = Math.sin(t * 2 + a.phase);
    else if (a.role === 'guitar') roleA = Math.sin(t * 7 + a.phase);
    else if (a.role === 'dance') roleA = Math.sin(t * 2.3 + a.phase);
    else if (a.role === 'chat') roleA = Math.sin(t * 2.3 + a.phase + a.index);
    else if (a.role === 'play') roleA = Math.sin(t * 2 + a.phase);
    else if (a.role === 'wave') {
      waveAmt = camera ? T.MathUtils.clamp((6 - Math.hypot(camera.x - a.x, camera.z - a.z)) / 4, 0, 1) : 0;
      roleA = waveAmt;
    }

    const walkSwing = (side: number) => -Math.sin(a.gait + (side === 1 ? Math.PI : 0)) * 0.30 * (walking ? 1 : 0.35);

    for (const side of [-1, 1]) {
      let pitch = walkSwing(side);
      if (a.role === 'sweep') pitch = side === 1 ? 0.9 + roleA * 1.1 : -0.45;
      else if (a.role === 'cook') pitch = -1.05 + roleA * 0.55;
      else if (a.role === 'hang') pitch = side === 1 ? -1.55 + roleA * 0.55 : -0.45;
      else if (a.role === 'guitar') pitch = side === 1 ? -0.85 + roleA * 1.15 : -0.5;
      else if (a.role === 'dance') pitch = -1.45 + roleA * 0.95;
      else if (a.role === 'chat') pitch = side === 1 ? -0.5 + roleA * 0.55 : -0.4;
      else if (a.role === 'play') pitch = walkSwing(side) * 1.7;
      else if (a.role === 'wave') pitch = side === 1 ? -1.7 + roleA * 1.55 : -0.35;
      else pitch = -0.25;

      const sh = localWorld(a.x, a.z, a.yaw, side * 0.24, 0);
      const dy = -Math.cos(pitch) - 0.12 * Math.sin(pitch);
      const dz = -Math.sin(pitch) + 0.12 * Math.cos(pitch);
      const hw = localWorld(sh.x, sh.z, a.yaw, 0, dz * 0.62);
      bone(bs.arms, i * 2 + (side === 1 ? 1 : 0), sh.x, 1.16 + bob, sh.z, hw.x, 1.16 + bob + dy * 0.62, hw.z, 0.042, a.yaw);
      // A modelled hand at the wrist: a small skin-tinted ellipsoid, turned with the body.
      handMatrix.compose(vec.set(hw.x, 1.16 + bob + dy * 0.62 - 0.03 * scaleS, hw.z), yawQ.setFromAxisAngle(up, a.yaw), scale.set(scaleS * 0.05, scaleS * 0.07, scaleS * 0.04));
      bs.hands.setMatrixAt(i * 2 + (side === 1 ? 1 : 0), handMatrix);
    }

    for (const side of [-1, 1]) {
      const hip = localWorld(a.x, a.z, a.yaw, side * 0.10, 0);
      const lp = legPose(a.gait + (side === 1 ? Math.PI : 0), 1);
      const knee = localWorld(hip.x, hip.z, a.yaw, 0, lp.kneeZ);
      const ankle = localWorld(hip.x, hip.z, a.yaw, 0, lp.footZ);
      bone(bs.thighs, i * 2 + (side === 1 ? 1 : 0), hip.x, lp.hipY + bob, hip.z, knee.x, lp.kneeY + bob, knee.z, 0.058, a.yaw);
      bone(bs.shins, i * 2 + (side === 1 ? 1 : 0), knee.x, lp.kneeY + bob, knee.z, ankle.x, lp.ankleY + bob, ankle.z, 0.05, a.yaw);
      const shoeQuat = yawQ.setFromAxisAngle(up, a.yaw);
      shoeQuat.multiply(tiltQ.setFromAxisAngle(xAxis, lp.angle));
      matrix.compose(vec.set(ankle.x, lp.ankleY + bob, ankle.z), shoeQuat, scale.set(scaleS, scaleS, scaleS));
      bs.shoes.setMatrixAt(i * 2 + (side === 1 ? 1 : 0), matrix);
    }

    // Props.
    const mesh = propMesh(a);
    if (mesh) {
      let px = a.x;
      let py = bodyY + 0.62;
      let pz = a.z;
      let pYaw = a.yaw;
      let pRoll = 0;
      if (a.role === 'sweep') {
        const h = localWorld(a.x, a.z, a.yaw, 0.24, 0);
        const dy = -Math.cos(0.9 + roleA * 1.1) - 0.12 * Math.sin(0.9 + roleA * 1.1);
        const dz = -Math.sin(0.9 + roleA * 1.1) + 0.12 * Math.cos(0.9 + roleA * 1.1);
        const hw = localWorld(h.x, h.z, a.yaw, 0, dz * 0.62);
        px = hw.x;
        py = 1.16 + bob + dy * 0.62;
        pz = hw.z;
        pRoll = 1.0 + roleA * 0.4;
      } else if (a.role === 'cook') {
        const f = localWorld(a.x, a.z, a.yaw, 0, 0.7);
        px = f.x;
        py = 0.34;
        pz = f.z;
      } else if (a.role === 'hang') {
        px = a.x;
        py = 1.15;
        pz = a.z;
        pRoll = roleA * 0.2;
      } else if (a.role === 'guitar') {
        const f = localWorld(a.x, a.z, a.yaw, 0, -0.4);
        px = f.x;
        py = 1.05;
        pz = f.z;
        pRoll = 0.3;
      } else if (a.role === 'basket') {
        const f = localWorld(a.x, a.z, a.yaw, 0.28, 0.1);
        px = f.x;
        py = 0.85 + bob;
        pz = f.z;
      } else if (a.role === 'play') {
        const f = localWorld(a.x, a.z, a.yaw, 0.5, 0.5);
        px = f.x;
        py = 1.35 + bob;
        pz = f.z;
        pRoll = roleA;
      }
      matrix.compose(vec.set(px, py, pz), yawQ.setFromAxisAngle(up, pYaw).multiply(tiltQ.setFromAxisAngle(xAxis, pRoll)), scale.set(scaleS, scaleS, scaleS));
      mesh.setMatrixAt(i, matrix);
    }

    a.active = true;
  }

  function update(time: number, motion: boolean, camera?: T.Vector3, cull?: {frustum: T.Frustum; far: number; inRoom?: boolean}, progress = 0, breath = 1) {
    if (disposed) return;
    const t = Number.isFinite(time) ? time : 0;
    const dt = Number.isFinite(lastTime) ? Math.max(0, Math.min(0.08, t - lastTime)) : 0;
    lastTime = t;
    const effDt = motion ? dt : 0;
    if (motion) animationTime += dt;

    actors.forEach((a) => (a.active = false));
    const candidates: {a: LifeActor; dist: number}[] = [];
    for (const a of actors) {
      const s = a.station;
      const inWindow = progress >= s.activeFrom && progress <= s.activeTo;
      const inRange = !camera || Math.hypot(camera.x - a.hx, camera.z - a.hz) < ACTIVE_RADIUS;
      actorSphere.center.set(a.hx, 1, a.hz);
      const inView =
        !cull ||
        !camera ||
        (cull.frustum.intersectsSphere(actorSphere) &&
          Math.hypot(camera.x - a.hx, camera.z - a.hz) <= Math.min(ACTIVE_RADIUS, cull.far) + actorSphere.radius);
      if (!inWindow || !inRange || !inView) continue;
      candidates.push({a, dist: camera ? Math.hypot(camera.x - a.hx, camera.z - a.hz) : 0});
    }
    candidates.sort((x, y) => x.dist - y.dist);
    const roleUse = new Map<StreetLifeRole, number>();
    const allowed = new Set<LifeActor>();
    for (const {a} of candidates) {
      const used = (roleUse.get(a.role) ?? 0) + 1;
      if (used > roleCap(a.role) || allowed.size >= MAX_ACTIVE_ACTORS) continue;
      roleUse.set(a.role, used);
      allowed.add(a);
    }

    for (const a of allowed) poseActor(a, animationTime, effDt, camera);
    for (const a of actors) if (!allowed.has(a)) zeroActor(a);

    for (const m of allMeshes) m.instanceMatrix.needsUpdate = true;
    root.visible = !cull || !cull.inRoom;
  }

  update(0, true);

  return {
    root,
    group: root,
    actors,
    faces: {adult: adultFace.audit, child: childFace.audit},
    contacts,
    MAX_ACTIVE: MAX_ACTIVE_ACTORS,
    roleCaps: lifeRoleCaps,
    stations: lifeStations,
    update,
    prewarm() {
      update(0, true, new T.Vector3(0, 1.7, -28), undefined, 0, 1);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      allMeshes.forEach((m) => m.dispose());
      [adultBodyGeo, childBodyGeo, armGeo, thighGeo, shinGeo, shoeGeo, broomGeo, guitarGeo, basketGeo, papelPoleGeo, pennantGeo, doughGeo, adultSkinGeo, adultDetailGeo, ...adultHairGeo, childSkinGeo, childDetailGeo, ...childHairGeo, handGeo, contactGeo].forEach((g) => g.dispose());
      [white, contactMat].forEach((m) => m.dispose());
    },
  };
}

export type StreetLife = ReturnType<typeof createStreetLife>;
