// Shared Afterlife avenue occupancy model.
//
// Two independent ideas of "solid" matter for a petal trail:
//   1. the runtime rule the visitor is actually stopped by (`districtBlocked`, which already
//      inflates every `districtSolids` rectangle by the 0.28 m player margin), and
//   2. the geometry the renderer really draws at petal height, including street lamps, the
//      north balustrade, doorway columns and shop arch jambs that have no collider at all.
// This helper builds the district scene headlessly and rasterises (2) from real triangles, so a
// route planned or tested against it cannot drift from what a visitor would see.
import * as T from 'three';
import {sourceURL} from './source-loader.mjs';
import {districtBlocked} from '../../src/world/afterlife-layout.mjs';

/** Height band a lying petal occupies: centre 82.045..82.065, half-height 0.012. */
export const PETAL_BAND=[82.025,82.085];
/** Anything the renderer draws inside the band that is not a petal, a bloom or a character. */
const SKIP=/pedestrian|neighbor|Marigold petal carpet|Cempasúchil blooms|Sky gondolas/i;

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
function installDomStub(){
 if(globalThis.document)return;
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=function(){return new T.Texture();};
}

/** Build the Afterlife district scene exactly as the app does, and return it with its world. */
export async function buildAfterlifeDistricts(){
 installDomStub();
 const {createPalette}=await import(await sourceURL(new URL('../../src/world/materials.ts',import.meta.url).pathname));
 const {createAfterlifeDistricts}=await import(await sourceURL(new URL('../../src/world/afterlife-districts.ts',import.meta.url).pathname));
 const root=new T.Group();root.name='afterlife districts';
 // The builder takes a disposer hook so the runtime can free what it creates;
 // the tests only read the scene, so identity is the right hook here.
 const own=x=>x;
 const world=createAfterlifeDistricts(root,createPalette(),own);
 root.updateMatrixWorld(true);
 return {root,world};
}

/** Collect the meshes whose triangles can reach the petal band, ignoring petals/blooms/characters. */
export function groundBandMeshes(root){
 const meshes=[];
 (function walk(object){
  if(SKIP.test(object.name||''))return;
  if(object.isMesh&&object.geometry?.getAttribute('position'))meshes.push(object);
  for(const child of object.children)walk(child);
 })(root);
 return meshes;
}

const CORRIDOR={x0:73,x1:99,z0:-159.5,z1:-92.6};

/**
 * Rasterise the avenue corridor at `cell` metres.
 * A cell is occupied when the runtime would stop the visitor there, or when real drawn geometry
 * reaches the petal band there. Returns the grid plus an exact Euclidean clearance field.
 */
export async function avenueOccupancy({cell=0.1,corridor=CORRIDOR,root}={}){
 const scene=root??(await buildAfterlifeDistricts()).root;
 const cols=Math.round((corridor.x1-corridor.x0)/cell)+1,rows=Math.round((corridor.z1-corridor.z0)/cell)+1;
  const occupied=new Uint8Array(cols*rows),source=new Uint8Array(cols*rows);
  const at=(x,z)=>{const c=Math.round((x-corridor.x0)/cell),r=Math.round((corridor.z1-z)/cell);return c<0||r<0||c>=cols||r>=rows?-1:r*cols+c;};
  // 1. the rule the visitor is actually stopped by.
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=corridor.x0+c*cell,z=corridor.z1-r*cell;if(districtBlocked(x,z)){occupied[r*cols+c]=1;source[r*cols+c]=1;}}
 // 2. the geometry the renderer really draws at petal height.
 const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),box=new T.Box3();
 let triangles=0,bandTriangles=0;
 for(const mesh of groundBandMeshes(scene)){
  const geometry=mesh.geometry,position=geometry.getAttribute('position'),index=geometry.getIndex();
  box.setFromObject(mesh);
  if(box.max.y<PETAL_BAND[0]||box.min.y>PETAL_BAND[1])continue;
  const count=index?index.count:position.count,instances=mesh.isInstancedMesh?mesh.count:1,im=new T.Matrix4();
  for(let instance=0;instance<instances;instance++){
   if(mesh.isInstancedMesh)mesh.getMatrixAt(instance,im);else im.identity();
   const matrix=mesh.matrixWorld.clone().multiply(im);
   for(let i=0;i<count;i+=3){
    const ia=index?index.getX(i):i,ib=index?index.getX(i+1):i+1,ic=index?index.getX(i+2):i+2;
    va.fromBufferAttribute(position,ia).applyMatrix4(matrix);
    vb.fromBufferAttribute(position,ib).applyMatrix4(matrix);
    vc.fromBufferAttribute(position,ic).applyMatrix4(matrix);
    triangles++;
    const minY=Math.min(va.y,vb.y,vc.y),maxY=Math.max(va.y,vb.y,vc.y);
    if(maxY<PETAL_BAND[0]||minY>PETAL_BAND[1])continue;
    bandTriangles++;
    markTriangle(occupied,cols,rows,corridor,cell,va,vb,vc);
   }
  }
 }
 for(let i=0;i<occupied.length;i++)if(occupied[i]&&!source[i])source[i]=2;
 // 3. a closed solid (a column base, a planter, a lamp post) rasterises as an outline only, so fill
 //    whatever the avenue cannot reach: 4-connected flood fill from the middle of the avenue.
 // The seed only has to be *somewhere* the avenue genuinely reaches, so rather
 // than pinning a coordinate that new dressing can invalidate (a memory-scroll
 // archive now stands where the old seed sat), start from the centre of the
 // largest 4-connected open region. That is the open street by construction.
 const seen=new Uint8Array(cols*rows);
 let seed=-1,best=0;
 for(let start=0;start<occupied.length;start++){
  if(occupied[start]||seen[start])continue;
  const queue=[start];seen[start]=1;
  let size=0,candidate=-1;
  while(queue.length){
   const i=queue.pop();size++;
   const r=Math.floor(i/cols),c=i%cols;
   // Prefer a cell near the avenue centre so the walk starts where a visitor would.
   if(candidate<0||Math.abs(c-cols/2)+Math.abs(r-rows/2)<Math.abs(candidate%cols-cols/2)+Math.abs(Math.floor(candidate/cols)-rows/2))candidate=i;
   for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const rr=r+dr,cc=c+dc;if(rr<0||cc<0||rr>=rows||cc>=cols)continue;
    const j=rr*cols+cc;if(seen[j]||occupied[j])continue;seen[j]=1;queue.push(j);
   }
  }
  if(size>best){best=size;seed=candidate;}
 }
 if(seed<0||occupied[seed])throw new Error('no open street region to seed the flood fill from');
 const reached=new Uint8Array(cols*rows),stack=[seed];reached[seed]=1;let filled=0;
 while(stack.length){
  const i=stack.pop(),r=Math.floor(i/cols),c=i%cols;
  for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const rr=r+dr,cc=c+dc;if(rr<0||cc<0||rr>=rows||cc>=cols)continue;
   const j=rr*cols+cc;if(reached[j]||occupied[j])continue;reached[j]=1;stack.push(j);
  }
 }
 for(let i=0;i<occupied.length;i++)if(!reached[i]&&!occupied[i]){occupied[i]=1;source[i]=4;filled++;}
 return {cell,corridor,cols,rows,occupied,source,clearance:distanceTransform(occupied,cols,rows,cell),triangles,bandTriangles,filled,
  indexAt:(x,z)=>at(x,z),
  x:(i)=>corridor.x0+(i%cols)*cell,z:(i)=>corridor.z1-Math.floor(i/cols)*cell,
  inside:(x,z)=>at(x,z)>=0,
  isOccupied:(x,z)=>{const i=at(x,z);return i<0?true:occupied[i]===1;}};
}

/** Conservative-but-tight rasterisation of one triangle's horizontal footprint. */
function markTriangle(occupied,cols,rows,corridor,cell,a,b,c){
 const minX=Math.min(a.x,b.x,c.x),maxX=Math.max(a.x,b.x,c.x);
 const minZ=Math.min(a.z,b.z,c.z),maxZ=Math.max(a.z,b.z,c.z);
 const c0=Math.max(0,Math.floor((minX-corridor.x0)/cell)),c1=Math.min(cols-1,Math.ceil((maxX-corridor.x0)/cell));
 const r0=Math.max(0,Math.floor((corridor.z1-maxZ)/cell)),r1=Math.min(rows-1,Math.ceil((corridor.z1-minZ)/cell));
 if(c1<c0||r1<r0)return;
 const area=(maxX-minX)*(maxZ-minZ);
 const v0x=b.x-a.x,v0z=b.z-a.z,v1x=c.x-a.x,v1z=c.z-a.z,den=v0x*v1z-v0z*v1x;
 const inside=(x,z)=>{if(Math.abs(den)<1e-12)return true;const px=x-a.x,pz=z-a.z;const u=(px*v1z-pz*v1x)/den,v=(v0x*pz-v0z*px)/den;return u>=-0.05&&v>=-0.05&&u+v<=1.05;};
 if(area<=cell*cell*4){for(let r=r0;r<=r1;r++)for(let cc=c0;cc<=c1;cc++)occupied[r*cols+cc]=1;return;}
 const step=Math.max(cell/2,0.02);
 for(let r=r0;r<=r1;r++)for(let cc=c0;cc<=c1;cc++){
  const x=corridor.x0+cc*cell,z=corridor.z1-r*cell;
  if(occupied[r*cols+cc])continue;
  for(let sx=-cell/2;sx<=cell/2;sx+=step)for(let sz=-cell/2;sz<=cell/2;sz+=step){if(inside(x+sx,z+sz)){occupied[r*cols+cc]=1;sx=cell;sz=cell;break;}}
 }
}

/** Exact separable Euclidean distance transform (Felzenszwalb & Huttenlocher), in metres. */
export function distanceTransform(occupied,cols,rows,cell){
 const INF=1e10,size=Math.max(cols,rows);
 const f=new Float64Array(cols*rows);
 for(let i=0;i<f.length;i++)f[i]=occupied[i]?0:INF;
 const d=new Float64Array(size),v=new Int32Array(size+1),zz=new Float64Array(size+2);
 const edt1=(n,stride,offset)=>{
  for(let q=0;q<n;q++)d[q]=f[offset+q*stride];
  let k=0;v[0]=0;zz[0]=-INF;zz[1]=INF;
  for(let q=1;q<n;q++){
   let s=((d[q]+q*q)-(d[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
   while(s<=zz[k]){k--;s=((d[q]+q*q)-(d[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);}
   k++;v[k]=q;zz[k]=s;zz[k+1]=INF;
  }
  let q2=0;
  for(let q=0;q<n;q++){while(zz[q2+1]<q)q2++;const dq=q-v[q2];f[offset+q*stride]=dq*dq+d[v[q2]];}
 };
 for(let y=0;y<rows;y++)edt1(cols,1,y*cols);
 for(let x=0;x<cols;x++)edt1(rows,cols,x);
 const out=new Float32Array(cols*rows);
 for(let i=0;i<out.length;i++)out[i]=Math.sqrt(f[i])*cell;
 return out;
}

/** Clearance in metres from the combined occupancy field, sampled bilinearly-free (nearest cell). */
export function makeClearance(field){
 const {cell,corridor,cols,rows,clearance}=field;
 return (x,z)=>{
  const c=Math.round((x-corridor.x0)/cell),r=Math.round((corridor.z1-z)/cell);
  if(c<0||r<0||c>=cols||r>=rows)return 0;
  return clearance[r*cols+c];
 };
}
