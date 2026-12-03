/**
 * LOD with billboards: a distant actor costs one camera-facing quad, not a rig.
 *
 * The town's residents and the Afterlife's figures are articulated: dozens of
 * meshes each, batched per actor. Past a distance their articulation cannot be
 * seen, and the honest replacement is a billboard — one quad, one draw, always
 * facing the camera. This is the cheapest LOD there is and the one the checklist
 * asks for.
 *
 * The swap is hysteretic (switch out and back at different distances) so an actor
 * walking along the threshold does not flip its representation every frame.
 */
import * as T from 'three';

const _toCamera=new T.Vector3();

/**
 * A shared billboard material per anchor set, so many billboards cost one program.
 * Works without a texture (a soft coloured card) so it can be built on any device
 * and never depends on an image that failed to load.
 */
export function billboardMaterial({color='#ffd9a0',opacity=.8}={}){
 const material=new T.SpriteMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false});
 material.name='LOD billboard';
 return material;
}

/**
 * Build a billboard for one actor.
 * The sprite is a child of the actor's group so it inherits position, but it is
 * only *visible* when the actor is beyond the switch distance.
 */
export function createBillboard({height=1.7,width=.8,material}={}){
 const sprite=new T.Sprite(material??billboardMaterial());
 sprite.name='LOD billboard';
 sprite.scale.set(width,height,1);
 sprite.center.set(.5,.5);
 sprite.visible=false;
 return sprite;
}

/**
 * Manage billboard LOD for a set of actors.
 *
 * @param {Array<{root:T.Object3D,billboard:T.Object3D,body?:T.Object3D}>} entries
 *   `root` is the actor group, `billboard` its sprite, `body` the detailed rig to
 *   hide at distance (defaults to every child of `root` except the billboard).
 * @param {object} options
 * @param {number} [options.near] distance inside which the full rig draws
 * @param {number} [options.far] distance beyond which only the billboard draws
 */
export function createBillboardLod(entries,{near=34,far=44,onChange}={}){
 let shown=0,billboarded=0;
 const state=new Map();
 for(const entry of entries){
  const body=entry.body??entry.root.children.filter(child=>child!==entry.billboard);
  state.set(entry,{body,detailed:true});
  shown++;
 }
 const setDetailed=(entry,record,detailed)=>{
  if(record.detailed===detailed)return;
  record.detailed=detailed;
  for(const node of record.body)if(node!==entry.billboard)node.visible=detailed;
  if(entry.billboard)entry.billboard.visible=!detailed;
  if(detailed){shown++;billboarded--;}else{shown--;billboarded++;}
  onChange?.(entry,detailed);
 };
 return {
  update(camera){
   if(!camera)return {showing:shown,billboarded};
   for(const entry of entries){
    const record=state.get(entry);
    _toCamera.copy(entry.root.position??entry.root.getWorldPosition(_toCamera));
    const distance=_toCamera.distanceTo(camera);
    // Hysteresis: go billboard past `far`, come back only inside `near`.
    if(record.detailed&&distance>far)setDetailed(entry,record,false);
    else if(!record.detailed&&distance<near)setDetailed(entry,record,true);
   }
   return {showing:shown,billboarded};
  },
  get showing(){return shown;},
  get billboarded(){return billboarded;},
  showAll(){for(const entry of entries)setDetailed(entry,state.get(entry),true);},
  dispose(){for(const entry of entries){entry.billboard?.material?.dispose?.();entry.billboard?.parent?.remove(entry.billboard);}},
 };
}

/** Distances for a preset; the detail multiplier widens or narrows the band. */
export function billboardDistances(preset,detail=1){
 const base=preset==='school'?{near:22,far:30}:preset==='laptop'?{near:28,far:36}:{near:34,far:44};
 const scale=Math.max(.4,Math.min(1.6,detail));
 return {near:Math.round(base.near*scale),far:Math.round(base.far*scale)};
}
