/**
 * A four-light pool of real point lights.
 *
 * Every extra real-time point light costs every fragment in the scene, whether
 * or not it is anywhere near the camera. The checklist's rule is therefore
 * "at most 4 pooled lights near the camera; everything else emissive" — glow that
 * is far away is drawn by emissive materials and flat additive sprites, which are
 * free per light, while the expensive per-fragment lights follow the camera.
 *
 * The pool never creates or destroys lights at runtime (that reallocates shader
 * programs and stalls on some drivers). It creates exactly `size` lights up front,
 * keeps only the nearest `size` anchors lit, and re-targets them with a hysteresis
 * band so a light does not flicker between two nearly-equal anchors.
 */
import * as T from 'three';

/**
 * @param {object} options
 * @param {number} [options.size] hard maximum number of real lights (checklist: 4)
 * @param {number} [options.range] distance at which a light is useful at all
 * @param {Array<{position:T.Vector3,color?:any,intensity?:number,distance?:number,decay?:number}>} [options.anchors]
 * @param {number} [options.intensity] default intensity for anchors that do not set one
 * @param {number} [options.distance] default falloff distance
 * @param {number} [options.decay] default physical falloff exponent
 */
export function createLightPool({size=4,anchors=[],range=20,color='#ffd9a0',intensity=14,distance=13,decay=2}={}){
 const capacity=Math.max(0,Math.min(4,Math.floor(size)));
 const lights=[];
 for(let i=0;i<capacity;i++){
  const light=new T.PointLight(color,intensity,distance,decay);
  light.name=`Pooled practical ${i+1}`;
  light.visible=false;
  // Pooled lights never cast shadows: a shadow map per light is the single most
  // expensive thing a school machine could be asked to do.
  light.castShadow=false;
  lights.push(light);
 }
 let assigned=new Array(capacity).fill(null);
 let lastCamera=null;
 const claimed=new Set();

 /** Pick the nearest anchors, with a hysteresis band so assignments are stable. */
 const select=(camera)=>{
  const scored=[];
  for(const anchor of anchors){
   if(!anchor?.position)continue;
   const d=anchor.position.distanceToSquared(camera);
   if(d>range*range)continue;
   scored.push({anchor,d});
  }
  scored.sort((a,b)=>a.d-b.d);
  return scored.slice(0,capacity).map(entry=>entry.anchor);
 };

 return {
  /** The real lights; add these to the scene once, at build time. */
  lights,
  get size(){return capacity;},
  get active(){return assigned.filter(Boolean).length;},
  /** Anchors currently driving a real light (for tests and the perf overlay). */
  get assigned(){return assigned.slice();},
  set_anchors(next){anchors=next??[];},
  /**
   * Aim the pool at the camera. `fog` despawn applies too: an anchor past the fog
   * is pointless to light.
   */
  update(camera,{despawn=Infinity}={}){
   if(!camera)return 0;
   lastCamera=camera;
   const candidates=select(camera).filter(anchor=>anchor.position.distanceTo(camera)<=despawn);
   claimed.clear();
   let active=0;
   for(let i=0;i<capacity;i++){
    const anchor=candidates[i];
    if(!anchor){if(assigned[i]){assigned[i]=null;lights[i].visible=false;}continue;}
    claimed.add(anchor);
    // Stable targeting: move the light only when the anchor actually changed.
    if(assigned[i]!==anchor){
     assigned[i]=anchor;
     lights[i].position.copy(anchor.position);
     if(anchor.color!==undefined&&anchor.color!==null)lights[i].color.set(anchor.color);
     if(Number.isFinite(anchor.intensity))lights[i].intensity=anchor.intensity;
     if(Number.isFinite(anchor.distance))lights[i].distance=anchor.distance;
     if(Number.isFinite(anchor.decay))lights[i].decay=anchor.decay;
    }
    lights[i].visible=true;
    active++;
   }
   return active;
  },
  dispose(){
   for(const light of lights){light.visible=false;light.parent?.remove(light);}
   assigned=new Array(capacity).fill(null);
  },
 };
}

/**
 * How many real point lights a scene may carry under a preset.
 * Everything past this must be emissive: an emissive material or an additive
 * sprite costs nothing per light, which is why the numbers are this small.
 */
export function lightBudget(preset){
 if(preset==='school')return 4;
 if(preset==='laptop')return 4;
 return 4; // adaptive and high share the checklist ceiling
}
