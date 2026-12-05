import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {createLightPool,lightBudget} from '../src/world/light-pool.mjs';

const v=x=>new Vector3(x,0,0);
const anchor=(x,options={})=>({position:v(x),...options});

test('near ties retain the assigned anchor and sustained closer positions replace it',()=>{
 const a=anchor(-3),b=anchor(3);
 const pool=createLightPool({size:1,anchors:[a,b]});
 pool.update(v(-.05));
 for(const x of [.15,-.15,.20,-.22,.24,-.04]){
  pool.update(v(x),{dt:1/60});
  assert.equal(pool.assigned[0],a);
  assert.equal(pool.lights[0].position.x,-3);
 }
 pool.update(v(.55));
 assert.equal(pool.assigned[0],b);
});

test('nearest ordering changes do not swap stable slots or replace point-light objects',()=>{
 const anchors=[anchor(-3),anchor(3),anchor(9)];
 const pool=createLightPool({size:2,anchors});
 pool.update(v(-.1));
 const [first,second]=pool.lights;
 const slots=pool.assigned;
 for(const x of [.1,-.1,.1,-.1])pool.update(v(x),{dt:1/60});
 assert.equal(pool.lights[0],first);assert.equal(pool.lights[1],second);
 assert.deepEqual(pool.assigned,slots);
});

test('reassigns a slot only at zero intensity and fades up without losing defaults',()=>{
 const a=anchor(-3,{intensity:10,color:'#ff0000',distance:18,decay:1}),b=anchor(3);
 const pool=createLightPool({size:1,anchors:[a,b]});
 const light=pool.lights[0],camera=v(2);
 pool.update(v(-2));assert.equal(light.intensity,10);
 pool.update(camera,{dt:.04});
 assert.equal(light.position.x,-3);
 assert.equal(light.intensity,7.5);
 for(let i=0;i<3;i++)pool.update(camera,{dt:.04});
 assert.equal(light.position.x,3);
 assert.equal(light.intensity,0);
 assert.equal(light.color.getHexString(),'ffd9a0');
 assert.equal(light.distance,13);assert.equal(light.decay,2);
 pool.update(camera,{dt:.04});assert.equal(light.intensity,3.5);
 for(let i=0;i<3;i++)pool.update(camera,{dt:.04});
 assert.equal(light.intensity,14);
});

test('crossing back before the handoff reverses the fade without teleporting',()=>{
 const a=anchor(-3,{intensity:10}),b=anchor(3);
 const pool=createLightPool({size:1,anchors:[a,b]});
 const light=pool.lights[0];
 pool.update(v(-2));pool.update(v(2),{dt:.04});
 assert.equal(light.intensity,7.5);
 pool.update(v(-2),{dt:.04});
 assert.equal(light.position.x,-3);assert.equal(light.intensity,10);
});

test('range and fog are strict; a settled approaching light tapers at the boundary',()=>{
 const a=anchor(0),b=anchor(7);
 const pool=createLightPool({size:2,anchors:[a,b],range:6});
 assert.equal(pool.update(v(0),{despawn:5}),1);
 const lamp=pool.lights[0];
 pool.update(v(-4.5),{despawn:5});
 assert.ok(lamp.intensity>0&&lamp.intensity<14);
 pool.update(v(-5.01),{despawn:5,dt:.001});
 assert.equal(lamp.intensity,0);assert.equal(pool.active,0);
 pool.update(v(-6.01),{despawn:100,dt:.001});assert.equal(pool.active,0);
 assert.ok(pool.lights.every(light=>light.visible&&!light.castShadow));
});

test('keeps four unique, resident lights through teleports and anchor changes',()=>{
 const anchors=Array.from({length:12},(_,i)=>anchor(i*4));
 const pool=createLightPool({size:9,anchors:[...anchors,anchors[0]],range:22});
 const group=new Group();group.add(...pool.lights);
 const lights=pool.lights.slice();
 for(const x of [0,5,28,45,-40,40,10]){
  for(let i=0;i<9;i++){
   pool.update(v(x),{despawn:19,dt:.033});
   const assigned=pool.assigned.filter(Boolean);
   assert.equal(new Set(assigned).size,assigned.length);
   assert.ok(assigned.every(a=>Math.abs(x-a.position.x)<19));
   assert.ok(pool.active<=4);
   assert.deepEqual(group.children,lights);
  }
 }
 pool.set_anchors(null);
 for(let i=0;i<8;i++)pool.update(v(10),{dt:.033});
 assert.equal(pool.active,0);
 assert.ok(lights.every(l=>l.visible&&l.intensity===0));
 for(const preset of ['school','laptop','adaptive','high','low'])assert.equal(lightBudget(preset),4);
 pool.dispose();assert.equal(group.children.length,0);assert.equal(pool.active,0);
});

test('handles an explicitly empty light budget without creating render lights',()=>{
 const pool=createLightPool({size:0,anchors:[anchor(0)]});
 assert.equal(pool.update(v(0)),0);
 assert.deepEqual(pool.lights,[]);
});
