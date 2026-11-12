import {petalCarpet} from './flora';
import {detailAfterlifeArchitecture,batchStaticElevation} from './afterlife-architecture';
import {createTownMaterials} from './town-materials';
import {furnishAfterlife} from './afterlife-craft';
import {createSpiritStreetMotion} from './spirit-street-motion.mjs';
import {streetLegPose} from './street-neighbor-motion.mjs';
import {nearbyShopkeeper} from './npc-proximity.mjs';
import {npcConversation} from '../npc-conversations.mjs';
import {createSpiritNeighbor} from './spirit-neighbor';
import {createResidentAttention} from './npc-behavior.mjs';
import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,ball,flower,bouquet,sign,calavera,candle,batchRigid} from './objects';
import {afterlifeDistricts,afterlifePlanters} from './afterlife-layout.mjs';
/** Five open-front interiors share the town palette and are batched independently for culling. */
export function createAfterlifeDistricts(root:T.Group,p:Palette){
 const town=createTownMaterials(p),wallMaterials:T.MeshStandardMaterial[]=[];
 const groups:T.Group[]=[],neighbors:{rig:ReturnType<typeof createSpiritNeighbor>;attention:ReturnType<typeof createResidentAttention>;base:number;job:string}[]=[];
 const tileCanvas=document.createElement('canvas');tileCanvas.width=tileCanvas.height=256;const tc=tileCanvas.getContext('2d')!;tc.fillStyle='#45435a';tc.fillRect(0,0,256,256);for(let row=0;row<4;row++)for(let col=-1;col<4;col++){const x=col*85+(row%2)*42;tc.fillStyle=(row+col)%2?'#55526a':'#5d5770';tc.fillRect(x+2,row*64+2,81,60);tc.fillStyle='#bc9557';tc.fillRect(x+12,row*64+56,25,1);}const tileMap=new T.CanvasTexture(tileCanvas);tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(14,20);tileMap.colorSpace=T.SRGBColorSpace;tileMap.anisotropy=4;const paving=new T.MeshStandardMaterial({color:'#c5bcc8',map:tileMap,roughness:.88});
 const street=new T.Group();street.name='Calle de los Espíritus · walkable avenue';root.add(street);groups.push(street);
 box(street,paving,86.5,81.89,-118.25,33,.26,51.5);box(street,paving,68.5,81.88,-105.5,3,.26,5);
 for(let z=-108;z>=-141;z-=3){box(street,p.gold,86,82.012,z,.12,.015,1.1);for(const x of [81.3,90.7]){cylinder(street,p.dark,x,83.4,z,.065,2.8);ball(street,p.flame,x,84.9,z,.19,.25,.19);}}
 for(let z=-111;z>=-137;z-=9){for(let i=0;i<9;i++){const x=81.5+i;box(street,i%3===0?p.pink:i%3===1?p.paperTeal:p.orange,x,86.5-Math.sin(i/8*Math.PI)*.5,z,.7,.45,.025);} }
 sign(street,'Calle de los Espíritus',86,86.8,-105,6,.7);
 for(const d of afterlifeDistricts){
  const g=new T.Group();g.name=d.name+' · open interior';g.position.set(d.x,82,d.z);root.add(g);groups.push(g);
  const wall=town.plaster.clone();wall.color.copy((p[d.color as keyof Palette] as T.MeshStandardMaterial).color).lerp(new T.Color('#ebd5b0'),.28);wallMaterials.push(wall);
  box(g,wall,-4,2.3,0,.28,4.6,8);box(g,wall,4,2.3,0,.28,4.6,8);box(g,wall,0,2.3,-4,8,4.6,.28);
  box(g,p.terra,0,4.8,0,8.8,.35,8.8);box(g,p.gold,0,4.55,3.98,8.25,.10,.16);box(g,p.gold,0,.16,3.96,8.2,.09,.12);
  for(const x of [-3.72,3.72]){box(g,p.cream,x,2.35,3.9,.38,4.7,.4);box(g,p.gold,x,2.65,4.13,.46,.10,.08);}
  for(let i=0;i<10;i++){const a=i/9*Math.PI;box(g,p.cream,Math.cos(a)*3.25,3.15+Math.sin(a)*.75,3.95,.48,.25,.25);}
  box(g,p.wood,0,1.75,-3.78,5.6,.10,.25);for(let i=0;i<8;i++){box(g,i%2?p.ochre:p.teal,-2.4+i*.68,2.05,-3.74,.28,.5,.22);}
  for(const x of [-3.15,3.15]){cylinder(g,p.terra,x,.28,3.1,.35,.56);bouquet(g,p,x,.54,3.1,.52);}
  if(d.id==='customs'){const dome=new T.Mesh(new T.SphereGeometry(2.4,16,8,0,Math.PI*2,0,Math.PI/2),p.teal);dome.position.set(0,4.98,0);g.add(dome);cylinder(g,p.gold,0,7.4,0,.08,.48);}
  else{for(const x of [-3.8,3.8])for(const z of [-3.6,3.6]){box(g,p.cream,x,5.25,z,.3,.8,.3);ball(g,p.gold,x,5.75,z,.2,.2,.2);}for(const z of [-3.7,3.7])box(g,p.terra,0,5.2,z,8.1,.48,.24);}

  for(const x of [-3.75,3.75]){cylinder(g,p.gold,x,2.2,3.7,.14,4.4);flower(g,p,x,3.8,3.85,.24,p.orange);}
  sign(g,d.name,0,4.05,4.04,7,.65);
  box(g,p.wood,0,.8,-1.8,4.8,.16,1.0);for(const x of [-2,2])box(g,p.dark,x,.38,-1.8,.12,.76,.7);
  for(let i=0;i<5;i++){candle(g,p,-1.8+i*.9,.9,-1.8,.28);}
  const rig=createSpiritNeighbor(p,[p.teal,p.ochre,p.rose,p.paperTeal,p.cream][neighbors.length],neighbors.length),resident=rig.group;
  resident.name=d.name+' · neighbor';resident.position.set(-2.95,.025,-2.85);g.add(resident);
  const base=.25;resident.rotation.y=base;
  const attention=createResidentAttention([d.x-2.95,82.025,d.z-2.85],base,neighbors.length);
  neighbors.push({rig,attention,base,job:d.id});
  sign(g,npcConversation(d.id)?.name||d.name,-2.8,2.55,-3.75,1.4,.3);
  if(d.id==='cafe'){for(const x of [-1.8,1.8]){cylinder(g,p.wood,x,.8,1.2,.7,.12);cylinder(g,p.dark,x,.38,1.2,.08,.76);for(const z of [.1,2.3]){box(g,p.wood,x,.38,z,.65,.75,.65);box(g,p.wood,x,.85,z-.25,.65,.35,.10);}}}
  furnishAfterlife(g,p,d.id);detailAfterlifeArchitecture(g,p,d.id,false);
  batchStaticElevation(g,new Set([resident]));
  petalCarpet(g,p.orange,240,r=>[(r()-.5)*2.6,.045,3.3+r()*1.3],d.id.length*31);
 }
 for(const [i,[x,z]]of afterlifePlanters.entries()){
  const planter=new T.Group();planter.name='Afterlife courtyard bougainvillea '+(i+1);planter.position.set(x,82,z);root.add(planter);groups.push(planter);
  cylinder(planter,p.terra,0,.32,0,.5,.64);cylinder(planter,p.cream,0,.63,0,.52,.09);cylinder(planter,p.dark,0,.69,0,.44,.015);cylinder(planter,p.wood,0,1.45,0,.10,1.6);
  for(let branch=0;branch<7;branch++){const angle=branch*2.4,reach=.45+(branch%2)*.18,xx=Math.cos(angle)*reach,zz=Math.sin(angle)*reach,y=2.4+(branch%3)*.38;const b=cylinder(planter,p.wood,xx*.5,2.0,zz*.5,.035,.95);b.rotation.z=-xx*.6;b.rotation.x=zz*.6;ball(planter,p.leaf,xx,y,zz,.5,.4,.45);for(let k=0;k<3;k++)flower(planter,p,xx+(k-1)*.18,y+.14,zz+.34,.09,p.pink);}
  batchRigid(planter);
 }
 batchRigid(street);
 for(const g of groups)g.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const visibleBounds=groups.map(g=>({g,b:new T.Sphere(new T.Vector3(g===street?86:g.position.x,84,g===street?-123:g.position.z),g===street?34:8)}));
 const gondolas=new T.Group();gondolas.name='Sky gondolas';root.add(gondolas);
 for(let i=0;i<6;i++){const g=new T.Group();g.position.set(72+i*6,98,-116);box(g,i%2?p.teal:p.rose,0,0,0,1.8,1.4,1.6);box(g,p.gold,0,.85,0,2,.16,1.8);cylinder(g,p.dark,0,1.7,0,.04,1.6);gondolas.add(g);}batchRigid(gondolas);gondolas.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const pedestrianMotion=createSpiritStreetMotion(),pedestrians=pedestrianMotion.agents.map((a,i)=>{const rig=createSpiritNeighbor(p,[p.ochre,p.teal,p.rose,p.paperTeal][i],i+5);rig.group.name='Spirit Street pedestrian '+(i+1);rig.group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});root.add(rig.group);rig.group.position.set(a.x,82.025,a.z);return rig;});
 const spaces=pedestrians.map(()=>({x:0,y:82.025,z:0,radius:.42}));
 const posePedestrians=()=>pedestrians.forEach((rig,i)=>{const a=pedestrianMotion.agents[i];rig.group.position.set(a.x,82.025,a.z);rig.group.rotation.y=a.yaw;for(let side=0;side<2;side++){const q=streetLegPose(a.gait+side*Math.PI,a.speed/.6),hip=rig.legs[side],knee=rig.knees[side];hip.rotation.x=-Math.atan2(q.kneeZ,q.hipY-q.kneeY);knee.rotation.x=-Math.atan2(q.footZ-q.kneeZ,q.kneeY-q.ankleY)-hip.rotation.x;rig.feet[side].rotation.x=-hip.rotation.x-knee.rotation.x;rig.arms[side].rotation.x=Math.sin(a.gait+side*Math.PI)*.24*(a.speed/.6);}spaces[i].x=a.x;spaces[i].z=a.z;});
 posePedestrians();
 let lastTime=0;const distantVisitor=new T.Vector3(1000,0,1000);
 return {spaces:()=>spaces,dispose(){tileMap.dispose();paving.dispose();wallMaterials.forEach(m=>m.dispose());},update(time:number,motion:boolean,camera:T.Vector3,frustum?:T.Frustum){
  const dt=Number.isFinite(time)?Math.min(.08,Math.max(0,time-lastTime)):0;if(Number.isFinite(time))lastTime=time;
  for(const {g,b} of visibleBounds)g.visible=camera.distanceToSquared(b.center)<90*90&&(!frustum||frustum.intersectsSphere(b));
  if(motion){pedestrianMotion.step(dt,camera);posePedestrians();}
  pedestrians.forEach(r=>r.group.visible=camera.y>75&&camera.distanceToSquared(r.group.position)<55*55);
  const nearby=nearbyShopkeeper(camera);
  for(const {rig,attention,job} of neighbors)if(motion&&rig.group.parent?.visible){
   const a=attention.update(dt,nearby===job?camera:distantVisitor);rig.head.rotation.y=a.headYaw;rig.head.rotation.x=a.headPitch;
   rig.torso.rotation.z=Math.sin(a.time*.8)*.008;
   // They stay anchored behind their own counter, using small job-specific gestures.
   rig.arms[0].rotation.x=job==='flower-shop'?-.55+Math.sin(a.time*.65)*.1:job==='bakery'?-.4:job==='cafe'?-.65:-.22;
   rig.elbows[0].rotation.x=job==='cafe'?-.95:-.45;
   rig.arms[1].rotation.x=-.18-a.wave*.95;rig.elbows[1].rotation.x=-.25-a.wave*(.65+Math.sin(a.time*5.5)*.10);
  }
  gondolas.visible=camera.y>35;if(motion)gondolas.position.z=Math.sin(time*.08)*12;
 }};
}
