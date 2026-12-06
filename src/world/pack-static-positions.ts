import * as T from 'three';

/** Use a uniform mesh transform to decode centimetre-scale assets without a
 * shader override. Refuse batches whose worst-case world error exceeds 0.5 mm. */
export function packStaticPositions(geometry:T.BufferGeometry,maxError=.0005){
  const positions=geometry.getAttribute('position');
  if(!positions?.count||positions.itemSize!==3||!(positions.array instanceof Float32Array))return null;
  geometry.computeBoundingBox();
  const box=geometry.boundingBox!;
  const center=box.getCenter(new T.Vector3());
  const span=box.getSize(new T.Vector3());
  const scale=Math.max(span.x,span.y,span.z)/2;
  if(!Number.isFinite(scale)||scale<=0||Math.sqrt(3)*scale/65534>maxError)return null;
  const packed=new T.Int16BufferAttribute(new Int16Array(positions.count*3),3,true);
  const clamp=(n:number)=>Math.min(1,Math.max(-1,n));
  for(let i=0;i<positions.count;i++){
    packed.setXYZ(i,clamp((positions.getX(i)-center.x)/scale),clamp((positions.getY(i)-center.y)/scale),clamp((positions.getZ(i)-center.z)/scale));
  }
  geometry.setAttribute('position',packed);
  // Previously calculated bounds were in the baked world coordinates.
  geometry.boundingBox=null;geometry.boundingSphere=null;
  return {center,scale};
}

/** WebGL accepts byte-sized element indices when every index fits. */
export function packSmallIndex(geometry:T.BufferGeometry){
  const index=geometry.index;
  if(index?.array instanceof Uint16Array&&geometry.getAttribute('position')?.count<=256){
    geometry.setIndex(new T.Uint8BufferAttribute(new Uint8Array(index.array),1));
  }
}
