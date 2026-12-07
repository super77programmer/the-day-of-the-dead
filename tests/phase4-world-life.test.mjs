import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';
import {blockedAt,journeyPose,stops} from '../src/world/journey.mjs';
import {townConcerts,concertSongs,buildMusicScore} from '../src/music-scores.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){const resolved=path.resolve(path.dirname(file),specifier);target=path.extname(resolved)==='.mjs'?pathToFileURL(resolved).href:await sourceURL(path.extname(resolved)?resolved:resolved+'.ts');}
    else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

const scene=new THREE.Scene();
const world=createNeighborhood(scene);

test('four town & afterlife concerts are defined cleanly alongside ordered Plaza Concert YouTube IDs', () => {
  assert.equal(townConcerts.length, 4);
  assert.deepEqual(townConcerts.map(c => c.id), ['concert', 'concert-market', 'concert-plazuela', 'concert-afterlife']);
  assert.deepEqual(concertSongs.map(s => s.id), ['S2eXKEOw1BU', 'OnFEO6_OrYc']);
  for (const concert of townConcerts) {
    if (concert.trackId) {
      const built = buildMusicScore(concert.trackId);
      assert.ok(built.score.length > 0 && built.period > 0, `valid track ${concert.trackId}`);
    }
  }
});

test('Phase 4 neighborhood builds new concerts, dance upgrades, burial mound, vaults, and zero extra PointLights', () => {
  const stopMap = new Map(stops.map(s => [s.id, journeyPose(s.progress).position]));
  const hotspotById = new Map(world.hotspots.map(h => [h.id, h]));
  for (const id of ['concert', 'concert-market', 'concert-plazuela', 'concert-afterlife', 'burial-vigil']) {
    assert.ok(hotspotById.has(id), `hotspot ${id} is registered`);
  }

  // Distance check from each relevant stop so hotspots actually appear in 3D view.
  const marketStop = new THREE.Vector3(...stopMap.get('market'));
  assert.ok(hotspotById.get('concert-market').position.distanceTo(marketStop) < 9, 'concert-market reachable from market stop');
  const plazuelaStop = new THREE.Vector3(...stopMap.get('plazuela'));
  assert.ok(hotspotById.get('concert-plazuela').position.distanceTo(plazuelaStop) < 9, 'concert-plazuela reachable from plazuela stop');
  const gravesStop = new THREE.Vector3(...stopMap.get('graves'));
  assert.ok(hotspotById.get('burial-vigil').position.distanceTo(gravesStop) < 9, 'burial-vigil reachable from graves stop');

  // Verify named Phase 4 features across dynamic actors and solid colliders, keeping PointLights <= 8.
  let pointLightCount = 0;
  const names = new Set();
  scene.traverse(obj => {
    if (obj instanceof THREE.PointLight) pointLightCount++;
    if (obj.name) names.add(obj.name);
  });
  const colliderNames = new Set(world.colliders.map(c => c.name));
  assert.ok(pointLightCount <= 8, `neighborhood PointLights stay <= 8 (got ${pointLightCount})`);
  for (const expected of [
    'Market concert singer',
    'Market concert guitarist',
    'Market concert trumpeter',
    'Lantern market dancer',
    'Plaza folklorico dancer',
    'Plaza marigold alebrije',
    'Kneeling mourner',
  ]) {
    assert.ok(names.has(expected), `expected dynamic 3D object "${expected}" exists`);
  }
  for (const expectedCollider of [
    'lantern market concert stage',
    'burial grave timber surround',
    'burial wooden cross',
    'cemetery family vault',
  ]) {
    assert.ok(colliderNames.has(expectedCollider), `expected static solid "${expectedCollider}" exists`);
  }

  // Verify guided route clearances against all colliders including new stages, burial mound & vaults.
  const routePosition = new THREE.Vector3();
  for (let i = 0; i <= 10000; i++) {
    const p = journeyPose(i / 10000).position;
    world.prepareNavigation(routePosition.fromArray(p));
    assert.equal(blockedAt(p[0], p[2], world.colliders, 0.24, p[1]), false, `route step ${i} (${p[0].toFixed(2)},${p[2].toFixed(2)}) clear of solids`);
  }

  // Verify dynamic animation works at plaza & market and freezes cleanly when motion=false.
  const camPlaza = new THREE.Vector3(0, 1.75, -36);
  world.update(1.0, 0.9, true, true, camPlaza);
  const dancerPosA = scene.getObjectByName('Plaza folklorico dancer').position.clone();
  world.update(2.2, 0.9, true, true, camPlaza);
  const dancerPosB = scene.getObjectByName('Plaza folklorico dancer').position.clone();
  assert.ok(dancerPosA.distanceTo(dancerPosB) > 0.01, 'plaza folklorico dancers animate dynamically');

  // Freeze test when motion=false.
  world.update(8.0, 0.9, false, true, camPlaza);
  const frozenPosA = scene.getObjectByName('Plaza folklorico dancer').position.clone();
  world.update(14.0, 0.9, false, true, camPlaza);
  const frozenPosB = scene.getObjectByName('Plaza folklorico dancer').position.clone();
  assert.equal(frozenPosA.distanceTo(frozenPosB), 0, 'motion=false freezes plaza dancers');
});

test('World of the Dead expands with Grand Afterlife Plaza, Ofrenda Customs, waterfalls & giant Alebrije', () => {
  const wotdScene = new THREE.Scene();
  const wotd = createWorldOfTheDead(wotdScene, world.p);
  assert.ok(wotd.terraceBounds && wotd.plazaBounds, 'exposes both terraceBounds and plazaBounds');
  assert.equal(wotd.plazaBounds.x, 58);
  assert.equal(wotd.plazaBounds.z, -126);

  const names = new Set();
  wotd.root.traverse(o => { if (o.name) names.add(o.name); });
  assert.ok(names.has('Grand Afterlife Plaza'));
  assert.ok(names.has('Gran Alebrije Guardián'));

  wotd.setVisible(true);
  const giant = wotd.root.getObjectByName('Gran Alebrije Guardián');
  wotd.update(1.0, true, 1, 1, 0, 1);
  const pos1 = giant.position.clone();
  wotd.update(3.5, true, 1, 1, 0, 1);
  const pos2 = giant.position.clone();
  assert.ok(pos1.distanceTo(pos2) > 1.0, 'Gran Alebrije Guardián soars dynamically across the afterlife plaza');
  wotd.dispose();
});
