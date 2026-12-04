// Room-prop clearance probe for the builder lane.
// Run from the worktree root: node reports/builder/clearance-probe.mjs
// Builds the real room builders headless (no renderer) and checks every mesh,
// not only `userData.solid` colliders, against doorways, the stair flight and
// the guided tour body. Prints JSON; exits 1 if any unexplained intrusion remains.
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from '../../tests/helpers/source-loader.mjs';
import {HOME_LAYOUT} from '../../src/world/home-layout.mjs';
import {journeyPose} from '../../src/world/journey.mjs';

const load=async name=>import(await sourceURL(fileURLToPath(new URL(`../../src/world/${name}.ts`,import.meta.url))));
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createPalette}=await load('materials');
const {buildLivingHomes}=await load('living-homes');
const {createEverydayResident}=await load('everyday-resident');
const {buildFamilyHome}=await load('family-home');
const {buildUpperHome}=await load('upper-home');
const {buildEntranceHome}=await load('entrance-home');

const p=createPalette();
const living=new T.Group(),livingDynamic=new T.Group();
buildLivingHomes(living,livingDynamic,p,(color,variant)=>createEverydayResident(p,color,variant));
const house=new T.Group(),houseDynamic=new T.Group();
buildEntranceHome(house,p);buildFamilyHome(house,houseDynamic,p);buildUpperHome(house,houseDynamic,p);
for(const g of [living,livingDynamic,house,houseDynamic])g.updateMatrixWorld(true);

function path(object){const names=[];for(let o=object;o&&names.length<4;o=o.parent)if(o.name)names.push(o.name);return names.join(' < ')||object.type;}
function collect(...roots){
  const out=[];
  for(const root of roots)root.traverse(object=>{
    if(!(object instanceof T.Mesh)||object.userData.floorHeight!==undefined)return;
    const box=new T.Box3().setFromObject(object);
    if(!box.isEmpty())out.push({box,object,name:object.userData.solid??object.name??'',label:path(object),solid:!!object.userData.solid});
  });
  return out;
}
const livingMeshes=collect(living,livingDynamic),houseMeshes=collect(house,houseDynamic);
const hits=(meshes,min,max)=>meshes.filter(({box})=>box.max.x>min.x&&box.min.x<max.x&&box.max.y>min.y&&box.min.y<max.y&&box.max.z>min.z&&box.min.z<max.z);
const brief=list=>[...new Map(list.map(m=>[m.label+'|'+m.name,{label:m.label,name:m.name,solid:m.solid,min:m.box.min.toArray().map(v=>+v.toFixed(3)),max:m.box.max.toArray().map(v=>+v.toFixed(3))}])).values()];
const report={};

// 1. Living-home east doorways: jamb inner faces sit at z = centre +/- 1.0, head trim underside at 2.73 m.
//    Allowed inside the opening: the folded door leaf hardware is outside +/-1.0 by construction; floor slabs excluded by height.
const doorStructure=/doorway|facade|lintel|threshold|floor|roof|ceiling|cornice|parapet/i;
report.livingDoorways=HOME_LAYOUT.centers.map(c=>({center:c,intrusions:brief(hits(livingMeshes,new T.Vector3(28.6,.06,c-.98),new T.Vector3(30.4,2.7,c+.98)).filter(m=>!doorStructure.test(m.name)))}));

// 2. The three builder wall displays must also stay out of the window openings and the door swing zone.
report.wallDisplays=HOME_LAYOUT.centers.map((c,i)=>{
  const name=['Paper-folding sample board','Bread tools rack','Garland winding rack'][i];
  const boxes=['woodwork','relief'].map(s=>new T.Box3().setFromObject(living.getObjectByName(`${name} ${s}`)));
  const b=boxes[0].clone().union(boxes[1]);
  const windowOverlap=[22.2,27.05].some(x=>b.max.x>x-.725&&b.min.x<x+.725);
  const doorZone=b.max.x>27.9;
  const laneGap=Math.min(Math.abs(b.min.z-c),Math.abs(b.max.z-c));
  return {name,min:b.min.toArray().map(v=>+v.toFixed(3)),max:b.max.toArray().map(v=>+v.toFixed(3)),windowOverlap,doorZone,distanceFromLaneCentre:+laneGap.toFixed(3)};
});

// 3. Upper-home stair flight: tread footprint x -17.08..-15.32, z -14.2..-8.8, body volume up to 2.0 m above each tread.
//    Structural stair parts (risers, nosings, balustrades, stringers) are expected; anything else is a prop intrusion.
const stairStructure=/stair|tread|riser|nosing|balustrade|stringer|landing|railing|guard|hall floor|ceiling|chandelier/i;
// Tread toppers (1.76 m x .028 m) and cream nosings (1.78 m x .046 m) are unnamed; identify them by shape, not by their parent group.
const isNosing=m=>!m.name&&[1.76,1.78].some(w=>Math.abs(m.box.max.x-m.box.min.x-w)<.01)&&m.box.max.y-m.box.min.y<.05&&m.box.min.x<-17&&m.box.max.x>-15.4;
const stairPart=m=>stairStructure.test(m.name)||isNosing(m);
const stairIntrusions=[];
for(let i=0;i<18;i++){
  const h=(i+1)*3.3/18,z0=-14.2+i*.3;
  for(const m of hits(houseMeshes,new T.Vector3(-17.0,h+.03,z0),new T.Vector3(-15.4,h+2.0,z0+.3)))if(!stairPart(m))stairIntrusions.push(m);
}
const approach=hits(houseMeshes,new T.Vector3(-17.0,.06,-15.4),new T.Vector3(-15.4,2.0,-14.2)).filter(m=>!stairPart(m));
report.stairFlight={intrusions:brief(stairIntrusions)};
report.stairFootApproach={zone:'x -17.0..-15.4, z -15.4..-14.2 (1.2 m in front of the first tread)',intrusions:brief(approach)};

// 4. Guided tour body sweep against every mesh (journey body: radius .24, from eye-1.55 to eye+.15).
//    Stair treads, nosings and riser tiles are walked over, so they are not counted as props here.
function sweep(meshes,from,to,steps){
  const found=new Map();
  for(let i=0;i<=steps;i++){
    const progress=from+(to-from)*i/steps,[x,eye,z]=journeyPose(progress).position;
    for(const m of hits(meshes,new T.Vector3(x-.24,eye-1.55,z-.24),new T.Vector3(x+.24,eye+.15,z+.24)).filter(m=>!stairPart(m))){
      const key=m.label+'|'+m.name;if(!found.has(key))found.set(key,{...brief([m])[0],firstProgress:+progress.toFixed(5),at:[x,eye,z].map(v=>+v.toFixed(2))});
    }
  }
  return [...found.values()];
}
// journeyPose enters the three homes at roughly .9299-.9344, .9389-.9433 and .9480-.9525; sweep a wider window.
report.tourLivingHomes=sweep(livingMeshes,.92,.985,13000);
report.tourFamilyHouse=sweep(houseMeshes,.34,.788,10000);

const failures=[
  ...report.livingDoorways.flatMap(d=>d.intrusions),
  ...report.wallDisplays.filter(d=>d.windowOverlap||d.doorZone||d.distanceFromLaneCentre<1.5),
  ...report.stairFlight.intrusions,...report.stairFootApproach.intrusions,
  ...report.tourLivingHomes,...report.tourFamilyHouse,
];
console.log(JSON.stringify({...report,meshCounts:{living:livingMeshes.length,house:houseMeshes.length},candidateCount:failures.length},null,1));
process.exitCode=failures.length?1:0;
