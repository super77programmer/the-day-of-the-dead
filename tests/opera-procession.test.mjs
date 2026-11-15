import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';
import {processionWaypoints,processionLength,processionSeconds,processionSpeed,processionPose,processionFollowPose,processionMarks,processionPoint} from '../src/world/opera-procession.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {escortFollowPose,avenueFacades,crossStreet,crossStreetRoundel,streetBandStage,bellTower} from '../src/world/afterlife-layout.mjs';
import {spiritStreetPose} from '../src/world/spirit-street-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';
import {escortSeconds} from '../src/world/escort-clock.mjs';

// The lantern procession, checked the way it is walked: sampled every 2 cm against the movement rules
// runtime.ts applies, against every character who stands or walks near it, and against the drawn scene.
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
world.setEscortProgress(.5);world.update(1,true,1,1,0,1,new T.Vector3(58,83.75,-100),.5);
scene.traverse(o=>{o.visible=true;});scene.updateMatrixWorld(true);
const STEPS=Math.ceil(processionLength/.02);

test('the procession is a real walk: continuous, at walking pace, and it sets the escort duration',()=>{
 assert.ok(processionLength>55&&processionLength<80,`the route is ${processionLength.toFixed(1)} m; it should be a city walk, not the old 16 m line`);
 assert.equal(escortSeconds,processionSeconds,'the escort clock must take its duration from the route');
 let previous=processionPose(0),fastest=0;
 for(let i=1;i<=STEPS;i++){
  const pose=processionPose(i/STEPS),step=Math.hypot(pose.x-previous.x,pose.z-previous.z),speed=step/(processionSeconds/STEPS);
  fastest=Math.max(fastest,speed);
  assert.ok(step<.03,`the recipient jumps ${step.toFixed(3)} m at progress ${(i/STEPS).toFixed(4)}`);
  let turn=pose.yaw-previous.yaw;turn=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)));
  assert.ok(turn<.09,`the recipient snaps round by ${turn.toFixed(2)} rad at progress ${(i/STEPS).toFixed(4)}`);
  previous=pose;
 }
 assert.ok(fastest<=processionSpeed*1.1,`peak pace ${fastest.toFixed(2)} m/s is faster than a walk`);
 assert.ok(fastest>=processionSpeed*.9,'the pace should hold near walking speed between the eased ends');
 const follow=[];for(let i=0;i<=STEPS;i++)follow.push(processionFollowPose(i/STEPS).position);
 for(let i=1;i<follow.length;i++){const speed=Math.hypot(follow[i][0]-follow[i-1][0],follow[i][2]-follow[i-1][2])/(processionSeconds/STEPS);
  assert.ok(speed<=1.8,`the visitor is carried at ${speed.toFixed(2)} m/s at progress ${(i/STEPS).toFixed(4)}`);}
});

test('every step of the recipient and of the visitor behind her is on ground the runtime allows',()=>{
 for(let i=0;i<=STEPS;i++){
  const p=i/STEPS,lead=underworldRecipientWalk(p),view=escortFollowPose(p).position;
  assert.ok(afterlifeWalkable(lead.x,lead.z),`recipient off the walkable floor at progress ${p.toFixed(4)}: (${lead.x.toFixed(2)},${lead.z.toFixed(2)}) is ${afterlifeRegion(lead.x,lead.z)}`);
  assert.ok(afterlifeWalkable(view[0],view[2]),`visitor off the walkable floor at progress ${p.toFixed(4)}: (${view[0].toFixed(2)},${view[2].toFixed(2)}) is ${afterlifeRegion(view[0],view[2])}`);
 }
 // A 0.3 m body either side of the line is on allowed ground too, except in the last seat-row step.
 for(let d=0;d<processionLength-2;d+=.05){const [x,z]=processionPoint(d),[ax,az]=processionPoint(d+.05),len=Math.hypot(ax-x,az-z)||1,nx=-(az-z)/len*.3,nz=(ax-x)/len*.3;
  assert.ok(afterlifeWalkable(x+nx,z+nz)&&afterlifeWalkable(x-nx,z-nz),`less than a body's width of floor at ${d.toFixed(2)} m along the route (${x.toFixed(2)},${z.toFixed(2)})`);}
});

test('the route goes where the story says: arch, cross street, roundel, back, theatre door, aisle, seat',()=>{
 const gate=avenueFacades.gate,has=(test,label)=>assert.ok(processionWaypoints.some(test),'the route never '+label);
 const through=processionWaypoints.filter(([x])=>Math.abs(x-gate.x)<.01);
 assert.equal(through.length,2,'the route should pass the arch twice, out and back');
 for(const [,z] of through)assert.ok(Math.abs(z-gate.z)<gate.opening/2-.6,'the route clips an arch pier');
 assert.ok(through[0][1]>through[1][1],'out on the north side of the opening, back on the south');
 has(([x,z])=>x>crossStreetRoundel.x&&z>crossStreet[2]&&z<crossStreet[3],'reaches the roundel on the cross street');
 // The turn keeps clear of the roundel's rim rather than cutting across it.
 for(let d=0;d<processionLength;d+=.05){const [x,z]=processionPoint(d),r=Math.hypot(x-crossStreetRoundel.x,z-crossStreetRoundel.z);if(x>crossStreetRoundel.x-.2)assert.ok(r>crossStreetRoundel.radius+.2,'the procession walks over the roundel');}
 const order=['arch','roundel','archReturn','axis','door','row'].map(k=>processionMarks[k]);
 assert.deepEqual([...order].sort((a,b)=>a-b),order,'route marks are out of order');
 assert.equal(underworldRecipientWalk(0).stage,'terrace');assert.equal(underworldRecipientWalk(.5).stage,'promenade');assert.equal(underworldRecipientWalk(.95).stage,'concert');
 const end=underworldRecipientWalk(1);assert.ok(Math.abs(end.x-56.2)<1e-9&&Math.abs(end.z-concertPosition[2])<1e-9&&end.arrived);
 assert.ok(Math.abs(Math.abs(end.yaw)-Math.PI)<1e-6,'seated, she faces the stage');
 assert.deepEqual(escortFollowPose(1).position,concertPosition);
 // From the outbound leg the bell tower and the band are ahead; from the return leg, the theatre front.
 const out=processionPose(processionMarks.arch+.08);assert.ok(Math.abs(out.yaw-Math.PI/2)<.2,'outbound, the recipient should face east towards the bell tower');
 assert.ok(streetBandStage[0]>out.x&&bellTower.front>streetBandStage[1],'the band and tower should lie ahead of the outbound leg');
});

test('nobody is walked through: citizens, the street band, street pedestrians, seated audience, props',()=>{
 const fixed=[];scene.traverse(o=>{if(/Afterlife welcoming citizen|Cross street musician/.test(o.name||''))fixed.push({name:o.name,p:o.getWorldPosition(new T.Vector3())});});
 assert.ok(fixed.length>=9,'expected six welcoming citizens and three street musicians, found '+fixed.length);
 // Seats come from the theatre itself, so a re-seated hall is re-checked.
 const seats=[];const cushions=scene.getObjectByName('Opera velvet seat cushions');assert.ok(cushions);
 const m=new T.Matrix4(),v=new T.Vector3();for(let i=0;i<cushions.count;i++){cushions.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(cushions.matrixWorld);if(v.y<83)seats.push(v.clone());}
 assert.ok(seats.length>=100,'stalls seats not found');
 const reserved=seats.filter(s=>Math.hypot(s.x-56.2,s.z-concertPosition[2])<.3);assert.equal(reserved.length,1,'the reserved seat is not where the route ends');
 let closestPerson=Infinity,closestSeat=Infinity;
 for(let i=0;i<=STEPS;i++){
  const p=i/STEPS,lead=processionPose(p),view=processionFollowPose(p).position;
  for(const [who,x,z] of [['recipient',lead.x,lead.z],['visitor',view[0],view[2]]]){
   for(const f of fixed){const d=Math.hypot(x-f.p.x,z-f.p.z);closestPerson=Math.min(closestPerson,d);assert.ok(d>=.9,`the ${who} passes ${d.toFixed(2)} m from ${f.name} at progress ${p.toFixed(3)}`);}
   for(const s of seats){if(s===reserved[0])continue;const d=Math.hypot(x-s.x,z-s.z);closestSeat=Math.min(closestSeat,d);
    assert.ok(d>=.75,`the ${who} passes ${d.toFixed(2)} m from an occupied seat at (${s.x.toFixed(2)},${s.z.toFixed(2)}), progress ${p.toFixed(3)}`);}
  }
 }
 // Street pedestrians walk a fixed loop on the avenue; no point of it comes near any point of the route.
 let nearestLoop=Infinity;for(let s=0;s<80;s+=.1){const a=spiritStreetPose(s);for(let d=0;d<processionLength;d+=.1){const [x,z]=processionPoint(d);nearestLoop=Math.min(nearestLoop,Math.hypot(x-a.x,z-a.z));}}
 assert.ok(nearestLoop>=1.5,`the pedestrian loop comes within ${nearestLoop.toFixed(2)} m of the procession`);
 console.log(`closest standing figure ${closestPerson.toFixed(2)} m, closest occupied seat ${closestSeat.toFixed(2)} m, pedestrian loop ${nearestLoop.toFixed(2)} m`);
 // Drawn obstacles: rays along each leg at shin, waist and chest height meet no architecture or prop.
 const SOFT=/petal|bloom|Cempasúchil|flags|papel|seat|audience|armrest|chair/i;
 const soft=o=>{for(let q=o;q;q=q.parent)if(q.userData?.npcPart||SOFT.test(q.name||'')||q.name==='Remembered loved one receiving the lantern')return true;return o.isPoints||o.isSprite||o.material?.transparent===true;};
 // Only meshes whose bounds reach the corridor the route runs in are worth casting against.
 const corridor=new T.Box3(new T.Vector3(55,82.2,-121),new T.Vector3(88,84,-101)),bounds=new T.Box3();
 const solids=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!soft(o)&&bounds.setFromObject(o).intersectsBox(corridor))solids.push(o);});
 const ray=new T.Raycaster();
 for(let i=1;i<processionWaypoints.length-1;i++)for(const y of [82.4,83,83.6]){
  const a=new T.Vector3(processionWaypoints[i-1][0],y,processionWaypoints[i-1][1]),b=new T.Vector3(processionWaypoints[i][0],y,processionWaypoints[i][1]),dir=b.clone().sub(a);
  ray.set(a,dir.clone().normalize());ray.near=0;ray.far=dir.length();
  const hit=ray.intersectObjects(solids,false)[0];
  assert.ok(!hit,hit&&`leg ${i} of the route runs into ${hit.object.name||hit.object.parent?.name||'unnamed geometry'} at ${hit.point.toArray().map(n=>n.toFixed(2))}`);
 }
});

test('the recipient is drawn where the route puts her, carrying the lantern, for the whole walk',()=>{
 const companion=scene.getObjectByName('Remembered loved one receiving the lantern');assert.ok(companion);
 for(const p of [.02,.2,.43,.66,.9,.97,1]){
  world.setEscortProgress(p);world.update(2,true,1,1,0,1,new T.Vector3(...escortFollowPose(p).position),p);
  const at=world.recipientWorldPosition(),walk=underworldRecipientWalk(p);
  assert.ok(Math.hypot(at[0]-walk.x,at[2]-walk.z)<1e-6,'the drawn recipient is off the route at '+p);
  assert.ok(companion.getObjectByName('Carried remembered lantern').visible,'the lantern is not carried at '+p);
  assert.equal(companion.userData.seated,p===1,'she should be seated only on arrival');
 }
});
