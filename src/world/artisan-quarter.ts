import {rememberResidentParts} from './resident-draw-batches';
import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {arch,bakeColored,ball,box,butterflies,candle,cylinder,line,marigolds,marketStall,mesh,panDeMuertoBatch,risingSteam,sign,slimFlowers,sugarSkulls} from './objects';
import {petalCarpet} from './flora';
import {createTownBuilder} from './town-houses';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPaintedPortrait} from './portraits';
import {buildHomeRoof} from './entrance-home';
import {InstancedProps} from './prop-instancing';
import {dressShopCounter,dressArtisanStalls,finishGoods} from './market-dressing';
import {dressDistrict,tagFrontage} from './facades';
import {placeCobblePatch} from './surface-dressing';
import {createFurnitureKit} from './furniture';
import {createCarvingBench,createGlazeShelf,createPapelPicadoBanner,createShopKiln,papelPicadoGeometry,prepareAlebrijeTemplates,propInstance} from './decor-props';
import type {DistrictFacade} from './facades';

type ResidentFactory=(color:T.Material,variant:number,child?:boolean)=>{group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};

/**
 * Barrio de los Artesanos (NE Superstore District, x=45.2..72.2, z=-84.2..-37.0):
 * Connects seamlessly from Lantern Market's east lane (z=-41.8..-37.5) into a
 * Talavera fountain courtyard flanked by three colossal, two-storey colonial
 * craft superstores with walkable upper galleries, checkout queues, department
 * islands, and live artisan workshops:
 *   1) Taller de Alfarería y Velas (2-storey, 236.8 m² across 2 floors, h=7.2 m)
 *   2) Casa de Alebrijes y Papel Picado (2-storey atrium superstore, 569.9 m², h=7.4 m)
 *   3) Casa del Laudero y Música (2-storey basilica superstore, 564.4 m², h=7.2 m)
 */
export function buildArtisanQuarter(staticRoot:T.Group,dynamic:T.Group,p:Palette,makeResident:ResidentFactory){
  const district=new T.Group();district.name='Barrio de los Artesanos';staticRoot.add(district);
  const living=new T.Group();living.name='Artisan quarter residents';dynamic.add(living);
  const {m,solid,frontage,bloom,pot,lantern}=createTownBuilder(district,p);
  const domestic=createDomesticSurfaces(p);
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const sphereGeo=new T.SphereGeometry(1,8,6),ringGeo=new T.TorusGeometry(1,.09,5,16);
  const paperAlpha=paperTexture();paperAlpha.colorSpace=T.SRGBColorSpace;
  const paperMats=[p.pink,p.paperTeal,p.orange,p.purple].map(src=>new T.MeshStandardMaterial({color:src.color,map:paperAlpha,alphaTest:.45,side:T.DoubleSide,roughness:.9}));
  const paperGeo=new T.PlaneGeometry(.48,.60);
  const superH=7.2;
  // Detail lane: every good and every ornament is an instance, flushed at the end.
  const props=new InstancedProps(district);
  const kit=createFurnitureKit(p);
  // The alebrije used to be two squashed spheres and a box. It is now one merged creature per
  // paint colour — four of them — so the shelf, the bench and the gallery pedestals share four
  // instanced draws instead of a mesh per figure, and the four colours are the ones the courtyard
  // paper already hangs in.
  const alebrijeKeys=prepareAlebrijeTemplates([
    {key:'alebrije teal',body:'#268e91',crest:['#ffc852','#f29821']},
    {key:'alebrije orange',body:'#f29821',crest:['#813f8b','#f8e4bd']},
    {key:'alebrije pink',body:'#e83c78',crest:['#46b5a4','#f0bd63']},
    {key:'alebrije purple',body:'#813f8b',crest:['#46b5a4','#f29821']},
  ]);
  const frontages:DistrictFacade[]=[];
  /**
   * Every frontage goes through here. `ornament` names the elevations that face open
   * courtyard, street or market lane: party walls shared with a neighbouring
   * superstore, and walls that face the outer skyline, take none.
   */
  type Ornament='full'|'east'|'west'|'none';
  const facade=(parent:T.Group,x:number,z:number,width:number,height:number,angle:number,
    openings:{x:number;bottom:number;top:number;width:number;kind:'window'|'door'|'open';balcony?:boolean}[],
    name:string,decorate=true,ornament:Ornament='none')=>{
    const faced=frontage(parent,x,z,width,height,angle,openings,name,decorate);
    if(ornament==='none')return faced;
    const tagged=tagFrontage(faced,width,openings);
    frontages.push({group:faced,openings:tagged.openings,faceZ:.13,...(ornament==='full'?{}:{side:ornament as 'east'|'west'})});
    return faced;
  };

  // Flush courtyard cobblestone slab (top at y = +0.02, seamlessly matching Lantern Market)
  box(district,p.floor,59.1,-.12,-50.75,20.2,.28,26.5);
  // Decorative terracotta & cream walkway runners in the courtyard
  box(district,p.terra,51.95,.028,-39.7,5.9,.016,3.4);
  box(district,p.cream,55.5,.030,-48.2,2.2,.016,14.2);
  // Worn cobble fans laid over the plain slab: the setts are one merged template, so
  // eight patches of variation across the courtyard cost a single instanced draw.
  for(const [x,z,ry,s,kind] of [[52.4,-45.2,.2,1.05,'fan'],[58.6,-55.6,-.4,1.15,'worn'],[62.2,-46.4,.9,1,'river'],[56.2,-59.4,.3,.95,'fan'],
    [50.4,-51.8,-.7,1.1,'worn'],[64.4,-52.2,.5,1.05,'fan'],[58.0,-42.0,-.2,.95,'river'],[61.4,-59.2,.8,1,'worn'],
    [53.0,-58.6,.35,1,'border'],[63.2,-48.6,-.25,1,'border']] as const)
    placeCobblePatch(props,{x,y:.026,z,ry,s,kind});

  // Welcoming stone entrance archway at x=49.5, z=-39.7 opening from Lantern Market
  arch(district,p,49.5,0,-39.7,3.8,3.6,Math.PI/2);
  marigolds(district,[p.orange,p.pink],Array.from({length:13},(_,i)=>{const a=i/12*Math.PI;return [49.5,2.75+Math.sin(a)*.85,-39.7+Math.cos(a)*1.9,.13] as [number,number,number,number];}),'Entrance arch marigold garland',17,district);
  sign(district,'BARRIO DE LOS ARTESANOS\nGrandes Talleres y Tiendas',49.65,3.55,-39.7,2.6,.44,-Math.PI/2);

  // Central Courtyard Talavera Fountain at (55.5, 0, -50.6)
  const fountain=new T.Group();fountain.name='Artisan courtyard Talavera fountain';fountain.position.set(55.5,0,-50.6);district.add(fountain);
  solid(cylinder(fountain,m.limestone,0,.22,0,1.45,.42),'artisan fountain basin');
  cylinder(fountain,domestic.talavera,0,.24,0,1.46,.30);
  const bowlLip=(material:T.Material,outer:number,inner:number,bottom:number,top:number)=>
    mesh(fountain,new T.LatheGeometry([[outer,bottom],[outer,top-.035],[outer-.035,top],[inner+.025,top],[inner,top-.025],[inner,bottom]].map(([r,y])=>new T.Vector2(r,y)),32),material,0,0,0);
  bowlLip(m.limestone,1.47,1.15,.38,.56);
  cylinder(fountain,p.water,0,.44,0,1.18,.03);
  cylinder(fountain,m.limestone,0,.78,0,.19,.68);
  cylinder(fountain,p.terra,0,1.16,0,.58,.14);
  bowlLip(p.terra,.58,.44,1.22,1.29);
  cylinder(fountain,p.water,0,1.24,0,.46,.02);
  ball(fountain,p.water,0,1.45,0,.07,.10,.07);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;pot(fountain,Math.cos(a)*1.68,.02,Math.sin(a)*1.68,.19);}

  // Shade tree & courtyard benches framing the western market promenade
  const treeX=51.4,treeZ=-52.8;
  solid(cylinder(district,m.wood,treeX,1.75,treeZ,.22,3.5),'artisan courtyard shade tree trunk');
  cylinder(district,p.terra,treeX,.11,treeZ,.68,.18);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    line(district,m.wood,[v(treeX,2.5,treeZ),v(treeX+Math.cos(a)*1.5,4.1,treeZ+Math.sin(a)*1.5)],.065);
    mesh(district,sphereGeo,i%2?m.leaf:p.green,treeX+Math.cos(a)*1.45,4.45+(i%2)*.25,treeZ+Math.sin(a)*1.45,1.05,.72,1.05);
  }
  const plazaBench=new T.Group();plazaBench.position.set(50.3,0,-46.4);plazaBench.rotation.y=Math.PI/2;district.add(plazaBench);
  solid(box(plazaBench,m.wood,0,.46,0,1.9,.08,.48),'artisan plaza bench seat');
  for(const lx of [-.75,.75])solid(box(plazaBench,m.iron,lx,.22,0,.07,.44,.42),'artisan plaza bench leg');
  solid(box(plazaBench,m.wood,0,.84,-.20,1.9,.52,.07),'artisan plaza bench back');

  // Overhead Courtyard Papel Picado & Hanging Lanterns
  const bannerFlags:{at:T.Vector3;yaw:number;phase:number;slot:number}[]=[];
  for(const [row,x1,z1,x2,z2,h] of [[0,50.5,-44.2,61.8,-53.5,5.1],[1,50.5,-55.5,61.8,-45.2,5.3]] as const){
    const dx=x2-x1,dz=z2-z1;
    const pt=(t:number)=>v(x1+dx*t,h-Math.sin(t*Math.PI)*.65,z1+dz*t);
    line(district,p.iron,[pt(0),pt(.25),pt(.5),pt(.75),pt(1)],.012);
    for(let i=0;i<11;i++){
      const t=(i+.5)/11,q=pt(t);
      if(i%3===1)lantern(district,q.x,q.y-.24,q.z);
      else bannerFlags.push({at:v(q.x,q.y-.32,q.z),yaw:-Math.atan2(dz,dx),phase:i*.7+row,slot:(i+row)%4});
    }
  }
  // One instanced batch per colour instead of a mesh per flag: four draws for the whole courtyard.
  const bannerBatches=paperMats.map((material,slot)=>{
    const mine=bannerFlags.filter(f=>f.slot===slot),batch=new T.InstancedMesh(paperGeo,material,Math.max(1,mine.length));
    batch.name='Artisan courtyard papel picado';batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.castShadow=false;batch.count=mine.length;living.add(batch);
    return {batch,mine};
  });
  const bannerPose=new T.Object3D();bannerPose.rotation.order='YXZ';
  const swayBanners=(time:number)=>{
    for(const {batch,mine} of bannerBatches){
      mine.forEach((f,i)=>{bannerPose.position.copy(f.at);bannerPose.rotation.set(0,f.yaw,Math.sin(time*1.4+f.phase)*.10);bannerPose.updateMatrix();batch.setMatrixAt(i,bannerPose.matrix);});
      batch.instanceMatrix.needsUpdate=true;
    }
  };
  swayBanners(0);
  for(const {batch} of bannerBatches){batch.computeBoundingSphere();if(batch.boundingSphere)batch.boundingSphere.radius+=.15;}

  // =========================================================================
  // Shared Superstore Helpers: Portals, Staircases, Mezzanine Balustrades,
  function suspendShopLantern(parent:T.Group,x:number,y:number,z:number,underside:number){
    lantern(parent,x,y,z);
    const bracket=y+.27;
    const hanger=box(parent,m.iron,x,(underside+bracket)/2,z-.05,.027,underside-bracket,.027);
    hanger.name='Shop pendant ceiling support';
    box(parent,m.iron,x,underside-.024,z-.05,.14,.048,.14);
  }
  // Skylight Cupolas, Checkout Counters, Sconces, and Guitar Instruments.
  // =========================================================================
  const portals:{group:T.Group;width:number}[]=[];
  function dressStudioPortal(parent:T.Group,x:number,z:number,angle:number,openWidth:number){
    const portal=new T.Group();portal.position.set(x,0,z);portal.rotation.y=angle;parent.add(portal);portals.push({group:portal,width:openWidth});
    const threshold=box(portal,m.limestone,0,.023,0,openWidth+.48,.042,.64);threshold.userData.floorHeight=0;
    for(const side of [-1,1]){
      const doorX=side*(openWidth/2+.03);
      const leaf=new T.Group();leaf.position.set(doorX,.02,.24);leaf.rotation.y=side*Math.PI/2;portal.add(leaf);
      const leafW=Math.min(1.05,openWidth*.42);
      solid(leaf,'artisan workshop open door leaf');
      box(leaf,m.wood,-side*(leafW*.5),1.42,0,leafW,2.80,.08);
      for(const yy of [.72,2.08])box(leaf,p.wood,-side*(leafW*.5),yy,.048,leafW*.68,.88,.025);
      for(const yy of [.36,1.40,2.45])box(leaf,m.iron,0,yy,.048,.07,.08,.025);
      lantern(portal,side*(openWidth/2+.48),2.65,.22);
    }
    box(portal,m.wood,0,2.95,0,openWidth+.48,.16,.38);
    // Superstore marquee awning canopy framing the grand doorway
    const awning=box(portal,p.rose,0,3.34,.55,openWidth+1.3,.14,1.1);awning.rotation.x=.22;
    box(portal,p.gold,0,3.44,.06,openWidth+1.36,.10,.14);
  }

  function buildStaircase(parent:T.Group,x0:number,x1:number,zBottom:number,zTop:number,topY:number,tag:string){
    const stair=new T.Group();stair.name=`${tag} interior staircase`;parent.add(stair);
    const w=x1-x0,cx=(x0+x1)/2,span=zBottom-zTop,steps=18,rise=topY/steps,run=span/steps;
    for(let i=0;i<steps;i++){
      const h=(i+1)*rise,sz=zBottom-(i+.5)*run;
      const tread=box(stair,m.plaster,cx,(h-.028)/2,sz,w-.10,h-.028,run-.002);
      tread.userData.floorHeight=h;
      box(stair,p.terra,cx,h-.014,sz,w-.08,.028,run);
      box(stair,domestic.talavera,cx,h-rise/2,sz+run/2+.004,w-.16,.11,.008);
    }
    const len=Math.hypot(span,topY),slope=Math.atan2(topY,span),midZ=(zBottom+zTop)/2,midY=topY/2;
    for(const sx of [x0+.06,x1-.06]){
      const rail=box(stair,p.gold,sx,midY+.88,midZ,.06,.07,len);rail.rotation.x=slope;
      for(let k=0;k<=4;k++){
        const t=k/4;
        cylinder(stair,m.iron,sx,t*topY+.44,zBottom-t*span,.026,.88);
      }
    }
  }

  function buildBalustrade(parent:T.Group,x0:number,x1:number,z0:number,z1:number,y:number,tag:string){
    const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
    const horizontal=w>=d;
    const len=horizontal?w:d;
    solid(box(parent,m.iron,cx,y+.92,cz,horizontal?len:.08,.07,horizontal?.08:len),`${tag} railing`);
    box(parent,p.gold,cx,y+.97,cz,horizontal?len:.09,.03,horizontal?.09:len);
    const posts=Math.max(2,Math.round(len/.75));
    for(let i=0;i<=posts;i++){
      const t=i/posts;
      const px=horizontal?x0+t*w:cx,pz=horizontal?cz:z0+t*d;
      box(parent,m.iron,px,y+.46,pz,.04,.92,.04);
    }
  }

  function buildCupola(parent:T.Group,cx:number,cz:number,baseY:number,tag:string){
    const c=new T.Group();c.name=`${tag} skylight cupola`;c.position.set(cx,baseY,cz);parent.add(c);
    for(const [ox,oz,w,d] of [[0,-1.6,3.4,.28],[0,1.6,3.4,.28],[-1.6,0,.28,3.4],[1.6,0,.28,3.4]] as const){
      box(c,m.plaster,ox,.72,oz,w,1.44,d);
    }
    for(const [wx,wz,ry] of [[0,1.62,0],[0,-1.62,Math.PI],[-1.62,0,-Math.PI/2],[1.62,0,Math.PI/2]] as const){
      const win=box(c,m.window,wx,.75,wz,2.2,.85,.06);win.rotation.y=ry;
    }
    box(c,p.terra,0,1.52,0,3.9,.22,3.9);
    mesh(c,new T.SphereGeometry(1.45,14,8,0,Math.PI*2,0,Math.PI/2),p.teal,0,1.62,0);
    cylinder(c,p.gold,0,3.15,0,.06,.45);
  }

  function buildSconce(parent:T.Group,x:number,y:number,z:number){
    box(parent,m.iron,x,y,z,.06,.30,.06);
    box(parent,m.window,x,y+.24,z,.11,.34,.22);
    box(parent,p.flame,x,y+.22,z,.05,.14,.10);
  }

  function buildVelvetQueue(parent:T.Group,posts:[number,number][],ropes:[number,number][][]){
    for(const [qx,qz] of posts){
      cylinder(parent,p.gold,qx,.46,qz,.035,.92);
      ball(parent,p.gold,qx,.94,qz,.065,.065,.065);
      cylinder(parent,p.gold,qx,.03,qz,.13,.05);
    }
    for(const [a,b] of ropes){
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      line(parent,p.rose,[v(a[0],.84,a[1]),v(mid[0],.74,mid[1]),v(b[0],.84,b[1])],.020);
    }
  }

  function buildAtriumChandelier(parent:T.Group,x:number,y:number,z:number,radius=1.05){
    const ch=new T.Group();ch.position.set(x,y,z);parent.add(ch);
    cylinder(ch,m.iron,0,.9,0,.03,1.8);
    mesh(ch,ringGeo,p.gold,0,0,0,radius,radius,radius).rotation.x=Math.PI/2;
    const count=8;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2,cx=Math.cos(a)*radius,cz=Math.sin(a)*radius;
      box(ch,m.iron,cx/2,0,cz/2,radius,.025,.025).rotation.y=-a;
      cylinder(ch,p.gold,cx,.04,cz,.07,.04);
      candle(ch,p,cx,.06,cz,.24);
    }
  }

  const guitarOutline=new T.Shape();
  guitarOutline.moveTo(0,-.27);
  guitarOutline.bezierCurveTo(.26,-.28,.29,-.09,.18,.04);
  guitarOutline.bezierCurveTo(.095,.11,.205,.155,.154,.235);
  guitarOutline.bezierCurveTo(.113,.315,-.113,.315,-.154,.235);
  guitarOutline.bezierCurveTo(-.205,.155,-.095,.11,-.18,.04);
  guitarOutline.bezierCurveTo(-.29,-.09,-.26,-.28,0,-.27);
  const guitarBody=new T.ExtrudeGeometry(guitarOutline,{depth:.07,curveSegments:5,bevelThickness:.01,bevelSize:.01,bevelSegments:1});
  const guitarRosette=new T.RingGeometry(.043,.065,18);guitarRosette.translate(0,0,.083);
  function buildGuitar(parent:T.Group,col:T.Material,x:number,y:number,z:number,scale=1.0,ry=0){
    const instrument=new T.Group();instrument.position.set(x,y,z);instrument.rotation.y=ry;
    instrument.scale.setScalar(scale);parent.add(instrument);
    mesh(instrument,guitarBody,col,0,0,0);
    mesh(instrument,guitarRosette,p.gold,0,.091,0);
    cylinder(instrument,p.dark,0,.091,.084,.044,.008).rotation.x=Math.PI/2;
    box(instrument,m.wood,0,.419,.025,.063,.45,.061);
    box(instrument,p.dark,0,.345,.066,.051,.30,.012);
    box(instrument,m.wood,0,.652,.025,.095,.145,.056);
    box(instrument,p.dark,0,-.121,.084,.16,.028,.019);
    for(const sx of [-.015,0,.015])box(instrument,p.gold,sx,.25,.081,.002,.748,.002);
    return instrument;
  }
  function mountInstrument(parent:T.Group,col:T.Material,x:number,z:number,scale:number,rotation:number){
    const tabletop=.95;
    box(parent,m.iron,x,tabletop+.025,z,.30,.05,.22);
    const inst=buildGuitar(parent,col,x,tabletop+.061+scale*.28,z,scale,rotation);
    box(inst,m.iron,0,-.245,-.032,.034,.60,.032);
  }
  function departmentSign(parent:T.Group,title:string,x:number,z:number,width:number,rotation:number){
    // The nameplate and its frame are fixed to the display counter.
    const frame=new T.Group();frame.position.set(x,0,z);frame.rotation.y=rotation;parent.add(frame);
    for(const side of [-1,1])box(frame,m.iron,side*(width/2-.16),1.77,0,.04,1.65,.04);
    box(frame,m.wood,0,2.56,0,width+.14,.14,.12);
    sign(frame,title,0,2.65,.045,width,.38);
  }

  // =========================================================================
  // SUPERSTORE 1 (South Wing, facing North): TALLER DE ALFARERÍA Y VELAS
  // Two-Storey Pottery, Kiln & Candle Superstore (x=52.8..68.8, z=-44.4..-37.0)
  // Ground floor: 118.4 m² + Walkable 2nd floor: 118.4 m² = 236.8 m², h = 7.2 m
  // Preserves exact doorway at x=60.4, z=-44.4 (jambs 59.2..61.6), kiln sightline,
  // and stationary decorator/shopkeeper contact poses.
  // =========================================================================
  const potteryHome=new T.Group();potteryHome.name='Taller de Alfarería y Velas';district.add(potteryHome);
  const pFloor=box(potteryHome,domestic.terracotta,60.8,-.045,-40.7,16.0,.15,7.4);pFloor.userData.floorHeight=0;
  facade(potteryHome,60.8,-44.4,16.0,superH,Math.PI,[
    {x:.4,bottom:0,top:2.85,width:2.4,kind:'open'},
    {x:5.6,bottom:1.05,top:2.45,width:1.25,kind:'window'},
    {x:3.2,bottom:1.05,top:2.45,width:1.10,kind:'window'},
    {x:-2.6,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:-5.6,bottom:1.05,top:2.45,width:1.25,kind:'window'},
    {x:5.6,bottom:4.45,top:6.05,width:1.35,kind:'window'},
    {x:2.6,bottom:4.45,top:6.05,width:1.35,kind:'window'},
    {x:-.2,bottom:4.45,top:6.05,width:1.35,kind:'window'},
    {x:-3.0,bottom:4.45,top:6.05,width:1.35,kind:'window'},
    {x:-5.8,bottom:4.45,top:6.05,width:1.35,kind:'window'},
  ],'pottery studio north facade',true,'east');
  facade(potteryHome,60.8,-37.0,16.0,superH,0,[
    {x:-5.6,bottom:1.1,top:2.45,width:1.2,kind:'window'},
    {x:-2.2,bottom:1.1,top:2.45,width:1.2,kind:'window'},
    {x:1.8,bottom:1.1,top:2.45,width:1.2,kind:'window'},
    {x:5.4,bottom:1.1,top:2.45,width:1.2,kind:'window'},
    {x:-5.6,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:-1.8,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:2.0,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:5.6,bottom:4.45,top:6.05,width:1.3,kind:'window'},
  ],'pottery studio south wall',true,'east');
  facade(potteryHome,52.8,-40.7,7.4,superH,-Math.PI/2,[
    {x:-1.7,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:1.7,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:-1.7,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:1.7,bottom:4.45,top:6.05,width:1.3,kind:'window'},
  ],'pottery studio west wall',true,'full');
  facade(potteryHome,68.8,-40.7,7.4,superH,Math.PI/2,[
    {x:-1.7,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:1.7,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:-1.7,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:1.7,bottom:4.45,top:6.05,width:1.3,kind:'window'},
  ],'pottery studio east wall',true,'east');
  // Upper ceiling at y=7.2 m + beams + grand pitched roof & skylight cupola
  solid(box(potteryHome,domestic.plaster,60.8,superH,-40.7,16.0,.14,7.4),'pottery studio ceiling');
  for(let vx=53.4;vx<=68.2;vx+=1.15)box(potteryHome,m.wood,vx,7.00,-40.7,.12,.18,7.0);
  box(potteryHome,domestic.talavera,60.8,.95,-37.15,15.6,.20,.02);
  buildHomeRoof(potteryHome,p,60.8,-40.7,16.4,7.8,superH+.13,.82,'artisan-quarter');
  buildCupola(potteryHome,61.8,-40.7,superH+.95,'Pottery superstore');
  dressStudioPortal(potteryHome,60.4,-44.4,Math.PI,2.4);
  sign(potteryHome,'GRAN TALLER DE ALFARERÍA Y VELAS\nDos Pisos · Super Tienda',60.4,3.88,-44.62,4.2,.56,Math.PI);

  // Floor 2 Slabs (y=3.60 m) split cleanly around stairwell (53.3..55.3, -43.2..-38.0) & central atrium lightwell (59.6..64.0, -41.9..-39.5)
  const pFloor2Y=3.60;
  for(const [name,fx0,fx1,fz0,fz1] of [
    ['pottery floor2 north landing',52.9,55.2,-44.3,-43.0],
    ['pottery floor2 north gallery',55.2,68.7,-44.3,-41.9],
    ['pottery floor2 east gallery',64.0,68.7,-41.9,-37.1],
    ['pottery floor2 south gallery',55.3,64.0,-39.5,-37.1],
    ['pottery floor2 west bridge',55.3,59.6,-41.9,-39.5],
    ['pottery floor2 sw landing',52.9,55.3,-38.2,-37.1],
  ] as const){
    const slab=box(potteryHome,domestic.timber,(fx0+fx1)/2,pFloor2Y-.07,(fz0+fz1)/2,fx1-fx0,.14,fz1-fz0);
    slab.name=name;slab.userData.floorHeight=pFloor2Y;
  }
  // Mezzanine railings around the central atrium & stairwell edge
  buildBalustrade(potteryHome,59.6,64.0,-41.9,-41.9,pFloor2Y,'pottery atrium north');
  buildBalustrade(potteryHome,59.6,64.0,-39.5,-39.5,pFloor2Y,'pottery atrium south');
  buildBalustrade(potteryHome,59.6,59.6,-41.9,-39.5,pFloor2Y,'pottery atrium west');
  buildBalustrade(potteryHome,64.0,64.0,-41.9,-39.5,pFloor2Y,'pottery atrium east');
  buildBalustrade(potteryHome,55.3,55.3,-42.6,-38.2,pFloor2Y,'pottery stairwell east');
  buildStaircase(potteryHome,53.3,55.2,-38.2,-43.0,pFloor2Y,'Pottery superstore');

  // Ground Floor West Wing (x=55.5..58.8): Clay Kneading Lab, Ceramic Display Island & Drying Shelves
  const wedgeBench=new T.Group();wedgeBench.name='Clay kneading and slip station';wedgeBench.position.set(57.2,0,-37.75);potteryHome.add(wedgeBench);
  solid(box(wedgeBench,m.wood,0,.44,0,1.4,.88,.72),'clay kneading bench');
  box(wedgeBench,p.stone,0,.90,0,1.46,.06,.78);
  box(wedgeBench,p.terra,-.35,.99,0,.38,.12,.28);box(wedgeBench,p.bread,.18,.98,0,.32,.10,.24);
  solid(cylinder(wedgeBench,m.wood,.95,.22,.05,.20,.44),'pottery slip water bucket');cylinder(wedgeBench,p.water,.95,.43,.05,.18,.02);

  // Drying racks become glaze shelving: stiles, lipped boards and fired ware with dipped rims,
  // all one instanced batch per rack instead of twelve separate pots.
  for(const sz of [-41.5,-39.9]){
    const rack=createGlazeShelf(potteryHome,kit,{rows:3,label:'Pottery glaze drying rack'});
    rack.position.set(56.5,0,sz);rack.rotation.y=Math.PI/2;
  }
  // West wall showroom shelves (x = 53.15, z = -43.5..-39.0)
  solid(box(potteryHome,m.wood,53.10,1.05,-43.6,.42,2.05,1.2),'pottery west entrance shelf');
  for(let r=0;r<3;r++)for(let j=0;j<2;j++)pot(potteryHome,53.14,.52+r*.58,-43.9+j*.55,.12,false);

  // Authentic open-frame Mexican potter's kick-wheel (x=58.4, z=-40.6)
  const wheel=new T.Group();wheel.name='Open-frame potter kick-wheel';wheel.position.set(58.4,0,-40.6);potteryHome.add(wheel);
  for(const sx of [-.38,.38]){
    solid(box(wheel,m.wood,sx,.40,0,.07,.80,.58),'pottery wheel side frame');
    box(wheel,m.wood,sx,.04,0,.09,.08,.76);
  }
  box(wheel,m.wood,0,.74,.20,.82,.06,.24);
  cylinder(wheel,p.teal,.28,.81,.20,.09,.08);
  const wheelHead=new T.Group();wheelHead.position.set(58.4,.78,-40.64);living.add(wheelHead);
  cylinder(wheelHead,m.iron,0,-.30,0,.028,.62);
  cylinder(wheelHead,p.stone,0,-.54,0,.32,.07);
  cylinder(wheelHead,p.stone,0,0,0,.24,.05);
  cylinder(wheelHead,p.terra,0,.14,0,.11,.23);
  cylinder(wheelHead,p.terra,0,.26,0,.08,.04);
  bakeColored(wheelHead);
  solid(cylinder(potteryHome,m.wood,58.4,.26,-41.55,.22,.50),'pottery stool');

  // Decorative painted ceramic gallery plates & portraits along the south wall
  for(let pl=0;pl<5;pl++){
    const px=59.0+pl*.95;
    const plate=cylinder(potteryHome,[p.paperTeal,p.ochre,p.terra,p.gold,p.pink][pl],px,2.22,-37.16,.24,.03);
    plate.rotation.x=Math.PI/2;
    cylinder(potteryHome,p.cream,px,2.22,-37.14,.15,.032).rotation.x=Math.PI/2;
  }
  box(potteryHome,p.ochre,60.4,.037,-40.8,2.6,.014,3.2);
  buildPaintedPortrait(potteryHome,p,59.0,1.82,-37.16,0,.56,.72,0);
  buildPaintedPortrait(potteryHome,p,60.6,1.82,-37.16,4,.52,.66,0);

  // Candle-dipping bench & suspended candle carousel wheel (x=65.4, z=-38.6)
  solid(box(potteryHome,m.wood,65.4,.52,-38.6,1.3,.98,.72),'candle maker workbench');
  cylinder(potteryHome,p.gold,65.1,1.12,-38.6,.18,.24);
  cylinder(potteryHome,p.ochre,65.1,1.25,-38.6,.15,.02);
  for(let k=0;k<8;k++)candle(potteryHome,p,65.5+Math.floor(k/4)*.22,1.04,-38.85+(k%4)*.22,.22+(k%2)*.08);
  const dipWheel=new T.Group();dipWheel.name='Suspended beeswax candle dipping wheel';dipWheel.position.set(65.4,2.58,-38.6);potteryHome.add(dipWheel);
  cylinder(dipWheel,m.iron,0,.44,0,.025,.88);
  mesh(dipWheel,ringGeo,m.wood,0,0,0,.44,.44,.44).rotation.x=Math.PI/2;
  for(let d=0;d<8;d++){
    const a=d*Math.PI/4,dx=Math.cos(a)*.42,dz=Math.sin(a)*.42;
    box(dipWheel,m.wood,dx/2,0,dz/2,.42,.025,.025).rotation.y=-a;
    cylinder(dipWheel,p.ochre,dx,-.22,dz,.024,.36);
  }

  // Pottery kiln at (67.4, 0, -38.5), facing NORTH (Math.PI), solid fire & cornice
  // The kiln was a limestone box with a cornice and three flame slabs. It is now a domed adobe
  // backhouse kiln: stoke mouth with a lintel, flue, bisque ware on the shelves and a stacked
  // firewood pile, all at real dimensions (2.10 × 1.12 × 1.63 m) with a solid collider.
  const kiln=createShopKiln(potteryHome,kit,{
    label:'Pottery kiln with a glowing mouth',shell:m.limestone,cornice:domestic.plaster,coping:m.dado,
    glass:m.window,recess:p.dark,fire:p.flame,ember:p.orange,iron:m.iron,
  });
  kiln.position.set(67.4,0,-38.5);kiln.rotation.y=Math.PI;

  // Long decorating bench (66.6, -41.6) & Shop counter (65.2, -43.4) & Finished ware rack
  const decoBench=createCarvingBench(potteryHome,kit,{label:'Painting and decorating bench'});
  decoBench.position.set(66.6,0,-41.6);decoBench.rotation.y=Math.PI/2;

  const counter=new T.Group();counter.name='Pottery shop counter';counter.position.set(65.2,0,-43.4);potteryHome.add(counter);
  solid(box(counter,m.wood,0,.52,0,2.6,1.04,.7),'pottery shop counter');
  box(counter,domestic.talavera,0,1.06,0,2.72,.08,.82);
  box(counter,m.dado,0,.30,.36,2.4,.06,.04);
  for(let j=0;j<4;j++)pot(counter,-.9+j*.6,1.10,0,.12,false);
  ball(counter,p.gold,.95,1.14,.18,.09,.07,.09);
  box(counter,p.cloth,-.55,1.11,-.16,.62,.03,.42);
  // The decorating bench keeps its top clear — this is the surface the decorator paints on, and the
  // room's own integrity test insists the kiln fire stays visible from the decorator's spot at
  // (66,-42.4), so nothing may stand in the band of sight between that bench and the kiln mouth. The
  // pigment pots and the dye jars therefore live at the free ends of the counter, whose collider
  // already covers them.
  for(const [jx,side] of [[-1.15,-1],[1.18,1]] as const){
    pot(counter,jx,1.10,.16*side,.11,false);
    ball(counter,p.paperTeal,jx,1.19,.16*side,.07,.05,.07);
    cylinder(counter,p.purple,jx-.14*side,1.10,-.20*side,.035,.14);
  }
  sign(potteryHome,'CAJA · VELAS Y BARRO',65.2,2.62,-43.4,2.6,.36,0);
  for(const sx of [64.4,66.0])box(potteryHome,m.iron,sx,3.16,-43.4,.02,.74,.02);

  solid(box(potteryHome,m.wood,64.2,1.02,-37.52,2.4,2.04,.40),'finished ware rack');
  for(let r=0;r<3;r++)for(let j=0;j<4;j++)pot(potteryHome,63.3+j*.6,.58+r*.62,-37.52,.12,false);

  // Floor 2 Furnishings (y=3.60 m): Candle & Veladora Warehouse Racks, Talavera Gallery & Upper Checkout
  const p2Group=new T.Group();p2Group.name='Pottery superstore upper candle showroom';p2Group.position.y=pFloor2Y;potteryHome.add(p2Group);
  // East Candle Warehouse Island (x=66.4, z=-40.7)
  solid(box(p2Group,m.wood,66.4,.95,-40.7,1.1,1.9,3.8),'floor2 candle warehouse rack');
  for(const sy of [.55,1.15,1.72])for(let k=0;k<6;k++){
    candle(p2Group,p,66.15,sy,-42.2+k*.60,.26);
    candle(p2Group,p,66.65,sy,-42.2+k*.60,.22);
  }
  // North Gallery Ceramic & Sugar Skull Pedestals flush along north wall (z=-43.8, x=57..67)
  const pedestalSkulls:{x:number;y:number;z:number;s:number}[]=[];
  for(let k=0;k<5;k++){
    const px=57.2+k*2.3;
    solid(box(p2Group,m.limestone,px,.48,-43.8,.58,.96,.46),'floor2 pottery pedestal');
    if(k%2)pedestalSkulls.push({x:px,y:.96,z:-43.8,s:.24});
    else pot(p2Group,px,.98,-43.8,.15,false);
  }
  sugarSkulls(p2Group,pedestalSkulls,0,'Pottery gallery sugar skulls',district);
  // South Talavera & Candle Gift-Wrapping Counter (CAJA PISO 2, x=60.5, z=-37.9)
  solid(box(p2Group,m.wood,60.5,.50,-37.9,3.0,1.00,.72),'floor2 wrapping counter');
  box(p2Group,domestic.talavera,60.5,1.02,-37.9,3.1,.06,.78);
  for(let k=0;k<4;k++)candle(p2Group,p,59.4+k*.7,1.06,-37.9,.28);
  sign(p2Group,'VELADORAS Y TALAVERA FINA · PISO 2',61.8,2.65,-37.22,4.4,.42,0);

  // Pottery Checkout Queue Stanchions (west of counter, clear of kiln sightline & doorway) + Central Atrium Chandelier
  buildVelvetQueue(potteryHome,[[62.55,-41.8],[62.55,-40.2],[62.55,-38.6]],[[[62.55,-41.8],[62.55,-40.2]],[[62.55,-40.2],[62.55,-38.6]]]);
  sign(potteryHome,'CAJA · FILA DE COMPRADORES',63.8,2.45,-43.4,2.6,.34,0);
  buildAtriumChandelier(potteryHome,61.8,5.35,-40.7,.92);

  for(const [lx,ly,lz] of [
    [60.4,2.82,-41.3],[56.2,2.82,-40.8],[63.5,2.82,-40.2],[66.4,2.82,-43.2],[68.0,2.72,-40.7],
    [57.5,6.40,-43.0],[61.8,6.40,-40.7],[66.4,6.40,-40.7],[60.5,6.40,-38.2],
  ] as const){
    const atrium=lx>59.6&&lx<64&&lz>-41.9&&lz<-39.5;
    suspendShopLantern(potteryHome,lx,ly,lz,ly>4||atrium?superH-.07:3.46);
  }
  for(const [sx,sz] of [[52.96,-42.4],[52.96,-39.0],[68.64,-42.4],[68.64,-39.0]] as [number,number][]){
    buildSconce(potteryHome,sx,2.06,sz);
    buildSconce(potteryHome,sx,5.50,sz);
  }
  potteryHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // SUPERSTORE 2 (East Wing, facing West): CASA DE ALEBRIJES Y PAPEL PICADO
  // Two-Storey Double-Height Atrium Superstore:
  //   Entry Pavilion: x=62.6..68.8, z=-58.2..-46.8 (70.7 m², doorway at 62.6,-51.1)
  //   Main Hall:      x=62.6..72.2, z=-84.2..-58.2 (249.6 m² ground + 249.6 m² Floor 2)
  //   Total:          569.9 m² across 2 walkable floors, h = 7.4 m
  // =========================================================================
  const alebrijeHome=new T.Group();alebrijeHome.name='Casa de Alebrijes y Papel Picado';district.add(alebrijeHome);
  const aHallH=7.4;
  const aFloorEntry=box(alebrijeHome,domestic.terracotta,65.7,-.045,-52.5,6.2,.15,11.4);aFloorEntry.userData.floorHeight=0;
  const aFloorHall=box(alebrijeHome,domestic.terracotta,67.4,-.045,-71.2,9.6,.15,26.0);aFloorHall.userData.floorHeight=0;

  // Courtyard Entry Pavilion walls (z=-58.2..-46.8, x=62.6..68.8) — opens north cleanly into Main Hall!
  facade(alebrijeHome,62.6,-52.5,11.4,aHallH,-Math.PI/2,[
    {x:1.4,bottom:0,top:2.95,width:3.0,kind:'open'},
    {x:-3.2,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:4.1,bottom:1.05,top:2.45,width:1.1,kind:'window'},
    {x:-3.2,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:1.4,bottom:4.45,top:6.05,width:1.4,kind:'window'},
    {x:4.1,bottom:4.45,top:6.05,width:1.2,kind:'window'},
  ],'alebrije home west entry facade',true,'east');
  facade(alebrijeHome,68.8,-52.5,11.4,aHallH,Math.PI/2,[
    {x:-2.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:2.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:-2.6,bottom:4.45,top:6.05,width:1.3,kind:'window'},
    {x:2.6,bottom:4.45,top:6.05,width:1.3,kind:'window'},
  ],'alebrije home east entry wall');
  facade(alebrijeHome,65.7,-46.8,6.2,aHallH,0,[
    {x:0,bottom:1.05,top:2.45,width:1.3,kind:'window'},
    {x:0,bottom:4.45,top:6.05,width:1.4,kind:'window'},
  ],'alebrije home south wall',true,'full');
  // Main Superstore Hall walls (z=-84.2..-58.2, x=62.6..72.2)
  facade(alebrijeHome,62.6,-71.2,26.0,aHallH,-Math.PI/2,[
    {x:-8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:-8.0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
    {x:0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
    {x:8.0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
  ],'alebrije superstore west wall',true,'east');
  // The public side arch opens the superstore onto Patio de la Catrina, joining its
  // walkable hall to the courtyard without sending visitors through a solid facade.
  facade(alebrijeHome,72.2,-71.2,26.0,aHallH,Math.PI/2,[
    {x:-8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:10.2,bottom:0,top:3.0,width:2.4,kind:'open'},
    {x:-8.0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
    {x:0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
    {x:8.0,bottom:4.5,top:6.1,width:1.5,kind:'window'},
  ],'alebrije superstore east wall');
  facade(alebrijeHome,67.4,-84.2,9.6,aHallH,Math.PI,[
    {x:-2.4,bottom:1.1,top:2.5,width:1.3,kind:'window'},
    {x:2.4,bottom:1.1,top:2.5,width:1.3,kind:'window'},
    {x:-2.4,bottom:4.5,top:6.1,width:1.4,kind:'window'},
    {x:2.4,bottom:4.5,top:6.1,width:1.4,kind:'window'},
  ],'alebrije superstore north wall');
  // East step-out wall at z=-58.2 (x=68.8..72.2) joining entry pavilion & main hall
  solid(box(alebrijeHome,m.plaster,70.5,aHallH/2,-58.2,3.4,aHallH,.24),'alebrije step-out wall');
  // Grand arch dividing entry pavilion from the main superstore hall at z=-58.2 (5.2 m wide clear opening!)
  facade(alebrijeHome,65.7,-58.2,6.2,aHallH,0,[{x:0,bottom:0,top:3.5,width:5.2,kind:'open'}],'alebrije hall arch divider');

  // Ceilings, beams, roofs & central skylight cupola
  solid(box(alebrijeHome,domestic.plaster,65.7,aHallH,-52.5,6.2,.14,11.4),'alebrije entry ceiling');
  solid(box(alebrijeHome,domestic.plaster,67.4,aHallH,-71.2,9.6,.14,26.0),'alebrije superstore ceiling');
  for(let vz=-82.5;vz<=-48.0;vz+=1.4){
    const bw=vz>-58.2?5.8:9.2,bx=vz>-58.2?65.7:67.4;
    box(alebrijeHome,m.wood,bx,aHallH-.20,vz,bw,.18,.12);
  }
  // Leave the low talavera band open beneath the new east-side courtyard arch.
  box(alebrijeHome,domestic.talavera,72.04,.95,-83.2,.02,.20,1.2);
  box(alebrijeHome,domestic.talavera,72.04,.95,-69.4,.02,.20,21.6);
  buildHomeRoof(alebrijeHome,p,65.7,-52.5,6.6,11.8,aHallH+.13,.82,'artisan-quarter');
  buildHomeRoof(alebrijeHome,p,67.4,-71.2,10.0,26.4,aHallH+.13,.85,'artisan-quarter');
  buildCupola(alebrijeHome,67.4,-69.0,aHallH+.98,'Alebrije superstore');
  dressStudioPortal(alebrijeHome,62.6,-51.1,-Math.PI/2,3.0);
  sign(alebrijeHome,'GRAN CASA DE ALEBRIJES\nY PAPEL PICADO · SUPER TIENDA',62.42,3.92,-51.1,4.4,.58,-Math.PI/2);

  // Floor 2 Sculpture Mezzanine (y=3.60 m, x=62.7..72.1, z=-84.1..-58.2) around stairwell (63.2..65.0, -82.8..-78.0) & atrium (65.7..69.1, -72.5..-65.5)
  const aFloor2Y=3.60;
  for(const [name,fx0,fx1,fz0,fz1] of [
    ['alebrije floor2 north terrace',62.7,72.1,-84.1,-82.8],
    ['alebrije floor2 east terrace',69.1,72.1,-82.8,-58.3],
    ['alebrije floor2 mid-north bridge',65.0,69.1,-82.8,-72.5],
    ['alebrije floor2 west gallery',62.7,65.7,-78.0,-58.3],
    ['alebrije floor2 south bridge',65.7,69.1,-65.5,-58.3],
  ] as const){
    const slab=box(alebrijeHome,domestic.timber,(fx0+fx1)/2,aFloor2Y-.07,(fz0+fz1)/2,fx1-fx0,.14,fz1-fz0);
    slab.name=name;slab.userData.floorHeight=aFloor2Y;
  }
  buildBalustrade(alebrijeHome,65.7,69.1,-72.5,-72.5,aFloor2Y,'alebrije atrium north');
  buildBalustrade(alebrijeHome,65.7,69.1,-65.5,-65.5,aFloor2Y,'alebrije atrium south');
  buildBalustrade(alebrijeHome,65.7,65.7,-72.5,-65.5,aFloor2Y,'alebrije atrium west');
  buildBalustrade(alebrijeHome,69.1,69.1,-72.5,-65.5,aFloor2Y,'alebrije atrium east');
  buildBalustrade(alebrijeHome,65.0,65.0,-82.8,-78.0,aFloor2Y,'alebrije stairwell east');
  buildBalustrade(alebrijeHome,62.8,68.6,-58.3,-58.3,aFloor2Y,'alebrije south mezzanine edge');
  buildStaircase(alebrijeHome,63.2,65.0,-78.0,-82.8,aFloor2Y,'Alebrije superstore');

  // Entry Pavilion Furnishings (z=-58..-47): Checkout Counter (CAJA) + Welcome Sculptures
  const alebrijeCounter=new T.Group();alebrijeCounter.name='Alebrije superstore checkout counter';alebrijeCounter.position.set(67.5,0,-52.5);alebrijeHome.add(alebrijeCounter);
  solid(box(alebrijeCounter,m.wood,0,.52,0,1.1,1.04,4.2),'alebrije checkout counter');
  box(alebrijeCounter,domestic.talavera,0,1.06,0,1.22,.08,4.32);
  box(alebrijeCounter,p.dark,-.25,1.22,1.2,.44,.28,.38); // Cash register
  for(let k=0;k<4;k++)box(alebrijeCounter,[p.pink,p.paperTeal,p.orange,p.purple][k],.15,1.16,-1.4+k*.7,.36,.16,.36);
  sign(alebrijeHome,'CAJA · EMPAQUE DE ALEBRIJES',67.5,2.55,-52.5,2.8,.36,-Math.PI/2);
  // Queue stanchions & crimson velvet ropes on west side of checkout (x=66.2, z=-50.4..-56.2)
  buildVelvetQueue(
    alebrijeHome,
    [[66.2,-55.8],[66.2,-54.0],[66.2,-52.5],[66.2,-51.0],[66.2,-49.6]],
    [[[66.2,-55.8],[66.2,-54.0]],[[66.2,-54.0],[66.2,-52.5]],[[66.2,-52.5],[66.2,-51.0]],[[66.2,-51.0],[66.2,-49.6]]],
  );
  buildAtriumChandelier(alebrijeHome,67.4,5.75,-62.2,.95);
  buildAtriumChandelier(alebrijeHome,67.4,5.75,-76.5,.95);

  // Station 1 (Main Hall East): Giant Alebrije Carving & Painting Gallery (x=70.9, z=-66.0)
  const alebrijeBench=new T.Group();alebrijeBench.name='Alebrije carving and painting gallery';alebrijeBench.position.set(70.9,0,-66.0);alebrijeHome.add(alebrijeBench);
  solid(box(alebrijeBench,m.wood,0,.46,0,1.2,0.92,7.6),'alebrije painting table');
  box(alebrijeBench,p.cream,0,.94,0,1.1,.035,7.4);
  for(let c=0;c<4;c++)cylinder(alebrijeBench,p.bread,-.15,.22,-2.2+c*.45,.09,.55).rotation.z=Math.PI/2;
  for(let j=0;j<10;j++){
    const pz=-3.1+j*.68;
    cylinder(alebrijeBench,[p.pink,p.paperTeal,p.orange,p.purple,p.ochre,p.teal,p.rose,p.gold,p.pink,p.teal][j],.36,.99,pz,.045,.10);
  }
  for(const [idx,az] of [-2.8,-1.4,0,1.4,2.8].entries()){
    box(alebrijeBench,p.dark,-.06,.97,az,.42,.05,.42);                                // the board it cures on
    props.addOn(alebrijeBench,alebrijeKeys[idx%alebrijeKeys.length],{x:-.06,y:1.20,z:az,s:.30,ry:Math.PI/2});
  }

  // Station 2 (Main Hall North): Tall Alebrije Curing Wall Shelf (z=-83.6, x=68.2)
  const alebrijeShelf=new T.Group();alebrijeShelf.name='Alebrije curing shelves';alebrijeShelf.position.set(68.2,0,-83.6);alebrijeHome.add(alebrijeShelf);
  solid(box(alebrijeShelf,m.wood,0,1.1,0,4.8,2.1,.52),'alebrije wall shelf');
  for(const sy of [.56,1.18,1.76])box(alebrijeShelf,domestic.timber,0,sy,.04,4.7,.06,.48);
  // Figures cure on the two eye-level boards; the bottom board stays clear for crates and blanks.
  for(let r=0;r<2;r++)for(let k=0;k<6;k++){
    const sx=-1.85+k*.74,sy=1.28+r*.58;
    props.addOn(alebrijeShelf,alebrijeKeys[(r+k)%alebrijeKeys.length],{x:sx,y:sy,z:.06,s:.24,ry:(k%2?1:-1)*.5});
  }

  // Station 3 (Main Hall West): Papel Picado Chisel Press & Tissue Warehouse (x=63.7, z=-66.5)
  const papelBench=new T.Group();papelBench.name='Papel picado cutting station';papelBench.position.set(63.7,0,-66.5);alebrijeHome.add(papelBench);
  solid(box(papelBench,m.wood,0,.44,0,1.1,.88,6.2),'papel picado craft counter');
  box(papelBench,domestic.timber,0,.90,0,1.16,.05,6.3);
  // The sheets drying on the cutting table were eight coloured bricks. They are cut paper now: the
  // shared picado silhouette (a Shape with punched rows and a scalloped hem), laid flat on the counter
  // so light passes through the holes, in the four courtyard paper colours shared by cache.
  // Four sheets drying on the counter, laid out where a shopper sees the punched pattern from above.
  // They are the same silhouette in the same tin-white paper at four positions, so they are one
  // InstancedMesh: the quarter's detail lane sits at its pin and a mesh per sheet was four draws for
  // four copies of one buffer. Colour still varies per sheet — the batch tints per instance.
  {
    const sheetGeo=papelPicadoGeometry(.56,.46,2,3,11);
    const sheets=new T.InstancedMesh(sheetGeo,new T.MeshStandardMaterial({
      color:'#fbf4e6',roughness:.92,metalness:0,side:T.DoubleSide,name:'Drying cut-paper sheets',
    }),4);
    sheets.name='Cutting station drying sheets';
    const pose=new T.Object3D();
    const tints=[p.pink,p.paperTeal,p.orange,p.purple];
    for(let k=0;k<4;k++){
      pose.position.set(0,.928,-1.05+k*1.40);pose.rotation.set(-Math.PI/2,0,0);pose.scale.setScalar(1);
      pose.updateMatrix();sheets.setMatrixAt(k,pose.matrix);
      sheets.setColorAt(k,(tints[k] as T.MeshStandardMaterial).color.clone().lerp(new T.Color('#ffffff'),.25));
    }
    sheets.instanceMatrix.needsUpdate=true;sheets.castShadow=false;sheets.receiveShadow=false;
    papelBench.add(sheets);
  }
  // One finished sheet hangs over the bench edge, cord and all, at the near end where a shopper sees
  // the cut pattern against the light.
  createPapelPicadoBanner(papelBench,kit.painted('#e8b7c8'),{
    span:.56,drop:.46,rows:2,columns:3,seed:19,sag:.06,label:'Cutting station sample banner',
  }).position.set(.62,1.62,-2.45);
  box(papelBench,m.iron,.12,1.06,2.1,.38,.24,.32);cylinder(papelBench,m.iron,.12,1.24,2.1,.04,.20);

  // Colossal 3.2 m Flying Dragon-Owl Alebrije suspended in the double-height central atrium!
  const skyAlebrije=new T.Group();skyAlebrije.name='Atrium giant suspended alebrije';skyAlebrije.position.set(67.4,4.85,-69.0);living.add(skyAlebrije);
  cylinder(skyAlebrije,p.gold,0,1.25,0,.025,2.50);
  mesh(skyAlebrije,sphereGeo,p.paperTeal,0,0,0,.48,.38,.88);
  mesh(skyAlebrije,sphereGeo,p.pink,0,.38,.74,.32,.32,.36);
  for(const side of [-1,1]){
    const w1=box(skyAlebrije,p.orange,side*1.05,.18,0,1.45,.07,.78);w1.rotation.z=side*.24;
    const horn=cylinder(skyAlebrije,p.gold,side*.18,.68,.68,.045,.42);horn.rotation.z=-side*.35;
  }
  bakeColored(skyAlebrije);

  // Floor 2 Furnishings (y=3.60 m): Upper Sculpture Pedestals & Papel Picado Loft
  const a2Group=new T.Group();a2Group.name='Alebrije superstore upper gallery';a2Group.position.y=aFloor2Y;alebrijeHome.add(a2Group);
  for(let k=0;k<5;k++){
    const pz=-79.5+k*4.2;
    solid(box(a2Group,m.limestone,70.6,.48,pz,.72,.96,.72),'alebrije floor2 pedestal');
    const figure=propInstance(alebrijeKeys[k%alebrijeKeys.length]);
    figure.position.set(70.6,1.42,pz);figure.scale.setScalar(.34);figure.rotation.y=k%2?.6:-.6;a2Group.add(figure);
  }
  sign(a2Group,'GALERÍA ALTA DE ALEBRIJES · PISO 2',67.4,2.65,-83.95,4.6,.44,0);

  // Main central aisle runner & overhead papel picado strings
  box(alebrijeHome,p.teal,67.4,.037,-70.0,3.2,.014,22.0);
  box(alebrijeHome,p.gold,67.4,.040,-70.0,3.0,.008,21.8);
  for(const dz of [-78.0,-72.0,-64.0,-54.0,-49.0]){
    const xL=dz>-58.2?63.2:63.4,xR=dz>-58.2?68.2:71.4;
    line(alebrijeHome,m.iron,[v(xL,2.95,dz),v(xR,2.95,dz)],.010);
    for(let b=0;b<5;b++){
      const bx=xL+.6+b*((xR-xL-1.2)/4);
      mesh(alebrijeHome,paperGeo,paperMats[(b+Math.round(Math.abs(dz)))%4],bx,2.70,dz);
    }
  }
  buildPaintedPortrait(alebrijeHome,p,65.7,1.88,-46.96,1,.56,.72,Math.PI);
  buildPaintedPortrait(alebrijeHome,p,72.02,1.88,-78.0,3,.64,.82,-Math.PI/2);
  for(const [sx,sz] of [[62.78,-55.0],[68.62,-55.0],[62.78,-66.5],[72.02,-66.5],[62.78,-78.0],[72.02,-78.0]] as [number,number][]){
    buildSconce(alebrijeHome,sx,2.06,sz);
    buildSconce(alebrijeHome,sx,5.50,sz);
  }
  for(const [lx,ly,lz] of [
    [65.5,2.82,-51.1],[67.4,2.82,-61.0],[67.4,2.82,-76.0],[67.4,6.45,-69.0],[67.4,6.45,-79.0],[64.0,6.45,-66.0],[70.6,6.45,-66.0],
  ] as const)suspendShopLantern(alebrijeHome,lx,ly,lz,ly>4||lz>-58.2?aHallH-.07:3.46);
  alebrijeHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // SUPERSTORE 3 (North Wing, facing South): CASA DEL LAUDERO Y MÚSICA
  // Two-Storey Basilica Instrument Superstore (x=45.2..61.8, z=-83.2..-57.2)
  // Ground floor: 431.6 m² + Walkable 2nd-floor Mezzanine: 132.8 m² = 564.4 m², h = 7.2 m
  // =========================================================================
  const luthierHome=new T.Group();luthierHome.name='Casa del Laudero y Música';district.add(luthierHome);
  const lFloor=box(luthierHome,domestic.terracotta,53.5,-.045,-70.2,16.6,.15,26.0);lFloor.userData.floorHeight=0;
  facade(luthierHome,53.5,-57.2,16.6,superH,0,[
    {x:1.6,bottom:0,top:2.95,width:3.2,kind:'open'},
    {x:-4.4,bottom:1.05,top:2.45,width:1.4,kind:'window'},
    {x:5.6,bottom:1.05,top:2.45,width:1.4,kind:'window'},
    {x:-4.4,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:1.6,bottom:4.45,top:6.05,width:1.6,kind:'window'},
    {x:5.6,bottom:4.45,top:6.05,width:1.5,kind:'window'},
  ],'luthier superstore south facade',true,'full');
  facade(luthierHome,53.5,-83.2,16.6,superH,Math.PI,[
    {x:-4.2,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:4.2,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:-4.2,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:4.2,bottom:4.45,top:6.05,width:1.5,kind:'window'},
  ],'luthier superstore north wall');
  facade(luthierHome,45.2,-70.2,26.0,superH,-Math.PI/2,[
    {x:-8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:-8.0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:8.0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
  ],'luthier superstore west wall',true,'full');
  facade(luthierHome,61.8,-70.2,26.0,superH,Math.PI/2,[
    {x:-8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:8.0,bottom:1.1,top:2.5,width:1.4,kind:'window'},
    {x:-8.0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
    {x:8.0,bottom:4.45,top:6.05,width:1.5,kind:'window'},
  ],'luthier superstore east wall',true,'east');
  solid(box(luthierHome,domestic.plaster,53.5,superH,-70.2,16.6,.14,26.0),'luthier superstore ceiling');
  for(let vz=-82.0;vz<=-58.0;vz+=1.5)box(luthierHome,m.wood,53.5,7.00,vz,16.0,.18,.14);
  box(luthierHome,domestic.talavera,53.5,.95,-83.04,16.0,.20,.02);
  for(const x of [45.38,61.62]){
    box(luthierHome,domestic.talavera,x,.88,-70.2,.018,.31,25.55);
    box(luthierHome,m.wood,x,1.06,-70.2,.038,.06,25.55);
    for(const z of [-78.2,-70.2,-62.2]){
      box(luthierHome,domestic.timber,x,1.31,z,.16,.12,1.50);
      for(const edge of [-.62,.62])box(luthierHome,m.wood,x,1.98,z+edge,.055,1.22,.065);
    }
  }
  buildHomeRoof(luthierHome,p,53.5,-70.2,17.0,26.4,superH+.13,.88,'artisan-quarter');
  buildCupola(luthierHome,53.5,-70.0,superH+1.00,'Luthier superstore');
  dressStudioPortal(luthierHome,55.1,-57.2,0,3.2);
  sign(luthierHome,'GRAN CASA DEL LAUDERO Y MÚSICA\nInstrumentos · Taller · Super Tienda',55.1,3.92,-57.00,4.8,.58,0);

  // Walkable Floor 2 Acoustic Balcony Mezzanine (y=3.60 m, z=-83.2..-75.2) around stairwell (45.9..47.7, -82.0..-77.2)
  const lFloor2Y=3.60;
  for(const [name,fx0,fx1,fz0,fz1] of [
    ['luthier floor2 north rear landing',45.3,61.7,-83.1,-82.0],
    ['luthier floor2 east mezzanine',47.7,61.7,-82.0,-75.2],
    ['luthier floor2 sw mezzanine',45.3,47.7,-77.2,-75.2],
  ] as const){
    const slab=box(luthierHome,domestic.timber,(fx0+fx1)/2,lFloor2Y-.07,(fz0+fz1)/2,fx1-fx0,.14,fz1-fz0);
    slab.name=name;slab.userData.floorHeight=lFloor2Y;
  }
  buildBalustrade(luthierHome,45.4,61.6,-75.2,-75.2,lFloor2Y,'luthier mezzanine front');
  buildBalustrade(luthierHome,47.7,47.7,-81.5,-77.2,lFloor2Y,'luthier stairwell east');
  buildStaircase(luthierHome,45.9,47.7,-77.2,-82.0,lFloor2Y,'Luthier superstore');

  // Department 1: Checkout & Sheet Music Counter (CAJA, x=48.2, z=-61.0)
  const luthierCaja=new T.Group();luthierCaja.name='Luthier superstore checkout';luthierCaja.position.set(48.2,0,-61.0);luthierHome.add(luthierCaja);
  solid(box(luthierCaja,m.wood,0,.52,0,3.6,1.04,1.0),'luthier checkout counter');
  box(luthierCaja,domestic.talavera,0,1.06,0,3.72,.08,1.12);
  box(luthierCaja,p.dark,-.9,1.22,0,.44,.28,.38);
  for(let k=0;k<4;k++)box(luthierCaja,k%2?p.bread:p.dark,.2+k*.55,1.13,0,.42,.12,.68);
  sign(luthierHome,'CAJA Y PARTITURAS',48.2,2.55,-61.0,2.8,.36,0);
  buildVelvetQueue(
    luthierHome,
    [[47.0,-59.3],[48.5,-59.3],[50.0,-59.3],[51.5,-59.3],[52.8,-59.3]],
    [[[47.0,-59.3],[48.5,-59.3]],[[48.5,-59.3],[50.0,-59.3]],[[50.0,-59.3],[51.5,-59.3]],[[51.5,-59.3],[52.8,-59.3]]],
  );
  buildAtriumChandelier(luthierHome,53.5,5.55,-70.0,1.25);

  // Department 2: West Showroom Island — GUITARRAS Y VIHUELAS (x=49.5, z=-69.5, clear of central aisle x=51.7..55.3)
  const guitarIsland=new T.Group();guitarIsland.name='Guitars and vihuelas showroom island';guitarIsland.position.set(49.5,0,-69.5);luthierHome.add(guitarIsland);
  solid(box(guitarIsland,m.wood,0,.45,0,2.2,.90,6.2),'guitar showroom island');
  box(guitarIsland,domestic.timber,0,.92,0,2.3,.06,6.3);
  for(let g=0;g<6;g++){
    const gz=-2.5+g*1.0;
    mountInstrument(guitarIsland,p.bread,-.55,gz,1.05,-Math.PI/2);
    mountInstrument(guitarIsland,g%2?p.ochre:p.terra,.55,gz,.92,Math.PI/2);
  }
  departmentSign(guitarIsland,'GUITARRAS Y VIHUELAS',0,0,3.6,-Math.PI/2);

  // Department 3: East Showroom Island — MARIACHI Y CUERDAS (x=57.8, z=-69.5)
  const mariachiIsland=new T.Group();mariachiIsland.name='Mariachi and strings showroom island';mariachiIsland.position.set(57.8,0,-69.5);luthierHome.add(mariachiIsland);
  solid(box(mariachiIsland,m.wood,0,.45,0,2.2,.90,6.2),'mariachi showroom island');
  box(mariachiIsland,domestic.timber,0,.92,0,2.3,.06,6.3);
  for(let g=0;g<5;g++){
    const gz=-2.2+g*1.1;
    mountInstrument(mariachiIsland,g%2?p.terra:p.woodLight,-.55,gz,1.28,-Math.PI/2); // Guitarrones
    cylinder(mariachiIsland,p.gold,.55,1.18,gz,.035,.52); // Brass trumpets
    cylinder(mariachiIsland,p.gold,.55,1.42,gz,.11,.10);
  }
  departmentSign(mariachiIsland,'MARIACHI Y CUERDAS',0,0,3.6,Math.PI/2);

  // Station 1: Master Luthier Workbench & Tonewood Mill (x=46.5, z=-73.8)
  const luthierBench=new T.Group();luthierBench.name='Luthier workbench and molds';luthierBench.position.set(46.5,0,-73.8);luthierHome.add(luthierBench);
  solid(box(luthierBench,m.wood,0,.46,0,1.1,.92,3.4),'luthier guitar workbench');
  box(luthierBench,domestic.timber,0,.94,0,1.18,.05,3.48);
  ball(luthierBench,p.bread,0,.99,-.45,.18,.07,.22);ball(luthierBench,p.bread,0,.99,-.25,.15,.07,.17);
  for(const cz of [-.65,-.12])box(luthierBench,p.gold,.16,1.05,cz,.08,.14,.04);
  box(luthierBench,m.wood,-.08,.99,.45,.07,.045,.62);
  box(luthierBench,m.iron,.14,1.00,.82,.06,.07,.18);
  for(let ch=0;ch<4;ch++)cylinder(luthierBench,p.woodLight,-.24,1.00,.65+ch*.12,.016,.24).rotation.z=Math.PI/2;

  const woodRack=new T.Group();woodRack.name='Seasoned tonewood rack';woodRack.position.set(45.75,0,-65.5);luthierHome.add(woodRack);
  solid(box(woodRack,m.wood,0,.85,0,.52,1.70,2.6),'tonewood rack frame');
  for(let w=0;w<8;w++)box(woodRack,w%2?p.bread:p.woodLight,.05,.78,-1.0+w*.28,.03,1.5,.16);

  // Station 2: North Recital Stage, Wall Instrument Museum & Candlelit Music Ofrenda (x=54.5, z=-81.5)
  const luthierAltar=new T.Group();luthierAltar.name='Luthier family remembrance altar';luthierAltar.position.set(59.8,0,-79.6);luthierHome.add(luthierAltar);
  solid(box(luthierAltar,m.wood,0,.44,0,1.4,.88,3.2),'luthier family remembrance altar');
  box(luthierAltar,p.cloth,0,.90,0,1.48,.04,3.28);
  box(luthierAltar,m.wood,.30,1.16,0,.62,.48,2.4);box(luthierAltar,p.rose,.30,1.41,0,.68,.03,2.48);
  for(let k=0;k<7;k++)candle(luthierAltar,p,-.18,.94,-1.2+k*.40,.22+(k%2)*.06);
  for(let f=0;f<7;f++)bloom(luthierAltar,.30,1.46,-.9+f*.30,.11,f%2?p.orange:p.pink);
  for(const [gx,col,scale] of [[49.5,p.bread,1.0],[51.5,p.terra,1.3],[53.5,p.ochre,.95],[55.5,p.woodLight,1.1],[57.5,p.bread,1.05]] as const){
    buildGuitar(luthierHome,col,gx,1.42,-82.96,scale,0);
  }
  // A grounded recital platform uses the rear wall as its stage backdrop.
  const recitalDeck=solid(box(luthierHome,domestic.timber,55.4,.16,-80.35,4.9,.32,2.1),'luthier recital platform');
  recitalDeck.name='Laudero listening-stage platform';
  box(luthierHome,p.gold,55.4,.17,-79.28,4.86,.055,.03);
  for(const x of [53.1,57.7]){
    box(luthierHome,m.wood,x,1.94,-81.41,.14,3.30,.14);
    buildSconce(luthierHome,x,2.66,-81.23);
  }
  box(luthierHome,m.wood,55.4,3.58,-81.41,4.65,.18,.17);
  box(luthierHome,p.cloth,55.4,1.98,-81.52,4.38,3.28,.06);
  solid(cylinder(luthierHome,m.wood,54.8,.25,-77.5,.22,.50),'luthier acoustic stool');
  // A finished guitar turns slowly on a display turntable at the west end of the recital platform.
  const turntable=new T.Group();turntable.name='Luthier display turntable';turntable.position.set(53.75,.32,-80.2);living.add(turntable);
  cylinder(turntable,m.wood,0,.06,0,.34,.12);
  box(turntable,m.iron,0,.235,-.02,.04,.23,.04);
  bakeColored(buildGuitar(turntable,p.bread,0,.62,0,1.0,0));
  // Floor 2 Mezzanine Gallery (y=3.60 m): Listening Lounge Benches & Sheet Music Cabinets
  const l2Group=new T.Group();l2Group.name='Luthier superstore upper mezzanine';l2Group.position.y=lFloor2Y;luthierHome.add(l2Group);
  for(const lx of [50.5,56.5]){
    solid(box(l2Group,m.wood,lx,.24,-77.8,2.4,.48,.72),'luthier floor2 lounge bench');
    box(l2Group,p.rose,lx,.50,-77.8,2.46,.06,.76);
  }
  solid(box(l2Group,m.wood,53.5,1.05,-82.78,4.2,2.1,.48),'luthier floor2 sheet music rack');
  for(let k=0;k<6;k++)box(l2Group,k%2?p.cream:p.ochre,51.8+k*.68,1.12,-82.56,.38,.48,.12);
  sign(l2Group,'SALA DE ESCUCHA Y PARTITURAS · PISO 2',53.5,2.65,-82.95,4.6,.44,0);

  // Grand central avenue carpet & portraits
  box(luthierHome,p.rose,53.5,.037,-69.8,3.2,.014,21.0);
  for(const x of [51.98,55.02])box(luthierHome,p.gold,x,.047,-69.8,.048,.007,20.8);
  buildPaintedPortrait(luthierHome,p,61.62,1.92,-64.5,6,.64,.82,-Math.PI/2);
  buildPaintedPortrait(luthierHome,p,45.36,1.92,-63.0,7,.64,.82,Math.PI/2);
  for(const [sx,sz] of [[45.38,-60.0],[45.38,-69.5],[45.38,-79.0],[61.62,-60.0],[61.62,-69.5],[61.62,-79.0]] as [number,number][]){
    buildSconce(luthierHome,sx,2.06,sz);
    buildSconce(luthierHome,sx,5.50,sz);
  }
  for(const [lx,ly,lz] of [
    [53.5,2.92,-60.5],[53.5,2.92,-69.5],[53.5,2.92,-76.5],[48.2,2.82,-61.0],[59.8,2.72,-79.6],
    [53.5,6.45,-63.0],[53.5,6.45,-70.0],[53.5,6.45,-79.5],[49.5,6.45,-79.5],[57.5,6.45,-79.5],
  ] as const)suspendShopLantern(luthierHome,lx,ly,lz,ly>4||lz>-75.2?superH-.07:3.46);
  luthierHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // COURTYARD MARKET: three open-air stalls, each with its own goods, awning
  // and keeper. They line the west edge and the south side of the fountain
  // plaza, clear of the guided route, the serenata trio and every shop doorway.
  // =========================================================================
  const breadStall=marketStall(district,{name:'Pan de muerto y chocolate stall',title:'PAN DE MUERTO · CHOCOLATE',x:48.9,z:-50.0,angle:Math.PI/2,awning:[p.rose,p.cream],wood:m.wood,woodLight:p.woodLight,cloth:p.cloth});
  const skullStall=marketStall(district,{name:'Calaveras de azúcar stall',title:'CALAVERAS DE AZÚCAR',x:48.9,z:-54.7,angle:Math.PI/2,awning:[p.purple,p.pink],wood:m.wood,woodLight:p.woodLight,cloth:p.cloth});
  const potteryStall=marketStall(district,{name:'Barro y talavera stall',title:'BARRO Y TALAVERA',x:59.6,z:-55.6,angle:0,awning:[p.teal,p.ochre],wood:m.wood,woodLight:p.woodLight,cloth:p.cloth});
  // Pan de muerto: a basket on the counter, loaves on both shelves, and a clay pot of chocolate.
  cylinder(breadStall,p.woodLight,-.72,1.085,.42,.27,.12);
  cylinder(breadStall,p.cloth,-.72,1.15,.42,.24,.012);
  const breadSpots:{x:number;y:number;z:number;s:number;ry:number}[]=[{x:-.05,y:1.025,z:.46,s:.13,ry:.4},{x:.32,y:1.025,z:.36,s:.12,ry:1.3}];
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;breadSpots.push({x:-.72+Math.cos(a)*.12,y:1.155,z:.42+Math.sin(a)*.12,s:.10,ry:a});}
  for(const sx of [-.9,-.3,.3,.9])breadSpots.push({x:sx,y:1.275,z:-.65,s:.13,ry:sx});
  for(const sx of [-.6,0,.6])breadSpots.push({x:sx,y:1.725,z:-.65,s:.12,ry:sx*2});
  panDeMuertoBatch(breadStall,breadSpots,'Pan de muerto stall loaves',district);
  cylinder(breadStall,p.terra,.86,1.135,.42,.13,.22);
  cylinder(breadStall,p.gold,.86,1.26,.42,.11,.03);
  cylinder(breadStall,p.paperTeal,.55,1.085,.55,.05,.12);
  // Sugar skulls on three stepped tiers, with a large one on the top shelf.
  const stallSkullsA:{x:number;y:number;z:number;s:number;ry:number}[]=[{x:0,y:1.725,z:-.65,s:.30,ry:0}],stallSkullsB:{x:number;y:number;z:number;s:number;ry:number}[]=[];
  ([[.59,.13],[.42,.26],[.25,.39]] as const).forEach(([z,h],tier)=>{
    box(skullStall,p.woodLight,0,1.025+h/2,z,2.3,h,.15);
    for(let i=0;i<4;i++)(tier===1?stallSkullsB:stallSkullsA).push({x:-.9+i*.6,y:1.025+h,z,s:.15,ry:i%2?-.3:.3});
  });
  sugarSkulls(skullStall,stallSkullsA,0,'Calaveras stall sugar skulls',district);sugarSkulls(skullStall,stallSkullsB,1,'Calaveras stall sugar skulls',district);
  // Barro y talavera: painted vessels on the counter, plates and vases on the shelves.
  for(const [px,pr] of [[-.95,.13],[-.5,.10],[0,.15],[.52,.11],[.98,.13]] as const)pot(potteryStall,px,1.025,.42,pr,false);
  for(let i=0;i<5;i++){
    const px=-.9+i*.45;
    cylinder(potteryStall,[p.paperTeal,p.ochre,p.terra,p.gold,p.pink][i],px,1.515,-.70,.22,.03).rotation.x=Math.PI/2;
    cylinder(potteryStall,p.cream,px,1.515,-.68,.14,.032).rotation.x=Math.PI/2;
  }
  for(const [px,mat] of [[-.7,p.terra],[0,p.paperTeal],[.7,p.ochre]] as const){ball(potteryStall,mat,px,1.895,-.65,.12,.17,.12);cylinder(potteryStall,mat,px,2.08,-.65,.05,.12);}
  box(potteryStall,domestic.talavera,0,.74,.70,2.2,.34,.012);
  // Detail lane: the courtyard stalls are dressed as a real market. Fruit pyramids,
  // pan de muerto trays, candle boards, a plate stack, clay jars on the ground and
  // hanging paper price labels - all instanced, all static.
  dressArtisanStalls(props,{bread:breadStall,skull:skullStall,pottery:potteryStall});
  // The three in-shop checkout counters carry the same goods, so the superstores
  // trade as well as display.
  dressShopCounter(props,counter,1.10,2.60,'pottery');
  dressShopCounter(props,alebrijeCounter,1.10,1.10,'alebrije');
  dressShopCounter(props,luthierCaja,1.10,3.60,'luthier');
  // Nothing may stand in a shopper's way: the tills keep their local goods only.
  // Marigold swags along the three shop awnings, and a petal path from the arch to the fountain.
  const swagSpots:[number,number,number,number][]=[];
  for(const {group,width} of portals){
    group.updateWorldMatrix(true,false);
    for(let i=0;i<9;i++){const t=i/8,at=group.localToWorld(v(-(width/2+.5)+t*(width+1),3.21-Math.sin(t*Math.PI)*.15,1.14));swagSpots.push([at.x,at.y,at.z,.12]);}
  }
  marigolds(district,[p.orange],swagSpots,'Shop awning marigold swags',29,district);
  petalCarpet(district,p.orange,420,(rng)=>{const t=rng(),w=(rng()+rng()-1)*.5;return [50.2+t*3.8+w*.9,.034,-41.5-t*6.3+w*.3];},41);
  // Small moving details: chocolate steam, monarchs over the fountain marigolds, water in the fountain.
  breadStall.updateWorldMatrix(true,false);
  const steamAt=breadStall.localToWorld(v(.86,1.30,.42));
  const chocolateSteam=risingSteam(living,'Chocolate stall steam',steamAt.x,steamAt.y,steamAt.z,12,'#ffe2b0',1.1,.12);
  const courtyardButterflies=butterflies(living,'Artisan courtyard monarch butterflies',10,[{x:55.5,y:1.15,z:-50.6,r:2.1,h:.45},{x:49.7,y:1.5,z:-50.2,r:.7,h:.3},{x:49.7,y:1.6,z:-54.6,r:.7,h:.3}],.095);
  const rippleGeo=new T.RingGeometry(.30,.36,20);rippleGeo.rotateX(-Math.PI/2);
  const fountainRipples=new T.InstancedMesh(rippleGeo,new T.MeshBasicMaterial({color:'#bdeeff',transparent:true,opacity:.45,depthWrite:false}),2);
  fountainRipples.name='Artisan fountain water ripples';fountainRipples.frustumCulled=false;living.add(fountainRipples);
  const dropCount=20,dropPos=new Float32Array(dropCount*3),dropGeo=new T.BufferGeometry();
  dropGeo.setAttribute('position',new T.BufferAttribute(dropPos,3).setUsage(T.DynamicDrawUsage));
  const fountainSplash=new T.Points(dropGeo,new T.PointsMaterial({color:'#d8f6ff',size:.07,transparent:true,opacity:.78,depthWrite:false}));
  fountainSplash.name='Artisan fountain droplets';fountainSplash.frustumCulled=false;living.add(fountainSplash);
  const fxDummy=new T.Object3D();
  const poseFountain=(time:number)=>{
    for(let i=0;i<2;i++){
      const s=1+((time*.48+i*.5)%1)*1.5;
      fxDummy.position.set(55.5,.462,-50.6);fxDummy.rotation.set(0,0,0);fxDummy.scale.set(s,1,s);fxDummy.updateMatrix();
      fountainRipples.setMatrixAt(i,fxDummy.matrix);
    }
    fountainRipples.instanceMatrix.needsUpdate=true;
    for(let i=0;i<dropCount;i++){
      const ph=((i/dropCount)+time*1.15)%1,a=(i%8)*Math.PI/4+Math.sin(i*1.9)*.18,rad=.46+ph*.16;
      dropPos[i*3]=55.5+Math.cos(a)*rad;dropPos[i*3+1]=1.25-ph*ph*.78;dropPos[i*3+2]=-50.6+Math.sin(a)*rad;
    }
    dropGeo.attributes.position.needsUpdate=true;
  };
  poseFountain(0);

  // =========================================================================
  // ARTISANS, CASHIERS, MUSICIANS & SUPERSTORE SHOPPERS (Ground + Floor 2!)
  // =========================================================================
  const actors:{rig:ReturnType<ResidentFactory>;role:'potter'|'painter'|'luthier'|'musician'|'child'|'decorator'|'shopkeeper'|'visitor'|'queued'|'vendor';phase:number;baseY:number;baseRot:number;queueFront?:boolean}[]=[];
  const personalSpaces:{minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string}[]=[];
  function addArtisan(x:number,z:number,angle:number,color:T.Material,variant:number,role:'potter'|'painter'|'luthier'|'musician'|'child'|'decorator'|'shopkeeper'|'visitor'|'queued'|'vendor',y=.02,seated=false,queueFront=false){
    const rig=makeResident(color,variant,role==='child');
    rig.group.name=`Artisan quarter ${role}`;
    // Queue customers share the standard body rig and keep their held goods separate.
    if(role==='queued')rememberResidentParts(rig.group,[rig.torso,...rig.arms,...rig.elbows,...rig.legs,...rig.knees]);
    rig.group.position.set(x,seated?-.32:y,z);rig.group.rotation.y=angle;living.add(rig.group);
    if(seated){rig.legs.forEach(l=>l.rotation.x=-1.45);rig.knees.forEach(k=>k.rotation.x=1.45);}
    actors.push({rig,role,phase:variant*1.6,baseY:rig.group.position.y,baseRot:angle,queueFront});
    const r=.26,h=role==='child'?1.2:1.65;
    personalSpaces.push({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+h,name:`artisan ${role==='queued'?'visitor':role}`});
    return rig;
  }

  // Taller de Alfarería y Velas (Ground + Floor 2, preserving exact kiln/decorator/shopkeeper poses!)
  addArtisan(58.4,-41.55,0,p.terra,51,'potter',.02,true);
  addArtisan(62.95,-41.15,.35,p.ochre,52,'child');
  const decorator=addArtisan(66.6,-42.35,0,p.paperTeal,61,'decorator');
  decorator.group.name='Pottery workshop decorator';
  const shopkeeper=addArtisan(65.2,-42.55,Math.PI,p.purple,62,'shopkeeper');
  shopkeeper.group.name='Pottery workshop shopkeeper';
  const visitor=addArtisan(66.2,-39.75,-Math.PI/2,p.rose,63,'visitor');
  visitor.group.name='Visitor examining the finished ware';
  const youngVisitor=addArtisan(63.6,-43.3,Math.PI*.85,p.yellow,64,'child');
  youngVisitor.group.name='Young visitor at the pottery counter';
  addArtisan(57.4,-39.1,0,p.teal,71,'visitor');
  // Pottery Checkout Line (6 eager buyers queued with pots & beeswax candles!)
  for(const [idx,[px,pz,ang,col,itemKind]] of ([
    [62.6,-43.0,Math.PI*.72,p.paperTeal,'pot'],
    [61.9,-42.2,Math.PI*.92,p.rose,'candle'],
    [61.9,-41.3,Math.PI,p.ochre,'pot'],
    [61.9,-40.4,Math.PI,p.purple,'candle'],
    [61.9,-39.5,Math.PI,p.teal,'pot'],
    [61.9,-38.6,Math.PI,p.cream,'candle'],
  ] as [number,number,number,T.Material,'pot'|'candle'][]).entries()){
    const buyer=addArtisan(px,pz,ang,col,91+idx,'queued',.02,false,idx===0);
    if(itemKind==='pot')pot(buyer.torso,0,.92,.24,.09,false);
    else candle(buyer.torso,p,0,.92,.22,.22);
  }
  // Pottery courtyard storefront line outside the grand doorway
  for(const [idx,[px,pz,ang,col]] of ([
    [58.8,-45.3,Math.PI*.88,p.orange],
    [58.3,-46.2,Math.PI*.94,p.teal],
    [57.8,-47.1,Math.PI*.96,p.pink],
  ] as [number,number,number,T.Material][]).entries())addArtisan(px,pz,ang,col,97+idx,'queued');
  // Pottery Floor 2 shoppers & candle clerk
  addArtisan(65.0,-40.6,Math.PI/2,p.ochre,72,'visitor',pFloor2Y+.02);
  addArtisan(60.5,-38.8,0,p.rose,73,'visitor',pFloor2Y+.02);
  addArtisan(58.2,-42.5,-Math.PI/2,p.paperTeal,74,'child',pFloor2Y+.02);
  addArtisan(64.8,-42.4,Math.PI/2,p.teal,100,'visitor',pFloor2Y+.02);
  addArtisan(62.2,-38.2,0,p.purple,101,'visitor',pFloor2Y+.02);

  // Casa de Alebrijes y Papel Picado (Ground + Floor 2)
  addArtisan(69.8,-66.0,Math.PI/2,p.paperTeal,53,'painter');
  addArtisan(64.8,-66.5,-Math.PI/2,p.pink,54,'painter');
  addArtisan(68.5,-51.4,-Math.PI/2,p.purple,75,'visitor'); // Checkout cashier 1
  addArtisan(68.5,-53.6,-Math.PI/2,p.rose,102,'visitor'); // Checkout cashier 2
  // Alebrije Superstore Checkout Line (7 buyers lined along the stanchion lane carrying boxes!)
  for(const [idx,[ax,az,ang,col]] of ([
    [65.4,-50.6,Math.PI*.48,p.ochre],
    [65.4,-51.45,Math.PI*.48,p.teal],
    [65.4,-52.3,Math.PI*.48,p.pink],
    [65.4,-53.15,Math.PI*.48,p.purple],
    [65.4,-54.0,Math.PI*.48,p.cream],
    [65.4,-54.85,Math.PI*.48,p.orange],
    [65.4,-55.7,Math.PI*.48,p.paperTeal],
  ] as [number,number,number,T.Material][]).entries()){
    const buyer=addArtisan(ax,az,ang,col,103+idx,'queued',.02,false,idx===0);
    box(buyer.torso,[p.pink,p.paperTeal,p.orange,p.purple][idx%4],0,.96,.23,.24,.18,.22);
  }
  // Courtyard storefront shoppers admiring the Alebrije marquee
  for(const [idx,[ax,az,ang,col]] of ([
    [61.3,-48.6,-Math.PI*.65,p.teal],
    [61.1,-47.7,-Math.PI*.58,p.rose],
    [60.9,-46.8,-Math.PI*.55,p.ochre],
  ] as [number,number,number,T.Material][]).entries())addArtisan(ax,az,ang,col,110+idx,'queued');
  addArtisan(67.4,-74.5,0,p.rose,78,'visitor'); // Main hall browser
  addArtisan(69.4,-71.5,Math.PI/2,p.ochre,113,'visitor');
  addArtisan(65.4,-70.0,-Math.PI/2,p.paperTeal,114,'visitor');
  // Alebrije Floor 2 gallery visitors
  addArtisan(69.8,-70.0,-Math.PI/2,p.teal,79,'visitor',aFloor2Y+.02);
  addArtisan(64.5,-66.0,Math.PI/2,p.pink,80,'visitor',aFloor2Y+.02);
  addArtisan(70.0,-76.5,-Math.PI/2,p.ochre,115,'visitor',aFloor2Y+.02);

  // Casa del Laudero y Música (Ground + Floor 2 Mezzanine)
  addArtisan(47.4,-73.8,-Math.PI/2,p.teal,55,'luthier');
  addArtisan(47.0,-65.5,-Math.PI/2,p.ochre,81,'luthier');
  const homeMusician=addArtisan(56.6,-79.91,-Math.PI*.15,p.rose,56,'musician',.32);
  addArtisan(48.0,-62.2,0,p.purple,82,'visitor'); // Checkout cashier 1
  addArtisan(49.5,-62.2,0,p.teal,116,'visitor'); // Checkout cashier 2
  // Luthier Superstore Checkout Line (7 music buyers queued with guitars & sheet music!)
  for(const [idx,[lx,lz,ang,col,hasGuitar]] of ([
    [47.3,-60.1,Math.PI,p.cream,true],
    [48.2,-60.1,-Math.PI*.75,p.rose,false],
    [49.1,-60.1,-Math.PI*.55,p.ochre,true],
    [50.0,-60.1,-Math.PI*.5,p.paperTeal,false],
    [50.9,-60.1,-Math.PI*.5,p.purple,true],
    [51.8,-60.1,-Math.PI*.5,p.teal,false],
    [52.7,-60.1,-Math.PI*.5,p.orange,true],
  ] as [number,number,number,T.Material,boolean][]).entries()){
    const buyer=addArtisan(lx,lz,ang,col,117+idx,'queued',.02,false,idx===0);
    if(hasGuitar)buildGuitar(buyer.torso,p.bread,0,.95,.22,.58,0);
    else box(buyer.torso,p.cream,0,.96,.22,.26,.30,.04);
  }
  // Courtyard storefront shoppers outside Casa del Laudero
  for(const [idx,[lx,lz,ang,col]] of ([
    [52.4,-55.8,Math.PI*.82,p.paperTeal],
    [51.5,-55.6,Math.PI*.75,p.rose],
    [50.6,-55.4,Math.PI*.70,p.cream],
  ] as [number,number,number,T.Material][]).entries())addArtisan(lx,lz,ang,col,124+idx,'queued');
  addArtisan(51.4,-69.5,-Math.PI/2,p.paperTeal,84,'visitor'); // Guitar aisle shopper
  addArtisan(55.8,-69.5,Math.PI/2,p.ochre,85,'visitor'); // Mariachi aisle shopper
  addArtisan(52.2,-73.2,-Math.PI/2,p.cream,127,'visitor');
  // Luthier Floor 2 mezzanine visitors
  addArtisan(52.0,-76.4,0,p.rose,86,'visitor',lFloor2Y+.02);
  addArtisan(56.0,-76.4,0,p.teal,87,'visitor',lFloor2Y+.02);
  addArtisan(54.0,-79.2,0,p.ochre,128,'visitor',lFloor2Y+.02);

  const hGuitar=new T.Group();hGuitar.position.set(.03,1.02,.22);hGuitar.rotation.z=.45;homeMusician.torso.add(hGuitar);
  ball(hGuitar,p.bread,0,0,0,.17,.20,.06);box(hGuitar,m.wood,.22,.14,0,.40,.04,.03);
  homeMusician.arms[0].rotation.x=-.85;homeMusician.elbows[0].rotation.x=-.95;

  // Courtyard Serenata Trio at west side of fountain plaza (x = 51.0, z = -49.2)
  const plazaViolinist=addArtisan(50.9,-48.4,Math.PI*.42,p.cream,57,'musician');
  ball(plazaViolinist.torso,p.woodLight,-.12,1.25,.24,.09,.12,.04);
  const plazaGuitarist=addArtisan(50.7,-49.9,Math.PI*.55,p.ochre,58,'musician');
  ball(plazaGuitarist.torso,p.bread,.03,1.02,.23,.18,.21,.06);
  const plazaSinger=addArtisan(51.4,-49.15,Math.PI*.5,p.rose,59,'musician');
  box(plazaSinger.torso,p.gold,0,1.02,0,.34,.06,.22);

  // The three stall keepers stand behind their counters, facing the plaza.
  addArtisan(48.78,-50.0,Math.PI/2,p.cream,130,'vendor');
  addArtisan(48.78,-54.7,Math.PI/2,p.purple,131,'vendor');
  addArtisan(59.6,-55.72,0,p.teal,132,'vendor');
  // Courtyard children & plaza shoppers
  addArtisan(53.2,-49.8,.8,p.pink,60,'child');
  addArtisan(53.9,-52.2,-1.1,p.paperTeal,61,'child');
  addArtisan(57.6,-48.2,-2.2,p.ochre,62,'child');
  addArtisan(52.4,-47.8,-Math.PI*.35,p.teal,63,'visitor');
  addArtisan(52.2,-50.6,-Math.PI*.62,p.rose,64,'visitor');
  addArtisan(58.8,-50.2,Math.PI*.75,p.cream,65,'visitor');
  addArtisan(60.2,-46.8,Math.PI*.15,p.paperTeal,66,'visitor');

  // Per-district facade ornament: courtyard-facing balconies with real railings and
  // garlands, hanging merchant banners, window altars with tiny ofrendas, painted
  // wall notices and civic plaques. Only the open-air walls are dressed, so no
  // ornament can intrude on a sales floor or a queue.
  dressDistrict(props,'artisan',frontages,[
    // Two paper-and-cotton strands over the courtyard's open lanes, both above head height.
    {x:55.6,y:5.05,z:-49.25,ry:0,width:11.0},
    {x:57.0,y:5.25,z:-43.4,ry:0,width:9.0},
  ]);
  // Fold the builder's per-flower meshes into instanced blooms, leaves and stems.
  slimFlowers(district,p,[m.leaf,p.leaf],[m.leaf,m.wood]);
  // Flush once, last: one InstancedMesh per prop template for the whole district.
  finishGoods(props);

  const center=v(58,1.5,-60.0);
  return {
    personalSpaces,
    update(time:number,motion:boolean,camera:T.Vector3){
      if(!motion||camera.distanceToSquared(center)>95*95)return;
      wheelHead.rotation.y=time*2.8;
      swayBanners(time);poseFountain(time);chocolateSteam.pose(time);courtyardButterflies.pose(time);
      skyAlebrije.rotation.y=Math.sin(time*.22)*.30;
      turntable.rotation.y=time*.5;
      for(const a of actors){
        const t=time*2.2+a.phase;
        if(a.role==='child'){
          a.rig.group.position.y=a.baseY+Math.max(0,Math.sin(t*1.4))*.065;
          a.rig.group.rotation.y=a.baseRot+Math.sin(t*.55)*.38;
          a.rig.arms[0].rotation.x=-.35+Math.sin(t*1.4)*.32;
          a.rig.arms[1].rotation.x=-.35-Math.sin(t*1.4)*.32;
        }else if(a.role==='musician'){
          a.rig.torso.rotation.z=Math.sin(t*.7)*.045;
          a.rig.head.rotation.y=Math.sin(t*.6)*.14;
          a.rig.elbows[0].rotation.x=-.88+Math.sin(t*2.1)*.18;
        }else if(a.role==='potter'){
          a.rig.torso.rotation.x=.14+Math.sin(t*.6)*.03;
          a.rig.head.rotation.x=.22;a.rig.head.rotation.y=Math.sin(t*.4)*.08;
          a.rig.arms[0].rotation.x=-.78;a.rig.arms[1].rotation.x=-.78;
          a.rig.elbows[0].rotation.x=-.65+Math.sin(t*2.2)*.06;a.rig.elbows[1].rotation.x=-.65-Math.sin(t*2.2)*.06;
          a.rig.legs[1].rotation.x=-1.45+Math.sin(time*5.6)*.14;
        }else if(a.role==='decorator'){
          const stroke=Math.sin(t*1.15);
          a.rig.torso.rotation.x=.48+stroke*.018;
          a.rig.torso.rotation.z=.12;
          a.rig.head.rotation.x=.34;a.rig.head.rotation.y=Math.sin(t*.29)*.06;
          a.rig.arms[1].rotation.x=.14+stroke*.045;
          a.rig.arms[1].rotation.z=-.32;
          a.rig.elbows[1].rotation.x=-1.15+Math.sin(t*1.15+.7)*.055;
          a.rig.arms[0].rotation.x=-.45+Math.sin(t*.31)*.02;
          a.rig.arms[0].rotation.z=.41;
          a.rig.elbows[0].rotation.x=.03;
        }else if(a.role==='shopkeeper'){
          const reach=Math.max(0,Math.sin(t*.42));
          a.rig.torso.rotation.x=reach*.05;
          a.rig.torso.rotation.z=Math.sin(t*.3)*.03;
          a.rig.head.rotation.x=reach*.10;
          a.rig.head.rotation.y=Math.max(0,Math.sin(t*.25))*.35;
          a.rig.arms[0].rotation.x=-.94;a.rig.arms[0].rotation.z=0;a.rig.elbows[0].rotation.x=-.63;
          a.rig.arms[1].rotation.x=-.95-reach*.35;a.rig.arms[1].rotation.z=0;
          a.rig.elbows[1].rotation.x=-.61-reach*.94;
        }else if(a.role==='vendor'){
          // Stall keepers: one hand on the counter, the other offering goods across it.
          const offer=Math.max(0,Math.sin(t*.5));
          a.rig.torso.rotation.x=.10+offer*.05;
          a.rig.head.rotation.y=Math.sin(t*.4)*.22;
          a.rig.arms[0].rotation.x=-.70-offer*.30;a.rig.elbows[0].rotation.x=-.75;
          a.rig.arms[1].rotation.x=-.62+Math.sin(t*.8)*.10;a.rig.elbows[1].rotation.x=-.80;
        }else if(a.role==='queued'){
          const shift=Math.sin(t*.48),glance=Math.sin(t*.36+.8);
          a.rig.group.rotation.y=a.baseRot+shift*.06;
          a.rig.torso.rotation.z=shift*.028;
          a.rig.head.rotation.y=glance*.24;
          a.rig.head.rotation.x=Math.sin(t*.55)*.05;
          if(a.queueFront){
            const offer=Math.max(0,Math.sin(t*.5));
            a.rig.arms[0].rotation.x=-.78-offer*.22;a.rig.elbows[0].rotation.x=-.62;
            a.rig.arms[1].rotation.x=-.74-offer*.28;a.rig.elbows[1].rotation.x=-.58-offer*.24;
          }else{
            a.rig.arms[0].rotation.x=-.76+Math.sin(t*.7)*.07;a.rig.elbows[0].rotation.x=-.55;
            a.rig.arms[1].rotation.x=-.72+Math.cos(t*.65)*.07;a.rig.elbows[1].rotation.x=-.52;
          }
        }else{
          a.rig.torso.rotation.x=.12+Math.sin(t*.6)*.035;
          a.rig.head.rotation.y=Math.sin(t*.5)*.14;
          a.rig.arms[0].rotation.x=-.72+Math.sin(t)*.14;
          a.rig.arms[1].rotation.x=-.68+Math.cos(t)*.14;
        }
      }
    }
  };
}
