// The covered plaza hall: a stone arcade around a well, with market stalls, vendors, benches
// and papel picado. Built from original geometry; loaded on enter by ./index.ts.
import * as T from 'three';
import {Kit, PALETTE, type CivicInterior, type Vec3} from './kit';

const ROOM = {width: 18, depth: 12, height: 6.2};

function stall(k: Kit, x: number, z: number, canopyHex: string[]) {
  const wood = k.color(PALETTE.timber, 0.85);
  k.table(x, z, 1.1, 1.8, 0.95, 0, wood);
  k.mark('stall');
  // Four poles carry a striped cloth canopy.
  for (const [dx, dz] of [[-0.62, -0.92], [0.62, -0.92], [-0.62, 0.92], [0.62, 0.92]]) {
    k.cylinder(wood, x + dx, 1.3, z + dz, 0.03, 0.03, 2.6, [0, 0, 0], 6);
  }
  canopyHex.forEach((hex, i) => {
    const zc = z - 0.85 + i * (1.7 / canopyHex.length) + 0.17;
    k.box(k.color(hex, 0.95), x, 2.62, zc, 1.5, 0.05, 1.7 / canopyHex.length);
  });
  // Goods: a basket of marigolds, bread, clay jars.
  k.cylinder(k.color('#b8864d', 0.9), x, 1.04, z - 0.45, 0.18, 0.14, 0.22, [0, 0, 0], 12);
  const ring: Vec3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ring.push([x + Math.cos(a) * 0.16, 1.2, z - 0.45 + Math.sin(a) * 0.16]);
  }
  k.flowers(ring, 0.07);
  for (let i = 0; i < 3; i++) k.sphere(k.color('#c98a3e', 0.9), x + 0.12, 1.06, z + 0.25 + i * 0.2, 0.12, 0.6);
  for (let i = 0; i < 2; i++) k.cylinder(k.color(PALETTE.clay, 0.95), x - 0.1, 1.2, z + 0.62 + i * 0.36, 0.12, 0.1, 0.3, [0, 0, 0], 10);
}

/** A half-woven basket: an open coil with a gap in its rim, still on the vendor's table. */
function halfWovenBasket(k: Kit, x: number, seatY: number, z: number) {
  const reed = k.color('#d9b77a', 0.9);
  k.cylinder(reed, x, seatY + 0.1, z, 0.2, 0.15, 0.2, [0, 0, 0], 14);
  k.torus(reed, x, seatY + 0.22, z, 0.19, 0.022, Math.PI * 1.45, [Math.PI / 2, 0, 0.4], 18);
  k.mark('half-woven-basket');
}

function lantern(k: Kit, x: number, y: number, z: number) {
  k.cylinder(k.color(PALETTE.iron, 0.6), x, (y + 6.2) / 2, z, 0.012, 0.012, 6.2 - y, [0, 0, 0], 4);
  k.sphere(k.glow(PALETTE.warm, 1.6), x, y, z, 0.22, 1.25, 12);
  k.mark('lantern');
}

export function build(): CivicInterior {
  const k = new Kit(4, 'civic:plaza');
  k.shell({
    width: ROOM.width, depth: ROOM.depth, height: ROOM.height,
    door: {x: 0, width: 3.2}, floor: '#c9a27f', wall: PALETTE.plaster, wainscot: '#7a3f2a', beam: '#5a3520',
  });

  // Arcade: pillars along both long sides, with their arch beams.
  const pillarZ = [-4.8, -1.6, 1.6, 4.8];
  k.pillars([...pillarZ.map((z): Vec3 => [-7.9, 0, z]), ...pillarZ.map((z): Vec3 => [7.9, 0, z])], 0.28, 6.0, PALETTE.limewash);
  k.mark('arcade');
  for (const sx of [-7.9, 7.9]) k.box(k.color(PALETTE.limewash, 0.9), sx, 5.7, 0, 0.5, 0.35, 10.0);

  // Stalls: two on each side, each with a striped canopy.
  stall(k, -5.6, -3.2, [PALETTE.rose, PALETTE.cream, PALETTE.rose]);
  stall(k, -5.6, 0.8, [PALETTE.teal, PALETTE.cream, PALETTE.teal]);
  stall(k, 5.6, -3.2, [PALETTE.marigold, PALETTE.cream, PALETTE.marigold]);
  stall(k, 5.6, 0.8, [PALETTE.indigo, PALETTE.cream, PALETTE.indigo]);
  // The weaver's unfinished basket sits on the east bench, between the two people.
  halfWovenBasket(k, 3.0, 0.45, -2.6);

  // Central well with a marigold-strewn pool and a stone rim.
  const stone = k.color(PALETTE.stone, 0.95);
  k.cylinder(stone, 0, 0.25, -2.6, 1.6, 1.7, 0.5, [0, 0, 0], 24);
  k.cylinder(k.color(PALETTE.water, 0.2), 0, 0.52, -2.6, 1.25, 1.25, 0.04, [0, 0, 0], 24);
  k.torus(stone, 0, 0.5, -2.6, 1.6, 0.09, Math.PI * 2, [Math.PI / 2, 0, 0], 28);
  const floating: Vec3[] = [];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.2 + (i % 5) * 0.2;
    floating.push([Math.cos(a) * r, 0.6, -2.6 + Math.sin(a) * r]);
  }
  k.flowers(floating, 0.085);
  k.mark('well');
  k.solid(0, -2.6, 3.2, 3.2);

  // Benches beside the well, with people sitting and talking.
  k.bench(-3.0, -2.6, 2.0, Math.PI / 2);
  k.bench(3.0, -2.6, 2.0, Math.PI / 2);
  k.mark('bench');
  k.figure(-3.0, -3.2, {pose: 'sit', facing: Math.PI / 2, shirt: '#2f6d6b', trousers: '#4a3b2c', skin: 0, hair: 1});
  k.figure(-3.0, -2.0, {pose: 'sit', facing: Math.PI / 2, shirt: '#c8476d', trousers: '#2f3d5e', skin: 2, hair: 0});
  k.figure(3.0, -3.2, {pose: 'sit', facing: -Math.PI / 2, shirt: '#e0a43a', trousers: '#2a2f3c', skin: 1, hair: 2});
  k.figure(3.0, -2.0, {pose: 'sit', facing: -Math.PI / 2, shirt: '#3e5f97', trousers: '#5a4636', skin: 3, hair: 0});

  // Vendors stand behind their stalls and face the aisle.
  k.figure(-6.9, -3.2, {facing: Math.PI / 2, shirt: '#8e3b2e', trousers: '#2b2a2d', skin: 3, hair: 2});
  k.figure(-6.9, 0.8, {facing: Math.PI / 2, shirt: '#f4ead7', trousers: '#3f3a4c', skin: 1, hair: 1});
  k.figure(6.9, -3.2, {facing: -Math.PI / 2, shirt: '#2f6d6b', trousers: '#362a20', skin: 0, hair: 0});
  k.figure(6.9, 0.8, {facing: -Math.PI / 2, shirt: '#b5552c', trousers: '#2e3f5c', skin: 2, hair: 2});
  // A shopper with a basket on the entry walk's side.
  k.figure(-2.8, 3.0, {facing: 0, shirt: '#5e7a3f', trousers: '#3b3340', skin: 2, hair: 1, armsForward: true});

  // Lanterns and warm light over the well and each side of stalls.
  lantern(k, 0, 4.6, -2.6);
  lantern(k, -5.6, 4.3, -1.2);
  lantern(k, 5.6, 4.3, -1.2);
  lantern(k, -7.9, 4.5, 3.2);
  lantern(k, 7.9, 4.5, 3.2);
  k.light(0, 4.3, -2.6, PALETTE.warm, 14, 10, 0.05);
  k.light(-5.6, 3.9, -1.2, PALETTE.warm, 9, 8, 0.03);
  k.light(5.6, 3.9, -1.2, PALETTE.warm, 9, 8, 0.03);

  // Papel picado: sheets hanging between the pillars, swaying gently.
  const banners = [PALETTE.rose, PALETTE.teal, PALETTE.marigold, PALETTE.indigo, PALETTE.cream, PALETTE.ochre];
  banners.forEach((hex, i) => {
    const x = -6.9 + i * 2.76;
    k.sway(k.color(hex, 0.95, T.DoubleSide), x, 5.1, -0.1, 1.5, 0.9, 0.07, i * 0.8);
  });
  k.mark('papel-picado');

  // Marigold garlands along the entry arch.
  k.garland(-7.9, 7.9, 5.1, 4.8, 0.5, 40);
  k.mark('marigold');

  return k.finish({
    id: 'plaza',
    entry: {x: 0, z: ROOM.depth / 2 - 1.2},
    room: ROOM,
    aisles: [[-1.6, 1.6, 2.2, 5.4], [-4.6, 4.6, -0.6, 2.0]],
  });
}
