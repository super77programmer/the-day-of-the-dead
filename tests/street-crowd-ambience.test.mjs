import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {groundRooms} from '../src/world/walkable-area.mjs';
import {afterlifePose} from '../src/world/afterlife-layout.mjs';
import {journeyPose} from '../src/world/journey.mjs';
import {livingParadePose,nightLightPulse} from '../src/world/living-plaza.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_value){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();

const load=async file=>import(await sourceURL(new URL(`../src/world/${file}`,import.meta.url).pathname));
const {buildInstancedStreetCrowd,generateLivingCrowdSpecs,generateAfterlifeCrowdSpecs,streetCrowdPose}=await load('street-crowd-extra.ts');

function pathPoint(spec,t){return [spec.x0+spec.dx*(t-.5),spec.z0+spec.dz*(t-.5)];}
function distanceToPath(x,z,spec){
  const ax=spec.x0-spec.dx/2,az=spec.z0-spec.dz/2;
  const t=T.MathUtils.clamp(((x-ax)*spec.dx+(z-az)*spec.dz)/(spec.dx**2+spec.dz**2||1),0,1);
  return Math.hypot(x-ax-t*spec.dx,z-az-t*spec.dz);
}
function matrixAt(draw,index=0){const matrix=new T.Matrix4();draw.getMatrixAt(index,matrix);return matrix;}


test('seeded crowd routes stay on existing paving and avoid solid-height obstacles',()=>{
  const obstruction={minX:1.5,maxX:2.35,minZ:-34,maxZ:-23,minY:0,maxY:3};
  const living=generateLivingCrowdSpecs(64,[obstruction]);
  assert.deepEqual(living,generateLivingCrowdSpecs(64,[obstruction]),'same inputs give the same crowd');
  assert.ok(living.length>=40&&living.length<=64);
  assert.equal(generateLivingCrowdSpecs(0).length,0);
  assert.equal(generateLivingCrowdSpecs(10,[{minX:-100,maxX:100,minZ:-100,maxZ:100}]).length,0);
  assert.deepEqual(generateLivingCrowdSpecs(12,[{...obstruction,minY:3,maxY:4}]),generateLivingCrowdSpecs(12),
    'overhead features do not block pedestrians');
  for(const spec of living){
    for(let step=0;step<=100;step++){
      const [x,z]=pathPoint(spec,step/100);
      assert.ok(groundRooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]),'on supported paving');
      assert.ok(!(x>=obstruction.minX-.42&&x<=obstruction.maxX+.42&&z>=obstruction.minZ-.42&&z<=obstruction.maxZ+.42),'clears expanded solid');
      assert.ok(!(x>-29&&x< -13&&z> -23&&z< -6),'outside family home');
      assert.ok(!(x>62&&x<70&&z> -26&&z< -16),'outside mausoleum');
    }
  }
  assert.deepEqual(new Set(living.map(s=>s.style)),new Set(['skirt','jacket']));
  assert.deepEqual(new Set(living.map(s=>s.prop)),new Set(['lantern','banner','none']));
  assert.ok(new Set(living.map(s=>s.color)).size>=6);
  for(let i=0;i<=6000;i++){
    const [x,y,z]=journeyPose(i/6000).position;
    if(y>3.5)continue;
    for(const spec of living)assert.ok(distanceToPath(x,z,spec)>1.3,'guided visitor stays clear of every living patrol');
  }
  for(let i=0;i<512;i++){
    const {x,z}=livingParadePose(i/512*Math.PI*2);
    for(const spec of living)assert.ok(distanceToPath(x,z,spec)>1.6,'background walkers stay outside the full existing parade lane');
  }

  const blocked=(x,z)=>z> -130&&z< -128;
  const spirits=generateAfterlifeCrowdSpecs(24,82.055,blocked);
  assert.deepEqual(spirits,generateAfterlifeCrowdSpecs(24,82.055,blocked));
  assert.equal(spirits.length,24);
  assert.equal(generateAfterlifeCrowdSpecs(10,82.055,()=>true).length,0);
  for(const s of spirits)for(let step=0;step<=100;step++){
    const [x,z]=pathPoint(s,step/100);
    assert.ok(x>=72.3&&x<=91.1&&z>= -151.5&&z<= -108.5);
    assert.equal(blocked(x,z),false,'every whole patrol clears the exclusion');
  }
  const parade=spirits.filter(s=>s.formation==='parade');
  assert.equal(parade.length,4);
  const diverted=generateAfterlifeCrowdSpecs(4,82.055,(x,z)=>x>89&&z< -134);
  assert.equal(diverted.filter(s=>s.formation==='parade').length,4,'a blocked preferred lane selects a clear fallback');
  assert.ok(diverted.every(s=>s.x0<89));
  for(const time of [0,1,5,10,20,35]){
    const poses=parade.map(s=>streetCrowdPose(s,time));
    for(let i=1;i<poses.length;i++){
      assert.ok(Math.abs(poses[i].x-poses[0].x)<1e-8);
      assert.ok(Math.abs(poses[i].z-poses[i-1].z-1.4)<1e-8,'formation keeps its spacing, even while turning');
    }
  }
});


test('living-town crowd generation accepts the real scene colliders without blocking its existing parade',async()=>{
  const {createNeighborhood}=await load('neighborhood.ts');
  const scene=new T.Scene(),world=createNeighborhood(scene);
  const colliders=[...world.colliders,...world.npcColliders];
  const specs=generateLivingCrowdSpecs(48,colliders);
  assert.ok(specs.length>=24&&specs.length<=48,'real paving admits a bounded crowd');
  for(const spec of specs)for(let step=0;step<=12;step++){
    const [x,z]=pathPoint(spec,step/12);
    for(const c of colliders){
      if((c.maxY??Infinity)<=.15||(c.minY??-Infinity)>=1.85)continue;
      assert.ok(!(x>=c.minX-.42&&x<=c.maxX+.42&&z>=c.minZ-.42&&z<=c.maxZ+.42),`outside ${c.name??'solid'}`);
    }
  }
  const ambient=buildInstancedStreetCrowd(scene,specs,'Living town crowd test',[0,1,-25],95);
  ambient.update(.05,true,new T.Vector3(0,1.75,-10));
  assert.equal(ambient.count,specs.length);
  ambient.dispose();
});


test('patrols ease through endpoints without leaving their lanes or snapping their heading',()=>{
  const spec={x0:3,z0:-5,y:0,dx:2,dz:6,speed:1,phase:0,scale:1,color:'#ffb84d'};
  for(let i=0;i<=400;i++){
    const pose=streetCrowdPose(spec,i/100);
    assert.ok(Object.values(pose).every(Number.isFinite));
    assert.ok(distanceToPath(pose.x,pose.z,spec)<1e-8);
  }
  for(const boundary of [0,1,2,3]){
    const before=streetCrowdPose(spec,boundary-.0001),at=streetCrowdPose(spec,boundary),after=streetCrowdPose(spec,boundary+.0001);
    assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<.00001,'position stays continuous at a turn');
    assert.ok(Math.abs(before.yaw-after.yaw)<.01,'heading turns smoothly instead of flipping');
    assert.ok(Math.abs(at.stride)<1e-7,'feet slow at the end of a patrol');
  }
});


test('crowd batches share matrices, cull by view, freeze without jumps and dispose their resources',()=>{
  const parent=new T.Group();
  const crowd=buildInstancedStreetCrowd(parent,generateAfterlifeCrowdSpecs(24),'Test ambient crowd',[82,83,-130],28);
  const children=crowd.group.children;
  assert.equal(crowd.count,24);
  assert.equal(children.length,7,'two clothing/face pairs, legs, lanterns and banners');
  assert.ok(children.every(o=>o instanceof T.InstancedMesh&&!o.castShadow&&!o.receiveShadow));
  for(const style of ['skirt','jacket']){
    const body=children.find(o=>o.name.includes(`${style} clothing`));
    const features=children.find(o=>o.name.includes(`${style} faces`));
    assert.equal(body.instanceMatrix,features.instanceMatrix,'features reuse the clothing matrix buffer');
    assert.ok(body.instanceColor,'clothes use per-instance colours');
  }
  assert.equal(children.find(o=>o.name.includes('walking legs')).count,48);
  assert.ok(crowd.lanterns.count<24&&crowd.banners.count<24,'props are optional, not one per person');
  for(const s of crowd.group.userData.crowdSpecs){
    for(const t of [0,1]){
      const [x,z]=pathPoint(s,t);
      assert.ok(crowd.bounds.containsPoint(new T.Vector3(x,s.y+2.2*s.scale,z)),'animated figure stays within the culling sphere');
    }
  }

  const body=children.find(o=>o.name.includes('skirt clothing'));
  const camera=new T.Vector3(85,84,-130),visible={intersectsSphere:()=>true},hidden={intersectsSphere:()=>false};
  crowd.update(0,true,camera,visible);const first=matrixAt(body);
  crowd.update(1,true,camera,visible);const moving=matrixAt(body);
  assert.notDeepEqual(first.elements,moving.elements,'walkers move when enabled');
  crowd.update(20,false,camera,hidden);assert.equal(crowd.group.visible,false);
  crowd.update(21,false,camera,visible);assert.equal(crowd.group.visible,true,'view culling still changes while frozen');
  assert.deepEqual(matrixAt(body).elements,moving.elements,'motion-off preserves the last pose');
  crowd.update(21.05,true,camera,visible);
  const resume=matrixAt(body);
  assert.ok(new T.Vector3().setFromMatrixPosition(resume).distanceTo(new T.Vector3().setFromMatrixPosition(moving))<.15,'resume cannot jump across the route');
  crowd.update(22,false,new T.Vector3(1000,84,1000));assert.equal(crowd.group.visible,false,'far-away batch is culled');

  const resources=new Set(children.flatMap(o=>[o.geometry,o.material]));
  const disposed=new Map([...resources].map(resource=>[resource,0]));
  for(const resource of resources)resource.addEventListener('dispose',()=>disposed.set(resource,disposed.get(resource)+1));
  crowd.dispose();crowd.dispose();
  assert.equal(crowd.group.parent,null);
  assert.ok([...disposed.values()].every(n=>n===1),'shared resources are released exactly once');

  const empty=buildInstancedStreetCrowd(parent,[],'Empty crowd',[0,0,0],1);
  empty.update(1,true);assert.equal(empty.group.children.length,0);empty.dispose();
});


test('warmth varies gently and the actual afterlife scene keeps clearance, light counts and reduced-motion behavior',async()=>{
  const pulses=Array.from({length:300},(_,i)=>nightLightPulse(i*.1,.6));
  assert.ok(Math.min(...pulses)>=.97&&Math.max(...pulses)<=1.03);
  assert.ok(Math.max(...pulses)-Math.min(...pulses)>.02);
  assert.ok(Number.isFinite(nightLightPulse(NaN,NaN)));
  const {createPalette}=await load('materials.ts');
  const {createWorldOfTheDead}=await load('world-of-the-dead.ts');
  const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());
  try{
    const crowd=world.root.getObjectByName('Spirit Street evening procession');
    const glints=world.root.getObjectByName('Marigold and candle glow motes');
    assert.ok(crowd&&glints instanceof T.Points);
    assert.equal(crowd.userData.nonInteractive,true);
    assert.equal(crowd.userData.crowdSpecs.length,24);
    assert.equal(crowd.userData.crowdSpecs.filter(s=>s.formation==='parade').length,4);
    assert.equal(crowd.children.length,7);
    assert.equal(glints.geometry.attributes.position.count,40);
    assert.equal(glints.material.depthWrite,false);
    assert.equal(glints.material.uniforms.time.value,0);
    assert.ok(!Object.values(glints.material.uniforms).some(u=>u.value instanceof T.Texture),'no texture is needed for the soft glints');
    let lights=0;const fittings=[];
    world.root.traverse(o=>{if(o instanceof T.PointLight)lights++;if(o instanceof T.InstancedMesh&&o.name.includes('flickering light fittings'))fittings.push(o);});
    assert.equal(lights,1,'reuse the existing practical light');
    assert.ok(fittings.length>0&&fittings.every(f=>f.instanceColor));
    const colors=new Set(fittings.flatMap(f=>Array.from({length:f.count},(_,i)=>{
      const color=new T.Color();f.getColorAt(i,color);return color.getHexString();
    })));
    assert.ok(colors.size>=3,'fixed candle and lantern fittings have varied warmth');

    for(const spec of crowd.userData.crowdSpecs)for(let step=0;step<=40;step++){
      const [x,z]=pathPoint(spec,step/40);
      assert.ok(!world.districtSolids.some(s=>x>=s.x0-.54&&x<=s.x1+.54&&z>=s.z0-.54&&z<=s.z1+.54),'crowd stays outside shop and lamp solids');
    }
    // A denser sampling than the reservation itself guards the actual guided view.
    for(let i=0;i<=7200;i++){
      const [x,y,z]=afterlifePose(i/7200).position;
      if(y>=87||x<=70||x>=95||z<=-154||z>=-106)continue;
      for(const spec of crowd.userData.crowdSpecs)assert.ok(distanceToPath(x,z,spec)>1.3,'guided camera remains clear of an entire patrol');
    }

    world.setVisible(true);
    const eye=new T.Vector3(78.5,83.805,-119.4),seen={intersectsSphere:()=>true,intersectsObject:()=>true},unseen={intersectsSphere:()=>false,intersectsObject:()=>true};
    world.update(0,true,1,1,0,1,eye,1,seen);
    world.update(.08,true,1,1,0,1,eye,1,seen);
    const body=crowd.children.find(o=>o.name.includes('skirt clothing'));
    const moving=matrixAt(body),time=glints.material.uniforms.time.value;
    const light=world.root.children.find(o=>o instanceof T.PointLight),intensity=light.intensity;
    assert.ok(time>0);
    world.update(8,false,1,1,0,1,eye,1,unseen);assert.equal(crowd.visible,false);
    world.update(9,false,1,1,0,1,eye,1,seen);assert.equal(crowd.visible,true);
    assert.deepEqual(matrixAt(body).elements,moving.elements);
    assert.equal(glints.material.uniforms.time.value,time);
    assert.equal(light.intensity,intensity);

    let geometryDisposed=0,glowDisposed=0;
    body.geometry.addEventListener('dispose',()=>geometryDisposed++);
    glints.geometry.addEventListener('dispose',()=>glowDisposed++);
    world.dispose();
    assert.equal(geometryDisposed,1);assert.equal(glowDisposed,1);
  }finally{if(world.root.parent)world.dispose();}
});
