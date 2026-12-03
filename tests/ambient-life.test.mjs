import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {DISTRICT_DISTRICTS} from './helpers/afterlife-walkable.mjs';

const {createAmbientLife}=await import(await sourceURL(new URL('../src/world/ambient-life.ts',import.meta.url).pathname));
const FLOOR=82.055;

test('district life supplies instanced dogs, rooftop alebrije cats, dusk birds, owls, lantern moths, and children',()=>{
 const life=createAmbientLife(new T.Group(),DISTRICT_DISTRICTS.solids,DISTRICT_DISTRICTS.residents);
 assert.equal(life.dogs.length,6);
 assert.equal(life.cats.length,8);
 assert.equal(life.flyers.length,22);
 assert.equal(life.flyers.filter(f=>f.owl).length,4);
 assert.equal(life.moths.length,28);
 assert.equal(life.children.length,6);
 assert.equal(life.vendors.length,4,'the real market keepers receive call-out gestures');
 assert.ok(life.cats.every(cat=>cat.y>FLOOR+8.9),'alebrije cats perch above the workshop roofs');
 assert.ok(life.root.children.every(mesh=>mesh instanceof T.InstancedMesh),'all ambient traffic is rendered as instanced batches');
 for(const animal of life.dogs){
  assert.ok(animal.route.points.every(([x,z])=>DISTRICT_DISTRICTS.floorRects.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)),`${animal.route.id} stays on a walkable district path`);
  assert.ok(animal.route.points.every(([x,z])=>!DISTRICT_DISTRICTS.solids.some(s=>x+.22>s.x0&&x-.22<s.x1&&z+.22>s.z0&&z-.22<s.z1)),`${animal.route.id} clears static fixtures`);
 }
 life.dispose();
});

test('runner cap, shared motion pause, and frustum culling govern animal and child traffic',()=>{
 const life=createAmbientLife(new T.Group(),DISTRICT_DISTRICTS.solids,DISTRICT_DISTRICTS.residents);
 const camera=new T.Vector3(81,FLOOR+1.7,-130),positions=()=>[...life.dogs,...life.children].map(a=>[a.x,a.z]);
 life.update(0,1,camera);
 const initial=positions();
 for(let frame=1;frame<=40;frame++)life.update(frame/30,1,camera);
 assert.ok(life.activeWalkerCount<=life.maxActiveWalkers,'only a small nearby set is animated');
 assert.ok(positions().some((p,i)=>Math.hypot(p[0]-initial[i][0],p[1]-initial[i][1])>.1),'dogs or children run along the market paths');
 const moving=positions();
 for(let frame=41;frame<=48;frame++)life.update(frame/30,0,camera);
 assert.deepEqual(positions(),moving,'the shared motion pause freezes all walkers');
 const offscreen=new T.Frustum().setFromProjectionMatrix(new T.Matrix4());
 life.update(2,1,camera,offscreen);
 assert.equal(life.activeWalkerCount,0,'off-screen fauna and pedestrians are culled');
 assert.deepEqual(positions(),moving,'off-screen movement does not accumulate');
 life.dispose();
});
