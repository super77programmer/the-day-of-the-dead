import * as T from 'three';

export const CROWD_PROXY_TARGET_TRIANGLES=1500;
const cache=new WeakMap<T.BufferGeometry,Map<number,T.BufferGeometry>>();
export const proxyTriangles=(g:T.BufferGeometry)=>Math.floor((g.index?.count??g.getAttribute('position').count)/3);

/** Bounded, cached vertex clustering on one original part, never across different colours or materials. */
export function compactCrowdPart(source:T.BufferGeometry,target:number){
  const triangles=proxyTriangles(source);
  if(triangles<=target||triangles<=16)return source;
  const divisions=Math.min(18,Math.max(2,Math.floor(Math.sqrt(target/5))));
  let variants=cache.get(source);
  if(!variants){variants=new Map();cache.set(source,variants);}
  const previous=variants.get(divisions);if(previous)return previous;
  const pos=source.getAttribute('position'),nor=source.getAttribute('normal');
  source.computeBoundingBox();
  const bounds=source.boundingBox!;
  const size=bounds.getSize(new T.Vector3());
  const cell=(v:number,lo:number,span:number)=>span>.00001?Math.min(divisions-1,Math.max(0,Math.floor((v-lo)/span*divisions))):0;
  const positions:number[]=[],normals:number[]=[],counts:number[]=[],out:number[]=[];
  const assigned=new Uint32Array(pos.count),cells=new Map<number,number>();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const key=(cell(x,bounds.min.x,size.x)*divisions+cell(y,bounds.min.y,size.y))*divisions+cell(z,bounds.min.z,size.z);
    let j=cells.get(key);
    if(j===undefined){j=counts.length;cells.set(key,j);counts.push(0);positions.push(0,0,0);normals.push(0,0,0);}
    assigned[i]=j;counts[j]++;
    positions[j*3]+=x;positions[j*3+1]+=y;positions[j*3+2]+=z;
    normals[j*3]+=nor?.getX(i)??0;normals[j*3+1]+=nor?.getY(i)??1;normals[j*3+2]+=nor?.getZ(i)??0;
  }
  const at=(i:number)=>assigned[source.index?.getX(i)??i];
  const emitted=new Set<string>();
  const world=new T.Vector3();
  for(let i=0;i<counts.length;i++){
    for(let j=0;j<3;j++)positions[i*3+j]/=counts[i];
    world.fromArray(normals,i*3).normalize().toArray(normals,i*3);
  }
  for(let i=0;i<triangles*3;i+=3){
    const a=at(i),b=at(i+1),c=at(i+2);
    if(a===b||a===c||b===c)continue;
    // Canonicalize cyclic order, not winding (keep two-sided planar parts intact).
    const key=a<b&&a<c?`${a}:${b}:${c}`:b<c?`${b}:${c}:${a}`:`${c}:${a}:${b}`;
    if(emitted.has(key))continue;
    emitted.add(key);out.push(a,b,c);
  }
  if(out.length<12||out.length>=triangles*3){variants.set(divisions,source);return source;}
  const result=new T.BufferGeometry();
  result.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  result.setIndex(out);
  variants.set(divisions,result);
  return result;
}
