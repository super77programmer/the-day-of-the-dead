/**
 * Calle Taxi · the city
 * =====================
 *
 * The ofrenda town the cab drives through, built for one draw call per material and
 * nothing else:
 *
 *   · every street, kerb, crossing, plaza and riverbed surface is one merged,
 *     vertex-coloured ground geometry — the whole floor of the town is a single mesh.
 *   · the town's main avenue is the marigold viaduct of Task Sheet 2. Its deck is
 *     sampled span by span from the same six functions `src/mathsrally/model.mjs`
 *     drives and carried on the surveyed piers `src/maths3d/path.mjs` reads off the plan.
 *   · houses, lanterns, stalls, skulls and pan de muerto are placed through the town's
 *     own `InstancedProps` lane: one merged template, one `InstancedMesh` with static
 *     draw usage, no shadow casting, precomputed bounds, no per-frame rewrites.
 *   · three scene lights, and nothing is created after `createTaxiCity` returns.
 *
 * Animated actors (the cab, the fleet, the beacons) live in `actors.ts`, which recycles
 * fixed pools the way the rally's dust and skid lanes do.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {InstancedProps, defineProp, propGeometry, propPiece, propTemplate} from '../world/prop-instancing';
import {marigolds, panDeMuertoGeometry, pomLiteGeometry, sugarSkullGeometry} from '../world/objects';
import {labelTexture} from '../world/materials';
import {
  AVENUES_X, BLOCK, MATH_UNIT, ROAD_HALF, STREETS_Z, TAXI_BLOCKS, TAXI_STOPS, TOWN_BOUNDS,
  VIADUCT_PIERS, VIADUCT_Z, groundHeightAt, isOnViaduct, spanAt, viaductRise,
} from './town-data.mjs';
import {SPAN_TARGETS, TOTAL_SPAN} from '../maths3d/path.mjs';

const X0 = TOWN_BOUNDS.x0, X1 = TOWN_BOUNDS.x1, Z0 = TOWN_BOUNDS.z0, Z1 = TOWN_BOUNDS.z1;

/** Marigold-first town palette, in the spirit of the plaza's plaster and red dado. */
const COLOUR = {
  asphalt: '#3a3040', paving: '#6b5a63', crossing: '#e8c07a',
  earth: '#241b28', river: '#2b2436', water: '#1d3a44', plaza: '#7d6a63',
  wall: ['#e6cfa6', '#d9a05b', '#c8707c', '#7fb6ae', '#b98fc4', '#e0a24f'],
  dado: '#8c3d32', roof: '#9e5339', wood: '#693e30', trim: '#ffd894',
  lantern: '#ffb44a', flame: '#ffe6a8', marigold: ['#ff9d36', '#ffc044'],
  skull: '#fff3dd', papel: ['#e8734a', '#f0a83c', '#d94f70', '#59b7a8'],
  deck: '#463a4c', kerb: '#ff9f5a', pier: '#7a6a63', agave: '#5c7d52',
} as const;

/** Deterministic jitter, so paving and planters never look printed in rows. */
const fleck = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function jitterColours(values: number[]) {
  for (let i = 0; i < values.length; i += 3) {
    const shade = 0.93 + fleck(i / 3) * 0.13;
    values[i] *= shade; values[i + 1] *= shade; values[i + 2] *= shade;
  }
  return values;
}

/** A vertex-coloured quad soup: the whole floor of the town, one geometry, one draw. */
function makeSurface() {
  const positions: number[] = [], colours: number[] = [], indices: number[] = [];
  const colour = new T.Color();
  return {
    quad(x0: number, z0: number, x1: number, z1: number, y: number, hex: string, shade = 1) {
      const base = positions.length / 3;
      colour.set(hex).multiplyScalar(shade);
      for (const [px, pz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) {
        positions.push(px, y, pz);
        colours.push(colour.r, colour.g, colour.b);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    },
    build(material: T.Material) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(jitterColours(colours), 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry, material);
      mesh.name = 'Calle Taxi ground';
      mesh.receiveShadow = false; mesh.castShadow = false;
      return mesh;
    },
    get quads() { return indices.length / 6; },
  };
}

/**
 * The deck ribbon. Sampled per span, from each span's own function, so the avenue is
 * literally the graph; four vertices per row give kerb lip, road and kerb lip again.
 */
function deckRibbon() {
  const positions: number[] = [], colours: number[] = [], indices: number[] = [];
  const rows: number[] = [];
  for (const target of SPAN_TARGETS) {
    const samples = 12;
    for (let i = 0; i <= samples; i++) rows.push(target.lo + ((target.hi - target.lo) * i) / samples);
  }
  const road = new T.Color(COLOUR.deck), lip = new T.Color(COLOUR.kerb);
  const half = ROAD_HALF - 0.4;
  let row = 0;
  for (const mx of rows) {
    const x = X0 + mx * MATH_UNIT, y = viaductRise(x);
    for (const [offset, tint] of [[-(half + 0.4), lip], [-half, road], [half, road], [half + 0.4, lip]] as const) {
      positions.push(x, y + (Math.abs(offset) === half ? 0 : 0.14), Z1 + offset);
      const colour = tint === road ? road : lip;
      colours.push(colour.r, colour.g, colour.b);
    }
    if (row) {
      const a = row * 4 - 4;
      for (const band of [0, 1, 2]) indices.push(a + band, a + band + 1, a + band + 5, a + band, a + band + 5, a + band + 4);
    }
    row++;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Piers, abutments and parapets, merged into the deck: still one draw for the avenue. */
function deckSupports() {
  const parts: T.BufferGeometry[] = [];
  const tint = (geometry: T.BufferGeometry, hex: string, x: number, y: number, z: number) => {
    const piece = propPiece(geometry, hex, 0, 0, 0);
    piece.deleteAttribute('uv');
    return piece.translate(x, y, z);
  };
  for (const pier of VIADUCT_PIERS) {
    const height = Math.max(0.8, pier.height + 2.2);
    parts.push(tint(new T.CylinderGeometry(0.58, 0.84, height, 8), COLOUR.pier, pier.x, -height / 2 + 0.14, Z1));
    parts.push(tint(new T.BoxGeometry(2.4, 0.36, 2.4), COLOUR.pier, pier.x, 0.06, Z1));
  }
  const postStep = BLOCK / 3;
  for (const side of [-1, 1]) {
    for (let x = X0; x < X1 - 0.01; x += postStep) {
      const next = Math.min(X1, x + postStep);
      parts.push(tint(new T.BoxGeometry(0.2, 0.9, 0.2), COLOUR.trim, x, (viaductRise(x) + viaductRise(next)) / 2 + 0.6, Z1 + side * (ROAD_HALF - 0.15)));
    }
  }
  // The two abutments, so the avenue meets the plaza on solid ground.
  for (const x of [X0, X1]) parts.push(tint(new T.BoxGeometry(2.4, 3.2, ROAD_HALF * 2 + 1.2), COLOUR.pier, x + (x === X0 ? -1.2 : 1.2), -1.4, Z1));
  const merged = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  return merged ?? new T.BufferGeometry();
}

/** A house front: plaster box, red dado, pitched tile roof, porch and lit windows. */
function houseTemplate(variant: number) {
  const key = `taxi-house-${variant}`;
  return propTemplate(key, () => {
    const wall = COLOUR.wall[variant % COLOUR.wall.length];
    const parts: T.BufferGeometry[] = [
      propPiece(new T.BoxGeometry(1, 1, 1), wall, 0, 1.6, 0, 6.4, 3.2, 4.4),
      propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.dado, 0, 0.45, 0, 6.5, 0.9, 4.5),
    ];
    const pitch = new T.ConeGeometry(4.3, 1.5, 4);
    pitch.rotateY(Math.PI / 4);
    parts.push(propPiece(pitch, COLOUR.roof, 0, 3.95, 0, 1, 1, 1.02));
    for (const sx of [-2.05, 0, 2.05]) parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.trim, sx, 2.1, 2.22, 0.86, 1.24, 0.1));
    parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.wood, variant % 2 ? -2 : 2, 0.9, 2.24, 1.05, 1.8, 0.12));
    if (variant % 3 === 0) parts.push(propPiece(new T.BoxGeometry(1, 1, 1), wall, 0, 3.35, 2.2, 3.4, 0.5, 1.5));
    // An ofrenda niche facing the street: in this town the altars are on the front step.
    parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.trim, 0, 1.5, 2.28, 1.9, 0.16, 0.2));
    parts.push(propPiece(new T.BoxGeometry(1, 1, 1), '#ffca7a', 0, 1.98, 2.28, 0.46, 0.46, 0.12));
    parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.skull, 0, 1.78, 2.34, 0.3, 0.3, 0.1));
    return parts;
  });
}

function lanternTemplate() {
  return propTemplate('taxi-lantern', () => [
    propPiece(new T.CylinderGeometry(0.08, 0.13, 3.6, 6), COLOUR.wood, 0, 1.8, 0),
    propPiece(new T.BoxGeometry(0.54, 0.62, 0.54), COLOUR.lantern, 0, 3.55, 0),
    propPiece(new T.BoxGeometry(0.66, 0.12, 0.66), COLOUR.wood, 0, 3.94, 0),
  ]);
}

function potTemplate() {
  return propTemplate('taxi-pot', () => [
    propPiece(new T.CylinderGeometry(0.34, 0.26, 0.42, 7), COLOUR.roof, 0, 0.21, 0),
    propPiece(new T.SphereGeometry(0.3, 6, 4), COLOUR.agave, 0, 0.56, 0, 1, 0.75, 1),
  ]);
}

function stallTemplate() {
  return propTemplate('taxi-stall', () => {
    const parts: T.BufferGeometry[] = [
      propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.wood, 0, 0.52, 0, 3.1, 0.16, 1.9),
      propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.wall[3], 0, 1.86, 0, 3.4, 0.18, 2.2),
    ];
    for (const sx of [-1.45, 1.45]) for (const sz of [-0.8, 0.8]) parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.wood, sx, 0.95, sz, 0.14, 1.9, 0.14));
    for (let i = 0; i < 5; i++) parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.papel[i % COLOUR.papel.length], -1.3 + i * 0.65, 1.72, 1.12, 0.5, 0.34, 0.03));
    parts.push(propPiece(new T.SphereGeometry(0.2, 6, 4), COLOUR.marigold[0], -0.9, 1.1, 0.2, 1, 0.7, 1));
    parts.push(propPiece(new T.BoxGeometry(1, 1, 1), COLOUR.skull, 0.8, 1.12, 0.1, 0.34, 0.3, 0.3));
    return parts;
  });
}

function buntingTemplate() {
  return propTemplate('taxi-bunting', () => [propPiece(new T.PlaneGeometry(0.66, 0.46), '#ffffff', 0, -0.25, 0)]);
}

function skullTemplate(variant: number) {
  return defineProp(variant ? 'taxi-skull-alt' : 'taxi-skull', sugarSkullGeometry(variant));
}

/** A fixed instanced pool with its own material: used for the lantern flames. */
function instanced(geometry: T.BufferGeometry, material: T.Material, capacity: number, name: string) {
  const mesh = new T.InstancedMesh(geometry, material, Math.max(1, capacity));
  mesh.name = name;
  mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.frustumCulled = true;
  return mesh;
}

export type TaxiCity = {
  root: T.Group;
  /** Draw-call accounting for the perf overlay: how much town the page is really adding. */
  readonly quads: number;
  readonly instances: number;
  update(time: number, motion: boolean): void;
  dispose(): void;
};

export function createTaxiCity(options: {density?: number} = {}): TaxiCity {
  const density = Math.max(0.4, Math.min(1.6, options.density ?? 1));
  const root = new T.Group();
  root.name = 'Calle Taxi town';
  const ownedGeometries = new Set<T.BufferGeometry>();
  const ownedMaterials = new Set<T.Material>();
  const textures: T.Texture[] = [];
  const extraMeshes: T.Object3D[] = [];
  const own = <M extends T.Material>(material: M) => { ownedMaterials.add(material); return material; };

  const groundMaterial = own(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.96, metalness: 0.02}));
  groundMaterial.name = 'Calle Taxi ground';
  const deckMaterial = own(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.84, metalness: 0.04}));
  deckMaterial.name = 'Calle Taxi viaduct';
  const flameMaterial = own(new T.MeshBasicMaterial({color: COLOUR.flame, toneMapped: false}));
  flameMaterial.name = 'Calle Taxi lantern flames';
  const buntingMaterial = own(new T.MeshBasicMaterial({side: T.DoubleSide, transparent: true, opacity: 0.96}));
  buntingMaterial.name = 'Calle Taxi papel picado';
  const skyMaterial = own(new T.ShaderMaterial({
    name: 'Calle Taxi dusk dome',
    side: T.BackSide, depthWrite: false,
    uniforms: {uWarm: {value: new T.Color('#b8413c')}, uHigh: {value: new T.Color('#191430')}},
    vertexShader: `varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform vec3 uWarm; uniform vec3 uHigh;
varying vec3 vDir;
void main(){
  float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(uWarm, uHigh, smoothstep(0.42, 0.84, h));
  sky = mix(sky, vec3(0.05, 0.05, 0.13), smoothstep(0.7, 1.0, h));
  float horizon = exp(-abs(vDir.y) * 7.0);
  sky += vec3(1.0, 0.44, 0.18) * horizon * 0.42;
  gl_FragColor = vec4(sky, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }));

  // ── the ground: streets, crossings, kerbs, plaza and the dry riverbed ──────
  const surface = makeSurface();
  const pad = ROAD_HALF + 6;
  surface.quad(X0 - pad, Z0 - pad, X1 + pad, Z1 + pad, -0.02, COLOUR.earth);
  // The riverbed the viaduct crosses, with the water that still runs in it.
  surface.quad(X0 - pad, Z1 - 1.5, X1 + pad, Z1 + pad, 0.02, COLOUR.river);
  surface.quad(X0 - pad, Z1 + 1.4, X1 + pad, Z1 + pad, 0.055, COLOUR.water);
  for (const x of AVENUES_X) surface.quad(x - ROAD_HALF, Z0 - ROAD_HALF, x + ROAD_HALF, Z1 + ROAD_HALF, 0.04, COLOUR.asphalt);
  for (const z of STREETS_Z) surface.quad(X0 - ROAD_HALF, z - ROAD_HALF, X1 + ROAD_HALF, z + ROAD_HALF, 0.04, COLOUR.asphalt);
  for (const block of TAXI_BLOCKS) {
    const tone = block.kind === 'plaza' ? COLOUR.plaza : block.kind === 'river' ? COLOUR.river : COLOUR.paving;
    surface.quad(block.x0 - 1.1, block.z0 - 1.1, block.x1 + 1.1, block.z1 + 1.1, 0.07, tone, 0.92 + fleck(block.ix * 7 + block.iz) * 0.14);
  }
  // Marigold crossings at every corner: a ladder of bars on each of the four mouths.
  for (const x of AVENUES_X) for (const z of STREETS_Z) for (const side of [-1, 1]) for (let bar = 0; bar < 5; bar++) {
    const along = -1.9 + bar * 0.95;
    surface.quad(x + side * (ROAD_HALF - 1.15), z + along, x + side * (ROAD_HALF - 0.3), z + along + 0.5, 0.055, COLOUR.crossing);
    surface.quad(x + along, z + side * (ROAD_HALF - 1.15), x + along + 0.5, z + side * (ROAD_HALF - 0.3), 0.055, COLOUR.crossing);
  }
  const ground = surface.build(groundMaterial);
  ownedGeometries.add(ground.geometry);
  root.add(ground);

  // ── the six-span avenue ────────────────────────────────────────────────────
  const ribbon = deckRibbon(), supports = deckSupports();
  const mergedDeck = mergeGeometries([ribbon, supports], false);
  ownedGeometries.add(ribbon); ownedGeometries.add(supports);
  const deckGeometry = mergedDeck ?? ribbon;
  if (mergedDeck) ownedGeometries.add(mergedDeck);
  deckGeometry.computeBoundingSphere();
  const deck = new T.Mesh(deckGeometry, deckMaterial);
  deck.name = 'Calle Taxi viaduct deck';
  root.add(deck);

  // Span plaques: the equation the asphalt under the wheels is drawn from.
  for (const target of SPAN_TARGETS) {
    const centre = X0 + ((target.lo + target.hi) / 2) * MATH_UNIT;
    const texture = labelTexture(target.equation, {background: '#2c1a2b', color: '#ffdda0', width: 512, height: 160, size: 56});
    textures.push(texture);
    const sprite = new T.Sprite(new T.SpriteMaterial({map: texture}));
    sprite.scale.set(3.5, 1.1, 1);
    sprite.position.set(centre, viaductRise(centre) + 2.6, Z1 + ROAD_HALF + 1.1);
    sprite.name = `Calle Taxi span plaque ${target.id}`;
    ownedMaterials.add(sprite.material);
    root.add(sprite); extraMeshes.push(sprite);
  }

  // ── static dressing, one InstancedMesh per template ────────────────────────
  const props = new InstancedProps(root);
  for (let variant = 0; variant < 4; variant++) houseTemplate(variant);
  lanternTemplate(); potTemplate(); stallTemplate(); buntingTemplate();
  skullTemplate(0); skullTemplate(1);
  defineProp('taxi-pan', panDeMuertoGeometry());

  const place = (x: number, y: number, z: number, ry = 0, s = 1) => new T.Matrix4().compose(
    new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));
  const flames: T.Matrix4[] = [];
  const flags: {x: number; y: number; z: number; s: number; tint: string}[] = [];

  for (const block of TAXI_BLOCKS) {
    if (block.kind === 'river') continue;
    const lotW = block.x1 - block.x0, lotD = block.z1 - block.z0;
    if (block.kind === 'plaza') {
      // The main square: market stalls on the edges, paper over the middle.
      for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        props.addWorld('taxi-stall', {x: block.cx + sx * (lotW / 2 - 1.4), y: 0.08, z: block.cz + sz * (lotD / 2 - 1.2), ry: sx ? Math.PI / 2 : 0, s: 0.92});
      }
      for (let i = 0; i < 6; i++) flags.push({x: block.x0 + (i + 0.5) * (lotW / 6), y: 4.4, z: block.cz, s: 1.2, tint: COLOUR.papel[i % COLOUR.papel.length]});
      continue;
    }
    const houses = Math.max(2, Math.min(3, Math.round(lotW / 7)));
    for (let i = 0; i < houses; i++) {
      const px = block.x0 + ((i + 0.5) * lotW) / houses;
      const variant = (block.ix * 3 + block.iz * 5 + i) % 4;
      props.addWorld(`taxi-house-${variant}`, {x: px, y: 0.07, z: block.z0 + 2.4, ry: 0, s: 0.92 + fleck(i + block.ix) * 0.1});
      props.addWorld(`taxi-house-${(variant + 2) % 4}`, {x: px, y: 0.07, z: block.z1 - 2.4, ry: Math.PI, s: 0.88 + fleck(i + block.iz) * 0.1});
      props.addWorld('taxi-pot', {x: px - 1.5, y: 0.07, z: block.z0 + 1.05, ry: fleck(i) * 3, s: 0.9});
      props.addWorld(i % 2 ? 'taxi-skull' : 'taxi-skull-alt', {x: px + 1.6, y: 0.07, z: block.z1 - 1.05, ry: Math.PI + fleck(i * 3) * 0.6, s: 0.7});
    }
    if (fleck(block.ix * 11 + block.iz * 7) > 0.42) props.addWorld('taxi-pan', {x: block.cx, y: 0.07, z: block.cz, ry: 0.4, s: 0.85});
    if (density > 0.75) for (let i = 0; i < 3; i++) flags.push({x: block.x0 + (i + 0.5) * (lotW / 3), y: 4.1, z: block.z0 - 0.5, s: 1, tint: COLOUR.papel[(i + block.iz) % COLOUR.papel.length]});
  }

  // Lanterns down the avenues and along the deck; each flame is one pooled instance.
  const lanternSpots: {x: number; z: number}[] = [];
  for (const x of AVENUES_X) for (let z = Z0; z <= Z1 + 0.01; z += BLOCK / 2) lanternSpots.push({x: x + ROAD_HALF + 0.6, z}, {x: x - ROAD_HALF - 0.6, z});
  for (const z of STREETS_Z) for (let x = X0; x <= X1 + 0.01; x += BLOCK / 2) lanternSpots.push({x, z: z - ROAD_HALF - 0.6});
  const lanternCount = Math.round(lanternSpots.length * Math.min(1, density));
  for (let i = 0; i < lanternCount; i++) {
    const spot = lanternSpots[(i * 7) % lanternSpots.length];
    const y = groundHeightAt(spot.x, spot.z) + 0.06;
    props.addWorld('taxi-lantern', {x: spot.x, y, z: spot.z, ry: fleck(i) * 0.35, s: 1});
    flames.push(place(spot.x, y + 3.55, spot.z, 0, 0.22));
  }

  // Marigold beds line the avenue: one instanced draw per flower material.
  const blooms: [number, number, number, number][] = [];
  for (let x = X0; x <= X1 + 0.01; x += 1.35) {
    const y = viaductRise(x) + 0.34;
    for (const side of [-1, 1]) blooms.push([x + fleck(x + side) * 0.5, y, Z1 + side * (ROAD_HALF + 0.8), 0.17 + fleck(x * 3 + side) * 0.06]);
  }
  const bloomMaterials = COLOUR.marigold.map(hex => own(new T.MeshBasicMaterial({color: hex, toneMapped: false})));
  bloomMaterials.forEach((material, index) => { material.name = `Calle Taxi avenue marigolds ${index + 1}`; });
  const bloomBatches = marigolds(root, bloomMaterials, blooms, 'Calle Taxi avenue blooms', 4331, root);
  for (const batch of bloomBatches) extraMeshes.push(batch);

  const instancedProps = props.flush();
  for (const mesh of instancedProps) extraMeshes.push(mesh);

  const buntingMesh = instanced(propGeometry('taxi-bunting'), buntingMaterial, flags.length, 'Calle Taxi papel picado');
  flags.forEach((flag, index) => {
    buntingMesh.setMatrixAt(index, place(flag.x, flag.y, flag.z, 0, flag.s));
    buntingMesh.setColorAt(index, new T.Color(flag.tint));
  });
  buntingMesh.count = flags.length;
  buntingMesh.instanceMatrix.needsUpdate = true;
  if (buntingMesh.instanceColor) buntingMesh.instanceColor.needsUpdate = true;
  buntingMesh.computeBoundingSphere();
  root.add(buntingMesh);

  const flameMesh = instanced(pomLiteGeometry, flameMaterial, flames.length, 'Calle Taxi lantern flames');
  flames.forEach((spot, index) => flameMesh.setMatrixAt(index, spot));
  flameMesh.count = flames.length;
  flameMesh.instanceMatrix.needsUpdate = true;
  flameMesh.computeBoundingSphere();
  root.add(flameMesh);

  // ── stand plaques: the town's own names at the town's own corners ──────────
  for (const stand of TAXI_STOPS) {
    const texture = labelTexture(stand.short, {background: '#33203a', color: '#ffe3ae', width: 512, height: 160, size: 50});
    textures.push(texture);
    const sprite = new T.Sprite(new T.SpriteMaterial({map: texture, transparent: true, opacity: 0.95}));
    sprite.scale.set(4, 1.25, 1);
    sprite.position.set(stand.x, groundHeightAt(stand.x, stand.z) + 4.7, stand.z);
    sprite.name = `Calle Taxi stand plaque ${stand.id}`;
    ownedMaterials.add(sprite.material);
    root.add(sprite); extraMeshes.push(sprite);
  }

  // ── sky and light: three sources, no shadow maps ───────────────────────────
  const domeGeometry = new T.SphereGeometry(430, 20, 12);
  const dome = new T.Mesh(domeGeometry, skyMaterial);
  dome.name = 'Calle Taxi dusk dome';
  dome.frustumCulled = false;
  ownedGeometries.add(domeGeometry);
  root.add(dome);

  const hemisphere = new T.HemisphereLight('#ffd9ae', '#2a1c34', 1.7);
  const sun = new T.DirectionalLight('#ffcf95', 1.5);
  sun.position.set(-46, 64, 58);
  const fill = new T.PointLight('#ff8f4c', 14, 190, 1.5);
  fill.position.set(0, 15, Z1 - 10);
  root.add(hemisphere, sun, fill);

  const instanceCount = instancedProps.reduce((total, mesh) => total + mesh.count, 0) + buntingMesh.count + flameMesh.count;
  return {
    root,
    get quads() { return surface.quads; },
    get instances() { return instanceCount; },
    /**
     * The town is static on purpose, exactly like the detail lane it reuses: no prop
     * sways, flickers or breathes, so no instance buffer is ever re-uploaded. The
     * cab, the fleet and the beacons carry all of the motion.
     */
    update() {},
    dispose() {
      for (const mesh of extraMeshes) {
        // Template geometries are a process-wide cache: dispose the instance buffers
        // and this page's materials, never the shared geometry the town also uses.
        if (mesh instanceof T.InstancedMesh) mesh.dispose();
        const material = (mesh as T.Mesh).material as T.Material | undefined;
        if (material && ownedMaterials.has(material)) material.dispose();
      }
      for (const geometry of ownedGeometries) geometry.dispose();
      for (const material of ownedMaterials) material.dispose();
      for (const texture of textures) texture.dispose();
      ownedGeometries.clear(); ownedMaterials.clear();
      root.clear();
    },
  };
}

/** Deck height and span for the HUD, from the same data the geometry is built from. */
export function deckInfoAt(x: number, z: number) {
  const span = spanAt(x);
  return {
    y: isOnViaduct(x, z) ? viaductRise(x) : 0,
    onDeck: isOnViaduct(x, z),
    span: span.index + 1,
    equation: span.equation,
    rise: viaductRise(x),
    height: groundHeightAt(x, z),
  };
}

export const CITY_EXTENT = Object.freeze({x0: X0, x1: X1, z0: Z0, z1: Z1, mathsSpan: TOTAL_SPAN, unit: MATH_UNIT});
