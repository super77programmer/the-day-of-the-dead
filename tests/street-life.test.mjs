import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import * as T from 'three';
import ts from 'typescript';
import {sourceURL} from './helpers/source-loader.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

async function loadStreetLife(){
  return import(await sourceURL(new URL('../src/world/street-life.ts', import.meta.url).pathname));
}

const palette = Object.fromEntries(['cream','ochre','rose','teal','blue','terra','dark','wood','iron','green','white'].map((name,i)=>[name,new T.MeshStandardMaterial({color:new T.Color().setHSL(i/11,.35,.4)})]));

test('street life stations staff every exterior district on a progress schedule', async() => {
  const {lifeStations, lifeRoleCaps, districtLifeRoles, MAX_ACTIVE_ACTORS} = await loadStreetLife();
  const ids = new Set(lifeStations.map(s=>s.id));
  assert.equal(ids.size, lifeStations.length, 'station ids are unique');
  for(const s of lifeStations){
    assert.ok(['street','celebration','plaza','supper','plazuela','market','avenue','cemetery','artisan'].includes(s.district), `${s.district} is a known district`);
    assert.ok(['sweep','cook','hang','guitar','dance','chat','basket','play','wave'].includes(s.role), `${s.role} is a known role`);
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z), `${s.id} sits at finite coordinates`);
    assert.ok(s.activeTo > s.activeFrom && s.activeFrom >= 0 && s.activeTo <= 1, `${s.id} has a sane progress window`);
  }
  const byDistrict = new Map();
  for(const s of lifeStations) byDistrict.set(s.district, (byDistrict.get(s.district)||0) + s.count);
  for(const d of ['street','celebration','plaza','supper','plazuela','market','avenue','artisan']) assert.ok(byDistrict.get(d), `${d} has scheduled life`);
  assert.equal(lifeStations.filter(s=>s.district==='cemetery').length, 0, 'the cemetery keeps its vigil');
  assert.deepEqual(districtLifeRoles('cemetery', 0.5), []);
  assert.deepEqual(districtLifeRoles('street', 0), ['sweep','wave','chat','basket']);
  assert.deepEqual(districtLifeRoles('market', 0.4), []);
  assert.deepEqual(districtLifeRoles('market', 0.5), ['cook','hang','sweep']);
  assert.deepEqual(districtLifeRoles('celebration', 0.34), []);
  assert.deepEqual(districtLifeRoles('celebration', 0.35), ['guitar','dance']);
  let potential = 0;
  for(const s of lifeStations) potential += s.count;
  assert.ok(potential > MAX_ACTIVE_ACTORS, 'the schedule asks for more actors than the global cap');
  for(let progress = 0; progress <= 1; progress += 0.01){
    const use = new Map();
    for(const s of lifeStations) if(progress >= s.activeFrom && progress <= s.activeTo) use.set(s.role, (use.get(s.role)||0) + s.count);
    for(const [role,n] of use) assert.ok(n <= lifeRoleCaps.get(role), `${role} exceeds its cap at progress ${progress}`);
  }
});

test('street life is instanced, capped, coloured and adds no lights', async() => {
  const {createStreetLife, MAX_ACTIVE_ACTORS, lifeRoleCaps} = await loadStreetLife();
  const parent = new T.Group();
  const life = createStreetLife(parent, palette);
  let meshes = 0, instances = 0, lights = 0;
  parent.traverse((o)=>{
    if(o instanceof T.Mesh){
      assert.ok(o instanceof T.InstancedMesh, `${o.name} is instanced`);
      assert.equal(o.castShadow, false);
      assert.equal(o.instanceMatrix.usage, T.DynamicDrawUsage);
      assert.ok(o.instanceColor, `${o.name} carries per-instance colours`);
      meshes++; instances += o.count;
    }
    if(o instanceof T.Light) lights++;
  });
  // R1 adds hair, sculpted faces, hands, shoes and contact shadows to the adult and child crowds: 27 batches, fixed whatever the population.
  assert.ok(meshes >= 12 && meshes <= 27, `${meshes} draw calls`);
  assert.equal(lights, 0, 'street life adds no scene lights');
  // R1 gives every walker hands, shoes, thighs, shins and two hair styles as instanced parts: 436 instances (was 280).
  assert.equal(instances, 436, `${instances} instances (adult bodies, children and props)`);
  const propByRole = new Map([['sweep','Street life · brooms'],['cook','Street life · market dough'],['hang','Street life · papel picado poles'],['guitar','Street life · guitars'],['basket','Street life · market baskets'],['play','Street life · children pennants']]);
  for(const [role, name] of propByRole){
    const mesh = [...parent.children].flatMap(g=>[...g.children]).find(o=>o.name === name);
    assert.ok(mesh instanceof T.InstancedMesh && mesh.count === lifeRoleCaps.get(role), `${role} prop batch missing or wrong size (${mesh?.count}, cap ${lifeRoleCaps.get(role)})`);
  }
  assert.equal(life.actors.length, 26, '26 scheduled residents');
  life.dispose();
});

test('progress windows gate which districts are alive', async() => {
  const {createStreetLife, MAX_ACTIVE_ACTORS} = await loadStreetLife();
  const camera = new T.Vector3(6, 1.7, -12);
  const life = createStreetLife(new T.Group(), palette);
  life.update(0, true, camera, undefined, 0, 1);
  const active = id => life.actors.some(a => a.active && a.station.id === id);
  assert.ok(active('sweep-bakery'), 'the bakery sweep is at work on arrival');
  assert.ok(active('wave-entrance'), 'the greeter waves at the entrance');
  assert.ok(life.actors.some(a => a.active && a.role === 'chat'), 'a visiting pair chats');
  assert.ok(!life.actors.some(a => a.active && a.role === 'cook'), 'the market stall is closed on arrival');
  assert.ok(!life.actors.some(a => a.active && a.role === 'guitar'), 'music starts mid-visit');

  const marketCam = new T.Vector3(36, 1.7, -46);
  const marketLife = createStreetLife(new T.Group(), palette);
  marketLife.update(1, true, marketCam, undefined, 0.5, 1);
  assert.ok(marketLife.actors.some(a => a.active && a.role === 'cook'), 'cooking is underway at mid-visit');
  assert.ok(marketLife.actors.some(a => a.active && a.role === 'hang'), 'papel picado is being tended');

  const artisanCam = new T.Vector3(56, 1.7, -70);
  const artisanLife = createStreetLife(new T.Group(), palette);
  artisanLife.update(1, true, artisanCam, undefined, 0.9, 1);
  assert.ok(artisanLife.actors.some(a => a.active && (a.role === 'sweep' || a.role === 'hang')), 'the artisan quarter is staffed late in the visit');

  const centreCam = new T.Vector3(0, 1.7, -30);
  const centreLife = createStreetLife(new T.Group(), palette);
  centreLife.update(1, true, centreCam, undefined, 1, 1);
  assert.equal(centreLife.actors.filter(a => a.active).length, MAX_ACTIVE_ACTORS, 'the global actor cap binds');
  life.dispose(); marketLife.dispose(); artisanLife.dispose(); centreLife.dispose();
});

test('walk cycles plant one foot at a time with a grounded stance', async() => {
  const {createStreetLife} = await loadStreetLife();
  const parent = new T.Group();
  const life = createStreetLife(parent, palette);
  const camera = new T.Vector3(6, 1.7, -12);
  life.update(0, true, camera, undefined, 0, 1);
  const actor = life.actors.find(a => a.active && a.role === 'sweep' && a.station.id === 'sweep-bakery');
  assert.ok(actor, 'the sweep is active near the camera');
  const shoes = [...parent.children].flatMap(g=>[...g.children]).find(o => o.name === 'Street life · adult shoes');
  assert.ok(shoes instanceof T.InstancedMesh);
  shoes.geometry.computeBoundingBox();
  const box = shoes.geometry.boundingBox;
  const m = new T.Matrix4();
  const soleCenter = (inst) => { shoes.getMatrixAt(inst, m); return m.elements[13]; };
  let onePlantedEveryFrame = true;
  for(let step = 0; step <= 400; step++){
    life.update(step / 10, true, camera, undefined, 0, 1);
    const s0 = soleCenter(actor.slot * 2), s1 = soleCenter(actor.slot * 2 + 1);
    assert.ok(s0 >= 0.02 && s1 >= 0.02, 'no shoe center drops below 2cm');
    if(Math.min(s0, s1) > 0.08) onePlantedEveryFrame = false;
  }
  assert.ok(onePlantedEveryFrame, 'one foot stays planted throughout the gait cycle');
  life.dispose();
});

test('approach and heading ease continuously with no teleports or snaps', async() => {
  const {createStreetLife} = await loadStreetLife();
  const parent = new T.Group();
  const life = createStreetLife(parent, palette);
  const camera = new T.Vector3(6, 1.7, -12);
  life.update(0, true, camera, undefined, 0, 1);
  const prev = life.actors.map(a => [a.x, a.z, a.yaw]);
  let maxStep = 0, maxTurn = 0;
  const TAU = Math.PI * 2;
  for(let step = 1; step <= 200; step++){
    life.update(step * 0.1, true, camera, undefined, 0, 1);
    for(let i = 0; i < life.actors.length; i++){
      const a = life.actors[i];
      if(!a.active) continue;
      maxStep = Math.max(maxStep, Math.hypot(a.x - prev[i][0], a.z - prev[i][1]));
      let turn = Math.abs(a.yaw - prev[i][2]);
      while(turn > Math.PI) turn = TAU - turn;
      maxTurn = Math.max(maxTurn, turn);
      prev[i] = [a.x, a.z, a.yaw];
    }
  }
  assert.ok(maxStep < 0.06, `positions step continuously (max ${maxStep.toFixed(4)})`);
  assert.ok(maxTurn < 0.6, `headings ease smoothly (max ${maxTurn.toFixed(4)})`);
  life.dispose();
});

test('motion pause freezes every actor exactly and resume continues', async() => {
  const {createStreetLife} = await loadStreetLife();
  const parent = new T.Group();
  const life = createStreetLife(parent, palette);
  const camera = new T.Vector3(6, 1.7, -12);
  const meshes = [...parent.children].flatMap(g=>[...g.children]).filter(o => o instanceof T.InstancedMesh);
  const snap = () => meshes.map(m => Array.from(m.instanceMatrix.array));
  life.update(1, true, camera, undefined, 0, 1);
  const moving = snap();
  for(let f = 2; f <= 20; f++) life.update(f, false, camera, undefined, 0, 1);
  assert.deepEqual(snap(), moving, 'motion off preserves every instance matrix exactly');
  life.update(20.05, true, camera, undefined, 0, 1);
  assert.notDeepEqual(snap(), moving, 'motion on resumes the animation');
  life.dispose();
});

test('view culling deactivates distant actors and inRoom hides the batch', async() => {
  const {createStreetLife} = await loadStreetLife();
  const life = createStreetLife(new T.Group(), palette);
  life.update(1, true, new T.Vector3(500, 1.7, 500), undefined, 0, 1);
  assert.ok(life.actors.every(a => !a.active), 'distant districts are not simulated');
  const wall = new T.Plane(new T.Vector3(1, 0, 0), -1000);
  const emptyFrustum = new T.Frustum(wall, wall, wall, wall, wall, wall);
  life.update(1, true, new T.Vector3(6, 1.7, -12), {frustum: emptyFrustum, far: 50}, 0, 1);
  assert.ok(life.actors.every(a => !a.active), 'frustum-culled districts are not simulated');
  const looking = new T.PerspectiveCamera(60, 1, .1, 100);
  looking.position.set(6, 1.7, -12);
  looking.lookAt(6, 1, -11.8);
  looking.updateMatrixWorld();
  const seeFrustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(looking.projectionMatrix, looking.matrixWorldInverse));
  life.update(1, true, new T.Vector3(6, 1.7, -12), {frustum: seeFrustum, far: 1000, inRoom: true}, 0, 1);
  assert.equal(life.group.visible, false);
  life.update(1, true, new T.Vector3(6, 1.7, -12), {frustum: seeFrustum, far: 1000, inRoom: false}, 0, 1);
  assert.equal(life.group.visible, true);
  life.dispose();
});

test('dispose releases shared geometry and materials exactly once', async() => {
  const {createStreetLife} = await loadStreetLife();
  const parent = new T.Group();
  const life = createStreetLife(parent, palette);
  // Each distinct geometry is released once, however many batches share it. Each material this life owns is released once;
  // the crowd's skin, hair and face materials belong to the shared figure builder and are left alone.
  let geometryDisposed = 0;
  const geometries = new Set(), materials = new Set(), owned = new Map();
  parent.traverse((o)=>{
    if(o.geometry) geometries.add(o.geometry);
    if(o.material) materials.add(o.material);
  });
  for(const g of geometries) g.addEventListener('dispose', () => geometryDisposed++);
  for(const m of materials) if(m.name.startsWith('Street life ·')) { owned.set(m, 0); m.addEventListener('dispose', () => owned.set(m, owned.get(m) + 1)); }
  life.dispose();
  assert.equal(life.group.parent, null);
  assert.equal(geometryDisposed, geometries.size, `${geometryDisposed} of ${geometries.size} geometries released`);
  assert.ok(owned.size >= 1, 'the life owns at least one material');
  for(const [m, n] of owned) assert.equal(n, 1, `${m.name} released ${n} times`);
  const geoAfterFirst = geometryDisposed;
  life.dispose();
  assert.equal(geometryDisposed, geoAfterFirst, 'double dispose is idempotent for geometries');
});
