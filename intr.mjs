import * as T from 'three';import {sourceURL} from './tests/helpers/source-loader.mjs';
import {PROCESSION_WAYPOINTS as W,PROCESSION_LENGTH as LEN,processionAtDistance} from './src/world/afterlife-procession.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL('src/world/materials.ts'));
const {createWorldOfTheDead}=await import(await sourceURL('src/world/world-of-the-dead.ts'));
const scene=new T.Scene();const p=createPalette();createWorldOfTheDead(scene,p);
const recipient=scene.getObjectByName('Remembered loved one receiving the lantern');
const isSelf=o=>{for(let q=o;q;q=q.parent)if(q===recipient)return true;return false;};
const SOFT=/petal|bloom|Cempasúchil|flags|papel/i;
const isSoft=o=>{for(let q=o;q;q=q.parent)if(SOFT.test(q.name||''))return true;return false;};
const seeThrough=m=>!m||(m.transparent===true&&(m.blending===T.AdditiveBlending||m.depthWrite===false))||m.alphaTest>0;
scene.traverse(o=>{if(!o.visible&&!o.userData.crowdProxy)o.visible=true;});scene.updateMatrixWorld(true);
const occ=[];scene.traverse(o=>{if(!(o instanceof T.Mesh)||o.userData.crowdProxy||o.name==='Distance proxy')return;
 if(isSelf(o)||seeThrough(o.material))return;occ.push(o);});
const ray=new T.Raycaster();const BODY=0.55;
function sweep(pts,tag){
 const rows=[];
 for(const {d,x,z} of pts){
  let worst=null;
  for(const y of [82.35,82.90,83.45])for(let a=0;a<32;a++){
   const ang=a/32*Math.PI*2,dir=new T.Vector3(Math.cos(ang),0,Math.sin(ang));
   ray.set(new T.Vector3(x,y,z),dir);ray.near=0;ray.far=BODY;
   const h=ray.intersectObjects(occ,false)[0];
   if(!h||isSoft(h.object))continue;
   const nm=h.object.name||h.object.parent?.name||'unnamed';
   if(!worst||h.distance<worst.gap)worst={nm,gap:h.distance,y};}
  if(worst)rows.push({d,x,z,...worst});}
 console.log(`\n=== ${tag}: ${rows.length} samples with drawn geometry inside ${BODY} m ===`);
 const byName=new Map();for(const r of rows){const k=r.nm;if(!byName.has(k))byName.set(k,{n:0,minGap:9,dmin:9,dmax:-9,y:r.y});
  const e=byName.get(k);e.n++;e.minGap=Math.min(e.minGap,r.gap);e.dmin=Math.min(e.dmin,r.d);e.dmax=Math.max(e.dmax,r.d);}
 [...byName.entries()].sort((a,b)=>a[1].minGap-b[1].minGap).forEach(([n,e])=>
  console.log(`   ${n.padEnd(34)} x${String(e.n).padStart(3)}  closest gap ${e.minGap.toFixed(3)} m  route d ${e.dmin.toFixed(2)}..${e.dmax.toFixed(2)} m  at y ${e.y}`));
 return rows;
}
const newPts=[];for(let d=0;d<=LEN;d+=0.10){const{x,z}=processionAtDistance(d);newPts.push({d,x,z});}
const oldPts=[];const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=t=>t*t*(3-2*t);
for(let i=0;i<=780;i++){const pr=i/780;oldPts.push({d:pr*16.2,x:58-sm(cl((pr-.82)/.18))*1.8,z:-103.2-sm(cl(pr/.82))*16.2});}
const A=sweep(newPts,'NEW procession');
const B=sweep(oldPts,'OLD straight walk (last 1.8 m identical to the new route)');
console.log('\n=== are the chair intrusions shared with the old route? ===');
const chairNew=A.filter(r=>/chair|seat/i.test(r.nm)),chairOld=B.filter(r=>/chair|seat/i.test(r.nm));
console.log(`   new route chair/seat samples ${chairNew.length} (d ${chairNew.length?Math.min(...chairNew.map(r=>r.d)).toFixed(2):'-'}..${chairNew.length?Math.max(...chairNew.map(r=>r.d)).toFixed(2):'-'} of ${LEN.toFixed(2)})`);
console.log(`   old route chair/seat samples ${chairOld.length} (d ${chairOld.length?Math.min(...chairOld.map(r=>r.d)).toFixed(2):'-'}..${chairOld.length?Math.max(...chairOld.map(r=>r.d)).toFixed(2):'-'} of 16.20)`);
console.log(`   new-route chair intrusions as a share of the route: ${(chairNew.length/newPts.length*100).toFixed(2)}%   old: ${(chairOld.length/oldPts.length*100).toFixed(2)}%`);
const terr=A.filter(r=>/Terrace/i.test(r.nm));
console.log(`\n=== the Arrival Terrace hits (new only?) ===`);
terr.forEach(r=>console.log(`   d=${r.d.toFixed(2)} (${r.x.toFixed(2)},${r.z.toFixed(2)}) gap ${r.gap.toFixed(3)} m at y ${r.y}  ${r.nm}`));
console.log(`   old route Terrace hits: ${B.filter(r=>/Terrace/i.test(r.nm)).length}`);
