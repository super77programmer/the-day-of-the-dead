import * as T from 'three';

/**
 * Checkpoint gate banners that spin when a car passes.
 *
 * Every pennant is one instance of a single hung-cloth quad: passing a gate
 * gives its banners a spin impulse that decays back into a slow idle sway, so
 * a whole rally gate costs one draw call and a few matrix composes while it
 * celebrates. The cloth pivot sits at its hanging edge, so an instance only
 * carries position plus yaw/lean rotation.
 */
const SWAY_RATE=1.1,SWAY_AMOUNT=.13,SPIN_DECAY=1.9;

/** Pure spin step: angular velocity bleeds off exponentially after a pass. */
export function spinDecay(velocity:number,dt:number,rate=SPIN_DECAY):number{
  return velocity*Math.exp(-Math.max(0,rate*dt));
}

export type GateBannerAdd={x:number;y:number;z:number;color?:number|string;scale?:number};
export type GateBannerOptions={capacity?:number;name?:string;sway?:number};
export type GateBanners={
  add(banner:GateBannerAdd):number;
  pass(index:number,strength?:number):void;
  update(dt:number,motion?:boolean):void;
  spinVelocity(index:number):number;
  readonly count:number;
  reset():void;
  dispose():void;
};

export function createGateBanners(parent:T.Object3D,options:GateBannerOptions={}):GateBanners{
  const capacity=Math.max(2,Math.floor(options.capacity??24));
  const swayAmount=options.sway??SWAY_AMOUNT;
  const geometry=new T.PlaneGeometry(1.5,1.12);
  // Pivot at the hanging edge so instances rotate like cloth on a rod.
  geometry.translate(0,-.56,0);
  const material=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});
  material.name=options.name??'Checkpoint gate banner material';
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name=options.name??'Checkpoint gate banners';
  mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);

  const px=new Float32Array(capacity),py=new Float32Array(capacity),pz=new Float32Array(capacity);
  const baseScale=new Float32Array(capacity);
  const angle=new Float32Array(capacity),spin=new Float32Array(capacity),phase=new Float32Array(capacity);
  const matrix=new T.Matrix4(),position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3();
  const euler=new T.Euler();
  let count=0,clock=0,needsWrite=true;

  const writeSlot=(i:number)=>{
    position.set(px[i],py[i],pz[i]);
    euler.set(0,angle[i]+Math.sin(clock*SWAY_RATE+phase[i])*swayAmount,Math.sin(clock*SWAY_RATE*.63+phase[i]*1.7)*swayAmount*.45);
    quaternion.setFromEuler(euler);
    scale.setScalar(baseScale[i]);
    matrix.compose(position,quaternion,scale);
    mesh.setMatrixAt(i,matrix);
  };

  return {
    add(banner){
      if(count>=capacity)return -1;
      const i=count++;
      px[i]=banner.x;py[i]=banner.y;pz[i]=banner.z;
      baseScale[i]=banner.scale??1;
      angle[i]=0;spin[i]=0;phase[i]=(i%7)*.9;
      if(banner.color!==undefined)mesh.setColorAt(i,new T.Color(banner.color as T.ColorRepresentation));
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      needsWrite=true;
      return i;
    },
    pass(index,strength=1){
      if(index<0||index>=count)return;
      spin[index]+=7.6*Math.max(.25,strength);
      needsWrite=true;
    },
    update(dt,motion=true){
      const step=Math.min(.05,Math.max(0,dt));
      if(!motion&&!needsWrite)return;
      if(motion){
        clock+=step;
        for(let i=0;i<count;i++){
          if(Math.abs(spin[i])>.002){
            angle[i]+=spin[i]*step;
            spin[i]=spinDecay(spin[i],step);
          }
        }
      }
      // The idle sway lives in the composed matrices, so a moving banner always
      // rewrites its slot; a frozen (paused) banner keeps its last frame.
      for(let i=0;i<count;i++)writeSlot(i);
      mesh.instanceMatrix.needsUpdate=true;
      needsWrite=false;
    },
    spinVelocity(index){
      return index>=0&&index<count?spin[index]:0;
    },
    get count(){return count;},
    reset(){
      for(let i=0;i<count;i++){angle[i]=0;spin[i]=0;}
      needsWrite=true;
    },
    dispose(){
      parent.remove(mesh);
      geometry.dispose();material.dispose();
    },
  };
}
