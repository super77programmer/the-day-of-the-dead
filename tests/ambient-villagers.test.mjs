import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {DISTRICT_DISTRICTS} from './helpers/afterlife-walkable.mjs';

const {ambientVillagerLoops,createAmbientVillagers}=await import(await sourceURL(new URL('../src/world/ambient-villagers.ts',import.meta.url).pathname));
const {createProceduralPeopleGeometry}=await import(await sourceURL(new URL('../src/characters/procedural-people.ts',import.meta.url).pathname));
const FLOOR=82.055;

test('ambient villagers have authored sidewalk and market loops in every exterior district',()=>{
 const districts=new Set(ambientVillagerLoops.map(loop=>loop.district));
 assert.deepEqual([...districts].sort(),['lantern-court','sky-overlook','spirit-street','waterfalls']);
 assert.ok(ambientVillagerLoops.some(loop=>loop.id.includes('market')),'Spirit Street has dedicated market lanes');
 assert.ok(ambientVillagerLoops.every(loop=>loop.points.length>=4&&loop.count>0));
 for(const loop of ambientVillagerLoops){
  for(const [x,z] of loop.points){
   assert.ok(DISTRICT_DISTRICTS.floorRects.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1),`${loop.id} waypoint (${x}, ${z}) lies on walkable district paving`);
   assert.equal(DISTRICT_DISTRICTS.solids.some(s=>x+.27>s.x0&&x-.27<s.x1&&z+.27>s.z0&&z-.27<s.z1),false,`${loop.id} waypoint (${x}, ${z}) clears reserved fixtures`);
  }
 }
});

test('procedural body layers have human scale and include shaped hands, headwear, apron, rebozo and instrument geometry',()=>{
 const parts=createProceduralPeopleGeometry();
 for(const key of ['torso','head','hands','hat','apron','rebozo','instrument','facePaint'])assert.ok(parts[key] instanceof T.BufferGeometry,`${key} geometry is authored and available`);
 parts.torso.computeBoundingBox();
 const size=parts.torso.boundingBox.getSize(new T.Vector3());
 assert.ok(size.y>1&&size.y<1.3&&size.x>.5,'tapered torso has a wearable human proportion');
 assert.ok(parts.hands.getAttribute('position').count>30,'hands include a palm and individual low-poly fingers');
 Object.values(parts).forEach(geometry=>geometry.dispose());
});

test('ambient pedestrians are instanced, capped, animated, and freeze when motion is paused',()=>{
 const root=new T.Group(),crowd=createAmbientVillagers(root,DISTRICT_DISTRICTS.solids);
 assert.equal(crowd.count,32,'density is intentionally allocated to the larger workshop district');
 assert.equal(crowd.root.children.length,15,'articulated details and the far impostor use a fixed set of instanced batches');
 assert.deepEqual(new Set(crowd.villagers.map(v=>v.role)),new Set(['child','elder','vendor','musician','neighbor']),'the procedural crowd includes children, elders, vendors, musicians and neighbors');
 for(const name of ['Ambient villagers · shaped calavera heads','Ambient villagers · shaped hands','Ambient villagers · calavera nose and stitched smiles','Ambient villagers · vendor hats','Ambient villagers · market aprons','Ambient villagers · layered rebozos','Ambient villagers · musicians with guitars'])assert.ok(crowd.root.children.some(o=>o.name===name),`${name} is an instanced character layer`);
 const camera=new T.Vector3(81, FLOOR+1.7,-130);
 crowd.update(0,1,camera);
 assert.ok(crowd.villagers.filter(v=>v.active).length<=crowd.maxActive,'only the nearest local crowd is simulated');
 const before=crowd.villagers.map(v=>[v.x,v.z]);
 for(let frame=1;frame<=30;frame++)crowd.update(frame/30,1,camera);
 assert.ok(crowd.villagers.some((v,i)=>Math.hypot(v.x-before[i][0],v.z-before[i][1])>.1),'the active street loop advances pedestrians');
 const moving=crowd.villagers.map(v=>[v.x,v.z]);
 for(let frame=31;frame<=45;frame++)crowd.update(frame/30,0,camera);
 assert.deepEqual(crowd.villagers.map(v=>[v.x,v.z]),moving,'paused visibility/motion policy freezes waypoint simulation');
 const offscreen=new T.Frustum().setFromProjectionMatrix(new T.Matrix4());
 crowd.update(2,1,camera,offscreen);
 assert.equal(crowd.villagers.filter(v=>v.active).length,0,'the existing view frustum pauses off-screen district simulations');
 assert.deepEqual(crowd.villagers.map(v=>[v.x,v.z]),moving,'off-screen waypoints do not advance');
 assert.ok(crowd.villagers.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z)));
 crowd.dispose();
});
