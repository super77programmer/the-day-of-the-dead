import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {operaWallSolids} from '../src/world/opera-layout.mjs';

const {createAfterlifeTheatre}=await import(await sourceURL(new URL('../src/world/afterlife-theatre.ts',import.meta.url).pathname));
const colors=['wood','woodLight','stone','iron','window','flame','teal','rose','ochre','purple','cream','white','dark','gold'];
const p=Object.fromEntries(colors.map(color=>[color,new T.MeshStandardMaterial()]));
const plaza=new T.Group(),theatre=createAfterlifeTheatre(plaza,p);
plaza.updateMatrixWorld(true);
const meshes=[];theatre.group.traverse(o=>{if(o.isMesh)meshes.push(o);});
const ray=new T.Raycaster();
function clear(from,to,description){
 const direction=to.clone().sub(from);ray.set(from,direction.clone().normalize());ray.near=.025;ray.far=direction.length()-.025;
 const hits=ray.intersectObjects(meshes,false);
 assert.equal(hits.length,0,description+(hits[0]?' hits '+hits[0].object.name+' at '+hits[0].point.toArray():''));
}

test('the opera house encloses its stalls and three galleries around a clear central aisle',()=>{
 assert.equal(theatre.seats.length,267);
 assert.equal(theatre.seats.filter(s=>s.y<1).length,165);
 assert.deepEqual([...new Set(theatre.seats.filter(s=>s.y>1).map(s=>s.y))],[4,7.6,11.2]);
 assert.ok(theatre.group.getObjectByName('Opera enclosed coffered ceiling'));
 assert.ok(theatre.group.getObjectByName('Opera arched entrance wall'));
 assert.ok(theatre.group.getObjectByName('Opera stage back wall'));
 for(const {g,radius} of theatre.spaces){
  assert.ok(Math.abs(g.position.x)-radius>=1.2,'the central aisle remains at least 2.4m wide');
  assert.ok(g.position.x-radius>theatre.floorBounds.x0&&g.position.x+radius<theatre.floorBounds.x1);
  assert.ok(g.position.z-radius>theatre.floorBounds.z0&&g.position.z+radius<theatre.floorBounds.z1);
 }
 for(const x of [-.9,0,.9])for(const y of [.4,1,1.75])
  clear(new T.Vector3(x,y,12.2),new T.Vector3(x,y,-3.6),'entrance and stalls aisle at '+x+','+y);
});

test('the lantern recipient has a real reserved chair beside the visitor, with no duplicate occupant',()=>{
 const reserved=theatre.seats.filter(s=>s.reserved);assert.equal(reserved.length,1);
 assert.equal(reserved[0].x,-1.8);assert.ok(Math.abs(reserved[0].z-6.6)<1e-10);
 assert.deepEqual(theatre.reservedSeat.position,[-1.8,.08,6.6]);
 const heads=theatre.group.getObjectByName('Opera seated audience skulls');assert.equal(heads.count,266);
 const matrices=new T.Matrix4(),point=new T.Vector3();
 for(let i=0;i<heads.count;i++){heads.getMatrixAt(i,matrices);point.setFromMatrixPosition(matrices);assert.ok(Math.hypot(point.x+1.8,point.z-6.575)>.2,'a stock spectator occupies the recipient chair');}
});

test('ground chair and seated spectator vertices stay inside their walking obstacle',()=>{
 const floorSeats=theatre.seats.filter(s=>s.y<1),matrix=new T.Matrix4(),point=new T.Vector3(),translation=new T.Vector3();
 theatre.group.traverse(object=>{
  if(!object.isInstancedMesh)return;
  const vertices=object.geometry.attributes.position;
  for(let instance=0;instance<object.count;instance++){
   object.getMatrixAt(instance,matrix);translation.setFromMatrixPosition(matrix);if(translation.y>2)continue;
   for(let vertex=0;vertex<vertices.count;vertex++){
    point.fromBufferAttribute(vertices,vertex).applyMatrix4(matrix);
    const nearest=Math.min(...floorSeats.map(s=>Math.hypot(point.x-s.x,point.z-s.z)));
    assert.ok(nearest<=.58+1e-6,object.name+' extends outside its .58m walking obstacle');
   }
  }
 });
});

test('the seated visitor and original rear viewpoint can see every central performer',()=>{
 // Part the grand drape first. This test is about the auditorium's geometry - that no wall, column,
 // seat back or gallery front blocks a seated visitor's view of the centre of the stage - and the
 // drape is built shut, so left alone it blocks every ray and reports an auditorium defect that is
 // really just a closed curtain. The visitor watches a performance, which means an open drape; that
 // the shut drape does hide the whole company is asserted in tests/opera-curtain.test.mjs instead.
 theatre.openCurtain(1);plaza.updateMatrixWorld(true);
 for(const camera of [new T.Vector3(0,1.35,6.6),new T.Vector3(0,1.75,10.5)])
  for(const x of [-3.55,-2.75,-1.35,0,1.45,2.75])for(const y of [1.8,2.3,2.8])
   clear(camera,new T.Vector3(x,y,-7.3),'performer sightline from '+camera.toArray()+' to '+x+','+y);
 theatre.openCurtain(0);plaza.updateMatrixWorld(true);   // leave the drape as it was built
});

test('the side exit is visibly open and wall collisions match the actual wall footprints',()=>{
 for(const z of [5.9,6.6,7.3])for(const y of [.4,1.2,1.75])
  clear(new T.Vector3(-15,y,z),new T.Vector3(-13,y,z),'west side exit at '+z+','+y);
 for(const [x0,x1,z0,z1] of operaWallSolids){
  const actual=theatre.solids.find(s=>s.bottom===0&&Math.abs(s.x0-x0)<1e-5&&Math.abs(s.x1-x1)<1e-5&&Math.abs(s.z0-z0)<1e-5&&Math.abs(s.z1-z1)<1e-5);
  assert.ok(actual,'shared collider has no corresponding wall: '+[x0,x1,z0,z1]);
 }
});

test('the company has a concert grand with raised lid, piano bench and guitars on stands',()=>{
 for(const name of ['Opera concert grand piano','Opera grand piano raised lid','Opera piano bench','Opera stage guitar stands'])assert.ok(theatre.group.getObjectByName(name),name);
 const piano=theatre.group.getObjectByName('Opera concert grand piano'),bounds=new T.Box3().setFromObject(piano);
 assert.ok(bounds.min.x>3.7&&bounds.max.x<6.6,'piano remains in its stage wing');
 assert.ok(bounds.min.z>=-10&&bounds.max.z<=-6.6,'piano remains on the widened stage');
 assert.ok(bounds.max.y>2.4,'the grand piano lid is raised rather than flat');
});

test('opera fixtures are attached, geometry finite, and the large audience uses shared instance batches',()=>{
 let lights=0,lamps=0,triangles=0,instances=0;
 theatre.group.traverse(o=>{
  if(o.isLight)lights++;
  if(o.name==='Theatre downward stage lamp')lamps++;
  if(o.isMesh){const bounds=new T.Box3().setFromObject(o);assert.ok(!bounds.isEmpty());assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}
  if(o.isInstancedMesh)instances++;
 });
 assert.equal(lights,0);assert.equal(lamps,5);assert.ok(instances<40);
 assert.ok(triangles<140000,'the opera-house architecture and audience exceed their geometry budget: '+triangles);
 const chandelier=theatre.group.getObjectByName('Opera suspended chandelier');const bounds=new T.Box3().setFromObject(chandelier);
 assert.ok(bounds.min.y>11.0,'the chandelier stays well above audience and stage sightlines');
});
