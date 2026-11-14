import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {concertParadePose} from '../src/world/afterlife-concert.mjs';

const {createAfterlifeTheatre}=await import(await sourceURL(new URL('../src/world/afterlife-theatre.ts',import.meta.url).pathname));
const colors=['wood','stone','iron','window','teal','rose','ochre','purple','cream','white','dark'];
const p=Object.fromEntries(colors.map(color=>[color,new T.MeshStandardMaterial()]));
const plaza=new T.Group(),theatre=createAfterlifeTheatre(plaza,p);
plaza.updateMatrixWorld(true);

test('the seated side galleries preserve the central walking lane and fit the supported deck',()=>{
 const seats=theatre.spaces.filter(s=>s.g.name.startsWith('Theatre seated guest'));
 assert.equal(seats.length,8);
 for(const {g,radius} of theatre.spaces){
  assert.ok(Math.abs(g.position.x)-radius>2.5,'the central promenade stays open');
  assert.ok(Math.hypot(g.position.x,g.position.z)+radius<11.2,'obstacle stays on the plaza deck');
 }
 for(let i=0;i<seats.length;i++)for(let j=i+1;j<seats.length;j++){
  const a=seats[i],b=seats[j];
  assert.ok(a.g.position.distanceTo(b.g.position)>a.radius+b.radius,'seated guests have personal space');
 }
});

test('the parade stays clear of the theatre fixtures and spectators over its full cycle',()=>{
 for(let step=0;step<=1500;step++)for(let i=0;i<7;i++){
  const pose=concertParadePose(step/1500*Math.PI*2/.24,i,7),radius=i===0?1.35:i<3?.72:.42;
  for(const space of theatre.spaces)assert.ok(Math.hypot(pose.x-space.g.position.x,pose.z-space.g.position.z)>radius+space.radius,
   `parade actor ${i} meets ${space.g.name} at sample ${step}`);
 }
});

test('walking obstacles cover the actual chair, foot and support footprints',()=>{
 const point=new T.Vector3();
 for(const {g,radius} of theatre.spaces)g.traverse(o=>{
  if(!o.isMesh)return;
  const positions=o.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
   assert.ok(Math.hypot(point.x-g.position.x,point.z-g.position.z)<=radius,
    `${g.name} extends beyond its walking obstacle`);
  }
 });
});

test('the new geometry leaves the performers visible from the concert viewpoint',()=>{
 const camera=new T.Vector3(0,1.75,10.5),ray=new T.Raycaster();
 const meshes=[];theatre.group.traverse(o=>{if(o.isMesh)meshes.push(o);});
 for(const x of [-3.55,-2.75,-1.35,0,1.45,2.75])for(const y of [1.8,2.3,2.8]){
  const target=new T.Vector3(x,y,-7.3),direction=target.clone().sub(camera);
  ray.set(camera,direction.clone().normalize());ray.far=direction.length();
  assert.equal(ray.intersectObjects(meshes,false).length,0,`new theatre geometry blocks performer at ${x},${y}`);
 }
});

test('stage fixtures are supported without adding lights and all geometry stays finite',()=>{
 let lights=0,lamps=0;
 theatre.group.traverse(o=>{
  if(o.isLight)lights++;
  if(o.name==='Theatre downward stage lamp')lamps++;
  if(o.isMesh){const bounds=new T.Box3().setFromObject(o);assert.ok(!bounds.isEmpty());assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));}
 });
 assert.equal(lights,0);assert.equal(lamps,3);
});
