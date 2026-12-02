/**
 * Shared helpers for the incoming wave of scene additions (emissives, crowds,
 * particles). Three ideas, all cheap:
 *
 *  1. `instancedBatch` puts many co-planar copies of one geometry/material into
 *     a single draw call while keeping per-instance transforms and colours.
 *  2. `createDistanceTiers` hides whole subtrees beyond a distance, with
 *     hysteresis so a figure crossing the boundary cannot flicker. It works for
 *     any Object3D, not only the articulated figures `crowd-lod.ts` bakes.
 *  3. `createVisibilityPause` is the single place that answers "is this system
 *     allowed to simulate and draw?" — page visibility, pause, reduced motion
 *     and off-screen all flow through it, so a new system cannot forget one.
 */
import * as T from 'three';

const scratchMatrix=new T.Matrix4(),scratchPosition=new T.Vector3(),scratchQuat=new T.Quaternion(),scratchScale=new T.Vector3(),scratchColor=new T.Color();

/**
 * Build one InstancedMesh from `items`, or return null when there is nothing to
 * draw. `items` are `{matrix}` or `{position,quaternion?,scale?,color?}`.
 * The bounding sphere is supplied by the caller because the batch spans the town.
 */
export function instancedBatch(geometry, material, items, {name='Instanced batch', sphere=null, dynamic=false}={}){
 if(!Array.isArray(items)||!items.length)return null;
 const mesh=new T.InstancedMesh(geometry,material,items.length);
 mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=!!sphere;
 if(sphere)mesh.boundingSphere=sphere;
 if(dynamic)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 let colored=false;
 items.forEach((item,i)=>{
  if(item.matrix)scratchMatrix.copy(item.matrix);
  else{
   if(item.position)scratchPosition.copy(item.position);else scratchPosition.set(0,0,0);
   if(item.quaternion)scratchQuat.copy(item.quaternion);else scratchQuat.identity();
   if(item.scale)scratchScale.copy(item.scale);else scratchScale.set(1,1,1);
   scratchMatrix.compose(scratchPosition,scratchQuat,scratchScale);
  }
  mesh.setMatrixAt(i,scratchMatrix);
  if(item.color){mesh.setColorAt(i,scratchColor.set(item.color));colored=true;}
 });
 mesh.instanceMatrix.needsUpdate=true;
 if(colored&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 return mesh;
}

/**
 * Distance tiers for arbitrary subtrees. `tiers` is a list of
 * `{object, distance}` where `distance` is in metres and already multiplied by
 * the quality detail factor by the caller. Objects alternate between detail
 * (`object`, visible near) and proxy (`object.userData.farProxy`, visible far)
 * when a proxy is registered; otherwise they are simply hidden past `distance`.
 */
export const TIER_HYSTERESIS=4;
export function createDistanceTiers(parent){
 const tiers=[];
 const api={
  get count(){return tiers.length;},
  add(object,distance,{proxy=null}={}){
   if(!object||!Number.isFinite(distance)||distance<=0)return api;
   tiers.push({object,proxy,distance,far:false});
   if(proxy)proxy.visible=false;
   return api;
  },
  /** `camera` is a Vector3; `scale` stretches every distance by the quality detail. */
  update(camera,scale=1){
   if(!camera)return;
   for(const t of tiers){
    const near=t.distance*scale;
    const d=t.object.position.distanceToSquared(camera);
    const far=t.far?d>((near-TIER_HYSTERESIS*scale)**2):d>near*near;
    if(far===t.far)continue;
    t.far=far;
    t.object.visible=!far;
    if(t.proxy)t.proxy.visible=far;
   }
  },
  /** Restores every tier to its near representation (pause snapshots, audits). */
  showAll(){for(const t of tiers){t.far=false;t.object.visible=true;if(t.proxy)t.proxy.visible=false;}},
  dispose(){tiers.length=0;},
 };
 return api;
}

/**
 * One visibility/pause gate shared by every animated system. `state()` is read
 * by the frame loop; systems ask `shouldRun()` before advancing time, and
 * `onChange` fires when the answer flips so nothing has to poll.
 */
export function createVisibilityPause({onChange}={}){
 let visible=true,paused=false,motion=true,offscreen=false;
 let running=visible&&!paused&&motion&&!offscreen;
 const recompute=()=>{
  const next=visible&&!paused&&motion&&!offscreen;
  if(next===running)return false;
  running=next;onChange?.(running);return true;
 };
 return {
  get running(){return running;},
  /** Page visibility: hidden tabs stop simulating and drawing immediately. */
  setVisible(value){visible=!!value;return recompute();},
  setPaused(value){paused=!!value;return recompute();},
  /** Reduced motion freezes animation but leaves the scene drawn. */
  setMotion(value){motion=!!value;return recompute();},
  /** Set when the host element leaves the viewport (see observeElement). */
  setOffscreen(value){offscreen=!!value;return recompute();},
  observe(doc,elements,threshold=.01){
   const list=(elements||[]).filter(Boolean);
   if(!doc?.createElement||!list.length||typeof IntersectionObserver!=='function')return {disconnect(){}};
   const observer=new IntersectionObserver(entries=>{for(const entry of entries)this.setOffscreen(!entry.isIntersecting&&entry.intersectionRatio<=threshold);},{threshold:[0,threshold]});
   list.forEach(element=>observer.observe(element));
   return observer;
  },
  dispose(){visible=true;paused=false;motion=true;offscreen=false;running=true;},
 };
}
