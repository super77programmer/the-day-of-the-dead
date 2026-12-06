import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {CAST} from '../src/academics/cast.mjs';
import {classPlayer,classCast,classCastAt,classCastPlacements,closestAfterlifeCastMark} from '../src/class-cast.mjs';
import {npcConversation} from '../src/npc-conversations.mjs';
import {stops,journeyPose} from '../src/world/journey.mjs';
import {afterlifeStops,afterlifePose} from '../src/world/afterlife-layout.mjs';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';

const {createClassCast}=await bundleWorldFixture("export {createClassCast} from './src/world/class-cast.ts';");
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('Ahmed is the player and the other six credited students have distinct, text-only roles at the intended stops',()=>{
 assert.equal(classPlayer.name,CAST.ahmad);
 assert.deepEqual(new Set([classPlayer.name,...classCast.map(a=>a.name)]),new Set(Object.values(CAST)));
 assert.equal(new Set(classCast.map(n=>n.look)).size,6);
 assert.deepEqual(classCastPlacements.filter(p=>p.realm==='living').map(p=>p.chapter),['threshold','playroom','home','avenue','playroom','workshop','cemetery','celebration']);
 for(const actor of classCast){
  assert.equal(npcConversation(actor.id),actor);
  assert.ok(actor.greeting.length>0&&actor.topics.length>0);
  assert.equal(classCastPlacements.some(p=>p.actor===actor.id),true);
 }
 assert.match(main,/bindNpcConversation\(content,actor.id\)/);
 assert.match(main,/if\(!isCast\)tour2Director\.completeActiveObjective\(\)/);
 assert.match(main,/data-class-cinema/);
});
test('cast is in the rendered scene, budgeted at most one draw per model and only one Malek appears at a time',()=>{
 const living=createClassCast(new T.Group(),'living'),dead=createClassCast(new T.Group(),'dead');
 assert.equal(living.group.children.length,5);
 assert.equal(dead.group.children.length,1);
 for(const model of [...living.group.children,...dead.group.children]){
  assert.ok(model instanceof T.InstancedMesh);
  assert.equal(model.geometry.groups.length,0);
  assert.ok(model.geometry.index.count>270);
  assert.ok(model.geometry.getAttribute('color'));
  assert.equal(model.material.vertexColors,true);
 }
 const terrace=classCastAt('class-afterlife:terrace'),promenade=classCastAt('class-afterlife:promenade');
 for(const mark of [terrace,promenade]){
  const camera=new T.Vector3().fromArray(mark.position).add(new T.Vector3(0,1,4));
  dead.update(1,true,camera);
  assert.equal(closestAfterlifeCastMark(camera).id,mark.id);
  assert.equal(dead.group.children[0].count,1);
 }
 living.update(1,true,new T.Vector3(1000,1000,1000));
 assert.ok(living.group.children.every(m=>m.count===0&&!m.visible));
 living.dispose();dead.dispose();
});
test('cast nameplate anchors project into the authored phone camera at their stops',()=>{
 for(const post of classCastPlacements){
  const dead=post.realm==='dead';
  const progress=dead?afterlifeStops[0].progress:stops.find(s=>s.id===post.chapter).progress;
  const pose=(dead?afterlifePose:journeyPose)(progress);
  const camera=new T.PerspectiveCamera(pose.fov+7,390/844,.08,950);
  camera.position.fromArray(pose.position);camera.lookAt(new T.Vector3().fromArray(pose.target));camera.updateMatrixWorld(true);
  const projected=new T.Vector3().fromArray(post.position).add(new T.Vector3(0,1.90,0)).project(camera);
  assert.ok(projected.z>0&&projected.z<1&&Math.abs(projected.x)<.93&&Math.abs(projected.y)<.87,post.id+': '+projected.toArray());
 }
});
