// The musicians' hall: a stage with a band at rehearsal, a drum kit, guitars and a violin on stands,
// a luthier restringing a guitar at the side bench, and rows of audience chairs. Loaded on enter
// by ./index.ts.
import * as T from 'three';
import {Kit, PALETTE, transform, type CivicInterior} from './kit';

const ROOM = {width: 16, depth: 12, height: 5.4};
const STAGE = {x: 0, z: -4.8, width: 9, depth: 2.4, height: 0.5};

function guitar(k: Kit, x: number, y: number, z: number, body: string, tilt = 0) {
  const shell = k.color(body, 0.75);
  const neck = k.color(PALETTE.timber, 0.8);
  k.sphere(shell, x, y, z, 0.2, 0.72, 10);
  k.sphere(shell, x, y + 0.24, z, 0.16, 0.72, 10);
  k.box(neck, x, y + 0.64, z, 0.07, 0.6, 0.03, [tilt, 0, 0]);
  k.box(neck, x, y + 0.98, z, 0.1, 0.14, 0.03, [tilt, 0, 0]);
  k.mark('guitar');
}

function musicStand(k: Kit, x: number, z: number) {
  k.cylinder(k.color(PALETTE.iron, 0.5), x, 0.5 + 0.5, z, 0.018, 0.018, 1.0, [0, 0, 0], 6);
  k.plane(k.color(PALETTE.paper, 0.95, T.DoubleSide), x, 1.25, z + 0.03, 0.45, 0.34, [-0.25, 0, 0]);
  k.mark('music-stand');
}

export function build(): CivicInterior {
  const k = new Kit(4, 'civic:musicians-hall');
  k.shell({
    width: ROOM.width, depth: ROOM.depth, height: ROOM.height,
    door: {x: 0, width: 3.2}, floor: '#9d7452', wall: '#f1e0c0', wainscot: '#2f4a7a', beam: '#3f2a1c',
  });

  // Stage, with a painted backdrop and acoustic slats on the front wall.
  const wood = k.color(PALETTE.timber, 0.85);
  k.box(wood, STAGE.x, STAGE.height / 2, STAGE.z, STAGE.width, STAGE.height, STAGE.depth);
  k.solid(STAGE.x, STAGE.z, STAGE.width, STAGE.depth);
  k.mark('stage');
  k.plane(k.color(PALETTE.indigo, 0.95), -2.6, 2.6, -5.97, 4.0, 2.6);
  k.plane(k.color(PALETTE.marigold, 0.95), 1.4, 2.6, -5.96, 3.0, 2.6);
  k.plane(k.color(PALETTE.teal, 0.95), 4.6, 2.6, -5.96, 1.9, 2.6);
  const slats: T.Matrix4[] = [];
  for (let x = -7.2; x <= -2.0; x += 0.34) slats.push(transform(x, 2.2, 5.9, 0, 0, 0, 1, 1, 1));
  for (let x = 2.0; x <= 7.2; x += 0.34) slats.push(transform(x, 2.2, 5.9, 0, 0, 0, 1, 1, 1));
  k.instances(new T.BoxGeometry(0.12, 2.3, 0.05), k.color('#b98a5a', 0.85), slats);

  // The band: guitarist and violinist seated, singer standing, drummer behind the kit.
  k.chair(-2.6, -4.9, 0, wood, STAGE.height);
  k.figure(-2.6, -4.9, {pose: 'sit', facing: 0, base: STAGE.height, shirt: '#8e3b2e', trousers: '#2b2a2d', skin: 1, hair: 0, armsForward: true});
  guitar(k, -2.6, STAGE.height + 0.55, -4.45, PALETTE.marigold, 0.5);

  k.chair(1.8, -4.9, 0, wood, STAGE.height);
  k.figure(1.8, -4.9, {pose: 'sit', facing: 0, base: STAGE.height, shirt: '#2f6d6b', trousers: '#3b3340', skin: 2, hair: 1, armsForward: true});
  k.sphere(k.color(PALETTE.ochre, 0.7), 1.8, STAGE.height + 0.9, -4.5, 0.11, 0.3, 10);
  k.box(k.color('#2a1d17', 0.7), 1.8, STAGE.height + 1.2, -4.5, 0.03, 0.42, 0.03, [0.2, 0, 0]);
  k.box(k.color('#d8c49a', 0.8), 1.9, STAGE.height + 0.95, -4.75, 0.02, 0.02, 0.9, [0, -0.6, 0]);
  k.mark('violin');

  k.chair(3.4, -5.5, 0, wood, STAGE.height);
  k.figure(3.4, -5.5, {pose: 'sit', facing: 0, base: STAGE.height, shirt: '#c8476d', trousers: '#2b2a2d', skin: 3, hair: 2, armsForward: true});
  const drum = k.color(PALETTE.indigo, 0.7), shell = k.color(PALETTE.paper, 0.8), metal = k.color(PALETTE.brass, 0.35);
  k.cylinder(drum, 3.4, STAGE.height + 0.42, -4.55, 0.32, 0.32, 0.4, [Math.PI / 2, 0, 0], 16);
  k.cylinder(shell, 3.4, STAGE.height + 0.42, -4.33, 0.3, 0.3, 0.02, [Math.PI / 2, 0, 0], 16);
  k.cylinder(drum, 2.7, STAGE.height + 0.52, -4.5, 0.14, 0.14, 0.14, [0, 0, 0], 12);
  k.cylinder(drum, 4.1, STAGE.height + 0.56, -4.5, 0.16, 0.16, 0.16, [0, 0, 0], 12);
  k.cylinder(metal, 2.5, STAGE.height + 0.8, -5.2, 0.24, 0.24, 0.02, [0, 0, 0], 16);
  k.cylinder(k.color(PALETTE.iron, 0.5), 2.5, STAGE.height + 0.5, -5.2, 0.02, 0.02, 0.6, [0, 0, 0], 6);
  k.solid(3.4, -4.5, 1.9, 1.0);
  k.mark('drum-kit');

  k.figure(-0.1, -4.4, {facing: 0, base: STAGE.height, shirt: '#f4ead7', trousers: '#2e3f5c', skin: 0, hair: 1, armsForward: false});
  k.cylinder(k.color(PALETTE.iron, 0.5), 0.3, STAGE.height + 0.7, -4.0, 0.015, 0.015, 1.4, [0, 0, 0], 6);
  k.sphere(k.color(PALETTE.iron, 0.4), 0.3, STAGE.height + 1.42, -4.0, 0.05);
  k.mark('singer-microphone');

  // Music stands along the front of the stage.
  [-3.6, -1.4, 1.2, 3.2].forEach(x => musicStand(k, x, -3.9));

  // Guitars on stands at the corners of the stage, and a trumpet on the back wall.
  guitar(k, -4.1, STAGE.height + 0.02, -5.6, PALETTE.rose, -0.1);
  guitar(k, 4.1, STAGE.height + 0.02, -5.6, PALETTE.teal, 0.1);
  k.torus(k.color(PALETTE.brass, 0.3), 6.8, 2.6, -5.94, 0.2, 0.03, Math.PI * 2, [0, 0, 0], 16);
  k.cylinder(k.color(PALETTE.brass, 0.3), 6.8 + 0.23, 2.6, -5.93, 0.04, 0.12, 0.12, [0, 0, Math.PI / 2], 10);
  k.mark('trumpet');

  // Audience: chairs in four rows on each side of the aisle, with listeners in some of them.
  const rows = [-1.8, -0.2, 1.4, 3.0];
  for (const z of rows) {
    for (const x of [-4.4, -3.3, -2.2, 2.2, 3.3, 4.4]) k.chair(x, z, Math.PI);
  }
  k.figure(-3.3, -0.2, {pose: 'sit', facing: Math.PI, shirt: '#3e5f97', trousers: '#3a332c', skin: 0, hair: 2});
  k.figure(3.3, 1.4, {pose: 'sit', facing: Math.PI, shirt: '#e0a43a', trousers: '#2a2f3c', skin: 2, hair: 1});
  k.figure(-4.4, 3.0, {pose: 'sit', facing: Math.PI, shirt: '#5e7a3f', trousers: '#2b2a2d', skin: 3, hair: 0});
  k.figure(4.4, -1.8, {pose: 'sit', facing: Math.PI, shirt: '#8e3b2e', trousers: '#4a3b2c', skin: 1, hair: 1});
  k.mark('audience-chairs');

  // Repair bench at the left side wall: a guitar being restrung, with its spool of strings.
  k.table(-6.4, 0.4, 0.8, 1.8, 0.95, 0, wood);
  guitar(k, -6.4, 1.1, 0.4, PALETTE.ochre, 0);
  k.cylinder(k.color('#d8c49a', 0.8), -6.4, 1.02, -0.3, 0.07, 0.07, 0.06, [0, 0, 0], 10);
  k.figure(-5.4, 0.4, {facing: -Math.PI / 2, shirt: '#2f4a7a', trousers: '#3d3a46', skin: 1, hair: 2, armsForward: true});
  k.mark('repair-bench');

  // Framed posters on the side walls.
  k.frame(-7.95, 2.9, -2.8, 1.2, 1.5, k.color(PALETTE.rose, 0.9), Math.PI / 2);
  k.frame(7.95, 2.9, -2.8, 1.2, 1.5, k.color(PALETTE.teal, 0.9), -Math.PI / 2);
  k.frame(-7.95, 2.9, 2.2, 1.2, 1.5, k.color(PALETTE.marigold, 0.9), Math.PI / 2);
  k.mark('poster');

  // Lights: two pendant lamps over the audience, and a spot over the stage.
  for (const x of [-3.3, 3.3]) {
    k.cylinder(k.color(PALETTE.iron, 0.6), x, 4.8, 0.2, 0.01, 0.01, 0.6, [0, 0, 0], 4);
    k.sphere(k.glow(PALETTE.warm, 1.5), x, 4.5, 0.2, 0.18, 0.9, 10);
  }
  k.light(-3.3, 4.2, 0.2, PALETTE.warm, 6, 8, 0.03);
  k.light(3.3, 4.2, 0.2, PALETTE.warm, 6, 8, 0.03);
  k.light(0, 4.2, -4.6, PALETTE.warm, 9, 8, 0.05);
  k.light(-6.4, 3.9, 0.4, PALETTE.warm, 4, 6, 0.02);

  return k.finish({
    id: 'musicians-hall',
    entry: {x: 0, z: ROOM.depth / 2 - 1.2},
    room: ROOM,
    aisles: [[-1.5, 1.5, -3.5, 5.6], [-7.4, 7.4, 4.3, 5.6]],
  });
}
