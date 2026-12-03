import * as T from 'three';
import {pomGeo} from '../../world/flora';
import {labelTexture} from '../../world/materials';
import {mergeParts, part, unitBox, unitCone, unitCylinder, unitFlame, unitSphere} from './kit';

/**
 * The tx2 stylised taxi: an original low-poly town cab dressed for the Day of
 * the Dead. Marigold-gold paint, a cempasuchil garland around the roof line,
 * papel picado fringe, a sugar-skull hood ornament and a calavera grin on the
 * grille. Merged vertex-coloured parts (paint, glass, unlit lamps) plus one
 * wheel template the car lane can instance four times.
 *
 * Car space: forward is +Z, up +Y, ground y=0. All dimensions in metres.
 */

export type TaxiGeometry = {
  body: T.BufferGeometry;
  glass: T.BufferGeometry;
  lamps: T.BufferGeometry;
  /** Wheel template with the axle along X (instance it at the four corners). */
  wheel: T.BufferGeometry;
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
  wheelBase: number;
  track: number;
};

const GOLD = '#f2a52c';
const GOLD_DEEP = '#d98b16';
const CREAM = '#f6e7c8';
const PLUM = '#3b2444';
const SILVER = '#cfd3d8';

function arch(points: [number, number][], centre: number, radius: number, baseY: number) {
  for (let i = 1; i <= 10; i++) {
    const a = (i * Math.PI) / 10;
    points.push([centre + Math.cos(a) * radius, baseY + Math.sin(a) * radius]);
  }
}

export function createTaxiGeometry(): TaxiGeometry {
  /* ---- paint body: extruded silhouette with wheel wells ---- */
  const profile: [number, number][] = [
    [-2.06, 0.36], [-2.1, 0.66], [-1.98, 0.96], [-1.58, 1.18], [-1.02, 1.4], [-0.32, 1.5],
    [0.42, 1.47], [1.02, 1.28], [1.48, 1.06], [1.86, 0.88], [2.06, 0.66], [2.08, 0.38], [2.02, 0.28],
  ];
  arch(profile, 1.28, 0.42, 0.28);
  profile.push([0.86, 0.28]);
  arch(profile, -1.28, 0.42, 0.28);
  profile.push([-1.7, 0.28], [-2.02, 0.28]);
  const shape = new T.Shape();
  shape.moveTo(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) shape.lineTo(profile[i][0], profile[i][1]);
  shape.closePath();
  const shell = new T.ExtrudeGeometry(shape, { depth: 1.66, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, steps: 1, curveSegments: 10 });
  shell.translate(0, 0, -0.83);
  shell.rotateY(-Math.PI / 2);

  const body: T.BufferGeometry[] = [part(shell, GOLD, 0, 0, 0)];
  shell.dispose();
  // Cream side stripes and deep-gold rocker trim.
  for (const side of [-1, 1]) {
    body.push(part(unitBox, CREAM, side * 0.845, 0.86, -0.1, 0.03, 0.1, 2.6));
    body.push(part(unitBox, PLUM, side * 0.845, 0.42, 0, 0.035, 0.12, 3.4));
    // Mirrors on stalks.
    body.push(part(unitCylinder, SILVER, side * 0.9, 1.12, 0.86, 0.016, 0.05, 0.016, 0, 0, side * 0.5));
    body.push(part(unitBox, SILVER, side * 0.95, 1.14, 0.82, 0.05, 0.11, 0.08));
    // Door handles.
    body.push(part(unitBox, SILVER, side * 0.86, 0.92, 0.12, 0.03, 0.035, 0.16));
  }
  // Bumpers.
  body.push(part(unitBox, SILVER, 0, 0.46, 2.1, 1.6, 0.1, 0.1));
  body.push(part(unitBox, SILVER, 0, 0.46, -2.1, 1.6, 0.1, 0.1));
  // Calavera grin on the grille: eyes, nose and a row of teeth.
  body.push(part(unitCylinder, PLUM, -0.36, 0.92, 2.06, 0.1, 0.05, 0.1, Math.PI / 2));
  body.push(part(unitCylinder, PLUM, 0.36, 0.92, 2.06, 0.1, 0.05, 0.1, Math.PI / 2));
  body.push(part(unitCone, PLUM, 0, 0.74, 2.08, 0.05, 0.1, 0.05, Math.PI / 2));
  for (let i = 0; i < 6; i++) body.push(part(unitBox, CREAM, -0.3 + i * 0.12, 0.58, 2.1, 0.085, 0.075, 0.03));
  body.push(part(unitBox, CREAM, -0.42, 0.66, 2.1, 0.05, 0.12, 0.03, 0, 0, 0.3));
  body.push(part(unitBox, CREAM, 0.42, 0.66, 2.1, 0.05, 0.12, 0.03, 0, 0, -0.3));
  // Sugar-skull hood ornament.
  body.push(part(unitSphere, CREAM, 0, 1.02, 1.72, 0.11, 0.1, 0.11));
  body.push(part(unitSphere, PLUM, -0.045, 1.05, 1.82, 0.028));
  body.push(part(unitSphere, PLUM, 0.045, 1.05, 1.82, 0.028));
  body.push(part(unitBox, PLUM, 0, 0.97, 1.83, 0.08, 0.02, 0.02));
  body.push(part(unitCone, PLUM, 0, 1.12, 1.7, 0.035, 0.08, 0.035, 0, 0, 0.4));
  // Cempasuchil garland around the roof line.
  for (let i = 0; i < 16; i++) {
    const t = i / 16, a = t * Math.PI * 2;
    const x = Math.cos(a) * 0.86, z = Math.sin(a) * 1.62;
    const pom = part(pomGeo, i % 4 === 1 ? '#ffc852' : '#f29821', x, 1.42, z, 0.13);
    body.push(pom);
  }
  // Papel picado fringe under the garland.
  const FRINGE = ['#e83c78', '#813f8b', '#46b5a4', '#f29821'];
  for (let i = 0; i < 12; i++) {
    const t = i / 12, a = t * Math.PI * 2 + 0.26;
    body.push(part(unitCone, FRINGE[i % FRINGE.length], Math.cos(a) * 0.88, 1.3, Math.sin(a) * 1.66, 0.05, 0.16, 0.05, Math.PI));
  }
  // Roof sign block (lettering mesh is separate so it can carry its texture).
  body.push(part(unitBox, CREAM, 0, 1.6, -0.12, 0.68, 0.24, 0.22));
  body.push(part(unitBox, GOLD_DEEP, 0, 1.74, -0.12, 0.72, 0.05, 0.26));
  for (const side of [-1, 1]) body.push(part(pomGeo, '#ffc852', side * 0.36, 1.78, -0.12, 0.09));

  /* ---- glass ---- */
  const glass: T.BufferGeometry[] = [
    part(unitBox, null, 0, 1.22, 0.72, 1.38, 0.58, 0.05, 0.44),
    part(unitBox, null, 0, 1.26, -0.98, 1.3, 0.5, 0.05, -0.4),
  ];
  for (const side of [-1, 1]) {
    glass.push(part(unitBox, null, side * 0.79, 1.18, 0.22, 0.05, 0.36, 0.78));
    glass.push(part(unitBox, null, side * 0.77, 1.16, -0.62, 0.05, 0.34, 0.6));
  }

  /* ---- unlit lamps: headlights, taillights, cabin glow ---- */
  const lamps: T.BufferGeometry[] = [
    part(unitCylinder, '#ffe9b0', -0.55, 0.82, 2.02, 0.11, 0.05, 0.11, Math.PI / 2),
    part(unitCylinder, '#ffe9b0', 0.55, 0.82, 2.02, 0.11, 0.05, 0.11, Math.PI / 2),
    part(unitBox, '#ff5a48', -0.58, 0.9, -2.04, 0.16, 0.12, 0.05),
    part(unitBox, '#ff5a48', 0.58, 0.9, -2.04, 0.16, 0.12, 0.05),
    part(unitFlame, '#ffc266', 0, 1.58, -0.12, 0.16, 0.1, 0.16),
  ];

  /* ---- wheel template (axle along X) ---- */
  const tire = new T.TorusGeometry(0.24, 0.1, 8, 18);
  const wheel: T.BufferGeometry[] = [
    part(tire, '#23211f', 0, 0, 0, 1, 1, 1, 0, Math.PI / 2),
    part(unitCylinder, SILVER, 0, 0, 0, 0.15, 0.11, 0.15, 0, 0, Math.PI / 2),
  ];
  tire.dispose();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    wheel.push(part(unitBox, '#8f959c', 0, Math.sin(a) * 0.11, Math.cos(a) * 0.11, 0.1, 0.05, 0.05));
  }

  return {
    body: mergeParts(body, 'tx2 taxi body'),
    glass: mergeParts(glass, 'tx2 taxi glass'),
    lamps: mergeParts(lamps, 'tx2 taxi lamps'),
    wheel: mergeParts(wheel, 'tx2 taxi wheel'),
    length: 4.28, width: 1.76, height: 1.55,
    wheelRadius: 0.33, wheelBase: 2.56, track: 1.52,
  };
}

/**
 * Scene-ready taxi: the merged parts as meshes plus four wheel instances and
 * the glowing TAXI roof sign. Returned materials/geometries are owned by the
 * caller (the city disposes them).
 */
export function createTaxiMeshes(): {
  root: T.Group;
  geometries: T.BufferGeometry[];
  materials: T.Material[];
} {
  const geo = createTaxiGeometry();
  const paint = new T.MeshStandardMaterial({ name: 'tx2 taxi paint', vertexColors: true, roughness: 0.36, metalness: 0.14 });
  const glass = new T.MeshStandardMaterial({ name: 'tx2 taxi glass', color: '#16242c', roughness: 0.12, metalness: 0.55 });
  const lamps = new T.MeshBasicMaterial({ name: 'tx2 taxi lamps', vertexColors: true, toneMapped: false });
  const wheelMat = new T.MeshStandardMaterial({ name: 'tx2 taxi wheels', vertexColors: true, roughness: 0.72, metalness: 0.24 });
  const root = new T.Group();
  root.name = 'tx2 stylised taxi';
  for (const [geometry, material, name] of [
    [geo.body, paint, 'tx2 taxi paint body'],
    [geo.glass, glass, 'tx2 taxi glass'],
    [geo.lamps, lamps, 'tx2 taxi lamps'],
  ] as [T.BufferGeometry, T.Material, string][]) {
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const wheels = new T.InstancedMesh(geo.wheel, wheelMat, 4);
  wheels.name = 'tx2 taxi wheels';
  wheels.instanceMatrix.setUsage(T.StaticDrawUsage);
  const matrix = new T.Matrix4();
  let wi = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      matrix.makeTranslation((sx * geo.track) / 2, geo.wheelRadius, (sz * geo.wheelBase) / 2);
      wheels.setMatrixAt(wi++, matrix);
    }
  }
  wheels.instanceMatrix.needsUpdate = true;
  wheels.castShadow = false;
  wheels.receiveShadow = true;
  root.add(wheels);
  // Glowing TAXI roof sign lettering (canvas label, warm self-glow).
  const texture = labelTexture('TAXI', { background: '#2a2029', color: '#ffe3ae', width: 512, height: 192, size: 110 });
  const signMat = new T.MeshStandardMaterial({
    name: 'tx2 taxi roof sign', map: texture, emissiveMap: texture, emissive: '#ffd9a0',
    emissiveIntensity: 0.55, roughness: 0.6,
  });
  const sign = new T.Mesh(new T.PlaneGeometry(0.6, 0.19), signMat);
  sign.name = 'tx2 taxi roof sign lettering';
  sign.position.set(0, 1.6, -0.235);
  root.add(sign);
  return {
    root,
    geometries: [geo.body, geo.glass, geo.lamps, geo.wheel, sign.geometry],
    materials: [paint, glass, lamps, wheelMat, signMat],
  };
}
