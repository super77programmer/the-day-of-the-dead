/**
 * Scripted cinematic camera path — five landmark vistas, once at dusk and once at night.
 *
 * This module owns *only* a camera timeline. It never renders, never touches the DOM and
 * never builds geometry: it hands back a position, a look-at target, a lens, a mood mix and
 * a veil value for one instant. The page (`src/cinematic-mode.ts`) applies that to the real
 * authored town through the runtime's `setCustomCameraDriver` hook, so a recording shows the
 * true world with its real instancing and its real frame budget.
 *
 * The move language stays quiet, in the spirit of `cinematic-camera.mjs`:
 *  - travel between vistas is an eased crane move (zero velocity at both ends) with a
 *    bounded apex, so the lens never starts or stops with a jerk and long hops lift over
 *    rooftops instead of clipping them;
 *  - headings are interpolated as yaw/pitch, never as look-at points, so opposite subjects
 *    cannot pass through the lens or spin the frame;
 *  - every hold breathes with a sweep that is exactly zero at both ends, so segment joins
 *    are seamless by construction;
 *  - the dusk→night change is one continuous mood ramp while the camera lingers at the
 *    memorial garden, and the only hard cut (night back to dusk) is hidden by a black veil.
 */

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const mix=(a,b,t)=>a+(b-a)*t;
/** Smooth start and end (C1): the classic ease. */
const smooth=t=>{const p=clamp(t,0,1);return p*p*(3-2*p);};
/** Smoother start and end (C2): used for long flights so the lens never lurches. */
const smoother=t=>{const p=clamp(t,0,1);return p*p*p*(p*(p*6-15)+10);};

/** Timings and amplitudes live in one place so the tests, the page and the docs agree. */
export const CINEMATIC_TIMING={
  /** Fade up from black on the very first shot of the loop. */
  fadeIn:1.6,
  /** A flight between vistas. Longer hops take proportionally longer (bounded both ways). */
  travel:{secondsPerMetre:1/9,minSeconds:5,maxSeconds:9.5},
  /** The short dolly from a flight's arrival down onto the authored vista. */
  settle:2.1,
  /** The breath taken at each vista. */
  hold:4.6,
  /** Veil down at the end of the loop; the next loop fades up from the same black. */
  wrap:1.6,
  /** Mood mix handed to the town's own lighting rig: 0 is dusk, 1 is candle-lit night. */
  mood:{dusk:.04,night:.98},
  /** Hold drift: a sweep to one side and back, exactly zero at both ends of a hold. */
  drift:{yaw:.0075,pitch:.0045,push:.24,rise:.07},
  /** A look-at point this far ahead of the lens covers every pose in the loop. */
  lookAhead:8,
  /** The lens never leaves this range, whatever the data or the pace. */
  lens:{min:30,max:80},
  /** Sanity bound for the whole loop at pace 1; the tests hold the film inside it. */
  maxLoopSeconds:300,
};

/**
 * The five landmarks, all in the living town the visitor already knows. `settle` is the
 * authored camera position, `approach` is where a flight arrives, `look` is the subject,
 * `fov` is [arrival, settled] in degrees and `apex` is the extra height (metres) a flight
 * *into* this vista reaches mid-way, enough to clear every roofline on the routes below.
 * Both passes use the identical pose on purpose: same place, different hour.
 */
export const CINEMATIC_VISTAS=[
  {id:'threshold',label:'The threshold · the marigold gate',
   approach:[0,2.95,11.6],settle:[0,2.4,6.2],look:[0,2.35,-.1],fov:[46,43],apex:9},
  {id:'calle',label:'Calle de las flores · the open home',
   approach:[3.4,2.5,-6],settle:[-.4,1.95,-12.6],look:[-8.6,1.9,-21.4],fov:[58,56],apex:17},
  {id:'market',label:'The lantern market',
   approach:[40.6,2.7,-52.6],settle:[35,1.95,-47.8],look:[35,3.45,-39.8],fov:[63,61],apex:14},
  {id:'cemetery',label:'The cemetery of light',
   approach:[44.6,2.9,-25.4],settle:[50,2.05,-21],look:[58.5,2.1,-21],fov:[59,58],apex:16},
  {id:'garden',label:'The memorial garden · sky portal',
   approach:[50,3,-13.6],settle:[54.5,2.05,-8.6],look:[57.9,.55,-1.1],fov:[54,52],apex:14},
];

/** The garden's second pose: a small step back and up, so the dusk-to-night beat moves. */
export const GARDEN_NIGHT_POSE={position:[53.7,2.45,-10.4],look:[57.9,.7,-1.1],fov:53};

/**
 * The loop: the five landmarks at dusk, a beat while the evening turns, then the same five
 * back again at night. Ten vista shots plus the two beats, a little under two minutes.
 */
export function cinematicShots(){
  const shots=[];
  const add=(vista,timeOfDay)=>shots.push({index:shots.length,vista,id:CINEMATIC_VISTAS[vista].id,label:CINEMATIC_VISTAS[vista].label,timeOfDay});
  for(let vista=0;vista<CINEMATIC_VISTAS.length;vista++)add(vista,'dusk');
  for(let vista=CINEMATIC_VISTAS.length-1;vista>=0;vista--)add(vista,'night');
  return shots;
}

const moodFor=timeOfDay=>timeOfDay==='night'?CINEMATIC_TIMING.mood.night:CINEMATIC_TIMING.mood.dusk;
const poseFor=shot=>{
  const vista=CINEMATIC_VISTAS[shot.vista];
  const isGardenNight=shot.timeOfDay==='night'&&vista.id==='garden';
  return {
    position:[...(isGardenNight?GARDEN_NIGHT_POSE.position:vista.settle)],
    look:[...(isGardenNight?GARDEN_NIGHT_POSE.look:vista.look)],
    fov:isGardenNight?GARDEN_NIGHT_POSE.fov:vista.fov[1],
    mood:moodFor(shot.timeOfDay),
  };
};
const approachFor=shot=>{
  const vista=CINEMATIC_VISTAS[shot.vista];
  return {position:[...vista.approach],look:[...vista.look],fov:vista.fov[0],mood:moodFor(shot.timeOfDay)};
};

/** A pose's heading as yaw/pitch radians, the convention the world's camera uses. */
function headingOf(pose){
  const [x,y,z]=pose.position,[lx,ly,lz]=pose.look;
  const dx=lx-x,dy=ly-y,dz=lz-z;
  if(Math.hypot(dx,dy,dz)<1e-6)return {yaw:0,pitch:0};
  return {yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
}
/** Shortest way round the circle, so a heading never spins the long way. */
function shortArc(from,to){
  let delta=to-from;
  while(delta>Math.PI)delta-=Math.PI*2;
  while(delta<-Math.PI)delta+=Math.PI*2;
  return delta;
}
const lookFrom=(position,yaw,pitch)=>{
  const ahead=CINEMATIC_TIMING.lookAhead*Math.cos(pitch);
  return [position[0]+Math.sin(yaw)*ahead,position[1]+Math.sin(pitch)*ahead,position[2]-Math.cos(yaw)*ahead];
};
const distanceBetween=(a,b)=>Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1],b.position[2]-a.position[2]);

/**
 * Builds the timeline. `pace` scales every duration (2 = twice as fast); `loop` appends the
 * veil-down that makes the restart a cut to black instead of a jump.
 */
export function buildCinematicSegments({pace=1,loop=true,fade=true}={}){
  const rate=clamp(finite(pace,1)||1,.25,3);
  const seconds=value=>value/rate;
  const shots=cinematicShots();
  const segments=[];
  let at=0;
  const add=(kind,duration,data)=>{
    const segment={kind,t0:at,t1:at+Math.max(.001,seconds(duration)),index:segments.length,...data};
    segments.push(segment);at=segment.t1;return segment;
  };
  for(let index=0;index<shots.length;index++){
    const shot=shots[index];
    const previous=index>0?shots[index-1]:undefined;
    const to=approachFor(shot);
    if(previous){
      const from=poseFor(previous);
      const distance=distanceBetween(from,to);
      const travel=clamp(distance*CINEMATIC_TIMING.travel.secondsPerMetre,CINEMATIC_TIMING.travel.minSeconds,CINEMATIC_TIMING.travel.maxSeconds);
      add('travel',travel,{from,to,lift:CINEMATIC_VISTAS[shot.vista].apex,shot:index,shotInfo:shot,veilFrom:0,veilTo:0});
    }
    add('arrive',CINEMATIC_TIMING.settle,{from:to,to:poseFor(shot),lift:0,shot:index,shotInfo:shot,veilFrom:!previous&&fade?1:0,veilTo:0});
    add('hold',CINEMATIC_TIMING.hold,{pose:poseFor(shot),shot:index,shotInfo:shot,veilFrom:0,veilTo:0});
  }
  if(loop)add('wrap',CINEMATIC_TIMING.wrap,{pose:poseFor(shots[shots.length-1]),shot:shots.length-1,shotInfo:shots[shots.length-1],veilFrom:0,veilTo:1});
  return {segments,shots,seconds:at,pace:rate,loop:!!loop,fade:!!fade};
}

/**
 * The camera timeline. `update(dt)` returns the same small frame object every call, so a
 * 60 fps loop allocates nothing while it plays.
 */
export function createCinematicPath(options={}){
  const {pace=1,loop=true,fade=true}=options;
  const built=buildCinematicSegments({pace,loop,fade});
  const {segments,shots}=built;
  let time=0,started=false,finished=false,lastShotIndex=0;
  const firstShot=shots[0];
  const frame={
    position:[0,0,0],target:[0,0,0],fov:CINEMATIC_VISTAS[0].fov[0],
    mood:CINEMATIC_TIMING.mood.dusk,veil:1,active:true,done:false,
    shot:0,timeOfDay:firstShot.timeOfDay,label:firstShot.label,
    progress:0,seconds:0,duration:built.seconds,
  };
  const seekTime=value=>clamp(finite(value,0),0,built.seconds);

  /** Which segment owns this instant; the last one holds the final frame. */
  function segmentAt(value){
    if(value>=built.seconds)return segments[segments.length-1];
    let low=0,high=segments.length-1;
    while(low<high){
      const mid=(low+high)>>1;
      if(segments[mid].t1<=value)low=mid+1;else high=mid;
    }
    return segments[low];
  }

  /** Eased travel: position, heading, lens and mood share the same zero-velocity ends. */
  function movingFrame(segment,u){
    const eased=smoother(u);
    const from=segment.from,to=segment.to;
    const lift=finite(segment.lift,0)*Math.sin(Math.PI*clamp(u,0,1));
    const position=[
      mix(from.position[0],to.position[0],eased),
      mix(from.position[1],to.position[1],eased)+lift,
      mix(from.position[2],to.position[2],eased),
    ];
    const a=headingOf(from),b=headingOf(to);
    const yaw=a.yaw+shortArc(a.yaw,b.yaw)*eased;
    const pitch=mix(a.pitch,b.pitch,eased);
    frame.position[0]=position[0];frame.position[1]=position[1];frame.position[2]=position[2];
    const look=lookFrom(position,yaw,pitch);
    frame.target[0]=look[0];frame.target[1]=look[1];frame.target[2]=look[2];
    frame.fov=clamp(mix(from.fov,to.fov,eased),CINEMATIC_TIMING.lens.min,CINEMATIC_TIMING.lens.max);
    frame.mood=clamp(mix(from.mood,to.mood,eased),0,1);
  }

  /** A hold breathes, but the breath is exactly zero at both ends of the hold. */
  function holdFrame(segment,u){
    const pose=segment.pose,{yaw,pitch}=headingOf(pose);
    const breath=Math.sin(Math.PI*clamp(u,0,1));
    const sway=Math.sin(2*Math.PI*clamp(u,0,1))*breath;
    const drift=CINEMATIC_TIMING.drift;
    const yawNow=yaw+drift.yaw*breath;
    const pitchNow=pitch+drift.pitch*sway;
    const forwardX=Math.sin(yaw)*Math.cos(pitch),forwardY=Math.sin(pitch),forwardZ=-Math.cos(yaw)*Math.cos(pitch);
    const position=[
      pose.position[0]+forwardX*drift.push*breath,
      pose.position[1]+drift.rise*breath+forwardY*drift.push*breath,
      pose.position[2]+forwardZ*drift.push*breath,
    ];
    frame.position[0]=position[0];frame.position[1]=position[1];frame.position[2]=position[2];
    const look=lookFrom(position,yawNow,pitchNow);
    frame.target[0]=look[0];frame.target[1]=look[1];frame.target[2]=look[2];
    frame.fov=clamp(pose.fov,CINEMATIC_TIMING.lens.min,CINEMATIC_TIMING.lens.max);
    frame.mood=clamp(pose.mood,0,1);
  }

  function sample(value){
    const now=seekTime(value);
    const segment=segmentAt(now);
    const span=Math.max(1e-6,segment.t1-segment.t0);
    const u=clamp((now-segment.t0)/span,0,1);
    if(segment.kind==='hold'){holdFrame(segment,u);frame.veil=0;}
    else if(segment.kind==='wrap'){holdFrame(segment,0);frame.veil=smoother(u);}
    else{
      movingFrame(segment,u);
      // A move owns its veil: the opening fade out, the closing fade in, or nothing.
      frame.veil=mix(finite(segment.veilFrom,0),finite(segment.veilTo,0),smooth(clamp(u/.6,0,1)));
    }
    const shot=shots[clamp(segment.shot,0,shots.length-1)];
    frame.shot=shot.index;lastShotIndex=shot.index;
    frame.timeOfDay=shot.timeOfDay;frame.label=shot.label;
    frame.seconds=now;frame.progress=built.seconds>0?now/built.seconds:0;
    frame.active=!finished;frame.done=finished;
    return frame;
  }

  const api={
    get shots(){return shots;},
    get segments(){return segments;},
    get duration(){return built.seconds;},
    get pace(){return built.pace;},
    get loop(){return built.loop;},
    get time(){return time;},
    get shotIndex(){return lastShotIndex;},
    get playing(){return started&&!finished;},
    /**
     * Start (or restart) from one frame *before* the top, so a page that starts the clock on
     * frame 0 still opens on black. Without this the fade-up would be skipped by exactly one dt.
     */
    start(){time=Math.min(built.seconds,Math.max(0,1/60));started=true;finished=false;return sample(time);},
    /** The exact first frame of the loop: full black, the establishing shot behind it. */
    first(){time=0;started=true;finished=false;return sample(0);},
    restart(){return api.start();},
    /** Play forward by `dt` seconds; hostile numbers are clamped, never jumped. */
    update(dt){
      const step=clamp(finite(dt,0),0,.25);
      if(!started){started=true;finished=false;}
      if(!finished){
        time+=step;
        if(time>=built.seconds){
          if(built.loop)time=0;
          else{time=built.seconds;finished=true;}
        }
      }
      return sample(time);
    },
    /** Park on an exact second (tests, and the 1–5 vista keys). */
    seek(seconds){
      time=seekTime(seconds);started=true;
      finished=!built.loop&&time>=built.seconds;
      return sample(time);
    },
    /** Jump to a vista's hold. `timeOfDay` picks the pass; `seconds` skips into the hold. */
    seekShot(vista,timeOfDay='dusk',seconds=0){
      const target=shots.find(s=>s.vista===clamp(Math.round(finite(vista,0)),0,CINEMATIC_VISTAS.length-1)&&s.timeOfDay===timeOfDay)??shots[0];
      const segment=segments.find(s=>s.kind==='hold'&&s.shot===target.index);
      // A hair inside the hold, so the pose is already the authored one and the veil has lifted.
      const span=segment?segment.t1-segment.t0:CINEMATIC_TIMING.hold;
      return api.seek((segment?segment.t0:0)+Math.min(.05,span*.05)+clamp(finite(seconds,0),0,CINEMATIC_TIMING.hold-.1));
    },
    /** The frame for "now", without advancing. */
    peek(){return sample(time);},
    /** Where the timeline's own beats are, for the on-screen helper and the docs. */
    beats(){
      return segments.filter(s=>s.kind==='hold').map(s=>({shot:s.shot,start:s.t0,end:s.t1,label:s.shotInfo.label,timeOfDay:s.shotInfo.timeOfDay}));
    },
  };
  return api;
}

/**
 * Reads the hidden mode's URL flags. Nothing is invented here: an unreadable value falls
 * back to the documented default rather than throwing, so a typo still films the town.
 *
 *   ?cinematic=1          the whole dusk → night loop
 *   ?cinematic=night      start on the night pass
 *   ?cinematic=market     start at a vista (id or 1-based number)
 *   &vista=3              the same, as its own flag
 *   &pace=1.5             speed multiplier (0.25–3)
 *   &loop=0               play once and hold the last frame
 *   &fade=0               skip the fade up from black
 *   &hud=0                never show the one-line helper
 *   &quality=high         auto | balanced | high | low — the world's own presets
 */
export function readCinematicFlags(search='',{defaultEnabled=false}={}){
  const params=new URLSearchParams(String(search||''));
  const raw=params.get('cinematic');
  const present=raw!==null;
  const off=/^(0|off|false|no)$/i.test(raw||'');
  const enabled=present?!off:defaultEnabled;
  const paceRaw=Number(params.get('pace'));
  const pace=Number.isFinite(paceRaw)&&paceRaw>0?clamp(paceRaw,.25,3):1;
  const loop=!/^(0|false|no)$/i.test(params.get('loop')||'');
  const hud=!/^(0|false|no)$/i.test(params.get('hud')||'');
  const fade=!/^(0|false|no)$/i.test(params.get('fade')||'');
  const qualityRaw=(params.get('quality')||'').toLowerCase();
  const quality=['auto','balanced','high','low'].includes(qualityRaw)?qualityRaw:'auto';
  const startRaw=(params.get('vista')??raw??'').toLowerCase();
  const start={vista:0,timeOfDay:startRaw==='night'?'night':'dusk'};
  if(/^\d{1,3}$/.test(startRaw))start.vista=clamp(Number(startRaw)-1,0,CINEMATIC_VISTAS.length-1);
  else{
    const byId=CINEMATIC_VISTAS.findIndex(v=>v.id===startRaw);
    if(byId>=0)start.vista=byId;
  }
  return {enabled,present,pace,loop,hud,fade,quality,start,raw};
}
