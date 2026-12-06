import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {renderProfile} from '../src/render-policy.mjs';
import {createGait,easeWalk,walkSubsteps,WALK} from '../src/world/walk-motion.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const load=file=>sourceURL(path.join(root,file)).then(url=>import(url));

function figure(parts=12){
  const person=new T.Group(),torso=new T.Group(),prop=new T.Group();person.add(torso,prop);
  const geometry=new T.SphereGeometry(.2,8,6),skin=new T.MeshStandardMaterial({color:'#b77954'}),flame=new T.MeshBasicMaterial({color:'#ffdc7e',toneMapped:false});
  for(let i=0;i<parts;i++){const part=new T.Mesh(geometry,skin);part.position.y=.2+i*.12;torso.add(part);}
  const candle=new T.Mesh(geometry,flame);candle.position.set(.3,1,0);torso.add(candle);
  const tooth=new T.Mesh(geometry,skin);tooth.scale.setScalar(.01);torso.add(tooth);
  const spare=new T.Mesh(geometry,skin);prop.add(spare);prop.visible=false;
  return {person,torso,prop};
}

test('distant figures draw as baked proxies and return to full articulation nearby',async()=>{
  const {createCrowdLod,CROWD_LOD_DISTANCE,CROWD_LOD_HYSTERESIS}=await load('src/world/crowd-lod.ts');
  const town=new T.Group(),a=figure(),b=figure();b.person.position.set(60,0,0);town.add(a.person,b.person);
  const building=new T.Group();for(let i=0;i<20;i++){const wall=new T.Mesh(new T.BoxGeometry(6,4,.3),new T.MeshStandardMaterial());wall.position.x=i*6;building.add(wall);}town.add(building);
  const lod=createCrowdLod(town);
  assert.equal(lod.count,2,'only figure-sized subtrees receive a proxy; the long building does not');
  assert.equal(a.person.children[0],a.torso,'original children keep their positions for code that addresses limbs by index');
  const proxies=a.person.children.filter(c=>c.userData.crowdProxy);
  assert.equal(proxies.length,2,'lit parts and glowing parts bake into one mesh each');
  assert.ok(proxies.every(p=>!p.visible));
  const lit=proxies.find(p=>p.material instanceof T.MeshStandardMaterial),unit=a.torso.children[0].geometry.attributes.position.count;
  assert.equal(lit.geometry.attributes.position.count,unit*12,'hidden props and sub-pixel parts are left out of the proxy');
  const camera=new T.Vector3(0,1.7,0);town.updateMatrixWorld(true);
  lod.update(camera,1);
  assert.equal(a.torso.visible,true);assert.ok(proxies.every(p=>!p.visible),'a nearby figure keeps its parts');
  assert.equal(b.torso.visible,false);assert.ok(b.person.children.filter(c=>c.userData.crowdProxy).every(p=>p.visible),'a far figure draws only its proxies');
  assert.equal(b.prop.visible,false);
  b.person.position.x=CROWD_LOD_DISTANCE-CROWD_LOD_HYSTERESIS/2;town.updateMatrixWorld(true);lod.update(camera,1);
  assert.equal(b.torso.visible,false,'hysteresis prevents flicker at the switch distance');
  b.person.position.x=5;town.updateMatrixWorld(true);lod.update(camera,1);
  assert.equal(b.torso.visible,true);assert.equal(b.prop.visible,false,'parts hidden before the switch stay hidden after it');
  lod.update(camera,.1);
  assert.equal(b.torso.visible,false,'a lower detail scale simplifies sooner');
  lod.update(undefined);
  assert.equal(b.torso.visible,true,'without a camera every figure is fully detailed');
});

test('detail distance follows the chosen quality and automatic downshifts',()=>{
  const input={width:1280,height:800,dpr:1};
  const auto=renderProfile(input).detail;
  assert.equal(auto,1);
  assert.ok(renderProfile({...input,quality:'high'}).detail>renderProfile({...input,quality:'balanced'}).detail);
  assert.ok(renderProfile({...input,quality:'balanced'}).detail>auto);
  assert.ok(renderProfile({...input,coarse:true}).detail<auto);
  assert.ok(renderProfile({...input,tier:1}).detail<auto&&renderProfile({...input,tier:2}).detail<renderProfile({...input,tier:1}).detail);
  assert.ok(renderProfile({...input,quality:'low'}).detail<=renderProfile({...input,tier:2}).detail);
});

test('every spatial letter keeps its full outline, including the two-counter g',async()=>{
  const {letterShapes}=await load('src/world/lettering.ts');
  const area=text=>{const g=new T.ShapeGeometry(letterShapes(text,1),3).toNonIndexed(),p=g.attributes.position,tri=new T.Triangle();let total=0;for(let i=0;i<p.count;i+=3){tri.a.fromBufferAttribute(p,i);tri.b.fromBufferAttribute(p,i+1);tri.c.fromBufferAttribute(p,i+2);total+=tri.getArea();}return total;};
  const shapes=letterShapes('g',1);
  assert.equal(shapes.length,1);assert.equal(shapes[0].holes.length,2);
  assert.ok(area('g')>area('o')*1.15,'g is drawn as a whole letter rather than a dot');
  assert.ok(Math.abs(area('Light among')-[...'Lightamong'].reduce((sum,ch)=>sum+area(ch),0))<1e-6,'nesting stays per letter across a phrase');
  for(const ch of 'aeobdpq')assert.equal(letterShapes(ch,1)[0].holes.length,1);
});

test('copying a parametric geometry does not regenerate it',async()=>{
  const {cloneGeometry}=await load('src/world/objects.ts');
  const sphere=new T.SphereGeometry(1,5,3),copy=cloneGeometry(sphere);
  assert.equal(copy.constructor,T.BufferGeometry);
  assert.equal(copy.attributes.position.count,sphere.attributes.position.count);
  assert.notEqual(copy.attributes.position,sphere.attributes.position);
});

test('walking eases in and out, hurries with Shift and settles exactly at rest',()=>{
  const gait=createGait();
  easeWalk(gait,1,0,1/60);
  assert.ok(gait.forward>0&&gait.forward<.5,'the first frame is a gentle start');
  for(let i=0;i<120;i++)easeWalk(gait,1,0,1/60);
  assert.ok(Math.abs(gait.forward-1)<.001);
  for(let i=0;i<120;i++)easeWalk(gait,1,0,1/60,true);
  assert.ok(Math.abs(gait.forward-WALK.run)<.001);
  for(let i=0;i<120;i++)easeWalk(gait,1,1,1/60);
  assert.ok(Math.abs(Math.hypot(gait.forward,gait.strafe)-1)<.001,'diagonal walking is no faster');
  for(let i=0;i<120;i++)easeWalk(gait,0,0,1/60);
  assert.deepEqual(gait,{forward:0,strafe:0});
  assert.equal(walkSubsteps(.05),1);assert.equal(walkSubsteps(.25),3);
});

test('approaching a figure never makes its articulated parts disappear',async()=>{
 const {createCrowdLod}=await load('src/world/crowd-lod.ts');
 const root=new T.Group(),f=figure();root.add(f.person);root.updateMatrixWorld(true);
 const lod=createCrowdLod(root),camera=new T.Vector3(40,1.7,0);
 lod.update(camera,1,2.5);assert.equal(f.torso.visible,false,'far proxy is used');
 for(const x of [4,2.4,1,.1,0,1,3]){camera.x=x;lod.update(camera,1,2.5);assert.equal(f.torso.visible,true,`figure stays visible at ${x}m`);}
 assert.equal(f.prop.visible,false,'originally hidden alternate stays hidden');lod.dispose();
});

test('High does not extend the crowd switch distance, and the authored close mesh is intact',async()=>{
  const {createCrowdLod}=await load('src/world/crowd-lod.ts');
  const town=new T.Group(),actor=figure();town.add(actor.person);
  const authored=actor.torso.children[0].geometry;
  actor.person.position.x=34;town.updateMatrixWorld(true);
  const lod=createCrowdLod(town);
  lod.update(new T.Vector3(),1.8);
  assert.equal(actor.torso.visible,false);
  actor.person.position.x=10;town.updateMatrixWorld(true);
  lod.update(new T.Vector3(),1.8);
  assert.equal(actor.torso.visible,true);
  assert.equal(actor.torso.children[0].geometry,authored);
});

test('only the distant proxy compacts geometry, with finite normals and cached output',async()=>{
  const {compactCrowdPart,proxyTriangles}=await load('src/world/crowd-proxy-geometry.ts');
  const source=new T.SphereGeometry(1,36,24),initial=source.index.count;
  const simplified=compactCrowdPart(source,120);
  assert.notEqual(simplified,source);
  assert.equal(source.index.count,initial);
  assert.ok(proxyTriangles(simplified)<proxyTriangles(source)*.3);
  assert.equal(compactCrowdPart(source,120),simplified);
  assert.ok(simplified.attributes.normal.array.every(Number.isFinite));
  simplified.computeBoundingBox();
  assert.ok(simplified.boundingBox.getSize(new T.Vector3()).toArray().every(value=>value>1.6));
});
