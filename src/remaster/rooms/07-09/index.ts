import * as T from 'three';
import type {Palette} from '../../../world/materials';
import {createDomesticSurfaces} from '../../../world/domestic-surfaces';

type RoomRoots={playroom:T.Group;westStudy:T.Group;bedroom:T.Group;lounge:T.Group;living:T.Group};
export const ROOM_07_09_CAMERA_ANCHORS=Object.freeze({
  '07':{viewId:'playroom',viewName:'Upstairs, together',position:[-18.25,5.05,-8.4] as const,target:[-19.72,4.3,-12.2] as const,fov:55,floorY:3.3},
  '08':{viewId:'west-study',viewName:'West Study & Craft Wing',position:[-23.6,5.05,-10.0] as const,target:[-25.85,4.3,-12.4] as const,fov:56,floorY:3.3},
  '09':{viewId:'overlook',viewName:'Bedroom & shared lounge',position:[-14.2,5.05,-14.2] as const,target:[-9.6,3.95,-14.85] as const,fov:58,floorY:3.3},
});

const viewTextureCache=new WeakMap<Palette,T.Texture>();
const contactGeometry=new T.CircleGeometry(1,16);
const contactMaterialCache=new WeakMap<Palette,T.MeshBasicMaterial>();
const detailGeometry={box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,10,8),candle:new T.CylinderGeometry(.035,.043,.16,8)};
const temp=new T.Object3D();

function box(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,name:string,solid=false){
  const item=new T.Mesh(detailGeometry.box,material);item.name=name;item.position.set(x,y,z);item.scale.set(w,h,d);item.castShadow=false;item.receiveShadow=true;
  item.userData.remasterRole=/wall|window|frame|sill|lintel/i.test(name)?'architecture':'story-prop';
  if(solid)item.userData.solid=name;
  parent.add(item);return item;
}
function setSemantic(node:T.Object3D,id:string){node.userData.remasterSemantic=id;node.userData.remasterRoomLane='03';}
function createViewTexture(p:Palette){
  let texture=viewTextureCache.get(p);if(texture)return texture;
  if(typeof document==='undefined')return undefined;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const context=canvas.getContext('2d');if(!context)return undefined;
  const bands=['#263252','#33395a','#4a4560','#66526a','#8a5f63','#b06f56','#dc8e56'];bands.forEach((c,i)=>{context.fillStyle=c;context.fillRect(0,i*256/bands.length,512,256/bands.length+1);});
  context.fillStyle='#e4ad65';context.beginPath();context.arc(393,74,27,0,Math.PI*2);context.fill();
  context.fillStyle='#342b43';
  for(const [x,w,h] of [[0,78,90],[83,62,120],[153,84,82],[245,72,112],[325,53,76],[389,74,102],[470,54,88]] as const){
    context.fillRect(x,190-h,w,h);context.fillStyle='#efad61';
    for(let wx=x+12;wx<x+w-8;wx+=22)for(let wy=205-h;wy<184;wy+=23)context.fillRect(wx,wy,7,9);
    context.fillStyle='#342b43';
  }
  context.fillStyle='#17283a';context.beginPath();context.moveTo(0,205);context.lineTo(83,166);context.lineTo(150,198);context.lineTo(226,153);context.lineTo(300,199);context.lineTo(376,160);context.lineTo(512,205);context.lineTo(512,256);context.lineTo(0,256);context.fill();
  // A small original marigold silhouette gives the view a connection to the home garden.
  context.strokeStyle='#688152';context.lineWidth=4;context.beginPath();context.moveTo(40,256);context.quadraticCurveTo(67,221,50,187);context.stroke();
  for(const [x,y] of [[48,201],[58,218],[43,232]] as const){context.fillStyle='#e69a31';context.beginPath();context.arc(x,y,10,0,Math.PI*2);context.fill();context.fillStyle='#ffdc72';context.beginPath();context.arc(x,y,3,0,Math.PI*2);context.fill();}
  texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.ClampToEdgeWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.generateMipmaps=true;texture.anisotropy=4;
  viewTextureCache.set(p,texture);return texture;
}

/** A framed, curtained bedroom window with an original dusk view beyond the glass. */
function addBedroomWindow(bedroom:T.Group,living:T.Group,p:Palette){
  const group=new T.Group();group.name='Room 09 bedroom east window and exterior view';setSemantic(group,'room-09-bedroom-window');bedroom.add(group);
  const m=createDomesticSurfaces(p),x=-7.90,z=-14.55,floor=3.3,bottom=4.48,top=5.86,span=1.42;
  // Painted plaster wall around a real opening. The east wall closes the bedroom edge while
  // leaving the existing corridor doorway and the bed-to-window sightline clear.
  box(group,m.plaster,x,6.11,-14.525,.16,.50,4.05,'Room 09 bedroom window upper plaster wall',true);
  box(group,m.plaster,x,3.89,-14.525,.16,1.18,4.05,'Room 09 bedroom window lower plaster wall',true);
  const sideSpan=(4.05-span)/2;
  for(const sign of [-1,1])box(group,m.plaster,x,5.17,z+sign*(span/2+sideSpan/2),.16,top-bottom,sideSpan,'Room 09 bedroom window side pier',true);
  const sill=box(group,p.cream,x-.06,bottom,z,.24,.11,span+.22,'Room 09 bedroom window sill',true);
  sill.material=p.stone;
  box(group,p.stone,x-.06,top,z,.22,.09,span+.18,'Room 09 bedroom window lintel',true);
  for(const zz of [z-span/2,z+span/2])box(group,p.wood,x-.085,(bottom+top)/2,zz,.12,top-bottom+.08,.09,'Room 09 bedroom window frame jamb');
  for(const yy of [bottom+.04,(bottom+top)/2,top-.04])box(group,p.wood,x-.085,yy,z,.12,.045,span+.04,'Room 09 bedroom window frame rail');
  const viewMap=createViewTexture(p);
  const view=new T.Mesh(new T.PlaneGeometry(span-.13,top-bottom-.13),new T.MeshBasicMaterial({map:viewMap,color:viewMap?'#ffffff':'#6c6776',toneMapped:false}));
  view.name='Room 09 original exterior dusk view';view.rotation.y=-Math.PI/2;view.position.set(x+.15,(bottom+top)/2,z);view.userData.remasterRole='exterior-view';group.add(view);
  const glass=new T.Mesh(new T.PlaneGeometry(span-.11,top-bottom-.11),new T.MeshStandardMaterial({color:'#a8c5c8',transparent:true,opacity:.18,roughness:.25,metalness:.02,side:T.DoubleSide,depthWrite:false,emissive:'#516b72',emissiveIntensity:.12}));
  glass.name='Room 09 bedroom frosted glass pane';glass.rotation.y=-Math.PI/2;glass.position.set(x-.02,(bottom+top)/2,z);glass.renderOrder=2;glass.userData.remasterRole='window-glazing';group.add(glass);
  // Indigo cotton curtains gathered to the edges; embossed folds use the shared cloth material.
  box(group,p.iron,x-.18,top+.12,z,.06,.035,span+.55,'Room 09 curtain rod');
  for(const sign of [-1,1]){
    const panelZ=z+sign*(span/2+.13);
    box(group,p.cloth,x-.15,(bottom+top)/2,panelZ,.10,top-bottom+.12,.34,'Room 09 indigo window curtain');
    for(let fold=0;fold<3;fold++)box(group,p.ochre,x-.205,(bottom+top)/2,panelZ+(fold-1)*.085,.016,top-bottom-.18,.012,'Room 09 curtain embroidered fold');
  }
  group.userData.windowComponents=['frame','recessed sill','outside view','glazing','curtains','warm contribution'];
  group.userData.outsideView='procedural dusk skyline with garden marigolds';
  group.userData.floorY=floor;
  return group;
}

/** Add period-appropriate tools to the existing west study desk without moving its collision volume. */
function dressWestStudy(study:T.Group,p:Palette){
  const m=createDomesticSurfaces(p),craft=new T.Group();craft.name='Room 08 original craft still life';setSemantic(craft,'room-08-craft-still-life');study.add(craft);
  // A narrow embroidered runner leaves the table edge exposed and keeps the writing surface readable.
  box(craft,p.cloth,-25.85,4.047,-12.20,.68,.014,1.58,'Room 08 woven indigo craft-table runner');
  for(const zz of [-12.94,-12.80,-11.60,-11.46])box(craft,p.gold,-25.85,4.057,zz,.62,.006,.025,'Room 08 runner border stitching');
  box(craft,p.cream,-25.72,4.084,-12.27,.36,.025,.42,'Room 08 handmade paper stack');
  box(craft,p.paperTeal,-25.72,4.100,-12.27,.32,.012,.38,'Room 08 turquoise sketch sheet');
  const pencil=box(craft,p.ochre,-25.90,4.121,-12.22,.025,.025,.34,'Room 08 ochre drawing pencil');pencil.rotation.y=.18;
  const tray=new T.Mesh(new T.CylinderGeometry(.13,.15,.035,16),m.talavera);tray.name='Room 08 talavera paint palette';tray.position.set(-25.56,4.085,-11.68);tray.userData.remasterRole='story-prop';craft.add(tray);
  const wells=new T.InstancedMesh(detailGeometry.sphere,new T.MeshStandardMaterial({color:'#ffffff',roughness:.72}),6);wells.name='Room 08 small paint wells';
  const paints=[p.terra.color,p.ochre.color,p.teal.color,p.rose.color,p.blue.color,p.cream.color];
  for(let index=0;index<6;index++){const angle=index*Math.PI/3;temp.position.set(-25.56+Math.cos(angle)*.08,4.109,-11.68+Math.sin(angle)*.08);temp.scale.set(.035,.012,.035);temp.updateMatrix();wells.setMatrixAt(index,temp.matrix);wells.setColorAt(index,paints[index]);}
  wells.instanceMatrix.needsUpdate=true;wells.computeBoundingSphere();wells.userData.remasterRole='story-prop';craft.add(wells);
  const hoop=new T.Mesh(new T.TorusGeometry(.16,.014,6,24),p.gold);hoop.name='Room 08 carved embroidery hoop';hoop.position.set(-26.10,4.20,-12.57);hoop.rotation.x=Math.PI/2;hoop.userData.remasterRole='story-prop';craft.add(hoop);
  const fabric=new T.Mesh(new T.CircleGeometry(.145,24),p.cloth);fabric.name='Room 08 unfinished marigold embroidery';fabric.position.set(-26.10,4.20,-12.56);fabric.rotation.x=Math.PI/2;fabric.userData.remasterRole='story-prop';craft.add(fabric);
  // Hand-shaped ceramic cup and three wooden brushes in a shared, low-profile cluster.
  const cup=new T.Mesh(new T.CylinderGeometry(.075,.09,.12,12),m.talavera);cup.name='Room 08 ceramic brush cup';cup.position.set(-26.10,4.15,-11.84);craft.add(cup);
  for(let i=0;i<3;i++){const brush=box(craft,p.woodLight,-26.10+(i-1)*.045,4.28,-11.84,.018,.28,.018,'Room 08 wooden paintbrush');brush.rotation.z=(i-1)*.10;}
  craft.userData.story='hand-painted paper flowers, local craft tools and marigold embroidery';
}

/** Add the domestic ofrenda's textile and meaningful offerings around the existing portrait. */
function enrichBedroomOfrenda(bedroom:T.Group,p:Palette){
  const altar=bedroom.getObjectByName('Bedroom mother portrait altar');if(!altar)return;
  setSemantic(altar,'room-09-family-ofrenda');
  const cloth=box(altar,p.cloth,0,1.08,-.23,.86,.72,.035,'Room 09 embroidered ofrenda backdrop');cloth.userData.remasterRole='story-textile';
  for(let index=-3;index<=3;index++){
    const diamond=box(altar,p.gold,index*.105,1.08+Math.abs(index)*.018,-.198,.045,.045,.012,'Room 09 marigold-thread embroidery');diamond.rotation.z=Math.PI/4;
  }
  const m=createDomesticSurfaces(p);
  const water=new T.Mesh(new T.CylinderGeometry(.09,.12,.055,14),m.talavera);water.name='Room 09 small water offering';water.position.set(-.30,.755,-.095);water.userData.remasterRole='ofrenda-object';altar.add(water);
  const bread=new T.Mesh(new T.SphereGeometry(.085,10,7),p.bread);bread.name='Room 09 pan de muerto offering';bread.scale.set(1,.48,.72);bread.position.set(.30,.77,-.095);bread.userData.remasterRole='ofrenda-object';altar.add(bread);
  const flowerGeo=new T.SphereGeometry(.045,8,6),flowers=new T.InstancedMesh(flowerGeo,new T.MeshStandardMaterial({color:'#ffffff',roughness:.82}),11);flowers.name='Room 09 altar cempasuchil garland';
  for(let index=0;index<11;index++){
    const x=-.42+index*.084;temp.position.set(x,.755,.17);temp.scale.set(.82,.64,.8);temp.updateMatrix();flowers.setMatrixAt(index,temp.matrix);flowers.setColorAt(index,index%2?p.yellow.color:p.orange.color);
  }
  flowers.instanceMatrix.needsUpdate=true;flowers.computeBoundingSphere();flowers.userData.remasterRole='ofrenda-object';altar.add(flowers);
  altar.userData.ofrendaObjects=['portrait','candlelight','marigold garland','water','pan de muerto','embroidered textile'];
}

function addContactShadows(root:T.Group,p:Palette,name:string,items:ReadonlyArray<{x:number;z:number;rx:number;rz:number}>,floorY:number){
  let material=contactMaterialCache.get(p);
  if(!material){material=new T.MeshBasicMaterial({color:'#26192b',transparent:true,opacity:.16,depthWrite:false,toneMapped:false});contactMaterialCache.set(p,material);}
  const shadows=new T.InstancedMesh(contactGeometry,material,items.length);shadows.name=`${name} contact-shadow instance batch`;shadows.instanceMatrix.setUsage(T.StaticDrawUsage);shadows.renderOrder=1;
  items.forEach((item,index)=>{temp.position.set(item.x,floorY+.012,item.z);temp.rotation.set(-Math.PI/2,0,0);temp.scale.set(item.rx,item.rz,1);temp.updateMatrix();shadows.setMatrixAt(index,temp.matrix);});
  shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();shadows.userData.remasterRole='contact-shadow';shadows.userData.qualityTier='high-and-low';shadows.castShadow=false;shadows.receiveShadow=false;root.add(shadows);
}

function tagCamera(root:T.Group,id:'07'|'08'|'09'){
  root.userData.remasterRoomId=id;root.userData.remasterCamera=ROOM_07_09_CAMERA_ANCHORS[id];root.userData.remasterLane='03';
}

/** Applied by the live upper-home room factory after its original geometry is built. */
export function applyRooms0709Remaster(rooms:RoomRoots,p:Palette){
  tagCamera(rooms.playroom,'07');tagCamera(rooms.westStudy,'08');tagCamera(rooms.bedroom,'09');tagCamera(rooms.lounge,'09');
  rooms.living.userData.remasterRoomLane='03';
  for(const actorName of ['Seated child 1 with controller','Family member working at the study craft table']){
    const actor=rooms.living.getObjectByName(actorName);if(actor){actor.userData.remasterRole='featured-character';actor.userData.remasterRoomId=actorName.includes('child')?'07':'08';const face=actor.getObjectByName('face');if(face)setSemantic(face,actor.userData.remasterRoomId==='07'?'room-07-child-face':'room-08-crafter-face');}
  }
  const companion=rooms.living.getObjectByName('Study companion arranging marigolds and keepsake notes');
  if(companion){companion.userData.remasterRoomId='08';companion.userData.remasterRole='room-character';const face=companion.getObjectByName('face');if(face)setSemantic(face,'room-08-companion-face');}
  const mourner=rooms.living.getObjectByName('Woman crying at mother portrait');
  if(mourner){mourner.userData.remasterRoomId='09';mourner.userData.remasterRole='room-character';const face=mourner.getObjectByName('face');if(face)setSemantic(face,'room-09-family-face');}
  dressWestStudy(rooms.westStudy,p);
  addBedroomWindow(rooms.bedroom,rooms.living,p);
  enrichBedroomOfrenda(rooms.bedroom,p);
  addContactShadows(rooms.playroom,p,'Room 07',[
    {x:-19.25,z:-12.3,rx:.75,rz:1.38},{x:-20.04,z:-12.22,rx:.42,rz:.88},{x:-22.33,z:-12.35,rx:1.26,rz:.39},
    {x:-19.72,z:-11.65,rx:.30,rz:.25},{x:-19.72,z:-12.79,rx:.32,rz:.26},
  ],3.3);
  addContactShadows(rooms.westStudy,p,'Room 08',[
    {x:-25.85,z:-12.2,rx:.48,rz:.90},{x:-24.55,z:-9.35,rx:.72,rz:.43},{x:-25.4,z:-15.6,rx:.43,rz:.55},
    {x:-25.10,z:-12.2,rx:.25,rz:.23},{x:-24.85,z:-13.45,rx:.25,rz:.23},
  ],3.3);
  addContactShadows(rooms.bedroom,p,'Room 09 bedroom',[
    {x:-9.6,z:-14.85,rx:.84,rz:1.05},{x:-11.9,z:-16.03,rx:.80,rz:.33},{x:-11.15,z:-12.92,rx:.42,rz:.33},
    {x:-11.82,z:-13.72,rx:.25,rz:.25},
  ],3.3);
  addContactShadows(rooms.lounge,p,'Room 09 lounge',[
    {x:-10.4,z:-8.60,rx:1.15,rz:.43},{x:-10.4,z:-10.12,rx:.53,rz:.49},{x:-8.55,z:-11.0,rx:.50,rz:.66},
    {x:-12.62,z:-9.15,rx:.36,rz:.46},{x:-10.95,z:-8.75,rx:.22,rz:.22},{x:-9.85,z:-8.75,rx:.22,rz:.22},
  ],3.3);
  return ROOM_07_09_CAMERA_ANCHORS;
}
