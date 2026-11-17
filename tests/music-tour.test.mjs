import test from 'node:test';import assert from 'node:assert/strict';
import {createMusicTour,playbackTime} from '../src/music-tour.mjs';
import {stops,journeyPose} from '../src/world/journey.mjs';
import {createRouteMeasure} from '../src/world/travel.mjs';
import {underworldBridgePoint,underworldEscortFrame,underworldFinaleFrame} from '../src/world/celebration-motion.mjs';
import {afterlifeTourPose,escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';
const route=createRouteMeasure(journeyPose),tour=createMusicTour(stops.map(s=>({id:s.id,distance:route.distanceAt(s.progress)})),route.length);
test('rejoining the music tour restores each route position without replaying the entrance or skipping a stop dwell',()=>{
 for(const duration of [90,240,420])for(let i=0;i<=1000;i++){
  const distance=route.length*i/1000,time=tour.timeAtDistance(distance,duration),frame=tour.frame({index:0,time,duration});
  assert.equal(frame.phase,'living');assert.ok(Math.abs(frame.distance-distance)<1e-7,`distance ${distance} restored to ${frame.distance}`);
 }
 for(const stop of stops.slice(1)){
  const distance=route.distanceAt(stop.progress),time=tour.timeAtDistance(distance,240);
  assert.ok(Math.abs(tour.frame({index:0,time:time+.1,duration:240}).distance-distance)<1e-7,`${stop.id} retains its arrival dwell`);
 }
 assert.equal(tour.timeAtDistance(10,0),0);assert.equal(tour.timeAtDistance(-20,240),0);
 assert.equal(tour.timeAtDistance(Infinity,240),0);
 assert.equal(tour.timeAtDistance(route.length+100,240),tour.timeAtDistance(route.length,240));
});
test('following the loved one stays on walkable ground instead of jumping behind the concert stage',()=>{
 // This used to pin the follow camera to the old straight corridor (x 53..61, z -124..-97, always
 // looking south). The walk is now a procession out through the arch and along the cross street, so it
 // legitimately reaches x=90 and looks east and west. What that corridor bound was really protecting is
 // kept, expressed so it survives any future route edit: the camera is never carried off walkable
 // ground, never inside a building or shop furniture, and never behind the concert stage.
 for(let i=0;i<=400;i++){
  const p=i/400,pose=escortFollowPose(p);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite),'non-finite follow pose at '+p);
  const region=afterlifeRegion(pose.position[0],pose.position[2]);
  assert.ok(!/interior|furniture/.test(region),`follow camera is carried into ${region} at p=${p}`);
  assert.ok(afterlifeWalkable(pose.position[0],pose.position[2]),
   `follow camera leaves walkable ground at (${pose.position[0].toFixed(2)},${pose.position[2].toFixed(2)}) p=${p}`);
  assert.ok(pose.position[2]>-130.4,`follow camera jumps behind the concert stage at z=${pose.position[2]} p=${p}`);
 }
});
test('the two-song score waits for metadata and has no timeline drift during pause or buffering',()=>{assert.equal(tour.frame({index:0,time:0,duration:0}).phase,'waiting');const c={time:80,duration:200,state:2,receivedAt:1000};assert.equal(playbackTime(c,90000),80);assert.equal(playbackTime({...c,state:3},90000),80);assert.equal(playbackTime({...c,state:1},90000),80.35);});
test('song one traverses the complete living route monotonically, dwells at the concert and arrives at the portal for song two',()=>{let previous=0,plazaFrames=0;const plaza=route.distanceAt(stops.find(s=>s.id==='plaza').progress);for(let t=0;t<216;t+=.1){const f=tour.frame({index:0,time:t,duration:240});assert.equal(f.phase,'living');assert.ok(f.distance>=previous-1e-8);if(Math.abs(f.distance-plaza)<.01)plazaFrames++;previous=f.distance;}assert.ok(previous>route.length*.99);assert.ok(plazaFrames>60);assert.deepEqual(tour.frame({index:0,time:240,duration:240}),{phase:'crossing',seconds:9.499999999999998});const second=tour.frame({index:1,time:0,duration:240});assert.equal(second.phase,'crossing');assert.equal(second.seconds,9.5);});
test('track seeking selects the corresponding world and the Afterlife camera starts where the escort ends',()=>{assert.equal(tour.frame({index:0,time:45,duration:240}).phase,'living');assert.equal(tour.frame({index:1,time:70,duration:240}).phase,'afterlife');assert.deepEqual(afterlifeTourPose(0).position,underworldEscortFrame(46).camera);let previous=afterlifeTourPose(0);for(let i=1;i<=10000;i++){const p=afterlifeTourPose(i/10000);assert.ok([...p.position,...p.look].every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...p.look.map((v,j)=>v-p.position[j]))-8)<1e-6,'the view target must stay away from the camera during turns');assert.ok(Math.hypot(...p.position.map((v,j)=>v-previous.position[j]))<.2);previous=p;}});
test('the camera passes through the portal aperture before the sky bridge climbs',()=>{let before=underworldFinaleFrame(9.5);let crossed=false;for(let t=9.5;t<=17;t+=.01){const f=underworldFinaleFrame(t);if(before.camera[2]>-28&&f.camera[2]<=-28){assert.ok(Math.hypot(f.camera[0]-57.2,f.camera[1]-38.2)<2.3,`camera misses aperture: ${f.camera}`);crossed=true;}before=f;}assert.equal(crossed,true);assert.deepEqual(underworldBridgePoint(0),{x:57.2,y:38,z:-28});assert.ok(Math.abs(underworldBridgePoint(1).y-83.4)<1e-8);});
