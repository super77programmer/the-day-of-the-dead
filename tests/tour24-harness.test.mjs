import test from 'node:test';
import assert from 'node:assert/strict';
import {stops,journeyPose,boundWalk} from '../src/world/journey.mjs';
import {groundRooms} from '../src/world/walkable-area.mjs';
import {HOME_LAYOUT} from '../src/world/home-layout.mjs';

const SETTING={
  threshold:'exterior',street:'exterior',home:'interior','music-salon':'interior','hearth-parlor':'interior',
  family:'interior',playroom:'interior','west-study':'interior',overlook:'interior',celebration:'exterior',
  plazuela:'exterior',plaza:'exterior',crossing:'exterior',market:'exterior','artisan-courtyard':'exterior',
  workshop:'interior',kitchen:'interior',preparation:'interior',avenue:'exterior',cemetery:'exterior',
  tomb:'interior',tombs:'exterior',graves:'exterior',garden:'exterior',
};
const INTERIOR_ENVELOPES=[
  {name:'family home ground floor',minX:-27,maxX:-4.1,minZ:-24.7,maxZ:-5,minY:1.5,maxY:2.6},
  {name:'family home upper floor',minX:-27,maxX:-7.9,minZ:-17.8,maxZ:-3.3,minY:4.7,maxY:5.5},
  ...HOME_LAYOUT.centers.map(z=>({name:`row home z=${z}`,minX:HOME_LAYOUT.innerWest,maxX:HOME_LAYOUT.innerEast,minZ:z-HOME_LAYOUT.innerHalfDepth,maxZ:z+HOME_LAYOUT.innerHalfDepth,minY:1.5,maxY:2.6})),
  {name:'Panteon del Cantor mausoleum',minX:62,maxX:70.5,minZ:-23.8,maxZ:-18.2,minY:1.5,maxY:2.6},
];
const FLOOR_EYES=[1.75,5.05,5.35];
const ROUTE_SAMPLES=2000,MAX_SAMPLE_STEP=.75,WALK_TOLERANCE=.15;

const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const envelopeAt=([x,y,z])=>INTERIOR_ENVELOPES.find(e=>x>=e.minX&&x<=e.maxX&&z>=e.minZ&&z<=e.maxZ&&y>=e.minY&&y<=e.maxY);
const onGround=([x,,z])=>groundRooms.some(r=>x>=r[0]-.05&&x<=r[1]+.05&&z>=r[2]-.05&&z<=r[3]+.05);
const walkDrift=position=>{
  const bound=boundWalk(position,position);
  return Math.hypot(bound[0]-position[0],bound[2]-position[2]);
};

test('the tour has 24 stops with unique ids and a setting for each',()=>{
  assert.equal(stops.length,24);
  assert.equal(new Set(stops.map(s=>s.id)).size,24);
  assert.deepEqual(Object.keys(SETTING).sort(),stops.map(s=>s.id).sort());
});

for(const [index,stop] of stops.entries()){
  const label=`stop ${String(index+1).padStart(2,'0')} ${stop.id}`;
  const pose=journeyPose(stop.progress);

  test(`${label}: valid camera target`,()=>{
    assert.ok(Number.isFinite(stop.progress)&&stop.progress>=0&&stop.progress<=1,`progress ${stop.progress} out of [0,1]`);
    assert.ok(finite3(pose.position),'camera position is not a finite vec3');
    assert.ok(finite3(pose.target),'camera target is not a finite vec3');
    const look=Math.hypot(...pose.target.map((v,i)=>v-pose.position[i]));
    assert.ok(look>1,`target only ${look.toFixed(3)} m from camera`);
    const pitch=Math.asin((pose.target[1]-pose.position[1])/look);
    assert.ok(Math.abs(pitch)<Math.PI/2-.04,`pitch ${pitch.toFixed(3)} rad is at the gimbal limit`);
    assert.ok(Number.isFinite(pose.fov)&&pose.fov>=30&&pose.fov<=90,`fov ${pose.fov} outside 30..90`);
  });

  test(`${label}: ${SETTING[stop.id]} pose`,()=>{
    const setting=SETTING[stop.id];
    assert.ok(setting==='interior'||setting==='exterior','no interior/exterior classification');
    const envelope=envelopeAt(pose.position);
    if(setting==='interior'){
      assert.ok(envelope,`interior stop pose ${pose.position.map(v=>v.toFixed(2))} is outside every interior envelope`);
      assert.ok(FLOOR_EYES.some(eye=>Math.abs(pose.position[1]-eye)<=.1),`interior eye ${pose.position[1].toFixed(2)} is not on a floor`);
    }else{
      assert.equal(envelope,undefined,`exterior stop pose sits inside ${envelope?.name}`);
      assert.ok(pose.position[1]>=1.5&&pose.position[1]<=3,`exterior eye ${pose.position[1].toFixed(2)} outside 1.5..3 m`);
    }
    if(pose.position[1]<2.6)assert.ok(onGround(pose.position),'ground pose is off every walkable ground room');
    assert.ok(walkDrift(pose.position)<=WALK_TOLERANCE,`walk bounds move the stop pose by ${walkDrift(pose.position).toFixed(2)} m`);
  });

  test(`${label}: reachable route from previous stop`,()=>{
    if(index===0){
      assert.equal(stop.progress,0,'the first stop must start the route');
      return;
    }
    const previous=stops[index-1];
    assert.ok(stop.progress>previous.progress,`progress ${stop.progress} does not follow ${previous.id} (${previous.progress})`);
    let last=journeyPose(previous.progress).position,worstStep=0,worstDrift=0,worstAt=previous.progress;
    for(let i=1;i<=ROUTE_SAMPLES;i++){
      const p=previous.progress+(stop.progress-previous.progress)*i/ROUTE_SAMPLES;
      const position=journeyPose(p).position;
      assert.ok(finite3(position),`non-finite route pose at progress ${p}`);
      const step=Math.hypot(position[0]-last[0],position[2]-last[2]);
      const drift=walkDrift(position);
      if(step>worstStep)worstStep=step;
      if(drift>worstDrift){worstDrift=drift;worstAt=p;}
      last=position;
    }
    assert.ok(worstStep<=MAX_SAMPLE_STEP,`route jumps ${worstStep.toFixed(2)} m between samples (teleport)`);
    assert.ok(worstDrift<=WALK_TOLERANCE,`route leaves walkable ground by ${worstDrift.toFixed(2)} m near progress ${worstAt.toFixed(5)}`);
  });
}
