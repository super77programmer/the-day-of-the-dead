// Character views for the remaster. Each view builds one room or street headlessly with the
// shipped builders, and reports the characters it contains as audit records. The default camera
// of each view is listed here, and the same list is what the browser screenshots should use.
import * as T from 'three';
import {load, ROOT} from './loader.mjs';
import {animationChanged, snapshotTransforms} from './audit.mjs';

const dummyCamera = new T.Vector3(0, 1.7, -28);

/**
 * Every visible mesh of a sculpted face, placed in the head's own coordinates and tagged by role.
 * addHead() puts only head parts in its face group: the first mesh is the skin, the vertex-coloured
 * detail material is the eyes, brows and lips, and any other material is hair (or paint).
 */
export function headFromFace(face, roles) {
  face.updateMatrixWorld(true);
  const meshes = [];
  face.traverse(object => { if (object instanceof T.Mesh && object.visible !== false) meshes.push(object); });
  const skin = meshes[0]?.material;
  const out = [];
  for (const object of meshes) {
    let role = 'hair';
    if (object.material === skin) role = 'skin';
    else if (object.material === roles.detail) role = 'detail';
    else if (roles.paint && object.material === roles.paint) role = 'paint';
    const local = new T.Matrix4();
    let node = object;
    while (node && node !== face) { local.premultiply(node.matrix); node = node.parent; }
    out.push({role, geometry: object.geometry.clone().applyMatrix4(local)});
  }
  return out;
}

export const VIEWS = [
  {
    id: 'civic-plaza', label: 'Civic plaza (covered market hall)', room: 'plaza',
    camera: {position: [0, 1.6, 4.8], target: [0, 1.45, -6]},
  },
  {
    id: 'civic-artisans', label: 'Artisan workshops (loom, clay, paint, carving)', room: 'artisans',
    camera: {position: [0, 1.6, 4.8], target: [0, 1.45, -6]},
  },
  {
    id: 'civic-town-hall', label: 'Town hall (council dais)', room: 'town-hall',
    camera: {position: [0, 1.6, 6.2], target: [0, 1.45, -6.5]},
  },
  {
    id: 'civic-church', label: 'Church nave (pews, chancel)', room: 'church',
    camera: {position: [0, 1.6, 11.8], target: [0, 1.5, -9.5]},
  },
  {
    id: 'civic-musicians-hall', label: 'Musicians hall (stage and audience)', room: 'musicians-hall',
    camera: {position: [0, 1.6, 4.8], target: [0, 1.4, -4.6]},
  },
  {
    id: 'market-sugar-skull-workshop', label: 'Market: sugar-skull workshop', market: 'sugar-skull-workshop',
    camera: {position: [0, 1.6, 2.1], target: [0, 1.35, -4.9]},
  },
  {
    id: 'market-lantern-shop', label: 'Market: lantern shop', market: 'lantern-shop',
    camera: {position: [0, 1.6, 2.1], target: [0, 1.35, -4.9]},
  },
  {
    id: 'market-panaderia', label: 'Market: panaderia', market: 'panaderia',
    camera: {position: [0, 1.6, 2.1], target: [0, 1.35, -4.9]},
  },
  {
    id: 'market-fonda-kitchen', label: 'Market: fonda kitchen', market: 'fonda-kitchen',
    camera: {position: [0, 1.6, 1.4], target: [0, 1.35, -2.6]},
  },
  {
    id: 'market-flower-stall', label: 'Market: flower stall', market: 'flower-stall',
    camera: {position: [0, 1.6, 1.4], target: [0, 1.35, -2.6]},
  },
  {
    id: 'home-family-house', label: 'Home: family room', home: 'family-house',
    camera: {position: [-10.5, 2.7, -9.6], target: [-10.5, 1.2, -11.65]},
  },
  {
    id: 'home-kitchen', label: 'Home: kitchen', home: 'kitchen',
    camera: {position: [-20.4, 2.7, -9.6], target: [-20.4, 1.2, -11.65]},
  },
  {
    id: 'home-ofrenda-room', label: 'Home: ofrenda room', home: 'ofrenda-room',
    camera: {position: [24.65, 2.7, -11.3], target: [24.65, 1.2, -13.35]},
  },
  {
    id: 'home-bedroom', label: 'Home: bedroom', home: 'bedroom',
    camera: {position: [-10.5, 4.9, -11.9], target: [-10.5, 4.5, -14.05]},
  },
  {
    id: 'home-courtyard', label: 'Home: courtyard', home: 'courtyard',
    camera: {position: [-10.5, 2.5, -3.8], target: [-10.5, 1.2, -6.9]},
  },
  {
    id: 'street-life', label: 'Calle de las Flores: district street life', street: 'life',
    camera: {position: [-2.0, 1.6, -15.0], target: [-2.2, 1.2, -22.0]},
  },
  {
    id: 'street-neighbors', label: 'Town neighbours walking the sidewalks', street: 'neighbors',
    camera: {position: [-48.0, 1.7, -36.0], target: [-54.34, 1.2, -36.0]},
  },
  {
    id: 'plaza-band', label: 'Plaza mariachi band', street: 'band',
    camera: {position: [-7.0, 1.7, -35.5], target: [-7.0, 1.2, -43.5]},
  },
  {
    id: 'shared-residents', label: 'Shared resident gallery (every household costume)', street: 'residents',
    camera: {position: [0, 1.6, 6.0], target: [0, 1.2, 0]},
  },
];

/** Counts the meshes under `root` whose name matches `pattern`. Instanced batches count once each. */
function meshesNamed(root, pattern) {
  let n = 0;
  root.traverse(object => { if ((object instanceof T.Mesh || object instanceof T.InstancedMesh) && pattern.test(object.name)) n++; });
  return n;
}

/** The audit record for one articulated figure, read from the figure itself. */
function humanRecord(family, human) {
  const a = human.audit();
  return {
    family, kind: 'human', count: 1, root: a.root, head: a.head, clothing: a.clothing, plainBoxBody: false,
    hands: a.hands, shoes: a.shoes, contact: a.contact, drawCalls: a.drawCalls,
    animate: t => human.update(t, true),
  };
}

/** Builds the scene for a view and returns {root, records} where each record is one audit family or figure. */
export async function buildView(view) {
  const palette = await (await load('src/world/materials.ts')).createPalette();
  if (view.room) return civicView(view);
  if (view.market) return marketView(view, palette);
  if (view.home) return homeView(view);
  if (view.street) return streetView(view, palette);
  throw new Error(`unknown view ${view.id}`);
}

async function civicView(view) {
  const {loadCivicInterior} = await load('src/interiors/civic/index.ts');
  const interior = await loadCivicInterior(view.room);
  const root = new T.Group();
  root.add(interior.group);
  const records = interior.humans.map(human => humanRecord(`civic figure · ${view.room}`, human));
  return {root, records};
}

async function marketView(view, palette) {
  const {buildMarketInterior} = await load('src/interiors/market/build.ts');
  const {marketInteriorSite} = await load('src/interiors/market/catalog.ts');
  const site = marketInteriorSite(view.market);
  const root = new T.Group();
  const built = buildMarketInterior(root, palette, site);
  const records = built.humans.map(human => humanRecord(`market people · ${view.market}`, human));
  return {root, records};
}

async function homeView(view) {
  const {buildHomeInteriorDetail} = await load('src/interiors/home/details.ts');
  const root = new T.Group();
  const handle = buildHomeInteriorDetail(view.home, root);
  handle.group.visible = true;
  const records = [humanRecord(`home household member · ${view.home}`, handle.figure)];
  return {root, records};
}

async function streetView(view, palette) {
  const root = new T.Group();
  if (view.street === 'life') {
    const {createStreetLife, lifeStations, streetBodyShape} = await load('src/world/street-life.ts');
    const life = createStreetLife(root, palette);
    const adults = lifeStations.filter(s => s.role !== 'play').reduce((n, s) => n + s.count, 0);
    const children = lifeStations.filter(s => s.role === 'play').reduce((n, s) => n + s.count, 0);
    // Draws per family: the family's own instanced parts (shared props are not a character family).
    const adultDraws = meshesNamed(life.root, /Street life · (adult|contact)/);
    const childDraws = meshesNamed(life.root, /Street life · child/);
    const records = [
      {family: 'street life · adults', kind: 'crowd', count: adults, root: life.root, head: life.faces.adult, clothing: ['shirt', 'trousers'], plainBoxBody: streetBodyShape === 'box', hands: 2, shoes: 2, contact: adultDraws > 0, animate: t => life.update(t, true, dummyCamera, undefined, 0, 1), drawCalls: adultDraws},
      {family: 'street life · children', kind: 'crowd', count: children, root: life.root, head: life.faces.child, clothing: ['shirt', 'trousers'], plainBoxBody: streetBodyShape === 'box', hands: 2, shoes: 2, contact: adultDraws > 0, animate: t => life.update(t, true, dummyCamera, undefined, 0, 1), drawCalls: childDraws},
    ].filter(r => r.count > 0);
    return {root, records};
  }
  if (view.street === 'neighbors') {
    const {buildStreetNeighbors} = await load('src/world/street-neighbors.ts');
    const {streetWalkers} = await load('src/world/street-neighbor-motion.mjs');
    const crowd = buildStreetNeighbors(root, palette);
    const records = [{
      family: 'town neighbours', kind: 'crowd', count: streetWalkers.length, root: crowd.root, head: crowd.faces,
      clothing: ['shirt', 'trousers'], plainBoxBody: false, hands: 2, shoes: 2, contact: meshesNamed(crowd.root, /contact shadows/) > 0,
      animate: t => crowd.update(t, true, new T.Vector3(-48, 1.7, -36)), drawCalls: meshesNamed(crowd.root, /.*/),
    }];
    return {root, records};
  }
  if (view.street === 'band') {
    const {buildPlazaBand} = await load('src/world/plaza-band.ts');
    const band = buildPlazaBand(root);
    const figureMeshes = meshesNamed(band.group, /.*/);
    const records = [{
      family: 'plaza band', kind: 'human', count: band.figureCount, root: band.group, head: band.faces,
      clothing: ['shirt', 'trousers'], plainBoxBody: false, hands: meshesNamed(band.group, / hand (left|right)$/) / band.figureCount,
      shoes: 2, contact: meshesNamed(band.group, / contact shadow$/) > 0,
      animate: t => band.update(t, new T.Vector3(-7, 1.7, -35.5), true), drawCalls: Math.round(figureMeshes / band.figureCount),
    }];
    return {root, records};
  }
  if (view.street === 'residents') {
    const {createEverydayResident} = await load('src/world/everyday-resident.ts');
    const {updateCharacterLife} = await load('src/world/anatomy.ts');
    const records = [];
    for (let v = 0; v < 8; v++) {
      const resident = createEverydayResident(palette, palette.blue, v);
      resident.group.position.set(-4.2 + v * 1.2, 0, 0);
      root.add(resident.group);
      const audit = resident.audit();
      records.push({
        family: 'shared resident', kind: 'human', count: 1, root: resident.group, head: audit.head,
        clothing: audit.clothing, plainBoxBody: false, hands: audit.hands, shoes: audit.shoes, contact: audit.contact,
        drawCalls: audit.drawCalls, animate: t => { resident.update(t, true); updateCharacterLife(t, true, resident.group); },
      });
    }
    return {root, records};
  }
  throw new Error(`unknown street ${view.street}`);
}

/** Runs one view for both viewports' cameras: builds, measures animation, and returns records. */
export async function prepareView(view) {
  const {root, records} = await buildView(view);
  root.updateMatrixWorld(true);
  for (const record of records) {
    if (!record.animate) {
      record.animated = false;
      continue;
    }
    const before = snapshotTransforms(record.root);
    record.animate(1.3);
    record.animate(2.7);
    record.root.updateMatrixWorld(true);
    const after = snapshotTransforms(record.root);
    record.animated = animationChanged(before, after);
    record.animate(0);
    record.root.updateMatrixWorld(true);
  }
  return {id: view.id, label: view.label, root, records, camera: view.camera};
}

export {ROOT};
