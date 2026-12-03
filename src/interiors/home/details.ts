import * as T from 'three';
import type {HomeInteriorKey} from './index';
import {createHuman,HAIR_TONES,SKIN_TONES,type Human,type Pose} from '../../characters/human';
import {getMaterialLibrary} from '../../remaster/materials/shared';

type Handle={group:T.Group;update(time:number,active:boolean):void;figure:Human};
const palette={plaster:'#e8d7b8',terracotta:'#a95039',wood:'#674637',woodLight:'#b17a4b',gold:'#d6a64c',rose:'#b55768',teal:'#4c9992',cream:'#f5e6c7',bread:'#bd7544',green:'#55795b',dark:'#3c2d35'};
const sites:Record<HomeInteriorKey,[number,number,number]>={
  'family-house':[-10.5,0,-12.2],kitchen:[-20.4,0,-12.2],'ofrenda-room':[24.65,0,-13.9],bedroom:[-10.5,3.3,-14.5],courtyard:[-10.5,0,-6.36],
};
const boxGeo=new T.BoxGeometry(1,1,1),candleGeo=new T.CylinderGeometry(.045,.06,.32,6),dishGeo=new T.CylinderGeometry(.16,.17,.035,12);
const dummy=new T.Object3D();
function instances(parent:T.Object3D,name:string,geometry:T.BufferGeometry,material:T.Material,items:Array<{p:[number,number,number];s:[number,number,number];c:string}>){
  const batch=new T.InstancedMesh(geometry,material,items.length);batch.name=name;
  items.forEach((item,index)=>{dummy.position.set(...item.p);dummy.scale.set(...item.s);dummy.rotation.set(0,0,0);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);batch.setColorAt(index,new T.Color(item.c));});
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);return batch;
}
/** One household member per room: a sculpted, dressed figure with a pose that suits the room. */
const FIGURE:Record<HomeInteriorKey,{x:number;z:number;facing:number;pose:Pose;variant:number}>={
  'family-house':{x:0,z:.55,facing:0,pose:'stand-talk',variant:2},
  kitchen:{x:.45,z:.55,facing:0,pose:'work',variant:3},
  'ofrenda-room':{x:.55,z:.55,facing:0,pose:'stand-talk',variant:5},
  bedroom:{x:1,z:.6,facing:-Math.PI/2,pose:'stand-talk',variant:4},
  courtyard:{x:-1.15,z:.35,facing:0,pose:'sit-talk',variant:1},
};
function familyFigure(parent:T.Object3D,key:HomeInteriorKey):Human{
  const plan=FIGURE[key];
  const shirt=key==='kitchen'?palette.rose:key==='bedroom'?palette.teal:palette.woodLight;
  const human=createHuman({
    name:`Generic household member · ${key}`,
    variant:plan.variant,
    skin:SKIN_TONES[plan.variant%SKIN_TONES.length],
    hair:HAIR_TONES[plan.variant%HAIR_TONES.length],
    shirt,trousers:palette.dark,shoes:'#3b2a20',
    x:plan.x,z:plan.z,facing:plan.facing,
  });
  human.setPose(plan.pose);
  parent.add(human.group);
  return human;
}
/** Shared, original, low-draw-count furnishing details loaded when a home is entered. */
export function buildHomeInteriorDetail(key:HomeInteriorKey,parent:T.Object3D):Handle{
  // R3 materials: shared textured slots from the library (wax candles, clay dishes, plaster white).
  const lib=getMaterialLibrary();
  const white=lib.material({family:'plaster',tint:'#ffffff',roughness:.83}),candleMat=lib.material({family:'wax',tint:palette.cream,roughness:.8}),dishMat=lib.material({family:'tile',tint:palette.terracotta,roughness:.8});
  const [cx,baseY,cz]=sites[key],group=new T.Group();group.name=`Loaded home interior detail: ${key}`;group.position.set(cx,baseY,cz);parent.add(group);
  const furniture:Array<{p:[number,number,number];s:[number,number,number];c:string}>=[];
  const rug=instances(group,'Woven rug instance batch',boxGeo,white,[{p:[0,.035,0],s:[2.3,.035,1.45],c:key==='ofrenda-room'?palette.rose:palette.terracotta}]);
  if(key==='bedroom'){
    furniture.push({p:[-.2,.32,0],s:[1.65,.44,2.1],c:palette.wood},{p:[-.2,.59,-.68],s:[1.72,.35,.16],c:palette.woodLight},{p:[1.15,.44,-.5],s:[.52,.88,.48],c:palette.wood});
  }else if(key==='kitchen'){
    furniture.push({p:[0,.42,-.58],s:[1.8,.84,.68],c:palette.wood},{p:[-.1,.95,-.58],s:[1.92,.12,.76],c:palette.cream},{p:[-.62,.82,-.56],s:[.34,.2,.34],c:palette.dark});
  }else if(key==='courtyard'){
    furniture.push({p:[-.9,.35,.35],s:[1.6,.1,.42],c:palette.wood},{p:[-1.45,.22,.35],s:[.08,.42,.08],c:palette.woodLight},{p:[-.35,.22,.35],s:[.08,.42,.08],c:palette.woodLight});
  }else{
    furniture.push({p:[0,.42,0],s:[1.7,.12,.86],c:palette.wood},{p:[0,.85,-.6],s:[1.1,.82,.12],c:palette.woodLight},{p:[1.08,.58,-.45],s:[.48,1.14,.45],c:palette.wood});
  }
  instances(group,'Home furniture merged instance batch',boxGeo,white,furniture);
  // Generic painted silhouettes in wooden frames—no personal names or real portraits.
  const photoItems=[] as Array<{p:[number,number,number];s:[number,number,number];c:string}>;
  for(let i=0;i<3;i++){
    const x=-.72+i*.72,z=-.715;
    photoItems.push({p:[x,1.75,z],s:[.42,.55,.045],c:palette.gold},{p:[x,1.75,z+.03],s:[.32,.44,.035],c:palette.cream},{p:[x,1.76,z+.055],s:[.16,.22,.02],c:palette.teal},{p:[x,1.79,z+.073],s:[.085,.095,.018],c:palette.dark});
  }
  instances(group,'Generic framed family silhouette batch',boxGeo,white,photoItems);
  const candles=Array.from({length:6},(_,i)=>({p:[-.8+(i%3)*.8,.2,((i/3)|0)*.65-.3] as [number,number,number],s:[1,1,1] as [number,number,number],c:i%2?palette.cream:palette.gold}));
  instances(group,'Home candle instance batch',candleGeo,candleMat,candles);
  const food=Array.from({length:key==='kitchen'?5:3},(_,i)=>({p:[-.6+(i%3)*.58,.14,((i/3)|0)*.55-.25] as [number,number,number],s:[1,1,1] as [number,number,number],c:i%2?palette.bread:palette.terracotta}));
  instances(group,key==='kitchen'?'Pan dulce and cooking dishes':'Family food offering instance batch',dishGeo,dishMat,food);
  // A single warm window light per room; keep point-light count modest.
  const windowLight=new T.PointLight('#ffd49a',key==='bedroom'?5:7,5,2);windowLight.name=`Window light · ${key}`;windowLight.position.set(0,2.15,-1.8);group.add(windowLight);
  const actor=familyFigure(group,key);
  // A flat pan/steam marker is fixed scenery, never a particle emitter.
  if(key==='kitchen'){
    const pot=new T.Mesh(new T.CylinderGeometry(.21,.24,.24,10),dishMat);pot.name='Cooking olla on the stove';pot.position.set(.15,1.16,-.58);group.add(pot);
    for(let i=0;i<2;i++){
      const steam=new T.Sprite(new T.SpriteMaterial({color:'#fff0d7',transparent:true,opacity:.23,depthWrite:false}));steam.name='Static translucent cooking steam wisp';steam.position.set(.12+i*.14,1.52+i*.12,-.58);steam.scale.set(.2,.3,1);group.add(steam);
    }
  }
  group.visible=false;
  // Blink and glance run once, in the world loop (runtime.ts), for every figure under the scene.
  lib.room(`home:${key}`).adopt(group);
  return {group,figure:actor,update(time,active){if(!active)return;actor.update(time,true);}};
}
