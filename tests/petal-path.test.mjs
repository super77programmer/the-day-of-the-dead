import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {groundRooms} from '../src/world/walkable-area.mjs';

const context = new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.resolve('src/world/neighborhood.ts')));
const {PETAL_PATHS,samplePetalPath,createPetalPath}=await import(await sourceURL(path.resolve('src/world/petal-path.ts')));

const inARoom=(x,z)=>groundRooms.some(room=>x>=room[0]&&x<=room[1]&&z>=room[2]&&z<=room[3]);
const scene=new T.Scene(),world=createNeighborhood(scene);
const path0=world.petalPath;
const mesh=path0.mesh;

test('the glowing petal path is one unlit instanced draw with no lights of its own',()=>{
  assert.ok(mesh instanceof T.InstancedMesh,'the trail is a single instanced draw');
  assert.equal(mesh.name,'Living town glowing petal path');
  assert.equal(scene.getObjectsByProperty('name',mesh.name).length,1,'exactly one petal-path mesh in the living town');
  assert.ok(path0.count>=600,`the trail must actually cover the town, got ${path0.count} petals`);
  assert.equal(mesh.count,path0.count,'every sampled petal is drawn');
  assert.equal(mesh.castShadow,false,'decorative petals never enter the shadow map');
  assert.equal(mesh.receiveShadow,false);
  assert.ok(mesh.instanceColor,'per-instance colour carries the marigold palette');
  assert.equal(mesh.instanceMatrix.usage,T.StaticDrawUsage,'the baked trail is never re-uploaded');
  assert.ok(mesh.boundingSphere&&mesh.boundingSphere.radius>0,'the batch declares complete bounds');
  assert.ok(mesh.frustumCulled,'the batch still culls with the camera');
  const material=mesh.material;
  assert.ok(material.isMeshBasicMaterial,'unlit material: the trail costs no shading work');
  assert.equal(material.toneMapped,false,'the marigold gold is not crushed by tone mapping');
  let lights=0;
  mesh.traverse(object=>{if(object.isLight)lights++;});
  scene.traverse(object=>{if(object.isLight)lights++;});
  assert.equal(lights,8,'the town light budget is untouched (the eight authored PointLights)');
});

test('every petal lies on walkable paving, not inside walls or off the rooms',()=>{
  const samples=samplePetalPath();
  assert.equal(samples.length,path0.count);
  const exposed=samples.filter(petal=>!inARoom(petal.x,petal.z));
  assert.deepEqual(exposed.slice(0,6).map(petal=>[+petal.x.toFixed(2),+petal.z.toFixed(2)]),[],'the trail leaves the walkable floor');
  for(const petal of samples){
    assert.ok(Number.isFinite(petal.x)&&Number.isFinite(petal.y)&&Number.isFinite(petal.z));
    assert.ok(petal.y>-.02&&petal.y<.2,`petal ${petal.path} floats at y=${petal.y}`);
    assert.ok(petal.size>.02&&petal.size<.07);
  }
  for(const route of PETAL_PATHS){
    // Neighbouring routes meet end to end, so the trail reads as one line across districts.
    assert.ok(route.points.length>=2,`${route.id} needs a path`);
    for(let i=1;i<route.points.length;i++){
      const a=route.points[i-1],b=route.points[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]),steps=Math.max(1,Math.ceil(length/.15));
      const offPaving=[];
      for(let k=0;k<=steps;k++){
        const x=a[0]+(b[0]-a[0])*k/steps,z=a[2]+(b[2]-a[2])*k/steps;
        if(!inARoom(x,z))offPaving.push([+x.toFixed(2),+z.toFixed(2)]);
      }
      assert.deepEqual(offPaving.slice(0,3),[],[`${route.id} leaves the floor at ${JSON.stringify(offPaving[0])}`].join(' '));
    }
  }
  const ends=PETAL_PATHS.map(route=>route.points[route.points.length-1].slice(0,3).join(','));
  assert.ok(ends.includes('35,0.02,-46'),'the crossing hands over to the avenue');
});

test('the trail freezes with motion, follows the town cull, and never re-uploads its instances',()=>{
  const camera=new T.Vector3(0,1.75,-9.5);
  // The time uniform is the only thing that moves; nothing moves it while motion is off.
  world.update(0,.27,true,false,camera);
  const started=path0.time.value;
  assert.ok(Number.isFinite(started));
  for(let frame=1;frame<=6;frame++)world.update(frame*.5,.27,true,false,camera);
  const moving=path0.time.value;
  assert.ok(moving>started,'motion advances the petal shimmer');
  const frozenMatrix=mesh.instanceMatrix.version;
  for(let frame=1;frame<=6;frame++)world.update(20+frame*.5,.27,false,false,camera);
  assert.equal(path0.time.value,moving,'pausing the town freezes the trail exactly');
  assert.equal(mesh.instanceMatrix.version,frozenMatrix,'instance buffers are never re-uploaded');

  // The trail is an ordinary entry in the town's static cull: a frustum that keeps the
  // whole town but not this batch hides it, and restoring the camera brings it back.
  const townOnly={frustum:{intersectsSphere:sphere=>sphere.radius>100},far:950,inRoom:false};
  world.update(30,.27,true,false,camera,townOnly);
  assert.equal(mesh.visible,false,'the trail culls like every other static batch');
  world.update(31,.27,true,false,camera);
  assert.ok(mesh.visible,'an unculled update restores the trail');
  // And when the entire living world leaves the frustum the town root hides, taking the trail with it.
  world.update(32,.27,true,false,camera,{frustum:{intersectsSphere:()=>false},far:950,inRoom:false});
  assert.equal(mesh.parent.visible,false,'the trail hides with the whole living town');
  world.setPrewarm(false);
  assert.ok(mesh.visible&&mesh.parent.visible,'prewarm keeps the trail drawn');
});

test('the path module is self-contained and deterministic',()=>{
  const parent=new T.Group();
  const built=createPetalPath(parent);
  assert.equal(parent.children.length,1);
  assert.equal(built.mesh.name,'Living town glowing petal path');
  assert.ok(built.mesh.instanceColor);
  assert.deepEqual(samplePetalPath().map(petal=>[petal.x,petal.z]),samplePetalPath().map(petal=>[petal.x,petal.z]),'the same seed rebuilds the same trail');
  built.mesh.geometry.dispose();
  built.mesh.material.dispose();
  // A tiny footprint: the trail bridges every district, so its bounds must be large.
  assert.ok(path0.mesh.boundingSphere.radius>40,`the trail spans the route network, radius ${path0.mesh.boundingSphere.radius}`);
});
