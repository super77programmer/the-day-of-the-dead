import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {journeyPose, blockedAt} from '../src/world/journey.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {CALAVERA_GATE,buildCalaveraGate}=await load('src/world/calavera-gate.ts');
const {propGeometry}=await load('src/world/prop-instancing.ts');
const {GATE_SKULL,GATE_BLOOM}=await load('src/world/gate-motifs.ts');
const {createNeighborhood}=await load('src/world/neighborhood.ts');

const scene=new T.Scene(),world=createNeighborhood(scene);
const gate=world.colliders.filter(c=>c.name==='calavera gate pillar');
const laneClear=(lane,radius,eye)=>{for(let z=-3.5;z<=.5;z+=.1)if(blockedAt(lane,z,world.colliders,radius,eye))return false;return true;};

test('the calavera gate stands on the main-street seam with its pillars as the only new solids',()=>{
  assert.ok(gate.length>=2,'both pillars register colliders, got '+gate.length);
  for(const side of [-1,1]){
    const pillar=gate.filter(c=>side*(c.minX+c.maxX)/2>0);
    assert.ok(pillar.length>=1,'pillar collider on the '+side+' side');
    const x0=Math.min(...pillar.map(c=>c.minX)),x1=Math.max(...pillar.map(c=>c.maxX));
    // The ground masonry sits outside the footpaths, between them and the flanking houses.
    assert.ok(Math.abs(x0+ -0)>0,'sanity');
    assert.ok(side<0?x1<-CALAVERA_GATE.roadHalfWidth:x0>CALAVERA_GATE.roadHalfWidth,'pillar never narrows the car road');
    assert.ok(side<0?x1>-CALAVERA_GATE.footpathHalfWidth-1.2:x0<CALAVERA_GATE.footpathHalfWidth+1.2,'pillar stays near the street corridor it frames');
    assert.ok((Math.min(...pillar.map(c=>c.minY)))<=.02,'pillar collider reaches the ground');
    const z0=Math.min(...pillar.map(c=>c.minZ)),z1=Math.max(...pillar.map(c=>c.maxZ));
    assert.ok(z0<=CALAVERA_GATE.z&&z1>=CALAVERA_GATE.z,'pillar straddles the gate line');
  }
  // Symmetry about the street centreline keeps both approach views composed.
  const left=Math.min(...gate.map(c=>c.minX)),right=Math.max(...gate.map(c=>c.maxX));
  assert.ok(Math.abs(left+right)<.35,'pillars are symmetric about x=0, got '+left+','+right);
});

test('the whole street stays open: walkable footpaths and drivable lanes pass under the arch',()=>{
  // Full road corridor at the gate line stays walkable…
  for(let x=-2.6;x<=2.6;x+=.2)assert.equal(blockedAt(x,CALAVERA_GATE.z,world.colliders,.24,1.75),false,'road blocked at x='+x);
  // …and the outer footpaths still pass the pillars with a real body envelope.
  for(const x of [3.3,-3.3])assert.equal(blockedAt(x,CALAVERA_GATE.z,world.colliders,.24,1.75),false,'footpath pinched shut at x='+x);
  // A car envelope (1.9 m wide, 2.2 m tall) drives both lanes straight through the gate.
  for(const lane of [1.45,-1.45])assert.ok(laneClear(lane,.95,2.2),'car lane x='+lane+' blocked inside the gate band');
  // Even a tall clearance check passes: the elliptical soffit clears the whole road width.
  for(const lane of [1.45,-1.45])assert.ok(laneClear(lane,.95,3.4),'arch soffit too low over lane x='+lane);
  // But the masonry itself is solid, so nobody walks through a pillar.
  for(const x of [CALAVERA_GATE.pillarX,-CALAVERA_GATE.pillarX])assert.equal(blockedAt(x,CALAVERA_GATE.z,world.colliders,.24,1.75),true,'pillar not solid at x='+x);
});

test('the guided walk and the opening keep each other clear',()=>{
  let blocked=0;
  for(let i=0;i<=2500;i++){
    const p=i/2500*.25,pose=journeyPose(p).position;
    if(blockedAt(pose[0],pose[2],world.colliders,.24,pose[1]))blocked++;
  }
  assert.equal(blocked,0,'guided route collides with the gate: '+blocked+' samples');
});

test('skull and flower motifs are two static instanced batches, not per-piece meshes',()=>{
  const batches=[];
  scene.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.startsWith('Detail lane gate:'))batches.push(o);});
  const skulls=batches.find(b=>b.name.endsWith(GATE_SKULL)),blooms=batches.find(b=>b.name.endsWith(GATE_BLOOM));
  assert.ok(skulls&&blooms,'both motif batches present: '+batches.map(b=>b.name).join(','));
  assert.ok(skulls.count>=5,'pillar faces and the crown carry the medallions');
  assert.ok(blooms.count>=40,'garlands, capital rings and attic blooms are instanced');
  for(const batch of [skulls,blooms]){
    assert.equal(batch.instanceMatrix.usage,T.StaticDrawUsage,'static draw usage');
    assert.equal(batch.castShadow,false,'no shadow casting from detail-lane batches');
    if(!batch.boundingSphere)batch.computeBoundingSphere();
    assert.ok(Number.isFinite(batch.boundingSphere.radius)&&batch.boundingSphere.radius>0,'finite bounds');
    for(let i=0;i<batch.count;i++){const m=new T.Matrix4();batch.getMatrixAt(i,m);const e=m.elements;assert.ok(e.every(Number.isFinite),'finite instance matrix');}
  }
  // Medallions cover both pillar faces plus the crown; blooms hug the arch lips.
  const skullSpots=[];for(let i=0;i<skulls.count;i++){const m=new T.Matrix4();skulls.getMatrixAt(i,m);skullSpots.push(new T.Vector3().setFromMatrixPosition(m));}
  assert.ok(skullSpots.filter(v=>Math.abs(v.x)>CALAVERA_GATE.pillarX-1).length>=4,'medallions on all four pillar faces');
  assert.ok(skullSpots.some(v=>Math.abs(v.x)<.5&&v.y>CALAVERA_GATE.pedestalTop),'crown skull sits on the attic pedestal');
});

test('marigold stems mount face-out on both pillar and arch surfaces',()=>{
 const blooms=scene.getObjectByName(`Detail lane ${GATE_BLOOM}`);
 const matrix=new T.Matrix4(),spot=new T.Vector3(),axis=new T.Vector3();
 let faces=0;
 for(let i=0;i<blooms.count;i++){
  blooms.getMatrixAt(i,matrix);spot.setFromMatrixPosition(matrix);
  const dz=spot.z-CALAVERA_GATE.z;
  if(Math.abs(spot.x)<CALAVERA_GATE.openingHalfWidth&&spot.y>CALAVERA_GATE.springY&&Math.abs(dz)>.4||
     Math.abs(spot.x)>4.9&&spot.y<3.1){
   axis.set(0,1,0).transformDirection(matrix);
   assert.ok(axis.z*Math.sign(dz)>.99,`bloom ${i} faces away from its mounting normal`);
   assert.ok(Math.abs(dz)<=Math.max(.6,CALAVERA_GATE.headDepth/2),`bloom ${i} floats off the stone`);
   faces++;
  }
 }
 assert.equal(faces,30);
});

test('pillar lanterns glow by emissive geometry and halo sprites, never new lights',()=>{
  let halos=0;
  scene.traverse(o=>{
    if(o.isSprite&&Math.abs(Math.abs(o.position.x)-CALAVERA_GATE.pillarX)<.6&&Math.abs(o.position.z-CALAVERA_GATE.z-.6-.46)<.7&&o.position.y>2&&o.position.y<3.2)halos++;
  });
  assert.equal(halos,2,'both lantern flames get the existing halo treatment');
});

test('the gate survives static batching as merged masonry and intact motif batches',()=>{
  world.update(0,.915,true,true,new T.Vector3(0,2.65,7.9));
  const batches=[];
  scene.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.startsWith('Detail lane gate:'))batches.push(o);});
  assert.equal(batches.length,2,'motif batches keep their identity after the zone batch pass');
  const box=new T.Box3(new T.Vector3(-6.2,0,CALAVERA_GATE.z-1),new T.Vector3(6.2,9.2,CALAVERA_GATE.z+1));
  let masonry=0;
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o instanceof T.InstancedMesh)return;
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    const b=new T.Box3().setFromObject(o);
    if(b.intersectsBox(box))masonry++;
  });
  assert.ok(masonry>=6,'gate masonry still drawn inside the gate volume after batching: '+masonry);
});

test('a standalone build of the gate stays small, finite and inside its authored footprint',()=>{
  const fresh=new T.Scene(),root=new T.Group();fresh.add(root);
  const g=buildCalaveraGate(root,world.p);
  let meshes=0,solids=0,lights=0;const materials=new Set();
  g.traverse(o=>{
    if(o instanceof T.InstancedMesh)return;
    if(o instanceof T.Mesh){meshes++;materials.add(o.material.uuid);if(o.userData.solid)solids++;}
    if(o.isLight)lights++;
    for(const v of o.position.toArray())assert.ok(Number.isFinite(v),'finite transform');
  });
  // The motif batches are parented on the identity root (the batching pass re-parents them there).
  let instanced=0;
  root.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.startsWith('Detail lane gate:'))instanced++;});
  assert.ok(meshes<=40,'masonry stays a handful of merged draws: '+meshes);
  assert.ok(materials.size<=10,'shared town materials, no per-piece materials: '+materials.size);
  assert.equal(instanced,2,'exactly two instanced motif batches');
  assert.equal(lights,0,'the gate adds no lights of its own');
  assert.ok(solids>=2,'pillar masonry flagged solid for the collider sweep');
  const box=new T.Box3().setFromObject(g);
  assert.ok(box.max.y<=9.2&&box.max.y>=7.3,'masonry crown in the authored band: '+box.max.y.toFixed(2));
  assert.ok(Math.abs(box.min.x)>5.5&&box.max.x<12.1,'gate spans the corridor without swallowing the facades');
  assert.equal(box.min.z>CALAVERA_GATE.z-1.1&&box.max.z<CALAVERA_GATE.z+1.5,true,'gate depth hugs the gate line');
  // The instanced crown skull rides on the pedestal and stays inside the authored silhouette.
  let crownTop=0;
  root.traverse(o=>{
    if(!(o instanceof T.InstancedMesh)||!o.name.endsWith(GATE_SKULL))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const m=new T.Matrix4(),corner=new T.Vector3();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      for(const [x,y] of [[0,o.geometry.boundingBox.max.y]]){
        corner.set(x,y,0).applyMatrix4(m);
        if(corner.y>crownTop)crownTop=corner.y;
      }
    }
  });
  assert.ok(crownTop>8.2&&crownTop<=9.2,'crown skull tops the gate silhouette: '+crownTop.toFixed(2));
  // The opening actually clears the outer car lane: soffit height above the road edge.
  const soffitAt=CALAVERA_GATE.springY+CALAVERA_GATE.headRise*Math.sqrt(1-(CALAVERA_GATE.roadHalfWidth/CALAVERA_GATE.openingHalfWidth)**2);
  assert.ok(soffitAt>4.6,'soffit over the road edge clears tall vehicles: '+soffitAt.toFixed(2));
  g.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose?.();});
  root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
});

test('gate motif templates merge into vertex-coloured, indexed, uv-free geometry',()=>{
  for(const key of [GATE_SKULL,GATE_BLOOM]){
    const geo=propGeometry(key);
    assert.ok(geo.index,'indexed for batching');
    assert.ok(geo.getAttribute('color'),'vertex colours carry the art direction');
    assert.ok(!geo.getAttribute('uv'),'uv dropped per detail-lane convention');
    if(!geo.boundingBox)geo.computeBoundingBox();
    assert.ok(geo.boundingBox.getSize(new T.Vector3()).length()>0,'non-empty template');
    assert.ok(Number.isFinite(geo.boundingBox.min.x+geo.boundingBox.max.y),'finite template bounds');
  }
});

test('arch-facing stones stay in the arch band, not at visitor height',()=>{
  const local=new T.Scene();
  const root=buildCalaveraGate(local,world.p);
  const stones=root.getObjectByName('Matching arch stones');
  assert.ok(stones);
  assert.equal(stones.children.length,18);
  root.updateMatrixWorld(true);
  for(const stone of stones.children){
    const bounds=new T.Box3().setFromObject(stone);
    assert.ok(bounds.min.y>3.5,'arch stone protrudes into pedestrian view: '+bounds.min.y);
    assert.ok(bounds.max.y<7.3,'arch stone floats above the arch: '+bounds.max.y);
  }
});
