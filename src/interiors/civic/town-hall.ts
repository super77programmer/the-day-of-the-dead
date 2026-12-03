// The town hall: a council dais with a long table, a lectern, public benches, a clerk's desk,
// a notice board and a ballot box by the door. Loaded on enter by ./index.ts.
import * as T from 'three';
import {Kit, PALETTE, transform, type CivicInterior} from './kit';

const ROOM = {width: 20, depth: 14, height: 6.6};
const DAIS = {x: 0, z: -5.45, width: 8, depth: 2.9, height: 0.4};

function clock(k: Kit, x: number, y: number, z: number) {
  const face = k.color('#f7ecd3', 0.6);
  const iron = k.color(PALETTE.iron, 0.5);
  k.cylinder(iron, x, y, z - 0.02, 0.5, 0.5, 0.08, [Math.PI / 2, 0, 0], 24);
  k.cylinder(face, x, y, z + 0.02, 0.44, 0.44, 0.03, [Math.PI / 2, 0, 0], 24);
  k.box(iron, x, y + 0.14, z + 0.06, 0.04, 0.26, 0.02);
  k.box(iron, x + 0.09, y, z + 0.06, 0.2, 0.04, 0.02, [0, 0, 0.0]);
  k.mark('clock');
}

function notice(k: Kit, x: number, z: number) {
  // A board on the left wall, pinned with paper notices and a few marigold sprigs.
  k.box(k.color(PALETTE.timber, 0.8), x, 2.2, z, 0.06, 1.5, 2.4);
  const papers: T.Matrix4[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      papers.push(transform(x + 0.04, 1.75 + row * 0.42, z - 0.9 + col * 0.6, 0, Math.PI / 2, 0, 1, 1, 1));
    }
  }
  k.instances(new T.PlaneGeometry(0.46, 0.34), k.color(PALETTE.paper, 0.95, T.DoubleSide), papers);
  k.flowers([[x + 0.06, 2.9, z - 0.5], [x + 0.06, 2.9, z + 0.4]], 0.06);
  k.mark('notice-board');
}

function ballotBox(k: Kit, x: number, z: number) {
  const wood = k.color(PALETTE.timber, 0.8);
  k.table(x, z, 0.9, 0.7, 0.9, 0, wood);
  k.box(k.color(PALETTE.brass, 0.4), x, 1.08, z, 0.6, 0.36, 0.46);
  k.box(k.color('#1d1514', 0.9), x, 1.2, z, 0.34, 0.03, 0.04);
  k.mark('ballot-box');
}

export function build(): CivicInterior {
  const k = new Kit(4, 'civic:town-hall');
  k.shell({
    width: ROOM.width, depth: ROOM.depth, height: ROOM.height,
    door: {x: 0, width: 3.2}, floor: '#a98261', wall: '#f0dfbd', wainscot: '#5b3424', beam: '#4a2c1c', doorTop: 3.0,
  });

  // The dais, the council table, and the councillors seated behind it.
  const wood = k.color(PALETTE.timber, 0.85);
  k.box(k.color('#8b5a3a', 0.85), DAIS.x, DAIS.height / 2, DAIS.z, DAIS.width, DAIS.height, DAIS.depth);
  k.solid(DAIS.x, DAIS.z, DAIS.width, DAIS.depth);
  k.mark('dais');
  k.table(0, -5.5, 6.0, 0.9, 0.85, 0, wood);
  k.mark('council-table');
  for (const cx of [-2.4, -1.2, 1.2, 2.4]) {
    k.chair(cx, -6.45, 0, wood, DAIS.height);
    k.figure(cx, -6.45, {pose: 'sit', facing: 0, base: DAIS.height, shirt: ['#2f4a7a', '#8e3b2e', '#c9893b', '#2f6d6b'][Math.round((cx + 2.4) / 1.2) % 4], trousers: '#2b2a2d', skin: Math.round((cx + 2.4) / 1.2), hair: 2, armsForward: true});
  }
  // The mayor stands at the lectern, which is on the dais front.
  k.figure(-0.9, -4.45, {facing: 0, base: DAIS.height, shirt: '#f4ead7', trousers: '#2e3f5c', skin: 2, hair: 0, armsForward: true});
  k.box(wood, 0.8, DAIS.height + 0.55, -4.45, 0.7, 0.08, 0.5, [0, 0, 0]);
  k.box(wood, 0.8, DAIS.height + 0.28, -4.45, 0.12, 0.56, 0.36);
  k.solid(0.8, -4.45, 0.7, 0.5);
  k.mark('lectern');

  // Flags on poles beside the dais, and a banner on the back wall.
  for (const [x, colour] of [[-4.6, PALETTE.ochre], [4.6, PALETTE.indigo]] as Array<[number, string]>) {
    k.cylinder(k.color(PALETTE.brass, 0.4), x, 2.7, -6.6, 0.03, 0.03, 5.4, [0, 0, 0], 6);
    k.sway(k.color(colour, 0.9, T.DoubleSide), x + (x < 0 ? 0.5 : -0.5), 5.3, -6.6, 0.9, 1.1, 0.06, x);
  }
  k.mark('flag');
  k.sway(k.color(PALETTE.cream, 0.95, T.DoubleSide), 0, 5.2, -6.84, 2.4, 1.1, 0.03, 0.4);

  // Public benches, in three rows on each side of the central aisle.
  for (const z of [-1.8, 0.2, 2.2]) {
    for (const x of [-5.0, 5.0]) k.bench(x, z, 4.5, 0);
  }
  k.mark('bench');
  k.figure(-5.6, -1.8, {pose: 'sit', facing: Math.PI, shirt: '#3e5f97', trousers: '#3a332c', skin: 0, hair: 2});
  k.figure(-4.2, 0.2, {pose: 'sit', facing: Math.PI, shirt: '#c8476d', trousers: '#2f3d5e', skin: 1, hair: 1});
  k.figure(5.2, 2.2, {pose: 'sit', facing: Math.PI, shirt: '#5e7a3f', trousers: '#2b2a2d', skin: 3, hair: 0});
  k.figure(6.2, -1.8, {pose: 'sit', facing: Math.PI, shirt: '#e0a43a', trousers: '#4a3b2c', skin: 2, hair: 1});

  // Clerk's desk with an open ledger, against the right-hand wall.
  k.table(6.6, -4.0, 1.6, 0.9, 0.95, 0, wood);
  k.box(k.color(PALETTE.paper, 0.9), 6.6, 1.0, -4.0, 0.55, 0.02, 0.4, [0, 0.2, 0]);
  k.cylinder(k.color('#1d1514', 0.7), 6.9, 1.02, -3.7, 0.05, 0.05, 0.04, [0, 0, 0], 10);
  k.mark('clerk-desk');
  k.chair(6.6, -4.9, 0, wood);
  k.figure(6.6, -4.9, {pose: 'sit', facing: 0, shirt: '#2f4a7a', trousers: '#2a2f3c', skin: 1, hair: 0, armsForward: true});

  // A reader at the notice board.
  notice(k, -9.7, 1.5);
  k.figure(-8.4, 1.5, {facing: -Math.PI / 2, shirt: '#8e3b2e', trousers: '#3b3340', skin: 3, hair: 1, armsForward: true});

  // Ballot box on its table by the door, clear of the aisle.
  ballotBox(k, -3.9, 3.6);

  // Columns along the sides, and the clock on the back wall.
  k.pillars([[-8.4, 0, -4.5], [-8.4, 0, -0.5], [-8.4, 0, 3.5], [8.4, 0, -0.5], [8.4, 0, 3.5]], 0.3, 6.4, PALETTE.limewash);
  clock(k, 7.0, 3.8, -6.9);

  // Lights: a chandelier over the hall, and a lamp over the dais.
  // The chain runs from the ceiling down to the ring.
  k.cylinder(k.color(PALETTE.iron, 0.6), 0, 5.6, 0, 0.012, 0.012, 2.0, [0, 0, 0], 4);
  k.torus(k.color(PALETTE.brass, 0.4), 0, 4.6, 0, 0.8, 0.03, Math.PI * 2, [Math.PI / 2, 0, 0], 28);
  const ring: Array<[number, number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ring.push([Math.cos(a) * 0.8, 4.6, Math.sin(a) * 0.8]);
  }
  k.candles(ring, 0.18, 0.03);
  k.mark('chandelier');
  k.light(0, 4.2, 0, PALETTE.warm, 12, 11, 0.03);
  k.lamp(0, 5.2, -6.7, 0.1);
  k.light(0, 4.6, -5.2, PALETTE.warm, 7, 7, 0.02);
  // Tall windows on each side wall give warm daylight-style glow.
  // The notice board occupies the left wall at z 1.5, so the left windows skip it.
  for (const z of [-3, 5]) k.box(k.glow('#ffc876', 0.85), -9.9, 2.6, z, 0.05, 2.4, 1.1);
  for (const z of [-3, 1.5, 5]) k.box(k.glow('#ffc876', 0.85), 9.9, 2.6, z, 0.05, 2.4, 1.1);
  k.mark('window');

  return k.finish({
    id: 'town-hall',
    entry: {x: 0, z: ROOM.depth / 2 - 1.2},
    room: ROOM,
    aisles: [[-1.6, 1.6, -4.0, 6.0], [-7.4, 7.4, 5.0, 5.9]],
  });
}
