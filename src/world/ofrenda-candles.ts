import * as T from 'three';

export type OfrendaCandleStatus='away'|'ready'|'lit';
export type OfrendaCandleResult='lit'|'already-lit'|null;

type FlameBase={position:T.Vector3;quaternion:T.Quaternion;scale:T.Vector3};

/**
 * Replaces one altar's always-on candle flames with a single hidden InstancedMesh.
 * One E/tap interaction reveals the whole bank; one bounded update loop shares the
 * flicker phase across every candle, with no new lights or per-flame draw calls.
 */
export function createOfrendaCandleController(
  dynamicRoot:T.Object3D,
  altar:T.Object3D,
  sourceFlames:T.Mesh[],
  centerLocal:T.Vector3,
  radius=4.7,
){
  if(sourceFlames.length===0)throw new RangeError('An interactive ofrenda needs at least one candle flame.');
  dynamicRoot.updateWorldMatrix(true,false);altar.updateWorldMatrix(true,false);
  const rootInverse=new T.Matrix4().copy(dynamicRoot.matrixWorld).invert();
  const bases:FlameBase[]=sourceFlames.map(flame=>{
    flame.updateWorldMatrix(true,false);
    const matrix=flame.matrixWorld.clone().premultiply(rootInverse),position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3();
    matrix.decompose(position,quaternion,scale);flame.removeFromParent();
    return {position,quaternion,scale};
  });
  const firstMaterial=Array.isArray(sourceFlames[0].material)?sourceFlames[0].material[0]:sourceFlames[0].material;
  const sharedMaterial=firstMaterial.clone();sharedMaterial.name='Ofrenda shared-flicker candle flame';
  const flames=new T.InstancedMesh(sourceFlames[0].geometry,sharedMaterial,bases.length);
  flames.name='Interactive ofrenda · shared-flicker candle instances';flames.count=bases.length;
  flames.visible=false;flames.castShadow=false;flames.receiveShadow=false;flames.frustumCulled=true;
  flames.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const instanceMatrix=new T.Matrix4();
  bases.forEach((base,index)=>{instanceMatrix.compose(base.position,base.quaternion,base.scale);flames.setMatrixAt(index,instanceMatrix);});
  flames.instanceMatrix.needsUpdate=true;flames.computeBoundingSphere();dynamicRoot.add(flames);

  const center=altar.localToWorld(centerLocal.clone()),radiusSquared=radius*radius;
  let lit=false;
  const near=(position:T.Vector3)=>Number.isFinite(position.x)&&Number.isFinite(position.y)&&Number.isFinite(position.z)
    &&(position.x-center.x)**2+(position.z-center.z)**2<=radiusSquared
    &&Math.abs(position.y-center.y)<=4.2;
  const status=(position:T.Vector3):OfrendaCandleStatus=>near(position)?(lit?'lit':'ready'):'away';
  const position=new T.Vector3(),scale=new T.Vector3(),quaternion=new T.Quaternion(),matrix=new T.Matrix4(),sway=new T.Euler(),swayQuaternion=new T.Quaternion();
  let pulsing=false;
  const restoreBaseMatrices=()=>{
    bases.forEach((base,index)=>{instanceMatrix.compose(base.position,base.quaternion,base.scale);flames.setMatrixAt(index,instanceMatrix);});
    flames.instanceMatrix.needsUpdate=true;pulsing=false;
  };
  const update=(time:number,motion:boolean)=>{
    if(!lit)return;
    if(!motion){if(pulsing)restoreBaseMatrices();return;}
    pulsing=true;
    const t=Number.isFinite(time)?time:0;
    const sharedLift=.13*Math.sin(t*7.4)+.045*Math.sin(t*13.2);
    const sharedSway=.035*Math.sin(t*5.8);
    for(let i=0;i<bases.length;i++){
      const base=bases[i],smallVariation=.018*Math.sin(t*4.9+i*.37);
      scale.set(base.scale.x*(1+sharedSway+smallVariation),base.scale.y*(1+sharedLift+smallVariation*.65),base.scale.z*(1-sharedSway*.7+smallVariation*.45));
      position.copy(base.position);position.y+=(scale.y-base.scale.y)*.55;
      sway.set(0,0,.045*Math.sin(t*4.2));swayQuaternion.setFromEuler(sway);quaternion.copy(base.quaternion).multiply(swayQuaternion);
      matrix.compose(position,quaternion,scale);flames.setMatrixAt(i,matrix);
    }
    flames.instanceMatrix.needsUpdate=true;
  };
  const lightAt=(position:T.Vector3):OfrendaCandleResult=>{
    if(!near(position))return null;
    if(lit)return 'already-lit';
    lit=true;flames.visible=true;return 'lit';
  };
  return {flames,count:bases.length,status,lightAt,update,get isLit(){return lit;}};
}
