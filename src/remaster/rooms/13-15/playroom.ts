// Room 15 — Upstairs playroom ("Upstairs, together"). A rug with cushions, a low play table with a board game,
// a sofa under a painted papel wall, a toy shelf kept low on the west wall, a rocking chair by the window,
// the children on the floor cushions and a mother on the sofa.
import {Kit, PAL, SKIN, HAIR, buildFloorCeiling, buildPerson, buildWall, material, textures, type Quality, type RemasterRoom} from './kit.ts';

const W = 6.0, D = 4.4, H = 2.8;
/** Lens from journeyPose at the 'playroom' stop (progress 0.64, fov 55). */
const FOV_PLAYROOM = 55;

export function buildPlayroom(quality: Quality = 'high'): RemasterRoom {
  const kit = new Kit(quality, 1501, 'Remaster room 15 · Upstairs playroom');
  const low = kit.low;
  const wood = (tone: string) => material(`wood:${tone}`, {map: textures.wood(tone, PAL.woodLight, 151), color: '#ffffff', roughness: 0.55, family: 'wood'});
  const cloth = (tint: string, seed: number) => material(`cloth:${tint}:${seed}`, {map: textures.fabric(tint, seed), color: '#ffffff', roughness: 0.92, family: 'fabric'});
  const ceramic = (tint: string) => material(`ceramic:${tint}`, {color: tint, roughness: 0.42, family: 'ceramic'});
  const leaf = material('foliage', {map: textures.paper('#5d8a4e', 258), color: '#ffffff', roughness: 0.8, family: 'flower'});
  const brass = material('brass', {color: '#c9a24a', roughness: 0.3, metalness: 0.7, family: 'metal'});

  const plaster = PAL.plasterWarm;
  buildWall(kit, {name: 'north wall', axis: 'z', at: -D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [], plaster, seed: 1511, inward: 1, dadoHeight: 0.9, dadoTint: PAL.indigoDeep});
  buildWall(kit, {name: 'south wall', axis: 'z', at: D / 2, from: -W / 2, to: W / 2, floorY: 0, height: H, holes: [{u0: 0.4, u1: 1.3, v0: 0, v1: 2.1}], plaster, seed: 1512, inward: -1, dadoHeight: 0.9, dadoTint: PAL.indigoDeep});
  buildWall(kit, {name: 'west wall', axis: 'x', at: -W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [], plaster, seed: 1513, inward: 1, dadoHeight: 0.9, dadoTint: PAL.indigoDeep});
  buildWall(kit, {name: 'east wall', axis: 'x', at: W / 2, from: -D / 2, to: D / 2, floorY: 0, height: H, holes: [{u0: -1.3, u1: 0.3, v0: 0.85, v1: 2.25}], plaster, seed: 1514, inward: -1, dadoHeight: 0.9, dadoTint: PAL.indigoDeep});
  buildFloorCeiling(kit, W, D, H, textures.planks('#b98352', 1521), PAL.plasterWarm, 1522);
  const ceilingOwner = kit.owners.find(o => o.name === 'ceiling')!;
  kit.box(ceilingOwner, 'ceiling beam', wood(PAL.woodDark), [0, H - 0.12, 0], [0.16, 0.22, D - 0.2], {tile: 0.6});

  // Window on the east wall with curtains and a view to the street.
  kit.window('window-playroom', [W / 2, -0.5], [-1, 0], 1.6, 0.85, 2.25, 15);

  // Rug with cushions, centre of the room.
  const rug = kit.owner('playroom rug', 'floor', {});
  kit.box(rug, 'playroom rug', material('rug:playroom', {map: textures.rug(PAL.cream, PAL.marigold, PAL.turquoise, PAL.rose), color: '#ffffff', roughness: 0.96, family: 'fabric'}), [0.1, 0.012, 0.2], [3.4, 0.02, 2.4], {tile: 1.3, cast: false});

  // Low play table with a board game, cards and three stools.
  const table = kit.owner('play table', 'furniture', {dims: {type: 'table', topY: 0.5}, contact: true});
  kit.cyl(table, 'table top', wood(PAL.woodMid), [0.3, 0.48, 0.2], 0.62, 0.62, 0.05, 28);
  kit.cyl(table, 'table pedestal', wood(PAL.woodDark), [0.3, 0.24, 0.2], 0.07, 0.1, 0.46, 12);
  kit.cyl(table, 'table foot', wood(PAL.woodDark), [0.3, 0.02, 0.2], 0.3, 0.32, 0.04, 16, {high: true});
  kit.contact(table, 0.3, 0.2, 1.4, 1.4);
  const game = kit.owner('board game', 'prop', {support: 'surface', supportY: 0.505});
  kit.box(game, 'game board', material('board', {map: textures.papel(PAL.indigo, PAL.cream, 1531), color: '#ffffff', roughness: 0.8, family: 'paper'}), [0.3, 0.52, 0.2], [0.5, 0.02, 0.5], {tile: 0.5});
  for (let i = 0; i < 6; i++) kit.cyl(game, 'game token', material(`token:${i}`, {color: [PAL.marigold, PAL.turquoise, PAL.rose, PAL.indigo, PAL.terracotta, PAL.green][i], roughness: 0.4, family: 'ceramic'}), [0.18 + (i % 3) * 0.12, 0.54, 0.12 + Math.floor(i / 3) * 0.14], 0.03, 0.03, 0.02, 12, {high: true});
  kit.box(game, 'card stack', material('card', {map: textures.paper('#f4ecdc', 1532), color: '#ffffff', roughness: 0.6, family: 'paper'}), [0.7, 0.53, 0.35], [0.16, 0.04, 0.22], {tile: 0.2});
  for (const [x, z] of [[0.3, -0.5], [-0.6, -0.1]] as Array<[number, number]>) {
    const st = kit.owner(`stool ${x}`, 'furniture', {dims: {type: 'stool', seatY: 0.3}, contact: true}, [0, 0, 0]);
    kit.cyl(st, 'stool seat', cloth([PAL.rose, PAL.turquoise, PAL.marigold][Math.abs(Math.round(x * 3)) % 3], 1533 + Math.round(x * 10)), [x, 0.3, z], 0.2, 0.2, 0.06, 16);
    kit.cyl(st, 'stool leg', wood(PAL.woodDark), [x, 0.14, z], 0.04, 0.04, 0.28, 8);
    kit.contact(st, x, z, 0.5, 0.5);
  }

  // Sofa on the north wall with cushions and a knit throw.
  const sofa = kit.owner('sofa', 'furniture', {dims: {type: 'sofa', height: 0.92, width: 1.9, depth: 0.85}, contact: true});
  const sofaCloth = cloth(PAL.indigo, 1541);
  kit.box(sofa, 'sofa base', sofaCloth, [-0.7, 0.24, -1.82], [1.9, 0.48, 0.85], {tile: 0.6});
  kit.box(sofa, 'sofa back', sofaCloth, [-0.7, 0.66, -2.1], [1.9, 0.6, 0.2], {tile: 0.6});
  for (const sx of [-1, 1]) kit.box(sofa, 'sofa arm', sofaCloth, [-0.7 + sx * 0.92, 0.5, -1.8], [0.16, 0.56, 0.85], {tile: 0.6});
  kit.box(sofa, 'seat cushion', cloth(PAL.marigold, 1542), [-0.7, 0.52, -1.7], [1.5, 0.12, 0.6], {tile: 0.5});
  kit.sphere(sofa, 'throw pillow', cloth(PAL.terracotta, 1543), [-1.3, 0.72, -1.9], [0.2, 0.18, 0.08], 12);
  kit.box(sofa, 'knit throw', cloth(PAL.turquoise, 1544), [0.25, 0.62, -1.9], [0.5, 0.04, 0.45], {tile: 0.6, high: true});
  for (const sx of [-1, 1]) kit.box(sofa, 'sofa foot', wood(PAL.woodDark), [-0.7 + sx * 0.82, 0.04, -1.9], [0.08, 0.08, 0.08], {tile: 0.2, high: true});
  kit.contact(sofa, -0.7, -1.82, 2.0, 1.0);

  // Toy shelf on the west wall, kept low, with blocks, a train, plush animals and an alebrije figure.
  const toys = kit.owner('toy shelf', 'furniture', {dims: {type: 'shelf', height: 1.5}, contact: true});
  kit.box(toys, 'toy shelf carcass', wood(PAL.woodMid), [-2.8, 0.75, -0.6], [0.36, 1.5, 1.6], {tile: 0.6});
  for (let s = 0; s < 3; s++) kit.box(toys, 'toy shelf board', wood(PAL.woodLight), [-2.6, 0.3 + s * 0.5, -0.6], [0.32, 0.03, 1.56], {tile: 0.4, high: true});
  kit.contact(toys, -2.8, -0.6, 0.5, 1.8);
  const toyItems = kit.owner('toy items', 'prop', {support: 'surface', supportY: 0.3});
  kit.box(toyItems, 'wooden block', material('block:r', {color: PAL.terracotta, roughness: 0.6, family: 'wood'}), [-2.6, 0.36, -1.2], [0.2, 0.12, 0.2], {tile: 0.3});
  kit.box(toyItems, 'wooden block', material('block:b', {color: PAL.turquoise, roughness: 0.6, family: 'wood'}), [-2.6, 0.44, -1.2], [0.14, 0.12, 0.14], {tile: 0.3});
  kit.box(toyItems, 'train body', material('train', {color: PAL.marigold, roughness: 0.5, family: 'wood'}), [-2.6, 0.84, -0.6], [0.26, 0.14, 0.7], {tile: 0.4});
  kit.cyl(toyItems, 'train funnel', material('train-dark', {color: PAL.indigoDeep, roughness: 0.5, family: 'wood'}), [-2.6, 0.97, -0.84], 0.04, 0.04, 0.12, 10, {high: true});
  for (const [z, c] of [[-0.2, PAL.rose], [0.1, PAL.green]] as Array<[number, string]>) {
    kit.sphere(toyItems, 'plush head', cloth(c, 1551 + Math.round(z * 10)), [-2.6, 1.2, z], [0.1, 0.1, 0.1], 12);
    kit.sphere(toyItems, 'plush body', cloth(c, 1553 + Math.round(z * 10)), [-2.6, 1.1, z], [0.12, 0.13, 0.11], 12, {high: true});
  }
  kit.sphere(toyItems, 'alebrije body', material('alebrije', {color: PAL.turquoiseDeep, roughness: 0.5, family: 'ceramic'}), [-2.6, 1.46, 0.6], [0.12, 0.14, 0.1], 12);
  kit.sphere(toyItems, 'alebrije stripe', material('alebrije-stripe', {color: PAL.marigold, roughness: 0.5, family: 'ceramic'}), [-2.6, 1.5, 0.6], [0.1, 0.08, 0.1], 10, {high: true});

  // Wall papel and chalk-style mural on the north wall above the sofa; a kite on the west wall.
  const mural = kit.owner('papel mural', 'decor', {support: 'wall', dims: {type: 'mural'}});
  kit.card(mural, 'papel picado mural', material('papel:mural', {map: textures.papel(PAL.rose, PAL.cream, 1561), color: '#ffffff', roughness: 0.88, family: 'paper'}), [-0.7, 2.0, -2.18], 1.6, 0.9, [0, 0, 0]);
  kit.card(mural, 'mural frame panel', material('indigo-panel', {map: textures.wainscot(PAL.indigoDeep, 1562), color: '#ffffff', roughness: 0.8, family: 'paint'}), [1.7, 1.8, -2.18], 1.0, 0.9, [0, 0, 0]);
  const kite = kit.owner('kite', 'decor', {support: 'wall', dims: {type: 'kite'}});
  kit.card(kite, 'kite sail', material('kite', {map: textures.papel(PAL.turquoise, PAL.marigold, 1563), color: '#ffffff', roughness: 0.85, family: 'paper'}), [-2.9, 1.9, 1.2], 0.6, 0.6, [0, Math.PI / 2, Math.PI / 4]);
  kit.box(kite, 'kite spar', wood(PAL.woodDark), [-2.88, 1.9, 1.2], [0.02, 0.02, 0.9], {tile: 0.1, high: true});

  // Rocking chair by the window (east side), angled toward the room.
  const rock = kit.owner('rocking chair', 'furniture', {dims: {type: 'rocking-chair', seatY: 0.42}, contact: true});
  kit.box(rock, 'rocker seat', wood(PAL.woodMid), [2.2, 0.42, 0.7], [0.56, 0.06, 0.56], {tile: 0.4});
  kit.box(rock, 'rocker back', wood(PAL.woodMid), [2.46, 0.8, 0.7], [0.06, 0.74, 0.5], {tile: 0.4});
  kit.box(rock, 'rocker cushion', cloth(PAL.marigold, 1571), [2.2, 0.47, 0.7], [0.5, 0.08, 0.5], {tile: 0.5, high: true});
  kit.box(rock, 'rocker runner', wood(PAL.woodDark), [2.2, 0.12, 0.7], [0.66, 0.04, 0.06], {tile: 0.2});
  kit.box(rock, 'rocker runner', wood(PAL.woodDark), [2.2, 0.12, 1.0], [0.66, 0.04, 0.06], {tile: 0.2});
  for (const sz of [0.45, 0.95]) kit.box(rock, 'rocker post', wood(PAL.woodDark), [2.2 - 0.22, 0.25, sz], [0.05, 0.3, 0.05], {tile: 0.2, high: true});
  kit.contact(rock, 2.2, 0.7, 0.9, 0.8);

  // Floor corners: a potted plant (north-east), a basket of balls (south-west), a basket by the sofa.
  const plant = kit.owner('plant north-east', 'decor', {support: 'floor', dims: {type: 'plant'}});
  kit.cyl(plant, 'plant pot', ceramic(PAL.marigoldDeep), [2.5, 0.22, -1.7], 0.22, 0.18, 0.44, 16);
  for (let i = 0; i < 8; i++) if (!low || i < 4) kit.sphere(plant, 'leaf cluster', leaf, [2.5 + Math.cos(i * 1.7) * 0.2, 0.8 + (i % 3) * 0.14, -1.7 + Math.sin(i * 1.7) * 0.2], [0.16, 0.13, 0.15], 10, {high: true});
  kit.contact(plant, 2.5, -1.7, 0.5, 0.5);
  const balls = kit.owner('ball basket', 'prop', {support: 'floor', dims: {type: 'basket'}});
  kit.cyl(balls, 'ball basket', material('basket-weave3', {map: textures.wood('#8b5b36', '#c9925a', 1581), color: '#ffffff', roughness: 0.85, family: 'wood'}), [-2.2, 0.2, 1.5], 0.26, 0.22, 0.4, 16);
  kit.sphere(balls, 'ball', material('ball-r', {color: PAL.rose, roughness: 0.5, family: 'ceramic'}), [-2.2, 0.46, 1.5], [0.09, 0.09, 0.09], 12);
  kit.sphere(balls, 'ball', material('ball-t', {color: PAL.turquoise, roughness: 0.5, family: 'ceramic'}), [-2.1, 0.44, 1.6], [0.08, 0.08, 0.08], 12, {high: true});
  kit.contact(balls, -2.2, 1.5, 0.6, 0.6);

  const plantNW = kit.owner('plant north-west', 'decor', {support: 'floor', dims: {type: 'plant'}});
  kit.cyl(plantNW, 'plant pot', ceramic(PAL.terracotta), [-2.4, 0.24, -1.7], 0.24, 0.2, 0.48, 16);
  for (let i = 0; i < 9; i++) if (!low || i < 4) kit.sphere(plantNW, 'leaf cluster', leaf, [-2.4 + Math.cos(i * 1.4) * 0.22, 0.9 + (i % 3) * 0.15, -1.7 + Math.sin(i * 1.4) * 0.22], [0.17, 0.14, 0.16], 10, {high: true});
  kit.contact(plantNW, -2.4, -1.7, 0.55, 0.55);

  // Ceiling: a papel garland strung across the room, and a paper lantern over the play table.
  const garland = kit.owner('papel garland', 'decor', {support: 'ceiling', dims: {type: 'garland'}});
  const cols = [PAL.rose, PAL.marigold, PAL.turquoise, PAL.indigo, PAL.terracotta];
  for (let i = 0; i < 5; i++) {
    const x = -1.8 + i * 0.9;
    kit.card(garland, 'papel flag', material(`papel:flag${i}`, {map: textures.papel(cols[i], PAL.cream, 1591 + i), color: '#ffffff', roughness: 0.88, family: 'paper'}), [x, 2.52, 0.3], 0.34, 0.3, [0, 0, 0]);
  }
  kit.box(garland, 'garland cord', wood(PAL.woodDark), [0, 2.68, 0.3], [4.6, 0.012, 0.012], {tile: 0.1, high: true});
  const lantern = kit.owner('paper lantern', 'prop', {support: 'ceiling', dims: {type: 'light-fixture'}});
  kit.cyl(lantern, 'lantern cord', wood(PAL.woodDark), [0.3, 2.4, 0.2], 0.008, 0.008, 0.6, 6);
  kit.sphere(lantern, 'lantern shade', material('lantern2', {map: textures.papel(PAL.marigold, PAL.cream, 1600), color: '#ffffff', roughness: 0.9, family: 'paper', emissive: '#ffb35c', emissiveIntensity: 0.35}), [0.3, 2.1, 0.2], [0.3, 0.24, 0.3], 16, {cast: false});
  kit.pointLight('#ffb35c', 1.4, [0.3, 2.0, 0.2], 4.4, 'lantern light');

  // Light: the window sun from the east, shadows from the table and the sofa.
  kit.keyLight('#ffd08a', 1.5, [4.2, 3.2, -1.2], [0, 0.4, 0], 1024);
  kit.keyLight('#7fa7c8', 0.2, [-2.5, 2.8, -2.2], [0, 0, 0], 512).castShadow = false;

  // Floor cushions under the two children.
  const cushions = kit.owner('floor cushions', 'furniture', {dims: {type: 'cushion', height: 0.2}, contact: true});
  kit.box(cushions, 'cushion', cloth(PAL.marigold, 1601), [0.1, 0.1, 1.0], [0.5, 0.18, 0.5], {tile: 0.5});
  kit.box(cushions, 'cushion', cloth(PAL.turquoise, 1602), [1.05, 0.1, 0.95], [0.52, 0.18, 0.52], {tile: 0.5});
  kit.contact(cushions, 0.58, 0.98, 2.2, 1.0);

  // People: two children on the floor cushions at the play table, the mother on the sofa.
  buildPerson(kit, {id: 'child-a', x: 0.1, z: 1.0, yaw: Math.PI, height: 1.15, pose: 'seated', seatY: 0.3, age: 'child', skin: SKIN[0], hair: HAIR[0], hairStyle: 'long', top: PAL.turquoise, bottom: PAL.indigoDeep, featured: true});
  buildPerson(kit, {id: 'child-b', x: 1.05, z: 0.95, yaw: Math.PI, height: 1.25, pose: 'seated', seatY: 0.3, age: 'child', skin: SKIN[1], hair: HAIR[1], hairStyle: 'short', top: PAL.marigold, bottom: PAL.woodDark, featured: true});
  buildPerson(kit, {id: 'mother', x: -0.7, z: -1.72, yaw: 0, height: 1.66, pose: 'seated', seatY: 0.56, age: 'adult', skin: SKIN[2], hair: HAIR[0], hairStyle: 'long', top: PAL.rose, bottom: PAL.indigoDeep, featured: true});

  // Doorway (south wall) and its frame.
  const door = kit.owner('doorway south', 'wall', {dims: {type: 'doorway', width: 0.9, height: 2.1}});
  kit.box(door, 'door frame left', wood(PAL.woodDark), [0.36, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door frame right', wood(PAL.woodDark), [1.34, 1.1, D / 2 - 0.05], [0.08, 2.2, 0.12], {tile: 0.2});
  kit.box(door, 'door lintel', wood(PAL.woodDark), [0.85, 2.16, D / 2 - 0.05], [1.06, 0.08, 0.12], {tile: 0.2});

  return {
    number: 15,
    id: 'playroom',
    label: 'Upstairs playroom',
    roomType: 'family',
    quality,
    root: kit.root,
    kit,
    bounds: {minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2, floorY: 0, ceilingY: H},
    camera: {position: [-1.2, 1.55, 1.1], target: [1.8, 0.9, -1.2], fov: FOV_PLAYROOM, near: 0.08},
    focal: 'play table',
    interactions: [
      {id: 'play-table', owner: 'play table', position: [0.3, 0.5, 0.2]},
      {id: 'toy-shelf', owner: 'toy shelf', position: [-2.6, 0.9, -0.6]},
    ],
    doorway: {id: 'doorway-south', centre: [0.85, D / 2], width: 0.9, height: 2.1, wall: 'z', inward: [0, -1]},
    route: [[0.85, 1.8], [0.6, 1.0], [0.3, 0.2]],
    dispose() {
      // Geometry and materials are module-cached across builds, so disposal only detaches the room from its parent.
      kit.root.removeFromParent();
    },
  };
}
