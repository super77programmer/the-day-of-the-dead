import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {sampleStreetWalker,streetLegPose,streetWalkers} from './street-neighbor-motion.mjs';
import {residentTorsoGeometry,residentLimbGeometry} from './character-geometry.mjs';

const contactPixels=new Uint8Array(32*32*4);
for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5);contactPixels[i]=contactPixels[i+1]=contactPixels[i+2]=19;contactPixels[i+3]=Math.round(Math.max(0,1-r)**2*100);}
const contactMap=new T.DataTexture(contactPixels,32,32);contactMap.needsUpdate=true;
const contactGeometry=new T.PlaneGeometry(1,1);
const contactMaterial=new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
const groundRotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);

/** Local sidewalk batches preserve the crowd while allowing native culling. */
export function buildStreetNeighbors(parent:T.Group,p:Palette,walkers=streetWalkers){
  const root=new T.Group();root.name='Residents of the surrounding town';root.userData.residentCount=walkers.length;parent.add(root);
  const groups=new Map<string,typeof walkers>();
  for(const walker of walkers){
    const key=Math.floor(walker.x/40)+':'+Math.floor(walker.z/40);
    const neighbors=groups.get(key)??[];neighbors.push(walker);groups.set(key,neighbors);
  }
  const cells=[...groups.values()].flatMap(group=>Array.from({length:Math.ceil(group.length/12)},(_,i)=>buildResidentCell(root,p,group.slice(i*12,i*12+12))));
  return {update(time:number,motion:boolean,camera:T.Vector3){cells.forEach(cell=>cell.update(time,motion,camera));}};
}
function buildResidentCell(parent:T.Group,p:Palette,walkers=streetWalkers){
  const root=new T.Group();root.name='Local resident cell';parent.add(root);
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.76});
  const sphere=new T.SphereGeometry(1,12,9),lowSphere=new T.SphereGeometry(1,6,4),cylinder=residentLimbGeometry();
  const merge=(pieces:T.BufferGeometry[])=>{const result=mergeGeometries(pieces,false)!;pieces.forEach(piece=>piece.dispose());return result;};
  const torso=residentTorsoGeometry();
  const shoe=merge([
    new T.BoxGeometry(.132,.038,.235).translate(0,.019,.0475),
    new T.SphereGeometry(1,8,5).scale(.068,.045,.118).translate(0,.048,.045),
  ]);
  // All gait/errand poses fit these authored sidewalk bounds. Supplying the
  // complete envelope avoids stale instance bounds without disabling culling.
  const routeBounds=new T.Box3();
  for(const {sidewalk:[minX,maxX,minZ,maxZ]} of walkers){routeBounds.expandByPoint(new T.Vector3(minX,0,minZ));routeBounds.expandByPoint(new T.Vector3(maxX,2.2,maxZ));}
  const routeSphere=routeBounds.getBoundingSphere(new T.Sphere());
  function batch(name:string,geometry:T.BufferGeometry,count:number,batchMaterial:T.Material=material){
    const object=new T.InstancedMesh(geometry,batchMaterial,count*walkers.length);
    object.name='Street residents '+name;object.instanceMatrix.setUsage(T.DynamicDrawUsage);
    object.castShadow=false;object.receiveShadow=true;object.boundingSphere=routeSphere.clone();
    object.userData.cityZone='street-neighbors';object.userData.instancesPerResident=count;object.userData.residentIds=walkers.map(w=>w.id);root.add(object);return object;
  }
  const skin=batch('skin',sphere,10),faces=batch('hair and faces',sphere,21),shirts=batch('shirts',torso,1);
  const arms=batch('arms',cylinder,4),legs=batch('trousers',cylinder,5),shoes=batch('shoes',shoe,2);
  const contacts=batch('contact shadows',contactGeometry,1,contactMaterial);contacts.receiveShadow=false;
  const batches=[skin,faces,shirts,arms,legs,shoes,contacts],indices=new Map<T.InstancedMesh,number>();
  const skins=[0xa66b49,0xc18a61,0x89583f,0xd3a079].map(color=>new T.Color(color));
  const hairColors=[p.iron.color,p.wood.color,new T.Color('#484039'),new T.Color('#65554a')];
  const shirtColors=[p.teal.color,p.rose.color,p.cream.color,p.ochre.color,p.blue.color,p.green.color,p.terra.color,p.cream.color,p.blue.color,p.rose.color];
  const trouserColors=[p.dark.color,p.blue.color,p.iron.color,new T.Color('#665449')];
  const shoeColors=[p.wood.color,p.iron.color,new T.Color('#685747')];
  const eyeWhite=new T.Color('#e2d7c3'),mouth=new T.Color('#804c43');
  const position=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);
  const direction=new T.Vector3(),boneRotation=new T.Quaternion(),rotation=new T.Quaternion(),yawRotation=new T.Quaternion();
  let actorX=0,actorZ=0,actorScale=1,cos=1,sin=0,colorise=true;
  function emit(object:T.InstancedMesh,x:number,y:number,z:number,sx:number,sy:number,sz:number,color:T.Color,localRotation?:T.Quaternion){
    const index=indices.get(object)!;indices.set(object,index+1);
    position.set(actorX+(x*cos+z*sin)*actorScale,.035+y*actorScale,actorZ+(-x*sin+z*cos)*actorScale);
    scale.set(sx*actorScale,sy*actorScale,sz*actorScale);rotation.copy(yawRotation);
    if(localRotation)rotation.multiply(localRotation);
    matrix.compose(position,rotation,scale);object.setMatrixAt(index,matrix);
    if(colorise)object.setColorAt(index,color);
  }
  function bone(object:T.InstancedMesh,ax:number,ay:number,az:number,bx:number,by:number,bz:number,radius:number,color:T.Color){
    direction.set(bx-ax,by-ay,bz-az);const length=direction.length();
    boneRotation.setFromUnitVectors(up,direction.divideScalar(length));
    emit(object,(ax+bx)/2,(ay+by)/2,(az+bz)/2,radius,length,radius,color,boneRotation);
  }
  function pose(time:number){
    batches.forEach(object=>indices.set(object,0));
    for(const walker of walkers){
      const walk=sampleStreetWalker(walker,time),variant=walker.variant,skinColor=skins[variant%skins.length];
      const hair=hairColors[variant%hairColors.length],shirt=shirtColors[variant],trousers=trouserColors[variant%trouserColors.length];
      actorX=walk.x;actorZ=walk.z;actorScale=walker.height/1.742;cos=Math.cos(walk.yaw);sin=Math.sin(walk.yaw);
      yawRotation.setFromAxisAngle(up,walk.yaw);
      const bob=-Math.abs(Math.sin(walk.gait))*.008*walk.strength,headY=1.59+bob;
      emit(contacts,0,.003,0,.65,.48,1,eyeWhite,groundRotation);
      emit(shirts,0,bob,0,1,1,1,shirt);
      emit(legs,0,.86+bob,0,.166,.12,.127,trousers);
      emit(skin,0,1.43+bob,0,.050,.075,.050,skinColor);
      emit(skin,0,headY,0,.099,.13,.10,skinColor);
      emit(skin,0,headY-.075,.012,.075,.058,.077,skinColor);
      emit(skin,0,headY-.017,.108,.015,.022,.020,skinColor);
      emit(faces,0,headY+.077,-.022,.103,.074,.10,hair);
      emit(faces,0,headY+(variant%3===1?-.012:.005),-.069,.096,variant%3===1?.12:.085,.048,hair);
      for(let lock=0;lock<3;lock++)emit(faces,(lock-1)*.048,headY+.087-Math.sin(lock+variant)*.008,.027,.039,.036,.062,hair);
      for(const side of [-1,1])emit(faces,side*.054,1.312+bob,.112,.047,.014,.025,p.cream.color);
      for(const yy of [1.04,1.13,1.22])emit(faces,0,yy+bob,.138,.007,.009,.004,p.gold?.color??eyeWhite);
      for(const side of [-1,1]){
        emit(skin,side*.101,headY-.004,0,.014,.027,.018,skinColor);
        emit(skin,side*.053,headY-.026,.080,.032,.022,.022,skinColor);
        emit(faces,side*.033,headY+.014,.097,.016,.011,.005,eyeWhite);
        emit(faces,side*.033,headY+.014,.103,.007,.008,.002,hair);
        emit(faces,side*.033,headY+.014,.105,.0038,.006,.0015,p.iron.color);
        emit(faces,side*.030,headY+.017,.107,.002,.0025,.001,eyeWhite);
        emit(faces,side*.034,headY+.040,.094,.019,.004,.005,hair);
        const gait=walk.gait+(side===1?Math.PI:0),leg=streetLegPose(gait,walk.strength,bob),hipX=side*.095;
        bone(legs,hipX,leg.hipY,0,hipX,leg.kneeY,leg.kneeZ,.071,trousers);
        bone(legs,hipX,leg.kneeY,leg.kneeZ,hipX,leg.ankleY,leg.footZ,.057,trousers);
        emit(shoes,hipX,leg.lift,leg.footZ,1,1,1,shoeColors[variant%shoeColors.length]);
        // The arm on a forward leg swings back, with a small natural elbow bend.
        const armSwing=-Math.sin(gait)*.27*walk.strength,shoulderY=1.285+bob,elbowY=shoulderY-.27*Math.cos(armSwing),elbowZ=.27*Math.sin(armSwing);
        const forearm=armSwing+.12,wristY=elbowY-.245*Math.cos(forearm),wristZ=elbowZ+.245*Math.sin(forearm);
        bone(arms,side*.202,shoulderY,0,side*.222,elbowY,elbowZ,.056,shirt);
        bone(arms,side*.222,elbowY,elbowZ,side*.228,wristY,wristZ,.042,skinColor);
        emit(skin,side*.228,wristY-.024,wristZ+.006,.040,.056,.030,skinColor);
      }
      emit(faces,0,headY-.060,.092,.019,.004,.006,mouth);
    }
    for(const object of batches){object.instanceMatrix.needsUpdate=true;if(colorise)object.instanceColor!.needsUpdate=true;}
    colorise=false;
  }
  pose(0);
  let elapsed=0,lastTime=0,lastPose=0,distant=false;
  return {update(time:number,motion:boolean,camera:T.Vector3){
    const distance=routeBounds.distanceToPoint(camera);
    // Hysteresis makes detail changes infrequent and well beyond close viewing.
    const nextDistant=distant?distance>24:distance>30;
    if(nextDistant!==distant){distant=nextDistant;skin.geometry=faces.geometry=distant?lowSphere:sphere;}
    const nearby=distance<72;
    const delta=Number.isFinite(time)?Math.max(0,time-lastTime):0;
    if(Number.isFinite(time))lastTime=time;
    if(!motion)return;
    elapsed+=delta;if(nearby&&(!distant||elapsed-lastPose>=.1)){pose(elapsed);lastPose=elapsed;}
  }};
}
