import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeDistricts,districtSolids} from '../src/world/afterlife-layout.mjs';
import {doorTrailRoutes} from '../src/world/afterlife-trail-routes.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),
 createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createAfterlifeDistricts}=await import(await sourceURL(new URL('../src/world/afterlife-districts.ts',import.meta.url).pathname));
const {spiritStreetPrototypeIds}=await import(await sourceURL(new URL('../src/world/spirit-street-facades.ts',import.meta.url).pathname));

const palette=createPalette(),root=new T.Group(),world=createAfterlifeDistricts(root,palette),spheres=[];
root.updateMatrixWorld(true);
world.update(0,false,new T.Vector3(86,84,-125),{intersectsSphere:s=>{spheres.push(s.clone());return true;}});
const point=new T.Vector3();
/** Static building geometry of one shop in its own local frame; the resident rig and instanced petals are not walls. */
function survey(d){
 const group=root.getObjectByName(d.name+' · open interior'),vertices=[],materials=new Set();let meshes=0,triangles=0;
 group.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  meshes++;triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1);materials.add(o.material);
  let actor=false;for(let n=o;n&&n!==group;n=n.parent)if(/neighbor$/.test(n.name))actor=true;
  if(actor||o instanceof T.InstancedMesh)return;
  const position=o.geometry.attributes.position;
  for(let i=0;i<position.count;i++){point.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);vertices.push({x:point.x-d.x,y:point.y-82,z:point.z-d.z,material:o.material});}
 });
 return {group,vertices,meshes,triangles:Math.round(triangles),materials:materials.size};
}
const surveys=Object.fromEntries(afterlifeDistricts.map(d=>[d.id,survey(d)])),district=id=>afterlifeDistricts.find(d=>d.id===id);
const span=(vertices,axis)=>[Math.min(...vertices.map(v=>v[axis])),Math.max(...vertices.map(v=>v[axis]))];

test('exactly the Cantina and the mask workshop carry prototype elevations',()=>{
 assert.deepEqual([...spiritStreetPrototypeIds],['cantina','workshop']);
 for(const d of afterlifeDistricts){
  let found;surveys[d.id].group.traverse(o=>{if(o.userData.spiritStreetPrototype)found=o.userData.spiritStreetPrototype;});
  assert.equal(found,spiritStreetPrototypeIds.includes(d.id)?d.id:undefined,`${d.id} prototype marker`);
 }
});

test('prototype shops keep their doorway, their colliders and the shared walking-height envelope',()=>{
 assert.deepEqual(doorTrailRoutes.find(r=>r.id==='cantina').door,[76,-104.65]);
 assert.deepEqual(doorTrailRoutes.find(r=>r.id==='workshop').door,[96,-137.65]);
 // The market is an untouched shop with the same shell and no extra props outside its walls.
 const reference=surveys.market.vertices.filter(v=>v.y<2.2);
 for(const id of spiritStreetPrototypeIds){
  const d=district(id),low=surveys[id].vertices.filter(v=>v.y<2.2);
  for(const axis of ['x','z']){
   const [min,max]=span(low,axis),[refMin,refMax]=span(reference,axis);
   assert.ok(min>=refMin-1e-6&&max<=refMax+1e-6,`${id} reaches ${axis} ${min.toFixed(3)}..${max.toFixed(3)} below head height; the shared shell reaches ${refMin.toFixed(3)}..${refMax.toFixed(3)}`);
  }
  // Nothing under 4.5 m stands further out from a side wall than the collider's own 0.28 m visitor margin.
  const sides=surveys[id].vertices.filter(v=>v.y<4.5&&Math.abs(v.z)<3.6);
  assert.ok(Math.max(...sides.map(v=>Math.abs(v.x)))<=4.2+.28,`${id} has side-wall geometry in the walkway below 4.5 m`);
  const walls=districtSolids.filter(r=>r[0]>=d.x-4.3&&r[1]<=d.x+4.3&&r[2]>=d.z-4.3&&r[3]<=d.z+4.3);
  assert.equal(walls.length,5,`${id} keeps three wall colliders, a counter and a resident`);
 }
});

test('prototype geometry stays inside its culling sphere with room to spare',()=>{
 for(const id of spiritStreetPrototypeIds){
  const d=district(id),sphere=spheres.find(s=>s.center.x===d.x&&s.center.z===d.z),bounds=new T.Box3().setFromObject(surveys[id].group);
  let corner=0;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corner=Math.max(corner,new T.Vector3(x,y,z).distanceTo(sphere.center));
  assert.ok(sphere.radius-corner>=2,`${id} leaves only ${(sphere.radius-corner).toFixed(2)} m inside its ${sphere.radius} m culling sphere`);
 }
});

test('prototype elevations cost no more than the shared elevation they replace',()=>{
 // Measured at PR #26's head (2e8d991) with tools/spirit-street-facade-audit.mjs.
 const before={cantina:{meshes:50,triangles:34407,materials:29},workshop:{meshes:52,triangles:42311,materials:29}};
 for(const id of spiritStreetPrototypeIds)for(const key of ['meshes','triangles','materials'])
  assert.ok(surveys[id][key]<=before[id][key],`${id} ${key}: ${surveys[id][key]} now, ${before[id][key]} before`);
});

test('upper-storey glazing is set back in the wall instead of lying on its face',()=>{
 for(const id of spiritStreetPrototypeIds){
  const glass=surveys[id].vertices.filter(v=>v.material===palette.window&&v.y>5.3&&v.y<7.2);
  assert.ok(glass.length>=24,`${id} has upper-storey glass`);
  const proud=Math.max(...glass.map(v=>Math.max(Math.abs(v.x),Math.abs(v.z))));
  assert.ok(proud<=4.14-.25,`${id} glass reaches ${proud.toFixed(3)} m; the wall face is at 4.14 m`);
 }
 // The untouched shops still glaze on the face, which is what the prototypes are being compared with.
 const shared=surveys.market.vertices.filter(v=>v.material===palette.window&&v.y>5.6&&v.y<7.2);
 assert.ok(Math.max(...shared.map(v=>v.z))>4.14);
});

test.after(()=>world.dispose());
