import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {DISTRICT_DISTRICTS} from './helpers/afterlife-walkable.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';

const modules=await import(await sourceURL(new URL('../src/world/afterlife-districts.ts',import.meta.url).pathname));
const {afterlifeDistrictProfiles,afterlifeDistrictLandmarks}=modules;

const FLOOR=82.055;
const EXTERIOR_PLACE_IDS=['sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','lantern-court','panteon-hill','waterfalls'];
const DISTRICT_IDS=afterlifeDistrictProfiles.map(p=>p.id);
const nearby=(a,b,eps=1e-6)=>Math.abs(a-b)<=eps;

test('every exterior district declares a distinct identity, footprint and landmark set',()=>{
 assert.deepEqual([...DISTRICT_IDS].sort(),['lantern-court','panteon-hill','sky-overlook','spirit-street','waterfalls']);
 assert.equal(new Set(afterlifeDistrictProfiles.map(p=>p.accent)).size,afterlifeDistrictProfiles.length,'each district claims its own material accent');
 for(const profile of afterlifeDistrictProfiles){
  assert.ok(profile.name.length>3,`${profile.id} names its Spanish place`);
  assert.ok(profile.englishName.length>3,`${profile.id} gives the walkthrough an English name`);
  assert.ok(profile.identity.length>30,`${profile.id} explains its character in one line`);
  assert.ok(profile.bounds.x0<profile.bounds.x1&&profile.bounds.z0<profile.bounds.z1,`${profile.id} bounds are ordered`);
  assert.ok(profile.landmarks.length>=2,`${profile.id} carries documented landmarks (got ${profile.landmarks.length})`);
  assert.ok(new Set(profile.landmarks.map(l=>l.kind)).size>=2,`${profile.id} landmarks are varied in kind`);
 }
 const ids=afterlifeDistrictLandmarks.map(l=>l.id);
 assert.equal(new Set(ids).size,ids.length,'landmark ids are unique');
 assert.equal(afterlifeDistrictLandmarks.length,afterlifeDistrictProfiles.reduce((n,p)=>n+p.landmarks.length,0));
});

test('every landmark sits inside its own district footprint',()=>{
 for(const profile of afterlifeDistrictProfiles){
  for(const landmark of profile.landmarks){
   assert.equal(landmark.district,profile.id,`${landmark.id} is filed under ${profile.id}`);
   assert.ok(landmark.name.length>3&&landmark.detail.length>20,`${landmark.id} is described for the walkthrough`);
   assert.ok(Number.isFinite(landmark.x)&&Number.isFinite(landmark.z),`${landmark.id} has finite coordinates`);
   const {x0,x1,z0,z1}=profile.bounds;
   assert.ok(landmark.x>=x0&&landmark.x<=x1&&landmark.z>=z0&&landmark.z<=z1,
    `${landmark.id} [${landmark.x},${landmark.z}] must stand inside ${profile.name} (x ${x0}..${x1}, z ${z0}..${z1})`);
  }
 }
});

test('the built city contains one scene group per declared landmark',()=>{
 const built=DISTRICT_DISTRICTS.landmarks;
 assert.equal(built.length,afterlifeDistrictLandmarks.length,'every declared landmark is built exactly once');
 assert.deepEqual(built.map(b=>b.spec.id),afterlifeDistrictLandmarks.map(l=>l.id),'landmarks are built in declaration order');
 const scene=new T.Scene();
 scene.add(DISTRICT_DISTRICTS.staticGroup);
 const box=new T.Box3();
 const boundsOf=(id)=>afterlifeDistrictProfiles.find(p=>p.id===id).bounds;
 for(const {spec,group} of built){
  box.setFromObject(group);
  const b=boundsOf(spec.district);
  assert.ok(box.min.x>=b.x0-0.35&&box.max.x<=b.x1+0.35&&box.min.z>=b.z0-0.35&&box.max.z<=b.z1+0.35,
   `${spec.id} stays inside ${spec.district} (x ${box.min.x.toFixed(1)}..${box.max.x.toFixed(1)}, z ${box.min.z.toFixed(1)}..${box.max.z.toFixed(1)})`);
  assert.equal(group.name,`Landmark · ${spec.name}`,`${spec.id} names its group`);
  assert.equal(group.userData.landmarkId,spec.id);
  assert.equal(group.userData.district,spec.district);
  assert.ok(nearby(group.position.x,spec.x)&&nearby(group.position.z,spec.z),`${spec.id} group stands at its declared spot`);
  let meshes=0;
  group.traverse(o=>{if(o instanceof T.Mesh)meshes++;});
  assert.ok(meshes>=8,`${spec.id} carries real geometry (got ${meshes} meshes)`);
  assert.ok(scene.getObjectByName(`Landmark · ${spec.name}`),`${spec.id} survives as a named node for audits`);
 }
});

test('landmark ground footprints are solid, and un-footprinted landmarks never block the pavement',()=>{
 const solids=DISTRICT_DISTRICTS.solids;
 const covered=(r)=>solids.some(s=>nearby(s.x0,r.x0,1e-6)&&nearby(s.x1,r.x1,1e-6)&&nearby(s.z0,r.z0,1e-6)&&nearby(s.z1,r.z1,1e-6));
 // Landmarks that add no footprint of their own must either stand inside an existing reserved rect
 // (the plaza fountain already owns its basin) or touch nothing a visitor can walk into.
 const reserved=(x,z)=>solids.some(s=>x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1);
 const box=new T.Box3();
 let footprinted=0;
 for(const {spec,group} of DISTRICT_DISTRICTS.landmarks){
  for(const solid of spec.solids??[])assert.ok(covered(solid),`${spec.id} reserves its footprint as a collider`);
  if(spec.solids?.length){footprinted++;continue;}
  box.setFromObject(group);
  const flat=box.max.y-FLOOR<0.30;
  const overhead=box.min.y>FLOOR+1.8;
  assert.ok(flat||overhead||reserved(spec.x,spec.z),
   `${spec.id} has no footprint, so it must be a floor inlay, hang overhead, or stand inside a reserved rect (y ${(box.min.y-FLOOR).toFixed(2)}..${(box.max.y-FLOOR).toFixed(2)})`);
 }
 assert.ok(footprinted>=12,`most landmarks reserve ground you can bump into (got ${footprinted})`);
});

test('no walkthrough destination is buried under new landmark stonework',()=>{
 const inside=(x,z)=>DISTRICT_DISTRICTS.solids.some(s=>x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1);
 for(const id of EXTERIOR_PLACE_IDS){
  const place=afterlifePlaces.find(p=>p.id===id);
  assert.ok(place,`${id} remains a walkthrough destination`);
  assert.equal(inside(place.position[0],place.position[2]),false,`${id} viewpoint must stay standable`);
 }
});

test('the landmark layer stays inside a shared-material, instanced detail budget',()=>{
 let meshes=0,triangles=0,instanced=0,instancedHeads=0;
 const materials=new Set();
 for(const {group} of DISTRICT_DISTRICTS.landmarks){
  group.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   meshes++;
   const geo=o.geometry,indexed=geo.index,count=indexed?indexed.count:geo.attributes.position.count;
   triangles+=(count/3)*(o.isInstancedMesh?o.count:1);
   materials.add(o.material);
   if(o.isInstancedMesh){instanced++;instancedHeads+=o.count;}
  });
 }
 assert.ok(meshes<4600,`landmark detail merges into material batches but stays bounded (got ${meshes} meshes)`);
 assert.ok(materials.size<=32,`landmarks reuse the district palette (got ${materials.size} materials)`);
 assert.ok(instanced>=1&&instancedHeads>=48,`repeated marigold detail is instanced (${instanced} draws, ${instancedHeads} heads)`);
 assert.ok(triangles<180000,`landmark geometry fits the draw budget (got ${Math.round(triangles)} triangles)`);
});
