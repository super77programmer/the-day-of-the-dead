import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';
import {classCastAt,createMalekWalk,MALEK_WALK_SECONDS,sampleMalekWalk} from '../src/class-cast.mjs';
import {operaSupportWorld,operaWorldRect,operaCourtSolids,operaWallSolids,operaExteriorSolids,operaStage,operaEntranceSurfaces} from '../src/world/opera-layout.mjs';

const {createClassCast}=await bundleWorldFixture("export {createClassCast} from './src/world/class-cast.ts';");
const close=(actual,expected,epsilon=1e-5)=>assert.ok(Math.abs(actual-expected)<epsilon,`${actual} vs ${expected}`);
const terrace=classCastAt('class-afterlife:terrace'),promenade=classCastAt('class-afterlife:promenade');
const into=([x0,x1,z0,z1],x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;

test('Malek follows the supported promenade and Opera treads, clear of authored walls and columns',()=>{
 const obstacles=[...operaWallSolids,...operaCourtSolids,...operaExteriorSolids,operaStage].map(operaWorldRect);
 const entrance=operaEntranceSurfaces.map(({x0,x1,z0,z1,y})=>({rect:operaWorldRect([x0,x1,z0,z1]),y}));
 let previous=null,moving=false;
 for(let i=0;i<=1200;i++){
  const pose=sampleMalekWalk(i/1200*MALEK_WALK_SECONDS),[x,y,z]=pose.position;
  const terraceDisc=Math.hypot(x-58,z+104)<=9.8;
  const promenadeDeck=Math.abs(x-58)<=3.2&&z<=-109.5&&z>=-117.5;
  const operaFloor=operaSupportWorld.some(rect=>into(rect,x,z));
  assert.ok(terraceDisc||promenadeDeck||operaFloor,'no gaps in footing');
  for(const [x0,x1,z0,z1] of obstacles)assert.ok(!into([x0-.30,x1+.30,z0-.30,z1+.30],x,z),'wall clearance');
  assert.ok(!into([60.97-.3,64.23+.3,-107.6-.3,-105.6+.3],x,z),'shrine clearance');
  const entranceTop=Math.max(0,...entrance.filter(({rect})=>into(rect,x,z)).map(({y})=>y+.018));
  const foyerCarpet=z<-115.4?.088:0;
  assert.ok(y>=82+Math.max(entranceTop,foyerCarpet)-1e-6,'shoes clear the visible treads and carpet');
  if(previous){
   assert.ok(z<=previous[2]+1e-9,'no reversal or camera-induced snap');
   assert.ok(Math.hypot(x-previous[0],y-previous[1],z-previous[2])<.025,'no positional jump');
  }
  moving||=Math.abs(pose.stride)>.05;
  previous=[x,y,z];
 }
 assert.ok(moving,'the leg stride is active during the walk');
 const from=sampleMalekWalk(0),to=sampleMalekWalk(MALEK_WALK_SECONDS);
 from.position.forEach((v,i)=>close(v,terrace.position[i]));to.position.forEach((v,i)=>close(v,promenade.position[i]));
 assert.equal(from.yaw,terrace.yaw);assert.equal(to.yaw,promenade.yaw);
 close(sampleMalekWalk(MALEK_WALK_SECONDS/2).yaw,-Math.PI,.02);
 close(from.stride,0);close(to.stride,0);
});

test('Malek starts after the encounter, pauses in place and ignores lost or rewound clock time',()=>{
 const walk=createMalekWalk(),idle=walk.pose;
 assert.equal(walk.update(100,true),idle,'arrival encounter keeps the opening pose');
 walk.start();
 assert.equal(walk.update(101,true),idle,'Continue arms the clock, not a position jump');
 const moving=walk.update(101.08,true);
 assert.ok(moving.position[2]<idle.position[2]);
 assert.equal(walk.update(160,false),moving,'paused or reduced motion keeps the same pose');
 assert.equal(walk.update(161,false),moving);
 const resumed=walk.update(161.08,true);
 assert.ok(resumed.position[2]<moving.position[2]);
 assert.ok(moving.position[2]-resumed.position[2]<.13);
 assert.equal(walk.update(0,true),resumed,'a clock rewind never walks backwards');
 walk.start();
 assert.equal(walk.pose,resumed,'repeated start does not reset an in-view actor');
 walk.reset();
 assert.deepEqual(walk.pose,idle,'hidden-reset prepares the next terrace encounter');
});

test('one 3D instance and its label share the same pose even when the visitor moves across both marks',()=>{
 const cast=createClassCast(new T.Group(),'dead'),[mesh]=cast.group.children;
 try{
  assert.equal(cast.group.children.length,1);
  assert.equal(mesh.instanceMatrix.count,1,'only one instance is allocated');
  assert.ok(mesh.geometry.getAttribute('castStep'),'impostor is not a static replacement');
  const matrix=new T.Matrix4(),position=new T.Vector3();
  for(const phase of [0,.05,.2,.45,.5,.55,.8,1]){
   const pose=sampleMalekWalk(MALEK_WALK_SECONDS*phase);
   for(const marker of [terrace,promenade]){
    cast.update(10,true,new T.Vector3(...marker.position),undefined,pose);
    assert.equal(mesh.count,1);
    mesh.getMatrixAt(0,matrix);position.setFromMatrixPosition(matrix);
    [position.x,position.y+1.98,position.z].forEach((v,i)=>close(v,pose.nameplate[i]));
   }
  }
 }finally{cast.dispose();}
});
