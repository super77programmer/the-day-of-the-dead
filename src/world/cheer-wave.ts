import * as T from 'three';
import {instancedFace} from '../characters/human';

/**
 * Instanced roadside spectators and the travelling cheer wave a rally car sets
 * off as it passes.
 *
 * Each spectator is four instanced parts (legs, body, head, arms) drawn in four
 * draw calls whatever the crowd size. A car passing one spectator launches a
 * wave that reaches the neighbours one after another — each starts cheering
 * after `cheerDelay` seconds — and only cheering instances rewrite their
 * matrices, so a quiet course costs nothing per frame.
 */
export const CHEER_SECONDS=1.15;
/** Course-units per second the cheer travels along the crowd. */
export const WAVE_SPEED=7.5;

const smoothstep=(edge0:number,edge1:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-edge0)/(edge1-edge0)));return t*t*(3-2*t);};

/** Pure wave timing: how long the cheer takes to reach a spectator `distance` away. */
export function cheerDelay(distance:number,speed=WAVE_SPEED):number{
  return Math.abs(distance)/Math.max(.1,speed);
}

/** Pure cheer pose for a spectator at `phase` of its cheer (0 starts, 1 settled). */
export function cheerPose(phase:number):{hop:number;armRaise:number;lean:number}{
  const p=Math.min(1,Math.max(0,phase));
  // Exact rest at both ends: a settled spectator must pose exactly like a newborn one.
  const envelope=p<=0||p>=1?0:Math.sin(Math.PI*p);
  return {
    hop:Math.max(0,envelope)*(.55+.45*Math.min(1,p*3)),
    armRaise:p<=0||p>=1?0:smoothstep(0,.2,p)*(1-smoothstep(.55,1,p)),
    lean:envelope*.1,
  };
}

export type SpectatorAdd={x:number;y:number;z:number;courseX:number;facing?:number;shirt?:number|string;pants?:number|string;skin?:number|string;scale?:number};
export type CheerCrowdOptions={capacity?:number;name?:string};
export type CheerCrowd={
  add(spectator:SpectatorAdd):number;
  /** Car telemetry: crossing a spectator starts their cheer and the travelling wave. */
  observeCar(courseX:number,now:number):void;
  /** Explicit wave (gate crossed, finish): every spectator cheers as the wave arrives. */
  waveAt(courseX:number,now:number,strength?:number):void;
  update(now:number):void;
  readonly count:number;
  readonly cheering:number;
  reset():void;
  dispose():void;
};

export function createCheerCrowd(parent:T.Object3D,options:CheerCrowdOptions={}):CheerCrowd{
  const capacity=Math.max(4,Math.floor(options.capacity??64));
  const name=options.name??'Rally course spectators';
  const legsGeo=new T.BoxGeometry(.34,.42,.24);legsGeo.translate(0,.21,0);
  const bodyGeo=new T.BoxGeometry(.42,.78,.26);bodyGeo.translate(0,.72,0);
  // A sculpted face for each spectator, shared with the rest of the crowd: skin, one hair style and the eyes, brows and lips.
  // The head centre sits on top of the body at 1.29, so the face rides the same hop and lean as the body.
  const face=instancedFace(0,{feminine:false,styles:['crop']});
  const headGeo=face.skin.clone().translate(0,1.29,0);
  const hairGeo=face.hair.crop!.clone().translate(0,1.29,0);
  const detailGeo=face.detail.clone().translate(0,1.29,0);
  const hairTones=['#1d1614','#3a2a22','#5a3d2c','#2b2320'];
  // A contact shadow under each spectator, one flat transparent disc per spectator (drawn as one instanced batch).
  const contactMat=new T.MeshBasicMaterial({color:'#140a06',transparent:true,opacity:.3,depthWrite:false});
  const contacts=new T.InstancedMesh(new T.CircleGeometry(.3,12).rotateX(-Math.PI/2),contactMat,capacity);
  contacts.name=(options.name??'Rally course spectators')+' contact shadows';contacts.count=0;
  contacts.castShadow=false;contacts.receiveShadow=false;contacts.renderOrder=-1;contacts.frustumCulled=false;parent.add(contacts);
  const armGeo=new T.BoxGeometry(.1,.46,.1);
  // Arm pivot at the shoulder so a rotation raises the hand.
  armGeo.translate(0,-.23,0);
  const pantsMat=new T.MeshBasicMaterial({color:0xffffff});
  const shirtMat=new T.MeshBasicMaterial({color:0xffffff});
  const skinMat=new T.MeshBasicMaterial({color:0xffffff});
  const hairMat=new T.MeshBasicMaterial({color:0xffffff});
  const detailMat=new T.MeshBasicMaterial({vertexColors:true});
  pantsMat.name=name+' trousers';shirtMat.name=name+' shirts';skinMat.name=name+' skin';hairMat.name=name+' hair';detailMat.name=name+' face';
  const legs=new T.InstancedMesh(legsGeo,pantsMat,capacity);
  const bodies=new T.InstancedMesh(bodyGeo,shirtMat,capacity);
  const heads=new T.InstancedMesh(headGeo,skinMat,capacity);
  const hairs=new T.InstancedMesh(hairGeo,hairMat,capacity);
  const faces=new T.InstancedMesh(detailGeo,detailMat,capacity);
  const arms=new T.InstancedMesh(armGeo,shirtMat,capacity*2);
  const parts:[T.InstancedMesh,string][]=[[legs,'trousers'],[bodies,'shirts'],[heads,'skin'],[hairs,'hair'],[faces,'faces'],[arms,'arms']];
  for(const [part,label] of parts){
    part.name=name+' '+label;
    part.castShadow=false;part.receiveShadow=false;
    part.frustumCulled=false;
    part.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(part);
  }

  const px=new Float32Array(capacity),py=new Float32Array(capacity),pz=new Float32Array(capacity);
  const courseX=new Float32Array(capacity),facing=new Float32Array(capacity),scaleOf=new Float32Array(capacity);
  const startAt=new Float64Array(capacity);startAt.fill(Number.POSITIVE_INFINITY);
  const cheering=new Uint8Array(capacity);
  const matrix=new T.Matrix4(),position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3();
  const yawQuat=new T.Quaternion(),armQuat=new T.Quaternion(),euler=new T.Euler();
  const Y_AXIS=new T.Vector3(0,1,0),Z_AXIS=new T.Vector3(0,0,1);
  let count=0,lastCarX: number|null=null,waveX=0,waveAt=-1e9,waveStrength=1,cheeringCount=0;

  const writePose=(i:number,pose:{hop:number;armRaise:number;lean:number},strength:number)=>{
    const hop=pose.hop*.2*strength,lean=pose.lean*strength,s=scaleOf[i];
    // Legs stay planted; the body hops and leans, the head rides the hop.
    const write=(part:T.InstancedMesh,lift:number,tilt:number)=>{
      position.set(px[i],py[i]+lift,pz[i]);
      euler.set(tilt,facing[i],0);
      quaternion.setFromEuler(euler);
      scale.setScalar(s);
      matrix.compose(position,quaternion,scale);
      part.setMatrixAt(i,matrix);
    };
    write(legs,0,0);
    write(bodies,hop,lean);
    write(heads,hop,lean*.6);
    write(hairs,hop,lean*.6);
    write(faces,hop,lean*.6);
    const raise=pose.armRaise*2.45*strength;
    for(let side=0;side<2;side++){
      const sign=side===0?-1:1;
      yawQuat.setFromAxisAngle(Y_AXIS,facing[i]);
      armQuat.setFromAxisAngle(Z_AXIS,sign*(.16+raise));
      quaternion.multiplyQuaternions(yawQuat,armQuat);
      position.set(
        px[i]+Math.sin(facing[i])*sign*.27*s,
        py[i]+(1.04+hop)*s,
        pz[i]+Math.cos(facing[i])*sign*.27*s,
      );
      scale.setScalar(s);
      matrix.compose(position,quaternion,scale);
      arms.setMatrixAt(i*2+side,matrix);
    }
    legs.instanceMatrix.needsUpdate=true;
    bodies.instanceMatrix.needsUpdate=true;
    heads.instanceMatrix.needsUpdate=true;
    hairs.instanceMatrix.needsUpdate=true;
    faces.instanceMatrix.needsUpdate=true;
    arms.instanceMatrix.needsUpdate=true;
  };
  const restPose={hop:0,armRaise:0,lean:0};

  return {
    add(spectator){
      if(count>=capacity)return -1;
      const i=count++;
      px[i]=spectator.x;py[i]=spectator.y;pz[i]=spectator.z;
      courseX[i]=spectator.courseX;
      facing[i]=spectator.facing??0;
      scaleOf[i]=spectator.scale??1;
      const shirt=new T.Color((spectator.shirt??'#c8543c') as T.ColorRepresentation);
      const pants=new T.Color((spectator.pants??'#2c2436') as T.ColorRepresentation);
      const skin=new T.Color((spectator.skin??'#c98d63') as T.ColorRepresentation);
      legs.setColorAt(i,pants);bodies.setColorAt(i,shirt);heads.setColorAt(i,skin);
      contacts.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(px[i],.004,pz[i]),new T.Quaternion(),new T.Vector3(scaleOf[i],1,scaleOf[i])));
      contacts.count=count;contacts.instanceMatrix.needsUpdate=true;
      hairs.setColorAt(i,new T.Color(hairTones[i%hairTones.length]));
      faces.setColorAt(i,new T.Color(1,1,1));
      arms.setColorAt(i*2,shirt);arms.setColorAt(i*2+1,shirt);
      for(const [part] of parts)if(part.instanceColor)part.instanceColor.needsUpdate=true;
      writePose(i,restPose,1);
      return i;
    },
    observeCar(x,now){
      if(lastCarX!==null&&x!==lastCarX){
        const lo=Math.min(lastCarX,x)-.02,hi=Math.max(lastCarX,x)+.02;
        let crossed=false;
        for(let i=0;i<count;i++){
          const idle=startAt[i]===Number.POSITIVE_INFINITY||now-startAt[i]>CHEER_SECONDS*.55;
          if(courseX[i]>=lo&&courseX[i]<=hi&&idle){startAt[i]=now;crossed=true;}
        }
        // One pass lifts the whole stand: a wave rolling out from the car.
        if(crossed&&now-waveAt>.8){waveX=x;waveAt=now;waveStrength=1;}
      }
      lastCarX=x;
    },
    waveAt(x,now,strength=1){
      waveX=x;waveAt=now;waveStrength=Math.max(.25,strength);
    },
    update(now){
      let active=0;
      for(let i=0;i<count;i++){
        const waveStart=now-waveAt<12?waveAt+cheerDelay(courseX[i]-waveX):1e9;
        const t0=Math.min(startAt[i],waveStart);
        const phase=(now-t0)/CHEER_SECONDS;
        if(phase>0&&phase<=1){
          active++;
          if(!cheering[i])cheering[i]=1;
          writePose(i,cheerPose(phase),waveStrength);
        }else if(cheering[i]){
          cheering[i]=0;
          writePose(i,restPose,1);
        }
      }
      cheeringCount=active;
    },
    get count(){return count;},
    get cheering(){return cheeringCount;},
    reset(){
      lastCarX=null;waveAt=-1e9;waveStrength=1;cheeringCount=0;
      startAt.fill(Number.POSITIVE_INFINITY);cheering.fill(0);
      for(let i=0;i<count;i++)writePose(i,restPose,1);
    },
    dispose(){
      for(const [part] of parts){parent.remove(part);part.dispose();}
      parent.remove(contacts);contacts.geometry.dispose();contactMat.dispose();
      legsGeo.dispose();bodyGeo.dispose();headGeo.dispose();hairGeo.dispose();detailGeo.dispose();armGeo.dispose();
      pantsMat.dispose();shirtMat.dispose();skinMat.dispose();hairMat.dispose();detailMat.dispose();
    },
  };
}
