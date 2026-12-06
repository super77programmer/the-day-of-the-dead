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
   if(object instanceof T.InstancedMesh){if(!object.boundingSphere)object.computeBoundingSphere();}
   else if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
   const local=object instanceof T.InstancedMesh?object.boundingSphere:object.geometry.boundingSphere;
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
 * Frozen neighborhood batches have both matrix flags disabled. The extra
 * School/Laptop bake also produces fixed, world-space replacement meshes.
 * Moving crowd proxies also disable matrixAutoUpdate, but are NOT fixed.
 */
export function isFrozenSector(object){
 return object instanceof T.Mesh&&object.children.length===0&&
  (!object.matrixWorldAutoUpdate||
   (!object.matrixAutoUpdate&&!Array.isArray(object.material)&&
    /^Sector bake(?: \(mapped\))?$/.test(object.material?.name??'')));
}

const optionalBackdrop=/^city-(?:distant-blocks|far-skyline)(?::| baked |$)/;
function isUnlitBackdrop(object){
 const materials=Array.isArray(object.material)?object.material:[object.material];
 return materials.every(m=>!m?.emissive||m.emissive.getHex()===0||m.emissiveIntensity===0);
}
function usesOpaqueFog(object){
 const materials=Array.isArray(object.material)?object.material:[object.material];
 return materials.every(m=>m&&m.fog===true&&!m.transparent&&m.opacity===1&&m.visible!==false&&
  m.onBeforeCompile===T.Material.prototype.onBeforeCompile);
}

/**
 * View mode temporarily masks only already-visible frozen batches. The renderer
 * releases the mask immediately after drawing. Route visibility always wins.
 * Point mode remains available for the standalone geometric budget tests.
 * @param {Array<object>} sectors
 * @param {{despawn?:number,ceiling?:number}} [options]
 */
export function createSectorCuller(sectors,options={}){
 const {despawn=96,ceiling}=options;
 let drawn=sectors.length,hidden=0,capped=0,lastDespawn=despawn,lastCeiling=ceiling;
 let fogNear=0,fogMatchesBackground=false,protectShadows=false;
 const order=[],masked=[],sphere=new T.Sphere(),frustum=new T.Frustum(),viewProjection=new T.Matrix4();
 const mask=object=>{if(object.visible){object.visible=false;masked.push(object);}};
 const restore=()=>{for(const object of masked)object.visible=true;masked.length=0;};
 const authoredVisible=object=>{for(let p=object;p;p=p.parent)if(!p.visible)return false;return true;};
 const result=()=>({drawn,hidden,capped,sectors:sectors.length,overBudget:lastCeiling===undefined?0:Math.max(0,drawn-lastCeiling)});
 const applyView=camera=>{
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const view=camera.matrixWorldInverse.elements;
  const backdropDepth=fogNear+Math.max(0,lastDespawn-fogNear)*.94;
  for(const sector of sectors){
   const object=sector.object;
   if(!authoredVisible(object)||!camera.layers.test(object.layers)||(sector.instanced&&object.count<=0))continue;
   sphere.center.set(sector.x,sector.y,sector.z);sphere.radius=sector.r;
   const depth=-(view[2]*sector.x+view[6]*sector.y+view[10]*sector.z+view[14]);
   if(object.frustumCulled&&!frustum.intersectsSphere(sphere))continue;
   const nearDepth=depth-sector.r;
   const shadow=protectShadows&&object.castShadow;
   const fogged=!shadow&&usesOpaqueFog(object);
   // Three's fog mixes by view-space depth, not radial camera distance.
   // An opaque fog-colored object still silhouettes against a different sky.
   if(fogged&&fogMatchesBackground&&nearDepth>=lastDespawn){mask(object);hidden++;continue;}
   drawn++;
   // Safety wins over the School/Laptop target. Only distant city dressing
   // already almost enveloped in mist is eligible to be trimmed for its cap.
   if(lastCeiling!==undefined&&fogged&&nearDepth>=backdropDepth&&optionalBackdrop.test(sector.name)&&isUnlitBackdrop(object)){
    order.push({sector,distance:nearDepth});
   }
  }
  if(lastCeiling!==undefined&&drawn>lastCeiling){
   order.sort((a,b)=>b.distance-a.distance);
   const count=Math.min(drawn-lastCeiling,order.length);
   for(let i=0;i<count;i++){mask(order[i].sector.object);capped++;}
   drawn-=capped;
  }
  return result();
 };
 const apply=camera=>{
  restore();order.length=0;drawn=hidden=capped=0;
  if(!camera)return result();
  if(camera.isCamera)return applyView(camera);
  if(![camera.x,camera.y,camera.z].every(Number.isFinite))return result();
  for(const sector of sectors){
   if(!authoredVisible(sector.object))continue;
   const near=Math.hypot(sector.x-camera.x,sector.y-camera.y,sector.z-camera.z)-sector.r;
   if(near>lastDespawn){mask(sector.object);hidden++;continue;}
   drawn++;
   if(lastCeiling!==undefined)order.push({sector,distance:near});
  }
  if(lastCeiling!==undefined&&order.length>lastCeiling){
   order.sort((a,b)=>a.distance-b.distance);
   for(let i=lastCeiling;i<order.length;i++){mask(order[i].sector.object);capped++;}
   drawn=lastCeiling;
  }
  return result();
 };
 return {
  /**
   * Use the active scene's actual fog and protect any still-enabled shadows.
   * @param {{despawn?:number,ceiling?:number,fogNear?:number,fogMatchesBackground?:boolean,protectShadows?:boolean}} [options]
   */
  configure({despawn:nextDespawn,ceiling:nextCeiling,fogNear:nextFogNear=0,fogMatchesBackground:matches=false,protectShadows:shadows=false}={}){
   if(Number.isFinite(nextDespawn))lastDespawn=nextDespawn;
   if(Number.isFinite(nextFogNear))fogNear=nextFogNear;
   lastCeiling=nextCeiling;fogMatchesBackground=matches;protectShadows=shadows;
  },
  apply,
  restore,
  get drawn(){return drawn;},
  get hidden(){return hidden;},
  get capped(){return capped;},
  get total(){return sectors.length;},
  showAll(){restore();hidden=capped=0;drawn=sectors.length;},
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
