import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWaypointPath, exportPathJSON, importPathJSON, normalisePath, normaliseWaypoint,
  splinePoint, monotoneValue, headingOf, waypointsFromVistas,
  WAYPOINT_LIMITS, WAYPOINT_PATH_VERSION,
} from '../src/camera/waypoint-path.mjs';
import {CINEMATIC_TIMING, CINEMATIC_VISTAS} from '../src/camera/cinematic-path.mjs';

/**
 * The model half of the hidden path editor.
 *
 * These tests hold the promises the tooling makes to the group: a recorded path flies smoothly,
 * survives a JSON round-trip, refuses nothing it should accept and produces no NaN for anything
 * it accepts. The page half is in `camera-path-editor-page.test.mjs`.
 */

const wp=(position,look,extra={})=>({position,look,fov:56,hold:1,timeOfDay:'dusk',...extra});

const simplePath=()=>createWaypointPath({
  name:'Test flythrough',
  speed:2.6,
  loop:false,
  waypoints:[
    wp([0,2.4,6.2],[0,2.35,-.1],{label:'Gate'}),
    wp([-2.2,2.1,-4],[4,2,-12],{label:'Calle'}),
    wp([12,2.6,-10],[6,2.4,-20],{label:'Market'}),
    wp([18,2.2,-2],[22,1.8,-6],{label:'Garden',timeOfDay:'night'}),
  ],
});

const samples=(path,step=1/60)=>{
  const out=[];
  for(let t=0;t<=path.duration+1e-9;t+=step)out.push({...path.seek(t),position:[...path.seek(t).position],target:[...path.seek(t).target]});
  return out;
};

test('a recorded path is a finite camera at every instant, and it starts and ends where it says',()=>{
  const path=simplePath();
  assert.ok(path.duration>0,'a four-waypoint path has a duration');
  for(const frame of samples(path,1/30)){
    for(const value of [...frame.position,...frame.target])assert.ok(Number.isFinite(value),'no NaN in a pose');
    assert.ok(frame.position[1]>.1,'the lens never sinks through the floor');
    assert.ok(frame.fov>=CINEMATIC_TIMING.lens.min&&frame.fov<=CINEMATIC_TIMING.lens.max,'the lens stays in range');
    assert.ok(frame.mood>=0&&frame.mood<=1,'the mood is a mix');
    assert.ok(frame.veil>=0&&frame.veil<=1,'the veil is an opacity');
  }
  const first=path.seek(0);
  assert.deepEqual([...first.position],[0,2.4,6.2],'the film opens on the first waypoint');
  const last=path.seek(path.duration);
  const end=path.waypoints.at(-1).position;
  for(let axis=0;axis<3;axis++)assert.ok(Math.abs(last.position[axis]-end[axis])<.05,'the film ends on the last waypoint');
});

test('the flythrough is smooth: no jump in position, no spin in the aim, no lurch in speed',()=>{
  const path=simplePath();
  const frames=samples(path,1/120);
  let worstStep=0,worstTurn=0;
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1],b=frames[i];
    worstStep=Math.max(worstStep,Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1],b.position[2]-a.position[2]));
    // Direction of the aim, so a travelling camera is compared by where it looks, not where it is.
    const da=[a.target[0]-a.position[0],a.target[1]-a.position[1],a.target[2]-a.position[2]];
    const db=[b.target[0]-b.position[0],b.target[1]-b.position[1],b.target[2]-b.position[2]];
    const la=Math.hypot(...da),lb=Math.hypot(...db);
    const cos=(da[0]*db[0]+da[1]*db[1]+da[2]*db[2])/(la*lb);
    worstTurn=Math.max(worstTurn,Math.acos(Math.min(1,Math.max(-1,cos))));
  }
  assert.ok(worstStep<.06,`no frame-to-frame jump (worst ${worstStep.toFixed(4)} m)`);
  assert.ok(worstTurn<.05,`the aim never snaps (worst ${(worstTurn*180/Math.PI).toFixed(2)}°)`);
});

test('speed is continuous through a pure flythrough: the camera does not stutter over a waypoint',()=>{
  // No holds at all, so there is nothing to stop for and the camera should sail straight over
  // its middle waypoint at a constant speed instead of easing into it.
  const still=(position,look)=>({position,look,fov:56,hold:0,timeOfDay:'dusk'});
  const path=createWaypointPath({speed:3,waypoints:[still([0,2,0],[0,2,-8]),still([6,2,-2],[6,2,-10]),still([12,2,-4],[12,2,-12])]});
  const frames=samples(path,1/120);
  const speeds=[];
  for(let i=1;i<frames.length;i++)speeds.push(Math.hypot(frames[i].position[0]-frames[i-1].position[0],frames[i].position[1]-frames[i-1].position[1],frames[i].position[2]-frames[i-1].position[2])*120);
  // Skip the opening second: the fade-out of the first shot is not a camera move.
  const middle=speeds.slice(Math.floor(speeds.length*.35),Math.ceil(speeds.length*.9));
  const min=Math.min(...middle),max=Math.max(...middle);
  assert.ok(min>.8*3,`it never stalls mid-flight (slowest ${min.toFixed(2)} m/s)`);
  assert.ok(max<1.25*3,`it never bolts mid-flight (fastest ${max.toFixed(2)} m/s)`);
  // The speed either side of the middle waypoint is the same: no hitch there.
  const atMiddle=Math.floor(speeds.length/2);
  const around=speeds.slice(atMiddle-4,atMiddle+4).filter(value=>Number.isFinite(value));
  for(const value of around)assert.ok(Math.abs(value-3)<.5,`no hitch over the middle waypoint (${value.toFixed(2)} m/s)`);
});

test('a hold makes the camera rest exactly on its waypoint, so a recorded shot is reproducible',()=>{
  const path=simplePath();
  for(const [index,waypoint] of path.waypoints.entries()){
    const frame=path.seekWaypoint(index);
    for(let axis=0;axis<3;axis++)assert.equal(frame.position[axis],waypoint.position[axis],`waypoint ${index+1} is exact`);
    const heading=headingOf(waypoint.position,waypoint.look);
    const reach=CINEMATIC_TIMING.lookAhead*Math.cos(heading.pitch);
    const expected=[waypoint.position[0]+Math.sin(heading.yaw)*reach,waypoint.position[1]+Math.sin(heading.pitch)*reach,waypoint.position[2]-Math.cos(heading.yaw)*reach];
    for(let axis=0;axis<3;axis++)assert.ok(Math.abs(frame.target[axis]-expected[axis])<1e-9,`waypoint ${index+1} looks where it was aimed`);
  }
});

test('the evening turns on the path too, and a night waypoint gets the night light',()=>{
  const path=simplePath();
  const first=path.seek(0);
  const last=path.seek(path.duration);
  assert.ok(Math.abs(first.mood-CINEMATIC_TIMING.mood.dusk)<1e-9,'it opens at dusk');
  assert.ok(Math.abs(last.mood-CINEMATIC_TIMING.mood.night)<1e-6,'it closes at night');
  const frames=samples(path,1/60).filter(frame=>frame.veil<.5);
  for(let i=1;i<frames.length;i++)assert.ok(frames[i].mood>=frames[i-1].mood-.001,'the hour only ever moves forward');
  assert.ok(frames.at(-1).mood>frames[0].mood,'and it has moved');
});

test('the exported file is versioned, stable, and round-trips exactly',()=>{
  const path=simplePath();
  const text=path.exportJSON();
  assert.ok(text.endsWith('\n'),'the file ends with a newline');
  const parsed=JSON.parse(text);
  assert.equal(parsed.version,WAYPOINT_PATH_VERSION);
  assert.deepEqual(Object.keys(parsed),['version','name','speed','loop','waypoints']);
  assert.deepEqual(Object.keys(parsed.waypoints[0]),['id','label','position','look','fov','hold','timeOfDay']);
  assert.equal(text,exportPathJSON(importPathJSON(text)),'export → import → export is byte-identical');

  const again=createWaypointPath(importPathJSON(text));
  assert.equal(again.duration.toFixed(6),path.duration.toFixed(6),'the same path takes the same time');
  assert.deepEqual(again.seek(path.duration/2).position.map(v=>v.toFixed(6)),path.seek(path.duration/2).position.map(v=>v.toFixed(6)),'and flies the same route');
});

test('a hostile import is refused with a readable reason, never a broken camera',()=>{
  const cases=[
    ['',/empty/i],
    ['{oops',/valid JSON/i],
    ['null',/empty/i],
    ['[]',/at least one waypoint/i],
    ['{"waypoints":"nope"}',/no "waypoints" array/i],
    ['{"waypoints":[]}',/at least one waypoint/i],
    [JSON.stringify({waypoints:Array(WAYPOINT_LIMITS.maxWaypoints+1).fill({position:[0,2,0],look:[0,2,-8]})}),/at most/i],
  ];
  for(const [input,pattern] of cases){
    assert.throws(()=>importPathJSON(input),pattern,`refused: ${String(input).slice(0,40)}`);
  }
});

test('a messy but usable import is repaired and says what it repaired',()=>{
  const messy=normalisePath({name:'  ',speed:999,waypoints:[
    {position:[0,2,0],look:[0,2,-8],fov:5,hold:-3},
    {position:[1,2,-1],look:[1,2,-9],fov:400,hold:99,timeOfDay:'midnight'},
    {position:[2,2,-2],look:[2,2,-10]},
  ]});
  assert.equal(messy.name,'Camera path');
  assert.equal(messy.speed,WAYPOINT_LIMITS.speed.max,'an absurd speed is clamped, not obeyed');
  assert.equal(messy.waypoints[0].fov,WAYPOINT_LIMITS.fov.min);
  assert.equal(messy.waypoints[0].hold,WAYPOINT_LIMITS.hold.min);
  assert.equal(messy.waypoints[1].fov,WAYPOINT_LIMITS.fov.max);
  assert.equal(messy.waypoints[1].hold,WAYPOINT_LIMITS.hold.max);
  assert.equal(messy.waypoints[1].timeOfDay,'dusk','an unknown hour becomes the safe one');
  assert.equal(messy.waypoints[2].fov,WAYPOINT_LIMITS.fov.default,'a missing lens is filled in');
});

test('a broken waypoint is reported, and duplicate ids are made unique',()=>{
  const {waypoint,problems,required}=normaliseWaypoint({position:'x',look:[0,0,0]},0);
  assert.deepEqual(problems,['position']);
  assert.equal(required,false,'a waypoint with no place is not usable at all');
  assert.equal(waypoint.position,null,'it is reported, not quietly invented');
  assert.throws(()=>normalisePath({waypoints:[{position:'x',look:[0,0,0]}]}),/no usable position/i);
  const path=normalisePath({waypoints:[
    {id:'same',position:[0,2,0],look:[0,2,-8]},
    {id:'same',position:[1,2,0],look:[1,2,-8]},
    {id:'same',position:[2,2,0],look:[2,2,-8]},
  ]});
  assert.equal(new Set(path.waypoints.map(w=>w.id)).size,3,'selection needs unique ids');
});

test('hostile coordinates cannot put the lens underground, and the path never divides by zero',()=>{
  const path=createWaypointPath({waypoints:[
    {position:[0,-40,0],look:[0,-40,0]},
    {position:[0,2,-8],look:[0,2,-8]},
    {position:[0,2,-8],look:[0,2,-8]},
  ]});
  for(const frame of samples(path,1/30))for(const value of [...frame.position,...frame.target])assert.ok(Number.isFinite(value));
  assert.ok(path.seek(0).position[1]>=WAYPOINT_LIMITS.fov.min*0+.2-.0001,'the floor rule holds');
});

test('one waypoint is a legal path: it is a still frame, not a crash',()=>{
  const path=createWaypointPath({waypoints:[wp([3,2,3],[3,2,-5])]});
  assert.ok(Number.isFinite(path.duration));
  const frame=path.seek(0);
  assert.deepEqual([...frame.position],[3,2,3]);
  const later=path.update(1);
  assert.deepEqual([...later.position],[3,2,3],'a still frame stays still');
  assert.equal(path.exportJSON(),exportPathJSON(normalisePath(JSON.parse(path.exportJSON()))));
});

test('the spline passes through its waypoints and stays inside the guides',()=>{
  const p0=[0,0,0],p1=[1,0,0],p2=[1,0,1],p3=[0,0,1];
  for(const [u,expected] of [[0,p1],[1,p2]]){
    const point=splinePoint(p0,p1,p2,p3,u);
    for(let axis=0;axis<3;axis++)assert.ok(Math.abs(point[axis]-expected[axis])<1e-6,`spline(${u}) is the control point`);
  }
  // The classic centripetal guarantee: no overshoot past the control polygon, even when one
  // neighbour is far away (a hand-recorded path always has one).
  const far=splinePoint([100,0,0],[0,0,0],[1,0,0],[1,0,100],.5);
  assert.ok(far.every(Number.isFinite));
  assert.ok(far[0]>=0&&far[0]<=1,'the curve stays between the points it joins');
  // Degenerate guides (three identical points) must not divide by zero.
  for(const point of [splinePoint(p1,p1,p1,p1,.5),splinePoint(p1,p1,p2,p2,0),splinePoint(p1,p1,p2,p2,1)])assert.ok(point.every(Number.isFinite));
});

test('a heading interpolated between two aims never swings past either one',()=>{
  const values=[0,.2,-.1,.5];
  for(let segment=0;segment<values.length-1;segment++){
    for(let u=0;u<=1;u+=.05){
      const value=monotoneValue(values,segment,u);
      const low=Math.min(values[segment],values[segment+1]),high=Math.max(values[segment],values[segment+1]);
      assert.ok(value>=low-1e-9&&value<=high+1e-9,'monotone interpolation stays inside its pair');
    }
  }
  // A yaw that crosses ±π keeps turning the same way instead of spinning the long way round.
  const path=createWaypointPath({waypoints:[wp([0,2,0],[-.4,2,-8]),wp([0,2,-4],[.4,2,-4.2]),wp([0,2,-8],[0,2,.2])]});
  const frames=samples(path,1/120).filter(frame=>frame.veil<.5);
  for(let i=1;i<frames.length;i++){
    const turn=Math.abs(frameYaw(frames[i])-frameYaw(frames[i-1]));
    assert.ok(turn<.06,`a full turn is one smooth arc, not a snap (worst ${turn.toFixed(3)} rad)`);
  }
});
const frameYaw=frame=>headingOf(frame.position,frame.target).yaw;

test('editing the path keeps the playhead sensible and the model immutable from outside',()=>{
  const path=simplePath();
  const middle=path.duration/2;
  path.seek(middle);
  const before=path.seek(path.duration/2).position.map(v=>v.toFixed(3));
  path.updateWaypoint(1,{hold:4});
  assert.equal(path.waypoints[1].hold,4);
  assert.ok(path.time>=0&&path.time<=path.duration,'the playhead stays inside the new film');
  assert.notDeepEqual(path.seek(path.duration/2).position.map(v=>v.toFixed(3)),before,'a longer hold changes the timing');

  // `toJSON` hands out copies: editing them cannot corrupt the running path.
  const json=path.toJSON();
  json.waypoints[0].position[0]=999;
  assert.notEqual(path.waypoints[0].position[0],999);

  assert.equal(path.remove(0),true);
  assert.equal(path.waypoints.length,3);
  path.add(wp([30,2,0],[34,2,-4]));
  assert.equal(path.waypoints.length,4);
  assert.equal(path.move(0,1),true);
  assert.equal(path.move(0,-1),false,'the first waypoint cannot move up');
  assert.equal(path.setSpeed(999),WAYPOINT_LIMITS.speed.max);
  assert.equal(path.setLoop(true),true);
});

test('removing the last remaining waypoint is refused rather than leaving an empty path',()=>{
  const path=createWaypointPath({waypoints:[wp([0,2,0],[0,2,-8])]});
  assert.equal(path.remove(0),false);
  assert.equal(path.waypoints.length,1);
});

test('looping re-arms the film behind the veil instead of cutting in mid-picture',()=>{
  let previousVeil=0;
  const path=createWaypointPath({loop:true,waypoints:[wp([0,2,0],[0,2,-8]),wp([4,2,-4],[8,2,-8])]});
  path.start();
  let restarted=false,veilAtRestart=0,previous=0;
  for(let i=0;i<Math.ceil(path.duration*60)+120;i++){
    const frame=path.update(1/60);
    if(frame.seconds<previous){restarted=true;veilAtRestart=previousVeil;}
    previous=frame.seconds;previousVeil=frame.veil;
  }
  assert.equal(restarted,true,'a loop comes round again instead of stopping');
  assert.ok(veilAtRestart>.9,`and it restarts behind a closed veil (${veilAtRestart.toFixed(2)})`);
  assert.equal(path.duration>0,true);
  const once=createWaypointPath({loop:false,waypoints:[wp([0,2,0],[0,2,-8]),wp([4,2,-4],[8,2,-8])]});
  once.start();
  let last=once.update(0);
  for(let i=0;i<Math.ceil(once.duration*60)+30;i++)last=once.update(1/60);
  assert.equal(last.veil,1,'a single pass closes on black');
  assert.equal(once.update(1/60).veil,1,'and stays closed');
});

test('pause holds the frame exactly, so a nice pose can be studied while editing',()=>{
  const path=simplePath();
  path.start();
  for(let i=0;i<150;i++)path.update(1/60);
  const held=path.seek(path.time);
  const heldPosition=[...held.position];
  const heldTime=path.time;
  assert.ok(heldTime>1,'the film is actually under way');
  path.setPaused(true);
  for(let i=0;i<30;i++)assert.deepEqual([...path.update(1/60).position],heldPosition);
  assert.equal(path.time,heldTime,'a paused film keeps its place');
  path.setPaused(false);
  const resumed=path.update(1/60);
  assert.notEqual(path.time,heldTime,'and moves again after');
  assert.notDeepEqual([...resumed.position],heldPosition);
});

test('harness numbers are clamped: a hostile dt cannot skip the film',()=>{
  const path=simplePath();
  path.start();
  for(let i=0;i<12;i++)path.update(999);
  assert.ok(path.time<=path.duration,'a hostile dt is clamped');
  for(let i=0;i<6;i++)path.update(-5);
  assert.ok(path.time>=0,'a negative dt cannot run the film backwards past the start');
  path.seek(Number.NaN);
  assert.ok(Number.isFinite(path.time),'a NaN seek is absorbed');
});

test('the built-in vistas can seed a path, so the group starts from the town they know',()=>{
  const waypoints=waypointsFromVistas({timeOfDay:'night'});
  assert.equal(waypoints.length,CINEMATIC_VISTAS.length);
  waypoints.forEach((waypoint,index)=>{
    assert.equal(waypoint.id,CINEMATIC_VISTAS[index].id);
    assert.equal(waypoint.timeOfDay,'night');
    assert.deepEqual(waypoint.position,CINEMATIC_VISTAS[index].settle);
    assert.equal(waypoint.fov,CINEMATIC_VISTAS[index].fov[1]);
  });
  const path=createWaypointPath({waypoints});
  assert.ok(path.duration>0);
  assert.ok(path.exportJSON().length>200);
});

test('the path never reaches for the page: the model is importable on its own',()=>{
  // If this module ever touched `document` or `window` at import time, this file would fail
  // under Node, which is exactly the property that keeps the tooling testable.
  assert.equal(typeof globalThis.document,'undefined');
  const path=createWaypointPath({waypoints:[wp([0,2,0],[0,2,-8])]});
  assert.equal(typeof path.seek(0).position[0],'number');
});
