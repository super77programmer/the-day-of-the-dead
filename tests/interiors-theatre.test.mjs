import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

/**
 * R35 INTERIORS D — the fully built interiors for the tour.
 *
 * The tour enters the Theatre of Memories (lobby, hall, stage, backstage,
 * balcony), the game room, the library and the school room. Every room must
 * be *built* (walls, floors, ceilings, doors), *decorated* (chandeliers,
 * curtains, paintings, furniture), *lit* (shadow-less, bounded lights) and
 * *staffed* (animated rigs). Perf rules from the exterior lanes carry over:
 *
 *   instanced - repeated props (seats, guests, balls, bottles, books, desks)
 *               are single InstancedMeshes, never one mesh per prop;
 *   merged    - static furniture is merged per material, so a room does not
 *               turn into hundreds of draw calls;
 *   safe      - no interior light casts shadows, and the light count is
 *               bounded so the frame budget is untouched.
 *
 * The builders are run directly (not through the world) so the named rooms,
 * instanced batches and lights are still addressable after construction.
 */

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const root=path.resolve(import.meta.dirname,'..');
const src=file=>path.join(root,'src/interiors/theatre',file);

const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
const palette=createPalette();

const {buildTheatreInterior}=await import(await sourceURL(src('theatre.ts')));
const {buildGameRoom}=await import(await sourceURL(src('game-room.ts')));
const {buildLibrary}=await import(await sourceURL(src('library.ts')));
const {buildSchoolRoom}=await import(await sourceURL(src('school-room.ts')));

/** Build all four interiors into one scene and return them plus the roots. */
async function buildAll(){
  const scene=new T.Scene();
  const staticRoot=new T.Group();staticRoot.name='Interiors static';
  const dynamicRoot=new T.Group();dynamicRoot.name='Interiors dynamic';
  scene.add(staticRoot,dynamicRoot);
  const theatre=buildTheatreInterior(staticRoot,dynamicRoot,palette);
  const game=buildGameRoom(staticRoot,dynamicRoot,palette);
  const library=buildLibrary(staticRoot,dynamicRoot,palette);
  const school=buildSchoolRoom(staticRoot,dynamicRoot,palette);
  return {scene,staticRoot,dynamicRoot,theatre,game,library,school};
}

const count=(scene,pred)=>{let n=0;scene.traverse(o=>{if(pred(o))n++;});return n;};
const lightsOf=scene=>{const out=[];scene.traverse(o=>{if(o instanceof T.PointLight)out.push(o);});return out;};
const instancedOf=scene=>{const out=[];scene.traverse(o=>{if(o instanceof T.InstancedMesh)out.push(o);});return out;};
const mergedCount=scene=>count(scene,o=>o instanceof T.Mesh&&/ merged /.test(o.name||''));

test('the theatre interior builds all five rooms with instanced seating',async()=>{
  const {scene,theatre}=await buildAll();
  // All five named room groups exist.
  const named=new Set([...theatre.group.children].map(g=>g.name));
  for(const name of ['Theatre lobby','Theatre auditorium hall','Theatre stage','Theatre backstage','Theatre balcony']){
    assert.ok(named.has(name),`named room group "${name}" present`);
  }
  // The hall carries instanced seats and seated guests.
  const hallInstanced=instancedOf(theatre.rooms.hall);
  assert.ok(hallInstanced.length>=2,'the hall has at least seat and guest instanced batches');
  // Every instanced batch is static and shadow-less.
  for(const mesh of instancedOf(scene)){
    assert.equal(mesh.castShadow,false,'instanced props never cast shadows');
    assert.equal(mesh.instanceMatrix.usage,T.StaticDrawUsage,'instanced props are uploaded once');
  }
  // The lobby, hall, stage, backstage and balcony each have a floor.
  for(const room of Object.values(theatre.rooms)){
    assert.ok(count(room,o=>o instanceof T.Mesh&&o.userData.floorHeight!==undefined)>=1,`${room.name} has a floor`);
  }
  // Doorways connect the rooms (the tour can enter).
  assert.ok(count(theatre.group,o=>o.userData.solid!==undefined&&/doorway/i.test(o.name))>=3,'the theatre has connecting doorways');
  theatre.dispose();
});

test('the theatre interior lights are shadow-less and bounded',async()=>{
  const {theatre}=await buildAll();
  const lights=lightsOf(theatre.group);
  assert.ok(lights.length>=5,'the theatre interior is lit');
  assert.ok(lights.length<=12,'the theatre interior keeps its light count bounded');
  for(const light of lights){
    assert.equal(light.castShadow,false,'no interior light casts shadows');
    assert.ok(light.distance>0,'every light has a finite range');
  }
  theatre.dispose();
});

test('the theatre cast is animated and the update runs without error',async()=>{
  const {theatre}=await buildAll();
  assert.ok(theatre.actors.length>=10,'the theatre has a performer and staff cast');
  const roles=new Set(theatre.actors.map(a=>a.role));
  for(const role of ['conduct','piano','sing','dance','usher','stagehand']){
    assert.ok(roles.has(role),`the theatre cast includes a ${role}`);
  }
  // update(0,false) initializes; update(t,true) animates without throwing.
  theatre.update(0,false);
  for(let i=0;i<5;i++)theatre.update(i*.05,true);
  theatre.update(1.0,false);
  theatre.dispose();
});

test('the game room is fully built with instanced balls and bottles',async()=>{
  const {game}=await buildAll();
  assert.ok(game.room.name==='Game room','the game room group is named');
  // Instanced balls and bottles.
  const instanced=instancedOf(game.room);
  assert.ok(instanced.length>=2,'the game room has ball and bottle instanced batches');
  // Static furniture is merged (pool table, card table, bar, dartboard all built).
  assert.ok(mergedCount(game.room)>=6,'the game room merges its pool table, card table, bar and dartboard');
  // Structural elements survive merging (floor, walls, doorway keep their markers).
  assert.ok(count(game.room,o=>o instanceof T.Mesh&&o.userData.floorHeight!==undefined)>=1,'the game room has a floor');
  assert.ok(count(game.room,o=>o.userData.solid!==undefined)>=4,'the game room has walls and a doorway');
  // The cast includes a barkeep and players.
  const roles=new Set(game.actors.map(a=>a.role));
  assert.ok(roles.has('barkeep'),'the game room has a barkeep');
  assert.ok(roles.has('player'),'the game room has players');
  // Lights are shadow-less.
  for(const light of lightsOf(game.group))assert.equal(light.castShadow,false);
  game.dispose();
});

test('the library is fully built with instanced books and a librarian',async()=>{
  const {library}=await buildAll();
  assert.ok(library.room.name==='Library','the library group is named');
  // Instanced books on the shelves.
  const instanced=instancedOf(library.room);
  assert.ok(instanced.length>=1,'the library has an instanced book batch');
  // Bookshelves, reading table and librarian desk are built and merged.
  assert.ok(mergedCount(library.room)>=6,'the library merges its shelves, reading table and desk');
  assert.ok(count(library.room,o=>o instanceof T.Mesh&&o.userData.floorHeight!==undefined)>=1,'the library has a floor');
  assert.ok(count(library.room,o=>o.userData.solid!==undefined)>=4,'the library has walls and a doorway');
  // The cast includes a librarian and readers.
  const roles=new Set(library.actors.map(a=>a.role));
  assert.ok(roles.has('librarian'),'the library has a librarian');
  assert.ok(roles.has('reader'),'the library has readers');
  for(const light of lightsOf(library.group))assert.equal(light.castShadow,false);
  library.dispose();
});

test('the school room is fully built with instanced desks and a teacher',async()=>{
  const {school}=await buildAll();
  assert.ok(school.room.name==='School room','the school room group is named');
  // Instanced desks.
  const instanced=instancedOf(school.room);
  assert.ok(instanced.length>=1,'the school room has an instanced desk batch');
  // Blackboard, teacher desk and storage are built and merged.
  assert.ok(mergedCount(school.room)>=5,'the school room merges its blackboard, desk and storage');
  assert.ok(count(school.room,o=>o instanceof T.Mesh&&o.userData.floorHeight!==undefined)>=1,'the school room has a floor');
  assert.ok(count(school.room,o=>o.userData.solid!==undefined)>=4,'the school room has walls and a doorway');
  // The cast includes a teacher and students.
  const roles=new Set(school.actors.map(a=>a.role));
  assert.ok(roles.has('teacher'),'the school room has a teacher');
  assert.ok(roles.has('student'),'the school room has students');
  for(const light of lightsOf(school.group))assert.equal(light.castShadow,false);
  school.dispose();
});

test('static interior furniture is merged, not one mesh per prop',async()=>{
  const {staticRoot}=await buildAll();
  // After batching, each room's static furniture is merged per material. The
  // merged meshes carry the room name; count them across the static root.
  const merged=mergedCount(staticRoot);
  assert.ok(merged>=20,'the interiors merge static furniture per material');
  // The static (non-actor) draw count stays bounded: a fully built interior
  // suite should not explode into thousands of static draw calls.
  const regular=count(staticRoot,o=>o instanceof T.Mesh&&!(o instanceof T.InstancedMesh));
  assert.ok(regular<260,`the interiors keep their static draw count bounded (${regular})`);
});

test('the interior sources contain no Arabic text',async()=>{
  const files=['shared.ts','theatre.ts','game-room.ts','library.ts','school-room.ts'];
  for(const file of files){
    const text=await readFile(src(file),'utf8');
    // Arabic Unicode blocks: no interior label, name or comment may use them.
    assert.doesNotMatch(text,/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/,`${file} contains no Arabic`);
  }
});

test('every interior disposes cleanly',async()=>{
  const {theatre,game,library,school}=await buildAll();
  theatre.dispose();game.dispose();library.dispose();school.dispose();
  // After disposal the groups are removed from their parents.
  assert.equal(theatre.group.parent,null);
  assert.equal(game.group.parent,null);
  assert.equal(library.group.parent,null);
  assert.equal(school.group.parent,null);
});
