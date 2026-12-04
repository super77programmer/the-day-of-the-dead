import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../world/materials';
import type {MarketInteriorId,MarketInteriorSite} from './catalog';
import {crowdHeadGeometry,crowdTunicGeometry,handGeo,shoeGeo,sombreroGeo,sleeveGeo,forearmGeo,trouserThighGeo,trouserShinGeo} from '../../world/anatomy';
import {coloredParts} from '../../characters/procedural-people';

const UNIT_BOX=new T.BoxGeometry(1,1,1);
const productMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.84});
const lanternMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.76,metalness:.02});
const peopleClothes=new T.MeshStandardMaterial({vertexColors:true,roughness:.88});
const peopleSkin=new T.MeshStandardMaterial({color:'#b77a54',roughness:.82});
const peopleApron=new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide});
const peopleHat=new T.MeshStandardMaterial({roughness:.86});
let marketBody:T.BufferGeometry|undefined,marketFace:T.BufferGeometry|undefined,marketLeg:T.BufferGeometry|undefined,marketApron:T.BufferGeometry|undefined;
function marketLegGeometry(){
  const calf=trouserShinGeo.clone().translate(0,-.4,0),shoe=shoeGeo.clone().translate(0,-.825,0);
  const lower=coloredParts([[trouserThighGeo,'#524958'],[calf,'#514554'],[shoe,'#51362e']]);
  calf.dispose();shoe.dispose();return lower;
}
function marketApronGeometry(){
  const shape=new T.Shape();shape.moveTo(-.10,.20);shape.lineTo(.10,.20);shape.lineTo(.115,.04);shape.lineTo(.155,-.30);
  shape.quadraticCurveTo(0,-.33,-.155,-.30);shape.lineTo(-.115,.04);shape.closePath();
  return new T.ShapeGeometry(shape,5);
}
const v3=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const paletteColors={orange:new T.Color('#ed8c22'),yellow:new T.Color('#ffd15b'),pink:new T.Color('#e95f93'),teal:new T.Color('#4daea5'),purple:new T.Color('#8b5ca4'),cream:new T.Color('#f1e2c7'),rose:new T.Color('#d57078'),green:new T.Color('#668653'),terra:new T.Color('#a34e34')};

class BoxBatch{
  private readonly parts=new Map<T.Material,T.BufferGeometry[]>();
  add(material:T.Material,position:[number,number,number],size:[number,number,number],rotation:[number,number,number]=[0,0,0]){
    const geometry=UNIT_BOX.clone(),dummy=new T.Object3D();dummy.position.set(...position);dummy.rotation.set(...rotation);dummy.scale.set(...size);dummy.updateMatrix();
    geometry.applyMatrix4(dummy.matrix);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const list=this.parts.get(material)??[];list.push(geometry);this.parts.set(material,list);
  }
  flush(parent:T.Group,prefix:string){
    for(const [material,parts] of this.parts){
      const merged=mergeGeometries(parts,false);parts.forEach(geometry=>geometry.dispose());
      if(!merged)continue;
      const mesh=new T.Mesh(merged,material);mesh.name=`${prefix} · ${material.name||'finish'}`;mesh.castShadow=false;mesh.receiveShadow=false;parent.add(mesh);
    }
    this.parts.clear();
  }
}

type ActorSpec={role:'vendor'|'customer';x:number;z:number;yaw:number;coat:T.Color;apron:T.Color;hat:T.Color;phase:number};
type MarketInteriorBuild={group:T.Group;update(time:number,motion:boolean):void};

function addInstances(parent:T.Group,geometry:T.BufferGeometry,material:T.Material,items:{position:[number,number,number];scale:[number,number,number];rotation?:[number,number,number];color?:T.Color}[],name:string,usage:T.Usage= T.StaticDrawUsage){
  const mesh=new T.InstancedMesh(geometry,material,Math.max(1,items.length));mesh.name=name;mesh.count=items.length;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;mesh.instanceMatrix.setUsage(usage);
  const dummy=new T.Object3D();
  items.forEach((item,index)=>{dummy.position.set(...item.position);dummy.rotation.set(...(item.rotation??[0,0,0]));dummy.scale.set(...item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,item.color);});
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;
}

function makeLanternGeometry(){
  const body=new T.CylinderGeometry(.82,.72,1.24,8,1),top=new T.CylinderGeometry(.78,.78,.12,8,1).translate(0,.68,0),bottom=new T.CylinderGeometry(.72,.72,.12,8,1).translate(0,-.68,0);
  const merged=mergeGeometries([body,top,bottom],false);body.dispose();top.dispose();bottom.dispose();return merged??new T.CylinderGeometry(.8,.72,1.24,8);
}
function makeBreadGeometry(){
  const loaf=new T.SphereGeometry(1,8,5);loaf.scale(1,.64,.78);
  const crossA=new T.CapsuleGeometry(.075,.82,2,5);crossA.rotateZ(Math.PI/2);crossA.scale(1,.24,.22);crossA.translate(0,.53,0);
  const crossB=new T.CapsuleGeometry(.075,.82,2,5);crossB.rotateZ(Math.PI/2);crossB.scale(.24,1,.22);crossB.translate(0,.53,0);
  const top=new T.SphereGeometry(.23,6,4);top.scale(1,.44,.84);top.translate(0,.66,0);
  const merged=mergeGeometries([loaf,crossA,crossB,top],false);loaf.dispose();crossA.dispose();crossB.dispose();top.dispose();return merged??new T.SphereGeometry(1,8,5);
}
function makeMarigoldGeometry(){
  const pieces:T.BufferGeometry[]=[];
  for(let layer=0;layer<2;layer++)for(let i=0;i<10;i++){
    const petal=new T.SphereGeometry(1,5,4);petal.scale(.30,.18,.58);petal.rotateY(i*Math.PI/5+layer*.18);petal.translate(Math.cos(i*Math.PI/5+layer*.18)*.38,.08+layer*.07,Math.sin(i*Math.PI/5+layer*.18)*.38);pieces.push(petal);
  }
  const centre=new T.SphereGeometry(.29,7,5);centre.translate(0,.12,0);pieces.push(centre);
  const merged=mergeGeometries(pieces,false);pieces.forEach(piece=>piece.dispose());return merged??new T.IcosahedronGeometry(.6,1);
}
function makeSugarSkullGeometry(){
  const dome=new T.SphereGeometry(1,8,6);dome.scale(.78,1,.64);dome.translate(0,.18,0);
  const jaw=new T.BoxGeometry(1.12,.48,.83);jaw.translate(0,-.48,.04);
  const merged=mergeGeometries([dome,jaw],false);dome.dispose();jaw.dispose();return merged??new T.SphereGeometry(.8,8,6);
}
function makePotGeometry(){
  const profile=[new T.Vector2(0,-.56),new T.Vector2(.48,-.56),new T.Vector2(.62,-.28),new T.Vector2(.66,.24),new T.Vector2(.52,.48),new T.Vector2(.42,.52),new T.Vector2(.40,.62),new T.Vector2(0,.62)];
  return new T.LatheGeometry(profile,8);
}
function addTextSign(parent:T.Group,p:Palette,site:MarketInteriorSite){
  const board=new T.Mesh(new T.BoxGeometry(2.72,.62,.075),p.wood);board.name=`Market interior signboard · ${site.id}`;board.userData.text=site.exteriorSign;board.position.set(0,3.16,-site.depth+.12);board.castShadow=false;board.receiveShadow=false;parent.add(board);
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=176;
  const context=canvas.getContext('2d');if(!context)return;
  context.fillStyle='#f3dfb9';context.fillRect(0,0,768,176);context.strokeStyle='#865333';context.lineWidth=8;context.strokeRect(8,8,752,160);
  context.fillStyle='#512f2b';context.textAlign='center';context.textBaseline='middle';context.font='bold 36px system-ui';context.fillText(site.exteriorSign,384,65,710);
  context.fillStyle='#76543c';context.font='26px system-ui';context.fillText(site.subtitle.toUpperCase(),384,121,710);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material=new T.MeshStandardMaterial({map:texture,roughness:.94,side:T.DoubleSide});
  const face=new T.Mesh(new T.PlaneGeometry(2.60,.50),material);face.name=`Market interior sign · ${site.id}`;face.position.set(0,3.16,-site.depth+.075);face.castShadow=false;face.receiveShadow=false;parent.add(face);
}

function buildActors(parent:T.Group,site:MarketInteriorSite){
  const w=site.width,d=site.depth;
  const specs:ActorSpec[]=[
         {role:'vendor',x:w/2-1.60,z:-d/2,yaw:Math.PI/2,coat:paletteColors[site.trade==='fonda'?'rose':site.trade==='flowers'?'teal':'orange'],apron:paletteColors.cream,hat:paletteColors[site.trade==='bread'?'yellow':'cream'],phase:.4},
         {role:'customer',x:-.55,z:-1.65,yaw:0,coat:paletteColors.pink,apron:paletteColors.teal,hat:paletteColors.cream,phase:1.7},
         {role:'customer',x:.32,z:-Math.max(1.78,d*.52),yaw:Math.PI/2,coat:paletteColors.purple,apron:paletteColors.yellow,hat:paletteColors.rose,phase:2.8},
  ];
   const body=marketBody??=crowdTunicGeometry(),headGeo=marketFace??=crowdHeadGeometry(),apronGeo=marketApron??=marketApronGeometry(),legGeo=marketLeg??=marketLegGeometry();
   const stature=(index:number)=>[1.03,.96,.89][index];
  const dummy=new T.Object3D(),actorMatrix=new T.Matrix4(),partMatrix=new T.Matrix4(),quat=new T.Quaternion(),euler=new T.Euler(),scale=new T.Vector3(),pos=new T.Vector3();
   const actorPose=(actor:ActorSpec,index:number)=>{
     dummy.position.set(actor.x,.06,actor.z);dummy.rotation.set(0,actor.yaw,0);dummy.scale.setScalar(stature(index));dummy.updateMatrix();actorMatrix.copy(dummy.matrix);
   };
   const local=(offset:[number,number,number],size:[number,number,number],rotation:[number,number,number]=[0,0,0])=>{
     pos.set(...offset);euler.set(...rotation);quat.setFromEuler(euler);scale.set(...size);return partMatrix.compose(pos,quat,scale);
   };
   const sized=(count:number,colors?:T.Color[])=>Array.from({length:count},(_,i)=>({position:[0,0,0] as [number,number,number],scale:[1,1,1] as [number,number,number],color:colors?.[i]}));
   const coats=specs.map(a=>a.coat),dynamic=T.DynamicDrawUsage;
   const torsos=addInstances(parent,body,peopleClothes,sized(3,coats),'Market interior vendors and customers · clothing',dynamic);
   const heads=addInstances(parent,headGeo,peopleClothes,sized(3),'Market interior vendors and customers · faces',dynamic);
   const aprons=addInstances(parent,apronGeo,peopleApron,sized(1,[specs[0].apron]),'Market interior vendor aprons',dynamic);
   const legs=addInstances(parent,legGeo,peopleClothes,sized(6),'Market interior customers · legs and shoes',dynamic);
   const hats=addInstances(parent,sombreroGeo,peopleHat,sized(1,[specs[0].hat]),'Market interior vendor hat',dynamic);
   const arms=addInstances(parent,sleeveGeo,peopleHat,sized(6,coats.flatMap(c=>[c,c])),'Market interior vendors at work · animated arms',dynamic);
   const forearms=addInstances(parent,forearmGeo,peopleSkin,sized(6),'Market interior · forearms',dynamic);
   const hands=[handGeo.left,handGeo.right].map((geometry,i)=>addInstances(parent,geometry,peopleSkin,sized(3),`Market interior · ${i?'right':'left'} hands`,dynamic));
   const bones=new T.Matrix4(),fore=new T.Matrix4();
   const poseActors=(time:number)=>{
     specs.forEach((actor,index)=>{
       actorPose(actor,index);
       const action=Math.sin(time*1.65+actor.phase),vendor=actor.role==='vendor';
       torsos.setMatrixAt(index,actorMatrix);
       const head=local([0,1.515,0],[1,1,1],[vendor?.04:.17+action*.045,action*.14,0]).premultiply(actorMatrix);
       heads.setMatrixAt(index,head);
       if(vendor){
         hats.setMatrixAt(0,local([0,1.675,-.01],[.64,.63,.64]).premultiply(actorMatrix));
         aprons.setMatrixAt(0,local([0,1.09,.108],[1,1,1]).premultiply(actorMatrix));
       }
       for(let sideIndex=0;sideIndex<2;sideIndex++){
         const side=sideIndex?1:-1,slot=index*2+sideIndex;
         legs.setMatrixAt(slot,local([side*.095,.825,0],[1,1,1]).premultiply(actorMatrix));
         const inspecting=sideIndex===0;
         const lift=inspecting?(vendor?-.40-action*.14:-.24-action*.09):-.08;
         bones.copy(local([side*.195,1.25,0],[1,1,1],[lift,0,side*.12])).premultiply(actorMatrix);
         arms.setMatrixAt(slot,bones);
         fore.copy(local([0,-.27,0],[1,1,1],[inspecting?(vendor?-.72-action*.18:-.81-action*.20):-.16,0,0])).premultiply(bones);
         forearms.setMatrixAt(slot,fore);
         hands[sideIndex].setMatrixAt(index,local([0,-.232,0],[1,1,1]).premultiply(fore));
       }
     });
     for(const mesh of [torsos,heads,aprons,legs,hats,arms,forearms,...hands]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
   };
   poseActors(0);
   return {update(time:number,motion:boolean){if(motion&&Number.isFinite(time))poseActors(time);},count:specs.length};
}

function buildProducts(parent:T.Group,p:Palette,site:MarketInteriorSite){
  const shelfZ=-site.depth+.40,shelfRows=[1.03,1.67,2.31],span=site.width-1.72,countPerRow=5;
  const positions=(height:number,scale:number,colors:T.Color[])=>shelfRows.flatMap((y,row)=>Array.from({length:countPerRow},(_,i)=>({
    position:[-span/2+i*span/(countPerRow-1),y+height*.5,shelfZ] as [number,number,number],
    scale:[scale,scale,scale] as [number,number,number],
    rotation:[0,((i+row)%4)*.22,0] as [number,number,number],color:colors[(i+row*2)%colors.length],
  })));
  const named=(suffix:string)=>`Market interior shelves · ${site.id} · ${suffix}`;
  if(site.trade==='lanterns'){
    const geometry=makeLanternGeometry(),goods=positions(.34,.19,[paletteColors.orange,paletteColors.yellow,paletteColors.pink,paletteColors.teal,paletteColors.purple]);
    const shelves=addInstances(parent,geometry,lanternMaterial,goods,named('handmade paper lanterns'));
    const hanging=[-1,0,1].map((x,index)=>({position:[x,3.12,-site.depth*.48] as [number,number,number],scale:[.25,.40,.25] as [number,number,number],color:[paletteColors.orange,paletteColors.teal,paletteColors.pink][index]}));
    addInstances(parent,geometry,lanternMaterial,hanging,'Market interior hanging lanterns');
    const caps=new T.CylinderGeometry(.86,.86,.09,8),capItems=[...goods.map(item=>({position:[item.position[0],item.position[1]+.20,item.position[2]] as [number,number,number],scale:[.19,.19,.19] as [number,number,number],color:paletteColors.cream})),...hanging.flatMap(item=>[-1,1].map(side=>({position:[item.position[0],item.position[1]+side*.21,item.position[2]] as [number,number,number],scale:[.25,.05,.25] as [number,number,number],color:paletteColors.cream})))];
    addInstances(parent,caps,lanternMaterial,capItems,'Market interior lantern rims');
    return [shelves];
  }
  if(site.trade==='bread'){
    const geometry=makeBreadGeometry(),loaves=positions(.20,.19,[paletteColors.rose,paletteColors.yellow,paletteColors.cream]);
    addInstances(parent,geometry,productMaterial,loaves,named('pan de muerto loaves'));
    const steamBasket=new T.CylinderGeometry(.72,.92,.48,9,1),baskets=[-1,0,1].map((x,i)=>({position:[x,.91,-1.15] as [number,number,number],scale:[.27,.18,.30] as [number,number,number],color:[paletteColors.rose,paletteColors.cream,paletteColors.orange][i]}));
    addInstances(parent,steamBasket,productMaterial,baskets,'Market interior bakery baskets');
    const icing=new T.CapsuleGeometry(.035,.20,1,4);addInstances(parent,icing,new T.MeshStandardMaterial({color:'#fff0d1',roughness:.85}),loaves.map(item=>({position:[item.position[0],item.position[1]+.12,item.position[2]+.05] as [number,number,number],scale:[.9,.8,.8] as [number,number,number],color:paletteColors.cream})),'Market interior pan de muerto icing crosses');
    return [];
  }
  if(site.trade==='flowers'){
    const bloom=makeMarigoldGeometry(),flowers=positions(.18,.16,[paletteColors.orange,paletteColors.yellow,paletteColors.orange,paletteColors.pink]);
    addInstances(parent,bloom,productMaterial,flowers,named('cempasúchil bouquets'));
    const vases=new T.CylinderGeometry(.78,.92,1,8,1),buckets=Array.from({length:5},(_,i)=>({position:[-1.48+i*.74,.56,-1.08] as [number,number,number],scale:[.20,.56,.20] as [number,number,number],color:[paletteColors.teal,paletteColors.rose,paletteColors.cream][i%3]}));
    addInstances(parent,vases,productMaterial,buckets,'Market interior marigold buckets');
    const stems=new T.CylinderGeometry(.018,.023,1,5),stemItems=flowers.map(item=>({position:[item.position[0],.80,item.position[2]] as [number,number,number],scale:[1,.50,1] as [number,number,number],color:paletteColors.green}));
    addInstances(parent,stems,productMaterial,stemItems,'Market interior flower stems');
    return [];
  }
  if(site.trade==='calaveras'){
    const skull=makeSugarSkullGeometry(),skulls=positions(.27,.16,[paletteColors.cream,paletteColors.cream,paletteColors.rose]);
    addInstances(parent,skull,productMaterial,skulls,named('hand-painted sugar skulls'));
    const eyes=new T.SphereGeometry(.10,6,5),eyeItems=skulls.flatMap(item=>[-1,1].map(side=>({position:[item.position[0]+side*.055,item.position[1]+.025,item.position[2]+.092] as [number,number,number],scale:[.21,.22,.12] as [number,number,number],color:paletteColors.purple})));
    addInstances(parent,eyes,productMaterial,eyeItems,'Market interior calavera painted sockets');
    const flowers=makeMarigoldGeometry(),flowerItems=skulls.map(item=>({position:[item.position[0],item.position[1]+.20,item.position[2]+.01] as [number,number,number],scale:[.20,.20,.20] as [number,number,number],color:paletteColors.orange}));
    addInstances(parent,flowers,productMaterial,flowerItems,'Market interior sugar-skull marigold motifs');
    return [];
  }
  const pot=makePotGeometry(),pots=positions(.38,.23,[paletteColors.terra,paletteColors.teal,paletteColors.rose,paletteColors.cream]);
  addInstances(parent,pot,productMaterial,pots,named('clay jars and atole bowls'));
  const plates=new T.CylinderGeometry(.76,.82,.06,10),plateItems=Array.from({length:9},(_,i)=>({position:[-1.45+(i%5)*.72,1.05+Math.floor(i/5)*.09,-1.1] as [number,number,number],scale:[.20,.05,.20] as [number,number,number],color:i%2?paletteColors.cream:paletteColors.yellow}));
  addInstances(parent,plates,productMaterial,plateItems,'Market interior fonda serving plates');
  return [];
}

function addSteam(parent:T.Group,site:MarketInteriorSite){
  if(site.trade!=='bread'&&site.trade!=='fonda')return undefined;
  const count=14,positions=new Float32Array(count*3),baseX=site.width/2-.82,baseZ=-site.depth*.54,geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  const material=new T.PointsMaterial({color:'#f4d5ae',size:.13,transparent:true,opacity:.58,depthWrite:false,blending:T.AdditiveBlending});
  const points=new T.Points(geometry,material);points.name=`Market interior steam · ${site.id}`;points.frustumCulled=false;points.castShadow=false;parent.add(points);
  const pose=(time:number)=>{
    for(let i=0;i<count;i++){
      const phase=((i/count)+time*.23)%1;positions[i*3]=baseX+Math.sin(time*1.7+i*1.13)*.12*phase;positions[i*3+1]=1.12+phase*1.24;positions[i*3+2]=baseZ+Math.cos(time*1.4+i*1.57)*.10*phase;
    }
    geometry.attributes.position.needsUpdate=true;
  };
  pose(0);return pose;
}

function addTradeProps(batch:BoxBatch,p:Palette,site:MarketInteriorSite){
  const w=site.width,d=site.depth,counterX=w/2-.52,counterZ=-d/2;
  batch.add(p.wood,[counterX,.49,counterZ],[.82,.96,d-1.36]);
  batch.add(p.woodLight,[counterX,.99,counterZ],[.94,.08,d-1.24]);
  // A second low work surface gives the customer a clear browse-and-queue side.
  batch.add(p.wood,[0,.43,-.88],[Math.min(1.45,w*.34),.82,.58]);
  batch.add(p.woodLight,[0,.86,-.88],[Math.min(1.55,w*.36),.07,.66]);
  for(const y of [1.03,1.67,2.31])batch.add(p.woodLight,[0,y,-d+.40],[w-1.72,.07,.42]);
  for(const x of [-(w-1.72)/2+.08,(w-1.72)/2-.08])batch.add(p.wood,[x,1.68,-d+.40],[.08,1.52,.38]);
  batch.add(p.wood,[0,.12,-d+.40],[w-1.6,.13,.48]);
  for(const x of [-w*.36,w*.36])batch.add(p.gold,[x,2.52,-d+.39],[.035,.035,.10]);
  if(site.trade==='bread'||site.trade==='fonda'){
    batch.add(p.terra,[counterX,.40,counterZ],[.68,.78,d-1.50]);
    batch.add(p.gold,[counterX,.91,counterZ],[.88,.04,d-1.40]);
    batch.add(p.iron,[counterX,1.22,counterZ],[.56,.09,.48]);
  }
  if(site.trade==='flowers'){
    batch.add(p.teal,[0,1.11,-.90],[1.30,.16,.13]);
    for(const x of [-.55,.55])batch.add(p.green,[x,1.22,-.90],[.045,.28,.045]);
  }
  if(site.trade==='calaveras'){
    batch.add(p.purple,[0,1.02,-.90],[1.24,.035,.035]);
    for(let i=0;i<4;i++)batch.add(p.rose,[-.48+i*.32,1.11,-.90],[.045,.045,.045]);
  }
  if(site.trade==='lanterns'){
    for(const x of [-.72,-.36,0,.36,.72])batch.add(p.iron,[x,1.10,-.96],[.018,.45,.018]);
  }
}

function addRoomShell(batch:BoxBatch,p:Palette,site:MarketInteriorSite){
  const w=site.width,d=site.depth,wall=.12,height=3.92,door=1.72,wing=(w-door)/2;
  batch.add(p.stone,[0,.015,-d/2],[w-.08,.09,d-.08]);
  batch.add(p.cream,[0,height/2,-d+wall/2],[w,height,wall]);
  batch.add(p.cream,[-w/2+wall/2,height/2,-d/2],[wall,height,d]);
  batch.add(p.cream,[w/2-wall/2,height/2,-d/2],[wall,height,d]);
  batch.add(p.cream,[-door/2-wing/2,height/2,-wall/2],[wing,height,wall]);
  batch.add(p.cream,[door/2+wing/2,height/2,-wall/2],[wing,height,wall]);
  batch.add(p.cream,[0,(height+2.46)/2,-wall/2],[door,height-2.46,wall]);
  batch.add(p.cream,[0,height+.02,-d/2],[w,.09,d]);
  batch.add(p.terra,[0,.72,-d+wall+.06],[w-.24,.44,.025]);
  batch.add(p.terra,[-w/2+wall+.06,1.95,-d/2],[.025,3.7,d-.34]);
  batch.add(p.terra,[w/2-wall-.06,1.95,-d/2],[.025,3.7,d-.34]);
}

export function buildMarketInterior(parent:T.Group,p:Palette,site:MarketInteriorSite):MarketInteriorBuild{
  const group=new T.Group();group.name=`Market interior · ${site.id}`;group.position.set(site.x,0,site.z);group.rotation.y=site.yaw;group.visible=false;group.userData.marketInteriorId=site.id;parent.add(group);
  const batch=new BoxBatch();addRoomShell(batch,p,site);addTradeProps(batch,p,site);batch.flush(group,`Market interior · ${site.id}`);
  addTextSign(group,p,site);
  const actorRig=buildActors(group,site);
  const idleGeometry=new T.CylinderGeometry(.22,.26,.34,8),idleItems=[-1,1].map((side,index)=>({position:[side*.84,.20,-site.depth*.58] as [number,number,number],scale:[.58,.35,.58] as [number,number,number],color:index?paletteColors.rose:paletteColors.cream}));
  addInstances(group,idleGeometry,productMaterial,idleItems,`Market interior ${site.id} · artisan work bowls`);
  const merchandise=buildProducts(group,p,site);
  const steam=addSteam(group,site);
  // One compact ceiling string: a paper lantern, its two brass rims and a ceiling hook per bay.
  const hookGeometry=new T.CylinderGeometry(.02,.02,.30,5),hooks=Array.from({length:3},(_,index)=>({position:[-1+index,3.52,-site.depth*.46] as [number,number,number],scale:[1,1,1] as [number,number,number],color:paletteColors.cream}));
  addInstances(group,hookGeometry,lanternMaterial,hooks,`Market interior ${site.id} · hanging lantern cords`);
  if(site.trade!=='lanterns'){
    const lampGeometry=makeLanternGeometry(),lamps=[-1,0,1].map((x,index)=>({position:[x,3.22,-site.depth*.46] as [number,number,number],scale:[.20,.31,.20] as [number,number,number],color:[paletteColors.orange,paletteColors.teal,paletteColors.pink][index]}));
    addInstances(group,lampGeometry,lanternMaterial,lamps,`Market interior hanging lanterns · ${site.id}`);
  }
  const update=(time:number,motion:boolean)=>{
    actorRig.update(time,motion);
    if(steam&&motion)steam(time);
    // Named references make the crafted goods and working scene easy to inspect without extra per-frame traversal.
    void merchandise;
  };
  return {group,update};
}

export const MARKET_INTERIOR_DRAW_BUDGET={visibleRooms:1,maximumPeople:3,lights:0,shadowCastingMeshes:0} as const;
export type {MarketInteriorId};
