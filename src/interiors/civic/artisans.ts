// The artisan workshops: one long hall with four working bays (loom, clay, paint, carving).
// Each bay has a worker, tools, and a half-finished piece. Loaded on enter by ./index.ts.
import * as T from 'three';
import {Kit, PALETTE, transform, type CivicInterior, type Vec3} from './kit';

const ROOM = {width: 24, depth: 12, height: 5.6};
const AISLE_Z: [number, number] = [2.6, 4.0];

/** Deterministic pseudo-random numbers, so every visit builds the same workshop. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function loom(k: Kit, x: number, zf: number) {
  const wood = k.color(PALETTE.timber, 0.85);
  // Frame: two posts, a top beam and a floor beam, in the plane z = zf.
  k.box(wood, x - 1.7, 1.25, zf, 0.12, 2.5, 0.12);
  k.box(wood, x + 1.6, 1.25, zf, 0.12, 2.5, 0.12);
  k.box(wood, x, 2.45, zf, 3.5, 0.14, 0.14);
  k.box(wood, x, 0.22, zf, 3.5, 0.12, 0.14);
  k.solid(x, zf, 3.5, 0.4);
  // Warp threads hang from the top beam. The lower rows are already woven.
  const threads: T.Matrix4[] = [];
  for (let i = 0; i < 37; i++) threads.push(transform(-10.0 + i * 0.08, 1.35, zf + 0.01, 0, 0, 0, 1, 1, 1));
  k.instances(new T.CylinderGeometry(0.006, 0.006, 2.2, 4), k.color(PALETTE.cream, 0.9), threads);
  const bands = [PALETTE.indigo, PALETTE.marigold, PALETTE.rose, PALETTE.teal, PALETTE.rust];
  bands.forEach((hex, i) => {
    const width = i === bands.length - 1 ? 1.4 : 2.9;
    // Each row is woven from the left edge of the warp. The top row stops short.
    k.box(k.color(hex, 0.95), x - 1.45 + width / 2, 0.42 + i * 0.19, zf + 0.03, width, 0.17, 0.03);
  });
  // Heddle bar and the shuttle resting on the top beam.
  k.box(wood, x, 1.82, zf + 0.04, 3.2, 0.05, 0.05);
  k.box(k.color(PALETTE.marigold, 0.7), x + 0.5, 2.55, zf + 0.08, 0.32, 0.07, 0.07);
  k.mark('loom');
}

function potterWheel(k: Kit, x: number, z: number) {
  const clay = k.color('#8a5a3c', 0.95);
  k.cylinder(clay, x, 0.25, z, 0.24, 0.3, 0.5, [0, 0, 0], 14);
  k.cylinder(clay, x, 0.56, z, 0.45, 0.46, 0.08, [0, 0, 0], 20);
  // A vessel half thrown on the wheel: a tall wet cylinder with a pinched top.
  k.cylinder(k.color('#9c6a45', 0.8), x, 0.82, z, 0.09, 0.2, 0.36, [0, 0, 0], 14);
  k.solid(x, z, 0.9, 0.9);
  k.mark('potter-wheel');
}

function kiln(k: Kit, x: number, z: number) {
  const brick = k.color('#8f4d2e', 0.95);
  k.sphere(brick, x, 0.0, z, 0.95, 0.85, 12);
  // The firing mouth faces into the room, toward the aisle.
  k.box(k.glow('#ff7a2a', 1.6), x, 0.35, z + 0.92, 0.42, 0.34, 0.06);
  k.solid(x, z, 1.9, 1.9);
  k.mark('kiln');
}

function paintBay(k: Kit) {
  const wood = k.color(PALETTE.timber, 0.85);
  k.table(3.4, -2.8, 3.8, 1.0, 0.92);
  k.mark('paint-table');
  // Paint pots on the table, in rows of matching colour.
  const pots: Array<[string, Vec3[]]> = [
    [PALETTE.rose, [[2.0, 0.99, -3.0], [2.5, 0.99, -3.0]]],
    [PALETTE.teal, [[2.0, 0.99, -2.6], [2.5, 0.99, -2.6]]],
    [PALETTE.marigold, [[3.0, 0.99, -3.0], [3.5, 0.99, -3.0]]],
    [PALETTE.indigo, [[3.0, 0.99, -2.6], [3.5, 0.99, -2.6]]],
  ];
  for (const [hex, points] of pots) {
    k.instances(new T.CylinderGeometry(0.07, 0.07, 0.09, 10), k.color(hex, 0.7), points.map(([px, py, pz]) => transform(px, py + 0.045, pz, 0, 0, 0, 1, 1, 1)));
  }
  // A brush jar, with brushes standing upright in it.
  k.cylinder(k.color(PALETTE.cream, 0.8), 4.4, 1.0, -2.8, 0.09, 0.09, 0.14, [0, 0, 0], 10);
  const brushes: T.Matrix4[] = [];
  for (let i = 0; i < 5; i++) brushes.push(transform(4.36 + i * 0.03, 1.2, -2.8 + (i % 2) * 0.03, 0.12 * (i - 2), 0, 0, 1, 1, 1));
  k.instances(new T.CylinderGeometry(0.012, 0.012, 0.32, 5), k.color('#d8b07a', 0.9), brushes);
  // Easel with a half-painted canvas. The first band is done, the second is not.
  k.box(wood, 6.0, 0.9, -4.6, 0.08, 1.8, 0.08);
  k.box(wood, 6.0 - 0.5, 0.05, -4.2, 0.08, 0.1, 0.8, [0.1, 0, 0]);
  k.box(wood, 6.0 + 0.5, 0.05, -4.2, 0.08, 0.1, 0.8, [-0.1, 0, 0]);
  k.plane(k.color(PALETTE.paper, 0.9), 6.0, 1.5, -4.52, 1.2, 1.5);
  k.plane(k.color(PALETTE.marigold, 0.8), 6.0, 1.95, -4.5, 0.9, 0.28);
  k.plane(k.color(PALETTE.teal, 0.8), 6.0, 1.6, -4.5, 0.5, 0.28);
  k.mark('easel');
  // Papel picado drying on a cord, across the bay.
  k.cylinder(k.color(PALETTE.cream, 0.9), 3.4, 3.4, -0.9, 0.012, 0.012, 5.0, [0, 0, Math.PI / 2], 4);
  [PALETTE.rose, PALETTE.marigold, PALETTE.teal, PALETTE.cream].forEach((hex, i) => {
    k.sway(k.color(hex, 0.95, T.DoubleSide), 1.2 + i * 1.4, 3.4, -0.9, 0.8, 0.9, 0.06, i * 1.1);
  });
  k.mark('papel-picado');
}

function carvingBay(k: Kit) {
  const wood = k.color(PALETTE.timber, 0.85);
  const pale = k.color('#c28a4f', 0.85);
  k.table(10.0, -3.2, 2.4, 0.8, 0.95);
  // A half-carved alebrije: body and head roughed out, one wing and one leg still in the block.
  k.box(pale, 9.8, 1.13, -3.2, 0.9, 0.3, 0.32);
  k.sphere(pale, 10.4, 1.3, -3.2, 0.16, 1.0, 8);
  k.box(pale, 9.2, 1.33, -3.2, 0.1, 0.06, 0.18, [0, 0, 0.5]);
  k.box(pale, 9.5, 1.04, -3.04, 0.12, 0.2, 0.1);
  k.mark('half-carved-alebrije');
  // Blocks and offcuts on the floor.
  k.box(pale, 7.8, 0.2, -4.8, 0.9, 0.4, 0.6);
  k.box(pale, 7.9, 0.6, -4.8, 0.6, 0.4, 0.5, [0, 0.4, 0]);
  k.box(k.color('#a06c3a', 0.85), 11.0, 0.2, -4.9, 0.7, 0.4, 0.5);
  // Chisels stand in a rack on the side wall.
  k.box(wood, 11.8, 1.5, -1.2, 0.04, 0.8, 1.6);
  const chisels: T.Matrix4[] = [];
  for (let i = 0; i < 6; i++) chisels.push(transform(11.7, 1.25 + (i % 2) * 0.1, -1.9 + i * 0.26, 0, 0, 0, 1, 1, 1));
  k.instances(new T.CylinderGeometry(0.02, 0.02, 0.5, 6), k.color(PALETTE.iron, 0.5), chisels);
  // Wood shavings on the floor around the bench.
  const rng = seeded(41);
  const shavings: T.Matrix4[] = [];
  for (let i = 0; i < 46; i++) {
    const x = 8.6 + rng() * 2.8, z = -4.4 + rng() * 2.2;
    shavings.push(transform(x, 0.012, z, 0, rng() * 3.14, 0.1, 0.22, 0.02, 0.07));
  }
  k.instances(new T.BoxGeometry(1, 1, 1), k.color('#e0b77e', 0.9), shavings);
  // Carver standing with a mallet raised, and the mallet on the bench.
  k.figure(10.0, -1.7, {facing: Math.PI, shirt: '#3e5f97', trousers: '#3a332c', skin: 3, hair: 2, armsForward: true});
  k.box(wood, 10.35, 1.25, -2.5, 0.05, 0.6, 0.05, [0.5, 0, 0]);
  k.box(k.color(PALETTE.iron, 0.6), 10.3, 1.52, -2.55, 0.14, 0.1, 0.1);
  k.mark('carving-bench');
  k.mark('wood-block');
  k.mark('chisel');
}

function paintersAtWork(k: Kit) {
  // A painter at the easel, a painter at the table with a brush in hand.
  k.figure(6.0, -3.4, {facing: Math.PI, shirt: '#b5552c', trousers: '#2e3f5c', skin: 1, hair: 0, armsForward: true});
  k.chair(3.4, -1.6, Math.PI);
  k.figure(3.4, -1.6, {pose: 'sit', facing: Math.PI, shirt: '#2f6d6b', trousers: '#3b3340', skin: 2, hair: 1});
  k.mark('painter');
}

export function build(): CivicInterior {
  const k = new Kit(4, 'civic:artisans');
  k.shell({
    width: ROOM.width, depth: ROOM.depth, height: ROOM.height,
    door: {x: 0, width: 3.2}, floor: PALETTE.floor, wall: '#e6cc9c', wainscot: '#7a3f2a', beam: '#5a3520',
  });

  // Bay 1: loom and weaver. The weaver sits on a chair facing the frame.
  loom(k, -8.5, -4.0);
  k.chair(-8.5, -2.6, Math.PI);
  k.figure(-8.5, -2.6, {pose: 'sit', facing: Math.PI, shirt: '#8e3b2e', trousers: '#2b2a2d', skin: 1, hair: 1});
  k.sway(k.color(PALETTE.rose, 0.95, T.DoubleSide), -9.4, 3.4, -1.3, 1.1, 0.7, 0.05, 0.2);
  k.sway(k.color(PALETTE.teal, 0.95, T.DoubleSide), -7.7, 3.4, -1.3, 1.1, 0.7, 0.05, 1.5);
  // Skeins of yarn on pegs on the side wall, facing into the room.
  const skeins = [PALETTE.indigo, PALETTE.marigold, PALETTE.rose, PALETTE.teal];
  skeins.forEach((hex, i) => k.torus(k.color(hex, 0.95), -11.7, 1.6 + i * 0.22, -1.0 - i * 0.15, 0.1, 0.03, Math.PI * 2, [0, Math.PI / 2, 0], 14));
  k.mark('yarn-skein');

  // Bay 2: potter's wheel, kiln, and drying shelves on the back wall.
  potterWheel(k, -3.2, -3.0);
  k.figure(-3.2, -1.8, {facing: Math.PI, shirt: '#c9893b', trousers: '#3d3a46', skin: 3, hair: 0, armsForward: true});
  kiln(k, -0.9, -4.6);
  const shelfZ = -5.7;
  [1.2, 2.0, 2.8].forEach(y => k.shelf(-2.8, y, shelfZ, 3.6, 0.4));
  const pots: T.Matrix4[] = [];
  [1.2, 2.0, 2.8].forEach((y, row) => {
    for (let i = 0; i < 5; i++) pots.push(transform(-4.4 + i * 0.75, y + 0.16, shelfZ, 0, 0, 0, 1, 0.9 + (i + row) % 3 * 0.12, 1));
  });
  k.instances(new T.SphereGeometry(0.15, 10, 8), k.color(PALETTE.clay, 0.9), pots);
  k.mark('clay-pots');
  // A sack of clay and a lump on the floor.
  k.box(k.color('#a3785a', 0.95), -4.6, 0.2, -1.2, 0.6, 0.4, 0.45, [0, 0.2, 0]);
  k.sphere(k.color('#a3785a', 0.95), -4.9, 0.14, -0.6, 0.16, 0.7, 10);
  k.mark('clay');

  // Bay 3: painting table, painters, easel, and drying papel picado.
  paintBay(k);
  paintersAtWork(k);

  // Bay 4: carving bench, half-carved piece, and a carver at work.
  carvingBay(k);

  // Lamps: one warm pendant light over each bay.
  for (const [x, z] of [[-8.5, -3.5], [-3.2, -3.4], [3.4, -3.4], [10.0, -3.4]] as Array<[number, number]>) {
    k.cylinder(k.color(PALETTE.iron, 0.6), x, 4.95, z, 0.01, 0.01, 0.7, [0, 0, 0], 4);
    k.sphere(k.glow(PALETTE.warm, 1.5), x, 4.6, z, 0.2, 0.9, 12);
  }
  k.light(-8.5, 4.3, -3.5, PALETTE.warm, 10, 9, 0.03);
  k.light(-3.2, 4.3, -3.4, PALETTE.warm, 10, 9, 0.03);
  k.light(3.4, 4.3, -3.4, PALETTE.warm, 10, 9, 0.03);
  k.light(10.0, 4.3, -3.4, PALETTE.warm, 10, 9, 0.03);
  k.mark('warm-lamp');

  return k.finish({
    id: 'artisans',
    entry: {x: 0, z: ROOM.depth / 2 - 1.2},
    room: ROOM,
    aisles: [[-10.6, 10.6, AISLE_Z[0], AISLE_Z[1]], [-1.6, 1.6, AISLE_Z[1], ROOM.depth / 2 - 0.6]],
  });
}
