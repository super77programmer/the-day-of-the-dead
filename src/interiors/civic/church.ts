// The church of the civic quarter: a long nave of pews, a raised chancel with an altar, stained
// glass on both sides, marigold garlands and candles. Loaded on enter by ./index.ts.
import * as T from 'three';
import {Kit, PALETTE, transform, type CivicInterior, type Vec3} from './kit';

const ROOM = {width: 12, depth: 26, height: 9};
const CHANCEL_Z = -10.2;
const ALTAR_Z = -11.2;

function pew(k: Kit, x: number, z: number) {
  const wood = k.color('#6b4129', 0.85);
  k.box(wood, x, 0.45, z, 3.4, 0.07, 0.5);
  k.box(wood, x, 0.9, z + 0.22, 3.4, 0.45, 0.06);
  k.box(wood, x - 1.72, 0.22, z, 0.06, 0.44, 0.5);
  k.box(wood, x + 1.72, 0.22, z, 0.06, 0.44, 0.5);
  k.box(k.color('#4f2f1c', 0.9), x, 0.14, z - 0.42, 3.4, 0.28, 0.08);
  k.solid(x, z, 3.4, 0.5);
}

function stainedWindow(k: Kit, x: number, z: number, hex: string) {
  const glass = k.glow(hex, 0.9);
  const lead = k.color(PALETTE.iron, 0.6);
  const leadX = x + (x < 0 ? 0.03 : -0.03);
  k.box(glass, x, 4.9, z, 0.04, 3.0, 1.0);
  // Lead cames divide the panel into a cross and a quartered pattern.
  k.box(lead, leadX, 4.9, z, 0.02, 3.0, 0.03);
  k.box(lead, leadX, 4.9, z, 0.02, 0.03, 1.0);
  k.box(lead, leadX, 5.9, z, 0.02, 0.03, 1.0);
  k.box(lead, leadX, 3.9, z, 0.02, 0.03, 1.0);
  k.mark('stained-glass');
}

export function build(): CivicInterior {
  const k = new Kit(4, 'civic:church');
  k.shell({
    width: ROOM.width, depth: ROOM.depth, height: ROOM.height,
    door: {x: 0, width: 2.6}, floor: '#b59a7e', wall: '#efe0c4', wainscot: '#6a4530', beam: '#3f2a1c', doorTop: 4.4,
  });

  // Chancel: a raised platform, the altar with its cloth and cross, and the tabernacle.
  k.box(k.color(PALETTE.stone, 0.95), 0, 0.15, CHANCEL_Z, 6.0, 0.3, 4.0);
  k.solid(0, CHANCEL_Z, 6.0, 4.0);
  k.mark('chancel');
  k.box(k.color('#8c7a6a', 0.95), 0, 0.75, ALTAR_Z, 2.6, 0.9, 0.9);
  k.solid(0, ALTAR_Z, 2.6, 0.9);
  k.box(k.color('#f4ead7', 0.9), 0, 0.75, ALTAR_Z + 0.46, 2.7, 0.92, 0.04);
  k.box(k.color(PALETTE.brass, 0.4), 0, 0.22, ALTAR_Z + 0.5, 2.7, 0.06, 0.03);
  k.mark('altar');
  k.box(k.color(PALETTE.brass, 0.4), 0, 1.5, ALTAR_Z - 0.2, 0.5, 0.6, 0.4);
  k.box(k.color(PALETTE.marigold, 0.6), 0, 1.5, ALTAR_Z - 0.0, 0.3, 0.3, 0.02);
  k.mark('tabernacle');
  k.box(k.color(PALETTE.brass, 0.4), 0, 2.2, ALTAR_Z - 0.25, 0.08, 0.7, 0.06);
  k.box(k.color(PALETTE.brass, 0.4), 0, 2.3, ALTAR_Z - 0.25, 0.45, 0.08, 0.06);
  // Six altar candles and the flowers at each end of the altar.
  const altarCandles: Vec3[] = [[-1.1, 1.2, ALTAR_Z + 0.2], [-0.7, 1.2, ALTAR_Z + 0.2], [-0.35, 1.2, ALTAR_Z + 0.2], [0.35, 1.2, ALTAR_Z + 0.2], [0.7, 1.2, ALTAR_Z + 0.2], [1.1, 1.2, ALTAR_Z + 0.2]];
  k.candles(altarCandles, 0.3, 0.028);
  k.flowers([[-1.25, 1.35, ALTAR_Z + 0.1], [-1.2, 1.4, ALTAR_Z - 0.1], [1.25, 1.35, ALTAR_Z + 0.1], [1.2, 1.4, ALTAR_Z - 0.1]], 0.09);
  k.mark('candle');

  // The priest, standing on the chancel floor facing the nave.
  k.figure(0, -9.6, {facing: 0, base: 0.3, shirt: '#f4ead7', trousers: '#2a2530', skin: 2, hair: 2, armsForward: true});

  // Pews on both sides of the central aisle, in rows that stop short of the entry.
  for (let i = 0; i < 14; i++) {
    const z = -7.5 + i * 1.25;
    pew(k, -3.6, z);
    pew(k, 3.6, z);
  }
  k.mark('pew');
  // Worshippers in the pews, sitting and facing the altar.
  const seated: Array<[number, number, string, number]> = [
    [-4.2, -3.25, '#3e5f97', 0], [-2.9, -3.25, '#8e3b2e', 2], [4.4, -0.75, '#c8476d', 1], [2.9, -0.75, '#2f6d6b', 3],
    [-4.2, 4.25, '#e0a43a', 2], [4.1, 6.75, '#5e7a3f', 0],
  ];
  for (const [x, z, shirt, skin] of seated) k.figure(x, z, {pose: 'sit', facing: Math.PI, shirt, trousers: '#2b2a2d', skin, hair: skin % 3});

  // Side windows: a glowing panel with leading in each side wall.
  const colours = ['#b3284a', '#2d5fa8', '#e0a02a', '#4b9a5a'];
  [-6, -1.5, 3, 7.5].forEach((z, i) => {
    stainedWindow(k, -5.94, z, colours[i]);
    stainedWindow(k, 5.94, z, colours[(i + 2) % 4]);
  });

  // Pillars along the nave, each with a transverse beam under the ceiling.
  k.pillars([-7.5, -3.0, 1.5, 6.0, 10.5].flatMap(z => [[-5.6, 0, z], [5.6, 0, z]] as Vec3[]), 0.3, 8.4, PALETTE.limewash);
  for (const z of [-7.5, -3.0, 1.5, 6.0, 10.5]) k.box(k.color(PALETTE.limewash, 0.9), 0, 8.6, z, 11.5, 0.4, 0.4);

  // Flower table beside the chancel, where a woman arranges marigolds.
  const wood = k.color(PALETTE.timber, 0.85);
  k.table(-4.6, -10.6, 1.2, 0.8, 0.9, 0, wood);
  k.cylinder(k.color('#d0a24b', 0.5), -4.6, 1.04, -10.6, 0.14, 0.12, 0.2, [0, 0, 0], 12);
  const arrangement: Vec3[] = [];
  for (let i = 0; i < 12; i++) arrangement.push([-4.6 + Math.cos(i * 0.9) * 0.22, 1.18 + (i % 3) * 0.08, -10.6 + Math.sin(i * 0.9) * 0.15]);
  k.flowers(arrangement, 0.08);
  k.figure(-4.6, -9.2, {facing: Math.PI, shirt: '#b5552c', trousers: '#2e3f5c', skin: 3, hair: 1, armsForward: true});
  k.mark('flower-arrangement');

  // Candle stand on the other side of the chancel, with a candle lighter.
  k.cylinder(k.color(PALETTE.iron, 0.5), 4.6, 0.55, -10.6, 0.03, 0.03, 1.1, [0, 0, 0], 6);
  k.cylinder(k.color(PALETTE.iron, 0.5), 4.6, 0.06, -10.6, 0.25, 0.25, 0.04, [0, 0, 0], 12);
  const standCandles: Vec3[] = [];
  for (let i = 0; i < 6; i++) standCandles.push([4.6 + Math.cos(i) * 0.16, 1.1, -10.6 + Math.sin(i) * 0.16]);
  k.candles(standCandles, 0.22, 0.026);
  k.figure(4.6, -9.2, {facing: Math.PI, shirt: '#2f4a7a', trousers: '#2b2a2d', skin: 0, hair: 0, armsForward: true});
  k.mark('candle-stand');

  // The sexton sweeps near the door, with the broom angled toward the floor.
  k.figure(-3.2, 10.6, {facing: Math.PI, shirt: '#4b6e4e', trousers: '#3b3340', skin: 1, hair: 1, armsForward: true});
  // The broom starts in the sexton's hands and runs down to the floor in front of him.
  const from: Vec3 = [-3.2, 1.26, 10.05], to: Vec3 = [-3.2, 0.05, 9.1];
  const dy = to[1] - from[1], dz = to[2] - from[2];
  k.cylinder(k.color('#b98c57', 0.9), -3.2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2, 0.02, 0.02, Math.hypot(dy, dz), [Math.atan2(dz, dy), 0, 0], 6);
  k.box(k.color('#c9a26a', 0.95), -3.2, 0.05, 9.0, 0.42, 0.08, 0.1);
  k.mark('sexton-broom');

  // A bell rope hangs from the nave ceiling, clear of the aisle.
  k.cylinder(k.color('#7a4a2e', 0.8), -2.6, 5.2, 12.2, 0.02, 0.02, 6.4, [0, 0, 0], 6);
  k.sphere(k.color(PALETTE.rose, 0.8), -2.6, 2.0, 12.2, 0.09);
  k.mark('bell-rope');

  // Warm candles over the nave, on lamps hung from the beams.
  for (const z of [1.5, 9.0]) {
    k.cylinder(k.color(PALETTE.iron, 0.6), 0, 8.1, z, 0.01, 0.01, 1.8, [0, 0, 0], 4);
    k.lamp(0, 7.2, z, 0.14);
  }
  k.light(0, 4.5, ALTAR_Z + 0.8, PALETTE.warm, 10, 9, 0.04);
  k.light(0, 6.6, 1.5, PALETTE.warm, 8, 9, 0.03);
  k.light(0, 6.6, 9.0, PALETTE.warm, 6, 9, 0.03);

  // Papel picado and marigold garlands: one garland above the altar, one along the nave.
  ['#c8476d', '#2f8b89', '#f2a524'].forEach((hex, i) => {
    k.sway(k.color(hex, 0.95, T.DoubleSide), -2.4 + i * 2.4, 7.5, 4.5, 1.3, 0.8, 0.05, i * 0.9);
  });
  k.mark('papel-picado');
  k.garland(-2.8, 2.8, 4.8, ALTAR_Z + 0.6, 0.5, 30);
  k.garland(-5.7, 5.7, 7.9, 1.5, 0.7, 40);
  k.mark('marigold-garland');

  return k.finish({
    id: 'church',
    entry: {x: 0, z: ROOM.depth / 2 - 1.2},
    room: ROOM,
    // The aisle ends at the chancel step, which is solid.
    aisles: [[-1.5, 1.5, -8.2, 12.4]],
  });
}
