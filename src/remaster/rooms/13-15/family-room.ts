// Room 13 — Family Room ("At the family table"). Dining table with a marigold centrepiece, a family
// altar on the back wall, a sideboard, an armchair by the east window, and the family at the table.
import {Kit, PAL, SKIN, HAIR, buildFloorCeiling, buildPerson, buildWall, chair, material, textures, type Quality, type RemasterRoom} from './kit.ts';

const W = 6.4, D = 5.0, H = 2.9;
/** Lens from journeyPose at the 'family' stop (progress 0.54, fov 55). */
const FOV_FAMILY = 55;

export function buildFamilyRoom(quality: Quality = 'high'): RemasterRoom {
  const kit = new Kit(quality, 1301, 'Remaster room 13 · Family Room');
  const low = kit.low;
  const wood = (tone: string) => material(`wood:${tone}`, {map: textures.wood(tone, PAL.woodLight, 71), color: '#ffffff', roughness: 0.55, family: 'wood'});
  const cloth = (tint: string, seed: number) => material(`cloth:${tint}:${seed}`, {map: textures.fabric(tint, seed), color: '#ffffff', roughness: 0.92, family: 'fabric'});
  const ceramic = (tint: string) => material(`ceramic:${tint}`, {color: tint, roughness: 0.42, family: 'ceramic'});
  const flower = material('marigold', {color: '#f0a52a', roughness: 0.7, family: 'flower'});
  const leaf = material('foliage', {map: textures.paper('#5d8a4e', 88), color: '#ffffff', roughness: 0.8, family: 'flower'});

  // Walls, floor and ceiling. The east wall has the window; the south wall has the doorway.
  const plaster = PAL.plasterWarm;
  buildWall(kit, {name: 'north wall', axis: 'z', at: -D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [], plaster, seed: 1311, inward: 1, dadoHeight: 0.9, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'south wall', axis: 'z', at: D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [{u0: 1.7, u1: 2.7, v0: 0, v1: 2.1}], plaster, seed: 1312, inward: -1, dadoHeight: 0.9, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'west wall', axis: 'x', at: -W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [], plaster, seed: 1313, inward: 1, dadoHeight: 0.9, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'east wall', axis: 'x', at: W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [{u0: -0.9, u1: 0.9, v0: 0.85, v1: 2.2}], plaster, seed: 1314, inward: -1, dadoHeight: 0.9, dadoTint: PAL.woodMid});
  buildFloorCeiling(kit, W, D, H, textures.planks('#9a6a3f', 1321), PAL.plasterWarm, 1322);
  // Exposed ceiling beams belong to the ceiling owner (exempt from coverage, still checked for clipping).
  const ceilingOwner = kit.owners.find(o => o.name === 'ceiling')!;
  for (const x of [-1.6, 1.6]) kit.box(ceilingOwner, 'ceiling beam', wood(PAL.woodDark), [x, H - 0.12, 0], [0.16, 0.22, D - 0.2], {tile: 0.6});

  // Window on the east wall, with curtains, sill and sky view through the pane.
  kit.window('window-family', [W / 2, 0], [-1, 0], 1.8, 0.85, 2.2, 13);

  // Rug under the table and the doorway mat.
  const rug = kit.owner('floor-rug', 'floor', {}, [0, 0, 0]);
  kit.box(rug, 'family rug', material('rug:family', {map: textures.rug(PAL.plaster, PAL.terracotta, PAL.indigo, PAL.marigold), color: '#ffffff', roughness: 0.96, family: 'fabric'}), [0.2, 0.012, 0.2], [2.6, 0.02, 1.8], {tile: 1.3, cast: false});

  // Dining table: a 1.8 x 0.92 m top at 0.76 m, four legs, a runner and a set table.
  const table = kit.owner('family-table', 'furniture', {dims: {type: 'table', topY: 0.76}, contact: true}, [0, 0, 0]);
  kit.box(table, 'table top', wood(PAL.woodMid), [0.2, 0.735, 0.2], [1.8, 0.05, 0.92], {tile: 0.6});
  for (const [x, z] of [[-0.6, -0.18], [1.0, -0.18], [-0.6, 0.58], [1.0, 0.58]]) kit.box(table, 'table leg', wood(PAL.woodDark), [x, 0.36, z], [0.07, 0.72, 0.07], {tile: 0.2});
  kit.box(table, 'table runner', cloth(PAL.indigo, 1331), [0.2, 0.764, 0.2], [1.72, 0.008, 0.3], {tile: 0.5});
  kit.contact(table, 0.2, 0.2, 1.9, 1.0);

  // Centrepiece: terracotta vase with marigolds.
  const centre = kit.owner('table-centrepiece', 'prop', {support: 'surface', supportY: 0.76}, [0, 0, 0]);
  kit.cyl(centre, 'vase', ceramic(PAL.terracotta), [0.2, 0.84, 0.2], 0.07, 0.1, 0.16, 14);
  kit.cyl(centre, 'vase neck', ceramic(PAL.terracotta), [0.2, 0.94, 0.2], 0.04, 0.07, 0.04, 12, {high: true});
  const heads: Array<[number, number, number]> = [[0.2, 1.06, 0.2], [0.12, 1.02, 0.16], [0.28, 1.02, 0.24], [0.16, 1.0, 0.27], [0.25, 1.0, 0.13], [0.1, 0.99, 0.23], [0.3, 0.98, 0.19]];
  heads.forEach((h, i) => {
    if (low && i > 1) return;
    kit.sphere(centre, 'marigold head', i % 2 ? flower : material('marigold-deep', {color: PAL.marigoldDeep, roughness: 0.7, family: 'flower'}), h, [0.05, 0.045, 0.05], 10, {high: true});
  });
  kit.sphere(centre, 'foliage', leaf, [0.2, 1.0, 0.2], [0.13, 0.1, 0.13], 10, {cast: false});

  // Candles on the cloth, with warm light (high tier) and wax bodies.
  const candles = kit.owner('table-candles', 'prop', {support: 'surface', supportY: 0.764}, [0, 0, 0]);
  kit.candle(candles, -0.35, 0.764, 0.05, !low, 0.2);
  kit.candle(candles, 0.75, 0.764, 0.4, !low, 0.16);

  // Table setting: plates, bread basket and a jug.
  const setting = kit.owner('table-setting', 'prop', {support: 'surface', supportY: 0.764}, [0, 0, 0]);
  const plate = material('plate', {color: '#f4ecdc', roughness: 0.35, family: 'ceramic'});
  const plateSpots: Array<[number, number]> = [[-0.4, -0.04], [0.8, -0.04], [-0.4, 0.46], [0.8, 0.5], [0.2, -0.12], [0.2, 0.52]];
  plateSpots.forEach(([x, z], i) => {
    if (low && i > 2) return;
    kit.cyl(setting, 'plate', plate, [x, 0.772, z], 0.11, 0.1, 0.014, 18);
  });
  const basket = material('basket-wood', {map: textures.wood('#8b5b36', '#c9925a', 77), color: '#ffffff', roughness: 0.85, family: 'wood'});
  kit.cyl(setting, 'bread basket', basket, [-0.05, 0.82, -0.14], 0.16, 0.12, 0.1, 16);
  for (const [x, z] of [[-0.09, -0.12], [-0.01, -0.18], [-0.02, -0.08]]) kit.sphere(setting, 'bread roll', material('bread', {color: '#c9874d', roughness: 0.75, family: 'food'}), [x, 0.9, z], [0.055, 0.04, 0.055], 10, {high: true});
  kit.cyl(setting, 'water jug', ceramic('#6e9f96'), [0.52, 0.85, -0.2], 0.07, 0.08, 0.18, 14);

  // Chairs: two at the back row facing the table (family), two empty chairs at the front row.
  chair(kit, 'chair back-left', [-0.1, -0.55], 0, PAL.woodMid, PAL.indigo);
  chair(kit, 'chair back-right', [0.5, -0.55], 0, PAL.woodMid, PAL.indigo);
  chair(kit, 'chair front-left', [-0.1, 1.05], Math.PI, PAL.woodMid, PAL.terracotta);
  chair(kit, 'chair front-right', [0.5, 1.05], Math.PI, PAL.woodMid, PAL.terracotta);

  // Family altar on the back wall, above a sideboard with plates.
  const sideboard = kit.owner('sideboard', 'furniture', {dims: {type: 'wardrobe-like', height: 0.95, depth: 0.5}}, [0, 0, 0]);
  const sbWood = wood(PAL.woodDark);
  kit.box(sideboard, 'sideboard carcass', sbWood, [-1.2, 0.46, -2.25], [1.6, 0.8, 0.5], {tile: 0.6});
  kit.box(sideboard, 'sideboard top', wood(PAL.woodMid), [-1.2, 0.9, -2.25], [1.66, 0.05, 0.56], {tile: 0.6});
  kit.box(sideboard, 'sideboard plinth', sbWood, [-1.2, 0.04, -2.25], [1.5, 0.08, 0.44], {tile: 0.3, high: true});
  for (const x of [-1.99, -0.41]) kit.box(sideboard, 'sideboard door', wood(PAL.woodMid), [x, 0.46, -1.99], [0.76, 0.66, 0.03], {tile: 0.5});
  kit.box(sideboard, 'sideboard door panel', wood(PAL.woodLight), [-1.2, 0.46, -1.98], [0.02, 0.5, 0.01], {tile: 0.4, high: true});
  kit.contact(sideboard, -1.2, -2.25, 1.7, 0.6);
  const sbItems = kit.owner('sideboard-items', 'prop', {support: 'surface', supportY: 0.925}, [0, 0, 0]);
  kit.box(sbItems, 'radio', material('radio', {color: PAL.turquoiseDeep, roughness: 0.5, family: 'ceramic'}), [-1.65, 1.0, -2.3], [0.26, 0.16, 0.12], {tile: 0.2});
  kit.cyl(sbItems, 'ceramic bowl', ceramic(PAL.marigold), [-0.8, 0.96, -2.3], 0.1, 0.07, 0.06, 14);
  kit.cyl(sbItems, 'clay jar', ceramic(PAL.terracottaDeep), [-0.5, 1.0, -2.3], 0.08, 0.1, 0.22, 14, {high: true});

  const altar = kit.owner('family-altar', 'decor', {support: 'wall', dims: {type: 'altar'}}, [0, 0, 0]);
  kit.box(altar, 'altar frame', wood(PAL.woodMid), [0, 1.85, -2.46], [1.2, 0.9, 0.06], {tile: 0.6});
  kit.box(altar, 'altar niche', material('niche', {map: textures.wainscot(PAL.indigoDeep, 97), color: '#ffffff', roughness: 0.8, family: 'paint'}), [0, 1.85, -2.42], [1.04, 0.78, 0.02], {tile: 0.6});
  const photos: Array<[number, number, number]> = [[-0.3, 1.9, -2.4], [0.0, 1.95, -2.4], [0.3, 1.9, -2.4]];
  photos.forEach(([x, y, z], i) => {
    kit.box(altar, 'photo frame', wood(PAL.woodDark), [x, y, z + 0.005], [0.22, 0.3, 0.02], {tile: 0.2});
    kit.card(altar, 'family photograph', material(`portrait:${i}`, {map: textures.portrait(1340 + i), color: '#ffffff', roughness: 0.6, family: 'paper'}), [x, y, z - 0.012], 0.18, 0.26, [0, 0, 0]);
  });
  for (const [x, z] of [[-0.5, -2.36], [0.5, -2.36]]) kit.candle(altar, x, 1.44, z, false, 0.18);
  for (let i = 0; i < 7; i++) if (!low || i < 2) kit.sphere(altar, 'altar marigold', i % 2 ? flower : leaf, [-0.42 + i * 0.14, 1.5, -2.32], [0.04, 0.035, 0.04], 8, {high: true});
  // Papel picado banner across the top of the altar.
  kit.card(altar, 'papel picado banner', material('papel:altar', {map: textures.papel('#d9463a', '#e7a52d', 1341), color: '#ffffff', roughness: 0.88, family: 'paper'}), [0, 2.36, -2.4], 1.3, 0.2, [0, 0, 0]);

  // Papel picado garland strung across the room at ceiling height.
  const garland = kit.owner('papel-garland', 'decor', {support: 'ceiling', dims: {type: 'garland'}}, [0, 0, 0]);
  const colours = ['#d9463a', '#e7a52d', '#3b736d', '#2d3468', '#b86170', '#557a4e'];
  for (let i = 0; i < 6; i++) {
    const x = -2.2 + i * 0.88;
    kit.card(garland, 'papel flag', material(`papel:${colours[i]}`, {map: textures.papel(colours[i], PAL.cream, 1350 + i), color: '#ffffff', roughness: 0.88, family: 'paper'}), [x, 2.55, -0.9], 0.3, 0.26, [0, Math.PI, 0]);
    kit.box(garland, 'garland string', wood(PAL.woodDark), [x, 2.7, -0.9], [0.01, 0.01, 0.9], {tile: 0.1, high: true});
  }
  kit.box(garland, 'garland cord', wood(PAL.woodDark), [0, 2.7, -0.9], [5.4, 0.01, 0.01], {tile: 0.1});

  // Floor corners: a yarn basket with cushions (south-west, clear of the camera) and a shoe rack by the doorway.
  const yarnBasket = kit.owner('yarn-basket', 'prop', {support: 'floor', dims: {type: 'basket'}});
  kit.cyl(yarnBasket, 'basket body', material('basket-weave', {map: textures.wood('#8b5b36', '#c9925a', 91), color: '#ffffff', roughness: 0.85, family: 'wood'}), [-2.9, 0.2, 2.2], 0.26, 0.22, 0.4, 16);
  kit.cyl(yarnBasket, 'basket rim', wood(PAL.woodDark), [-2.9, 0.41, 2.2], 0.27, 0.27, 0.03, 16, {high: true});
  kit.sphere(yarnBasket, 'yarn ball', cloth(PAL.terracotta, 1365), [-2.9, 0.5, 2.2], [0.09, 0.08, 0.09], 10);
  kit.sphere(yarnBasket, 'yarn ball', cloth(PAL.turquoise, 1366), [-2.8, 0.46, 2.3], [0.07, 0.07, 0.07], 10, {high: true});
  kit.sphere(yarnBasket, 'knitting needle', cloth(PAL.cream, 1367), [-2.82, 0.56, 2.16], [0.012, 0.16, 0.012], 4, {high: true});
  const cushion = kit.owner('floor-cushions', 'furniture', {dims: {type: 'cushion', height: 0.3}});
  kit.box(cushion, 'cushion', cloth(PAL.marigold, 1368), [-2.6, 0.14, 2.45], [0.5, 0.2, 0.5], {tile: 0.5});
  kit.box(cushion, 'cushion', cloth(PAL.indigo, 1369), [-2.95, 0.1, 2.5], [0.42, 0.14, 0.42], {tile: 0.5});
  kit.contact(cushion, -2.7, 2.45, 0.9, 0.8);
  const shoes = kit.owner('shoe rack', 'furniture', {dims: {type: 'rack', height: 0.62}});
  kit.box(shoes, 'rack frame', wood(PAL.woodDark), [2.75, 0.31, 1.7], [0.7, 0.62, 0.3], {tile: 0.4});
  for (let i = 0; i < 4; i++) kit.box(shoes, 'rack shelf', wood(PAL.woodMid), [2.75, 0.14 + i * 0.16, 1.7], [0.66, 0.02, 0.28], {tile: 0.4, high: true});
  for (let i = 0; i < 4; i++) kit.box(shoes, 'shoe', material(`shoe:${i}`, {color: [PAL.terracottaDeep, '#3a2a22', PAL.indigoDeep, '#6b4a32'][i], roughness: 0.6, family: 'leather'}), [2.6 + (i % 2) * 0.28, 0.12 + Math.floor(i / 2) * 0.32, 1.78], [0.24, 0.08, 0.1], {tile: 0.2});
  kit.contact(shoes, 2.75, 1.7, 0.9, 0.5);

  // Pendant lamp over the table.
  const pendant = kit.owner('pendant-lamp', 'prop', {support: 'ceiling', dims: {type: 'light-fixture'}}, [0, 0, 0]);
  kit.cyl(pendant, 'pendant cord', wood(PAL.woodDark), [0.2, 2.5, 0.2], 0.008, 0.008, 0.8, 6);
  kit.cyl(pendant, 'pendant shade', cloth(PAL.marigold, 1360), [0.2, 2.02, 0.2], 0.12, 0.26, 0.2, 18, {receive: false});
  kit.pointLight('#ffb35c', 1.4, [0.2, 2.02, 0.2], 3.2, 'pendant light');

  // Armchair by the window, angled toward the table, and a floor lamp beside it.
  const armchairYaw = Math.atan2(-2.0, 1.4);
  const arm = kit.owner('armchair', 'furniture', {dims: {type: 'armchair', seatY: 0.42}}, [2.2, 0, -1.2], armchairYaw);
  const turq = cloth(PAL.turquoise, 1361);
  kit.box(arm, 'armchair seat', turq, [0, 0.42, 0], [0.7, 0.14, 0.7], {tile: 0.5});
  kit.box(arm, 'armchair back', turq, [0, 0.7, -0.3], [0.7, 0.56, 0.14], {tile: 0.5});
  for (const sx of [-1, 1]) kit.box(arm, 'armchair arm', turq, [sx * 0.33, 0.56, 0.02], [0.13, 0.3, 0.7], {tile: 0.5});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(arm, 'armchair foot', wood(PAL.woodDark), [sx * 0.28, 0.06, sz * 0.28], [0.06, 0.12, 0.06], {tile: 0.2, high: true});
  kit.contact(arm, 2.2, -1.2, 0.9, 0.9);
  const lamp = kit.owner('floor-lamp', 'prop', {support: 'floor', dims: {type: 'lamp'}});
  kit.cyl(lamp, 'lamp pole', wood(PAL.woodDark), [2.85, 0.75, -0.1], 0.016, 0.02, 1.5, 8);
  kit.cyl(lamp, 'lamp base', wood(PAL.woodDark), [2.85, 0.02, -0.1], 0.12, 0.14, 0.04, 16);
  kit.cyl(lamp, 'lamp shade', cloth(PAL.cream, 1362), [2.85, 1.52, -0.1], 0.14, 0.2, 0.26, 16);

  // Bookcase in the back-right corner, next to the window wall.
  const books = kit.owner('bookcase', 'furniture', {dims: {type: 'bookcase', height: 2.0}}, [0, 0, 0]);
  kit.box(books, 'bookcase carcass', wood(PAL.woodMid), [2.75, 1.0, -2.25], [0.66, 2.0, 0.4], {tile: 0.6});
  const bookColours = [PAL.indigo, PAL.terracotta, PAL.turquoiseDeep, PAL.marigoldDeep, PAL.rose, PAL.green];
  for (let shelf = 0; shelf < 4; shelf++) {
    kit.box(books, 'bookcase shelf', wood(PAL.woodDark), [2.75, 0.45 + shelf * 0.5, -2.15], [0.62, 0.03, 0.22], {tile: 0.4, high: true});
    for (let b = 0; b < 6; b++) {
      if (low && (shelf > 1 || b > 2)) continue;
      kit.box(books, 'book', material(`book:${bookColours[(shelf + b) % bookColours.length]}`, {map: textures.paper(bookColours[(shelf + b) % bookColours.length], 1370 + b), color: '#ffffff', roughness: 0.8, family: 'paper'}), [2.52 + b * 0.07, 0.6 + shelf * 0.5, -2.15], [0.05, 0.28 - (b % 3) * 0.03, 0.18], {tile: 0.1});
    }
  }
  kit.contact(books, 2.75, -2.25, 0.7, 0.42);

  // Wall shelf with jars on the west wall, and two family portraits.
  const shelf = kit.owner('west wall shelf', 'prop', {support: 'wall', dims: {type: 'shelf'}}, [0, 0, 0]);
  kit.box(shelf, 'shelf board', wood(PAL.woodLight), [-3.06, 1.52, -1.6], [0.2, 0.04, 0.8], {tile: 0.4});
  kit.cyl(shelf, 'clay jar', ceramic(PAL.terracotta), [-3.04, 1.6, -1.9], 0.08, 0.1, 0.16, 14);
  kit.cyl(shelf, 'glass jar', material('glass', {color: '#8fb8b0', roughness: 0.15, family: 'glass', transparent: true, opacity: 0.6}), [-3.04, 1.6, -1.4], 0.06, 0.06, 0.18, 14, {receive: false});
  const portraits = kit.owner('family portraits', 'decor', {support: 'wall', dims: {type: 'frame'}}, [0, 0, 0]);
  kit.card(portraits, 'portrait', material('portrait:west', {map: textures.portrait(1380), color: '#ffffff', roughness: 0.6, family: 'paper'}), [-3.18, 1.55, -0.8], 0.26, 0.34, [0, Math.PI / 2, 0]);
  kit.box(portraits, 'portrait frame', wood(PAL.woodDark), [-3.16, 1.55, -0.8], [0.03, 0.4, 0.3], {tile: 0.2});

  // Guitar leaning in the corner and a potted plant by the back-left corner.
  const guitar = kit.owner('guitar', 'prop', {support: 'floor', dims: {type: 'instrument'}});
  kit.sphere(guitar, 'guitar body', material('guitar', {map: textures.wood('#7a4a2a', '#b98352', 88), color: '#ffffff', roughness: 0.5, family: 'wood'}), [-2.92, 0.36, -0.2], [0.18, 0.24, 0.05], 14);
  kit.box(guitar, 'guitar neck', wood(PAL.woodDark), [-2.92, 0.8, -0.2], [0.05, 0.6, 0.03], {tile: 0.2});
  const plant = kit.owner('potted plant', 'decor', {support: 'floor', dims: {type: 'plant'}});
  kit.cyl(plant, 'plant pot', ceramic(PAL.terracotta), [-2.7, 0.2, -2.05], 0.2, 0.16, 0.4, 16);
  for (let i = 0; i < 7; i++) if (!low || i < 3) kit.sphere(plant, 'leaf cluster', leaf, [-2.7 + Math.cos(i * 1.9) * 0.14, 0.7 + (i % 3) * 0.14, -2.05 + Math.sin(i * 1.9) * 0.14], [0.14, 0.12, 0.13], 10, {high: true});
  kit.contact(plant, -2.7, -2.05, 0.46, 0.46);

  // The family: two seated at the back row, one standing by the sideboard.
  buildPerson(kit, {id: 'mother', x: -0.1, z: -0.55, yaw: 0, height: 1.62, pose: 'seated', seatY: 0.47, age: 'adult', skin: SKIN[1], hair: HAIR[0], hairStyle: 'long', top: PAL.rose, bottom: PAL.indigoDeep, featured: true});
  buildPerson(kit, {id: 'son', x: 0.5, z: -0.55, yaw: 0, height: 1.5, pose: 'seated', seatY: 0.47, age: 'teen', skin: SKIN[0], hair: HAIR[1], hairStyle: 'short', top: PAL.turquoise, bottom: PAL.woodDark});
  buildPerson(kit, {id: 'father', x: -1.7, z: -1.2, yaw: 0.2, height: 1.76, pose: 'standing', age: 'adult', skin: SKIN[2], hair: HAIR[0], hairStyle: 'short', top: PAL.terracottaDeep, bottom: PAL.indigoDeep, featured: true});

  // Doorway marker and room-level lighting: window key light and a cool fill from the doorway.
  const door = kit.owner('doorway south', 'wall', {dims: {type: 'doorway', width: 1.0, height: 2.1}}, [0, 0, 0]);
  kit.box(door, 'door frame left', wood(PAL.woodDark), [1.66, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door frame right', wood(PAL.woodDark), [2.74, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door lintel', wood(PAL.woodDark), [2.2, 2.16, D / 2 - 0.05], [1.16, 0.08, 0.12], {tile: 0.2});
  kit.keyLight('#ffd08a', 1.5, [W / 2 + 3.5, 2.6, -0.4], [0.2, 0.6, 0.2], 1024);
  kit.keyLight('#7fa7c8', 0.22, [-2.5, 2.8, 2.2], [0, 0, 0], 512).castShadow = false;

  return {
    number: 13,
    id: 'family-room',
    label: 'Family Room',
    roomType: 'family',
    quality,
    root: kit.root,
    kit,
    bounds: {minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2, floorY: 0, ceilingY: H},
    camera: {position: [-2.1, 1.6, 1.2], target: [0.6, 0.95, -0.6], fov: FOV_FAMILY, near: 0.08},
    focal: 'family-table',
    interactions: [
      {id: 'family-table', owner: 'family-table', position: [0.2, 0.76, 0.2]},
      {id: 'family-altar', owner: 'family-altar', position: [0, 1.6, -2.4]},
    ],
    doorway: {id: 'doorway-south', centre: [2.2, D / 2], width: 1.0, height: 2.1, wall: 'z', inward: [0, -1]},
    route: [[2.2, 2.0], [2.1, 1.2], [1.9, 0.3]],
    dispose() {
      // Geometry and materials are module-cached across builds, so disposal only detaches the room from its parent.
      kit.root.removeFromParent();
    },
  };
}
