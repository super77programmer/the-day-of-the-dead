// Room 14 — Upstairs family bedroom ("Bedroom & shared lounge"). A low bed under a window, a two-door wardrobe
// kept low on the far wall, a dresser and a family shelf, the grandmother on the bed edge and a child at the window.
import {Kit, PAL, SKIN, HAIR, buildFloorCeiling, buildPerson, buildWall, chair, material, textures, type Quality, type RemasterRoom} from './kit.ts';

const W = 5.4, D = 4.6, H = 2.7;
/** Lens from journeyPose at the 'overlook' stop (progress 0.674, fov 58). */
const FOV_BEDROOM = 58;

export function buildBedroom(quality: Quality = 'high'): RemasterRoom {
  const kit = new Kit(quality, 1401, 'Remaster room 14 · Upstairs family bedroom');
  const low = kit.low;
  const wood = (tone: string) => material(`wood:${tone}`, {map: textures.wood(tone, PAL.woodLight, 141), color: '#ffffff', roughness: 0.55, family: 'wood'});
  const cloth = (tint: string, seed: number) => material(`cloth:${tint}:${seed}`, {map: textures.fabric(tint, seed), color: '#ffffff', roughness: 0.92, family: 'fabric'});
  const ceramic = (tint: string) => material(`ceramic:${tint}`, {color: tint, roughness: 0.42, family: 'ceramic'});
  const leaf = material('foliage', {map: textures.paper('#5d8a4e', 188), color: '#ffffff', roughness: 0.8, family: 'flower'});
  const brass = material('brass', {color: '#c9a24a', roughness: 0.3, metalness: 0.7, family: 'metal'});
  const marigold = material('marigold', {color: PAL.marigold, roughness: 0.7, family: 'flower'});

  const plaster = PAL.plasterWarm;
  buildWall(kit, {name: 'north wall', axis: 'z', at: -D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [{u0: 0.9, u1: 2.1, v0: 0.9, v1: 2.25}], plaster, seed: 1411, inward: 1, dadoHeight: 0.85, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'south wall', axis: 'z', at: D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [{u0: 0.6, u1: 1.5, v0: 0, v1: 2.1}], plaster, seed: 1412, inward: -1, dadoHeight: 0.85, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'west wall', axis: 'x', at: -W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [], plaster, seed: 1413, inward: 1, dadoHeight: 0.85, dadoTint: PAL.woodMid});
  buildWall(kit, {name: 'east wall', axis: 'x', at: W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [], plaster, seed: 1414, inward: -1, dadoHeight: 0.85, dadoTint: PAL.woodMid});
  buildFloorCeiling(kit, W, D, H, textures.planks('#a8744a', 1421), PAL.plasterWarm, 1422);
  const ceilingOwner = kit.owners.find(o => o.name === 'ceiling')!;
  kit.box(ceilingOwner, 'ceiling beam', wood(PAL.woodDark), [0, H - 0.12, 0], [0.16, 0.22, D - 0.2], {tile: 0.6});

  // Window on the north wall, right of the bed.
  kit.window('window-bedroom', [1.5, -D / 2], [0, 1], 1.2, 0.9, 2.25, 14);

  // Rug under the bed foot.
  const rug = kit.owner('bedroom-rug', 'floor', {});
  kit.box(rug, 'bedroom rug', material('rug:bedroom', {map: textures.rug(PAL.plaster, PAL.indigo, PAL.marigold, PAL.terracotta), color: '#ffffff', roughness: 0.96, family: 'fabric'}), [-0.4, 0.012, 0.5], [2.4, 0.02, 1.8], {tile: 1.3, cast: false});

  // Bed: frame, carved headboard with panels, footboard, mattress, linen, indigo duvet with marigold band, lace pillows.
  const bed = kit.owner('bed', 'furniture', {dims: {type: 'bed', height: 1.0, width: 1.7, length: 2.2}, contact: true});
  const bw = wood(PAL.woodDark);
  kit.box(bed, 'bed frame', bw, [-0.5, 0.22, -1.3], [1.7, 0.44, 2.2], {tile: 0.6});
  kit.box(bed, 'headboard', wood(PAL.woodMid), [-0.5, 0.82, -2.22], [1.74, 0.96, 0.1], {tile: 0.6});
  for (const x of [-1.05, -0.5, 0.05]) kit.box(bed, 'headboard panel', wood(PAL.woodLight), [x, 0.82, -2.16], [0.36, 0.7, 0.02], {tile: 0.4, high: true});
  kit.box(bed, 'headboard cap', bw, [-0.5, 1.34, -2.22], [1.8, 0.07, 0.14], {tile: 0.4});
  for (const x of [-1.38, 0.38]) kit.cyl(bed, 'headboard finial', bw, [x, 1.4, -2.22], 0.05, 0.06, 0.12, 10, {high: true});
  kit.box(bed, 'footboard', bw, [-0.5, 0.42, -0.4], [1.7, 0.4, 0.08], {tile: 0.4});
  kit.box(bed, 'mattress', cloth(PAL.cream, 1431), [-0.5, 0.52, -1.3], [1.58, 0.18, 2.1], {tile: 0.8});
  kit.box(bed, 'duvet', cloth(PAL.indigo, 1432), [-0.5, 0.63, -0.9], [1.62, 0.13, 1.4], {tile: 0.9});
  kit.box(bed, 'duvet marigold band', cloth(PAL.marigold, 1433), [-0.5, 0.7, -0.6], [1.64, 0.02, 0.14], {tile: 0.4, high: true});
  kit.box(bed, 'folded blanket', cloth(PAL.terracotta, 1434), [-0.5, 0.74, -0.42], [1.5, 0.08, 0.28], {tile: 0.4});
  for (const x of [-1.0, 0.0]) {
    kit.sphere(bed, 'pillow', cloth(PAL.cream, 1435), [x, 0.7, -1.95], [0.36, 0.1, 0.22], 14);
    kit.card(bed, 'pillow lace', material('lace', {map: textures.paper('#f6ecd9', 1436), color: '#ffffff', roughness: 0.9, family: 'fabric'}), [x, 0.73, -1.72], 0.6, 0.06, [-Math.PI / 2, 0, 0], {cast: false});
  }
  kit.contact(bed, -0.5, -1.3, 2.0, 2.4);

  // Wardrobe: low (1.6 m), narrow, two doors with a mirror panel, against the west wall and well away from the camera.
  const wardrobe = kit.owner('wardrobe', 'furniture', {dims: {type: 'wardrobe', height: 1.6, width: 1.0, depth: 0.5}, contact: true});
  kit.box(wardrobe, 'wardrobe carcass', wood(PAL.woodMid), [-2.5, 0.8, -0.4], [0.5, 1.56, 1.0], {tile: 0.6});
  kit.box(wardrobe, 'wardrobe cornice', wood(PAL.woodDark), [-2.5, 1.6, -0.4], [0.56, 0.08, 1.04], {tile: 0.4});
  kit.box(wardrobe, 'wardrobe plinth', wood(PAL.woodDark), [-2.5, 0.05, -0.4], [0.44, 0.1, 0.9], {tile: 0.3, high: true});
  for (const z of [-0.9, 0.1]) {
    kit.box(wardrobe, 'wardrobe door', wood(PAL.woodLight), [-2.24, 0.8, z], [0.03, 1.42, 0.46], {tile: 0.5});
    kit.box(wardrobe, 'door panel', wood(PAL.woodMid), [-2.21, 0.8, z], [0.01, 1.14, 0.34], {tile: 0.4, high: true});
    kit.cyl(wardrobe, 'brass handle', brass, [-2.2, 0.8, z + (z < -0.4 ? 0.18 : -0.18)], 0.018, 0.018, 0.1, 8, {high: true});
  }
  kit.card(wardrobe, 'wardrobe mirror', material('mirror', {color: '#c8d6d4', roughness: 0.08, metalness: 0.5, family: 'glass'}), [-2.21, 1.05, -0.9], 0.3, 0.6, [0, Math.PI / 2, 0], {cast: false});
  kit.contact(wardrobe, -2.5, -0.4, 0.8, 1.2);

  // Chest at the bed foot.
  const chest = kit.owner('bed chest', 'furniture', {dims: {type: 'chest', height: 0.46, width: 1.0}, contact: true});
  kit.box(chest, 'chest body', wood(PAL.woodMid), [-0.5, 0.22, 0.55], [1.0, 0.44, 0.5], {tile: 0.6});
  kit.box(chest, 'chest lid', wood(PAL.woodLight), [-0.5, 0.46, 0.55], [1.04, 0.04, 0.54], {tile: 0.5});
  for (const x of [-0.95, -0.05]) kit.box(chest, 'chest brass corner', material('brass', {color: '#c9a24a', roughness: 0.3, metalness: 0.7, family: 'metal'}), [x, 0.22, 0.31], [0.04, 0.4, 0.02], {tile: 0.2, high: true});
  kit.contact(chest, -0.5, 0.55, 1.2, 0.7);

  // Nightstands with a lamp (left) and a candle set (right).
  const nsL = kit.owner('nightstand left', 'furniture', {dims: {type: 'nightstand', height: 0.6}, contact: true});
  kit.box(nsL, 'nightstand body', wood(PAL.woodMid), [-1.95, 0.3, -1.9], [0.5, 0.6, 0.44], {tile: 0.4});
  kit.box(nsL, 'nightstand drawer', wood(PAL.woodLight), [-1.95, 0.45, -1.67], [0.44, 0.12, 0.02], {tile: 0.3, high: true});
  kit.contact(nsL, -1.95, -1.9, 0.7, 0.6);
  const lamp = kit.owner('bedside lamp', 'prop', {support: 'surface', supportY: 0.6, dims: {type: 'lamp'}});
  kit.cyl(lamp, 'lamp base', ceramic(PAL.turquoiseDeep), [-1.95, 0.7, -1.9], 0.06, 0.08, 0.18, 14);
  kit.cyl(lamp, 'lamp shade', cloth(PAL.marigold, 1441), [-1.95, 1.0, -1.9], 0.12, 0.18, 0.22, 16);
  kit.pointLight('#ffb35c', 1.2, [-1.95, 0.98, -1.9], 2.6, 'bedside lamp light');

  const nsR = kit.owner('nightstand right', 'furniture', {dims: {type: 'nightstand', height: 0.6}, contact: true});
  kit.box(nsR, 'nightstand body', wood(PAL.woodMid), [0.95, 0.3, -1.9], [0.5, 0.6, 0.44], {tile: 0.4});
  kit.contact(nsR, 0.95, -1.9, 0.7, 0.6);
  const candles = kit.owner('bedside candles', 'prop', {support: 'surface', supportY: 0.6});
  kit.candle(candles, 0.8, 0.6, -1.95, !low, 0.16);
  kit.candle(candles, 1.1, 0.6, -1.86, false, 0.12);
  kit.cyl(candles, 'candle dish', ceramic(PAL.terracotta), [1.02, 0.605, -1.9], 0.09, 0.07, 0.03, 14, {high: true});
  kit.sphere(candles, 'dried marigold', marigold, [0.92, 0.66, -1.78], [0.05, 0.04, 0.05], 8, {high: true});

  // Dresser on the east wall with a mirror above.
  const dresser = kit.owner('dresser', 'furniture', {dims: {type: 'dresser', height: 0.92, width: 1.0, depth: 0.5}, contact: true});
  kit.box(dresser, 'dresser carcass', wood(PAL.woodMid), [2.42, 0.44, -0.2], [0.5, 0.88, 1.0], {tile: 0.6});
  for (let i = 0; i < 3; i++) kit.box(dresser, 'dresser drawer', wood(PAL.woodLight), [2.66, 0.2 + i * 0.28, -0.2], [0.02, 0.24, 0.9], {tile: 0.3});
  kit.box(dresser, 'dresser top', wood(PAL.woodDark), [2.42, 0.9, -0.2], [0.54, 0.04, 1.04], {tile: 0.4});
  kit.contact(dresser, 2.42, -0.2, 0.7, 1.2);
  const dresserItems = kit.owner('dresser items', 'prop', {support: 'surface', supportY: 0.92});
  kit.cyl(dresserItems, 'jewellery box', ceramic(PAL.indigo), [2.4, 0.97, -0.6], 0.08, 0.08, 0.1, 12);
  kit.cyl(dresserItems, 'perfume bottle', material('glass-bottle', {color: '#d8a86a', roughness: 0.15, family: 'glass', transparent: true, opacity: 0.8}), [2.42, 0.99, 0.1], 0.04, 0.05, 0.13, 10, {receive: false});
  kit.cyl(dresserItems, 'trinket dish', ceramic(PAL.marigold), [2.38, 0.94, 0.4], 0.09, 0.06, 0.03, 14, {high: true});
  kit.card(dresser, 'dresser mirror', material('mirror2', {color: '#cbd8d5', roughness: 0.08, metalness: 0.5, family: 'glass'}), [2.66, 1.4, -0.2], 0.7, 0.8, [0, -Math.PI / 2, 0], {cast: false});
  kit.box(dresser, 'dresser mirror frame', wood(PAL.woodDark), [2.64, 1.4, -0.2], [0.04, 0.86, 0.76], {tile: 0.2, high: true});

  // Family shelf on the east wall, north of the dresser: photographs, a jar and candles.
  const shelf = kit.owner('family shelf', 'decor', {support: 'wall', dims: {type: 'shelf'}});
  kit.box(shelf, 'shelf board', wood(PAL.woodLight), [2.6, 1.5, -1.2], [0.26, 0.04, 0.9], {tile: 0.4});
  kit.cyl(shelf, 'clay jar', ceramic(PAL.terracotta), [2.58, 1.6, -1.4], 0.08, 0.1, 0.18, 14);
  kit.cyl(shelf, 'glass jar', material('glass2', {color: '#8fb8b0', roughness: 0.15, family: 'glass', transparent: true, opacity: 0.6}), [2.58, 1.6, -1.0], 0.06, 0.06, 0.18, 14, {receive: false});
  for (const [z, i] of [[-1.4, 0], [-1.0, 1]] as Array<[number, number]>) {
    kit.card(shelf, 'family photograph', material(`portrait:shelf${i}`, {map: textures.portrait(1450 + i), color: '#ffffff', roughness: 0.6, family: 'paper'}), [2.46, 1.72, z], 0.2, 0.26, [0, -Math.PI / 2, 0]);
    kit.box(shelf, 'photo frame', wood(PAL.woodDark), [2.45, 1.72, z], [0.02, 0.3, 0.26], {tile: 0.2, high: true});
  }

  // North wall: framed portraits left of the window, and a papel picado banner over the bed.
  const frames = kit.owner('bedroom portraits', 'decor', {support: 'wall', dims: {type: 'frame'}});
  kit.box(frames, 'portrait frame', wood(PAL.woodDark), [-2.0, 1.7, -2.27], [0.5, 0.62, 0.04], {tile: 0.2});
  kit.card(frames, 'grandmother portrait', material('portrait:bed', {map: textures.portrait(1460), color: '#ffffff', roughness: 0.6, family: 'paper'}), [-2.0, 1.7, -2.24], 0.42, 0.54, [0, 0, 0]);
  const banner = kit.owner('bedroom papel banner', 'decor', {support: 'ceiling', dims: {type: 'banner'}});
  kit.card(banner, 'papel picado banner', material('papel:bed', {map: textures.papel('#d9463a', '#e7a52d', 1461), color: '#ffffff', roughness: 0.88, family: 'paper'}), [-0.5, 2.3, -2.27], 1.9, 0.26, [0, 0, 0]);

  // Floor corners: an armchair with a throw (south-west), a potted plant (south-west and north-east corners), a laundry basket.
  const arm = kit.owner('armchair', 'furniture', {dims: {type: 'armchair', seatY: 0.42}, contact: true});
  const turq = cloth(PAL.turquoise, 1471);
  kit.box(arm, 'armchair seat', turq, [-1.75, 0.42, 1.55], [0.7, 0.14, 0.7], {tile: 0.5});
  kit.box(arm, 'armchair back', turq, [-1.75, 0.7, 1.22], [0.7, 0.56, 0.14], {tile: 0.5});
  for (const sx of [-1, 1]) kit.box(arm, 'armchair arm', turq, [-1.75 + sx * 0.33, 0.56, 1.55], [0.13, 0.3, 0.7], {tile: 0.5});
  kit.box(arm, 'knit throw', cloth(PAL.marigold, 1472), [-1.75, 0.5, 1.58], [0.5, 0.03, 0.5], {tile: 0.6, high: true});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(arm, 'armchair foot', wood(PAL.woodDark), [-1.75 + sx * 0.28, 0.06, 1.55 + sz * 0.28], [0.06, 0.12, 0.06], {tile: 0.2, high: true});
  kit.contact(arm, -1.75, 1.55, 0.9, 0.9);
  const plantSW = kit.owner('plant south-west', 'decor', {support: 'floor', dims: {type: 'plant'}});
  kit.cyl(plantSW, 'plant pot', ceramic(PAL.terracotta), [-2.2, 0.22, 1.8], 0.22, 0.18, 0.44, 16);
  for (let i = 0; i < 8; i++) if (!low || i < 4) kit.sphere(plantSW, 'leaf cluster', leaf, [-2.2 + Math.cos(i * 1.7) * 0.2, 0.8 + (i % 3) * 0.14, 1.8 + Math.sin(i * 1.7) * 0.2], [0.16, 0.13, 0.15], 10, {high: true});
  kit.contact(plantSW, -2.2, 1.8, 0.5, 0.5);
  const plantNE = kit.owner('plant north-east', 'decor', {support: 'floor', dims: {type: 'plant'}});
  kit.cyl(plantNE, 'plant pot', ceramic(PAL.marigoldDeep), [2.2, 0.2, -1.8], 0.2, 0.16, 0.4, 16);
  for (let i = 0; i < 6; i++) if (!low || i < 3) kit.sphere(plantNE, 'leaf cluster', leaf, [2.2 + Math.cos(i * 2.1) * 0.16, 0.66 + (i % 2) * 0.14, -1.8 + Math.sin(i * 2.1) * 0.16], [0.13, 0.12, 0.13], 10, {high: true});
  kit.contact(plantNE, 2.2, -1.8, 0.45, 0.45);
  const basket = kit.owner('laundry basket', 'prop', {support: 'floor', dims: {type: 'basket'}});
  kit.cyl(basket, 'laundry basket', material('basket-weave2', {map: textures.wood('#8b5b36', '#c9925a', 191), color: '#ffffff', roughness: 0.85, family: 'wood'}), [1.9, 0.2, 1.4], 0.24, 0.2, 0.4, 16);
  kit.box(basket, 'folded linen', cloth(PAL.cream, 1473), [1.9, 0.44, 1.4], [0.3, 0.08, 0.26], {tile: 0.5});
  kit.contact(basket, 1.9, 1.4, 0.6, 0.6);

  // Floor ottoman with a folded throw, in the south-middle third of the room (clear of the camera).
  const ottoman = kit.owner('ottoman', 'furniture', {dims: {type: 'ottoman', height: 0.42}, contact: true});
  kit.cyl(ottoman, 'ottoman body', cloth(PAL.turquoise, 1490), [-0.2, 0.21, 1.9], 0.26, 0.26, 0.42, 20);
  kit.cyl(ottoman, 'ottoman top', cloth(PAL.marigold, 1491), [-0.2, 0.43, 1.9], 0.22, 0.22, 0.03, 20, {high: true});
  kit.contact(ottoman, -0.2, 1.9, 0.8, 0.8);

  // Chair by the window and a small desk stool (decorative, no interaction).
  chair(kit, 'window chair', [1.9, -1.2], Math.PI / 2, PAL.woodMid, PAL.rose);

  // Paper pendant, the room's main soft light.
  const pendant = kit.owner('paper pendant', 'prop', {support: 'ceiling', dims: {type: 'light-fixture'}});
  kit.cyl(pendant, 'pendant cord', wood(PAL.woodDark), [0.1, 2.35, 0.1], 0.008, 0.008, 0.6, 6);
  kit.sphere(pendant, 'paper lantern', material('lantern', {map: textures.papel(PAL.marigold, PAL.cream, 1480), color: '#ffffff', roughness: 0.9, family: 'paper', emissive: '#ffb35c', emissiveIntensity: 0.35}), [0.1, 2.05, 0.1], [0.26, 0.22, 0.26], 16, {cast: false});
  kit.pointLight('#ffb35c', 1.3, [0.1, 2.0, 0.1], 4.0, 'pendant light');

  // Light: window sun through the north window, a warm fill and the shadows of the bed and wardrobe.
  kit.keyLight('#ffd08a', 1.4, [1.5, 3.4, -4.2], [-0.5, 0.6, 0], 1024);

  // People: the grandmother seated on the bed edge, a child at the window.
  buildPerson(kit, {id: 'grandmother', x: 0.2, z: -0.25, yaw: 0, height: 1.6, pose: 'seated', seatY: 0.66, age: 'adult', skin: SKIN[2], hair: HAIR[2], hairStyle: 'bun', top: PAL.rose, bottom: PAL.indigoDeep, featured: true});
  buildPerson(kit, {id: 'child', x: 1.6, z: -1.1, yaw: 0, height: 1.2, pose: 'standing', age: 'child', skin: SKIN[1], hair: HAIR[1], hairStyle: 'short', top: PAL.turquoise, bottom: PAL.terracottaDeep, featured: true});

  // Doorway (south wall) and its frame.
  const door = kit.owner('doorway south', 'wall', {dims: {type: 'doorway', width: 0.9, height: 2.1}});
  kit.box(door, 'door frame left', wood(PAL.woodDark), [0.52, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door frame right', wood(PAL.woodDark), [1.58, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door lintel', wood(PAL.woodDark), [1.05, 2.16, D / 2 - 0.05], [1.14, 0.08, 0.12], {tile: 0.2});

  // Fill light from the doorway and a cool light from the hall.
  kit.keyLight('#7fa7c8', 0.2, [-2.5, 2.8, 2.2], [0, 0, 0], 512).castShadow = false;

  return {
    number: 14,
    id: 'bedroom',
    label: 'Upstairs family bedroom',
    roomType: 'bedroom',
    quality,
    root: kit.root,
    kit,
    bounds: {minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2, floorY: 0, ceilingY: H},
    camera: {position: [1.5, 1.6, 1.1], target: [-0.6, 1.0, -1.7], fov: FOV_BEDROOM, near: 0.08},
    focal: 'bed',
    interactions: [
      {id: 'bed', owner: 'bed', position: [-0.5, 0.52, -1.3]},
      {id: 'window-bedroom', owner: 'window-bedroom', position: [1.5, 1.5, -D / 2]},
    ],
    doorway: {id: 'doorway-south', centre: [1.05, D / 2], width: 0.9, height: 2.1, wall: 'z', inward: [0, -1]},
    route: [[1.05, 1.9], [0.9, 0.8], [0.4, -0.4]],
    dispose() {
      // Geometry and materials are module-cached across builds, so disposal only detaches the room from its parent.
      kit.root.removeFromParent();
    },
  };
}
