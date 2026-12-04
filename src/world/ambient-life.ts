import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ambientVillagerLoops} from './ambient-villagers';
import {crowdHeadGeometry,crowdTunicGeometry,handGeo,shoeGeo} from './anatomy';
import type {DistrictRect,SpiritResident} from './afterlife-districts';

const FLOOR_Y=82.055,MAX_RUNNERS=10,ACTIVE_RADIUS=54;
type Point=[number,number];
type Route={id:string;points:Point[]};
type Walker={route:Route;leg:number;x:number;z:number;yaw:number;speed:number;phase:number;stride:number;active:boolean;flagColor:number};
type Flyer={cx:number;cz:number;rx:number;rz:number;height:number;speed:number;phase:number;owl:boolean;scale:number};
const dogRoutes:Route[]=[
 {id:'spirit-west',points:[[74,-113],[88,-113],[88,-120],[74,-120]]},
 {id:'market-lane',points:[[89.3,-110],[91,-114],[91,-121],[89.3,-125],[89.3,-142],[91,-146],[91,-150],[89.3,-153]]},
 {id:'plaza-walk',points:[[73.8,-137],[78,-137],[78,-149],[73.8,-149]]},
 {id:'lantern-court',points:[[110.55,-120.55],[115.35,-120.55],[115.35,-124.45],[110.55,-124.45]]},
 {id:'cascade-walk',points:[[20.3,-149.7],[31.0,-149.7],[31,-140.1],[27,-136.4],[24,-135.2],[23.4,-140.2],[19.7,-140.2]]},
 {id:'mirador-walk',points:[[36.4,-100.3],[37.5,-94],[43.3,-95.2],[43.3,-100],[43.3,-105],[37.4,-105]]},
];
const dogColors=['#b78355','#78604c','#c49a62','#745b53','#d49a5b','#8d6a4a'];
const catColors=['#e75d78','#27a99a','#e7a53c','#8057b3','#52a0bf','#de6d36','#b85b99','#d3be47'];
const childColors=['#e85d60','#29a799','#e8a53c','#8b63ad','#4f95bf','#d75d91'];
const mothColors=['#ffd98a','#ffb65b','#f7e8be','#ffa9ce'];
const vec=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0),xAxis=new T.Vector3(1,0,0),bend=new T.Quaternion();
const zero=new T.Matrix4().makeScale(0,0,0);

function transformed(geometry:T.BufferGeometry,x:number,y:number,z:number,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const copy=geometry.clone();quat.setFromEuler(new T.Euler(rx,ry,rz));matrix.compose(vec.set(x,y,z),quat,scale.set(sx,sy,sz));copy.applyMatrix4(matrix);return copy;
}
function compound(parts:T.BufferGeometry[]){const merged=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());merged.computeVertexNormals();return merged;}
function instanced(geometry:T.BufferGeometry,material:T.Material,count:number,name:string){
 const mesh=new T.InstancedMesh(geometry,material,count);mesh.name=name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}
function pose(mesh:T.InstancedMesh,index:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,tilt=0){
 vec.set(x,y,z);quat.setFromAxisAngle(up,yaw);if(tilt){bend.setFromAxisAngle(xAxis,tilt);quat.multiply(bend);}scale.set(sx,sy,sz);matrix.compose(vec,quat,scale);mesh.setMatrixAt(index,matrix);
}
function clear(mesh:T.InstancedMesh,index:number){mesh.setMatrixAt(index,zero);}
function clearFlag(){
 const s=new T.Shape();s.moveTo(0,0);s.lineTo(.34,0);s.lineTo(.34,.25);s.lineTo(.26,.22);s.lineTo(.17,.25);s.lineTo(.085,.22);s.lineTo(0,.25);s.closePath();
 for(const [x,y] of [[.09,.15],[.25,.15],[.17,.08]]){const hole=new T.Path();hole.absellipse(x,y,.025,.03,0,Math.PI*2,true);s.holes.push(hole);}
 return new T.ShapeGeometry(s);
}

/** Small, instanced animal and child life for the Mictlán street, plazas, rooftops and lantern lanes. */
export function createAmbientLife(parent:T.Object3D,solids:DistrictRect[],residents:SpiritResident[]){
 const root=new T.Group();root.name='Ambient pedestrians · animal and child life';parent.add(root);
 const dogMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88}),dogTailMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88});
 const catMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.72}),catMarkMat=new T.MeshStandardMaterial({color:'#ffcf56',roughness:.68});
 const darkMat=new T.MeshBasicMaterial({color:'#2c2033',toneMapped:false}),birdMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.78});
 const wingMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.82}),owlEyeMat=new T.MeshBasicMaterial({color:'#f5b84c',toneMapped:false});
 const childMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.84}),skinMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.82});
 const kidDetail=new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),shoeMat=new T.MeshStandardMaterial({color:'#69493d',roughness:.91}),flagMat=new T.MeshStandardMaterial({color:'#ffffff',side:T.DoubleSide,roughness:.72});
 const mothMat=new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide,toneMapped:false});
 const dogGeom=compound([
  transformed(new T.SphereGeometry(1,10,7),0,.34,-.025,.30,.21,.43),
  transformed(new T.SphereGeometry(1,10,7),0,.46,.30,.17,.17,.17),
  transformed(new T.SphereGeometry(1,8,6),0,.40,.43,.105,.09,.09),
  transformed(new T.ConeGeometry(.07,.20,5),-.105,.60,.30,.72,1,.72,0,0,-.10),
  transformed(new T.ConeGeometry(.07,.20,5),.105,.60,.30,.72,1,.72,0,0,.10),
 ]);
 const dogLegGeo=new T.CapsuleGeometry(.036,.22,2,6),dogTailGeo=new T.CapsuleGeometry(.033,.25,2,6),dogEyeGeo=new T.SphereGeometry(.025,6,4);
 const dogBody=instanced(dogGeom,dogMat,6,'Stray dogs · low-poly bodies');
 const dogLegs=instanced(dogLegGeo,dogMat,24,'Stray dogs · running legs');
 const dogTails=instanced(dogTailGeo,dogTailMat,6,'Stray dogs · wagging tails');
 const dogEyes=instanced(dogEyeGeo,darkMat,12,'Stray dogs · eyes');
 const dogs:Walker[]=dogRoutes.map((route,i)=>({route,leg:i%route.points.length,x:route.points[i%route.points.length][0],z:route.points[i%route.points.length][1],yaw:0,speed:.42+i%3*.09,phase:i*1.53,stride:i,active:false,flagColor:i%catColors.length}));
 for(let i=0;i<dogs.length;i++){
  dogBody.setColorAt(i,new T.Color(dogColors[i]));dogTails.setColorAt(i,new T.Color(dogColors[i]));
  for(let k=0;k<4;k++)dogLegs.setColorAt(i*4+k,new T.Color(dogColors[i]));
 }
 dogBody.instanceColor!.needsUpdate=true;dogTails.instanceColor!.needsUpdate=true;dogLegs.instanceColor!.needsUpdate=true;

 const catBodyGeo=compound([
  transformed(new T.SphereGeometry(1,10,7),0,.24,0,.34,.17,.23),
  transformed(new T.SphereGeometry(1,9,7),0,.38,.23,.17,.16,.16),
  transformed(new T.ConeGeometry(.07,.18,5),-.10,.55,.25,.74,1,.74,0,0,-.08),
  transformed(new T.ConeGeometry(.07,.18,5),.10,.55,.25,.74,1,.74,0,0,.08),
 ]);
 const catTailGeo=new T.CapsuleGeometry(.035,.40,3,6),catMarkGeo=new T.TetrahedronGeometry(.085,0);
 const cats=[
  [96.4,-119.0],[103.6,-119.0],[96.4,-134.0],[103.6,-134.0],
  [96.4,-149.0],[103.6,-149.0],[96.5,-161.0],[103.5,-161.0],
 ].map(([x,z],i)=>({x,y:FLOOR_Y+9.15,z,phase:i*1.21,variant:i%catColors.length,active:false}));
 const catBody=instanced(catBodyGeo,catMat,cats.length,'Alebrije cats · rooftop silhouettes');
 const catTails=instanced(catTailGeo,catMat,cats.length,'Alebrije cats · curled tails');
 const catMarks=instanced(catMarkGeo,catMarkMat,cats.length*3,'Alebrije cats · painted rosettes');
 cats.forEach((c,i)=>catBody.setColorAt(i,new T.Color(catColors[c.variant])));
 catBody.instanceColor!.needsUpdate=true;

 const flyers:Flyer[]=[];
 const flightCenters:[[number,number,number,number,number],...Array<[number,number,number,number,number]>]=[
  [81,-130,12,8,4.5],[100,-130,7,18,5.5],[112,-121,7,9,5],[25,-144,6,7,5.5],[40,-100,5,6,5],
  [86,-156,9,5,4],[101,-111,7,4,6],[77,-112,7,4,4.5],
 ];
 for(let i=0;i<22;i++){
  const [cx,cz,rx,rz,height]=flightCenters[i%flightCenters.length];
  flyers.push({cx,cz,rx:rx*(i%2?.78:1),rz:rz*(i%3?.8:1),height,speed:i>=18?.13:.34+i%4*.035,phase:i*2.399,owl:i>=18,scale:i>=18?1.8:1});
 }
 const birdBodyGeo=new T.SphereGeometry(1,8,6),birdWingGeo=new T.ShapeGeometry((()=>{const s=new T.Shape();s.moveTo(0,0);s.lineTo(.25,.12);s.lineTo(.22,0);s.lineTo(.25,-.12);s.closePath();return s;})());
 const owlEyeGeo=new T.SphereGeometry(.034,7,5);
 const birdBodies=instanced(birdBodyGeo,birdMat,flyers.length,'Dusk birds and owls · bodies');
 const birdWings=instanced(birdWingGeo,wingMat,flyers.length*2,'Dusk birds and owls · flapping wings');
 const owlEyes=instanced(owlEyeGeo,owlEyeMat,flyers.length*2,'Dusk owls · amber eyes');
 flyers.forEach((f,i)=>birdBodies.setColorAt(i,new T.Color(f.owl?'#8b6a56':['#c88456','#765d53','#4e7580','#a77c54'][i%4])));
 birdBodies.instanceColor!.needsUpdate=true;

 const lanterns:[[number,number,number],...Array<[number,number,number]>]=[
  [71.4,FLOOR_Y+3.6,-111],[71.4,FLOOR_Y+3.6,-131],[91.8,FLOOR_Y+3.6,-141],
  [104,FLOOR_Y+3.8,-158],[109.9,FLOOR_Y+3.4,-119.9],[115.8,FLOOR_Y+3.4,-122.5],
  [116.8,FLOOR_Y+3.5,-117.3],[116.8,FLOOR_Y+3.5,-127.7],
 ];
 const moths=Array.from({length:28},(_,i)=>({anchor:i%lanterns.length,phase:i*2.17,radius:.32+(i%4)*.22,speed:.68+(i%5)*.11,wingPhase:i*.8,active:false}));
 const mothShape=new T.Shape();mothShape.moveTo(0,0);mothShape.quadraticCurveTo(-.10,.15,-.21,.10);mothShape.quadraticCurveTo(-.17,0,-.21,-.10);mothShape.quadraticCurveTo(-.10,-.15,0,0);mothShape.quadraticCurveTo(.10,.15,.21,.10);mothShape.quadraticCurveTo(.17,0,.21,-.10);mothShape.quadraticCurveTo(.10,-.15,0,0);
 const mothGeo=new T.ShapeGeometry(mothShape),mothMeshes=instanced(mothGeo,mothMat,moths.length,'Lantern moths · orbiting wings');
 moths.forEach((_,i)=>mothMeshes.setColorAt(i,new T.Color(mothColors[i%mothColors.length])));mothMeshes.instanceColor!.needsUpdate=true;

 const childRoutes=ambientVillagerLoops.filter(l=>l.district==='spirit-street'||l.district==='lantern-court').map(l=>({id:l.id,points:l.points}));
 const children:Walker[]=Array.from({length:6},(_,i)=>{
  const route=childRoutes[i%childRoutes.length],leg=(i*3+1)%route.points.length,point=route.points[leg];
  return {route,leg,x:point[0],z:point[1],yaw:0,speed:.78+i%3*.12,phase:i*1.91,stride:i*1.7,active:false,flagColor:i%6};
 });
 const kidBody=instanced(crowdTunicGeometry(true),kidDetail,children.length,'Children · bright festival clothes');
 const kidHeads=instanced(crowdHeadGeometry(true),kidDetail,children.length,'Children · faces');
 const kidHands=instanced(handGeo.right,skinMat,children.length*2,'Children · hands');
 const kidShoes=instanced(shoeGeo,shoeMat,children.length*2,'Children · shoes');
 const kidArms=instanced(new T.CapsuleGeometry(.035,.20,2,6),childMat,children.length*2,'Children · waving arms');
 const kidLegs=instanced(new T.CapsuleGeometry(.043,.24,2,6),childMat,children.length*2,'Children · running legs');
 const flagGeom=clearFlag(),flagPoleGeo=new T.CylinderGeometry(.012,.012,.53,5);
 const kidFlags=instanced(flagGeom,flagMat,children.length,'Children · papel picado pennants');
 const kidPoles=instanced(flagPoleGeo,flagMat,children.length,'Children · pennant sticks');
 children.forEach((c,i)=>{
  const cloth=new T.Color(childColors[c.flagColor]);kidBody.setColorAt(i,cloth);kidFlags.setColorAt(i,new T.Color(['#ed5e62','#24a99b','#e9a53a','#ad67bd','#f179b0','#53a2c0'][c.flagColor]));
  for(let side=0;side<2;side++){kidArms.setColorAt(i*2+side,cloth);kidLegs.setColorAt(i*2+side,new T.Color('#554053'));}
  kidPoles.setColorAt(i,new T.Color('#dfb257'));
 });
 for(const mesh of [kidBody,kidFlags,kidArms,kidLegs,kidPoles])if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 const childMeshes=[kidBody,kidHeads,kidFlags,kidPoles],childLimbs=[kidArms,kidLegs,kidHands,kidShoes];
 const allMeshes=[dogBody,dogLegs,dogTails,dogEyes,catBody,catTails,catMarks,birdBodies,birdWings,owlEyes,mothMeshes,...childMeshes,...childLimbs];root.add(...allMeshes);
 const vendorList=residents.filter(r=>['keeper-bakery','keeper-flower-shop','keeper-alebrije-gallery','keeper-workshop'].includes(r.id));
 const calloutMat=new T.MeshBasicMaterial({color:'#ffd574',toneMapped:false}),dotGeo=new T.SphereGeometry(.055,7,5);
 const vendorDots=instanced(dotGeo,calloutMat,vendorList.length*3,'Vendors · visual call-out sparkles');
 root.add(vendorDots);
 let lastTime=0,animationTime=0,activeWalkerCount=0,disposed=false;
 const allWalkers=[...dogs,...children];
 const actorSpheres=Array.from({length:1},()=>new T.Sphere());
 const visible=(x:number,y:number,z:number,camera?:T.Vector3,frustum?:T.Frustum)=>{
  if(frustum){actorSpheres[0].center.set(x,y,z);actorSpheres[0].radius=3.2;return frustum.intersectsSphere(actorSpheres[0]);}
  return !camera||Math.hypot(camera.x-x,camera.z-z)<ACTIVE_RADIUS;
 };
 function advance(a:Walker,dt:number,people:Walker[]){
  const target=a.route.points[(a.leg+1)%a.route.points.length],dx=target[0]-a.x,dz=target[1]-a.z,d=Math.hypot(dx,dz);
  if(d<.30){a.leg=(a.leg+1)%a.route.points.length;return;}
  const ux=dx/d,uz=dz/d,step=Math.min(d,a.speed*dt),x=a.x+ux*step,z=a.z+uz*step;
  const obstacle=solids.some(s=>x+.20>s.x0&&x-.20<s.x1&&z+.20>s.z0&&z-.20<s.z1);
  const person=people.some(b=>b!==a&&Math.hypot(b.x-x,b.z-z)<.65);
  if(!obstacle&&!person){a.x=x;a.z=z;a.yaw=Math.atan2(ux,uz);a.stride+=step*7.5;}
  else{
   const side=a.phase%2?1:-1,nx=a.x-uz*step*side,nz=a.z+ux*step*side;
   if(!solids.some(s=>nx+.20>s.x0&&nx-.20<s.x1&&nz+.20>s.z0&&nz-.20<s.z1)){a.x=nx;a.z=nz;a.yaw=Math.atan2(ux,uz);}
  }
 }
 function update(time:number,motion:number,camera?:T.Vector3,frustum?:T.Frustum){
  if(disposed)return;
  const dt=Number.isFinite(time)?Math.max(0,Math.min(.08,time-lastTime)):0;if(Number.isFinite(time))lastTime=time;
  if(motion>0)animationTime+=dt;
  const candidates=allWalkers.filter(a=>visible(a.x,FLOOR_Y+1,a.z,camera,frustum)&&(!camera||Math.hypot(camera.x-a.x,camera.z-a.z)<ACTIVE_RADIUS));
  candidates.sort((a,b)=>Math.hypot((camera?.x??0)-a.x,(camera?.z??0)-a.z)-Math.hypot((camera?.x??0)-b.x,(camera?.z??0)-b.z));
  const active=new Set(candidates.slice(0,MAX_RUNNERS));activeWalkerCount=active.size;
  dogs.forEach(d=>d.active=active.has(d));children.forEach(c=>c.active=active.has(c));
  if(motion>0&&dt>0)for(const a of active)advance(a,dt,allWalkers);
  let dogVisible=false;
  dogs.forEach((d,i)=>{
   const vis=visible(d.x,FLOOR_Y+.42,d.z,camera,frustum);dogVisible||=vis;
   if(!vis){clear(dogBody,i);clear(dogTails,i);clear(dogEyes,i*2);clear(dogEyes,i*2+1);for(let k=0;k<4;k++)clear(dogLegs,i*4+k);return;}
   const gait=motion?Math.sin(animationTime*8+d.phase):0;
   pose(dogBody,i,d.x,FLOOR_Y,d.z,1,1,1,d.yaw);
   pose(dogTails,i,d.x,FLOOR_Y+.48,d.z-.43,.80,.8,.8,d.yaw,Math.sin(animationTime*5+d.phase)*.42);
   for(let k=0;k<4;k++){const side=k%2?1:-1,row=k<2?1:-1;pose(dogLegs,i*4+k,d.x+side*.17,FLOOR_Y+.18,d.z+row*.23,.82,.8,.82,d.yaw,gait*(k%2?1:-1));}
   for(let k=0;k<2;k++)pose(dogEyes,i*2+k,d.x+(k?1:-1)*.078,FLOOR_Y+.46,d.z+.432,.7,.7,.7,d.yaw);
  });
  dogBody.visible=dogLegs.visible=dogTails.visible=dogEyes.visible=dogVisible;

  let catVisible=false;
  cats.forEach((c,i)=>{
   const vis=visible(c.x,c.y+.45,c.z,camera,frustum);catVisible||=vis;c.active=vis;
   if(!vis){clear(catBody,i);clear(catTails,i);for(let k=0;k<3;k++)clear(catMarks,i*3+k);return;}
   const step=motion?Math.sin(animationTime*.55+c.phase)*.10:0;
   pose(catBody,i,c.x+step,c.y,c.z,1,1,1,Math.sin(animationTime*.25+c.phase)*.08);
   pose(catTails,i,c.x+step,c.y+.38,c.z-.28,.7,.7,.7,Math.sin(animationTime*1.5+c.phase)*.48);
   for(let k=0;k<3;k++)pose(catMarks,i*3+k,c.x+step+(k-1)*.12,c.y+.30,c.z+(k%2?-.03:.12),.8,.8,.8,0);
  });catBody.visible=catTails.visible=catMarks.visible=catVisible;

  let birdVisible=false;
  flyers.forEach((f,i)=>{
   const ang=animationTime*f.speed+f.phase,x=f.cx+Math.cos(ang)*f.rx,z=f.cz+Math.sin(ang)*f.rz,y=FLOOR_Y+f.height+Math.sin(ang*2)*.55;
   const yaw=Math.atan2(-Math.sin(ang)*f.rx,Math.cos(ang)*f.rz),vis=visible(x,y,z,camera,frustum);birdVisible||=vis;
   if(!vis){clear(birdBodies,i);clear(birdWings,i*2);clear(birdWings,i*2+1);clear(owlEyes,i*2);clear(owlEyes,i*2+1);return;}
   const flap=Math.sin(animationTime*(f.owl?2.8:7.6)+f.phase)*.38*f.scale;
   pose(birdBodies,i,x,y,z,f.scale,f.scale,f.scale,yaw);
   pose(birdWings,i*2,x-.13*f.scale,y+.02,z,.85*f.scale,.9*f.scale,.8*f.scale,yaw,flap);
   pose(birdWings,i*2+1,x+.13*f.scale,y+.02,z,.85*f.scale,.9*f.scale,.8*f.scale,yaw,-flap);
   if(f.owl){pose(owlEyes,i*2,x-.035*f.scale,y+.025*f.scale,z+.087*f.scale,1.5*f.scale,1.5*f.scale,1.5*f.scale,yaw);pose(owlEyes,i*2+1,x+.035*f.scale,y+.025*f.scale,z+.087*f.scale,1.5*f.scale,1.5*f.scale,1.5*f.scale,yaw);}
   else{clear(owlEyes,i*2);clear(owlEyes,i*2+1);}
  });birdBodies.visible=birdWings.visible=owlEyes.visible=birdVisible;

  let mothVisible=false;
  moths.forEach((m,i)=>{
   const [x0,y0,z0]=lanterns[m.anchor],a=animationTime*m.speed+m.phase,x=x0+Math.cos(a)*m.radius,y=y0+.35+Math.sin(a*1.8)*.52,z=z0+Math.sin(a)*m.radius;
   const vis=visible(x,y,z,camera,frustum);m.active=vis;mothVisible||=vis;
   if(!vis){clear(mothMeshes,i);return;}
   pose(mothMeshes,i,x,y,z,.65+Math.abs(Math.sin(animationTime*8+m.wingPhase))*.5,.65,.65,camera?Math.atan2(camera.x-x,camera.z-z):Math.atan2(x0-x,z0-z));
  });mothMeshes.visible=mothVisible;

  let childVisible=false;
  children.forEach((c,i)=>{
   const vis=visible(c.x,FLOOR_Y+1,c.z,camera,frustum);childVisible||=vis;
    if(!vis){for(const m of childMeshes)clear(m,i);for(const m of childLimbs){clear(m,i*2);clear(m,i*2+1);}return;}
    const run=c.active?Math.sin(c.stride):0,bob=Math.abs(run)*.024,yaw=c.yaw,s=.70+(i%3)*.03;
    const cy=Math.cos(yaw),sy=Math.sin(yaw);
    const part=(m:T.InstancedMesh,slot:number,x:number,y:number,z:number,sx:number,syScale:number,sz:number,tilt=0)=>
     pose(m,slot,c.x+(x*cy+z*sy)*s,FLOOR_Y+y*s,c.z+(z*cy-x*sy)*s,sx*s,syScale*s,sz*s,yaw,tilt);
    part(kidBody,i,0,bob,0,1,1,1);
    part(kidHeads,i,0,1.515+bob,0,1.12,1.10,1.10);
    for(let k=0;k<2;k++){
     const side=k?1:-1,index=i*2+k,armTilt=k?-1.0+Math.sin(animationTime*8+c.phase)*.10:run*.38;
     const legTilt=run*side*.36,footZ=Math.sin(legTilt)*-.36,footLift=c.active?Math.max(0,Math.cos(c.stride+k*Math.PI))*.09:0;
     part(kidArms,index,side*.19,1.25+bob-Math.cos(armTilt)*.19,-Math.sin(armTilt)*.19,1.45,1.5,1.45,armTilt);
     part(kidHands,index,side*.19,1.25+bob-Math.cos(armTilt)*.38,-Math.sin(armTilt)*.38,.82,.82,.82,armTilt*.55);
     part(kidLegs,index,side*.095,.42+bob+footLift*.5,footZ*.5,1.55,2.38,1.55,legTilt);
     part(kidShoes,index,side*.095,footLift,footZ,1,1,1);
    }
    const flagAngle=-1.0+Math.sin(animationTime*8+c.phase)*.10;
    const flagY=1.21+bob-Math.cos(flagAngle)*.38,flagZ=-Math.sin(flagAngle)*.38+.025;
    part(kidPoles,i,.19,flagY+.19,flagZ,1,.90,1);
    part(kidFlags,i,.19,flagY+.25,flagZ,1,1,1,Math.sin(animationTime*2+c.phase)*.08);
  });
   for(const m of [...childMeshes,...childLimbs])m.visible=childVisible;

  vendorList.forEach((vendor,i)=>{
   const phase=animationTime*.46+vendor.phase,call=Math.max(0,Math.sin(phase))**3;
   if(motion){vendor.arms[1].rotation.z=-.14-call*(.64+Math.sin(animationTime*8+vendor.phase)*.16);vendor.elbows[1].rotation.x=-.28-call*(.8+Math.sin(animationTime*7+vendor.phase)*.16);vendor.head.rotation.x=-.06-call*.08;}
   const pos=vendor.group.position;
   for(let k=0;k<3;k++){
    const visibleDot=call>.20;
    if(!visibleDot){clear(vendorDots,i*3+k);continue;}
    const spread=(k-1)*.13,scaleDot=call*(k===1?1:.78);
    pose(vendorDots,i*3+k,pos.x+.38+spread,pos.y+2.34+Math.sin(animationTime*5+i+k)*.035,pos.z+.10,.8*scaleDot,.8*scaleDot,.8*scaleDot,vendor.group.rotation.y);
   }
  });vendorDots.visible=vendorList.length>0;
  for(const mesh of allMeshes)mesh.instanceMatrix.needsUpdate=true;vendorDots.instanceMatrix.needsUpdate=true;
 }
 update(0,0);
 return {
  root,dogs,cats,flyers,moths,children,vendors:vendorList,maxActiveWalkers:MAX_RUNNERS,
  get activeWalkerCount(){return activeWalkerCount;},
  update,
  dispose(){if(disposed)return;disposed=true;root.removeFromParent();allMeshes.concat(vendorDots).forEach(m=>m.dispose());
   [dogMat,dogTailMat,catMat,catMarkMat,darkMat,birdMat,wingMat,owlEyeMat,childMat,skinMat,kidDetail,shoeMat,flagMat,mothMat,calloutMat].forEach(m=>m.dispose());
   [dogGeom,dogLegGeo,dogTailGeo,dogEyeGeo,catBodyGeo,catTailGeo,catMarkGeo,birdBodyGeo,birdWingGeo,owlEyeGeo,mothGeo,flagGeom,flagPoleGeo,kidBody.geometry,kidHeads.geometry,kidArms.geometry,kidLegs.geometry,vendorDots.geometry].forEach(g=>g.dispose());
  },
 };
}
