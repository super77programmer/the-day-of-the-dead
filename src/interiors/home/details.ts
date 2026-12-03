import * as T from 'three';
import type {HomeInteriorKey} from './index';

type Rig={root:T.Group;arms:T.Mesh[];head:T.Mesh;};
type Handle={group:T.Group;update(time:number,active:boolean):void};
const palette={plaster:'#e8d7b8',terracotta:'#a95039',wood:'#674637',woodLight:'#b17a4b',gold:'#d6a64c',rose:'#b55768',teal:'#4c9992',cream:'#f5e6c7',bread:'#bd7544',green:'#55795b',dark:'#3c2d35'};
const sites:Record<HomeInteriorKey,[number,number,number]>={
  'family-house':[-10.5,0,-12.2],kitchen:[-20.4,0,-12.2],'ofrenda-room':[24.65,0,-13.9],bedroom:[-10.5,3.3,-14.5],courtyard:[-10.5,0,-6.36],
};
const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,10,8),candleGeo=new T.CylinderGeometry(.045,.06,.32,6),dishGeo=new T.CylinderGeometry(.16,.17,.035,12);
const white=new T.MeshStandardMaterial({color:'#ffffff',roughness:.83,vertexColors:true}),candleMat=new T.MeshStandardMaterial({color:palette.cream,roughness:.8}),dishMat=new T.MeshStandardMaterial({color:palette.terracotta,roughness:.78}),shadowMat=new T.MeshStandardMaterial({color:'#000000',transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false});
const dummy=new T.Object3D();
function instances(parent:T.Object3D,name:string,geometry:T.BufferGeometry,material:T.Material,items:Array<{p:[number,number,number];s:[number,number,number];c:string}>){
  const batch=new T.InstancedMesh(geometry,material,items.length);batch.name=name;
  items.forEach((item,index)=>{dummy.position.set(...item.p);dummy.scale.set(...item.s);dummy.rotation.set(0,0,0);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);batch.setColorAt(index,new T.Color(item.c));});
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);return batch;
}
function familyFigure(parent:T.Object3D,key:HomeInteriorKey):Rig{
  const root=new T.Group();root.name=`Generic household member · ${key}`;parent.add(root);
  const clothes=new T.MeshStandardMaterial({color:key==='kitchen'?palette.rose:key==='bedroom'?palette.teal:palette.woodLight,roughness:.9});
  const torso=new T.Mesh(new T.CapsuleGeometry(.18,.34,3,7),clothes);torso.position.y=.77;root.add(torso);
  const head=new T.Mesh(sphereGeo,new T.MeshStandardMaterial({color:'#b77c59',roughness:.8}));head.position.set(0,1.17,.02);head.scale.set(.14,.17,.14);root.add(head);
  const armMat=clothes,arms:T.Mesh[]=[];
  for(const side of [-1,1]){const arm=new T.Mesh(new T.CapsuleGeometry(.055,.28,2,6),armMat);arm.position.set(side*.24,.83,.02);arm.rotation.z=side*.35;root.add(arm);arms.push(arm);}
  root.position.set(key==='kitchen'?.45:key==='ofrenda-room'?.55:key==='courtyard'?-1.15:0,0,.55);
  return {root,arms,head};
}
/** Shared, original, low-draw-count furnishing details loaded when a home is entered. */
export function buildHomeInteriorDetail(key:HomeInteriorKey,parent:T.Object3D):Handle{
  const [cx,baseY,cz]=sites[key],group=new T.Group();group.name=`Loaded home interior detail: ${key}`;group.position.set(cx,baseY,cz);parent.add(group);
  const furniture:Array<{p:[number,number,number];s:[number,number,number];c:string}>=[];
  const rug=instances(group,'Woven rug instance batch',boxGeo,white,[{p:[0,.035,0],s:[2.3,.035,1.45],c:key==='ofrenda-room'?palette.rose:palette.terracotta}]);
  if(key==='bedroom'){
    furniture.push({p:[-.2,.32,0],s:[1.65,.44,2.1],c:palette.wood},{p:[-.2,.59,-.68],s:[1.72,.35,.16],c:palette.woodLight},{p:[1.15,.44,-.5],s:[.52,.88,.48],c:palette.wood});
  }else if(key==='kitchen'){
    furniture.push({p:[0,.42,-.58],s:[1.8,.84,.68],c:palette.wood},{p:[-.1,.95,-.58],s:[1.92,.12,.76],c:palette.cream},{p:[-.62,.82,-.56],s:[.34,.2,.34],c:palette.dark});
  }else if(key==='courtyard'){
    furniture.push({p:[-.9,.35,.35],s:[1.6,.1,.42],c:palette.wood},{p:[-1.45,.22,.35],s:[.08,.42,.08],c:palette.woodLight},{p:[-.35,.22,.35],s:[.08,.42,.08],c:palette.woodLight});
  }else if(key==='ofrenda-room'){
    // ofrenda-room is built by its own interior builder; this branch keeps its
    // general furniture (table, hutch, chair) distinct from family-house which
    // is fully authored by buildFamilyHome and must not get duplicate camera-blocking
    // furniture at eye level.
    furniture.push({p:[0,.42,0],s:[1.7,.12,.86],c:palette.wood},{p:[0,.85,-.6],s:[1.1,.82,.12],c:palette.woodLight},{p:[1.08,.58,-.45],s:[.48,1.14,.45],c:palette.wood});
  }
  // family-house: no furniture here — buildFamilyHome already authors the complete
  // dining room (table, sideboard, chairs, diners). Adding duplicate furniture at
  // camera-blocking eye level caused the huge yellow/tan rectangles reported in Bug 1.
  instances(group,'Home furniture merged instance batch',boxGeo,white,furniture);
  // Soft contact shadows under each furniture piece — grounds objects visually,
  // one instanced draw call shared across all rooms.
  const shadowItems:Array<{p:[number,number,number];s:[number,number,number];c:string}>=[];
  for(const f of furniture)shadowItems.push({p:[f.p[0],f.p[1]-.006,f.p[2]],s:[f.s[0],.004,f.s[2]],c:'#000000'});
  instances(group,'Home furniture contact shadows',boxGeo,shadowMat,shadowItems);
  // Generic painted silhouettes in wooden frames—no personal names or real portraits.
  // Placed on the far wall (positive z) so they never block the journey camera
  // approaching from behind the room at z=-13.8 looking toward z=-10.5.
  const photoItems=[] as Array<{p:[number,number,number];s:[number,number,number];c:string}>;
  for(let i=0;i<3;i++){
    const x=-.72+i*.72,z=2.0;
    photoItems.push({p:[x,1.75,z],s:[.42,.55,.045],c:palette.gold},{p:[x,1.75,z+.03],s:[.32,.44,.035],c:palette.cream},{p:[x,1.76,z+.055],s:[.16,.22,.02],c:palette.teal},{p:[x,1.79,z+.073],s:[.085,.095,.018],c:palette.dark});
  }
  instances(group,'Generic framed family silhouette batch',boxGeo,white,photoItems);
  const candles=Array.from({length:6},(_,i)=>({p:[-.8+(i%3)*.8,.2,((i/3)|0)*.65-.3] as [number,number,number],s:[1,1,1] as [number,number,number],c:i%2?palette.cream:palette.gold}));
  instances(group,'Home candle instance batch',candleGeo,candleMat,candles);
  const food=Array.from({length:key==='kitchen'?5:3},(_,i)=>({p:[-.6+(i%3)*.58,.14,((i/3)|0)*.55-.25] as [number,number,number],s:[1,1,1] as [number,number,number],c:i%2?palette.bread:palette.terracotta}));
  instances(group,key==='kitchen'?'Pan dulce and cooking dishes':'Family food offering instance batch',dishGeo,dishMat,food);
  // A single warm window light per room; keep point-light count modest.
  const windowLight=new T.PointLight('#ffd49a',key==='bedroom'?5:7,5,2);windowLight.name=`Window light · ${key}`;windowLight.position.set(0,2.15,-1.8);group.add(windowLight);
  // Warm glow quad on the window — makes the light source visible from outside.
  const windowGlow=new T.Mesh(new T.PlaneGeometry(.75,.75),new T.MeshBasicMaterial({color:'#ffd49a',transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false,toneMapped:false}));windowGlow.name=`Window glow · ${key}`;windowGlow.position.set(0,2.15,-1.79);windowGlow.rotation.y=Math.PI;group.add(windowGlow);
  const actor=familyFigure(group,key);
  // A flat pan/steam marker is fixed scenery, never a particle emitter.
  if(key==='kitchen'){
    const pot=new T.Mesh(new T.CylinderGeometry(.21,.24,.24,10),new T.MeshStandardMaterial({color:palette.terracotta,roughness:.82}));pot.name='Cooking olla on the stove';pot.position.set(.15,1.16,-.58);group.add(pot);
    for(let i=0;i<2;i++){
      const steam=new T.Sprite(new T.SpriteMaterial({color:'#fff0d7',transparent:true,opacity:.23,depthWrite:false}));steam.name='Static translucent cooking steam wisp';steam.position.set(.12+i*.14,1.52+i*.12,-.58);steam.scale.set(.2,.3,1);group.add(steam);
    }
  }
  group.visible=false;
  return {group,update(time,active){if(!active)return;actor.root.rotation.y=Math.sin(time*.28)*.08;actor.arms[0].rotation.z=-.35+Math.sin(time*1.2)*.18;actor.arms[1].rotation.z=.35+Math.sin(time*1.2+1)*.18;actor.head.rotation.y=Math.sin(time*.55)*.12;}};
}
