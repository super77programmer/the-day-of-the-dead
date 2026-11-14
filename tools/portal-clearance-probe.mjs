import * as T from 'three';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {sourceURL} from '../tests/helpers/source-loader.mjs';
import {underworldArrivalFrame,underworldBridgePoint} from '../src/world/celebration-motion.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const worldSource=new URL('../src/world/world-of-the-dead.ts',import.meta.url);
const gateHeight=Number(process.argv.find(a=>a.startsWith('--gate-height='))?.split('=')[1]??6.2);
let worldURL;
if(gateHeight!==6.2){
 const text=await readFile(worldSource,'utf8'),from='arch(gate,p,0,-.35,0,5.8,6.2);';
 if(!text.includes(from))throw new Error('Bridge arch source changed; inspect before probing.');
 const probeSource=new URL('../src/world/world-of-the-dead-clearance.generated.ts',import.meta.url);
 try{await writeFile(probeSource,text.replace(from,`arch(gate,p,0,-.35,0,5.8,${gateHeight});`));worldURL=await sourceURL(probeSource.pathname);}
 finally{await unlink(probeSource).catch(()=>{});}
}else worldURL=await sourceURL(worldSource.pathname);
const {createWorldOfTheDead}=await import(worldURL);
const scene=new T.Scene(),dead=createWorldOfTheDead(scene,createPalette());dead.setVisible(true);
if(process.argv.includes('--align-gates'))for(const u of [.18,.38,.58,.78,.96]){
 const p=underworldBridgePoint(u),n=underworldBridgePoint(u+.001),group=dead.root.children.find(o=>Math.abs(o.position.z-p.z)<1e-6&&Math.abs(o.position.y-(p.y-1.35))<1e-6);
 if(!group)throw new Error('Gate not found');
 group.rotation.set(Math.atan2(n.y-p.y,p.z-n.z),Math.atan2(n.x-p.x,p.z-n.z),0,'YXZ');
}
scene.updateMatrixWorld(true);
const rays=new T.Raycaster(),a=new T.Vector3(),b=new T.Vector3(),boxPoint=new T.Vector3();
const objects=[];
dead.root.traverse(o=>{if(o instanceof T.Mesh){const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.every(m=>m.transparent||m.alphaTest>0))return;objects.push(o);}});
const boxes=new Map(objects.map(o=>[o,new T.Box3().setFromObject(o)]));
const owner=o=>{let p=o;while(p.parent&&p.parent!==dead.root)p=p.parent;return p;};
const desc=hit=>{const o=hit.object,p=owner(o),box=boxes.get(o);return {d:+hit.distance.toFixed(3),point:hit.point.toArray(),normal:hit.face?.normal.toArray(),material:(Array.isArray(o.material)?o.material[hit.face?.materialIndex??0]:o.material)?.color?.getHexString(),object:o.name||o.geometry.type,owner:p.name||'root child '+dead.root.children.indexOf(p),origin:p.position.toArray().map(v=>+v.toFixed(3)),instance:hit.instanceId,box:box?[box.min.toArray(),box.max.toArray()]:undefined};};
const records=[];
const step=Number(process.argv.find(a=>a.startsWith('--step='))?.split('=')[1]??.1),samples=Math.round(12/step)+1;
for(let i=0;i<samples;i++){
 const seconds=9.5+i*step,frame=underworldArrivalFrame(seconds);
 if(process.argv.includes('--follow-bridge-camera')&&seconds>=9.5&&seconds<=23){
  const cameraU=Math.max(0,Math.min(1,(-28-frame.camera[2])/68)),u=Math.max(0,Math.min(1,(seconds-20)/3)),fade=1-u*u*(3-2*u);
  frame.camera[1]-=Math.max(0,frame.camera[1]-(underworldBridgePoint(cameraU).y+.35))*fade;
 }
 if(process.argv.includes('--follow-bridge-look')&&seconds<=20){
  const lookU=Math.max(0,Math.min(1,(-28-frame.look[2])/68));
  frame.look[1]=Math.max(frame.look[1],underworldBridgePoint(lookU).y+1.75);
 }
 if(process.argv.includes('--near-lantern-look')&&seconds>=9.5&&seconds<=23){
  const u=Math.max(0,Math.min(1,(seconds-20)/3)),fade=1-u*u*(3-2*u);
  const lookZ=frame.lantern[2]-1,lookU=Math.max(0,Math.min(1,(-28-lookZ)/68)),target=[frame.lantern[0],Math.max(frame.lantern[1],underworldBridgePoint(lookU).y)+.65,lookZ];
  for(let j=0;j<3;j++)frame.look[j]+=(target[j]-frame.look[j])*fade;
 }
 a.fromArray(frame.camera);dead.update(seconds,true,frame.receive,frame.worldReveal,frame.portalPulse,frame.horizonReveal,a,frame.escort);
 scene.updateMatrixWorld(true);
 const sample={seconds:+seconds.toFixed(2),camera:frame.camera,lantern:frame.lantern};
 for(const [key,point] of [['lantern',frame.lantern],['look',frame.look]]){
  b.fromArray(point);const distance=a.distanceTo(b);rays.set(a,b.sub(a).normalize());rays.near=.08;rays.far=distance;
  const candidates=objects.filter(o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent;}const box=boxes.get(o);return rays.ray.intersectBox(box,boxPoint)&&a.distanceTo(boxPoint)<=distance;});
  const hits=rays.intersectObjects(candidates,false);
  if(hits.length)sample[key+'Hits']=hits.slice(0,2).map(desc);
 }
 if(sample.lanternHits||sample.lookHits)records.push(sample);
}
console.log(JSON.stringify({method:'opaque CPU raycast along actual crossing camera to lantern/look, texture-free, no rendered claims',samples,step,blockedLantern:records.filter(r=>r.lanternHits).length,records},null,2));
