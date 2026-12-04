import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {advanceAfterlifeTour,afterlifeTourPose,rejoinAfterlifeTour} from '../src/world/afterlife-layout.mjs';
import {operaLocalFloorAt,operaStairFlights,operaUpperBridges,operaWallSolids} from '../src/world/opera-layout.mjs';

const theatreModule=await import(await sourceURL(new URL('../src/world/afterlife-theatre.ts',import.meta.url).pathname));
const {createAfterlifeTheatre}=theatreModule;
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

test('the opera house encloses its stalls and four galleries around a clear central aisle',()=>{
 assert.equal(theatre.seats.length,1276);
 assert.equal(theatre.seats.filter(s=>s.y<4).length,756);
 assert.deepEqual([...new Set(theatre.seats.filter(s=>s.y>4).map(s=>s.y))],[8,16,24,32]);
 assert.ok(theatre.group.getObjectByName('Opera enclosed coffered ceiling'));
 assert.ok(theatre.group.getObjectByName('Opera arched entrance wall'));
 assert.ok(theatre.group.getObjectByName('Opera stage back wall'));
 for(const {g,radius} of theatre.spaces){
  assert.ok(Math.abs(g.position.x)-radius>=1.2,'the central aisle remains at least 2.4m wide');
  assert.ok(g.position.x-radius>theatre.floorBounds.x0&&g.position.x+radius<theatre.floorBounds.x1);
  assert.ok(g.position.z-radius>theatre.floorBounds.z0&&g.position.z+radius<theatre.floorBounds.z1);
 }
 for(const x of [-.9,0,.9])for(const y of [.4,1,1.75])
  clear(new T.Vector3(x,y,12.2),new T.Vector3(x,y,-38.0),'entrance and stalls aisle at '+x+','+y);
});

test('the lantern recipient has a real reserved chair beside the visitor, with no duplicate occupant',()=>{
 const reserved=theatre.seats.filter(s=>s.reserved);assert.equal(reserved.length,1);
 assert.equal(reserved[0].x,-1.8);assert.ok(Math.abs(reserved[0].z+62.0)<1e-10);
 assert.deepEqual(theatre.reservedSeat.position,[-1.8,0.98,-62.0]);
 const heads=theatre.group.getObjectByName('Opera seated audience skulls');assert.equal(heads.count,1275);
 const matrices=new T.Matrix4(),point=new T.Vector3();
 for(let i=0;i<heads.count;i++){heads.getMatrixAt(i,matrices);point.setFromMatrixPosition(matrices);assert.ok(Math.hypot(point.x+1.8,point.z+62.025)>.2,'a stock spectator occupies the recipient chair');}
});

test('ground chair and seated spectator vertices stay inside their walking obstacle',()=>{
 const floorSeats=theatre.seats.filter(s=>s.y<4),matrix=new T.Matrix4(),point=new T.Vector3(),translation=new T.Vector3();
 theatre.group.traverse(object=>{
  if(!object.isInstancedMesh)return;
  const vertices=object.geometry.attributes.position;
  for(let instance=0;instance<object.count;instance++){
   object.getMatrixAt(instance,matrix);translation.setFromMatrixPosition(matrix);if(translation.y>4.6)continue;
   for(let vertex=0;vertex<vertices.count;vertex++){
    point.fromBufferAttribute(vertices,vertex).applyMatrix4(matrix);
    const nearest=Math.min(...floorSeats.map(s=>Math.hypot(point.x-s.x,point.z-s.z)));
    assert.ok(nearest<=.58+1e-6,object.name+' extends outside its .58m walking obstacle');
   }
  }
 });
});

test('the seated visitor and hall entrance viewpoint can see every central performer',()=>{
 for(const camera of [new T.Vector3(0,2.25,-62.0),new T.Vector3(0,1.75,-38.0)])
  for(const x of [-4.25,-3.15,-1.55,0,1.65,3.15])for(const y of [3.2,3.8,4.4])
   clear(camera,new T.Vector3(x,y,-108.0),'performer sightline from '+camera.toArray()+' to '+x+','+y);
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
 assert.ok(bounds.min.x>4.8&&bounds.max.x<7.6,'piano remains in its stage wing');
 assert.ok(bounds.min.z>=-112&&bounds.max.z<=-107,'piano remains on the elevated stage');
 assert.ok(bounds.max.y>3.8,'the grand piano lid is raised rather than flat');
});

test('opera fixtures are attached, geometry finite, and the large audience uses shared instance batches',()=>{
 let lights=0,lamps=0,triangles=0,instances=0;
 theatre.group.traverse(o=>{
  if(o.isLight)lights++;
  if(o.name==='Theatre downward stage lamp')lamps++;
  if(o.isMesh){const bounds=new T.Box3().setFromObject(o);assert.ok(!bounds.isEmpty());assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}
  if(o.isInstancedMesh)instances++;
 });
 assert.equal(lights,0);assert.equal(lamps,9);assert.ok(instances<40);
 assert.ok(triangles<450000,'the opera-house architecture and audience exceed their geometry budget: '+triangles);
 const chandelier=theatre.group.getObjectByName('Opera suspended chandelier');const bounds=new T.Box3().setFromObject(chandelier);
 assert.ok(bounds.min.y>24.0,'the chandelier stays well above audience and stage sightlines');
});

test('the opera tour passes through door openings with clearance below their crowns',()=>{
 for(let n=0;n<=5000;n++){
  const [wx,wy,wz]=afterlifeTourPose(n/5000).position;
  const x=wx-58,y=wy-82,z=wz+126;
  for(const solid of theatre.solids){
   const inside=x>solid.x0-.12&&x<solid.x1+.12&&z>solid.z0-.12&&z<solid.z1+.12
    &&y>solid.bottom-.12&&y<solid.top+.12;
   assert.ok(!inside,'tour camera intersects '+solid.name+' at '+n/5000);
  }
 }
});

test('the roof opens onto the painted inner dome from the stalls',()=>{
 ray.set(new T.Vector3(8,2,-78),new T.Vector3(0,1,0));ray.far=100;
 const roof=theatre.group.getObjectByName('Opera enclosed coffered ceiling');
 const dome=theatre.group.getObjectByName('Opera painted celestial dome');
 assert.equal(ray.intersectObject(roof).length,0);
 assert.ok(ray.intersectObject(dome).length>0);
});

test('the standalone opera tour completes without sprinting through the aisle', () => {
 let progress = 0;
 let position = afterlifeTourPose(progress).position;
 const frame = 1 / 60;
 let elapsed = 0;
 while (progress < 1 && elapsed < 180) {
  progress = advanceAfterlifeTour(progress, frame);
  const next = afterlifeTourPose(progress).position;
  const speed = Math.hypot(...next.map((value, axis) => value - position[axis])) / frame;
  assert.ok(speed <= 3.51, 'camera pace exceeded 3.5 model metres per second');
  position = next;
  elapsed += frame;
 }
 assert.equal(progress, 1);
});

test('resume uses the exact paused pose, rejoins nearby after walking, and keeps the same aisle leg on ties',()=>{
 const paused=.93;
 const position=afterlifeTourPose(paused).position;
 assert.equal(rejoinAfterlifeTour(position,paused,0),paused);
 const moved=afterlifeTourPose(.952).position;
 const joined=rejoinAfterlifeTour(moved,paused,0);
 assert.ok(joined>.9,'remain on the return leg of the overlapping aisle');
 assert.ok(Math.hypot(...afterlifeTourPose(joined).position.map((v,i)=>v-moved[i]))<.4);
 assert.equal(rejoinAfterlifeTour([250,96,-250],paused,.75),.75,'use the nearest named landmark when off the itinerary');
});

test('all six gallery flights have continuous treads matching the walkable slope and clear headroom',()=>{
  for(const {id,x0,x1,z0,z1,y0,y1,riseDir} of operaStairFlights){
   const treads=meshes.filter(m=>m.name.startsWith(`Opera ${id} tread `));
   assert.ok(treads.length>10,id);
   const x=(x0+x1)/2;
   let previousY=y0,edge=riseDir>0?z0:z1;
   for(const tread of treads){
    const b=new T.Box3().setFromObject(tread),z=tread.position.z;
    assert.ok(Math.abs((riseDir>0?b.min.z:b.max.z)-edge)<1e-6,`${tread.name} leaves a gap`);
    assert.ok(b.max.z-b.min.z>=.24&&b.max.x-b.min.x>=.9,`${tread.name} is too narrow`);
    assert.ok(b.max.y>previousY&&b.max.y-previousY<=.180001,`${tread.name} has an excessive rise`);
    assert.ok(Math.abs(operaLocalFloorAt(x+58,z-126,b.max.y)-b.max.y)<=.10,`${tread.name} disagrees with the walking surface`);
    clear(new T.Vector3(x,b.max.y+.05,z),new T.Vector3(x,b.max.y+2.05,z),`${tread.name} headroom`);
    edge=riseDir>0?b.max.z:b.min.z;
    previousY=b.max.y;
   }
   assert.ok(Math.abs(previousY-y1)<1e-6,`${id} does not finish at landing height`);
  }
});

test('gallery bridges open through their walls and the Sky Crown stair has no rail across its exit',()=>{
  for(const br of operaUpperBridges){
   const x=(br.x0+br.x1)/2,y=br.y+1.75,z=(br.z0+br.z1)/2;
   const landing=theatre.group.getObjectByName(`Opera landing ${br.id}`);
   assert.ok(Math.abs(new T.Box3().setFromObject(landing).max.y-br.y)<1e-6,br.id);
   if(br.id==='bridge-2b')clear(new T.Vector3(-15,y,z),new T.Vector3(-13,y,z),br.id);
   else if(br.z0<-36)clear(new T.Vector3(x,y,-35.2),new T.Vector3(x,y,-36.8),br.id);
  }
  for(const y of [40.8,42.25])clear(new T.Vector3(0,y,-29.7),new T.Vector3(0,y,-28.5),'Sky Crown exit');
});

test('no gallery seat was stranded by the stair wells',()=>{
 // The wells are cut in the walkway behind the rear seat row. If a seat ever lost its deck the audience
 // would be floating, so check every gallery seat has gallery floor immediately beneath it.
 const gallery=theatre.seats.filter(seat=>seat.y>1);
 assert.ok(gallery.length>=50,'the galleries lost their audience');
 const floorNames=['rear gallery floor','rear gallery walkway','side gallery floor'];
 for(const seat of gallery){
  ray.set(new T.Vector3(seat.x,seat.y+.02,seat.z),new T.Vector3(0,-1,0));ray.near=0;ray.far=.45;
  const hit=ray.intersectObjects(meshes,false).find(h=>!/audience|cushion|seat back|armrest|chair feet/.test(h.object.name));
  assert.ok(hit,`the gallery seat at (${seat.x},${seat.y},${seat.z}) has no deck beneath it`);
  assert.ok(floorNames.some(name=>hit.object.name.includes(name)),
   `the gallery seat at (${seat.x},${seat.y},${seat.z}) rests on ${hit.object.name}, not on gallery floor`);
 }
});
