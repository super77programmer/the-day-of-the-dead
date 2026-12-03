import * as T from 'three';
import {createPalette, paperTexture, type Palette} from '../../world/materials';
import {createArchitectureKit, type ArchitectureKit} from '../../world/architecture';
import {createTownMaterials} from '../../world/town-materials';
import {petalCarpet, pomScatter} from '../../world/flora';
import {softDot} from '../../world/glow';
import {
  BLOCKS, KERB, ROAD_HALF, ROAD_LINES, WALK_DEPTH, WALK_Y,
  laneDashes, ringLoop, stopSpot, type Side,
} from './layout';
import {mergeByMaterial, mergeParts, part, unitBox, unitCylinder, unitFlame} from './kit';
import {ALEBRIJE_KINDS, alebrijeTemplate, type AlebrijeKind} from './alebrijes';
import {FARE_STOPS, ofrendaFlames, ofrendaTemplate, type FareStopSpec, type OfrendaVariant} from './stops';
import {createTaxiMeshes} from './taxi';
import {createTrafficFleet, type TrafficFleet} from './traffic';

/**
 * tx2 — CITY AND ART lane.
 *
 * `createTaxiCity(scene)` builds the whole procedural night town for the taxi
 * game in one call: a four-by-four street grid with lanes and curbs, colonial
 * row houses reusing the shared architecture kit, marigold petal lines along
 * every kerb, papel picado strings over the streets, glowing streetlights,
 * ofrenda fare stops with alebrije passengers, the stylised taxi and an
 * ambient traffic fleet.
 *
 * Everything static is merged (per block, so frustum culling still works) or
 * instanced; the only per-frame work is the traffic fleet's instance matrices.
 * The return value lists the fare stop positions for the gameplay lanes.
 */

export type FareStop = {
  id: string;
  name: string;
  /** Pull-over lane point where the taxi stops (ground level). */
  position: [number, number, number];
  /** Taxi heading in the pull-over lane (three.js yaw, 0 faces +Z). */
  heading: number;
  /** Ofrenda altar position on the sidewalk. */
  altar: [number, number, number];
  district: string;
};

export type TaxiCityCounts = {
  buildings: number;
  streetlights: number;
  papelFlags: number;
  petals: number;
  ofrendas: number;
  alebrijes: number;
  trafficCars: number;
  fareStops: number;
};

export type TaxiCity = {
  root: T.Group;
  fareStops: FareStop[];
  /** Plain list of pickup positions (same order as `fareStops`). */
  fareStopPositions: [number, number, number][];
  taxiSpawn: {position: [number, number, number]; heading: number};
  counts: TaxiCityCounts;
  /** Poses the traffic fleet (everything else is static). */
  update(time: number, motion: boolean, camera?: T.Vector3): void;
  dispose(): void;
};

const HOUSE_COLORS = ['#c96f4a', '#d9a441', '#b8574f', '#7d9d78', '#6a89a6', '#d9c1a0'];
const HOUSE_HEIGHTS = [6.8, 8.2, 10.2, 7.6];
const FLAG_COLORS = ['#e83c78', '#813f8b', '#46b5a4', '#f29821'];
const STREET_SPAN = 132;

export function createTaxiCity(scene: T.Scene): TaxiCity {
  const p: Palette = createPalette();
  const kit: ArchitectureKit = createArchitectureKit(p);
  const town = createTownMaterials(p);
  const root = new T.Group();
  root.name = 'tx2 taxi city';
  scene.add(root);

  const ownedGeometries: T.BufferGeometry[] = [];
  const ownedMaterials: T.Material[] = [];
  const ownedTextures = new Set<T.Texture>();
  const ownMat = <M extends T.Material>(m: M): M => {
    ownedMaterials.push(m);
    return m;
  };

  /* ------------------------------------------------------------- night sky */

  const skyGeo = new T.SphereGeometry(400, 24, 14);
  {
    const pos = skyGeo.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    const zenith = new T.Color('#0e0820');
    const mid = new T.Color('#241338');
    const horizon = new T.Color('#5b2c3f');
    const c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = T.MathUtils.clamp(pos.getY(i) / 400, -1, 1);
      if (t > 0.35) c.copy(mid).lerp(zenith, (t - 0.35) / 0.65);
      else c.copy(horizon).lerp(mid, Math.max(0, (t + 0.15) / 0.5));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    skyGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
  }
  const skyMat = ownMat(new T.MeshBasicMaterial({name: 'tx2 night sky', vertexColors: true, side: T.BackSide, fog: false, depthWrite: false}));
  const sky = new T.Mesh(skyGeo, skyMat);
  sky.name = 'tx2 night sky dome';
  root.add(sky);
  ownedGeometries.push(skyGeo);

  // Stars: one static point batch on the upper dome.
  const starPositions: number[] = [];
  const starColors: number[] = [];
  const starRng = (() => { let s = 1234567; return () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296; })();
  for (let i = 0; i < 380; i++) {
    const a = starRng() * Math.PI * 2, e = 0.08 + starRng() * 0.85;
    const y = Math.sin(e) * 385, r = Math.cos(e) * 385;
    starPositions.push(Math.cos(a) * r, y, Math.sin(a) * r);
    const warm = starRng() > 0.82;
    starColors.push(warm ? 1 : 0.78, warm ? 0.86 : 0.84, warm ? 0.62 : 1);
  }
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.Float32BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new T.Float32BufferAttribute(starColors, 3));
  const starDot = softDot();
  const starMat = ownMat(new T.PointsMaterial({
    name: 'tx2 stars', size: 2.6, sizeAttenuation: false, map: starDot,
    transparent: true, depthWrite: false, vertexColors: true, fog: false,
  }));
  const stars = new T.Points(starGeo, starMat);
  stars.name = 'tx2 stars';
  root.add(stars);
  ownedGeometries.push(starGeo);

  // Moon.
  const moonGeo = new T.CircleGeometry(20, 24);
  const moonMat = ownMat(new T.MeshBasicMaterial({name: 'tx2 moon', color: '#ffefc9', toneMapped: false, fog: false}));
  const moon = new T.Mesh(moonGeo, moonMat);
  moon.name = 'tx2 moon';
  moon.position.copy(new T.Vector3(-0.5, 0.62, -0.6).normalize().multiplyScalar(382));
  moon.lookAt(0, 0, 0);
  root.add(moon);
  ownedGeometries.push(moonGeo);

  // Night lighting: cool moon key plus warm town bounce. No shadow maps.
  const hemi = new T.HemisphereLight('#5d6bb5', '#4a2b35', 0.92);
  hemi.name = 'tx2 night hemisphere';
  const moonLight = new T.DirectionalLight('#b9c6ff', 0.85);
  moonLight.name = 'tx2 moonlight';
  moonLight.position.set(-70, 110, -60);
  root.add(hemi, moonLight);

  const createdFog = !scene.fog;
  if (createdFog) scene.fog = new T.Fog('#2c1730', 80, 430);

  /* ------------------------------------------------------- ground and roads */

  const groundGeo = new T.PlaneGeometry(1000, 1000);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = ownMat(new T.MeshStandardMaterial({name: 'tx2 night ground', color: '#221826', roughness: 0.98}));
  const ground = new T.Mesh(groundGeo, groundMat);
  ground.name = 'tx2 ground plane';
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  root.add(ground);
  ownedGeometries.push(groundGeo);

  // Distant skyline silhouettes so the horizon reads as a town.
  const skylineParts: T.BufferGeometry[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const radius = 150 + (i % 5) * 17;
    const h = 9 + ((i * 7) % 23);
    skylineParts.push(part(unitBox, i % 3 === 0 ? '#3a2444' : '#2c1c33', Math.cos(a) * radius, h / 2, Math.sin(a) * radius, 16 + (i % 4) * 5, h, 13, 0, a, 0));
  }
  const skylineGeo = mergeParts(skylineParts, 'tx2 skyline');
  const skylineMat = ownMat(new T.MeshStandardMaterial({name: 'tx2 skyline', vertexColors: true, roughness: 0.95}));
  const skyline = new T.Mesh(skylineGeo, skylineMat);
  skyline.name = 'tx2 far skyline';
  root.add(skyline);
  ownedGeometries.push(skylineGeo);

  // Asphalt streets: one merged mesh for all eight street strips.
  const roadParts: T.BufferGeometry[] = [];
  for (const line of ROAD_LINES) {
    roadParts.push(part(unitBox, null, line, 0.015, 0, ROAD_HALF * 2, 0.05, STREET_SPAN));
    roadParts.push(part(unitBox, null, 0, 0.015, line, STREET_SPAN, 0.05, ROAD_HALF * 2));
  }
  const roadGeo = mergeParts(roadParts, 'tx2 streets');
  const roadMat = ownMat(new T.MeshStandardMaterial({name: 'tx2 asphalt', color: '#3a3341', roughness: 0.95}));
  const roads = new T.Mesh(roadGeo, roadMat);
  roads.name = 'tx2 street surfaces';
  roads.receiveShadow = true;
  root.add(roads);
  ownedGeometries.push(roadGeo);

  // Lane markings: dashed centre lines, edge lines and zebra crossings, merged.
  const markingParts: T.BufferGeometry[] = [];
  for (const line of ROAD_LINES) {
    for (const axis of ['x', 'z'] as const) {
      for (const dash of laneDashes(axis, line)) {
        markingParts.push(part(unitBox, null, dash.x, 0.05, dash.z, axis === 'x' ? 2.2 : 0.36, 0.03, axis === 'x' ? 0.36 : 2.2));
      }
      for (const side of [-1, 1]) {
        const offset = side * (ROAD_HALF - 0.35);
        markingParts.push(part(unitBox, null,
          axis === 'x' ? 0 : line + offset, 0.05, axis === 'x' ? line + offset : 0,
          axis === 'x' ? STREET_SPAN : 0.16, 0.03, axis === 'x' ? 0.16 : STREET_SPAN));
      }
    }
  }
  for (const cx of ROAD_LINES) {
    for (const cz of ROAD_LINES) {
      // Four zebra legs per intersection, bars elongated across the crossed street.
      for (const [dx, dz, along] of [[0, -1, true], [0, 1, true], [-1, 0, false], [1, 0, false]] as [number, number, boolean][]) {
        const bx = cx + dx * 4.4, bz = cz + dz * 4.4;
        for (let bar = 0; bar < 6; bar++) {
          const spread = (bar - 2.5) * 2.1;
          markingParts.push(part(unitBox, null,
            along ? bx + spread : bx, 0.052, along ? bz : bz + spread,
            along ? 1.7 : 2.6, 0.028, along ? 2.6 : 1.7));
        }
      }
    }
  }
  const markingGeo = mergeParts(markingParts, 'tx2 road markings');
  const markingMat = ownMat(new T.MeshStandardMaterial({name: 'tx2 road markings', color: '#c9d2e8', roughness: 0.85}));
  const markings = new T.Mesh(markingGeo, markingMat);
  markings.name = 'tx2 road markings';
  root.add(markings);
  ownedGeometries.push(markingGeo);

  /* ----------------------------------------------------------- block builds */

  const buildingsRoot = new T.Group();
  buildingsRoot.name = 'tx2 blocks';
  root.add(buildingsRoot);
  let houseCount = 0;
  let lampCount = 0;

  const addStreetLamp = (parent: T.Object3D, x: number, z: number, reachSide: 'x+' | 'x-' | 'z+' | 'z-') => {
    const wrapper = new T.Group();
    wrapper.position.set(x, WALK_Y, z);
    if (reachSide === 'z+' || reachSide === 'z-') wrapper.rotation.y = Math.PI / 2;
    parent.add(wrapper);
    const arm = reachSide === 'x+' || reachSide === 'z+' ? [1] : [-1];
    kit.streetLamp(wrapper, 0, 0, 0, 3.5, arm);
    lampCount++;
  };

  for (const b of BLOCKS) {
    const g = new T.Group();
    g.name = `tx2 block ${b.id}`;
    buildingsRoot.add(g);
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const width = b.x1 - b.x0, depth = b.z1 - b.z0;

    // Sidewalk frame (paving slabs + limestone kerbs) around the block.
    const walk = (x: number, z: number, w: number, d: number) => {
      const kerb = new T.Mesh(unitBox, kit.stone);
      kerb.name = 'tx2 kerb';
      kerb.position.set(x, WALK_Y / 2 - 0.02, z);
      kerb.scale.set(w + 0.3, 0.18, d + 0.3);
      kerb.receiveShadow = true;
      g.add(kerb);
      const slab = new T.Mesh(unitBox, town.paving);
      slab.name = 'tx2 sidewalk';
      slab.position.set(x, WALK_Y / 2, z);
      slab.scale.set(w, WALK_Y, d);
      slab.receiveShadow = true;
      g.add(slab);
    };
    walk(cx, b.z0 - WALK_DEPTH / 2, width + WALK_DEPTH * 2, WALK_DEPTH);
    walk(cx, b.z1 + WALK_DEPTH / 2, width + WALK_DEPTH * 2, WALK_DEPTH);
    walk(b.x0 - WALK_DEPTH / 2, cz, WALK_DEPTH, depth);
    walk(b.x1 + WALK_DEPTH / 2, cz, WALK_DEPTH, depth);

    if (!b.plaza) {
      // Eight street-front row houses per block, reusing the shared architecture kit.
      let variant = 0;
      const houseAt = (x: number, z: number, rotation: number, side: number, slot: number) => {
        kit.rowHouse(g, {
          x, y: WALK_Y, z,
          width: 10.4,
          height: HOUSE_HEIGHTS[(side + slot * 2 + BLOCKS.indexOf(b)) % HOUSE_HEIGHTS.length],
          depth: 5,
          color: HOUSE_COLORS[(side * 2 + slot + BLOCKS.indexOf(b)) % HOUSE_COLORS.length],
          rotation,
          variant: variant++,
        });
        houseCount++;
      };
      for (const slot of [-5.4, 5.4]) {
        houseAt(cx + slot, b.z0, Math.PI, 0, slot > 0 ? 1 : 0);
        houseAt(cx + slot, b.z1, 0, 1, slot > 0 ? 1 : 0);
        houseAt(b.x0, cz + slot, -Math.PI / 2, 2, slot > 0 ? 1 : 0);
        houseAt(b.x1, cz + slot, Math.PI / 2, 3, slot > 0 ? 1 : 0);
      }
    } else {
      // Plaza block: an octagonal kiosko (bandstand) as the town's anchor.
      const kiosko = new T.Group();
      kiosko.name = 'tx2 plaza kiosko';
      kiosko.position.set(cx, WALK_Y, cz);
      g.add(kiosko);
      const base = new T.Mesh(unitCylinder, kit.stone);
      base.position.set(0, 0.16, 0);
      base.scale.set(4.1, 0.32, 4.1);
      kiosko.add(base);
      const floor = new T.Mesh(unitCylinder, kit.stone);
      floor.position.set(0, 0.36, 0);
      floor.scale.set(3.5, 0.1, 3.5);
      kiosko.add(floor);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        kit.column(kiosko, Math.cos(a) * 2.9, 0.4, Math.sin(a) * 2.9, 3.2, 0.17);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const side = new T.Group();
        side.position.set(Math.cos(a) * 2.9, 0, Math.sin(a) * 2.9);
        side.rotation.y = -a + Math.PI / 2;
        kiosko.add(side);
        kit.rail(side, 0, 1.28, 0, 2.1, 0.8, false);
      }
      kit.dome(kiosko, 0, 3.6, 0, 2.75, kit.roof, kit.stone);
    }

    // Glowing street lamps on the sidewalks of this block's four sides.
    const lampSpots: [number, number, 'x+' | 'x-' | 'z+' | 'z-'][] = [
      [b.x0 - WALK_DEPTH / 2, b.z0 - 3.4, 'z-'],
      [b.x0 - WALK_DEPTH / 2, b.z1 + 3.4, 'z+'],
      [b.x1 + WALK_DEPTH / 2, b.z0 - 3.4, 'z-'],
      [b.x1 + WALK_DEPTH / 2, b.z1 + 3.4, 'z+'],
      [cx - 5, b.z0 - WALK_DEPTH / 2, 'x-'],
      [cx + 5, b.z0 - WALK_DEPTH / 2, 'x-'],
      [cx - 5, b.z1 + WALK_DEPTH / 2, 'x+'],
      [cx + 5, b.z1 + WALK_DEPTH / 2, 'x+'],
    ];
    for (const [lx, lz, side] of lampSpots) addStreetLamp(g, lx, lz, side);

    // Merge the whole block by material: a handful of draw calls per block.
    mergeByMaterial(g, ownedGeometries, `tx2 block ${b.id}`);
  }

  /* ------------------------------------------------------- papel picado */

  const picadoRoot = new T.Group();
  picadoRoot.name = 'tx2 papel picado';
  root.add(picadoRoot);
  const stringParts: T.BufferGeometry[] = [];
  const flagSpots: {x: number; y: number; z: number; tilt: number; turn: number}[] = [];
  const SPAN_OFFSETS = [-40, 0, 40];
  for (const line of ROAD_LINES) {
    for (const t of SPAN_OFFSETS) {
      for (const axis of ['x', 'z'] as const) {
        const ax = axis === 'x' ? line - 7.4 : t;
        const az = axis === 'x' ? t : line - 7.4;
        const bx = axis === 'x' ? line + 7.4 : t;
        const bz = axis === 'x' ? t : line + 7.4;
        const y = 5.3;
        const curve = new T.QuadraticBezierCurve3(
          new T.Vector3(ax, y, az),
          new T.Vector3((ax + bx) / 2, y - 0.55, (az + bz) / 2),
          new T.Vector3(bx, y, bz),
        );
        stringParts.push(part(new T.TubeGeometry(curve, 10, 0.016, 4, false), null, 0, 0, 0));
        for (const [px, pz] of [[ax, az], [bx, bz]] as [number, number][]) {
          stringParts.push(part(unitCylinder, null, px, y / 2 + 0.1, pz, 0.035, y + 0.2, 0.035));
        }
        const flags = 17;
        for (let i = 0; i < flags; i++) {
          const u = (i + 0.5) / flags;
          const point = curve.getPoint(u);
          flagSpots.push({
            x: point.x, y: point.y - 0.34, z: point.z,
            tilt: Math.sin(i * 1.7 + t) * 0.16,
            turn: axis === 'x' ? 0 : Math.PI / 2,
          });
        }
      }
    }
  }
  const stringGeo = mergeParts(stringParts, 'tx2 picado strings');
  const stringMat = ownMat(new T.MeshStandardMaterial({name: 'tx2 picado strings', color: '#3a3128', roughness: 0.85}));
  const strings = new T.Mesh(stringGeo, stringMat);
  strings.name = 'tx2 picado strings and poles';
  root.add(strings);
  ownedGeometries.push(stringGeo);

  const flagTexture = paperTexture();
  ownedTextures.add(flagTexture);
  const flagGeo = new T.PlaneGeometry(0.56, 0.62, 1, 2);
  const flagDummy = new T.Object3D();
  FLAG_COLORS.forEach((color, ci) => {
    const mat = ownMat(new T.MeshStandardMaterial({
      name: `tx2 picado flags ${color}`, color, map: flagTexture, alphaTest: 0.5,
      side: T.DoubleSide, roughness: 0.88,
    }));
    const spots = flagSpots.filter((_, i) => i % FLAG_COLORS.length === ci);
    const im = new T.InstancedMesh(flagGeo, mat, Math.max(1, spots.length));
    im.name = `tx2 papel picado flags ${color}`;
    im.instanceMatrix.setUsage(T.StaticDrawUsage);
    im.castShadow = false;
    spots.forEach((spot, i) => {
      flagDummy.position.set(spot.x, spot.y, spot.z);
      flagDummy.rotation.set(spot.tilt, spot.turn, spot.tilt * 0.6);
      flagDummy.scale.set(1, 1, 1);
      flagDummy.updateMatrix();
      im.setMatrixAt(i, flagDummy.matrix);
    });
    im.count = spots.length;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    root.add(im);
  });
  const flagTotal = flagSpots.length;

  /* -------------------------------------------- marigold petals and blooms */

  // Petal lanes along every kerb plus a carpet ring around the plaza kiosko.
  const petalPlace = (rng: () => number) => {
    if (rng() < 0.16) {
      // Plaza ring.
      const a = rng() * Math.PI * 2, r = 5 + rng() * 4.5;
      return [Math.cos(a) * r, 0.045 + rng() * 0.02, Math.sin(a) * r] as [number, number, number];
    }
    const vertical = rng() < 0.5;
    const line = ROAD_LINES[Math.floor(rng() * ROAD_LINES.length)];
    const side = rng() < 0.5 ? -1 : 1;
    const along = -66 + rng() * 132;
    const offset = side * (KERB - 0.55);
    return vertical
      ? [line + offset, 0.045 + rng() * 0.02, along] as [number, number, number]
      : [along, 0.045 + rng() * 0.02, line + offset] as [number, number, number];
  };
  const petalsA = petalCarpet(root, p.orange, 2600, rng => petalPlace(rng), 4021);
  const petalsB = petalCarpet(root, p.yellow, 1100, rng => petalPlace(rng), 8117);
  petalsA.name = 'tx2 marigold petal lanes orange';
  petalsB.name = 'tx2 marigold petal lanes yellow';
  const petalTotal = 2600 + 1100;

  /* ----------------------------------------------------- ofrenda fare stops */

  const stopRoot = new T.Group();
  stopRoot.name = 'tx2 ofrenda stops';
  root.add(stopRoot);

  const fareStops: FareStop[] = FARE_STOPS.map((spec: FareStopSpec) => {
    const b = BLOCKS.find(candidate => candidate.id === spec.block)!;
    const spot = stopSpot(b, spec.side as Side);
    return {
      id: spec.id,
      name: spec.name,
      position: spot.position,
      heading: spot.heading,
      altar: [spot.altar.x, 0, spot.altar.z],
      district: b.id,
    };
  });

  // Instance each ofrenda variant once, and one flame batch for all candles.
  const propMat = ownMat(new T.MeshStandardMaterial({
    name: 'tx2 instanced prop colour', vertexColors: true, roughness: 0.74, metalness: 0.02, side: T.DoubleSide,
  }));
  const altarDummy = new T.Object3D();
  for (const variant of ['arch', 'stack', 'grand'] as OfrendaVariant[]) {
    const specs = FARE_STOPS.filter(s => s.ofrenda === variant);
    if (!specs.length) continue;
    const im = new T.InstancedMesh(ofrendaTemplate(variant), propMat, specs.length);
    im.name = `tx2 ofrenda ${variant}`;
    im.instanceMatrix.setUsage(T.StaticDrawUsage);
    im.castShadow = false;
    im.receiveShadow = true;
    specs.forEach((spec, i) => {
      const b = BLOCKS.find(candidate => candidate.id === spec.block)!;
      const spot = stopSpot(b, spec.side as Side);
      altarDummy.position.set(spot.altar.x, 0, spot.altar.z);
      altarDummy.rotation.set(0, spot.altar.yaw, 0);
      altarDummy.scale.set(1, 1, 1);
      altarDummy.updateMatrix();
      im.setMatrixAt(i, altarDummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    stopRoot.add(im);
  }
  // Candle flames across every altar: one unlit, always-bright batch.
  const flameSpots: {x: number; y: number; z: number}[] = [];
  for (const spec of FARE_STOPS) {
    const b = BLOCKS.find(candidate => candidate.id === spec.block)!;
    const spot = stopSpot(b, spec.side as Side);
    const cos = Math.cos(spot.altar.yaw), sin = Math.sin(spot.altar.yaw);
    for (const [fx, fy, fz] of ofrendaFlames(spec.ofrenda)) {
      flameSpots.push({
        x: spot.altar.x + fx * cos + fz * sin,
        y: fy,
        z: spot.altar.z - fx * sin + fz * cos,
      });
    }
  }
  const flameGeo = mergeParts([part(unitFlame, null, 0, 0, 0, 0.055, 0.12, 0.055)], 'tx2 flame template');
  const flameMesh = new T.InstancedMesh(flameGeo, p.flame, Math.max(1, flameSpots.length));
  flameMesh.name = 'tx2 ofrenda candle flames';
  flameMesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  flameMesh.castShadow = false;
  flameSpots.forEach((spot, i) => {
    altarDummy.position.set(spot.x, spot.y, spot.z);
    altarDummy.rotation.set(0, 0, 0);
    altarDummy.scale.set(1, 1, 1);
    altarDummy.updateMatrix();
    flameMesh.setMatrixAt(i, altarDummy.matrix);
  });
  flameMesh.count = flameSpots.length;
  flameMesh.instanceMatrix.needsUpdate = true;
  flameMesh.computeBoundingSphere();
  stopRoot.add(flameMesh);
  ownedGeometries.push(flameGeo);

  // Alebrije passengers: one at each stop plus a second figure at half of them,
  // plus a small plaza crowd.
  const passengerSpots: {kind: AlebrijeKind; x: number; z: number; yaw: number; s: number}[] = [];
  FARE_STOPS.forEach((spec, i) => {
    const b = BLOCKS.find(candidate => candidate.id === spec.block)!;
    const spot = stopSpot(b, spec.side as Side);
    const yaw = spot.altar.yaw;
    passengerSpots.push({kind: spec.alebrije, x: spot.passengers[0][0], z: spot.passengers[0][1], yaw, s: 1});
    if (i % 2 === 0) {
      passengerSpots.push({kind: ALEBRIJE_KINDS[(i + 1) % ALEBRIJE_KINDS.length], x: spot.passengers[1][0], z: spot.passengers[1][1], yaw, s: 0.92});
    }
  });
  const plazaCrowd: [number, number][] = [[-6, -6], [6, -5], [-5, 6], [7, 7], [-8, 2], [3, -8]];
  plazaCrowd.forEach(([x, z], i) => {
    passengerSpots.push({kind: ALEBRIJE_KINDS[i % ALEBRIJE_KINDS.length], x, z, yaw: Math.atan2(-x, -z), s: 1});
  });
  for (const kind of ALEBRIJE_KINDS) {
    const spots = passengerSpots.filter(s => s.kind === kind);
    const im = new T.InstancedMesh(alebrijeTemplate(kind), propMat, Math.max(1, spots.length));
    im.name = `tx2 alebrije ${kind}`;
    im.instanceMatrix.setUsage(T.StaticDrawUsage);
    im.castShadow = false;
    im.receiveShadow = true;
    spots.forEach((spot, i) => {
      altarDummy.position.set(spot.x, WALK_Y, spot.z);
      altarDummy.rotation.set(0, spot.yaw, 0);
      altarDummy.scale.set(spot.s, spot.s, spot.s);
      altarDummy.updateMatrix();
      im.setMatrixAt(i, altarDummy.matrix);
    });
    im.count = spots.length;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    stopRoot.add(im);
  }

  // Marigold blooms clustered around every altar and the kiosko.
  const pomPoints: [number, number, number][] = [];
  for (const spec of FARE_STOPS) {
    const b = BLOCKS.find(candidate => candidate.id === spec.block)!;
    const spot = stopSpot(b, spec.side as Side);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pomPoints.push([spot.altar.x + Math.cos(a) * 1.45, 0.24, spot.altar.z + Math.sin(a) * 1.45]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    pomPoints.push([Math.cos(a) * 5.6, 0.22, Math.sin(a) * 5.6]);
  }
  const pomMeshes = pomScatter(root, [p.orange, p.yellow], pomPoints, 0.13, 517);
  pomMeshes.forEach((m, i) => { m.name = `tx2 stop blooms ${i}`; });

  /* --------------------------------------------------- hero taxi and traffic */

  const taxi = createTaxiMeshes();
  taxi.root.position.set(-25, 0, -17);
  taxi.root.rotation.y = Math.PI / 2;
  root.add(taxi.root);
  ownedGeometries.push(...taxi.geometries);
  ownedMaterials.push(...taxi.materials);

  const rings = BLOCKS.map(b => ringLoop(b));
  const parkedSpots = [1, 3, 5, 8, 10, 12].map(i => {
    const stop = fareStops[i];
    return {
      x: stop.position[0] + Math.sin(stop.heading) * 9,
      z: stop.position[2] + Math.cos(stop.heading) * 9,
      yaw: stop.heading,
    };
  });
  const traffic: TrafficFleet = createTrafficFleet(root, rings, parkedSpots);
  ownedMaterials.push(...traffic.materials);

  /* --------------------------------------------------------------- results */

  const counts: TaxiCityCounts = {
    buildings: houseCount,
    streetlights: lampCount,
    papelFlags: flagTotal,
    petals: petalTotal,
    ofrendas: FARE_STOPS.length,
    alebrijes: passengerSpots.length,
    trafficCars: traffic.cars.length,
    fareStops: fareStops.length,
  };

  const taxiSpawn = {position: [-25, 0, -17] as [number, number, number], heading: Math.PI / 2};

  function dispose() {
    root.removeFromParent();
    if (createdFog && scene.fog) scene.fog = null;
    for (const geo of ownedGeometries) geo.dispose();
    // Palette canvas textures (plaster/stone/cloth) are ours to free; shared
    // module textures (the soft star dot) and prop-registry templates are kept.
    for (const value of Object.values(p)) {
      const material = value as T.Material & {map?: T.Texture};
      if (material.map && material.map !== starDot) ownedTextures.add(material.map);
    }
    for (const mat of ownedMaterials) {
      const material = mat as T.Material & {map?: T.Texture; emissiveMap?: T.Texture};
      if (material.map && material.map !== starDot) ownedTextures.add(material.map);
      if (material.emissiveMap && material.emissiveMap !== starDot) ownedTextures.add(material.emissiveMap);
      mat.dispose();
    }
    for (const texture of ownedTextures) texture.dispose();
  }

  return {
    root,
    fareStops,
    fareStopPositions: fareStops.map(s => s.position),
    taxiSpawn,
    counts,
    update: (time: number, motion: boolean, camera?: T.Vector3) => traffic.update(time, motion, camera),
    dispose,
  };
}
