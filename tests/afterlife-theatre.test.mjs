import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {advanceAfterlifeTour,afterlifeTourPose,rejoinAfterlifeTour} from '../src/world/afterlife-layout.mjs';
import {operaWallSolids} from '../src/world/opera-layout.mjs';

const theatreModule=await import(await sourceURL(new URL('../src/world/afterlife-theatre.ts',import.meta.url).pathname));
const {createAfterlifeTheatre,GALLERY_STAIR,GALLERY_STAIR_WELL,GALLERY_STAIR_UPPER,galleryStairFootprint}=theatreModule;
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

test('both occupied galleries are reached by real stairs, with headroom, landings and matching collision',()=>{
 const boxOf=name=>{const object=theatre.group.getObjectByName(name);assert.ok(object,'missing '+name);
  return new T.Box3().setFromObject(object);};
 const flights=[
  {name:'Opera gallery stair, floor to first gallery',treads:20,y0:0,y1:3.5,deck:'Opera 1 rear gallery walkway east'},
  {name:'Opera gallery stair, first gallery to second gallery',treads:16,y0:3.5,y1:6.2,deck:'Opera 2 rear gallery walkway east'},
 ];
 for(const flight of flights){
  assert.ok(theatre.group.getObjectByName(flight.name),flight.name+' is not a named group');
  const boxes=[];
  for(let i=1;i<=flight.treads;i++)boxes.push(boxOf(`${flight.name} tread ${i}`));
  assert.equal(boxes.length,flight.treads,`${flight.name} must have ${flight.treads} treads`);
  assert.ok(!theatre.group.getObjectByName(`${flight.name} tread ${flight.treads+1}`),'an extra tread beyond the declared flight');

  // Every tread is the same size, and the flight is a continuous climb with no gap or overlap.
  const widths=new Set(boxes.map(b=>+(b.max.x-b.min.x).toFixed(6)));
  const depths=new Set(boxes.map(b=>+(b.max.z-b.min.z).toFixed(6)));
  assert.equal(widths.size,1,'treads must be uniform in width');
  assert.equal(depths.size,1,'treads must be uniform in depth');
  const going=[...widths][0],depth=[...depths][0];
  assert.ok(depth>=.9,`the stair is too narrow to use: ${depth.toFixed(3)} m`);
  for(let i=1;i<boxes.length;i++){
   const rise=boxes[i].max.y-boxes[i-1].max.y,step=boxes[i].min.x-boxes[i-1].min.x;
   assert.ok(rise>0&&rise<=.18,`tread ${i+1} rises ${rise.toFixed(4)} m, outside the 0..180 mm range`);
   assert.ok(step>=.24,`tread ${i+1} has only ${step.toFixed(4)} m of going`);
   assert.ok(Math.abs(step-going)<1e-6,`tread ${i+1} is not evenly spaced`);
   assert.ok(boxes[i].min.x<=boxes[i-1].max.x+1e-9,`a gap opens between treads ${i} and ${i+1}`);
  }
  const pitch=Math.atan2((boxes.at(-1).max.y-boxes[0].max.y)/(flight.treads-1),going)*180/Math.PI;
  assert.ok(pitch<=35,`the stair climbs at ${pitch.toFixed(1)} degrees, too steep to walk`);

  // It starts on the level below and finishes flush with the gallery it serves.
  assert.ok(Math.abs(boxes[0].min.y-flight.y0)<.02,`${flight.name} does not start at y=${flight.y0}: ${boxes[0].min.y.toFixed(3)}`);
  assert.ok(Math.abs(boxes.at(-1).max.y-flight.y1)<1e-6,`${flight.name} does not arrive at y=${flight.y1}: ${boxes.at(-1).max.y.toFixed(3)}`);
  // And there is deck to step off onto, level with the top tread and immediately east of it.
  const landing=boxOf(flight.deck);
  assert.ok(Math.abs(landing.max.y-flight.y1)<1e-6,`${flight.deck} is not level with the top of ${flight.name}`);
  assert.ok(landing.min.x<=boxes.at(-1).max.x+1e-6&&landing.max.x>boxes.at(-1).max.x+.5,
   `${flight.deck} does not receive the top tread of ${flight.name}`);

  // 2 m of headroom over every tread: the deck above must have been cut away where the flight rises.
  for(let i=0;i<boxes.length;i++){
   const centre=new T.Vector3((boxes[i].min.x+boxes[i].max.x)/2,boxes[i].max.y+.02,GALLERY_STAIR.z);
   const up=new T.Vector3(0,1,0);ray.set(centre,up);ray.near=0;ray.far=12;
   const hit=ray.intersectObjects(meshes,false)[0];
   const clearance=hit?hit.distance:Infinity;
   assert.ok(clearance>=2,`${flight.name} tread ${i+1} has only ${clearance.toFixed(3)} m of headroom`+(hit?' under '+hit.object.name:''));
  }
  // A stringer carries it and a handrail runs along the open side.
  boxOf(`${flight.name} stringer`);boxOf(`${flight.name} handrail`);
  for(const index of [0,1])assert.ok(theatre.group.getObjectByName(`${flight.name} newel`),`${flight.name} has no newel posts`);
 }
 // The two flights meet: the second starts where the first arrives, so gallery 2 is reached from the floor.
 const firstTop=boxOf('Opera gallery stair, floor to first gallery tread 20');
 const secondFoot=boxOf('Opera gallery stair, first gallery to second gallery tread 1');
 assert.ok(Math.abs(secondFoot.min.x-firstTop.max.x)<1e-6,'the two flights do not meet, so the upper gallery is unreachable');
 assert.ok(Math.abs(secondFoot.min.y-firstTop.max.y)<1e-6,'the second flight does not start at the first gallery level');
 // Both stair wells are edged, so nobody steps off the deck into the hole the flights come up through.
 for(const [index,well] of [[1,GALLERY_STAIR_WELL],[2,GALLERY_STAIR_UPPER]]){
  assert.ok(theatre.group.getObjectByName(`Opera gallery ${index} stair well balustrade`),`gallery ${index} stair well has no balustrade`);
  for(const side of ['south','west']){
   boxOf(`Opera gallery ${index} stair well ${side} fascia`);boxOf(`Opera gallery ${index} stair well ${side} rail`);
  }
  // The east edge stays open: that is the landing the flight arrives on, and on gallery 1 it is also
  // where the next flight begins. A railing there would block the way up to the second gallery.
  assert.ok(!theatre.group.getObjectByName(`Opera gallery ${index} stair well east fascia`),
   `gallery ${index} stair well is railed across its own landing`);
 }
 // The stair keeps out of the procession: at floor level it stays west of the central aisle, and the
 // aisle ray in the first test still runs clear from the entrance to the stage.
 for(const object of theatre.group.children){
  if(!object.name.startsWith('Opera gallery stair, floor'))continue;
  object.traverse(o=>{if(!o.isMesh)return;const b=new T.Box3().setFromObject(o);
   if(b.min.y>1)return;
   // Rotated members (the stringer, the handrail) have a bounding box wider than the flight itself,
   // so this is the bound that matters: nothing at floor level comes within 0.6 m of the aisle's west
   // edge at local x=-1.8. The published push-out volume is checked against the aisle separately.
   assert.ok(b.max.x<=-2.4,`${o.name} reaches into the central aisle at x=${b.max.x.toFixed(3)}`);
   assert.ok(b.min.z>=GALLERY_STAIR.z0-.2,`${o.name} reaches forward of the rear walkway at z=${b.min.z.toFixed(3)}`);});
 }
 // Collision matches the visible geometry: the footprint is published in world coordinates, the helper
 // that the route tests use carries the same rectangle, and it blocks the stair but not the aisle.
 const world=[...operaWorldRect([...galleryStairFootprint])];
 const padded=[world[0]-.3,world[1]+.3,world[2]-.3,world[3]+.3];
 const mirrored=AFTERLIFE_STATIC_SOLIDS.find(rect=>rect.every((v,i)=>Math.abs(v-padded[i])<1e-6));
 assert.ok(mirrored,`the walkability helper does not carry the gallery stair footprint ${world.map(v=>v.toFixed(2))}`);
 assert.ok(inAfterlifeStaticSolid(58+GALLERY_STAIR.x0+1,GALLERY_STAIR.z-126),'the stair footprint does not block the stair itself');
 assert.ok(!inAfterlifeStaticSolid(56.2,-119.4)&&!inAfterlifeStaticSolid(58,-116),'the stair footprint blocks the aisle or the reserved seat');
 assert.ok(world[1]+.3<56.2,`the stair's push-out reaches the procession's aisle at x=${(world[1]+.3).toFixed(2)}`);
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
