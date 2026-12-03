/**
 * Sector culling with the fog as the despawn plane.
 *
 * The town is already merged per 32 m cell and material (see the static batching
 * pass in `neighborhood.ts`), so it is ~1 970 static draws, one per sector cell.
 * That is the right shape for instancing but it is still 1 970 submissions if
 * everything is drawn. What actually saves the school machine is *not drawing a
 * sector at all*, and the honest rule for that is the fog: if a sector's geometry
 * is entirely past the distance where fog has gone opaque, it is invisible, so it
 * does not need to be submitted.
 *
 * This module builds that decision table once (sector -> bounding sphere) and
 * answers it per frame with a cheap distance test. It is deliberately
 * conservative: a sector is only dropped when its *near* edge is past the despawn
 * distance, so nothing pops in from a sector that was still partly inside.
 *
 * It also enforces the hard draw ceiling the school preset asks for. When more
 * sectors are visible than the ceiling allows, the farthest ones are dropped
 * first, which degrades by distance rather than by stutter.
 */
import * as T from 'three';

const _sphere=new T.Sphere();
const _v=new T.Vector3();

/**
 * A sector is a top-level static draw. Sectors with no geometry of their own
 * (groups, lights) are not included.
 */
export function collectSectors(root){
 const sectors=[];
 root.updateMatrixWorld(true);
 const visit=object=>{
  const isDraw=object instanceof T.Mesh||object instanceof T.Points||object instanceof T.Line;
  if(isDraw&&object.visible!==false){
   if(!object.geometry)return;
   if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
   const local=object.geometry.boundingSphere;
   if(!local)return;
   // World-space sphere: the batches own baked transforms, so scale is in the matrix.
   _sphere.copy(local).applyMatrix4(object.matrixWorld);
   object.userData.sectorSphere={x:_sphere.center.x,y:_sphere.center.y,z:_sphere.center.z,r:_sphere.radius};
   sectors.push({object,name:object.name||object.type,x:_sphere.center.x,y:_sphere.center.y,z:_sphere.center.z,r:_sphere.radius,instanced:object instanceof T.InstancedMesh});
   return; // a sector is the whole merged mesh; do not descend into children
  }
  for(const child of object.children)visit(child);
 };
 visit(root);
 return sectors;
}

/**
 * Build the per-frame culler.
 *
 * `despawn` is the distance at which fog is fully opaque; `ceiling` is the
 * maximum number of sectors allowed to draw (undefined = no hard cap). Both come
 * from `renderProfile` (`fog.far`, `maxDraws`).
 * @param {Array<object>} sectors from `collectSectors`
 * @param {{despawn?:number,ceiling?:number,fade?:number}} [options]
 */
export function createSectorCuller(sectors,options={}){
 // Destructured in the body: a defaulted destructured signature narrows the type
 // to `{}` for TS callers and drops `ceiling`.
 const {despawn=96,ceiling,fade=8}=options;
 let drawn=sectors.length,hidden=0,capped=0,lastDespawn=despawn,lastCeiling=ceiling;
 const order=[];
 const apply=(camera)=>{
  if(!camera)return {drawn:sectors.length,hidden:0,capped:0};
  const limit=lastCeiling;
  order.length=0;
  let visible=0;
  for(const sector of sectors){
   const dx=sector.x-camera.x,dy=sector.y-camera.y,dz=sector.z-camera.z;
   // Distance to the near edge of the sector, not its centre: a large sector
   // centred far away can still be in front of us.
   const near=Math.sqrt(dx*dx+dy*dy+dz*dz)-sector.r;
   // Fade band: begin dropping a sector once it is entirely past the fog's
   // opaque distance, never sooner, so the despawn is invisible.
   if(near>lastDespawn){
    sector.object.visible=false;hidden++;continue;
   }
   sector.object.visible=true;visible++;
   if(limit!==undefined)order.push({sector,distance:near});
  }
  capped=0;
  if(limit!==undefined&&order.length>limit){
   // Keep the nearest `limit` sectors; drop the rest, farthest first. `order`
   // holds every sector that survived the despawn test, so this is an exact cap.
   order.sort((a,b)=>a.distance-b.distance);
   // `sector` is the census record, not the Object3D: hiding the record would do nothing.
   for(let i=limit;i<order.length;i++){order[i].sector.object.visible=false;capped++;}
   visible=limit;
  }
  drawn=visible;
  return {drawn,hidden,capped,sectors:sectors.length};
 };
 return {
  /** Update the despawn distance / ceiling when the adaptive tier changes. */
  configure({despawn:nextDespawn,ceiling:nextCeiling}={}){
   if(Number.isFinite(nextDespawn))lastDespawn=nextDespawn;
   if(nextCeiling!==lastCeiling)lastCeiling=nextCeiling;
  },
  apply,
  get drawn(){return drawn;},
  get hidden(){return hidden;},
  get capped(){return capped;},
  get total(){return sectors.length;},
  /** Restore every sector (used on dispose and by tests). */
  showAll(){for(const sector of sectors)sector.object.visible=true;hidden=capped=0;drawn=sectors.length;},
 };
}

/**
 * Half-resolution bloom sizing.
 *
 * UnrealBloomPass at the drawing-buffer size is the most expensive full-screen
 * pass on an integrated GPU. Running it at half the pixel dimensions quarters its
 * cost, and because bloom is a blur the difference is not visible in motion.
 * Returns the size to hand the composer's render target.
 */
export function bloomResolution(width,height,halfRes){
 const w=Math.max(1,Math.round(width)),h=Math.max(1,Math.round(height));
 return halfRes?{width:Math.max(1,Math.round(w/2)),height:Math.max(1,Math.round(h/2))}:{width:w,height:h};
}

/**
 * A texture VRAM budget for the build pass.
 *
 * Textures are the one cost that never adapts at runtime: once uploaded, an
 * oversized texture set stays. This wraps a `Texture` factory so a preset can cap
 * the total and report what was kept, dropped or downscaled. It works on the
 * textures a scene already holds (the town generates its own canvases rather than
 * loading KTX2), so the cap is enforced at upload, not at decode.
 */
export function createTextureBudget({maxBytes=256*1048576}={}){
 const seen=new Map();
 let used=0,dropped=0,shrunk=0;
 const keyOf=texture=>texture?.uuid;
 return {
  /** Account for a texture. Returns the bytes charged (0 if the texture is a repeat). */
  charge(texture,{bytes}={}){
   const key=keyOf(texture);
   if(!key)return 0;
   if(seen.has(key))return 0;
   const cost=Number.isFinite(bytes)?bytes:estimateTextureBytes(texture);
   seen.set(key,cost);
   used+=cost;
   return cost;
  },
  /** True when another `cost` bytes would stay inside the budget. */
  allows(cost){return used+cost<=maxBytes;},
  /**
   * Cap an array of textures in priority order (nearest/most important first).
   * Textures past the budget are reported so the caller can drop or downscale
   * them; nothing is silently kept.
   */
  fit(textures,{bytesOf=estimateTextureBytes}={}){
   const keep=[],over=[];
   for(const texture of textures){
    const cost=bytesOf(texture);
    if(this.allows(cost)){keep.push(texture);used+=cost;seen.set(texture.uuid,cost);}
    else{over.push(texture);dropped++;}
   }
   return {keep,over,used,maxBytes};
  },
  /** Shrink a texture by an integer factor; counted so the report is honest. */
  downscale(texture,factor=2){
   if(!texture?.image)return texture;
   texture.image.width=Math.max(1,Math.round(texture.image.width/factor));
   texture.image.height=Math.max(1,Math.round(texture.image.height/factor));
   texture.needsUpdate=true;
   const key=texture.uuid,previous=seen.get(key)??0,next=estimateTextureBytes(texture);
   used+=next-previous;seen.set(key,next);shrunk++;
   return texture;
  },
  reset(){seen.clear();used=dropped=shrunk=0;},
  get used(){return used;},
  get maxBytes(){return maxBytes;},
  get textures(){return seen.size;},
  get dropped(){return dropped;},
  get shrunk(){return shrunk;},
  get ok(){return used<=maxBytes;},
 };
}

/** Bytes a texture costs, assuming RGBA8 with mipmaps (+34%). */
export function estimateTextureBytes(texture){
 const image=texture?.image;
 const width=Number(image?.width)||512,height=Number(image?.height)||512;
 return Math.round(width*height*4*1.34);
}
