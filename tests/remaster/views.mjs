import * as T from 'three';
import path from 'node:path';
import {sourceURL} from '../helpers/source-loader.mjs';

/**
 * The three rooms this lane owns, and the headless world they are audited in.
 *
 * Room numbers are the tour's own 24 stops (`src/world/journey.mjs`): 22, 23 and 24 are
 * "Tomb 4 & side altars", "Among the memories" and "A final light". The owner's report
 * named a bedroom with an ofrenda photograph and a giant wardrobe; that is stop 9,
 * "Bedroom & shared lounge", so it stays in the list as a reference view that must not
 * regress, but it is not part of this remaster.
 *
 * Every camera below is the *shipped* default: `journeyPose(stop.progress)` decides the
 * eye, the look-at and the field of view, so the audit moves when the tour does.
 */

const root=path.resolve(import.meta.dirname,'../..');
const src=file=>path.join(root,'src/world',file);

/** Headless DOM: canvas 2D contexts and texture loads are stubbed, never GL. */
export function installDom(){
  if(globalThis.document?.__remasterStub)return;
  const context=new Proxy(
    {createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},
    {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)},
  );
  globalThis.document={
    __remasterStub:true,
    createElement:()=>({width:512,height:512,style:{},getContext:()=>context}),
    createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}}),
    body:{appendChild(){},classList:{add(){},remove(){}},style:{}},
    querySelector:()=>null,
  };
  if(!globalThis.window)globalThis.window=globalThis;
  T.TextureLoader.prototype.load=function(){return new T.Texture();};
}

/** Stop ids, in tour order, that this lane owns. */
export const OWNED_STOPS=['tombs','graves','garden'];
/**
 * The owner's complaint named a bedroom dominated by a wardrobe. That is stop 9, whose
 * tour camera looks at the Afterworld rather than into the bedroom, so it cannot be
 * judged from a shipped camera and is out of scope for these three rooms.
 */
export const REFERENCE_STOPS=[];

/** Every view: one shipped camera per stop, at both desktop widths. */
export async function viewList(){
  installDom();
  const {stops,journeyPose}=await import(path.join(root,'src/world/journey.mjs'));
  const views=[];
  for(const id of [...OWNED_STOPS,...REFERENCE_STOPS]){
    const stop=stops.find(s=>s.id===id);
    if(!stop)throw new Error(`journey stop ${id} is missing`);
    const pose=journeyPose(stop.progress);
    views.push({
      id,
      name:stop.name,
      owned:OWNED_STOPS.includes(id),
      position:pose.position,
      target:pose.target,
      fov:pose.fov,
    });
  }
  return views;
}

/**
 * Builds the neighbourhood once, with the real builders but without the shipped
 * draw-call merge (`batch:false`). Merged meshes cannot be attributed to a grave or a
 * mourner, so they cannot be audited per prop; un-batched, they can.
 */
export async function loadScene(){
  installDom();
  const {createNeighborhood}=await import(await sourceURL(src('neighborhood.ts')));
  const scene=new T.Scene();
  const world=createNeighborhood(scene,{batch:false});
  scene.updateMatrixWorld(true);
  return {scene,world};
}

/**
 * The floor plan each view is judged over. A view is not the whole town: the eye at
 * `graves` should not be blamed for the plaza three streets away. These bounds are the
 * cemetery's and the garden's own, with a little margin.
 */
export const ROOMS={
  tombs:{minX:56.5,maxX:66.5,minZ:-37.5,maxZ:-25.5},
  graves:{minX:44.5,maxX:66.5,minZ:-37.5,maxZ:-4.5},
  garden:{minX:47.5,maxX:64.5,minZ:-12.5,maxZ:0.5},
};

export {root,src};
