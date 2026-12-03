/**
 * Waypoint camera paths — the model behind the hidden path editor.
 *
 * Same contract as `cinematic-path.mjs`: a path is *only* a camera timeline. It never renders,
 * never touches the DOM, never imports Three.js and never builds geometry. `sample()` hands back
 * a position, a look-at target, a lens, a mood and a veil for one instant, so the page can write
 * it straight into the real town's camera.
 *
 * The move language is the same quiet one the built-in film uses, extended to an arbitrary
 * number of waypoints:
 *  - positions follow a **centripetal** Catmull-Rom spline (alpha = 0.5). Centripetal matters:
 *    the uniform variant loops and overshoots on unevenly spaced points, which is exactly what
 *    a hand-recorded path looks like, and overshoot means a camera through a wall;
 *  - headings are carried as unwrapped yaw/pitch and interpolated with a **monotone** cubic, so
 *    a turn never swings past its target and a pitch can never flip through the pole;
 *  - a waypoint may hold for a moment; segments that start or end on a hold ease their speed
 *    to zero with a Hermite ramp, and pure flythroughs keep constant speed through the points;
 *  - the time of day rides the same spline as a 0→1 mood value, so the evening turns smoothly.
 *
 * Everything is finite and bounded: hostile numbers, one-point paths, duplicated points and
 * absurd speeds all resolve to a usable camera rather than a NaN.
 */

import {CINEMATIC_TIMING,CINEMATIC_VISTAS} from './cinematic-path.mjs';

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{const p=clamp(t,0,1);return p*p*(3-2*p);};
const smoother=t=>{const p=clamp(t,0,1);return p*p*p*(p*(p*6-15)+10);};

/** One schema version, one set of bounds, shared by the editor, the exporter and the tests. */
export const WAYPOINT_PATH_VERSION=1;
export const WAYPOINT_LIMITS={
  minWaypoints:1,
  maxWaypoints:64,
  speed:{min:.4,max:14,default:2.6},
  hold:{min:0,max:20,default:.8},
  fov:{min:CINEMATIC_TIMING.lens.min,max:CINEMATIC_TIMING.lens.max,default:56},
};

const isNumber=value=>typeof value==='number'&&Number.isFinite(value);
const isTriple=value=>Array.isArray(value)&&value.length===3&&value.every(isNumber);
const triple=value=>value.map(v=>Number(v));

/** Headings, in the convention the world's camera uses (looking down -Z at yaw 0). */
export function headingOf(position,look){
  const dx=look[0]-position[0],dy=look[1]-position[1],dz=look[2]-position[2];
  if(Math.hypot(dx,dy,dz)<1e-6)return {yaw:0,pitch:0};
  return {yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
}
const lookFrom=(position,yaw,pitch,ahead=CINEMATIC_TIMING.lookAhead)=>{
  const reach=ahead*Math.cos(pitch);
  return [position[0]+Math.sin(yaw)*reach,position[1]+Math.sin(pitch)*reach,position[2]-Math.cos(yaw)*reach];
};

/**
 * Centripetal Catmull-Rom through p1→p2, with p0/p3 as the neighbour guides.
 * `alpha=0.5` is the centripetal setting; the returned point is always finite.
 */
export function splinePoint(p0,p1,p2,p3,u,alpha=.5){
  const t=clamp(finite(u,0),0,1);
  const knot=(a,b)=>Math.max(1e-6,Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),alpha));
  const t0=0,t1=t0+knot(p0,p1),t2=t1+knot(p1,p2),t3=t2+knot(p2,p3);
  const tt=mix(t1,t2,t);
  const lerp3=(a,b,ta,tb)=>{
    const span=Math.max(1e-6,tb-ta),w=(tt-ta)/span;
    return [mix(a[0],b[0],w),mix(a[1],b[1],w),mix(a[2],b[2],w)];
  };
  const a1=lerp3(p0,p1,t0,t1),a2=lerp3(p1,p2,t1,t2),a3=lerp3(p2,p3,t2,t3);
  const b1=lerp3(a1,a2,t0,t2),b2=lerp3(a2,a3,t1,t3);
  return lerp3(b1,b2,t1,t2);
}

/**
 * Monotone cubic Hermite (Fritsch–Carlson) over `values`, evaluated inside `segment`.
 * Monotone tangents are what stops a heading from swinging past its target; unlike a plain
 * Catmull-Rom the curve stays inside the neighbouring values.
 */
export function monotoneValue(values,segment,u){
  const count=values.length;
  if(count===0)return 0;
  if(count===1)return values[0];
  const i=clamp(Math.floor(segment),0,count-2);
  const delta=values[i+1]-values[i];
  const slope=(index)=>{
    if(index<=0)return count>1?values[1]-values[0]:0;
    if(index>=count-1)return values[count-1]-values[count-2];
    const before=values[index]-values[index-1],after=values[index+1]-values[index];
    if(before*after<=0)return 0;
    return 2*before*after/(before+after);
  };
  const m0=slope(i),m1=slope(i+1),t=clamp(finite(u,0),0,1);
  const h00=2*t**3-3*t*t+1,h10=t**3-2*t*t+t,h01=-2*t**3+3*t*t,h11=t**3-t*t;
  return h00*values[i]+h10*m0+h01*values[i+1]+h11*m1;
}

const defaultValue=index=>({
  id:`wp-${index+1}`,
  label:`Waypoint ${index+1}`,
  position:[0,2,0],
  look:[0,2,-8],
  fov:WAYPOINT_LIMITS.fov.default,
  hold:WAYPOINT_LIMITS.hold.default,
  timeOfDay:'dusk',
});

/**
 * Coerces one waypoint. Anything unreadable is replaced by a safe default *and reported*, so the
 * editor can tell the group which field it had to fix instead of quietly filming something else.
 */
export function normaliseWaypoint(input,index){
  const problems=[];
  const base=defaultValue(index);
  const source=input&&typeof input==='object'?input:{};
  // A pose needs a place and an aim. Those two are *required*: everything else can be repaired,
  // but a waypoint without a position is not a camera, it is a typo.
  const position=isTriple(source.position)?triple(source.position):null;
  const look=isTriple(source.look)?triple(source.look):null;
  if(!position)problems.push('position');
  if(!look)problems.push('look');
  const rawFov=isNumber(Number(source.fov))?Number(source.fov):null;
  const rawHold=isNumber(Number(source.hold))?Number(source.hold):null;
  const fov=rawFov===null?base.fov:clamp(rawFov,WAYPOINT_LIMITS.fov.min,WAYPOINT_LIMITS.fov.max);
  const hold=rawHold===null?base.hold:clamp(rawHold,WAYPOINT_LIMITS.hold.min,WAYPOINT_LIMITS.hold.max);
  // A clamp is a repair, and the group is told about it: a lens of 5° is a mistake, not a shot.
  if(rawFov!==null&&rawFov!==fov)problems.push('fov');
  if(rawHold!==null&&rawHold!==hold)problems.push('hold');
  const timeOfDay=source.timeOfDay==='night'?'night':'dusk';
  if(source.timeOfDay!==undefined&&source.timeOfDay!=='night'&&source.timeOfDay!=='dusk')problems.push('timeOfDay');
  const id=typeof source.id==='string'&&source.id.trim()?source.id.trim().slice(0,40):base.id;
  const label=typeof source.label==='string'&&source.label.trim()?source.label.trim().slice(0,60):base.label;
  // An eye at or below the floor is not a camera either; that one is corrected, not refused.
  if(position&&position[1]<.2){position[1]=.2;problems.push('position.y');}
  return {waypoint:{id,label,position,look,fov,hold,timeOfDay},problems,required:!!position&&!!look};
}

/**
 * Coerces a whole path file (or a bare array of waypoints). Throws an Error with a readable
 * message on input that cannot be a path at all, so import can fail loudly instead of silently.
 */
export function normalisePath(input){
  if(input===undefined||input===null)throw new Error('The file is empty.');
  const source=Array.isArray(input)?{waypoints:input}:input;
  if(typeof source!=='object')throw new Error('A camera path must be a JSON object or an array of waypoints.');
  if(!Array.isArray(source.waypoints))throw new Error('The file has no "waypoints" array.');
  if(source.waypoints.length<WAYPOINT_LIMITS.minWaypoints)throw new Error('A camera path needs at least one waypoint.');
  if(source.waypoints.length>WAYPOINT_LIMITS.maxWaypoints)throw new Error(`A camera path can hold at most ${WAYPOINT_LIMITS.maxWaypoints} waypoints.`);
  const problems=[];
  const missing=[];
  const seen=new Set();
  const waypoints=source.waypoints.map((entry,index)=>{
    const {waypoint,problems:local,required}=normaliseWaypoint(entry,index);
    if(!required)missing.push(index+1);
    else if(local.length)problems.push(`${index+1}: ${local.join(', ')}`);
    // Ids power selection in the editor, so duplicates would select the wrong row.
    let id=waypoint.id,dupe=1;
    if(seen.has(id))problems.push(`${index+1}: duplicate id "${id}"`);
    while(seen.has(id))id=`${waypoint.id}-${++dupe}`;
    seen.add(id);
    return {...waypoint,id};
  });
  if(missing.length)throw new Error(`Waypoint${missing.length>1?'s':''} ${missing.join(', ')} ${missing.length>1?'have':'has'} no usable position/look pair.`);
  const rawSpeed=isNumber(Number(source.speed))?Number(source.speed):null;
  const speed=rawSpeed===null?WAYPOINT_LIMITS.speed.default:clamp(rawSpeed,WAYPOINT_LIMITS.speed.min,WAYPOINT_LIMITS.speed.max);
  if(rawSpeed!==null&&rawSpeed!==speed)problems.push(`speed ${rawSpeed} → ${speed}`);
  const loop=source.loop===true;
  const name=typeof source.name==='string'&&source.name.trim()?source.name.trim().slice(0,80):'Camera path';
  const version=isNumber(Number(source.version))?Math.round(Number(source.version)):WAYPOINT_PATH_VERSION;
  return {version,name,speed,loop,waypoints,problems};
}

/** A stable, hand-editable file. Keys are ordered on purpose so diffs stay readable. */
export function exportPathJSON(path){
  const clean=normalisePath(path);
  const file={
    version:WAYPOINT_PATH_VERSION,
    name:clean.name,
    speed:Number(clean.speed.toFixed(2)),
    loop:clean.loop,
    waypoints:clean.waypoints.map(({id,label,position,look,fov,hold,timeOfDay})=>({
      id,
      label,
      position:position.map(v=>Number(v.toFixed(3))),
      look:look.map(v=>Number(v.toFixed(3))),
      fov:Number(fov.toFixed(1)),
      hold:Number(hold.toFixed(2)),
      timeOfDay,
    })),
  };
  return `${JSON.stringify(file,null,2)}\n`;
}

/** Parses exported JSON back. Throws a readable Error on bad text. */
export function importPathJSON(text){
  if(typeof text!=='string'||!text.trim())throw new Error('The file is empty.');
  let parsed;
  try{parsed=JSON.parse(text);}catch{throw new Error('That is not valid JSON. Check for a missing comma or bracket.');}
  return normalisePath(parsed);
}

/** The mood mix a waypoint asks for, using the built-in film's own two values. */
const moodOf=waypoint=>waypoint.timeOfDay==='night'?CINEMATIC_TIMING.mood.night:CINEMATIC_TIMING.mood.dusk;

/**
 * How long each hop takes. Distance over speed, so a long hop is not a lurch; bounded so a
 * degenerate pair of points cannot produce an instant cut.
 */
const hopSeconds=(a,b,speed)=>clamp(Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1],b.position[2]-a.position[2])/speed,CINEMATIC_TIMING.travel.minSeconds*.4,CINEMATIC_TIMING.travel.maxSeconds*1.6);

/**
 * Hermite blend of the local parameter: slope 0 at an end that has a hold, slope 1 at a free end.
 * This is what keeps a "stop, look, move on" path from starting with a jerk while a pure
 * flythrough keeps a constant speed straight through its waypoints.
 */
const hermiteParam=(u,m0,m1)=>{
  const t=clamp(u,0,1);
  const h00=2*t**3-3*t*t+1,h10=t**3-2*t*t+t,h01=-2*t**3+3*t*t,h11=t**3-t*t;
  return clamp(h00*0+h10*m0+h01*1+h11*m1,0,1);
};

/**
 * The editable path. `update(dt)`/`seek()`/`peek()` mirror `createCinematicPath`, so the page can
 * swap a recorded path in for the built-in film with no other change.
 */
/** The pose a brand-new path starts from: the threshold, looking into the town. */
const defaultWaypoint=()=>({
  label:'Waypoint 1',
  position:[0,2.4,6.2],
  look:[0,2.35,-.1],
  fov:WAYPOINT_LIMITS.fov.default,
  hold:WAYPOINT_LIMITS.hold.default,
  timeOfDay:'dusk',
});

/**
 * A path object always holds at least one waypoint — the editor opens on a camera, not on an
 * error. An imported *file* is still held to the same rule with a readable message
 * (`normalisePath`), so a truncated file is refused rather than silently invented.
 */
export function createWaypointPath(input={}){
  const raw=Array.isArray(input)?{waypoints:input}:{waypoints:[],...input};
  if(!Array.isArray(raw.waypoints)||raw.waypoints.length===0)raw.waypoints=[defaultWaypoint()];
  const initial=normalisePath(raw);
  let waypoints=initial.waypoints;
  let speed=initial.speed;
  let loop=initial.loop;
  let name=initial.name;
  let pace=clamp(finite(input.pace,1)||1,.25,3);
  let fade=input.fade!==false;
  let timeline=buildTimeline();
  let time=0,started=false,finished=false,paused=false,lastShotIndex=0;

  const frame={
    position:[0,0,0],target:[0,0,0],fov:WAYPOINT_LIMITS.fov.default,
    mood:CINEMATIC_TIMING.mood.dusk,veil:1,active:true,done:false,
    shot:0,timeOfDay:'dusk',label:waypoints[0]?.label??'Camera path',
    progress:0,seconds:0,duration:0,waypoint:0,
  };

  function buildTimeline(){
    const segments=[];
    const yaws=[],pitches=[],fovs=[],moods=[];
    for(const waypoint of waypoints){
      const {yaw,pitch}=headingOf(waypoint.position,waypoint.look);
      yaws.push(yaw);pitches.push(pitch);fovs.push(waypoint.fov);moods.push(moodOf(waypoint));
    }
    // Unwrap the yaw series: a path that crosses ±π must keep turning, not spin the short way.
    for(let i=1;i<yaws.length;i++){
      while(yaws[i]-yaws[i-1]>Math.PI)yaws[i]-=Math.PI*2;
      while(yaws[i]-yaws[i-1]<-Math.PI)yaws[i]+=Math.PI*2;
    }
    const seconds=value=>value/pace;
    let at=0;
    const add=(kind,duration,data)=>{
      const segment={kind,t0:at,t1:at+Math.max(.001,seconds(duration)),index:segments.length,...data};
      segments.push(segment);at=segment.t1;return segment;
    };
    for(let index=0;index<waypoints.length;index++){
      const waypoint=waypoints[index];
      const hold=waypoint.hold;
      if(hold>0)add('hold',hold,{waypointIndex:index,shot:index});
      const next=waypoints[index+1];
      if(!next)continue;
      const hop=hopSeconds(waypoint,next,speed);
      // An ease at an end is only needed where the camera is actually stopping.
      add('travel',hop,{
        waypointIndex:index,nextIndex:index+1,shot:index+1,
        easeIn:hold>0,easeOut:next.hold>0,
      });
    }
    return {segments,seconds:at,yaws,pitches,fovs,moods};
  }

  function segmentAt(value){
    const {segments}=timeline;
    if(!segments.length)return null;
    if(value>=timeline.seconds)return segments[segments.length-1];
    let low=0,high=segments.length-1;
    while(low<high){
      const mid=(low+high)>>1;
      if(segments[mid].t1<=value)low=mid+1;else high=mid;
    }
    return segments[low];
  }

  /** Neighbour guide points for the Catmull-Rom; the ends are reflected, never duplicated. */
  const guide=(index)=>{
    const at=i=>waypoints[clamp(i,0,waypoints.length-1)].position;
    const reflect=(edge,inner)=>{
      const a=at(edge),b=at(inner);
      return [2*a[0]-b[0],2*a[1]-b[1],2*a[2]-b[2]];
    };
    if(index-1<0)return reflect(0,1);
    return at(index-1);
  };
  const guideNext=(index)=>{
    const at=i=>waypoints[clamp(i,0,waypoints.length-1)].position;
    const reflect=(edge,inner)=>{
      const a=at(edge),b=at(inner);
      return [2*a[0]-b[0],2*a[1]-b[1],2*a[2]-b[2]];
    };
    if(index+2>waypoints.length-1)return reflect(waypoints.length-1,waypoints.length-2);
    return at(index+2);
  };

  function poseAt(waypointIndex,u){
    const count=waypoints.length;
    if(count===1){
      const only=waypoints[0];
      return {position:[...only.position],yaw:timeline.yaws[0],pitch:timeline.pitches[0],fov:only.fov,mood:timeline.moods[0]};
    }
    const index=clamp(waypointIndex,0,count-2);
    const p0=guide(index),p1=waypoints[index].position,p2=waypoints[index+1].position,p3=guideNext(index);
    const position=splinePoint(p0,p1,p2,p3,u);
    return {
      position,
      yaw:monotoneValue(timeline.yaws,index,u),
      pitch:clamp(monotoneValue(timeline.pitches,index,u),-1.45,1.45),
      fov:clamp(monotoneValue(timeline.fovs,index,u),WAYPOINT_LIMITS.fov.min,WAYPOINT_LIMITS.fov.max),
      mood:clamp(monotoneValue(timeline.moods,index,u),0,1),
    };
  }

  function sample(value){
    const now=clamp(finite(value,0),0,timeline.seconds);
    const segment=segmentAt(now);
    const waypoint=waypoints[clamp(segment?segment.shot:0,0,waypoints.length-1)];
    if(!segment){
      frame.position[0]=waypoint.position[0];frame.position[1]=waypoint.position[1];frame.position[2]=waypoint.position[2];
      const {yaw,pitch}=headingOf(waypoint.position,waypoint.look);
      const look=lookFrom(waypoint.position,yaw,pitch);
      frame.target[0]=look[0];frame.target[1]=look[1];frame.target[2]=look[2];
      frame.fov=waypoint.fov;frame.mood=moodOf(waypoint);frame.veil=1;
    }else{
      const span=Math.max(1e-6,segment.t1-segment.t0);
      const u=clamp((now-segment.t0)/span,0,1);
      if(segment.kind==='hold'){
        const at=waypoints[segment.waypointIndex];
        const {yaw,pitch}=headingOf(at.position,at.look);
        // A hold is exact: the camera rests on the authored pose, with no drift to explain away.
        frame.position[0]=at.position[0];frame.position[1]=at.position[1];frame.position[2]=at.position[2];
        const look=lookFrom(at.position,yaw,pitch);
        frame.target[0]=look[0];frame.target[1]=look[1];frame.target[2]=look[2];
        frame.fov=at.fov;frame.mood=moodOf(at);
      }else{
        const uParam=hermiteParam(u,segment.easeIn?0:1,segment.easeOut?0:1);
        const pose=poseAt(segment.waypointIndex,uParam);
        frame.position[0]=pose.position[0];frame.position[1]=pose.position[1];frame.position[2]=pose.position[2];
        const look=lookFrom(pose.position,pose.yaw,pose.pitch);
        frame.target[0]=look[0];frame.target[1]=look[1];frame.target[2]=look[2];
        frame.fov=pose.fov;frame.mood=pose.mood;
      }
      frame.veil=0;
      // Fade up out of black on the opening shot, and back down into it before the end of the
      // film — for a looping path that veil *is* the loop, so the restart is a cut to black.
      if(segment.index===0&&fade)frame.veil=1-smoother(now/Math.max(.001,CINEMATIC_TIMING.fadeIn));
      if(fade&&timeline.seconds-now<CINEMATIC_TIMING.wrap){
        const tail=(now-Math.max(0,timeline.seconds-CINEMATIC_TIMING.wrap))/CINEMATIC_TIMING.wrap;
        frame.veil=Math.max(frame.veil,smoother(tail));
      }
    }
    frame.shot=clamp(segment?segment.shot:0,0,waypoints.length-1);
    lastShotIndex=frame.shot;
    frame.waypoint=frame.shot;
    frame.timeOfDay=waypoints[frame.shot]?.timeOfDay??'dusk';
    frame.label=waypoints[frame.shot]?.label??name;
    frame.seconds=now;
    frame.progress=timeline.seconds>0?now/timeline.seconds:0;
    frame.duration=timeline.seconds;
    frame.active=!finished;frame.done=finished;
    return frame;
  }

  /** Rebuild after an edit, keeping the playhead at the same fraction of the film. */
  function rebuild(keepProgress=true){
    const ratio=timeline.seconds>0?time/timeline.seconds:0;
    timeline=buildTimeline();
    time=keepProgress?clamp(ratio*timeline.seconds,0,timeline.seconds):0;
  }

  const api={
    kind:'waypoint',
    get name(){return name;},set name(value){name=String(value??'').slice(0,80)||'Camera path';},
    get waypoints(){return waypoints;},
    get shots(){return waypoints.map((waypoint,index)=>({index,vista:index,id:waypoint.id,label:waypoint.label,timeOfDay:waypoint.timeOfDay,realm:'living'}));},
    get segments(){return timeline.segments;},
    get duration(){return timeline.seconds;},
    get pace(){return pace;},
    get speed(){return speed;},
    get loop(){return loop;},
    get time(){return time;},
    get shotIndex(){return lastShotIndex;},
    get playing(){return started&&!finished&&!paused;},
    get paused(){return paused;},
    /** Hold the film where it stands; `update()` keeps handing back the same frame. */
    setPaused(value){paused=!!value;return paused;},
    start(){time=0;started=true;finished=false;paused=false;return sample(time);},
    first(){time=0;started=true;finished=false;paused=false;return sample(0);},
    restart(){return api.start();},
    update(dt){
      const step=clamp(finite(dt,0),0,.25);
      if(!started){started=true;finished=false;}
      // A looping path re-arms itself one frame early, so a loop never opens mid-picture.
      if(!finished&&!paused){
        time+=step;
        if(time>=timeline.seconds){
          if(loop)time=Math.min(timeline.seconds,Math.max(0,1/60));
          else{time=timeline.seconds;finished=true;}
        }
      }
      return sample(time);
    },
    seek(seconds){
      time=clamp(finite(seconds,0),0,timeline.seconds);started=true;
      finished=!loop&&time>=timeline.seconds;
      return {...sample(time),position:[...frame.position],target:[...frame.target]};
    },
    seekShot(index,timeOfDay,seconds=0){
      const wanted=clamp(Math.round(finite(index,0)),0,Math.max(0,waypoints.length-1));
      const segment=timeline.segments.find(entry=>entry.kind==='hold'&&entry.waypointIndex===wanted);
      const base=segment?segment.t0:timeline.segments.find(entry=>entry.shot===wanted)?.t0??0;
      return api.seek(base+.02+clamp(finite(seconds,0),0,Math.max(0,(segment?segment.t1-segment.t0:CINEMATIC_TIMING.hold)-.1)));
    },
    /** Jump to a waypoint and hold it exactly; the editor's "select" uses this. */
    seekWaypoint(index){
      const wanted=clamp(Math.round(finite(index,0)),0,Math.max(0,waypoints.length-1));
      const segment=timeline.segments.find(entry=>entry.kind==='hold'&&entry.waypointIndex===wanted)
        ??timeline.segments.find(entry=>entry.shot===wanted);
      return api.seek(segment?segment.t0:0);
    },
    peek(){return sample(time);},
    beats(){
      return timeline.segments.filter(entry=>entry.kind==='hold').map(entry=>({
        shot:entry.waypointIndex,start:entry.t0,end:entry.t1,
        label:waypoints[entry.waypointIndex]?.label??'',timeOfDay:waypoints[entry.waypointIndex]?.timeOfDay??'dusk',
      }));
    },
    /** The editable model, as plain data (never a live reference). */
    toJSON(){return {version:WAYPOINT_PATH_VERSION,name,speed,loop,waypoints:waypoints.map(waypoint=>({...waypoint,position:[...waypoint.position],look:[...waypoint.look]}))};},
    exportJSON(){return exportPathJSON(api.toJSON());},
    /** Replace the whole path from already-normalised data or a raw object. */
    load(input){
      const next=normalisePath(input);
      waypoints=next.waypoints;speed=next.speed;loop=next.loop;name=next.name;
      rebuild(false);time=0;started=false;finished=false;
      return sample(0);
    },
    add(input){
      const next=normalisePath([...waypoints,input]);
      waypoints=next.waypoints;
      rebuild();
      return waypoints[waypoints.length-1];
    },
    remove(index){
      if(waypoints.length<=WAYPOINT_LIMITS.minWaypoints)return false;
      const at=clamp(Math.round(finite(index,0)),0,waypoints.length-1);
      waypoints=waypoints.filter((_,i)=>i!==at);
      rebuild();
      return true;
    },
    move(index,direction){
      const at=clamp(Math.round(finite(index,0)),0,waypoints.length-1);
      const to=at+(direction<0?-1:1);
      if(to<0||to>=waypoints.length)return false;
      const next=[...waypoints];
      [next[at],next[to]]=[next[to],next[at]];
      waypoints=next;
      rebuild();
      return true;
    },
    updateWaypoint(index,patch){
      const at=clamp(Math.round(finite(index,0)),0,waypoints.length-1);
      const merged=normalisePath([...waypoints.slice(0,at),{...waypoints[at],...patch},...waypoints.slice(at+1)]).waypoints;
      waypoints=merged;
      rebuild();
      return waypoints[at];
    },
    setSpeed(value){speed=clamp(finite(value,WAYPOINT_LIMITS.speed.default),WAYPOINT_LIMITS.speed.min,WAYPOINT_LIMITS.speed.max);rebuild();return speed;},
    setLoop(value){loop=!!value;rebuild();return loop;},
    setPace(value){pace=clamp(finite(value,1)||1,.25,3);rebuild();return pace;},
  };
  return api;
}

/**
 * Turns the built-in film's vistas into waypoints, so a custom path can start from the town the
 * group already knows instead of five blank coordinates. One waypoint per landmark, holding on
 * the authored pose, all at the same hour unless asked otherwise.
 */
export function waypointsFromVistas({timeOfDay='dusk',labels=CINEMATIC_VISTAS}={}){
  return labels.map((vista,index)=>normaliseWaypoint({
    id:vista.id,
    label:vista.id,
    position:vista.settle,
    look:vista.look,
    fov:vista.fov[1],
    hold:WAYPOINT_LIMITS.hold.default,
    timeOfDay,
  },index).waypoint);
}
