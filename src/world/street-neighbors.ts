import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {sampleStreetWalker,streetBodyClearance,streetLegPose,streetWalkers} from './street-neighbor-motion.mjs';

const TAU=Math.PI*2;
function wrapAngle(a:number){while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;}
function lerpAngle(a:number,b:number,t:number){return a+wrapAngle(b-a)*t;}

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
  function batch(name:string,geometry:T.BufferGeometry,count:number){
    const object=new T.InstancedMesh(geometry,material,count*walkers.length);
    object.name='Street residents '+name;object.instanceMatrix.setUsage(T.DynamicDrawUsage);
    object.castShadow=false;object.receiveShadow=true;object.boundingSphere=routeSphere.clone();
    object.userData.cityZone='street-neighbors';root.add(object);return object;
  }
  const skin=batch('skin',sphere,7),faces=batch('hair and faces',sphere,9),shirts=batch('shirts',torso,1);
  const arms=batch('arms',cylinder,4),legs=batch('trousers',cylinder,5),shoes=batch('shoes',shoe,2);
  const batches=[skin,faces,shirts,arms,legs,shoes],indices=new Map<T.InstancedMesh,number>();
  const skins=[0xa66b49,0xc18a61,0x89583f,0xd3a079].map(color=>new T.Color(color));
  const hairColors=[p.iron.color,p.wood.color,new T.Color('#484039'),new T.Color('#65554a')];
  const shirtColors=[p.teal.color,p.rose.color,p.cream.color,p.ochre.color,p.blue.color,p.green.color,p.terra.color,new T.Color('#7c3a8a'),new T.Color('#e0683c'),new T.Color('#2d958c')];
  const trouserColors=[p.dark.color,p.blue.color,p.iron.color,new T.Color('#5a483e'),new T.Color('#3b3248')];
  const shoeColors=[p.wood.color,p.iron.color,new T.Color('#685747')];
  const eyeWhite=new T.Color('#e2d7c3'),mouth=new T.Color('#804c43');
  const position=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);
  const direction=new T.Vector3(),boneRotation=new T.Quaternion(),rotation=new T.Quaternion(),yawRotation=new T.Quaternion();
  let actorX=0,actorZ=0,actorScale=1,cos=1,sin=0,colorise=true;

  type AgentMode='walk'|'greet'|'converse'|'errand';
  const agents=walkers.map((walker,i)=>{
    const init=sampleStreetWalker(walker,0);
    return {
      x:init.x,z:init.z,yaw:init.yaw,gait:init.gait,strength:init.strength,
      mode:'walk' as AgentMode,
      modeTimer:0,
      cooldown:0,
      errandNext:5+(i*2.7)%9,
      chatPartner:-1,
      headYaw:0,
      headPitch:0,
      wave:0,
      clock:0,
    };
  });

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

  function stepAI(dt:number,camera:T.Vector3){
    if(dt<=0)return;
    const simStep=Math.min(dt,.1);
    for(let i=0;i<walkers.length;i++){
      const w=walkers[i],a=agents[i];
      a.cooldown=Math.max(0,a.cooldown-simStep);
      a.modeTimer=Math.max(0,a.modeTimer-simStep);
      a.errandNext-=simStep;

      const camDx=camera.x-a.x,camDz=camera.z-a.z,camDist=Math.hypot(camDx,camDz);
      // 1. Visitor proximity awareness: greet the approaching visitor politely.
      if(camDist<4.6&&a.mode!=='greet'&&a.cooldown<=0){
        a.mode='greet';a.modeTimer=3.2;a.chatPartner=-1;
      }else if(a.mode==='greet'&&(camDist>6.2||(a.modeTimer<=0&&camDist>3.2))){
        a.mode='walk';a.cooldown=4.5;
      }

      // 2. Peer social conversation: pause to chat briefly when meeting a neighbor on the same street.
      if(a.mode==='walk'&&a.cooldown<=0){
        for(let j=i+1;j<walkers.length;j++){
          const b=agents[j],wb=walkers[j];
          if(wb.corridor!==w.corridor||b.mode!=='walk'||b.cooldown>0)continue;
          const dist=Math.hypot(b.x-a.x,b.z-a.z);
          if(dist<2.05&&dist>.45){
            a.mode='converse';a.modeTimer=3.8;a.chatPartner=j;
            b.mode='converse';b.modeTimer=3.8;b.chatPartner=i;
            break;
          }
        }
      }
      if(a.mode==='converse'&&a.modeTimer<=0){
        a.mode='walk';a.cooldown=7.5;a.chatPartner=-1;
      }

      // 3. Natural errand / lantern-admiring pause along the sidewalk.
      if(a.mode==='walk'&&a.errandNext<=0){
        a.mode='errand';a.modeTimer=2.4+(i%3)*.6;
        a.errandNext=9+(i*3.1)%8;
      }else if(a.mode==='errand'&&a.modeTimer<=0){
        a.mode='walk';
      }

      const targetPose=sampleStreetWalker(w,a.clock);
      let desiredYaw=targetPose.yaw;
      let targetStrength=0;
      let desiredHeadYaw=Math.sin(a.clock*.85+w.variant*1.7)*.18;
      let desiredHeadPitch=0;
      let desiredWave=0;

      if(a.mode==='greet'){
        const angleToCam=Math.atan2(camDx,camDz);
        desiredYaw=lerpAngle(a.yaw,angleToCam,.55);
        desiredHeadYaw=T.MathUtils.clamp(wrapAngle(angleToCam-a.yaw),-.62,.62);
        desiredHeadPitch=-.06;
        desiredWave=1;
      }else if(a.mode==='converse'&&a.chatPartner>=0){
        const partner=agents[a.chatPartner];
        const angleToPeer=Math.atan2(partner.x-a.x,partner.z-a.z);
        desiredYaw=angleToPeer;
        desiredHeadYaw=Math.sin(a.clock*2.1+i)*.12;
        desiredHeadPitch=Math.sin(a.clock*3.4+i)*.05;
        desiredWave=.35;
      }else if(a.mode==='errand'){
        desiredHeadYaw=Math.sin(a.modeTimer*1.5+i)*.32;
        desiredHeadPitch=.14;
      }else{
        a.clock+=simStep;
        const nextPose=sampleStreetWalker(w,a.clock);
        const minX=w.sidewalk[0]+streetBodyClearance,maxX=w.sidewalk[1]-streetBodyClearance;
        const minZ=w.sidewalk[2]+streetBodyClearance,maxZ=w.sidewalk[3]-streetBodyClearance;
        a.x=T.MathUtils.clamp(nextPose.x,minX,maxX);
        a.z=T.MathUtils.clamp(nextPose.z,minZ,maxZ);
        desiredYaw=nextPose.yaw;
        targetStrength=nextPose.strength;
        desiredHeadYaw=Math.sin(a.clock*.85+w.variant*1.7)*(.18-.10*targetStrength);
      }

      a.yaw=lerpAngle(a.yaw,desiredYaw,Math.min(1,simStep*5.5));
      a.strength+=(targetStrength-a.strength)*Math.min(1,simStep*7);
      a.headYaw+=(desiredHeadYaw-a.headYaw)*Math.min(1,simStep*6);
      a.headPitch+=(desiredHeadPitch-a.headPitch)*Math.min(1,simStep*5);
      a.wave+=(desiredWave-a.wave)*Math.min(1,simStep*6);
      a.gait+=simStep*(a.strength>.15?4.8:.9);
    }
  }

  function renderPose(time:number){
    batches.forEach(object=>indices.set(object,0));
    for(let i=0;i<walkers.length;i++){
      const walker=walkers[i],agent=agents[i],variant=walker.variant,skinColor=skins[variant%skins.length];
      const hair=hairColors[variant%hairColors.length],shirt=shirtColors[variant],trousers=trouserColors[variant%trouserColors.length];
      actorX=agent.x;actorZ=agent.z;actorScale=walker.height/1.742;cos=Math.cos(agent.yaw);sin=Math.sin(agent.yaw);
      yawRotation.setFromAxisAngle(up,agent.yaw);
      const bob=-Math.abs(Math.sin(agent.gait))*.008*agent.strength,headY=1.59+bob;
      const headLook=agent.headYaw,lookCos=Math.cos(headLook),lookSin=Math.sin(headLook);
      emit(shirts,0,bob,0,1,1,1,shirt);
      emit(legs,0,.86+bob,0,.166,.12,.127,trousers);
      emit(skin,0,1.43+bob,0,.050,.075,.050,skinColor);
      emit(skin,0,headY,0,.099,.13,.10,skinColor);
      emit(skin,lookSin*.108,headY-.017+agent.headPitch*.04,lookCos*.108,.015,.022,.020,skinColor);
      emit(faces,-lookSin*.022,headY+.077,-lookCos*.022,.103,.074,.10,hair);
      emit(faces,-lookSin*.069,headY+(variant%3===1?-.012:.005),-lookCos*.069,.096,variant%3===1?.12:.085,.048,hair);
      for(const side of [-1,1]){
        emit(skin,side*.101*lookCos,headY-.004,-side*.101*lookSin,.014,.027,.018,skinColor);
        const ex=side*.033*lookCos+.097*lookSin,ez=.097*lookCos-side*.033*lookSin;
        emit(faces,ex,headY+.014+agent.headPitch*.04,ez,.016,.011,.005,eyeWhite);
        emit(faces,ex+lookSin*.006,headY+.014+agent.headPitch*.04,ez+lookCos*.006,.006,.008,.002,p.iron.color);
        emit(faces,side*.034*lookCos+.094*lookSin,headY+.040+agent.headPitch*.04,.094*lookCos-side*.034*lookSin,.019,.004,.005,hair);
        const gait=agent.gait+(side===1?Math.PI:0),leg=streetLegPose(gait,agent.strength,bob),hipX=side*.095;
        bone(legs,hipX,leg.hipY,0,hipX,leg.kneeY,leg.kneeZ,.071,trousers);
        bone(legs,hipX,leg.kneeY,leg.kneeZ,hipX,leg.ankleY,leg.footZ,.057,trousers);
        emit(shoes,hipX,leg.lift,leg.footZ,1,1,1,shoeColors[variant%shoeColors.length]);
        // Blend walking swing, peer conversational gesturing, and friendly greeting waves.
        const greetRaise=(side===1&&agent.mode==='greet')?agent.wave*1.35:0;
        const peerGesture=agent.mode==='converse'?Math.sin(time*4.2+variant+side)*.28*agent.wave:0;
        const armSwing=-Math.sin(gait)*.30*agent.strength+(1-agent.strength)*Math.sin(time*1.3+variant+side)*.06+greetRaise+peerGesture;
        const armOut=side*(.202+(1-agent.strength)*.015+(side===1?agent.wave*.05:0));
        const shoulderY=1.285+bob,elbowY=shoulderY-.27*Math.cos(armSwing),elbowZ=.27*Math.sin(armSwing);
        const forearm=armSwing+.16+(1-agent.strength)*.22+(side===1&&agent.mode==='greet'?Math.sin(time*6.5+variant)*.25*agent.wave:0);
        const wristY=elbowY-.245*Math.cos(forearm),wristZ=elbowZ+.245*Math.sin(forearm);
        bone(arms,armOut,shoulderY,0,side*.224+(side===1?agent.wave*.03:0),elbowY,elbowZ,.056,shirt);
        bone(arms,side*.224+(side===1?agent.wave*.03:0),elbowY,elbowZ,side*.230+(side===1?agent.wave*.06:0),wristY,wristZ,.042,skinColor);
        emit(skin,side*.230+(side===1?agent.wave*.06:0),wristY-.024,wristZ+.006,.040,.056,.030,skinColor);
      }
      emit(faces,lookSin*.092,headY-.060+agent.headPitch*.04,lookCos*.092,.019,.004,.006,mouth);
    }
    for(const object of batches){object.instanceMatrix.needsUpdate=true;if(colorise)object.instanceColor!.needsUpdate=true;}
    colorise=false;
  }
  renderPose(0);
  let elapsed=0,lastTime=0;
  return {root,sphere:routeSphere,update(time:number,motion:boolean,camera:T.Vector3){
    const nearby=walkers.some(walker=>(walker.x-camera.x)**2+(walker.z-camera.z)**2<(48+walker.reach)**2);
    const delta=Number.isFinite(time)?Math.max(0,time-lastTime):0;
    if(Number.isFinite(time))lastTime=time;
    if(!motion)return;
    elapsed+=delta;
    if(nearby){stepAI(delta,camera);renderPose(elapsed);}
  }};
}
