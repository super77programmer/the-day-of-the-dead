import {journeyPose} from '../world/journey.mjs';

/**
 * R35 CINEMATIC ARRIVAL — the entrance film that plays before the guided tour.
 *
 * Three shots along the approach road, all north of the guided tour's start so the
 * handoff is a seamless cut into `journeyPose(0)`:
 *
 *   1. "gate"   — a high establishing shot of the calavera town gate (the R34
 *                 archway on the paving seam at z=-1.9) with the town behind it.
 *   2. "bridge" — the camera settles to eye height on the approach and frames the
 *                 flower bridge (the welcome arch at z=-16.15) through the gate opening.
 *   3. "street" — a short glide that lands exactly on the guided tour's first pose,
 *                 revealing Calle de las Flores: the threshold skull, facades and
 *                 papel picado.
 *
 * The path is monotonic southward (z never increases), stays over the open approach
 * road, and every sampled position is verified clear of world colliders in
 * tests/tour2-arrival.test.mjs. Poses are plain data; the director (or the page that
 * hosts the module) applies them to any camera.
 */

export type Tour2Caption={en:string;es:string};

export type ArrivalPose={position:[number,number,number];look:[number,number,number];fov:number};

export type ArrivalShot={
  id:string;
  /** Seconds from arrival start when this shot begins. */
  at:number;
  /** Seconds the move takes; the pose then holds until the next shot or the handoff. */
  span:number;
  caption:Tour2Caption;
  from:ArrivalPose;
  to:ArrivalPose;
};

/** Where the guide character stands during the arrival (roadside, clear of the path). */
export const ARRIVAL_GUIDE_SPOT:[number,number]=[2.45,2.2];

const smooth=(u:number)=>u*u*(3-2*u);

/** The guided tour's exact first pose — the arrival's last frame. */
const handoff=():ArrivalPose=>{
  const pose=journeyPose(0);
  return {position:[...pose.position] as [number,number,number],look:[...pose.target] as [number,number,number],fov:pose.fov};
};

const GATE_LOOK:[number,number,number]=[0,4.8,-1.9];
const GATE_LOOK_LOW:[number,number,number]=[0,4.3,-1.9];
const BRIDGE_LOOK:[number,number,number]=[0,2.4,-16.15];

let shots:ArrivalShot[]|undefined;
function buildShots():ArrivalShot[]{
  if(shots)return shots;
  const end=handoff();
  const gateFrom:ArrivalPose={position:[0,6.4,20.5],look:[...GATE_LOOK],fov:38};
  const gateTo:ArrivalPose={position:[0,3.8,16.6],look:[...GATE_LOOK_LOW],fov:40};
  const bridgeTo:ArrivalPose={position:[.35,2.05,10.4],look:[...BRIDGE_LOOK],fov:47};
  shots=[
    {
      id:'gate',at:0,span:8,
      caption:{en:'The town gate remembers every name carried home.',es:'La puerta del pueblo recuerda cada nombre que vuelve a casa.'},
      from:gateFrom,to:gateTo,
    },
    {
      id:'bridge',at:8,span:7,
      caption:{en:'Petals bridge the road — a path that says welcome.',es:'Los pétalos tienden un puente: un camino de bienvenida.'},
      from:gateTo,to:bridgeTo,
    },
    {
      id:'street',at:15,span:7,
      caption:{en:'Calle de las Flores — where the street fills with light.',es:'Calle de las Flores: la calle se llena de luz.'},
      from:bridgeTo,to:end,
    },
  ];
  return shots;
}

/** Total seconds from start to handoff, including the final settle hold. */
export const ARRIVAL_HOLD=2.5;
export const ARRIVAL_DURATION=22+ARRIVAL_HOLD;

/** Caption fade window at both ends of a shot, in seconds. */
export const CAPTION_FADE=1.1;

export type ArrivalSample={
  position:[number,number,number];
  look:[number,number,number];
  fov:number;
  shot:string;
  /** Current shot caption while it is on screen, else null. */
  caption:Tour2Caption|null;
  /** Caption opacity 0..1 (fade in/out windows). */
  captionAlpha:number;
  /** 0..1 through the whole arrival. */
  progress:number;
  done:boolean;
};

const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const mixPose=(a:ArrivalPose,b:ArrivalPose,u:number):ArrivalPose=>({
  position:[lerp(a.position[0],b.position[0],u),lerp(a.position[1],b.position[1],u),lerp(a.position[2],b.position[2],u)],
  look:[lerp(a.look[0],b.look[0],u),lerp(a.look[1],b.look[1],u),lerp(a.look[2],b.look[2],u)],
  fov:lerp(a.fov,b.fov,u),
});

/**
 * Samples the arrival at `seconds`. Beyond the duration the handoff pose holds and
 * `done` is true, so a host can cut to the guided tour whenever it is ready.
 */
export function sampleArrival(seconds:number):ArrivalSample{
  const list=buildShots(),t=Math.max(0,seconds);
  const last=list[list.length-1],end=last.to;
  if(t>=ARRIVAL_DURATION){
    return {position:[...end.position],look:[...end.look],fov:end.fov,shot:last.id,caption:null,captionAlpha:0,progress:1,done:true};
  }
  let active=list[0];
  for(const shot of list)if(t>=shot.at)active=shot;
  const u=smooth(Math.max(0,Math.min(1,(t-active.at)/active.span)));
  const pose=mixPose(active.from,active.to,u);
  // Caption is visible inside the shot window, fading at both ends.
  const inShot=t>=active.at&&t<active.at+active.span;
  const caption=inShot?active.caption:null;
  let alpha=0;
  if(inShot){
    const local=t-active.at,tail=active.span-local;
    alpha=Math.min(1,local/CAPTION_FADE,tail/CAPTION_FADE);
  }else if(t>=ARRIVAL_DURATION-CAPTION_FADE){
    // Settle hold after the last move: no caption, just the pose.
    alpha=0;
  }
  return {position:pose.position,look:pose.look,fov:pose.fov,shot:active.id,caption,captionAlpha:alpha,progress:t/ARRIVAL_DURATION,done:false};
}

/** Test/inspection helper: the shot plan with the resolved handoff pose. */
export function arrivalShots():readonly ArrivalShot[]{return buildShots();}
