/**
 * A fixed pool of shadowless point lights. Distant scene details retain their
 * emissive glow; the pool adds nearby illumination without changing the light
 * count seen by Three.js shaders.
 */
import * as T from 'three';

const SWITCH_MARGIN=1; // world metres
const RANGE_FADE=1.25;
const FADE_SECONDS=.16;
const finiteOr=(value,fallback)=>Number.isFinite(value)?value:fallback;
const clamp01=value=>Math.min(1,Math.max(0,value));

/** @typedef {{position:T.Vector3,color?:T.ColorRepresentation,intensity?:number,distance?:number,decay?:number}} LightAnchor */
/** @param {{size?:number,anchors?:LightAnchor[],range?:number,color?:T.ColorRepresentation,intensity?:number,distance?:number,decay?:number}} [options] */
export function createLightPool({size=4,anchors=[],range=20,color='#ffd9a0',intensity=14,distance=13,decay=2}={}){
 const capacity=Math.max(0,Math.min(4,Math.floor(finiteOr(size,4))));
 const lights=[],slots=[];
 for(let i=0;i<capacity;i++){
  const light=new T.PointLight(color,0,distance,decay);
  light.name=`Pooled practical ${i+1}`;
  light.visible=true; // Keep the light resident even while its intensity is zero.
  light.castShadow=false;
  lights.push(light);
  slots.push({current:null,wanted:null,gain:0,peak:0});
 }
 const scores=[],inRange=new Map(),claimed=new Set(),occupied=new Set();
 let warm=false,active=0;
 const release=(slot,light)=>{
  light.intensity=0;
  slot.current=null;
  slot.gain=0;
 };
 const bind=(slot,light,anchor)=>{
  slot.current=anchor;
  light.position.copy(anchor.position); // Only while the light is dark.
  light.color.set(anchor.color??color);
  light.distance=finiteOr(anchor.distance,distance);
  light.decay=finiteOr(anchor.decay,decay);
  slot.peak=finiteOr(anchor.intensity,intensity);
 };

 return {
  lights,
  get size(){return capacity;},
  get active(){return active;},
  get assigned(){return slots.map(slot=>slot.current);},
  set_anchors(next){anchors=next??[];},
  /**
   * Keep previous slots in place until a challenger beats the farthest retained
   * anchor by one metre. Fade down before moving and up at the new position.
   * Omit dt for a deterministic immediate update (e.g. still frames and tests).
   * @param {T.Vector3} camera
   * @param {{despawn?:number,dt?:number}} [options]
   */
  update(camera,{despawn=Infinity,dt}={}){
   if(!camera||capacity===0)return 0;
   const cutoff=Math.max(0,Math.min(range,despawn)),cutoffSquared=cutoff*cutoff;
   scores.length=0;inRange.clear();claimed.clear();occupied.clear();
   for(const anchor of anchors){
    if(!anchor?.position||inRange.has(anchor))continue;
    const d=anchor.position.distanceToSquared(camera);
    if(!Number.isFinite(d)||d>=cutoffSquared)continue;
    scores.push({anchor,d});inRange.set(anchor,d);
   }
   scores.sort((a,b)=>a.d-b.d);
   for(const slot of slots){
    if(!inRange.has(slot.wanted))slot.wanted=null;
    else claimed.add(slot.wanted);
   }
   for(const {anchor,d} of scores){
    if(claimed.has(anchor))continue;
    let slot=slots.find(slot=>!slot.wanted);
    if(!slot){
     let farthest=-1;
     for(const candidate of slots){
      const old=inRange.get(candidate.wanted);
      if(old>farthest){farthest=old;slot=candidate;}
     }
     if(Math.sqrt(d)+SWITCH_MARGIN>=Math.sqrt(farthest))break;
     claimed.delete(slot.wanted);
    }
    slot.wanted=anchor;claimed.add(anchor);
   }

   const immediate=!warm||!Number.isFinite(dt);
   const step=immediate?1:Math.min(.05,Math.max(0,dt))/FADE_SECONDS;
   warm=true;
   // Vacate first, so a handoff between slots never doubles one anchor.
   for(let i=0;i<capacity;i++){
    const slot=slots[i],light=lights[i],anchor=slot.current;
    if(!anchor)continue;
    const d=anchor.position.distanceToSquared(camera);
    if(!Number.isFinite(d)||d>=cutoffSquared){release(slot,light);continue;}
    if(anchor!==slot.wanted){
     slot.gain=Math.max(0,slot.gain-step);
     if(slot.gain<=0){release(slot,light);continue;}
     light.intensity=slot.peak*slot.gain;
    }
    occupied.add(anchor);
   }

   active=0;
   for(let i=0;i<capacity;i++){
    const slot=slots[i],light=lights[i];
    if(!slot.current&&slot.wanted&&!occupied.has(slot.wanted)){
     bind(slot,light,slot.wanted);
     occupied.add(slot.current);
     // At the bind itself the position changes at zero intensity. With a time
     // step, the new light starts rising on the next frame.
     if(!immediate){active++;continue;}
    }
    if(!slot.current)continue;
    active++;
    if(slot.current!==slot.wanted)continue;
    const d=inRange.get(slot.current);
    const desired=clamp01((cutoff-Math.sqrt(d))/RANGE_FADE);
    slot.gain+=Math.max(-step,Math.min(step,desired-slot.gain));
    light.intensity=slot.peak*slot.gain;
   }
   return active;
  },
  dispose(){
   for(let i=0;i<capacity;i++){
    const light=lights[i],slot=slots[i];
    release(slot,light);slot.wanted=null;
    light.visible=false;light.parent?.remove(light);
   }
   active=0;
  },
 };
}

/** The pool is deliberately the same size across all quality presets. */
export function lightBudget(_preset){return 4;}
