import * as T from 'three';
import {exhibits,exhibitById,boneFacts} from '../world-learning-data.mjs';
import {trailTasks,graphSegments} from '../learning-trail.mjs';
import {exhibitLocations,courseSample,advanceCourse,completedCoursePieces} from './exhibit-model.mjs';
import {academicDisplayAssetById} from './academic-display-assets.mjs';

export type StudyChallenge={title:string;question:string;choices:string[];visual:string;progress:string};
export type MaterialView='color'|'normal'|'roughness'|'finished';
type Callbacks={activityAnswer:(choice:number)=>void;request:(id:string)=>void;change:()=>void;piece:(piece:number)=>void;answer:(id:string,choice:number)=>string};
export type StudyState={id:string;page:number;pages:number;title:string;text:string;visual:string;walking:boolean;x:number;piece:number;complete:boolean;quiz:boolean;feedback:string;level?:string;bone:number;challenge:StudyChallenge|null;materialView:MaterialView;displayAsset?:{id:string;kind:string;role?:string;path:string;preview:string;label:string;alt:string}};
const MATERIAL_VIEWS:MaterialView[]=['color','normal','roughness','finished'];
const W=1024,H=1280;
const STORY_PLATES=[
 {until:3,url:'/academics/story-empty-frame.jpg',caption:'The empty frame at the centre of the family ofrenda.'},
 {until:6,url:'/academics/story-town-lantern.jpg',caption:'Lucía carries a lit paper lantern past papel picado banners.'},
 {until:11,url:'/academics/story-marigold-bridge.jpg',caption:'Across the marigold bridge, Abuela Rosa waits on the terrace.'},
 {until:15,url:'/academics/story-remembrance-acts.jpg',caption:'Pan de muerto, cempasúchil, an alebrije, and warm chocolate.'},
 {until:99,url:'/academics/story-bicycle-home.jpg',caption:'The photograph of the bent bicycle fills the wooden frame.'},
];
const STORY_FOLIO_CAPTIONS=[
 'The story room · Where the short story and 3D world meet',
 'Characters · Lucía, Abuela Rosa, Elena, Marisol, Inés & Mateo',
 'Setting · Living town at dusk, marigold bridge & city of lanterns',
 'Conflict & Climax · Fear of getting the memory wrong',
 'Plot Arc · Exposition, rising action, climax & return',
 'Chapter I · The empty carved frame on the family altar',
 'Chapter I · Names and dishes gathered from everyone',
 'Chapter II · A paper lantern pressed into her hands',
 'Chapter II · Past the baker, the musicians, and the gate',
 'Chapter III · Stepping onto the bridge of marigold petals',
 'Chapter IV · Abuela Rosa waiting on the Arrival Terrace',
 'Chapter IV · Walking together down the glowing avenue',
 'Chapter V · Four acts of remembrance across the city',
 'Chapter V · Bread, petals, alebrije wings, and hot chocolate',
 'Chapter VI · A grandmother tells the story of a bent wheel',
 'Chapter VI · The sister who laughed loudest in the yard',
 'Chapter VII · Carrying that story back across the night',
 'Chapter VIII · Morning light through the tall home windows',
 'Chapter VIII · Filling the empty wooden frame at dawn',
];
const BOARD_IMAGES:Record<string,string>={
 'cover-front':'/textures/playroom/cd-front.webp',
 'cover-back':'/textures/playroom/cd-back.webp',
 'comic':'/academics/german-comic.jpg',
 'pamphlet-outside':'/academics/pamphlet-page-1.jpg',
 'pamphlet-inside':'/academics/pamphlet-page-2.jpg',
};
function storyPlateFor(pageIndex:number){return STORY_PLATES.find(p=>pageIndex<=p.until)??STORY_PLATES[STORY_PLATES.length-1];}
function storyCaptionFor(pageIndex:number,pageTitle:string,fallback:string){return STORY_FOLIO_CAPTIONS[pageIndex]??(pageTitle?`${pageTitle} · ${fallback}`:fallback);}
function createCurvedPageGeometry(width:number,height:number,side:-1|1){
 const geom=new T.PlaneGeometry(width,height,18,1);
 const pos=geom.attributes.position;
 for(let i=0;i<pos.count;i++){
  const rawX=pos.getX(i);
  const u=(rawX/width)+0.5; // 0..1 across width
  const distFromSpine=side===1?u:1-u;
  const x=side===1?distFromSpine*width:-distFromSpine*width;
  const z=Math.sin(distFromSpine*Math.PI)*0.056-(1-distFromSpine)*0.022;
  pos.setX(i,x);pos.setZ(i,z);
 }
 geom.computeVertexNormals();
 return geom;
}
/** Physical town plaques, an ancient book pedestal for the story room, and inspectable 3D learning objects. No new lights or colliders. */
export function createLearningObjects(scene:T.Scene,host:HTMLElement,canvas:HTMLCanvasElement,events:Callbacks,townSurface?:T.MeshStandardMaterial){
 const root=new T.Group();root.name='Town learning collection';scene.add(root);
 const materials:T.Material[]=[],textures:T.Texture[]=[],geometries:T.BufferGeometry[]=[];
 const materialCache=new Map<string,T.MeshBasicMaterial>();
 const material=(color:string)=>{if(materialCache.has(color))return materialCache.get(color)!;const m=new T.MeshBasicMaterial({color});materials.push(m);materialCache.set(color,m);return m;};
 const cream=material('#f6e9ca'),ink=material('#302033'),wood=material('#704837'),gold=material('#f3b84e'),teal=material('#7fb8ac');
 const stoneDark=material('#3a3140'),stoneMid=material('#53485a'),leather=material('#521d24'),leatherTrim=material('#c89238'),parchmentBlock=material('#e7d5af');
 const boxGeometry=new T.BoxGeometry(1,1,1),sphereGeometry=new T.SphereGeometry(1,10,7);geometries.push(boxGeometry,sphereGeometry);
 function box(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){const mesh=new T.Mesh(boxGeometry,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;}
 function ball(parent:T.Object3D,x:number,y:number,z:number,r:number,mat:T.Material){const mesh=new T.Mesh(sphereGeometry,mat);mesh.position.set(x,y,z);mesh.scale.setScalar(r);parent.add(mesh);return mesh;}
 function textTexture(text:string){const c=document.createElement('canvas');c.width=256;c.height=320;const ctx=c.getContext('2d')!;ctx.fillStyle='#2a1d30';ctx.fillRect(0,0,256,320);ctx.fillStyle='#efb85c';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('DISCOVER THE TOWN',128,40);ctx.font='25px serif';wrap(ctx,text,128,92,218,32,5,true);ctx.fillStyle='#f5e6cc';ctx.font='15px sans-serif';ctx.fillText('Inspect  ·  ◇',128,285);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t;}
 function townBookTexture(){const c=document.createElement('canvas');c.width=320;c.height=240;const ctx=c.getContext('2d')!;ctx.fillStyle='#f3e4c3';ctx.fillRect(0,0,320,240);ctx.fillStyle='rgba(70,40,25,0.16)';ctx.fillRect(154,0,12,240);ctx.strokeStyle='#9a3626';ctx.lineWidth=3;ctx.strokeRect(10,10,136,220);ctx.strokeRect(174,10,136,220);ctx.fillStyle='#a62324';ctx.font='bold 46px serif';ctx.fillText('O',186,74);ctx.fillStyle='#3b2420';ctx.font='13px serif';ctx.fillText('The Lantern',24,48);ctx.fillText('on the',24,68);ctx.fillText('Marigold',24,88);ctx.fillText('Bridge',24,108);ctx.fillStyle='#cf8a2e';ctx.fillRect(24,126,108,74);ctx.fillStyle='#2d1c1b';for(let i=0;i<7;i++)ctx.fillRect(i<3?228:186,44+i*22,i<3?68:110,6);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t;}
 const plaqueGeometry=new T.PlaneGeometry(.7,.875);geometries.push(plaqueGeometry);
 const townBookGeometry=new T.PlaneGeometry(.62,.46);geometries.push(townBookGeometry);
 const missionRingGeometry=new T.TorusGeometry(.30,.018,4,24);geometries.push(missionRingGeometry);
 const boards=exhibits.map(ex=>{const loc=exhibitLocations.find(l=>l.id===ex.id)!,group=new T.Group();group.position.fromArray(loc.position);group.rotation.y=loc.yaw;root.add(group);
  let face:T.Mesh;
  if(ex.id==='story'){
   // Ancient carved pedestal with an open tome resting flat on the angled stand, firmly rooted into the floor.
   box(group,0,.03,0,.62,.10,.50,stoneDark);
   box(group,0,.12,0,.46,.08,.36,stoneMid);
   box(group,0,.52,0,.22,.72,.22,stoneDark);
   box(group,0,.88,0,.42,.08,.32,stoneMid);
   box(group,0,.85,0,.28,.025,.28,leatherTrim);
   const desk=new T.Group();desk.position.set(0,.98,.02);desk.rotation.x=-0.58;group.add(desk);
   box(desk,0,0,0,.78,.56,.05,wood);
   box(desk,0,-.26,.04,.78,.04,.07,leatherTrim);
   box(desk,-.17,0,.035,.32,.48,.025,leather);
   box(desk,.17,0,.035,.32,.48,.025,leather);
   box(desk,-.16,0,.058,.29,.44,.032,parchmentBlock);
   box(desk,.16,0,.058,.29,.44,.032,parchmentBlock);
   box(desk,0,0,.042,.06,.48,.03,leatherTrim);
   const m=new T.MeshBasicMaterial({map:townBookTexture(),side:T.DoubleSide});materials.push(m);
   face=new T.Mesh(townBookGeometry,m);face.position.set(0,0,.082);face.userData.exhibit=ex.id;desk.add(face);
  }else{
   const m=new T.MeshBasicMaterial({map:textTexture(ex.name),side:T.DoubleSide});materials.push(m);
   const asset=academicDisplayAssetById[ex.id];
   face=new T.Mesh(plaqueGeometry,m);
   if(asset){
    // The preview photo loads the first time its plaque is drawn, not when the town is built.
    const plaque=face;
    plaque.onBeforeRender=()=>{
     plaque.onBeforeRender=()=>{};
     if(disposed)return;
     const image=new T.TextureLoader().load(asset.preview,loaded=>{
      if(disposed){loaded.dispose();return;}
      loaded.colorSpace=T.SRGBColorSpace;m.map=loaded;m.needsUpdate=true;changed();
     });
     image.colorSpace=T.SRGBColorSpace;textures.push(image);
    };
   }face.position.y=1.5;face.userData.exhibit=ex.id;face.userData.displayAsset=asset?.id;group.add(face);
   box(group,0,1.5,-.035,.76,.935,.06,wood);box(group,0,.56,-.04,0.075,1.02,0.075,wood);box(group,0,.08,-.04,.38,.06,.26,stoneMid);box(group,0,.025,-.04,.52,.07,.36,stoneDark);
  }
  const missionRing=new T.Mesh(missionRingGeometry,gold);missionRing.rotation.x=Math.PI/2;missionRing.position.y=.03;missionRing.visible=false;group.add(missionRing);group.name=ex.name;group.visible=ex.id==='story';return {ex,group,face,missionRing,position:new T.Vector3(...loc.position)};
 });
 const detail=new T.Group();detail.name='Inspected learning object';detail.visible=false;scene.add(detail);
 const pageCanvas=document.createElement('canvas');pageCanvas.width=W;pageCanvas.height=H;const ctx=pageCanvas.getContext('2d')!;
 const pageTexture=new T.CanvasTexture(pageCanvas);pageTexture.colorSpace=T.SRGBColorSpace;pageTexture.generateMipmaps=false;pageTexture.minFilter=T.LinearFilter;textures.push(pageTexture);
 const faceMaterial=new T.MeshBasicMaterial({map:pageTexture,depthTest:false,toneMapped:false});materials.push(faceMaterial);
 const detailGeometry=new T.PlaneGeometry(2.4,3);geometries.push(detailGeometry);const face=new T.Mesh(detailGeometry,faceMaterial);face.position.set(0,2,.01);detail.add(face);
 const detailWood=new T.MeshBasicMaterial({color:'#6c4736',depthTest:false});materials.push(detailWood);
 const detailBoardBack=box(detail,0,2,-.05,2.48,3.08,.10,detailWood);const detailBoardFoot=box(detail,0,.06,-.06,1.05,.16,.48,detailWood);
 const detailBoardStem=box(detail,0,.32,-.06,.14,.46,.14,detailWood);
 const props=new T.Group();detail.add(props);

 // The inspect-only spread is not visible from the town. Build it synchronously
 // on first open, before the camera switches, while leaving the in-world tome alone.
 let storyBook:ReturnType<typeof buildStoryBook>|undefined;
 function buildStoryBook(){
  // ── Dedicated 3D Ancient Pedestal & Laid-Down Open Illuminated Book ('story' exhibit) ──
  const bookMat=(color:string)=>new T.MeshBasicMaterial({color,depthTest:true});
  const bStoneDark=bookMat('#2f2636'),bStoneMid=bookMat('#4a3e54'),bWood=bookMat('#543022'),bBrass=bookMat('#d9a441'),bLeather=bookMat('#4a1720'),bLeatherBack=bookMat('#371018'),bPageBlock=bookMat('#e5d2ab'),bRibbon=bookMat('#9f1f2b'),bWax=bookMat('#f8ebd0'),bFlame=bookMat('#ffbe52');
  materials.push(bStoneDark,bStoneMid,bWood,bBrass,bLeather,bLeatherBack,bPageBlock,bRibbon,bWax,bFlame);
  const bookDetail=new T.Group();bookDetail.name='Ancient story book on pedestal';bookDetail.visible=false;detail.add(bookDetail);
  // Carved ancient stone & bronze pedestal
  box(bookDetail,0,.07,0,1.22,.14,.92,bStoneDark);
  box(bookDetail,0,.18,0,.96,.10,.72,bStoneMid);
  box(bookDetail,0,.62,0,.38,.80,.34,bStoneDark);
  for(const fx of [-.14,0,.14])box(bookDetail,fx,.62,.18,.045,.74,.03,bStoneMid);
  box(bookDetail,0,.99,0,.46,.05,.42,bBrass);
  box(bookDetail,0,1.08,0,.98,.14,.74,bStoneMid);
  // Sloped lectern cradle resting on the pedestal (tilted forward toward reader)
  const cradle=new T.Group();cradle.position.set(0,1.24,.06);cradle.rotation.x=-0.72;bookDetail.add(cradle);
  box(cradle,0,0,0,2.56,1.62,.08,bWood);
  box(cradle,0,-.79,.065,2.56,.07,.13,bWood);
  box(cradle,0,.80,.045,2.58,.035,.04,bBrass);
  box(cradle,0,-.77,.13,2.56,.035,.025,bBrass);
  box(cradle,-1.27,0,.045,.035,1.62,.04,bBrass);
  box(cradle,1.27,0,.045,.035,1.62,.04,bBrass);
  // Brass candle sconce on top-right corner of the pedestal lectern
  const sconce=new T.Group();sconce.position.set(1.10,.64,.08);sconce.rotation.x=0.72;cradle.add(sconce);
  box(sconce,0,0,0,.16,.03,.16,bBrass);
  box(sconce,0,.12,0,.07,.22,.07,bWax);
  ball(sconce,0,.27,0,.032,bFlame);
  // Open ancient book laid down on the angled cradle
  const bookCenter=new T.Group();bookCenter.position.set(0,.03,.06);cradle.add(bookCenter);
  box(bookCenter,0,0,0,.15,1.44,.06,bLeather);
  for(const ry of [-.52,-.18,.18,.52])box(bookCenter,0,ry,.032,.14,.035,.015,bBrass);
  // Left & right spread canvases
  const leftCanvas=document.createElement('canvas');leftCanvas.width=W;leftCanvas.height=H;const lctx=leftCanvas.getContext('2d')!;
  const rightCanvas=document.createElement('canvas');rightCanvas.width=W;rightCanvas.height=H;const rctx=rightCanvas.getContext('2d')!;
  const leftTexture=new T.CanvasTexture(leftCanvas);leftTexture.colorSpace=T.SRGBColorSpace;leftTexture.generateMipmaps=true;leftTexture.minFilter=T.LinearMipmapLinearFilter;leftTexture.anisotropy=8;
  const rightTexture=new T.CanvasTexture(rightCanvas);rightTexture.colorSpace=T.SRGBColorSpace;rightTexture.generateMipmaps=true;rightTexture.minFilter=T.LinearMipmapLinearFilter;rightTexture.anisotropy=8;
  const coverCanvas=document.createElement('canvas');coverCanvas.width=512;coverCanvas.height=640;
  {const cctx=coverCanvas.getContext('2d')!;cctx.fillStyle='#46161e';cctx.fillRect(0,0,512,640);cctx.strokeStyle='#dca642';cctx.lineWidth=10;cctx.strokeRect(24,24,464,592);cctx.lineWidth=3;cctx.strokeRect(42,42,428,556);cctx.fillStyle='#f4d488';cctx.font='600 20px sans-serif';cctx.textAlign='center';cctx.fillText('ENGLISH · SHORT STORY',256,120);cctx.font='italic 600 44px Georgia,serif';cctx.fillText('The Lantern',256,260);cctx.fillText('on the',256,318);cctx.fillText('Marigold Bridge',256,376);cctx.strokeStyle='#dca642';cctx.beginPath();cctx.arc(256,480,44,0,Math.PI*2);cctx.stroke();cctx.fillStyle='#dca642';cctx.font='30px serif';cctx.fillText('✦',256,491);}
  const coverTexture=new T.CanvasTexture(coverCanvas);coverTexture.colorSpace=T.SRGBColorSpace;
  textures.push(leftTexture,rightTexture,coverTexture);
  const leftMat=new T.MeshBasicMaterial({map:leftTexture,depthTest:true,toneMapped:false});
  const rightMat=new T.MeshBasicMaterial({map:rightTexture,depthTest:true,toneMapped:false});
  const coverArtMat=new T.MeshBasicMaterial({map:coverTexture,depthTest:true,toneMapped:false});
  const turnMat=new T.MeshBasicMaterial({map:rightTexture,side:T.DoubleSide,depthTest:true,toneMapped:false});
  materials.push(leftMat,rightMat,coverArtMat,turnMat);
  const leftPageGeom=createCurvedPageGeometry(1.06,1.38,-1),rightPageGeom=createCurvedPageGeometry(1.06,1.38,1),turnPageGeom=createCurvedPageGeometry(1.05,1.37,1),coverPlateGeom=new T.PlaneGeometry(1.08,1.42);
  geometries.push(leftPageGeom,rightPageGeom,turnPageGeom,coverPlateGeom);
  // Right hinged cover + stacked page block + curved right page
  const rightCoverGroup=new T.Group();rightCoverGroup.position.set(.04,0,0);bookCenter.add(rightCoverGroup);
  box(rightCoverGroup,.56,0,.01,1.14,1.46,.04,bLeather);
  for(const [cx,cy] of [[1.08,.68],[1.08,-.68]])box(rightCoverGroup,cx,cy,.032,.11,.11,.015,bBrass);
  box(rightCoverGroup,.54,0,.065,1.06,1.38,.082,bPageBlock);
  const rightPageMesh=new T.Mesh(rightPageGeom,rightMat);rightPageMesh.position.set(0,0,.112);rightPageMesh.userData.bookNav=1;rightCoverGroup.add(rightPageMesh);
  // Bookmark ribbon draping down from the lower spine
  box(bookCenter,0,-.77,.05,.045,.26,.012,bRibbon);
  // Left hinged cover (swings open during entry animation!) + stacked page block + curved left page
  const leftCoverGroup=new T.Group();leftCoverGroup.position.set(-.04,0,0);bookCenter.add(leftCoverGroup);
  box(leftCoverGroup,-.56,0,.01,1.14,1.46,.04,bLeather);
  for(const [cx,cy] of [[-1.08,.68],[-1.08,-.68]])box(leftCoverGroup,cx,cy,.032,.11,.11,.015,bBrass);
  const frontCoverPlate=new T.Mesh(coverPlateGeom,coverArtMat);frontCoverPlate.position.set(-.56,0,-.012);frontCoverPlate.rotation.y=Math.PI;leftCoverGroup.add(frontCoverPlate);
  box(leftCoverGroup,-.54,0,.065,1.06,1.38,.082,bPageBlock);
  const leftPageMesh=new T.Mesh(leftPageGeom,leftMat);leftPageMesh.position.set(0,0,.112);leftPageMesh.userData.bookNav=-1;leftCoverGroup.add(leftPageMesh);
  // Turning leaf mesh sweeping across the spine during page turns
  const turnLeafPivot=new T.Group();turnLeafPivot.position.set(0,0,.118);turnLeafPivot.visible=false;bookCenter.add(turnLeafPivot);
  const turnLeafMesh=new T.Mesh(turnPageGeom,turnMat);turnLeafPivot.add(turnLeafMesh);
  return {bookDetail,lctx,rctx,leftTexture,rightTexture,leftCoverGroup,turnLeafPivot,leftPageMesh,rightPageMesh};
 }
 function ensureStoryBook(){return storyBook??=buildStoryBook();}

 const raycaster=new T.Raycaster(),mouse=new T.Vector2(),normal=new T.Vector3(),target=new T.Vector3();
 let wide=false,challenge:StudyChallenge|null=null;
 const currentPage=()=>{const ex=exhibitById(active)!;return challenge?{title:challenge.title,text:challenge.question,visual:challenge.visual}:ex.pages[page];};
 const currentTask=()=>challenge??trailTasks.find(t=>t.id===exhibitById(active)?.level);
 let active='',enabled=false,tourVisible=false,page=0,quiz=false,feedback='',walking=false,keyWalk=0,x=0,completed=0,selectedBone=0,jointBent=false,lastPiece=-1,lastVisual='',revision=0,pointer={x:0,y:0};
 let materialView:MaterialView='finished';
 let bookOpen=1,turnProgress=1,turnDir=1;
 const covers=new Map<string,HTMLImageElement>();let disposed=false;
 const isReducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let animateBook=true;
 function loadPlate(url:string){
  let image=covers.get(url);
  if(!image&&typeof Image!=='undefined'){
   image=new Image();covers.set(url,image);
   image.onload=()=>{if(!disposed&&active){draw();changed();}};
   image.src=url;
  }
  return image;
 }
 function state():StudyState|null{const ex=exhibitById(active);if(!ex)return null;const p=currentPage();return {id:ex.id,page,pages:ex.pages.length,title:p.title,text:p.text,visual:p.visual,walking,x,piece:courseSample(x).index,complete:x===24,quiz,feedback,level:ex.level,bone:selectedBone,challenge,materialView,displayAsset:academicDisplayAssetById[ex.id]};}
 function changed(){host.dataset.study=active||'none';host.dataset.courseX=x.toFixed(3);host.dataset.courseY=courseSample(x).y.toFixed(3);host.dataset.courseAvatar=JSON.stringify(courier.position.toArray());host.dataset.studyBone=String(selectedBone);host.dataset.coursePieces=String(completed);host.dataset.studyPage=String(page+1);events.change();}

 function drawParchment(c:CanvasRenderingContext2D,spineOnRight:boolean){
  const grad=c.createLinearGradient(0,0,W,0);
  if(spineOnRight){grad.addColorStop(0,'#ecd7af');grad.addColorStop(.08,'#f7ebd1');grad.addColorStop(.86,'#f6e9cc');grad.addColorStop(1,'#cfb488');}
  else{grad.addColorStop(0,'#cfb488');grad.addColorStop(.14,'#f6e9cc');grad.addColorStop(.92,'#f7ebd1');grad.addColorStop(1,'#ecd7af');}
  c.fillStyle=grad;c.fillRect(0,0,W,H);
  // Subtle parchment grain lines
  c.fillStyle='rgba(120,80,40,0.03)';
  for(let yy=48;yy<H;yy+=26)c.fillRect(36,yy,W-72,1.5);
  // Illuminated crimson & antique gold double border
  c.strokeStyle='#8e2d25';c.lineWidth=4;c.strokeRect(46,44,W-92,H-88);
  c.strokeStyle='#cf9b3c';c.lineWidth=2;c.strokeRect(60,58,W-120,H-116);
  // Corner diamond rosettes
  c.fillStyle='#a83028';
  for(const [rx,ry] of [[60,58],[W-60,58],[60,H-58],[W-60,H-58]]){
   c.beginPath();c.moveTo(rx,ry-11);c.lineTo(rx+11,ry);c.lineTo(rx,ry+11);c.lineTo(rx-11,ry);c.closePath();c.fill();
  }
 }

 function drawStoryBook(){
  const {lctx,rctx,leftTexture,rightTexture}=ensureStoryBook();
  const ex=exhibitById('story')!;const p=currentPage();const task=currentTask();
  // ── Left Page: Illustrated Storybook Plate ──
  drawParchment(lctx,true);
  lctx.textAlign='center';
  lctx.fillStyle='#8c2e23';lctx.font='600 24px "Source Sans 3",sans-serif';
  lctx.fillText('THE LANTERN ON THE MARIGOLD BRIDGE',W/2,124);
  lctx.strokeStyle='#cf9b3c';lctx.lineWidth=2;lctx.beginPath();lctx.moveTo(190,148);lctx.lineTo(W-190,148);lctx.stroke();
  const plate=storyPlateFor(page);
  const img=loadPlate(plate.url);
  if(page+1<ex.pages.length)loadPlate(storyPlateFor(page+1).url);
  const frameX=112,frameY=205,frameW=W-224,frameH=590;
  lctx.fillStyle='#2a1a24';lctx.fillRect(frameX-10,frameY-10,frameW+20,frameH+20);
  lctx.strokeStyle='#d6a141';lctx.lineWidth=5;lctx.strokeRect(frameX-12,frameY-12,frameW+24,frameH+24);
  if(img&&img.complete&&img.naturalWidth){
   const scale=Math.max(frameW/img.naturalWidth,frameH/img.naturalHeight);
   const sw=frameW/scale,sh=frameH/scale,sx=(img.naturalWidth-sw)/2,sy=(img.naturalHeight-sh)/2;
   lctx.drawImage(img,sx,sy,sw,sh,frameX,frameY,frameW,frameH);
  }else{
   const g=lctx.createLinearGradient(frameX,frameY,frameX,frameY+frameH);
   g.addColorStop(0,'#2e1f3a');g.addColorStop(1,'#8c4524');lctx.fillStyle=g;lctx.fillRect(frameX,frameY,frameW,frameH);
   lctx.fillStyle='#f3c86f';lctx.font='italic 36px Fraunces,Georgia,serif';lctx.fillText('Illuminated Storybook Plate',W/2,frameY+frameH/2);
  }
  lctx.fillStyle='#4f3834';lctx.font='italic 30px Fraunces,Georgia,serif';
  wrap(lctx,storyCaptionFor(page,p.title,plate.caption),W/2,865,740,42,3,true);
  lctx.fillStyle='#8c2e23';lctx.font='600 22px "Source Sans 3",sans-serif';
  lctx.fillText('✦  Tap left page to turn back  ✦',W/2,1165);
  lctx.fillStyle='#6c5344';lctx.font='24px "Source Sans 3",sans-serif';
  lctx.fillText(`Folio ${page+1}  ·  ${ex.subject}`,W/2,1205);

  // ── Right Page: Illuminated Colored Drop-Cap Typography ──
  drawParchment(rctx,false);
  rctx.textAlign='center';
  rctx.fillStyle='#7e251d';rctx.font='italic 600 54px Fraunces,Georgia,serif';
  const headingText=challenge?challenge.title:quiz?'Keep a discovery':p.title;
  const titleEnd=wrap(rctx,headingText,W/2,154,780,64,2,true);
  rctx.strokeStyle='#cf9b3c';rctx.lineWidth=2;rctx.beginPath();rctx.moveTo(180,titleEnd+8);rctx.lineTo(W-180,titleEnd+8);rctx.stroke();
  rctx.fillStyle='#a83028';rctx.beginPath();rctx.moveTo(W/2,titleEnd);rctx.lineTo(W/2+9,titleEnd+8);rctx.lineTo(W/2,titleEnd+16);rctx.lineTo(W/2-9,titleEnd+8);rctx.closePath();rctx.fill();

  const rawText=(challenge?challenge.question:quiz?(feedback||(task?.question??'')):p.text).trim();
  const match=rawText.match(/^([“"'(\[]*)([A-Za-zÁÉÍÓÚÑáéíóúñ])([\s\S]*)$/);
  const leadQuote=match?match[1]:'';
  const firstLetter=(match?match[2]:rawText.charAt(0)).toUpperCase();
  const bodyRest=match?match[3]:rawText.slice(1);

  const marginX=112,boxTop=titleEnd+44,boxW=166,boxH=178;
  // Illuminated Drop-Cap Plaque in contrasting jewel crimson & marigold gold
  const boxGrad=rctx.createLinearGradient(marginX,boxTop,marginX+boxW,boxTop+boxH);
  boxGrad.addColorStop(0,'#f6df9e');boxGrad.addColorStop(1,'#e6bf69');
  rctx.fillStyle=boxGrad;rctx.fillRect(marginX,boxTop,boxW,boxH);
  rctx.strokeStyle='#9c2224';rctx.lineWidth=4;rctx.strokeRect(marginX,boxTop,boxW,boxH);
  rctx.strokeStyle='#7a4d17';rctx.lineWidth=1.5;rctx.strokeRect(marginX+8,boxTop+8,boxW-16,boxH-16);
  if(leadQuote){
   rctx.textAlign='left';rctx.fillStyle='#9c2224';rctx.font='bold 42px Fraunces,Georgia,serif';
   rctx.fillText(leadQuote,marginX+12,boxTop+44);
  }
  rctx.textAlign='center';rctx.textBaseline='middle';
  rctx.fillStyle='rgba(217,147,38,0.45)';rctx.font='700 138px Fraunces,Georgia,serif';
  rctx.fillText(firstLetter,marginX+boxW/2+3,boxTop+boxH/2+7);
  rctx.fillStyle='#a31f24';
  rctx.fillText(firstLetter,marginX+boxW/2,boxTop+boxH/2+4);
  rctx.textBaseline='alphabetic';

  // Flow prose cleanly around the drop-cap box, then full width below it
  rctx.textAlign='left';rctx.fillStyle='#281a1b';
  let fontSize=46,lineHeight=64;
  const maxContentY=quiz?760:1110;
  const layoutAroundDrop=(size:number,lh:number)=>{
   rctx.font=`400 ${size}px Fraunces,Georgia,serif`;
   const words=bodyRest.split(/\s+/).filter(Boolean);
   const sideX=marginX+boxW+28,sideW=W-marginX-sideX,fullW=W-marginX*2;
   const lines:{text:string;x:number;y:number}[]=[];
   let y=boxTop+size*0.92,line='',idx=0;
   while(idx<words.length){
    const besideBox=y<boxTop+boxH+12;
    const avail=besideBox?sideW:fullW;
    const xPos=besideBox?sideX:marginX;
    const next=line?line+' '+words[idx]:words[idx];
    if(rctx.measureText(next).width>avail&&line){
     lines.push({text:line,x:xPos,y});line='';y+=lh;
    }else{line=next;idx++;}
   }
   if(line){const besideBox=y<boxTop+boxH+12;lines.push({text:line,x:besideBox?sideX:marginX,y});y+=lh;}
   return {lines,endY:y};
  };
  let fitted=layoutAroundDrop(fontSize,lineHeight);
  while(fitted.endY>maxContentY&&fontSize>32){fontSize-=2;lineHeight=Math.round(fontSize*1.36);fitted=layoutAroundDrop(fontSize,lineHeight);}
  for(const l of fitted.lines)rctx.fillText(l.text,l.x,l.y);
  host.dataset.studyTextBottom=String(Math.round(fitted.endY));
  host.dataset.studyFont=String(fontSize);

  rctx.textAlign='center';
  rctx.strokeStyle='#cf9b3c';rctx.lineWidth=2;rctx.beginPath();rctx.moveTo(140,1135);rctx.lineTo(W-140,1135);rctx.stroke();
  rctx.fillStyle='#8c2e23';rctx.font='600 22px "Source Sans 3",sans-serif';
  rctx.fillText(challenge?challenge.progress:`Page ${page+1} of ${ex.pages.length}  ·  Tap right page to turn ›`,W/2,1180);
  leftTexture.needsUpdate=true;rightTexture.needsUpdate=true;revision++;
 }

 function drawDisplayCard(asset:{preview:string;label:string},x:number,y:number,w:number,h:number,wideLayout=false){
  const sx=wideLayout?5:1;
  ctx.fillStyle='#fffaf0';ctx.fillRect(x*sx,y,w*sx,h);
  ctx.strokeStyle='#b79a71';ctx.lineWidth=3;ctx.strokeRect(x*sx+2,y+2,w*sx-4,h-4);
  ctx.textAlign='center';ctx.fillStyle='#573b35';ctx.font='600 24px "Source Sans 3",sans-serif';
  wrap(ctx,asset.label,(x+w/2)*sx,y+34,(w-24)*sx,27,2,true);
  const image=loadPlate(asset.preview),pad=16,imageTop=y+66,availableW=w-pad*2,availableH=h-80;
  if(image&&image.complete&&image.naturalWidth&&image.naturalHeight){
   const scale=Math.min(availableW/image.naturalWidth,availableH/image.naturalHeight);
   const drawW=image.naturalWidth*scale,drawH=image.naturalHeight*scale;
   ctx.drawImage(image,(x+(w-drawW)/2)*sx,imageTop+(availableH-drawH)/2,drawW*sx,drawH);
  }else{
   ctx.fillStyle='#eee0c7';ctx.fillRect((x+pad)*sx,imageTop,(w-pad*2)*sx,availableH);
   ctx.fillStyle='#694d44';ctx.font='28px "Source Sans 3",sans-serif';
   wrap(ctx,'Preview loading · open Notes & PDFs for the original file',(x+w/2)*sx,imageTop+availableH/2,(w-pad*3)*sx,36,3,true);
  }
  ctx.textAlign='left';
 }
 function drawAcademicAssetPage(ex:typeof exhibits[number],p:{title:string;text:string;visual:string},asset:NonNullable<StudyState['displayAsset']>,wideLayout=false){
  if(wideLayout){ctx.save();ctx.setTransform(.2,0,0,1,0,0);}
  const sx=wideLayout?5:1,canvasWidth=wideLayout?W*5:W;
  ctx.fillStyle='#f4e8cd';ctx.fillRect(0,0,canvasWidth,H);
  ctx.fillStyle=ex.color;ctx.fillRect(0,0,canvasWidth,18);
  ctx.strokeStyle='#beab8e';ctx.lineWidth=2;ctx.strokeRect(46*sx,44,canvasWidth-92*sx,H-88);
  ctx.textAlign='left';ctx.fillStyle='#795846';ctx.font='600 24px "Source Sans 3",sans-serif';
  ctx.fillText(ex.subject.toUpperCase(),70*sx,90);
  const title=challenge?challenge.title:quiz?'Keep a discovery':p.title;
  ctx.fillStyle='#352337';ctx.font='500 64px Fraunces,serif';
  if(asset.role==='route-graph'){
   const titleEnd=wrap(ctx,title,70*sx,176,884*sx,70,2);
   const text=challenge?challenge.question:quiz?(feedback||currentTask()?.question||''):p.text;
   let font=42,line=54;ctx.font=`400 ${font}px "Source Sans 3",sans-serif`;
   while(titleEnd+32+textLines(ctx,text,884*sx).length*line>490&&font>31){font-=2;line=Math.round(font*1.28);ctx.font=`400 ${font}px "Source Sans 3",sans-serif`;}
   const textEnd=wrap(ctx,text,70*sx,titleEnd+32,884*sx,line,5);
   host.dataset.studyTextBottom=String(Math.round(textEnd));host.dataset.studyFont=String(font);
   const cardTop=Math.min(535,Math.max(430,textEnd+24));
   drawDisplayCard(asset,70,cardTop,884,1112-cardTop,wideLayout);
   if(!quiz){const sample=courseSample(x);ctx.fillStyle='#80402f';ctx.font='600 32px "Source Sans 3",sans-serif';ctx.fillText(sample.segment.equation,70*sx,1178);ctx.font='26px "Source Sans 3",sans-serif';ctx.fillText(`${sample.segment.lo} ≤ x ≤ ${sample.segment.hi}  ·  ${completed} / 6 pieces walked`,70*sx,1220);}
  }else{
   const titleEnd=wrap(ctx,title,70*sx,176,410*sx,68,3);
   const text=challenge?challenge.question:quiz?(feedback||currentTask()?.question||''):p.text;
   let font=40,line=50;ctx.fillStyle='#493b3b';ctx.font=`400 ${font}px "Source Sans 3",sans-serif`;
   while(titleEnd+36+textLines(ctx,text,410*sx).length*line>1030&&font>30){font-=2;line=Math.round(font*1.28);ctx.font=`400 ${font}px "Source Sans 3",sans-serif`;}
   let bodyEnd=wrap(ctx,text,70*sx,titleEnd+36,410*sx,line,16);
   host.dataset.studyTextBottom=String(Math.round(bodyEnd));host.dataset.studyFont=String(font);
   if(p.visual==='timeline'){
    ctx.strokeStyle='#397569';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(105*sx,1100);ctx.lineTo(445*sx,1100);ctx.stroke();
    ['1972','2000','2008','2021'].forEach((year,i)=>{const px=(105+i*112)*sx;ctx.fillStyle='#e5a854';ctx.beginPath();ctx.arc(px,1100,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397569';ctx.font='600 20px "Source Sans 3",sans-serif';ctx.textAlign='center';ctx.fillText(year,px,1142);});ctx.textAlign='left';
   }
   if(p.visual==='skeleton'){
    ctx.fillStyle='#844f36';ctx.font='600 28px "Source Sans 3",sans-serif';
    wrap(ctx,`${selectedBone+1}. ${boneFacts[selectedBone][0]}: ${boneFacts[selectedBone][1]}`,70*sx,Math.max(bodyEnd+18,960),410*sx,34,3);
   }
   const pageImage=BOARD_IMAGES[p.visual],hasSecondary=!!pageImage&&pageImage!==asset.preview;
   const primaryHeight=hasSecondary?500:890;
   drawDisplayCard(asset,520,170,440,primaryHeight,wideLayout);
   if(hasSecondary)drawDisplayCard({preview:pageImage!,label:`Page artwork · ${p.title}`},520,690,440,400,wideLayout);
   ctx.fillStyle='#78624f';ctx.font='24px "Source Sans 3",sans-serif';
   ctx.fillText(`${ex.name}  ·  ${page+1} / ${ex.pages.length}`,70*sx,1235);
  }
  pageTexture.needsUpdate=true;revision++;
  if(wideLayout)ctx.restore();
 }
 function draw(){
  if(active==='story'){drawStoryBook();return;}
  if(wide){drawWide();return;}
  const ex=exhibitById(active);if(!ex)return;const p=currentPage();const asset=academicDisplayAssetById[ex.id];if(asset){drawAcademicAssetPage(ex,p,asset);return;}ctx.fillStyle='#f4e8cd';ctx.fillRect(0,0,W,H);ctx.fillStyle=ex.color;ctx.fillRect(0,0,W,18);ctx.textAlign='left';ctx.fillStyle='#795846';ctx.font='600 24px "Source Sans 3",sans-serif';ctx.fillText(ex.subject.toUpperCase(),70,90);ctx.fillStyle='#352337';ctx.font='500 70px Fraunces,serif';const title=challenge?challenge.title:quiz?'Keep a discovery':p.title;const titleEnd=wrap(ctx,title,68,185,890,78,3);
  const task=currentTask();ctx.fillStyle='#493b3b';const text=challenge?challenge.question:quiz?(feedback||(task?.question??'')):p.text;
  let bodyFont=50,lineHeight=62;ctx.font=`400 ${bodyFont}px "Source Sans 3",sans-serif`;const limit=!quiz&&p.visual==='skeleton'?606:quiz?740:805;while(titleEnd+60+textLines(ctx,text,884).length*lineHeight>limit&&bodyFont>40){bodyFont-=2;lineHeight=bodyFont*1.24;ctx.font=`400 ${bodyFont}px "Source Sans 3",sans-serif`;}const bodyEnd=wrap(ctx,text,70,titleEnd+60,884,lineHeight,14);host.dataset.studyTextBottom=String(Math.round(bodyEnd));host.dataset.studyFont=String(bodyFont);
  ctx.strokeStyle='#beab8e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(70,p.visual==='route'&&!quiz?1170:1190);ctx.lineTo(954,p.visual==='route'&&!quiz?1170:1190);ctx.stroke();ctx.font='25px "Source Sans 3",sans-serif';ctx.fillStyle='#78624f';if(p.visual!=='route'||quiz)ctx.fillText(challenge?challenge.progress:`${ex.name}  ·  ${page+1} / ${ex.pages.length}`,70,1235);
  if(!quiz){
   if(p.visual==='route'){const s=courseSample(x);ctx.font='600 34px "Source Sans 3",sans-serif';ctx.fillStyle='#80402f';ctx.fillText(s.segment.equation,70,1206);ctx.font='30px "Source Sans 3",sans-serif';ctx.fillText(`${s.segment.lo} ≤ x ≤ ${s.segment.hi}   ·   ${completed} / 6 pieces walked`,70,1246);}
   if(p.visual==='skeleton'){ctx.font='32px "Source Sans 3",sans-serif';ctx.fillStyle='#53443d';boneFacts.slice(page===1?9:0,page===1?18:9).forEach((b,i)=>ctx.fillText(`${String(i+(page===1?10:1)).padStart(2,'0')}  ${b[0]}`,540,810+i*39));ctx.font='600 40px "Source Sans 3",sans-serif';ctx.fillStyle='#844f36';wrap(ctx,`${selectedBone+1}. ${boneFacts[selectedBone][0]}: ${boneFacts[selectedBone][1]}`,70,640,880,48,3);}
   if(['joints','ball-joint','pivot-joint'].includes(p.visual)){ctx.font='30px "Source Sans 3",sans-serif';ctx.fillText(p.visual==='joints'?(jointBent?'Elbow: flexion':'Elbow: extension'):p.visual==='ball-joint'?'Shoulder: movement in multiple planes':'Forearm: rotation around an axis',70,1155);}
   if(BOARD_IMAGES[p.visual]){const url=BOARD_IMAGES[p.visual];let image=covers.get(url);if(!image&&typeof Image!=='undefined'){image=new Image();covers.set(url,image);image.onload=()=>{if(!disposed&&active===ex.id&&currentPage().visual===p.visual){draw();changed();}};image.src=url;}if(image&&image.complete&&image.naturalWidth){const maxH=Math.min(440,Math.max(230,1135-bodyEnd-24)),maxW=W-140;const scale=Math.min(maxW/image.naturalWidth,maxH/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,(W-w)/2,1135-h,w,h);}}
   if(p.visual==='timeline'){const yrs=['1972','2000','2008','2021'];ctx.strokeStyle='#397569';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(120,1085);ctx.lineTo(904,1085);ctx.stroke();yrs.forEach((yr,i)=>{const px=120+i*261;ctx.fillStyle='#e5a854';ctx.beginPath();ctx.arc(px,1085,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397569';ctx.font='600 30px "Source Sans 3",sans-serif';ctx.textAlign='center';ctx.fillText(yr,px,1138);});ctx.textAlign='left';}
  }
  pageTexture.needsUpdate=true;revision++;
 }
 function drawWide(){
  const ex=exhibitById(active);if(!ex)return;const p=currentPage(),asset=academicDisplayAssetById[ex.id];if(asset){drawAcademicAssetPage(ex,p,asset,true);return;}const task=currentTask();ctx.save();ctx.setTransform(.2,0,0,1,0,0);ctx.fillStyle='#f4e8cd';ctx.fillRect(0,0,5120,H);ctx.fillStyle=ex.color;ctx.fillRect(0,0,5120,18);ctx.textAlign='left';ctx.fillStyle='#795846';ctx.font='600 50px "Source Sans 3",sans-serif';ctx.fillText(ex.subject.toUpperCase(),150,110);ctx.fillStyle='#352337';ctx.font='500 125px Fraunces,serif';const titleEnd=wrap(ctx,challenge?challenge.title:quiz?'Keep a discovery':p.title,150,255,2200,142,3);
  const text=challenge?challenge.question:quiz?(feedback||task?.question||''):p.text;let size=90,height=112;ctx.font=`400 ${size}px "Source Sans 3",sans-serif`;while(titleEnd+50+textLines(ctx,text,2200).length*height>1090&&size>68){size-=2;height=size*1.24;ctx.font=`400 ${size}px "Source Sans 3",sans-serif`;}const end=wrap(ctx,text,150,titleEnd+50,2200,height,12);host.dataset.studyTextBottom=String(Math.round(end));host.dataset.studyFont=String(size);ctx.font='50px "Source Sans 3",sans-serif';ctx.fillStyle='#78624f';ctx.fillText(challenge?challenge.progress:`${ex.name} · ${page+1} / ${ex.pages.length}`,150,1235);
  if(!quiz&&p.visual==='skeleton'){ctx.fillStyle='#844f36';ctx.font='600 74px "Source Sans 3",sans-serif';wrap(ctx,`${selectedBone+1}. ${boneFacts[selectedBone][0]}: ${boneFacts[selectedBone][1]}`,150,Math.max(end+80,860),2200,86,3);ctx.font='51px "Source Sans 3",sans-serif';ctx.fillStyle='#53443d';boneFacts.slice(page===1?9:0,page===1?18:9).forEach((b,i)=>ctx.fillText(`${String(i+(page===1?10:1)).padStart(2,'0')} ${b[0]}`,3970,300+i*105));}
  if(!quiz&&p.visual==='route'){const s=courseSample(x);ctx.font='600 76px "Source Sans 3",sans-serif';ctx.fillStyle='#80402f';ctx.fillText(s.segment.equation,2790,1180);ctx.font='54px "Source Sans 3",sans-serif';ctx.fillText(`${s.segment.lo} ≤ x ≤ ${s.segment.hi} · ${completed} / 6 pieces walked`,2790,1250);}
  if(!quiz&&BOARD_IMAGES[p.visual]){const url=BOARD_IMAGES[p.visual];let image=covers.get(url);if(!image&&typeof Image!=='undefined'){image=new Image();covers.set(url,image);image.onload=()=>{if(!disposed&&active===ex.id&&currentPage().visual===p.visual){draw();changed();}};image.src=url;}if(image&&image.complete&&image.naturalWidth){const maxH=970,maxW=2100,scale=Math.min(maxW/image.naturalWidth,maxH/image.naturalHeight),iw=image.naturalWidth*scale,ih=image.naturalHeight*scale;ctx.drawImage(image,3850-iw/2,140+(maxH-ih)/2,iw,ih);}}
  if(!quiz&&p.visual==='timeline'){ctx.strokeStyle='#397569';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(3100,260);ctx.lineTo(3100,1040);ctx.stroke();ctx.fillStyle='#397569';ctx.font='600 84px "Source Sans 3",sans-serif';['1972 · Community art','2000 · Public festivals','2008 · UNESCO heritage','2021 · Living tradition'].forEach((label,i)=>{const py=300+i*225;ctx.fillStyle='#e5a854';ctx.beginPath();ctx.arc(3100,py-24,22,0,Math.PI*2);ctx.fill();ctx.fillStyle='#397569';ctx.fillText(label,3180,py);});}
  ctx.restore();pageTexture.needsUpdate=true;revision++;
 }
 function clearProps(){while(props.children.length){const obj=props.children[0];obj.removeFromParent();obj.traverse(child=>{if(child instanceof T.Mesh&&child.geometry!==boxGeometry&&child.geometry!==sphereGeometry)child.geometry.dispose();});}}
 const courier=new T.Group();courier.name='Elena · player on the function course';
 const boneMaterial=material('#4b7270');
 const skin=material('#b97955'),dress=material('#b54e6a');ball(courier,0,.195,0,.037,skin);box(courier,0,.122,0,.065,.09,.045,dress);box(courier,-.022,.043,0,.023,.08,.025,ink);box(courier,.022,.043,0,.023,.08,.025,ink);box(courier,-.048,.13,0,.022,.075,.025,skin);box(courier,.048,.13,0,.022,.075,.025,skin);
 const boneMeshes:T.Mesh[]=[];
 function connect(parent:T.Object3D,a:number[],b:number[],radius:number,mat:T.Material){const av=new T.Vector3(...a),bv=new T.Vector3(...b),mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,av.distanceTo(bv),6),mat);mesh.position.copy(av).add(bv).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());parent.add(mesh);return mesh;}
 function buildProps(){clearProps();boneMeshes.length=0;const ex=exhibitById(active);if(!ex)return;const visual=quiz?'quiz':currentPage().visual;lastVisual=visual;
  const isStory=ex.id==='story';
  face.visible=!isStory;detailBoardBack.visible=!isStory;detailBoardFoot.visible=!isStory;detailBoardStem.visible=!isStory;
  if(storyBook)storyBook.bookDetail.visible=isStory;
  if(isStory){
   const {bookDetail}=ensureStoryBook();bookDetail.visible=true;
   bookDetail.traverse(obj=>{obj.layers.set(1);obj.renderOrder=1998;});
   if(visual==='quiz'){
    const task=currentTask();task?.choices.forEach((choice,i)=>{const c=document.createElement('canvas');c.width=1024;c.height=160;const cx=c.getContext('2d')!;cx.fillStyle='#362539';cx.fillRect(0,0,1024,160);cx.strokeStyle='#d9a441';cx.lineWidth=4;cx.strokeRect(4,4,1016,152);cx.fillStyle='#f8ead1';cx.font='41px "Source Sans 3",sans-serif';wrap(cx,`${i+1}. ${choice}`,36,52,952,50,3);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:t,depthTest:false});const mesh=new T.Mesh(new T.PlaneGeometry(1.12,.22),m);mesh.position.set(.56,1.32-i*.25,.42);mesh.userData.answer=i;props.add(mesh);temporaryTextures.push(t);temporaryMaterials.push(m);});
   }
   props.traverse(obj=>{obj.layers.set(1);obj.renderOrder=2006;});
   return;
  }
  if(visual==='route'){
   graphSegments.forEach((s,i)=>{class Segment extends T.Curve<T.Vector3>{constructor(){super();}getPoint(t:number){return new T.Vector3(...courseSample(s.lo+(s.hi-s.lo)*t).position);}}const g=new T.TubeGeometry(new Segment(),40,.014,5,false);const m=new T.Mesh(g,i%2?material('#24766e'):material('#b77423'));m.name=`Piece ${i+1}: ${s.equation}`;props.add(m);});props.add(courier);courier.position.fromArray(courseSample(x).position);ball(props,-1,.78,.19,.035,teal);ball(props,1,1.08,.19,.035,gold);
  }else if(visual==='skeleton'){
   const skeleton=new T.Group();skeleton.position.set(-.55,.88,.18);props.add(skeleton);
   const points=[[[0,.79,0],[0,.88,0]],[[-.045,.79,0],[.045,.79,0]],[[-.13,.73,0],[.13,.73,0]],[[-.15,.66,0],[-.19,.73,0]],[[0,.57,0],[0,.72,0]],[[-.12,.62,0],[.12,.62,0]],[[0,.39,0],[0,.75,0]],[[-.12,.4,0],[.12,.4,0]],[[-.17,.7,0],[-.21,.52,0]],[[-.24,.51,0],[-.28,.36,0]],[[-.2,.51,0],[-.24,.36,0]],[[-.27,.35,0],[-.28,.30,0]],[[-.28,.30,0],[-.3,.23,0]],[[-.075,.38,0],[-.1,.2,0]],[[-.1,.2,0],[-.1,.18,0]],[[-.10,.18,0],[-.1,0,0]],[[-.13,.18,0],[-.14,0,0]],[[-.1,0,0],[-.19,0,0]]];
   points.forEach((pair,i)=>{const mesh=i===0?ball(skeleton,0,.83,0,.075,boneMaterial):connect(skeleton,pair[0],pair[1],i===7?.035:i===6?.023:.017,boneMaterial);mesh.userData.bone=i;mesh.name=boneFacts[i][0];boneMeshes.push(mesh);});
   for(const yy of [.58,.62,.66,.70])connect(skeleton,[-.11,yy,0],[.11,yy,0],.009,boneMaterial);
   connect(skeleton,[.17,.70,0],[.21,.52,0],.017,boneMaterial);connect(skeleton,[.21,.52,0],[.25,.33,0],.014,boneMaterial);connect(skeleton,[.075,.38,0],[.1,.2,0],.017,boneMaterial);connect(skeleton,[.1,.18,0],[.1,0,0],.017,boneMaterial);highlightBone();
  }else if(visual==='joints'){
   connect(props,[-.45,1.43,.18],[0,1.15,.18],.045,boneMaterial);ball(props,0,1.15,.18,.063,gold);const end=jointBent?[.08,1.63,.18]:[.45,.87,.18];connect(props,[0,1.15,.18],end,.035,boneMaterial);connect(props,[-.36,1.40,.23],jointBent?[.06,1.53,.23]:[.35,.97,.23],.018,dress);
  }else if(visual==='ball-joint'){
   const cup=new T.Mesh(new T.TorusGeometry(.15,.035,6,18),teal);cup.position.set(0,1.28,.18);props.add(cup);ball(props,0,1.28,.20,.10,gold);connect(props,[0,1.28,.2],jointBent?[.38,1.50,.40]:[.12,.83,.2],.045,boneMaterial);
  }else if(visual==='pivot-joint'){
   connect(props,[0,.85,.17],[0,1.5,.17],.035,boneMaterial);const angle=jointBent?1.9:0,xx=Math.cos(angle)*.18,zz=.17+Math.sin(angle)*.18;connect(props,[xx,.86,zz],[xx,1.48,zz],.03,gold);const ring=new T.Mesh(new T.TorusGeometry(.18,.013,5,20),teal);ring.rotation.x=Math.PI/2;ring.position.set(0,1.44,.17);props.add(ring);
  }else if(visual==='molecule'){
   const red=material('#ca6156');ball(props,0,1.1,.24,.13,ink);ball(props,.4,1.1,.24,.11,red);ball(props,-.23,1.36,.24,.08,cream);ball(props,-.23,.84,.24,.08,cream);connect(props,[.1,1.07,.24],[.3,1.07,.24],.014,cream);connect(props,[.1,1.13,.24],[.3,1.13,.24],.014,cream);connect(props,[-.05,1.17,.24],[-.20,1.32,.24],.018,cream);connect(props,[-.05,1.03,.24],[-.20,.88,.24],.018,cream);
  }else if(visual==='mineral'){
   connect(props,[-.45,1.12,.18],[.45,1.12,.18],.13,cream);connect(props,[-.40,1.12,.32],[.40,1.12,.32],.025,dress);for(let i=0;i<7;i++)ball(props,-.34+i*.11,1.19,.29,.035,gold);
  }else if(visual==='incense'){
   box(props,0,.92,.17,.55,.10,.3,wood);for(let i=0;i<3;i++)ball(props,-.13+i*.13,1.02,.19,.07,gold);connect(props,[-.2,.97,.22],[.28,1.42,.22],.014,cream);
  }else if(visual==='material'){
   const maps=createMaterialMaps();
   const sampleMaterial=new T.MeshStandardMaterial({color:townSurface?.color??'#b5a58c',roughness:townSurface?.roughness??.96,map:maps.color,normalMap:maps.normal,roughnessMap:maps.roughness});
   sampleMaterial.normalScale.set(townSurface?.normalScale.x??.4,townSurface?.normalScale.y??.4);sampleMaterial.depthTest=false;sampleMaterial.toneMapped=false;temporaryMaterials.push(sampleMaterial);
   const sample=new T.Mesh(new T.BoxGeometry(1.32,1.12,.22,4,4,1),sampleMaterial);sample.name='Town plaster material sample';sample.position.set(0,1.24,.2);props.add(sample);materialSample=sample;
   applyMaterialViewToSample();
  }else if(visual==='flower'){
   for(let i=0;i<12;i++){const a=i*Math.PI/6;ball(props,Math.cos(a)*.25,1.13+Math.sin(a)*.25,.2,.1,gold);}ball(props,0,1.13,.25,.13,wood);box(props,0,.75,.15,.025,.4,.025,teal);
  }else if(visual==='portrait'){
   box(props,0,1.1,.1,.72,.7,.07,wood);box(props,0,1.1,.15,.62,.6,.035,cream);ball(props,0,1.22,.20,.085,skin);box(props,0,1.01,.2,.23,.23,.04,teal);
  }else if(visual==='color'){
   const colors=['#ed7950','#e4b84a','#90b585','#70b4bd','#8c8bbd','#c583a3'];colors.forEach((color,i)=>{const a=i*Math.PI/3;ball(props,Math.cos(a)*.30,1.12+Math.sin(a)*.30,.19,.12,material(color));});
  }else if(visual==='quiz'){
   const task=currentTask();task?.choices.forEach((choice,i)=>{const c=document.createElement('canvas');c.width=1024;c.height=180;const cx=c.getContext('2d')!;cx.fillStyle='#362539';cx.fillRect(0,0,1024,180);cx.fillStyle='#f8ead1';cx.font='43px "Source Sans 3",sans-serif';wrap(cx,`${i+1}. ${choice}`,40,57,944,52,3);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:t,depthTest:false});const mesh=new T.Mesh(new T.PlaneGeometry(2.2,.39),m);mesh.position.set(0,1.64-i*.43,.2);mesh.userData.answer=i;props.add(mesh);temporaryTextures.push(t);temporaryMaterials.push(m);});
  }else if(!BOARD_IMAGES[visual]&&visual!=='timeline'){box(props,-.23,1.12,.13,.45,.44,.065,wood);box(props,.23,1.12,.13,.45,.44,.065,cream);box(props,0,1.12,.18,.025,.45,.02,gold);}
  // Inspection is a foreground object view; nearby architecture cannot obscure its text.
  detail.traverse(obj=>{obj.layers.set(1);obj.renderOrder=1999;if(obj instanceof T.Mesh){for(const mat of Array.isArray(obj.material)?obj.material:[obj.material])mat.depthTest=false;}});face.renderOrder=2000;props.traverse(obj=>obj.renderOrder=2002);materialSample?.layers.enable(0);
 }
 const temporaryTextures:T.Texture[]=[],temporaryMaterials:T.Material[]=[];
 let materialMaps:{color:T.Texture;normal:T.Texture;roughness:T.Texture}|undefined,materialSample:T.Mesh|undefined;
 function createMaterialMaps(){
  if(materialMaps)return materialMaps;
  if(townSurface?.map&&townSurface.normalMap&&townSurface.roughnessMap){materialMaps={color:townSurface.map,normal:townSurface.normalMap,roughness:townSurface.roughnessMap};return materialMaps;}
  const loader=new T.TextureLoader();
  const load=(filename:string,colorSpace:T.ColorSpace)=>{const texture=loader.load('/textures/town/'+filename);texture.name=filename;texture.colorSpace=colorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(3,2);texture.anisotropy=4;temporaryTextures.push(texture);return texture;};
  materialMaps={color:load('plaster-color.webp',T.SRGBColorSpace),normal:load('plaster-normal.webp',T.NoColorSpace),roughness:load('plaster-roughness.webp',T.NoColorSpace)};
  return materialMaps;
 }
 function applyMaterialViewToSample(){
  if(!materialSample||!materialMaps)return;
  const mat=materialSample.material as T.MeshStandardMaterial,finished=materialView==='finished';
  if(finished&&townSurface)mat.color.copy(townSurface.color);else mat.color.set(finished?'#b5a58c':'#ffffff');
  mat.map=materialView==='normal'?materialMaps.normal:materialView==='roughness'?materialMaps.roughness:materialMaps.color;
  mat.normalMap=finished?materialMaps.normal:null;mat.roughnessMap=finished?materialMaps.roughness:null;
  mat.roughness=finished?(townSurface?.roughness??.96):1;mat.normalScale.set(townSurface?.normalScale.x??.4,townSurface?.normalScale.y??.4);mat.needsUpdate=true;
 }
 function releaseTemporary(){temporaryTextures.splice(0).forEach(t=>t.dispose());temporaryMaterials.splice(0).forEach(m=>m.dispose());materialMaps=undefined;materialSample=undefined;}
 function highlightBone(){boneMeshes.forEach((mesh,i)=>mesh.material=i===selectedBone?gold:boneMaterial);}
 function open(id:string,motion=true,firstPage=0){
  const ex=exhibitById(id),loc=exhibitLocations.find(l=>l.id===id);if(!ex||!loc)return false;
  active=id;page=Math.min(ex.pages.length-1,Math.max(0,firstPage));challenge=null;quiz=false;feedback='';walking=false;keyWalk=0;x=0;completed=0;lastPiece=-1;materialView='finished';
  detail.position.fromArray(loc.position);detail.rotation.y=loc.yaw;detail.visible=true;
  if(id==='story'){
   const {leftCoverGroup,turnLeafPivot}=ensureStoryBook();
   animateBook=motion&&!isReducedMotion();bookOpen=animateBook?0:1;turnProgress=1;
   leftCoverGroup.rotation.y=(1-bookOpen)*2.75;
   leftCoverGroup.position.z=Math.sin((1-bookOpen)*Math.PI*0.5)*0.14;
   turnLeafPivot.visible=false;
  }else{
   bookOpen=1;turnProgress=1;
  }
  boards.forEach(b=>b.group.visible=false);releaseTemporary();buildProps();draw();changed();return true;
 }
 function close(){
  wood.depthTest=true;challenge=null;active='';walking=false;keyWalk=0;bookOpen=1;turnProgress=1;materialView='finished';
  if(storyBook){storyBook.turnLeafPivot.visible=false;storyBook.bookDetail.visible=false;}
  detail.visible=false;face.visible=true;detailBoardBack.visible=true;detailBoardFoot.visible=true;detailBoardStem.visible=true;
  clearProps();releaseTemporary();boards.forEach(b=>b.group.visible=enabled||tourVisible||b.ex.id==='story');changed();
 }
 function pageBy(delta:number){
  const ex=exhibitById(active);if(!ex)return;
  const prevPage=page;const nextPage=Math.max(0,Math.min(ex.pages.length-1,page+delta));
  quiz=false;feedback='';page=nextPage;materialView='finished';
  if(active==='story'&&nextPage!==prevPage&&animateBook){turnDir=nextPage>prevPage?1:-1;turnProgress=0;ensureStoryBook().turnLeafPivot.visible=true;}
  releaseTemporary();buildProps();draw();changed();
 }
 function setQuiz(value=true){if(!active)return;quiz=value;walking=false;keyWalk=0;feedback='';releaseTemporary();buildProps();draw();changed();}
 function answer(choice:number){if(challenge){events.activityAnswer(choice);return 'activity';}const ex=exhibitById(active);if(!ex?.level||!quiz)return;const task=trailTasks.find(t=>t.id===ex.level)!;const result=events.answer(ex.level,choice);feedback=result==='correct'?`Discovery kept. ${task.explanation}`:result==='trace'?'Walk all six pieces of the 3D course first.':result==='locked'?'Complete the earlier levels first. Your current level is shown in the journey notebook.':result==='inactive'?'Begin the six levels from Journey to save discoveries.':'Look again, then try another answer. '+task.explanation;draw();changed();return result;}
 const pointerDown=(e:PointerEvent)=>{pointer={x:e.clientX,y:e.clientY};};
 const pointerUp=(e:PointerEvent)=>{if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>9)return;const rect=canvas.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);if(!lastCamera)return;raycaster.layers.set(active?1:0);raycaster.setFromCamera(mouse,lastCamera);if(active){const hitTargets=active==='story'&&storyBook?[...props.children,storyBook.leftPageMesh,storyBook.rightPageMesh]:props.children;const hit=raycaster.intersectObjects(hitTargets,true)[0];if(hit?.object.userData.bookNav!==undefined){pageBy(hit.object.userData.bookNav);return;}if(hit?.object.userData.bone!==undefined){selectedBone=hit.object.userData.bone;highlightBone();draw();changed();}if(hit?.object.userData.answer!==undefined)answer(hit.object.userData.answer);}else {const hit=raycaster.intersectObjects(boards.filter(b=>b.group.visible).map(b=>b.face))[0];if(hit&&hit.distance<8)events.request(hit.object.userData.exhibit);}};
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointerup',pointerUp);
 const keydown=(e:KeyboardEvent)=>{if(!active||(typeof document!=='undefined'&&(document.querySelector('dialog[open]')||document.hidden))||e.ctrlKey||e.metaKey||e.altKey||(typeof HTMLInputElement!=='undefined'&&e.target instanceof HTMLInputElement)||(typeof HTMLTextAreaElement!=='undefined'&&e.target instanceof HTMLTextAreaElement)||(typeof HTMLSelectElement!=='undefined'&&e.target instanceof HTMLSelectElement))return;if(quiz&&/^[123]$/.test(e.key)){e.preventDefault();answer(Number(e.key)-1);return;}if(active==='story'&&!quiz){if(e.key==='ArrowRight'){e.preventDefault();pageBy(1);return;}if(e.key==='ArrowLeft'){e.preventDefault();pageBy(-1);return;}}if(exhibitById(active)?.id==='math'&&!quiz&&['w','W','ArrowRight','ArrowUp'].includes(e.key)){e.preventDefault();keyWalk=1;}if(['a','A','ArrowLeft'].includes(e.key)&&active==='math'&&!quiz){e.preventDefault();keyWalk=-1;}};
 const keyup=(e:KeyboardEvent)=>{if(['w','W','a','A','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key))keyWalk=0;};const blur=()=>{keyWalk=0;walking=false;};
 if(typeof window!=='undefined'){window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);}
 let lastCamera:T.PerspectiveCamera|undefined,targetsRevision=-1,lastBounds='';

 function applyStoryCamera(camera:T.PerspectiveCamera){
  detail.scale.x=1;props.scale.set(1,1,1);props.position.set(0,0,0);
  const h=Math.max(1,host.clientHeight),aspect=Math.max(.4,camera.aspect);
  const eased=1-Math.pow(1-bookOpen,3);
  const openSweep=1-eased;
  // Laid-down open book sits around local (0, 1.32, 0.14) tilted -0.72 rad around X.
  const bookCenterLocal=new T.Vector3(0,1.29,.12);
  const bookCenterWorld=detail.localToWorld(bookCenterLocal.clone());
  const standNormal=new T.Vector3(0,Math.sin(0.72),Math.cos(0.72)).applyQuaternion(detail.quaternion).normalize();
  const frontAxis=new T.Vector3(0,0,1).applyQuaternion(detail.quaternion).normalize();
  camera.fov=42;
  const tan=Math.tan(T.MathUtils.degToRad(21));
  const fitW=1.14/(tan*aspect);
  const fitH=(quiz||challenge?1.18:1.04)/tan;
  const baseDist=Math.max(1.94,fitW,fitH);
  const camDist=baseDist+openSweep*1.20;
  // Blend from slightly front-high pedestal approach to reading perpendicular over the angled cradle
  const approachDir=standNormal.clone().lerp(frontAxis,openSweep*0.55).normalize();
  target.copy(bookCenterWorld).add(new T.Vector3(0,(quiz||challenge?-0.22:-0.09)+openSweep*0.08,0));
  camera.position.copy(target).addScaledVector(approachDir,camDist);
  camera.position.y+=openSweep*0.35;
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();detail.updateMatrixWorld();
  const points=[[-1.16,1.88,-0.46],[1.16,1.88,-0.46],[-1.16,0.72,0.58],[1.16,0.72,0.58]].map(p=>detail.localToWorld(new T.Vector3(...p)).project(camera));
  const bounds=JSON.stringify({left:(Math.min(...points.map(p=>p.x))*.5+.5)*host.clientWidth,right:(Math.max(...points.map(p=>p.x))*.5+.5)*host.clientWidth,top:(.5-Math.max(...points.map(p=>p.y))*.5)*h,bottom:(.5-Math.min(...points.map(p=>p.y))*.5)*h});
  const vp=host.clientWidth+'x'+host.clientHeight;if(host.dataset.studyViewport!==vp)host.dataset.studyViewport=vp;if(host.dataset.studyBounds!==bounds)host.dataset.studyBounds=bounds;
  if(targetsRevision!==revision||lastBounds!==bounds){const hits:{bone?:number;answer?:number;x:number;y:number}[]=[];props.traverse(obj=>{if(obj.userData.bone===undefined&&obj.userData.answer===undefined)return;const pos=obj.getWorldPosition(new T.Vector3()).project(camera);hits.push({...obj.userData,x:(pos.x*.5+.5)*host.clientWidth,y:(.5-pos.y*.5)*h});});host.dataset.studyTargets=JSON.stringify(hits);targetsRevision=revision;lastBounds=bounds;}
 }

 return {
  setEnabled(value:boolean){enabled=value;if(!enabled&&active)close();boards.forEach(b=>b.group.visible=!active&&(enabled||tourVisible||b.ex.id==='story'));changed();},
  /** Show the authored town exhibits during Academic Tour without turning on game-mode challenges. */
  setTourExhibits(value:boolean){tourVisible=Boolean(value);if(!active)boards.forEach(b=>b.group.visible=enabled||tourVisible||b.ex.id==='story');changed();},
  get enabled(){return enabled;},
  get tourExhibitsVisible(){return tourVisible;},

  setProject(next:string,done:string[]){boards.forEach(b=>{b.missionRing.visible=enabled&&(b.ex.id===next||done.includes(b.ex.id));b.missionRing.material=done.includes(b.ex.id)?teal:gold;});changed();},open,close,pageBy,setQuiz,answer,state,setChallenge(value:StudyChallenge|null){challenge=value;quiz=!!value?.choices.length;walking=false;keyWalk=0;feedback='';releaseTemporary();buildProps();draw();changed();},get active(){return !!active;},get id(){return active;},
  applyCamera(camera:T.PerspectiveCamera){
   if(!active)return;
   if(active==='story'){applyStoryCamera(camera);return;}
   const shouldWide=host.clientHeight<500&&camera.aspect>1.4;if(shouldWide!==wide){wide=shouldWide;detail.scale.x=wide?5:1;props.scale.set(wide?.44:1,wide?2.2:1,wide?2.2:1);props.position.set(wide?.62:0,wide?-.75:0,0);draw();}const h=Math.max(1,host.clientHeight),tan=Math.tan(T.MathUtils.degToRad(25)),top=Math.min(h*.14,74),bottom=Math.min(h*.38,quiz||challenge?210:112),available=Math.max(120,h-top-bottom);camera.fov=50;const distance=Math.max(1.56*h/(tan*available),1.31*(wide?5:1)/(tan*camera.aspect));normal.set(0,0,1).applyQuaternion(detail.quaternion);target.copy(detail.position);target.y+=2+(top-bottom)*distance*tan/h;camera.position.copy(target).addScaledVector(normal,distance);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();detail.updateMatrixWorld();const points=[[-1.24,.46,0],[1.24,.46,0],[-1.24,3.54,0],[1.24,3.54,0]].map(p=>detail.localToWorld(new T.Vector3(...p)).project(camera));const bounds=JSON.stringify({left:(Math.min(...points.map(p=>p.x))*.5+.5)*host.clientWidth,right:(Math.max(...points.map(p=>p.x))*.5+.5)*host.clientWidth,top:(.5-Math.max(...points.map(p=>p.y))*.5)*h,bottom:(.5-Math.min(...points.map(p=>p.y))*.5)*h});const vp=host.clientWidth+'x'+host.clientHeight;if(host.dataset.studyViewport!==vp)host.dataset.studyViewport=vp;if(host.dataset.studyBounds!==bounds)host.dataset.studyBounds=bounds;if(targetsRevision!==revision||lastBounds!==bounds){const hits:{bone?:number;answer?:number;x:number;y:number}[]=[];props.traverse(obj=>{if(obj.userData.bone===undefined&&obj.userData.answer===undefined)return;const pos=obj.getWorldPosition(new T.Vector3()).project(camera);hits.push({...obj.userData,x:(pos.x*.5+.5)*host.clientWidth,y:(.5-pos.y*.5)*h});});host.dataset.studyTargets=JSON.stringify(hits);targetsRevision=revision;lastBounds=bounds;}
  },
  update(camera:T.PerspectiveCamera,dt:number){lastCamera=camera;let changedFrame=false;
   if(active){
    if(active==='story'&&storyBook){
     const {leftCoverGroup,turnLeafPivot}=storyBook;
     if(bookOpen<1){
      bookOpen=Math.min(1,bookOpen+Math.max(0.008,dt)/0.92);
      const eased=1-Math.pow(1-bookOpen,3);
      leftCoverGroup.rotation.y=(1-eased)*2.75;
      leftCoverGroup.position.z=Math.sin((1-eased)*Math.PI*0.5)*0.14;
      applyStoryCamera(camera);
      changedFrame=true;
     }else if(leftCoverGroup.position.z!==0){leftCoverGroup.position.z=0;leftCoverGroup.rotation.y=0;}
     if(turnProgress<1){
      turnProgress=Math.min(1,turnProgress+Math.max(0.008,dt)/0.45);
      const u=turnProgress<0.5?2*turnProgress*turnProgress:1-Math.pow(-2*turnProgress+2,2)/2;
      const angle=turnDir>0?-u*Math.PI:-(1-u)*Math.PI;
      turnLeafPivot.rotation.y=angle;
      turnLeafPivot.position.z=0.118+Math.sin(u*Math.PI)*0.075;
      if(turnProgress>=1)turnLeafPivot.visible=false;
      changedFrame=true;
     }
    }
    if(active==='math'&&!quiz&&(walking||keyWalk)){const old=x;x=advanceCourse(x,dt,keyWalk||1);const s=courseSample(x);courier.position.fromArray(s.position);courier.rotation.y=keyWalk<0?Math.PI:0;courier.children[2].rotation.x=Math.sin(x*9)*.3;courier.children[3].rotation.x=-Math.sin(x*9)*.3;courier.updateMatrixWorld();const done=completedCoursePieces(x);if(done>completed){for(let i=completed+1;i<=done;i++)events.piece(i);completed=done;}if(x!==old&&(s.index!==lastPiece||x===24)){lastPiece=s.index;draw();}if(x===24){walking=false;keyWalk=0;}if(x!==old){changed();changedFrame=true;}}
    return changedFrame;
   }
   for(const board of boards){const vis=enabled||tourVisible||board.ex.id==='story';if(board.group.visible!==vis){board.group.visible=vis;changedFrame=true;}}
   return changedFrame;
  },
  nearby(camera:T.Camera,optional=false){
   if((!enabled&&!tourVisible&&!optional)||active)return null;
   let best:{id:string;name:string;subject:string}|null=null,bestDist=2.8;
   for(const board of boards){
    if(Math.abs(camera.position.y-(board.position.y+1.75))>1.05)continue;
    const d=Math.hypot(camera.position.x-board.position.x,camera.position.z-board.position.z);
    if(d<bestDist){bestDist=d;best={id:board.ex.id,name:board.ex.name,subject:board.ex.subject};}
   }
   return best;
  },
  pauseWalk(){if(walking||keyWalk){walking=false;keyWalk=0;changed();}},
  toggleWalk(){if(active==='math'&&!quiz){walking=!walking;changed();}},restartCourse(){x=0;completed=0;walking=false;keyWalk=0;courier.position.fromArray(courseSample(0).position);draw();changed();},
  selectBone(){selectedBone=(selectedBone+1)%boneFacts.length;highlightBone();draw();changed();},moveJoint(){jointBent=!jointBent;buildProps();draw();changed();},
  setMaterialView(value:MaterialView){if(active!=='design'||quiz||currentPage().visual!=='material'||!materialSample||!MATERIAL_VIEWS.includes(value))return;materialView=value;applyMaterialViewToSample();changed();},
  dispose(){disposed=true;close();canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointerup',pointerUp);if(typeof window!=='undefined'){window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);}root.removeFromParent();detail.removeFromParent();storyBook?.bookDetail.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());faceMaterial.dispose();detailGeometry.dispose();pageTexture.dispose();covers.clear();}
 };
}
function textLines(ctx:CanvasRenderingContext2D,text:string,width:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
function wrap(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,maxLines:number,center=false){const lines=textLines(ctx,text,width);const shown=maxLines>0&&lines.length>maxLines?lines.slice(0,maxLines):lines;if(maxLines>0&&lines.length>maxLines&&shown.length)shown[shown.length-1]=shown[shown.length-1].replace(/\s*\S*$/,'')+'…';const prevAlign=ctx.textAlign;if(center)ctx.textAlign='center';shown.forEach((value,i)=>ctx.fillText(value,x,y+i*lineHeight));ctx.textAlign=prevAlign;return y+shown.length*lineHeight;}
