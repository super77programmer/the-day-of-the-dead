import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {boundWalk,blockedAt,resolveWalk} from '../src/world/journey.mjs';
import {catrinaCourtyardGroundRooms,cityGroundRooms,groundRooms} from '../src/world/walkable-area.mjs';

const context=new Proxy({
 createLinearGradient:()=>({addColorStop(){}}),
 measureText:value=>({width:String(value).length*12}),
},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={
 createElement:()=>({width:512,height:512,getContext:()=>context}),
 createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_value){}}),
};
T.TextureLoader.prototype.load=()=>new T.Texture();

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(url=>import(url));
const [{createNeighborhood},{buildCatrinaCourtyard},{createTownMaterials}]=await Promise.all([
 load('src/world/neighborhood.ts'),load('src/world/catrina-courtyard.ts'),load('src/world/town-materials.ts'),
]);
const scene=new T.Scene();
const world=createNeighborhood(scene);
const town=createTownMaterials(world.p);
const courtyardRoot=new T.Group();courtyardRoot.position.set(80.8,0,-78);
const preview=buildCatrinaCourtyard(courtyardRoot,world.p,value=>value,{stone:town.limestone,wood:town.wood});

const named=(root,name)=>{let match;root.traverse(object=>{if(!match&&object.name===name)match=object;});return match;};

test('the Catrina courtyard has a three-shelf scrolling fountain, a dressed statue, calaveras, and benches',()=>{
 const water=named(courtyardRoot,'Catrina courtyard scrolling water UV');
 assert.ok(water?.isMesh,'the stepped water shelves are one mesh');
 assert.equal(water.material.map,preview.waterTexture);
 assert.equal(preview.waterTexture.wrapS,T.RepeatWrapping);
 assert.equal(preview.waterTexture.wrapT,T.RepeatWrapping);
 assert.equal(preview.waterTexture.generateMipmaps,true);
 const heights=new Set(Array.from(water.geometry.attributes.position.array).filter((_,index)=>index%3===1));
 assert.equal(heights.size,3,'the three levels share one water draw');
 assert.ok(named(courtyardRoot,'Tall stylized Catrina statue'));
 assert.ok(named(courtyardRoot,'Catrina broad-brimmed floral hat'));
 assert.ok(named(courtyardRoot,'Catrina courtyard north bench'));
 assert.ok(named(courtyardRoot,'Catrina courtyard south bench'));
 let skulls=0;courtyardRoot.traverse(object=>{if(object.name==='Catrina courtyard glowing sugar calavera')skulls++;});
 assert.equal(skulls,6,'the fountain is ringed with six sugar calaveras');
 assert.ok(named(courtyardRoot,'Catrina statue stepped plinth').userData.solid);
 assert.ok(named(courtyardRoot,'Catrina courtyard stepped fountain').userData.solid);
 const row=world.catrinaCourtyard.mercado;
 assert.equal(row.awnings.count,3,'the integrated Mercado adds one awning per stall');
 assert.equal(row.root.parent?.parent,scene,'instanced goods stay outside the static-root reparent pass');
 assert.equal(row.root.userData.propsOnly,true);
});

test('the flagstone court connects through a clear side arch into the Alebrije superstore',()=>{
 assert.equal(catrinaCourtyardGroundRooms.length,2);
 for(const rect of catrinaCourtyardGroundRooms)assert.ok(groundRooms.includes(rect),'each courtyard surface is in the supported walk union');
 const previous=[70.5,1.75,-81.4],join=[72.6,1.75,-81.4],target=[75.5,1.75,-81.0];
 assert.ok(cityGroundRooms.some(([minX,maxX,minZ,maxZ])=>previous[0]>=minX&&previous[0]<=maxX&&previous[2]>=minZ&&previous[2]<=maxZ),
  'the approach begins on the existing Alebrije superstore floor');
 assert.equal(blockedAt(72.2,-81.4,world.colliders,.24,1.75),false,'the side arch is open at walking height');
 assert.equal(blockedAt(72.2,-79.0,world.colliders,.24,1.75),true,'the neighboring glazed wall remains solid');
 const bounded=boundWalk(join,previous);
 assert.ok(Math.hypot(bounded[0]-join[0],bounded[2]-join[2])<1e-6,'the connector joins the existing shop and court floors');
 const toJoin=resolveWalk(join,previous,world.colliders);
 const walked=resolveWalk(target,toJoin,world.colliders);
 assert.ok(Math.hypot(walked[0]-target[0],walked[2]-target[2])<.03,
  `the open side arch leads into the courtyard (resolved to ${walked[0].toFixed(2)}, ${walked[2].toFixed(2)})`);
 assert.equal(blockedAt(79.5,-77.95,world.colliders,.24,1.75),true,'the fountain itself remains solid');
 for(const name of ['Catrina courtyard fountain','Catrina statue plinth','Catrina courtyard bench'])
  assert.ok(world.colliders.some(collider=>collider.name===name),`${name} contributes a neighborhood collider`);
});

test('the courtyard animation is motion-gated and its two unique details stay batched',()=>{
 const waterDraws=[],skullDraws=[];
 scene.traverse(object=>{
  if(!object.isMesh)return;
  if(object.material?.name==='Catrina courtyard UV-scrolling water')waterDraws.push(object);
  if(object.material?.name==='Catrina courtyard emissive sugar calaveras')skullDraws.push(object);
 });
 assert.equal(waterDraws.length,1,'one water material produces one static draw');
 assert.equal(skullDraws.length,1,'six calaveras merge into one static draw');
 const before=world.catrinaCourtyard.waterTexture.offset.y;
 world.catrinaCourtyard.update(4,1,new T.Vector3(400,5,400));
 assert.equal(world.catrinaCourtyard.waterTexture.offset.y,before,'distant water is culled');
 world.catrinaCourtyard.update(4,1,new T.Vector3(79.5,1.3,-77.95));
 assert.ok(Math.abs(world.catrinaCourtyard.waterTexture.offset.y+.3)<1e-9,'near water scrolls its repeat-wrapped UVs');
 world.catrinaCourtyard.update(5,0,new T.Vector3(79.5,1.3,-77.95));
 assert.ok(Math.abs(world.catrinaCourtyard.waterTexture.offset.y+.3)<1e-9,'paused motion leaves the UV offset unchanged');
 world.dispose?.();
});
