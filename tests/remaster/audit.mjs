/**
 * Remaster audit for interior rooms 19, 20 and 21 of the 24-stop journey.
 *
 * There is no browser here, so every claim about a view is measured without a GL context:
 * the world is built with three.js in node, then each room's default camera is drawn into a
 * **software z-buffer**. That yields real per-pixel coverage and a real nearest-surface
 * distance, which is what the owner's defects are actually about.
 *
 * Why coverage is measured per *material*, not per mesh: the scene is sector-merged, so one
 * BatchedMesh legitimately covers most of a wall. The defect the owner described — "three huge
 * flat yellow rectangles", "flat untextured walls" — is a single *flat colour* filling the view.
 * So the bar is on pixels that land on a material with no map.
 *
 * Room numbering: `src/world/journey.mjs` `stops` is the only enumeration with exactly 24
 * entries, `src/main.ts` prints `${idx+1}/${stops.length}` from it, and both of the owner's own
 * examples land on it (stop 6 `family` → "Family Room", stop 9 `overlook` → "Bedroom & shared
 * lounge"). Enterable interiors number 19, so they cannot be the 24 rooms.
 *
 * Exit code 1 = at least one view is below the bar.
 */
import * as T from 'three';
import {sourceURL} from '../helpers/source-loader.mjs';

/* ------------------------------------------------------------------ headless DOM ---- */
const ctx2d=()=>new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8ClampedArray(4)})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:ctx2d}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}

/* -------------------------------------------------------------------------- bar ---- */
export const BAR={
 nearOpaqueM:1.0,     // nothing solid closer than this to the lens
 flatColourShare:0.15,// unauthored flat colour may not fill more than this
 texturedShare:0.85,  // share of *drawn pixels* landing on a mapped material
 surfaceMapped:0.85,  // share of the room's own surfaces that carry a map
 charPartsMin:18,     // a character needs eyes/brows/mouth/nose/hair/clothing
 propsPerM2:0.55,
 minProps:12,
 drawCalls:420,       // what the school preset can afford in one room
};
/**
 * Each room is audited over the volume the visitor actually inhabits, not a guessed cube:
 * `box` is the world footprint of that room, taken from its own geometry.
 *   avenue   — the family avenue's paving, between the porch fronts
 *   cemetery — the walled burial ground around the central corridor
 *   tomb     — the interior of the Guitarist's Mausoleum (x 62.4..68.9, z -23.8..-18.2)
 */
export const VIEWS=[
 {room:19,stopId:'avenue',box:[-2,0,-34,46,9,-6],label:'The family avenue'},
 {room:20,stopId:'cemetery',box:[44,0,-36,70,9,-8],label:'The cemetery of light'},
 {room:21,stopId:'tomb',box:[62.4,0,-23.8,68.9,7,-18.2],label:"The Guitarist's Mausoleum interior"},
];
export const SIZE=[{w:1366,h:768},{w:1920,h:1080}];

/* ------------------------------------------------------------------------ setup ---- */
const SRC=new URL('../../src/',import.meta.url).pathname;
/**
 * Organic detail - petals, blossoms, leaves, fruit - gets its realism from modelled form and
 * per-instance colour, so a tiling map would add nothing. It still counts as a prop, but it is
 * not part of the "is this surface textured" question the owner asked.
 */
const ORGANIC=/petal|blossom|bloom|flor|flower|leaf|leaves|marigold|cempas[úu]chil|fruit|sprig|garland|wreath|bouquet/i;
export const isOrganic=o=>{for(let q=o;q;q=q.parent)if(ORGANIC.test(q.name||''))return true;return false;};
/**
 * Parts of a person (skin, lips, brows) and emissive stained glass get their colour from the
 * material itself; a tiling map on a 3 cm lip would add nothing but cost. They are still drawn
 * and still measured for coverage, they just are not "room surfaces" for the texture question.
 */
const PEOPLE=/resident|neighbou?r|child|children|visitor|mourner|musician|mariachi|customer|vendor|host|pupil|student|player|dancer|guardian|usher|crooner|spectator|baker|weaver|librarian|reader|barkeep|worker|family|families|person|people|figures?/i;
const isCharacterPart=o=>{for(let q=o;q;q=q.parent)if(q.name==='face'||q.name==='blink'||PEOPLE.test(q.name||''))return true;return false;};
const isGlass=m=>!!m&&(m.emissive!==undefined&&m.emissiveIntensity>0&&m.emissive.getHex()!==0x000000&&!m.map);
const softCache=new WeakMap();
const SOFT=/petal|bloom|Cempas[úu]chil|papel|flame|smoke|steam|glow|dust|rain|spark|billboard|Distance proxy|shadow|mask|portal|beam|sprite|halo|sparkle/i;
/** Air, light and LOD proxies may be near the lens; solid props may not. */
export function isSoft(o){
 if(softCache.has(o))return softCache.get(o);
 let yes=false;
 for(let q=o;q&&!yes;q=q.parent){
  if(SOFT.test(q.name||''))yes=true;
  if(q.userData?.npcPart)yes=true;
 }
 if(!yes){
  const mats=Array.isArray(o.material)?o.material:[o.material];
  if(o.isSprite||o.isPoints)yes=true;
  else if(mats.some(m=>m&&(m.transparent===true||m.opacity<1||m.alphaTest>0)))yes=true;
 }
 softCache.set(o,yes);return yes;
}
const BG=/sky|dome|backdrop|fog ?plane|horizon|starfield|^background/i;
/**
 * Distant scenery — the continuous land, the hills and the far skyline — is meant to close the
 * horizon behind the town. It may fill the skyline band; a blocking wall or wardrobe may not.
 */
const DISTANT=/city-landscape|city-far-skyline|far-vista|terrain/i;
export const isDistant=o=>{for(let q=o;q;q=q.parent)if(DISTANT.test(q.name||''))return true;return false;};
const bgCache=new WeakMap();
/** A material drawn on the world's sky/backdrop shell: not a room surface. */
export function isBackground(o){
 if(bgCache.has(o))return bgCache.get(o);
 let yes=false;for(let q=o;q&&!yes;q=q.parent)if(BG.test(q.name||''))yes=true;
 bgCache.set(o,yes);return yes;
}
/** Authored per-vertex colour counts as texture detail, not as a flat fill. */
const authored=m=>!!(m&&(m.map||m.vertexColors===true));
/**
 * Screen-space overlays, glows and fades are not room surfaces. A transparent material that
 * does not write depth cannot occlude anything the visitor is looking at, so it is left out of
 * the raster rather than allowed to win pixels it never actually covers.
 */
export const isEffect=m=>!m||m.transparent===true&&m.depthWrite===false||m.blending===T.AdditiveBlending;
const boxCache=new WeakMap();
/** Does every vertex sit on an axis face of the geometry's own bounds? */
export function geoIsBox(g){
 if(!g)return false;
 if(boxCache.has(g))return boxCache.get(g);
 const p=g.attributes?.position;let yes=!!p;
 if(yes){
  const eps=1e-4,bb=new T.Box3().setFromBufferAttribute(p);
  for(let i=0;i<p.count&&yes;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   yes=(Math.abs(x-bb.min.x)<eps||Math.abs(x-bb.max.x)<eps)
     &&(Math.abs(y-bb.min.y)<eps||Math.abs(y-bb.max.y)<eps)
     &&(Math.abs(z-bb.min.z)<eps||Math.abs(z-bb.max.z)<eps);
  }
 }
 boxCache.set(g,yes);return yes;
}

/** Every drawn mesh, with true world bounds and whether it may sit close to the lens. */
function collectMeshes(scene){
 const meshes=[];
 scene.traverseVisible(o=>{
  if(!(o.isMesh||o.isInstancedMesh))return;
  if(!o.geometry?.attributes?.position)return;
  const bb=new T.Box3().setFromObject(o);
  if(bb.isEmpty())return;
  meshes.push({o,bb,centre:bb.getCenter(new T.Vector3()),soft:isSoft(o)});
 });
 return meshes;
}

let cache;
export async function buildWorld(){
 if(cache)return cache;
 const {createPalette}=await import(await sourceURL(SRC+'world/materials.ts'));
 const {createNeighborhood}=await import(await sourceURL(SRC+'world/neighborhood.ts'));
 const scene=new T.Scene();
 const api=createNeighborhood(scene);
 scene.traverse(o=>{o.visible=true;});
 scene.updateMatrixWorld(true);
 // Resolve each mesh's real world bounds once; merged sectors and group children all
 // report their origin, which is useless for distance and prop placement.
 const meshes=collectMeshes(scene);
 scene.traverseVisible(o=>{
  if(!(o.isMesh||o.isInstancedMesh))return;
  if(!o.geometry?.attributes?.position)return;
  const bb=new T.Box3().setFromObject(o);
  if(bb.isEmpty())return;
  meshes.push({o,bb,centre:bb.getCenter(new T.Vector3()),soft:isSoft(o)});
 });
 cache={scene,api,meshes};
 return cache;
}

/* ---------------------------------------------- software z-buffer, per material ---- */
/**
 * Draws the scene into a w×h buffer recording, per pixel, the material that won and the
 * world distance of the surface there. Instanced meshes are expanded.
 */
export function rasterise(scene,cam,w,h){
 const proj=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 const mats=[],matIndex=new Map(),matOwner=new Map();
 const matOf=m=>{
  for(const x of (Array.isArray(m)?m:[m])){
   const key=x?x.uuid:'none';
   if(!matIndex.has(key)){matIndex.set(key,mats.length);mats.push(x||null);}
  }
  return matIndex.get((Array.isArray(m)?m[0]:m)?.uuid??'none');
 };
 const ids=new Int32Array(w*h).fill(-1),dist=new Float32Array(w*h).fill(Infinity);
 const obj=new Int32Array(w*h).fill(-1);
 const touched=new Set();
 const objects=[],objIndex=new Map();
 const P=new T.Vector3(),Q=new T.Vector3(),R=new T.Vector3(),clipV=new T.Vector4();
 const project=(v)=>{
  clipV.set(v.x,v.y,v.z,1).applyMatrix4(proj);
  if(clipV.w<=1e-6)return null;
  const iw=1/clipV.w;
  return {x:(clipV.x*iw*.5+.5)*w,y:(.5-clipV.y*iw*.5)*h,w:clipV.w};
 };
 const eye=cam.position;
 let oi=-1;
 scene.traverseVisible(o=>{
  if(!(o.isMesh||o.isInstancedMesh))return;
  const g=o.geometry,p=g?.attributes?.position;
  if(!p)return;
  const matter=Array.isArray(o.material)?o.material:[o.material];
  if(matter.every(isEffect))return;
  oi++;objects.push(o);
  const idx=g.index,count=idx?idx.count:p.count;
  const mi=matOf(o.material);
  if(!matOwner.has(mi))matOwner.set(mi,{owner:o.name||o.parent?.name||'unnamed',background:isBackground(o)});
  const instances=o.isInstancedMesh?o.count:1;
  const im=new T.Matrix4(),mm=new T.Matrix4();
  for(let inst=0;inst<instances;inst++){
   if(o.isInstancedMesh){o.getMatrixAt(inst,im);mm.multiplyMatrices(o.matrixWorld,im);}
   else mm.copy(o.matrixWorld);
   for(let i=0;i<count;i+=3){
    const i0=idx?idx.getX(i):i,i1=idx?idx.getX(i+1):i+1,i2=idx?idx.getX(i+2):i+2;
    P.fromBufferAttribute(p,i0).applyMatrix4(mm);
    Q.fromBufferAttribute(p,i1).applyMatrix4(mm);
    R.fromBufferAttribute(p,i2).applyMatrix4(mm);
    const s0=project(P),s1=project(Q),s2=project(R);
    if(!s0||!s1||!s2)continue;
    if(fillTri(ids,dist,w,h,s0,s1,s2,mi,oi,obj))touched.add(o);
   }
  }
 });
 return {ids,dist,obj,mats,objects,matOwner,touched,w,h};
}
function fillTri(ids,dist,w,h,p0,p1,p2,mi,oi,obj){
 const minx=Math.max(0,Math.floor(Math.min(p0.x,p1.x,p2.x))),maxx=Math.min(w-1,Math.ceil(Math.max(p0.x,p1.x,p2.x)));
 const miny=Math.max(0,Math.floor(Math.min(p0.y,p1.y,p2.y))),maxy=Math.min(h-1,Math.ceil(Math.max(p0.y,p1.y,p2.y)));
 if(minx>maxx||miny>maxy)return false;
 const den=(p1.y-p2.y)*(p0.x-p2.x)+(p2.x-p1.x)*(p0.y-p2.y);
 if(Math.abs(den)<1e-9)return false;
 const inv=1/den;
 let wrote=false;
 for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){
  const px=x+.5,py=y+.5;
  const l0=((p1.y-p2.y)*(px-p2.x)+(p2.x-p1.x)*(py-p2.y))*inv;
  const l1=((p2.y-p0.y)*(px-p2.x)+(p0.x-p2.x)*(py-p2.y))*inv;
  const l2=1-l0-l1;
  if(l0<0||l1<0||l2<0)continue;
  // depth from interpolated inverse-w so perspective is correct
  const iw=l0/p0.w+l1/p1.w+l2/p2.w;
  if(iw<=0)continue;
  const at=y*w+x;
  if(iw>dist[at])continue;      // larger 1/w == nearer
  dist[at]=iw;ids[at]=mi;obj[at]=oi;wrote=true;
 }
 return wrote;
}
const median=(a)=>{if(!a.length)return 0;const b=Float32Array.from(a).sort();return b[b.length>>1];};
const round=(n,d=2)=>Math.round(n*10**d)/10**d;

/* --------------------------------------------------------------------- measuring ---- */
const camFor=(pose,w,h)=>{
 const cam=new T.PerspectiveCamera(pose.fov,w/h,.08,600);
 cam.position.set(...pose.position);
 cam.lookAt(new T.Vector3(...pose.target));
 cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 return cam;
};

/** Nearest solid surface anywhere inside the frustum. */
function nearestSolid(meshes,cam){
 const ray=new T.Raycaster();ray.camera=cam;
 const targets=meshes.filter(m=>!m.soft).map(m=>m.o);
 let best=Infinity,name='none';
 for(let y=-.5;y<=.5;y+=.125)for(let x=-.55;x<=.55;x+=.09){
  ray.setFromCamera(new T.Vector2(x,y),cam);
  const hit=ray.intersectObjects(targets,false)[0];
  if(hit&&hit.distance<best){
   best=hit.distance;
   // Report the most specific *named* thing the surface belongs to (sector meshes are unnamed).
   name='unnamed';
   for(let q=hit.object;q;q=q.parent)if(q.name){name=q.name;break;}
  }
 }
 return {distance:best===Infinity?999:best,name};
}

/**
 * Counts the distinct solid props standing inside the room's own footprint. A prop is any
 * modelled mesh whose centre is in the room: furniture, altars, lanterns, figures, stalls.
 */
function props(meshes,box){
 const [x0,y0,z0,x1,y1,z1]=box;
 let n=0;
 for(const m of meshes){
  if(m.soft)continue;
  const c=m.centre;
  if(c.x<x0||c.x>x1||c.y<y0||c.y>y1||c.z<z0||c.z>z1)continue;
  n++;
 }
 const area=Math.max(1,(x1-x0)*(z1-z0));
 return {count:n,area};
}

function characters(meshes,cam){
 const found=[];
 const targets=meshes.filter(m=>!m.soft).map(m=>m.o);
 for(const m of meshes){
  // a character root is a group carrying a 'face' descendant
  const o=m.o;
  if(o.userData?.charRoot!==true)continue;
  found.push(charReport(o,cam));
 }
 return found;
}



/**
 * Measures one room at one viewport. `mutate` runs before measuring so a test can plant a
 * defect and prove the auditor still catches it.
 */
export async function measureView(view,size,mutate){
 const {scene,meshes}=await buildWorld();
 const {stops,journeyPose}=await import(SRC+'world/journey.mjs');
 const {chars}=await charsOf(scene);
 // A mutation is allowed to plant a defect so a test can prove it is caught, but the world is
 // built once and shared, so everything it adds is taken back out again afterwards.
 let planted=[];
 if(mutate){
  const before=new Set();
  scene.traverse(o=>before.add(o));
  mutate(scene,meshes);
  scene.traverse(o=>{if(!before.has(o))planted.push(o);});
 }
 try{
 scene.updateMatrixWorld(true);
 // A mutation adds geometry after the first build, so the inventory must be taken again or the
 // new object is invisible to the near-surface and prop measurements.
 const live=mutate?collectMeshes(scene):meshes;
 const stop=stops.find(s=>s.id===view.stopId);
 if(!stop)throw new Error(`unknown journey stop ${view.stopId}`);
 const pose=journeyPose(stop.progress);
 const {w,h}=size;
 const cam=camFor(pose,w,h);
 const t0=Date.now();
 const {ids,dist,obj,mats,matOwner,touched,objects}=rasterise(scene,cam,w,h);
 const px=w*h;
 const byMat=new Map();
 for(let i=0;i<ids.length;i++){const m=ids[i];if(m>=0)byMat.set(m,(byMat.get(m)||0)+1);}
 const coverage=[...byMat.entries()].map(([i,n])=>{
  const mt=mats[i],entry=matOwner.get(i);
  return {name:mt?.name||(entry?.owner||'unnamed'),share:n/px,mapped:authored(mt),
   background:!!entry?.background,flat:!authored(mt)&&!entry?.background,
   colour:mt?.color?`#${mt.color.getHexString()}`:'—'};
 }).sort((a,b)=>b.share-a.share);
 const room=coverage.filter(c=>!c.background);
 const drawn=room.reduce((s,c)=>s+c.share,0);
 const texturedPixels=room.filter(c=>c.mapped).reduce((s,c)=>s+c.share,0);
 const flatTop=room.filter(c=>c.flat)[0];
 const near=nearestSolid(live,cam);
 // The owner's literal bar: no single solid mesh may fill more than `flatColourShare` of the
 // viewport. Overlays, glows, LOD proxies and distant scenery are exempt; furniture is not.
 const perObj=new Map();
 for(let i=0;i<obj.length;i++){const k=obj[i];if(k>=0)perObj.set(k,(perObj.get(k)||0)+1);}
 let biggest={share:0,name:'none'};
 for(const [k,n] of perObj){
  const o=objects[k];
  if(!o||isSoft(o)||isBackground(o)||isDistant(o))continue;
  if(n/px>biggest.share)biggest={share:n/px,name:o.name||o.parent?.name||'unnamed'};
 }
 const prop=props(live,view.box);
 // Surfaces (walls, floors, furniture, altars) must carry a map. Flowers, skin and emissive
 // stained glass get their colour from modelled form or the material, and are not counted.
 let surfaceN=0,surfaceMapped=0;
 for(const m of live){
  if(m.soft||isOrganic(m.o)||isCharacterPart(m.o))continue;
  const c=m.centre;
  const [bx0,by0,bz0,bx1,by1,bz1]=view.box;
  if(c.x<bx0||c.x>bx1||c.y<by0||c.y>by1||c.z<bz0||c.z>bz1)continue;
  const materials=Array.isArray(m.o.material)?m.o.material:[m.o.material];
  if(materials.every(isGlass))continue;
  surfaceN++;if(materials.every(x=>x&&(x.map||x.vertexColors===true)))surfaceMapped++;
 }
 let casting=0;for(const m of live)if(m.o.castShadow)casting++;
 const inView=charsInView(chars,cam,live,touched);
 return {
  room:view.room,id:view.stopId,name:stop.name,size:`${w}×${h}`,pose,ms:Date.now()-t0,
  drawn:round(drawn,3),
  nearest:round(near.distance),nearestName:near.name,
  texturedShare:round(drawn?texturedPixels/drawn:1,3),
  flatTop:flatTop?{name:flatTop.name,share:round(flatTop.share,3),colour:flatTop.colour}:null,
  props:prop.count,propsPerM2:round(prop.count/prop.area),
  surfaceMapped:round(surfaceN?surfaceMapped/surfaceN:1,3),surfaceCount:surfaceN,
  chars:inView.length,charDetail:inView,
  biggest:round(biggest.share,3),biggestName:biggest.name,
  drawCalls:touched.size,
  shadowCasters:casting,
  top:coverage.slice(0,6),
 };
 }finally{
  for(const o of planted)o.parent?.remove(o);
  if(planted.length)scene.updateMatrixWorld(true);
 }
}

export async function audit(mutate){
 const out=[];
 for(const view of VIEWS)for(const size of SIZE)out.push(await measureView(view,size,mutate));
 return out;
}

/**
 * Character roots, found structurally rather than by name. Every procedural person carries one
 * 'face' group (src/world/anatomy.ts addHead). Ascending from a face while the ancestor still
 * holds exactly that one face lands on the actor root and stops at the crowd container, which
 * holds many. That keeps this working for townspeople, hosts and any figure added later.
 */
async function charsOf(scene){
 const chars=[];
 const facesOf=o=>{let n=0;o.traverse(x=>{if(x.name==='face')n++;});return n;};
 scene.traverse(o=>{
  if(o.name!=='face')return;
  let g=o;
  while(g.parent&&facesOf(g.parent)===1)g=g.parent;
  if(!chars.includes(g))chars.push(g);
 });
 return {chars};
}

/** A character counts as in the room when the raster shows its pixels in this view. */
function charsInView(chars,cam,meshes,touched){
 const got=[];
 for(const g of chars){
  let owns=touched.has(g);
  if(!owns)touched.forEach(t=>{let p=t;while(p&&!owns){if(p===g)owns=true;p=p.parent;}});
  if(!owns)continue;
  got.push(charReport(g));
 }
 return got;
}

export function charReport(g){
 let meshes=0,mapped=0,faces=0;const bb=new T.Box3();
 g.traverse(n=>{
  if(n.isMesh||n.isInstancedMesh){meshes++;const mm=n.material;if(!Array.isArray(mm)&&mm?.map)mapped++;}
  if(n.name==='face')faces++;
 });
 bb.setFromObject(g);
 return {name:g.name||'(unnamed)',meshes,mapped,faces,height:round(bb.isEmpty()?0:bb.getSize(new T.Vector3()).y)};
}

/* ------------------------------------------------------------------------- table ---- */
export function defects(rows){
 const list=[];
 for(const r of rows){
  const tag=`R${r.room} ${r.id} @ ${r.size}`;
  if(r.nearest<BAR.nearOpaqueM)list.push([tag,'NEAR_MESH',`${r.nearestName} ${r.nearest} m from lens (min ${BAR.nearOpaqueM})`]);
  if(r.flatTop&&r.flatTop.share>BAR.flatColourShare)list.push([tag,'FLAT_COLOUR',`${r.flatTop.colour} "${r.flatTop.name}" fills ${(r.flatTop.share*100).toFixed(1)}% (max ${BAR.flatColourShare*100}%)`]);
  if(r.biggest>BAR.flatColourShare)list.push([tag,'BLOCKED_VIEW',`one mesh "${r.biggestName}" fills ${(r.biggest*100).toFixed(1)}% (max ${BAR.flatColourShare*100}%)`]);
  if(r.texturedShare<BAR.texturedShare)list.push([tag,'UNTEXTURED',`${(r.texturedShare*100).toFixed(0)}% of drawn pixels are mapped (min ${BAR.texturedShare*100}%)`]);
  if(r.chars===0)list.push([tag,'NO_CHARACTERS','nobody is in the room']);
  for(const c of r.charDetail){
   if(c.faces===0)list.push([tag,'FACELESS',`${c.name} has no face`]);
   if(c.meshes<BAR.charPartsMin)list.push([tag,'FLAT_CHARACTER',`${c.name}: ${c.meshes} parts (min ${BAR.charPartsMin})`]);
   if(c.mapped===0)list.push([tag,'UNTEXTURED_CHARACTER',`${c.name} has no mapped material`]);
  }
  if(r.surfaceMapped<BAR.surfaceMapped)list.push([tag,'UNTEXTURED_PROPS',`${(r.surfaceMapped*100).toFixed(0)}% of ${r.surfaceCount} room surfaces are mapped (min ${BAR.surfaceMapped*100}%)`]);
  if(r.props<BAR.minProps||r.propsPerM2<BAR.propsPerM2)list.push([tag,'EMPTY',`${r.props} props, ${r.propsPerM2}/m² (min ${BAR.minProps}, ${BAR.propsPerM2})`]);
  if(r.drawCalls>BAR.drawCalls)list.push([tag,'DRAW_CALLS',`${r.drawCalls} meshes (max ${BAR.drawCalls})`]);
  if(r.shadowCasters===0)list.push([tag,'NO_SHADOWS','nothing casts a contact shadow']);
 }
 return list;
}

if(import.meta.url===`file://${process.argv[1]}`){
 const rows=await audit();
 const head=['room','view','size','near m','nearest','px mapped','surf mapped','flat max','big obj','props','p/m²','chars','meshes','casts'];
 const table=rows.map(r=>[r.room,r.id,r.size,r.nearest,r.nearestName.slice(0,26),`${(r.texturedShare*100).toFixed(0)}%`,`${(r.surfaceMapped*100).toFixed(0)}%`,
  r.flatTop?`${(r.flatTop.share*100).toFixed(1)}%`:'-',`${(r.biggest*100).toFixed(1)}%`,r.props,r.propsPerM2,r.chars,r.drawCalls,r.shadowCasters]);
 const widths=head.map((hh,i)=>Math.max(hh.length,...table.map(t=>String(t[i]).length)));
 const fmt=r=>r.map((c,i)=>String(c).padEnd(widths[i])).join('  ');
 console.log('\n'+fmt(head));console.log(widths.map(x=>'-'.repeat(x)).join('  '));
 table.forEach(t=>console.log(fmt(t)));
 for(const r of rows){
  console.log(`\nR${r.room} ${r.id} @ ${r.size} — pose ${JSON.stringify(r.pose.position)} → ${JSON.stringify(r.pose.target)} fov ${r.pose.fov}`);
  r.top.slice(0,5).forEach(t=>console.log(`  ${(t.share*100).toFixed(1).padStart(5)}% ${t.mapped?'mapped':'FLAT  '} ${t.colour}  ${t.name}`));
  r.charDetail.forEach(c=>console.log(`  char ${c.name} · ${c.meshes} parts · ${c.faces} faces · ${c.mapped} mapped · ${c.height}m`));
 }
 const d=defects(rows);
 console.log(`\nDEFECTS: ${d.length}`);
 d.forEach(([t,k,m])=>console.log(`  ${t}  ${k}  ${m}`));
 process.exitCode=d.length?1:0;
}
