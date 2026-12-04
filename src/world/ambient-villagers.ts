import * as T from 'three';
import type {DistrictRect, SpiritResident} from './afterlife-districts';
import {createProceduralPeopleGeometry} from '../characters/procedural-people';
import {shoeGeo} from './anatomy';

const FLOOR_Y=82.055;
const MAX_ACTIVE=18;
const DETAILED_DISTANCE=24;
const ACTIVE_DISTANCE=58;
const TAU=Math.PI*2;

type Point=[number,number];
type Loop={id:string;district:string;count:number;points:Point[]};
type Villager={
 loop:Loop;routeIndex:number;x:number;z:number;yaw:number;phase:number;variant:number;
 mode:'walk'|'idle'|'browse';modeTime:number;stride:number;speed:number;active:boolean;role:'child'|'elder'|'vendor'|'musician'|'neighbor';
};

/** Authored sidewalk, plaza and market-lane circuits. Counts scale with the usable area of each district. */
export const ambientVillagerLoops:readonly Loop[]=[
 {id:'mirador-terrace',district:'sky-overlook',count:4,points:[[36.4,-100.3],[37.5,-94.0],[43.3,-95.2],[43.3,-100.0],[43.3,-105.0],[37.4,-105.0]]},
 {id:'cascade-overlook',district:'waterfalls',count:4,points:[[20.3,-149.7],[31.8,-149.7],[31.0,-140.1],[27.0,-136.4],[24.0,-135.2],[23.4,-140.2],[19.7,-140.2]]},
 {id:'spirit-street-west',district:'spirit-street',count:5,points:[[73.6,-113.2],[88.6,-113.2],[88.6,-121.0],[73.6,-121.0]]},
 {id:'spirit-street-plaza-walk',district:'spirit-street',count:5,points:[[73.8,-137.2],[78.1,-137.2],[78.1,-149.5],[73.8,-149.5]]},
 {id:'spirit-street-market-lane',district:'spirit-street',count:4,points:[[89.2,-109.4],[91.0,-112.0],[91.0,-122.4],[89.2,-125.2],[89.2,-141.3],[91.0,-144.0],[91.0,-150.0],[89.2,-153.0]]},
 {id:'spirit-street-north-market',district:'spirit-street',count:2,points:[[87.5,-155.0],[90.0,-155.0],[90.0,-161.0],[87.5,-161.0]]},
 {id:'lantern-court-loop',district:'lantern-court',count:8,points:[[110.55,-120.55],[115.35,-120.55],[115.35,-124.45],[110.55,-124.45]]},
];

const colorSet=['#e85b63','#e99b32','#27a99a','#9660b5','#e45b9c','#438aaf','#d0a343','#be6249','#60a17b','#d984ba'];
const vec=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);

function makeImpostorTexture(){
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=192;
 const c=canvas.getContext('2d');if(!c)return null;
 c.clearRect(0,0,96,192);
 // A folk-art Calavera silhouette: flowered crown, painted skull, and a bright rebozo/coat.
 c.fillStyle='#ffb139';c.beginPath();c.arc(36,29,8,0,TAU);c.arc(49,24,9,0,TAU);c.arc(60,31,8,0,TAU);c.fill();
 c.fillStyle='#f6e8ca';c.beginPath();c.ellipse(48,54,20,23,0,0,TAU);c.fill();
 c.fillStyle='#32213a';c.beginPath();c.ellipse(40,53,5.5,7,0,0,TAU);c.ellipse(56,53,5.5,7,0,0,TAU);c.fill();
 c.fillStyle='#d95072';c.beginPath();c.arc(48,64,4,0,TAU);c.fill();
 c.fillStyle='#31a596';c.beginPath();c.moveTo(24,81);c.quadraticCurveTo(48,70,72,81);c.lineTo(86,183);c.quadraticCurveTo(49,195,10,183);c.closePath();c.fill();
 c.fillStyle='#e8bd6b';c.fillRect(43,79,10,85);
 c.fillStyle='#f2ddc3';c.fillRect(17,88,10,77);c.fillRect(69,88,10,77);
 return new T.CanvasTexture(canvas);
}

function insideSolid(x:number,z:number,r:number,s:DistrictRect){
 return x+r>s.x0&&x-r<s.x1&&z+r>s.z0&&z-r<s.z1;
}

function makeMesh(geometry:T.BufferGeometry,material:T.Material,count:number,name:string){
 const mesh=new T.InstancedMesh(geometry,material,count);
 mesh.name=name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;
 return mesh;
}

/**
 * Low-cost ambient life for every exterior district. Nearby Calaveras are composed from instanced parts;
 * distant residents switch to a single textured billboard impostor. No per-villager meshes or skeletons.
 */
export function createAmbientVillagers(parent:T.Object3D,solids:DistrictRect[]){
 const count=ambientVillagerLoops.reduce((n,loop)=>n+loop.count,0);
 const root=new T.Group();root.name='Ambient Calavera pedestrians · Life Lane';parent.add(root);
 const peopleGeometry=createProceduralPeopleGeometry();
 const robeMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.86}),boneMat=new T.MeshStandardMaterial({color:'#f4e8ce',roughness:.8});
 const darkMat=new T.MeshBasicMaterial({color:'#30213a',toneMapped:false}),flowerMat=new T.MeshStandardMaterial({color:'#ffad38',roughness:.72});
 const trouserMat=new T.MeshStandardMaterial({color:'#50384f',roughness:.9}),shoeMat=new T.MeshStandardMaterial({color:'#694c42',roughness:.9});
 const skinMat=new T.MeshStandardMaterial({color:'#b77a54',roughness:.8}),hairMat=new T.MeshStandardMaterial({color:'#32252b',roughness:.92});
 const apronMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88}),rebozoMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.86});
 const eyeGeo=new T.SphereGeometry(.048,7,5),flowerGeo=new T.SphereGeometry(.052,6,4),limbGeo=new T.CapsuleGeometry(.052,.35,2,6),legGeo=new T.CapsuleGeometry(.065,.38,2,6),hairGeo=new T.SphereGeometry(1,8,6);
 const items:Villager[]=[];
 for(const loop of ambientVillagerLoops){
  for(let i=0;i<loop.count;i++){
   const offset=(i/loop.count+((i*7+loop.count)%11)/11/loop.count)%1;
   const seg=offset*loop.points.length,routeIndex=Math.floor(seg)%loop.points.length;
   const a=loop.points[routeIndex],b=loop.points[(routeIndex+1)%loop.points.length],u=seg-Math.floor(seg);
   items.push({loop,routeIndex,x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),phase:items.length*1.73,variant:(items.length*7+3)%colorSet.length,mode:'walk',modeTime:0,stride:0,speed:.48+(items.length%5)*.055,active:false,role:(items.length%7===0?'child':items.length%9===0?'elder':items.length%4===0?'vendor':items.length%6===0?'musician':'neighbor')});
  }
 }
 const robe=makeMesh(peopleGeometry.torso,robeMat,count,'Ambient villagers · tailored human torsos');
 const skull=makeMesh(peopleGeometry.head,boneMat,count,'Ambient villagers · shaped calavera heads');
 const eyes=makeMesh(eyeGeo,darkMat,count*2,'Ambient villagers · calavera eye paint');
 const facePaint=makeMesh(peopleGeometry.facePaint,darkMat,count,'Ambient villagers · calavera nose and stitched smiles');
 const flowers=makeMesh(flowerGeo,flowerMat,count*3,'Ambient villagers · flower crowns');
 const arms=makeMesh(limbGeo,robeMat,count*2,'Ambient villagers · layered sleeves');
 const legs=makeMesh(legGeo,trouserMat,count*2,'Ambient villagers · walking legs');
 const shoes=makeMesh(shoeGeo,shoeMat,count*2,'Ambient villagers · shoes');
 const hands=makeMesh(peopleGeometry.hands,skinMat,count*2,'Ambient villagers · shaped hands');
 const hair=makeMesh(hairGeo,hairMat,count,'Ambient villagers · sculpted hair');
 const hats=makeMesh(peopleGeometry.hat,flowerMat,count,'Ambient villagers · vendor hats');
 const aprons=makeMesh(peopleGeometry.apron,apronMat,count,'Ambient villagers · market aprons');
 const rebozos=makeMesh(peopleGeometry.rebozo,rebozoMat,count,'Ambient villagers · layered rebozos');
 const instrumentMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.58}),instruments=makeMesh(peopleGeometry.instrument,instrumentMat,count,'Ambient villagers · musicians with guitars');
 const impostorTexture=makeImpostorTexture();
 const impostorMat=new T.MeshBasicMaterial({map:impostorTexture??undefined,transparent:!!impostorTexture,alphaTest:impostorTexture ? .08 : 0,side:T.DoubleSide,toneMapped:false});
 const impostors=makeMesh(new T.PlaneGeometry(.78,1.82),impostorMat,count,'Ambient villagers · distant calavera impostors');
 for(let i=0;i<count;i++){
  const v=items[i],cloth=new T.Color(colorSet[v.variant]);
  robe.setColorAt(i,cloth);arms.setColorAt(i,cloth);aprons.setColorAt(i,new T.Color(v.role==='vendor'?'#f1d6a3':'#ffffff'));rebozos.setColorAt(i,new T.Color(v.role==='elder'?'#b7a3cf':'#ffffff'));hair.setColorAt(i,new T.Color(v.role==='elder'?'#aaa5a0':'#32252b'));hats.setColorAt(i,new T.Color('#d9aa59'));instruments.setColorAt(i,new T.Color('#ffffff'));impostors.setColorAt(i,new T.Color('#ffffff'));
  for(let k=0;k<3;k++)flowers.setColorAt(i*3+k,new T.Color(['#ff9f2e','#e45b9c','#f2ca53'][(v.variant+k)%3]));
 }
 for(const m of [robe,arms,flowers,impostors,aprons,rebozos,hair,hats,instruments])if(m.instanceColor)m.instanceColor.needsUpdate=true;
 const objects=[robe,skull,eyes,facePaint,flowers,arms,legs,shoes,hands,hair,hats,aprons,rebozos,instruments,impostors];root.add(...objects);
  const zeroMatrix=new T.Matrix4().makeScale(0,0,0),bendQuat=new T.Quaternion(),xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1);
 const zones=ambientVillagerLoops.map(loop=>{
  const xs=loop.points.map(p=>p[0]),zs=loop.points.map(p=>p[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  const center=new T.Vector3((minX+maxX)/2,FLOOR_Y+1,(minZ+maxZ)/2);
  return {loop,center,sphere:new T.Sphere(center,Math.hypot(maxX-minX,maxZ-minZ)/2+5),minX,maxX,minZ,maxZ};
 });
 const loopObstacles=new Map(zones.map(zone=>[zone.loop.id,solids.filter(s=>s.x0<zone.maxX+2&&s.x1>zone.minX-2&&s.z0<zone.maxZ+2&&s.z1>zone.minZ-2)]));
 let lastTime=0,stepDebt=0,gestureTime=0,disposed=false;
 const setPart=(mesh:T.InstancedMesh,index:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,tilt=0,roll=0)=>{
  vec.set(x,y,z);quat.setFromAxisAngle(up,yaw);
  if(tilt){bendQuat.setFromAxisAngle(xAxis,tilt);quat.multiply(bendQuat);}
  if(roll){bendQuat.setFromAxisAngle(zAxis,roll);quat.multiply(bendQuat);}
  scale.set(sx,sy,sz);matrix.compose(vec,quat,scale);mesh.setMatrixAt(index,matrix);
 };
 function occupied(x:number,z:number,actor:Villager,others:Villager[],residentPositions:T.Vector3[]){
  for(const s of loopObstacles.get(actor.loop.id)??solids)if(insideSolid(x,z,.27,s))return true;
  for(const other of others)if(other!==actor&&Math.hypot(x-other.x,z-other.z)<.58)return true;
  for(const p of residentPositions)if(Math.hypot(p.x-x,p.z-z)<.62)return true;
  return false;
 }
 function moveVillager(v:Villager,dt:number,others:Villager[],residentPositions:T.Vector3[]){
  if(v.mode!=='walk'){
   v.modeTime-=dt;
   if(v.modeTime<=0){v.mode='walk';v.modeTime=0;}
   return;
  }
  const dest=v.loop.points[(v.routeIndex+1)%v.loop.points.length];
  let dx=dest[0]-v.x,dz=dest[1]-v.z,d=Math.hypot(dx,dz);
  if(d<.28){v.routeIndex=(v.routeIndex+1)%v.loop.points.length;
   // Naturally stop to idle or browse now and then: market visitors pause at a window, plaza walkers admire the flowers.
   const roll=(Math.sin(v.phase+v.routeIndex*19.17)+1)*.5;
   if(roll<.17){v.mode=roll<.075?'idle':'browse';v.modeTime=1.0+((v.variant+v.routeIndex)%4)*.48;return;}
   const next=v.loop.points[(v.routeIndex+1)%v.loop.points.length];dx=next[0]-v.x;dz=next[1]-v.z;d=Math.hypot(dx,dz);
  }
  if(d<1e-5)return;
  let ux=dx/d,uz=dz/d;
  // Gentle social spacing and a small yield around fixed visitors and stall fixtures.
  for(const other of others){if(other===v)continue;const ox=v.x-other.x,oz=v.z-other.z,gap=Math.hypot(ox,oz);if(gap<.9&&gap>.001){const strength=(.9-gap)/.9;ux+=ox/gap*strength*1.7;uz+=oz/gap*strength*1.7;}}
  for(const p of residentPositions){const ox=v.x-p.x,oz=v.z-p.z,gap=Math.hypot(ox,oz);if(gap<1.05&&gap>.001){const strength=(1.05-gap)/1.05;ux+=ox/gap*strength;uz+=oz/gap*strength;}}
  const len=Math.hypot(ux,uz)||1;ux/=len;uz/=len;
  const step=Math.min(d,v.speed*dt),nx=v.x+ux*step,nz=v.z+uz*step;
  if(occupied(nx,nz,v,others,residentPositions)){
   const leftX=-uz,leftZ=ux,rightX=uz,rightZ=-ux;
   const left=[v.x+leftX*step,v.z+leftZ*step],right=[v.x+rightX*step,v.z+rightZ*step];
   const leftOk=!occupied(left[0],left[1],v,others,residentPositions),rightOk=!occupied(right[0],right[1],v,others,residentPositions);
   if(leftOk||rightOk){const option=leftOk&&rightOk?(v.variant%2?left:right):leftOk?left:right;v.x=option[0];v.z=option[1];v.yaw=Math.atan2(ux,uz);}
   else{v.mode='browse';v.modeTime=.55;return;}
  }else{v.x=nx;v.z=nz;v.yaw=Math.atan2(ux,uz);}
  v.stride+=step*7.5;
 }
 function render(camera:T.Vector3|undefined){
  const limit=DETAILED_DISTANCE*DETAILED_DISTANCE;
  const billboardQuat=new T.Quaternion(),billboardScale=new T.Vector3(1,1,1);
  for(let i=0;i<items.length;i++){
   const v=items[i],dx=camera?v.x-camera.x:0,dz=camera?v.z-camera.z:0,near=!camera||dx*dx+dz*dz<=limit;
   if(near){
    impostors.setMatrixAt(i,zeroMatrix);
     const stature=v.role==='child'?.78:v.role==='elder'?.92:1,bob=v.mode==='walk'?Math.abs(Math.sin(v.stride))*.022:0;
     const yaw=v.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),musician=v.role==='musician';
     const gesture=Math.sin(gestureTime*(musician?8:2.4)+v.phase);
     const part=(m:T.InstancedMesh,slot:number,x:number,y:number,z:number,sx:number,ys:number,sz:number,tilt=0,roll=0)=>
      setPart(m,slot,v.x+(x*cy+z*sy)*stature,FLOOR_Y+y*stature,v.z+(z*cy-x*sy)*stature,sx*stature,ys*stature,sz*stature,yaw,tilt,roll);
     part(robe,i,0,.27+bob,0,.79,.98,.55);
     part(skull,i,0,1.59+bob,0,.148,.187,.146);
     part(hair,i,0,1.675+bob,-.027,.149,.108,.132);
     const hasHat=v.role==='vendor'||v.variant%5===2;
     if(hasHat)part(hats,i,0,1.75+bob,0,.82,.73,.82);else hats.setMatrixAt(i,zeroMatrix);
     if(v.role==='vendor')part(aprons,i,0,1.01+bob,.128,.98,1.02,1);else aprons.setMatrixAt(i,zeroMatrix);
     if(v.role==='elder'||v.variant%4===1)part(rebozos,i,0,1.20+bob,.12,.82,.72,1);else rebozos.setMatrixAt(i,zeroMatrix);
     if(musician)part(instruments,i,-.07,1.00+bob,.203,.66,.66,.72,0,-1.16);else instruments.setMatrixAt(i,zeroMatrix);
     for(let k=0;k<2;k++)part(eyes,i*2+k,k===0?-.057:.057,1.617+bob,.131,.72,.82,.29);
     part(facePaint,i,0,1.59+bob,.008,.76,.61,.48);
     for(let k=0;k<3;k++){
      const a=(k-1)*.62;
      if(hasHat)flowers.setMatrixAt(i*3+k,zeroMatrix);
      else part(flowers,i*3+k,Math.sin(a)*.13,1.744+bob-Math.abs(k-1)*.018,Math.cos(a)*.10,.55,.55,.49);
     }
    for(let side=0;side<2;side++){
      const phase=v.stride+(side?Math.PI:0),walking=v.mode==='walk',walk=walking?Math.sin(phase)*.37:0,sign=side?1:-1;
      const armAngle=musician?(side?-1.20:-.86+gesture*.25):v.mode==='browse'?(side?-.65-gesture*.24:.03):walk*.52+gesture*.07;
      const ay=1.25+bob,ax=sign*.216,slot=i*2+side;
      part(arms,slot,ax,ay-Math.cos(armAngle)*.17,-Math.sin(armAngle)*.17,.83,.75,.83,armAngle);
      part(hands,slot,ax,ay-Math.cos(armAngle)*.335,-Math.sin(armAngle)*.335,.48,.49,.48,armAngle*.62);
      const footZ=-Math.sin(walk)*.28,lift=walking?Math.max(0,Math.cos(phase))*.06:0;
      part(legs,slot,sign*.10,.38+bob+lift*.5,footZ*.5,.86,1.40,.86,walk);
      part(shoes,slot,sign*.10,lift,footZ,1,1,1);
    }
   }else{
    for(const m of [robe,skull,facePaint,hair,hats,aprons,rebozos,instruments])m.setMatrixAt(i,zeroMatrix);
    for(const m of [eyes,arms,legs,shoes,hands]){m.setMatrixAt(i*2,zeroMatrix);m.setMatrixAt(i*2+1,zeroMatrix);}
    for(let k=0;k<3;k++)flowers.setMatrixAt(i*3+k,zeroMatrix);
    vec.set(v.x,FLOOR_Y+.91,v.z);
    billboardQuat.setFromAxisAngle(up,camera?Math.atan2(camera.x-v.x,camera.z-v.z):v.yaw);
    matrix.compose(vec,billboardQuat,billboardScale);impostors.setMatrixAt(i,matrix);
   }
  }
  for(const o of objects)o.instanceMatrix.needsUpdate=true;
 }
 render(undefined);
 return {
  root,count,loops:ambientVillagerLoops,villagers:items,maxActive:MAX_ACTIVE,
  update(time:number,motion:number,camera?:T.Vector3,frustum?:T.Frustum,residents:SpiritResident[]=[]){
   if(disposed)return;
   const dt=Number.isFinite(time)?Math.max(0,Math.min(.08,time-lastTime)):0;
   if(Number.isFinite(time))lastTime=time;
   const inView=new Set<string>();
   for(const zone of zones){
    const close=!camera||Math.hypot(zone.center.x-camera.x,zone.center.z-camera.z)<ACTIVE_DISTANCE+zone.sphere.radius;
    const visible=!frustum||frustum.intersectsSphere(zone.sphere);
    if(close&&visible)inView.add(zone.loop.id);
   }
   const candidates=items.filter(v=>inView.has(v.loop.id)&&(!camera||Math.hypot(v.x-camera.x,v.z-camera.z)<ACTIVE_DISTANCE));
   candidates.sort((a,b)=>(camera?Math.hypot(a.x-camera.x,a.z-camera.z):0)-(camera?Math.hypot(b.x-camera.x,b.z-camera.z):0));
   const active=new Set(candidates.slice(0,MAX_ACTIVE));
   for(const v of items)v.active=active.has(v);
    if(motion>0&&dt>0){
     stepDebt+=dt;gestureTime+=dt*motion;
    const residentPositions: T.Vector3[]=[];
    if(camera&&Math.abs(camera.y-FLOOR_Y)<4)residentPositions.push(camera);
    for(const r of residents){if(r.homeY!==undefined&&r.homeY>FLOOR_Y+2)continue;const p=r.group.position;if(camera&&Math.hypot(p.x-camera.x,p.z-camera.z)>ACTIVE_DISTANCE)continue;residentPositions.push(p);}
    for(const v of active){
     if(!camera||Math.hypot(v.x-camera.x,v.z-camera.z)<DETAILED_DISTANCE){moveVillager(v,dt,items,residentPositions);}
     else if(stepDebt>=.28){moveVillager(v,Math.min(.28,stepDebt),items,residentPositions);}
    }
    // Mid/far pedestrians have a slower animation cadence; articulated details stop beyond the near LOD.
    if(stepDebt>=.28)stepDebt=0;
   }
   render(camera);
  },
  dispose(){if(disposed)return;disposed=true;root.removeFromParent();objects.forEach(o=>o.dispose());[robeMat,boneMat,darkMat,flowerMat,trouserMat,shoeMat,skinMat,hairMat,apronMat,rebozoMat,instrumentMat,impostorMat].forEach(m=>m.dispose());[peopleGeometry.torso,peopleGeometry.head,peopleGeometry.hands,peopleGeometry.hat,peopleGeometry.apron,peopleGeometry.rebozo,peopleGeometry.instrument,peopleGeometry.facePaint,eyeGeo,flowerGeo,limbGeo,legGeo,hairGeo,impostors.geometry].forEach(g=>g.dispose());impostorTexture?.dispose();},
 };
}
