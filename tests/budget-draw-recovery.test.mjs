import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const src=async name=>import(await sourceURL(new URL('../src/world/'+name,import.meta.url).pathname));
const {createBlossomCorolla}=await src('flora.ts');
const {InstancedProps,propTemplate,propPiece,consolidateDetailProps}=await src('prop-instancing.ts');

test('a single corolla retains all four petals, their authored normals and UVs',()=>{
 const petal=new T.SphereGeometry(1,4,2),corolla=createBlossomCorolla(petal);
 const source=petal.attributes.position,normal=petal.attributes.normal,uv=petal.attributes.uv;
 assert.equal(corolla.index.count,petal.index.count*4);
 const r=.13,x=50,y=.4,z=-20,actual=new T.Vector3(),expect=new T.Vector3();
 const originalNormals=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeScale(1/.64,1/.48,1/.64));
 for(let slot=0;slot<4;slot++){
  const a=slot*Math.PI*.5;
  for(let i=0;i<source.count;i++){
   const j=slot*source.count+i;
   actual.fromBufferAttribute(corolla.attributes.position,j).multiplyScalar(r).add(new T.Vector3(x,y+.02,z));
   expect.fromBufferAttribute(source,i).multiply(new T.Vector3(r*.64,r*.48,r*.64))
     .add(new T.Vector3(x+Math.cos(a)*r*.4,y+.02,z+Math.sin(a)*r*.4));
   assert.ok(actual.distanceTo(expect)<1e-6);
   actual.fromBufferAttribute(corolla.attributes.normal,j);
   expect.fromBufferAttribute(normal,i).applyMatrix3(originalNormals).normalize();
   assert.ok(actual.distanceTo(expect)<1e-6);
   assert.equal(corolla.attributes.uv.getX(j),uv.getX(i));
   assert.equal(corolla.attributes.uv.getY(j),uv.getY(i));
  }
  for(let i=0;i<petal.index.count;i++)assert.equal(corolla.index.getX(slot*petal.index.count+i),petal.index.getX(i)+slot*source.count);
 }
});

test('prop consolidation keeps every instance, shared material and baked transform',()=>{
 const root=new T.Group(),type='budget-fixture-petal',color=new T.Color('#4ce7ab');
 propTemplate(type,()=>[propPiece(new T.BoxGeometry(),color,0,0,0)]);
 const a=new InstancedProps(root).addWorld(type,{x:-20,y:2,z:5,s:.2,ry:.51}).flush()[0];
 const b=new InstancedProps(root).addWorld(type,{x:-22,y:.5,z:5,s:1.2}).flush()[0];
 b.rotation.y=-.3;b.position.set(1,2,3);root.updateMatrixWorld(true);
 const read=(mesh,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m.premultiply(mesh.matrix);};
 const expected=[read(a,0),read(b,0)], material=a.material,geometry=a.geometry;
 consolidateDetailProps(root);
 assert.equal(root.children.length,1);
 const mesh=root.children[0];
 assert.equal(mesh.count,2);
 assert.equal(mesh.material,material);
 assert.equal(mesh.geometry,geometry);
 assert.equal(mesh.castShadow,false);
 assert.equal(mesh.receiveShadow,true);
 for(let i=0;i<2;i++)assert.ok(read(mesh,i).elements.every((v,j)=>Math.abs(v-expected[i].elements[j])<1e-6));
 const c=mesh.geometry.attributes.color;
 for(let i=0;i<c.count;i++){
  assert.ok(Math.abs(c.getX(i)-color.r)<1/65535);
  assert.ok(Math.abs(c.getY(i)-color.g)<1/65535);
  assert.ok(Math.abs(c.getZ(i)-color.b)<1/65535);
 }
});

test('matching residents share immutable mesh data but not animation state or materials',async()=>{
 const {createEverydayResident}=await src('everyday-resident.ts');
 const makePalette=()=>new Proxy({}, {get(target,name){return target[name]??=(new T.MeshStandardMaterial());}});
 const palette=makePalette();
 const a=createEverydayResident(palette,palette.blue,0),b=createEverydayResident(palette,palette.pink,0);
 const meshList=root=>{const data=[];root.traverse(o=>{if(o instanceof T.Mesh)data.push(o);});return data;};
 const original=meshList(a.group),other=meshList(b.group);
 // Clothing tints may introduce different material combinations, but the
 // matching forearm geometry is immutable and can be shared safely.
 const armMesh=a.elbows[0].children.find(o=>o.isMesh),otherMesh=b.elbows[0].children.find(o=>o.isMesh);
 assert.equal(armMesh.geometry,otherMesh.geometry);
 assert.notEqual(armMesh,otherMesh);
 assert.ok(original.some(o=>o.material===palette.blue));
 assert.ok(other.some(o=>o.material===palette.pink));
 const before=otherMesh.getWorldPosition(new T.Vector3());
 a.elbows[0].rotation.x+=.45;
 a.group.position.set(7,0,1);
 assert.deepEqual(otherMesh.getWorldPosition(new T.Vector3()).toArray(),before.toArray());
 const second=makePalette();
 const different=createEverydayResident(second,second.pink,0);
 const separateMesh=different.elbows[0].children.find(o=>o.isMesh);
 assert.notEqual(separateMesh.geometry,armMesh.geometry);
});

test('packed room coordinates preserve topology, material data and culling bounds',async()=>{
 const {packStaticPositions}=await src('pack-static-positions.ts');
 const geo=new T.SphereGeometry(4,10,7).translate(-17,3,8);
 const srcPositions=geo.attributes.position.clone(),indices=geo.index,normals=geo.attributes.normal,uv=geo.attributes.uv;
 const packing=packStaticPositions(geo);
 assert.ok(packing);
 assert.equal(geo.attributes.position.array.byteLength,srcPositions.array.byteLength/2);
 assert.equal(geo.index,indices);
 assert.equal(geo.attributes.normal,normals);
 assert.equal(geo.attributes.uv,uv);
 const mesh=new T.Mesh(geo);
 mesh.position.copy(packing.center);mesh.scale.setScalar(packing.scale);mesh.updateMatrixWorld(true);
 geo.computeBoundingSphere();
 const bounds=geo.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
 const actual=new T.Vector3(),expected=new T.Vector3();
 for(let i=0;i<srcPositions.count;i++){
  actual.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mesh.matrixWorld);
  expected.fromBufferAttribute(srcPositions,i);
  assert.ok(actual.distanceTo(expected)<=.0005);
  assert.ok(actual.distanceTo(bounds.center)<=bounds.radius+1e-8);
 }
 assert.equal(packStaticPositions(new T.BoxGeometry(1000,1,1)),null);
});

test('room furniture batches do not mix separate rooms or drop instance colors',async()=>{
 const {consolidateHomeFurniture}=await src('prop-instancing.ts');
 const root=new T.Group(),geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial();
 const create=(owner,x,color)=>{
  const m=new T.InstancedMesh(geometry,material,1);
  m.name='bookcase volumes';m.userData.cityZone=owner;
  m.setMatrixAt(0,new T.Matrix4().makeTranslation(x,0,0));
  m.setColorAt(0,new T.Color(color));root.add(m);return m;
 };
 create('home',1,'#ff0000');create('home',2,'#00ff00');
 const upper=create('upper-home',3,'#0000ff');
 consolidateHomeFurniture(root);
 assert.equal(root.children.length,2);
 assert.ok(root.children.includes(upper));
 const joined=root.children.find(o=>o.userData.cityZone==='home');
 assert.equal(joined.count,2);
 const pos=new T.Matrix4(),color=new T.Color();
 for(let i=0;i<2;i++){
  joined.getMatrixAt(i,pos);joined.getColorAt(i,color);
  assert.equal(pos.elements[12],i+1);
  assert.equal(color.getHexString(),['ff0000','00ff00'][i]);
 }
});

test('rigid skin retains every original vertex through a changed pose and leaves held props alone',async()=>{
 const {combineResidentDraws,rememberResidentParts}=await src('resident-draw-batches.ts');
 const world=new T.Group(),root=new T.Group(),torso=new T.Group(),arm=new T.Group(),leg=new T.Group();
 world.add(root);root.add(torso,leg);torso.add(arm);
 torso.position.y=.95;arm.position.set(.24,.28,0);leg.position.set(-.12,.85,.04);
 root.position.set(10,0,-3);root.rotation.y=.3;root.scale.setScalar(.84);
 const material=new T.MeshStandardMaterial();
 const joints=[torso,arm,leg];
 const originals=joints.map((joint,i)=>{
  const body=new T.Mesh(new T.BoxGeometry(.13,.29,.08),material);
  body.position.set(.03,-.12,.1*i);body.rotation.x=.2*i;
  body.scale.set(1+i*.15,1,.94);
  joint.add(body);body.updateMatrix();return body;
 });
 rememberResidentParts(root,joints);
 const prop=new T.Mesh(new T.SphereGeometry(.08),material);arm.add(prop);
 const cleanup=combineResidentDraws(root);
 const skin=root.children.find(o=>o.isSkinnedMesh);
 assert.ok(skin);assert.equal(skin.material,material);assert.equal(prop.parent,arm);
 assert.ok(originals.every(o=>o.parent===null));
 const worldVertex=new T.Vector3(),skinVertex=new T.Vector3();
 const read=()=>{
  world.updateMatrixWorld(true);
  let offset=0;
  for(let k=0;k<originals.length;k++){
   const source=originals[k],joint=joints[k],p=source.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    worldVertex.fromBufferAttribute(p,i).applyMatrix4(source.matrix).applyMatrix4(joint.matrixWorld);
    skin.getVertexPosition(offset+i,skinVertex).applyMatrix4(skin.matrixWorld);
    assert.ok(skinVertex.distanceTo(worldVertex)<.00001);
   }
   offset+=p.count;
  }
  assert.equal(offset,skin.geometry.attributes.position.count);
 };
 read();
 root.position.set(-5,1.4,6);root.scale.setScalar(.68);root.rotateY(.43);
 arm.rotation.set(-.6,.1,.3);leg.rotation.set(.22,0,-.14);torso.rotation.y=.25;
 read();
 cleanup();
});

test('articulated near clothing follows the original crowd distance switch',async()=>{
 const {combineResidentDraws,rememberResidentParts}=await src('resident-draw-batches.ts');
 const {createCrowdLod}=await src('crowd-lod.ts');
 const scene=new T.Group(),resident=new T.Group(),bones=[];
 const shape=new T.BoxGeometry(.13,.22,.18),mat=new T.MeshStandardMaterial();
 scene.add(resident);
 for(let i=0;i<8;i++){
  const bone=new T.Group();bone.position.set((i%2)*.19,Math.floor(i/2)*.3,0);
  const part=new T.Mesh(shape,mat);bone.add(part);resident.add(bone);bones.push(bone);
 }
 rememberResidentParts(resident,bones);
 const crowd=createCrowdLod(scene,undefined,combineResidentDraws);
 const near=resident.children.find(o=>o.isSkinnedMesh);
 const far=resident.children.find(o=>o.userData.crowdProxy);
 assert.ok(near);assert.ok(far);assert.equal(crowd.count,1);
 assert.equal(near.geometry.attributes.position.count,8*shape.attributes.position.count);
 assert.equal(near.visible,true);assert.equal(far.visible,false);
 crowd.update(new T.Vector3(100,1,0));
 assert.equal(near.visible,false);assert.equal(far.visible,true);
 crowd.update(new T.Vector3(1,1,0));
 assert.equal(near.visible,true);assert.equal(far.visible,false);
 crowd.dispose();
});

test('reused miniature motifs keep the same labelled materials, triangles and silhouette',async()=>{
 const {calavera}=await src('objects.ts');
 const palette=new Proxy({},{get(target,key){return target[key]??=new T.MeshStandardMaterial();}});
 const standard=calavera(palette,true),reused=calavera(palette,true,true);
 const topics=model=>{
  model.position.set(26.95,2.92,-28.22);model.scale.setScalar(.3);
  model.updateMatrixWorld(true);
  const materialTriangles=new Map(),extents=new Map();
  const v=new T.Vector3();
  model.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const material=mesh.material.uuid,position=mesh.geometry.attributes.position;
   materialTriangles.set(material,(materialTriangles.get(material)??0)+(mesh.geometry.index?.count??position.count)/3);
   const b=extents.get(material)??new T.Box3();
   for(let i=0;i<position.count;i++)b.expandByPoint(v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld));
   extents.set(material,b);
  });
  return {materialTriangles,extents};
 };
 const base=topics(standard),repeat=topics(reused);
 assert.deepEqual(repeat.materialTriangles,base.materialTriangles);
 for(const [material,b] of repeat.extents){
  const a=base.extents.get(material);
  assert.ok(a.min.distanceTo(b.min)<1e-6);
  assert.ok(a.max.distanceTo(b.max)<1e-6);
 }
});

test('byte indices preserve every original triangle index, including 255',async()=>{
 const {packSmallIndex}=await src('pack-static-positions.ts');
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(256*3),3));
 mesh.setIndex([0,127,255,254,2,1]);
 const before=Array.from(mesh.index.array);
 packSmallIndex(mesh);
 assert.ok(mesh.index.array instanceof Uint8Array);
 assert.deepEqual(Array.from(mesh.index.array),before);
 const large=new T.BufferGeometry();
 large.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(257*3),3));
 large.setIndex([0,1,256]);
 packSmallIndex(large);
 assert.ok(large.index.array instanceof Uint16Array);
 assert.equal(large.index.getX(2),256);
});

test('static scatter bakes the exact coloured tail with no loss or duplicate placement',async()=>{
 const {bakeStaticPetalTail}=await src('flora.ts');
 const geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial({color:'#cc8222'});
 const group=new T.Group(),scatter=new T.InstancedMesh(geometry,material,3),matrix=new T.Matrix4();
 scatter.name='petal test';scatter.position.x=6;group.add(scatter);scatter.updateMatrix();
 for(let i=0;i<3;i++){
  matrix.makeRotationY(i*.3).scale(new T.Vector3(.13,.07,.09)).setPosition(i,0,-i);
  scatter.setMatrixAt(i,matrix);
  scatter.setColorAt(i,new T.Color(['#ff0022','#aabb11','#ffaaff'][i]));
 }
 const transforms=[1,2].map(i=>{const m=new T.Matrix4();scatter.getMatrixAt(i,m);return m.premultiply(scatter.matrix);});
 const baked=bakeStaticPetalTail(scatter,2);
 assert.equal(scatter.count,1);
 assert.equal(scatter.instanceMatrix.array.length,16);
 assert.equal(baked.geometry.index.count,geometry.index.count*2);
 assert.equal(baked.name,'petal test fixed scatter');
 assert.ok(baked.material.vertexColors);
 assert.equal(baked.material.color.getHexString(),material.color.getHexString());
 const p=geometry.attributes.position,b=baked.geometry.attributes.position;
 const expected=new T.Vector3(),dest=new T.Vector3(),tint=new T.Color();
 baked.updateMatrix();
 for(let i=0;i<2;i++)for(let j=0;j<p.count;j++){
  expected.fromBufferAttribute(p,j).applyMatrix4(transforms[i]);
  dest.fromBufferAttribute(b,i*p.count+j).applyMatrix4(baked.matrix);
  assert.ok(expected.distanceTo(dest)<=.0005);
  tint.fromBufferAttribute(baked.geometry.attributes.color,i*p.count+j);
  assert.equal(tint.getHexString(),['aabb11','ffaaff'][i]);
 }
});

test('static finish tables keep original material values and assign whole vertex ranges',async()=>{
 const {combineStaticFinishes}=await src('static-finish-batches.ts');
 const srcA=new T.MeshStandardMaterial({color:'#be5924',roughness:.24,metalness:.32});
 const srcB=new T.MeshStandardMaterial({color:'#41abac',roughness:.71,metalness:.04,emissive:'#19402a',emissiveIntensity:.22});
 const a=new T.BoxGeometry(),b=new T.BoxGeometry().translate(.45,.1,0);
 const shadow=new T.MeshStandardMaterial({color:'#aaaaaa'});
 const separateMap=new T.MeshStandardMaterial({color:'#bbbbbb',map:new T.Texture()});
 const items=new Map([
  ['home'+srcA.uuid,{material:srcA,geos:[a]}],
  ['home'+srcB.uuid,{material:srcB,geos:[b]}],
  ['home'+shadow.uuid,{material:shadow,geos:[new T.BoxGeometry()]}],
  ['home'+separateMap.uuid,{material:separateMap,geos:[new T.BoxGeometry()]}],
 ]);
 combineStaticFinishes(items,(_,m)=>m!==shadow);
 assert.equal(items.size,3,'do not merge separate textures or shadow classes');
 const combined=[...items.values()].find(r=>r.material.name==='Static finish palette');
 assert.ok(combined?.shadow);
 assert.equal(combined.geos.length,2);
 const counts=combined.geos.map(g=>g.attributes.position.count);
 assert.equal(combined.geos[0].index.count,a.index.count);
 assert.equal(combined.geos[1].index.count,b.index.count);
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 combined.material.onBeforeCompile(shader,{});
 assert.deepEqual(shader.uniforms.uFinishEnds.value,[counts[0],counts[0]+counts[1]]);
 assert.deepEqual(shader.uniforms.uFinishColor.value.map(x=>x.getHexString()),['be5924','41abac']);
 assert.deepEqual(shader.uniforms.uFinishSurface.value.map(x=>x.toArray()),[[.24,.32],[.71,.04]]);
 assert.deepEqual(shader.uniforms.uFinishGlow.value[1].toArray(),srcB.emissive.clone().multiplyScalar(.22).toArray());
 assert.match(shader.vertexShader,/gl_VertexID<uFinishEnds/);
 assert.match(shader.fragmentShader,/int finishIndex=.*;\s*vec3 totalEmissiveRadiance=uFinishGlow\[finishIndex\];/);
 assert.match(shader.fragmentShader,/float roughnessFactor = uFinishSurface\[finishIndex\]\.x/);
 assert.match(shader.fragmentShader,/float metalnessFactor = uFinishSurface\[finishIndex\]\.y/);
});
