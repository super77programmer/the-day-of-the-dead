import {createNpcCrowd} from './npc-behavior.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {streetLegPose,streetWalkers} from './street-neighbor-motion.mjs';
import {instancedFace,crowdDetailMaterial,crowdHairMaterial,crowdSkinMaterial} from '../characters/human';

/** Ordinary-clothed town neighbors with stateful multi-agent AI (greeting, conversations, errands) in six instanced draws. */
export function buildStreetNeighbors(parent:T.Group,p:Palette,walkers=streetWalkers){
  const root=new T.Group();root.name='Residents of the surrounding town';parent.add(root);
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
  const sphere=new T.SphereGeometry(1,10,7),cylinder=new T.CylinderGeometry(1,1,1,8);
  const merge=(pieces:T.BufferGeometry[])=>{const result=mergeGeometries(pieces,false)!;pieces.forEach(piece=>piece.dispose());return result;};
  const torso=merge([
    new T.CylinderGeometry(.175,.164,.42,10).scale(1,1,.8).translate(0,1.105,0),
    new T.SphereGeometry(1,10,6).scale(.197,.09,.145).translate(0,1.29,0),
  ]);
  const shoe=merge([
    new T.BoxGeometry(.132,.038,.235).translate(0,.019,.0475),
    new T.SphereGeometry(1,8,5).scale(.068,.045,.118).translate(0,.048,.045),
  ]);
  const routeBounds=new T.Box3();
  for(const {sidewalk:[minX,maxX,minZ,maxZ]} of walkers){routeBounds.expandByPoint(new T.Vector3(minX,0,minZ));routeBounds.expandByPoint(new T.Vector3(maxX,2.2,maxZ));}
  const routeSphere=routeBounds.getBoundingSphere(new T.Sphere());
  function batch(name:string,geometry:T.BufferGeometry,count:number,mat:T.Material=material){
    const object=new T.InstancedMesh(geometry,mat,count*walkers.length);
    object.name='Street residents '+name;object.instanceMatrix.setUsage(T.DynamicDrawUsage);
    object.castShadow=false;object.receiveShadow=true;object.boundingSphere=routeSphere.clone();
    object.userData.cityZone='street-neighbors';root.add(object);return object;
  }
  // The head is one sculpted face shared by the crowd: skin, hair in two styles, and the eyes, brows and lips.
  const face=instancedFace(0,{feminine:false,styles:['crop','bun']});
  // Walkers use 80% of the shared face (set per instance, so the cached face geometry is never copied): a 1.7 m walker's head reads as a person's, not a doll's.
  const HEAD_SCALE=.8;
  const skin=batch('skin',sphere,3,crowdSkinMaterial),headSkin=batch('head skin',face.skin,1,crowdSkinMaterial);
  const hairCrop=batch('hair crop',face.hair.crop!,1,crowdHairMaterial),hairBun=batch('hair bun',face.hair.bun!,1,crowdHairMaterial);
  const faces=batch('faces',face.detail,1,crowdDetailMaterial),shirts=batch('shirts',torso,1);
  const arms=batch('arms',cylinder,4),legs=batch('trousers',cylinder,5),shoes=batch('shoes',shoe,2);
  // A contact shadow under each walker: a flat, transparent disc, one instanced draw for the crowd.
  const contacts=batch('contact shadows',new T.CircleGeometry(.3,14).rotateX(-Math.PI/2),1,new T.MeshBasicMaterial({color:'#140a06',transparent:true,opacity:.3,depthWrite:false}));
  contacts.renderOrder=-1;contacts.castShadow=false;contacts.receiveShadow=false;
  const batches=[skin,headSkin,hairCrop,hairBun,faces,shirts,arms,legs,shoes,contacts],indices=new Map<T.InstancedMesh,number>();
  const skins=[0xa66b49,0xc18a61,0x89583f,0xd3a079].map(color=>new T.Color(color));
  const hairColors=[p.iron.color,p.wood.color,new T.Color('#484039'),new T.Color('#65554a')];
  const shirtColors=[p.teal.color,p.rose.color,p.cream.color,p.ochre.color,p.blue.color,p.green.color,p.terra.color,new T.Color('#7c3a8a'),new T.Color('#e0683c'),new T.Color('#2d958c')];
  const trouserColors=[p.dark.color,p.blue.color,p.iron.color,new T.Color('#5a483e'),new T.Color('#3b3248')];
  const shoeColors=[p.wood.color,p.iron.color,new T.Color('#685747')];
  const keepVertexColours=new T.Color(1,1,1),headQuat=new T.Quaternion();
  const position=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);
  const direction=new T.Vector3(),boneRotation=new T.Quaternion(),rotation=new T.Quaternion(),yawRotation=new T.Quaternion();
  let actorX=0,actorZ=0,actorScale=1,cos=1,sin=0,colorise=true;

  const behavior=createNpcCrowd(walkers),agents=behavior.agents;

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


  function renderPose(time:number){
    batches.forEach(object=>indices.set(object,0));
    for(let i=0;i<walkers.length;i++){
      const walker=walkers[i],agent=agents[i],variant=walker.variant,skinColor=skins[variant%skins.length];
      const hair=hairColors[variant%hairColors.length],shirt=shirtColors[variant],trousers=trouserColors[variant%trouserColors.length];
      actorX=agent.x;actorZ=agent.z;actorScale=walker.height/1.742;cos=Math.cos(agent.yaw);sin=Math.sin(agent.yaw);
      yawRotation.setFromAxisAngle(up,agent.yaw);
      const bob=-Math.abs(Math.sin(agent.gait))*.008*agent.strength,headY=1.59+bob;
      const headLook=agent.headYaw;
      emit(contacts,0,-.03,0,.3,1,.3,keepVertexColours);
      emit(shirts,0,bob,0,1,1,1,shirt);
      emit(legs,0,.86+bob,0,.166,.12,.127,trousers);
      emit(skin,0,1.43+bob,0,.050,.075,.050,skinColor);
      // The head turns with the look direction. Its hair is one of two styles; the other batch is held at zero.
      headQuat.setFromAxisAngle(up,headLook);
      emit(headSkin,0,headY,0,HEAD_SCALE,HEAD_SCALE,HEAD_SCALE,skinColor,headQuat);
      const styleIndex=i%2;
      emit(styleIndex?hairBun:hairCrop,0,headY,0,HEAD_SCALE,HEAD_SCALE,HEAD_SCALE,hair,headQuat);
      emit(styleIndex?hairCrop:hairBun,0,headY,0,0,0,0,hair,headQuat);
      emit(faces,0,headY,0,HEAD_SCALE,HEAD_SCALE,HEAD_SCALE,keepVertexColours,headQuat);
      for(const side of [-1,1]){
        const gait=agent.gait+(side===1?Math.PI:0),leg=streetLegPose(gait,agent.strength,bob),hipX=side*.095;
        bone(legs,hipX,leg.hipY,0,hipX,leg.kneeY,leg.kneeZ,.071,trousers);
        bone(legs,hipX,leg.kneeY,leg.kneeZ,hipX,leg.ankleY,leg.footZ,.057,trousers);
        emit(shoes,hipX,leg.lift,leg.footZ,1,1,1,shoeColors[variant%shoeColors.length]);
        // Blend walking swing, peer conversational gesturing, and friendly greeting waves.
        const greeting=Math.max(0,(agent.wave-.28)/.72),greetRaise=side===1?greeting*2.2:0;
        const peerGesture=agent.mode==='converse'?Math.sin(time*4.2+variant+side)*.28*agent.wave:0;
        const armSwing=-Math.sin(gait)*.30*agent.strength+(1-agent.strength)*Math.sin(time*1.3+variant+side)*.06+greetRaise+peerGesture;
        const armOut=side*(.202+(1-agent.strength)*.015+(side===1?agent.wave*.05:0));
        const shoulderY=1.285+bob,elbowY=shoulderY-.27*Math.cos(armSwing),elbowZ=.27*Math.sin(armSwing);
        const forearm=side===1&&greeting>0?armSwing+1.8*Math.min(1,greeting*5)+Math.sin(time*5.5+variant)*.08*greeting:armSwing+.16+(1-agent.strength)*.22;
        const wristY=elbowY-.245*Math.cos(forearm),wristZ=elbowZ+.245*Math.sin(forearm);
        bone(arms,armOut,shoulderY,0,side*.224+(side===1?agent.wave*.03:0),elbowY,elbowZ,.056,shirt);
        bone(arms,side*.224+(side===1?agent.wave*.03:0),elbowY,elbowZ,side*.230+(side===1?agent.wave*.06:0),wristY,wristZ,.042,skinColor);
        emit(skin,side*.230+(side===1?agent.wave*.06:0),wristY-.024,wristZ+.006,.040,.056,.030,skinColor);
      }
    }
    for(const object of batches){object.instanceMatrix.needsUpdate=true;if(colorise)object.instanceColor!.needsUpdate=true;}
    colorise=false;
  }
  renderPose(0);
  let elapsed=0,lastTime=0;
  return {root,faces:face.audit,sphere:routeSphere,setObstacles(obstacles:Parameters<typeof behavior.setObstacles>[0]){behavior.setObstacles(obstacles);renderPose(elapsed);},agents,update(time:number,motion:boolean,camera:T.Vector3){
    const nearby=walkers.some(walker=>(walker.x-camera.x)**2+(walker.z-camera.z)**2<(48+walker.reach)**2);
    const delta=Number.isFinite(time)?Math.max(0,time-lastTime):0;
    if(Number.isFinite(time))lastTime=time;
    if(!motion)return;
    elapsed+=Math.min(delta,.08);
    if(nearby){behavior.step(delta,camera);renderPose(elapsed);}
  }};
}
