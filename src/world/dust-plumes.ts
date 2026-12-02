import * as T from 'three';

/**
 * Ring-buffer billboard-quad dust plumes for rally cars.
 *
 * A fixed pool of camera-facing quads is recycled strictly round-robin: `emit`
 * overwrites the oldest slot, so a long slide can never grow the pool or the
 * draw call. One InstancedMesh with a soft radial shader carries every puff —
 * per-instance fade rides an instanced attribute, dead slots collapse to zero
 * scale instead of being removed, and nothing is allocated after construction.
 */
const smoothstep=(edge0:number,edge1:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-edge0)/(edge1-edge0)));return t*t*(3-2*t);};

/** Pure puff fade: a quick bloom out of the wheel, then a slow dissolve. */
export function plumeFade(age:number,life:number):number{
  const l=Math.max(.001,life),a=Math.min(Math.max(0,age),l);
  return smoothstep(0,.16*l,a)*(1-smoothstep(.38*l,l,a));
}

export type DustEmitOptions={vx?:number;vy?:number;vz?:number;size?:number;life?:number;strength?:number;jitter?:number};
export type DustPlumeOptions={capacity?:number;color?:string;opacity?:number;name?:string};
/** Anything that can lend a billboard orientation (a camera, or a stub in tests). */
export type BillboardSource={quaternion:T.Quaternion};

export type DustPlumes={
  emit(position:{x:number;y:number;z:number},options?:DustEmitOptions):void;
  update(dt:number,camera?:BillboardSource):void;
  readonly alive:number;
  readonly head:number;
  readonly capacity:number;
  reset():void;
  dispose():void;
};

export function createDustPlumes(parent:T.Object3D,options:DustPlumeOptions={}):DustPlumes{
  const capacity=Math.max(8,Math.floor(options.capacity??110));
  const geometry=new T.PlaneGeometry(1,1);
  const fade=new T.InstancedBufferAttribute(new Float32Array(capacity),1);
  fade.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('aFade',fade);
  const material=new T.ShaderMaterial({
    name:options.name??'Rally dust plume quads',
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{uColor:{value:new T.Color(options.color??'#c8a27a')},uOpacity:{value:options.opacity??.62}},
    vertexShader:`attribute float aFade;
varying float vFade;
varying vec2 vUv;
void main(){
  vFade=aFade;
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`,
    fragmentShader:`uniform vec3 uColor;
uniform float uOpacity;
varying float vFade;
varying vec2 vUv;
void main(){
  float r=length(vUv-vec2(0.5));
  float a=(1.0-smoothstep(0.06,0.5,r))*vFade*uOpacity;
  if(a<=0.004)discard;
  gl_FragColor=vec4(uColor,a);
}`,
  });
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name=options.name??'Rally dust plumes';
  mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.frustumCulled=false;mesh.renderOrder=2;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);

  // Ring-buffer state, preallocated once. Slots are recycled strictly
  // round-robin: the oldest puff is always the one overwritten.
  const origin=new Float32Array(capacity*3),velocity=new Float32Array(capacity*3);
  const age=new Float32Array(capacity),life=new Float32Array(capacity),size=new Float32Array(capacity);
  const billboard=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3();
  const spin=new T.Quaternion();
  let head=0,aliveCount=0,needsWrite=true;

  const writeSlot=(i:number)=>{
    const alive=age[i]<life[i];
    if(alive){
      const t=age[i],grow=.55+.75*smoothstep(0,1,t/Math.max(.001,life[i]));
      position.set(origin[i*3]+velocity[i*3]*t,origin[i*3+1]+velocity[i*3+1]*t,origin[i*3+2]+velocity[i*3+2]*t);
      scale.setScalar(Math.max(.001,size[i]*grow));
    }else{
      position.set(origin[i*3],origin[i*3+1],origin[i*3+2]);
      scale.setScalar(.00001);
    }
    billboard.compose(position,spin,scale);
    mesh.setMatrixAt(i,billboard);
    fade.setX(i,alive?plumeFade(age[i],life[i]):0);
  };

  return {
    emit(at,options={}){
      const i=head;head=(head+1)%capacity;
      const was=age[i]<life[i];
      const jitter=options.jitter??.16,strength=Math.min(1.6,Math.max(.15,options.strength??1));
      origin[i*3]=at.x+(Math.random()-.5)*jitter;
      origin[i*3+1]=at.y+(Math.random()-.5)*jitter*.55;
      origin[i*3+2]=at.z+(Math.random()-.5)*jitter;
      velocity[i*3]=options.vx??0;
      velocity[i*3+1]=options.vy??.8;
      velocity[i*3+2]=options.vz??0;
      age[i]=0;
      life[i]=Math.max(.05,options.life??1.05);
      size[i]=(options.size??.62)*(.72+strength*.42);
      if(!was)aliveCount++;
      needsWrite=true;
    },
    update(dt,camera){
      const step=Math.min(.05,Math.max(0,dt));
      if(camera)spin.copy(camera.quaternion);
      if(!needsWrite&&aliveCount===0)return;
      let alive=0;
      for(let i=0;i<capacity;i++){
        const was=age[i]<life[i];
        if(was){age[i]=Math.min(life[i],age[i]+step);}
        if(age[i]<life[i])alive++;
        if(was||needsWrite)writeSlot(i);
      }
      aliveCount=alive;needsWrite=false;
      mesh.instanceMatrix.needsUpdate=true;
      fade.needsUpdate=true;
    },
    get alive(){return aliveCount;},
    get head(){return head;},
    get capacity(){return capacity;},
    reset(){
      head=0;aliveCount=0;needsWrite=true;
      for(let i=0;i<capacity;i++){age[i]=0;life[i]=0;writeSlot(i);}
      mesh.instanceMatrix.needsUpdate=true;fade.needsUpdate=true;
    },
    dispose(){
      parent.remove(mesh);
      geometry.dispose();material.dispose();
    },
  };
}
