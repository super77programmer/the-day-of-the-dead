import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {arch,ball,box,candle,cylinder,line,mesh,person,sign} from './objects';
import {createTownBuilder} from './town-houses';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPaintedPortrait} from './portraits';
import {buildHomeRoof} from './entrance-home';

type ResidentFactory=(color:T.Material,variant:number,child?:boolean)=>{group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};

/**
 * Barrio de los Artesanos (NE Quarter, x=49..69, z=-64..-37.5):
 * Connects seamlessly from Lantern Market's east lane (z=-41.8..-37.5) and adds
 * three richly furnished enterable artisan homes, a courtyard serenata ensemble,
 * children playing around a Talavera fountain, and handmade folk-art workshops.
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
  const height=3.45;

  // Flush courtyard cobblestone slab (top at y = +0.02, seamlessly matching Lantern Market)
  box(district,p.floor,59.1,-.12,-50.75,20.2,.28,26.5);
  // Decorative terracotta walkway runner bridging Lantern Market east lane (x=48.5..55.5, z=-39.7)
  box(district,p.terra,52.2,.028,-39.7,7.4,.016,3.4);
  box(district,p.cream,55.5,.030,-48.2,2.2,.016,14.2);

  // Welcoming stone entrance archway at x=49.5, z=-39.7 opening from Lantern Market
  arch(district,p,49.5,0,-39.7,3.8,3.6,Math.PI/2);
  for(let i=0;i<=12;i++){const a=i/12*Math.PI;bloom(district,49.5,2.75+Math.sin(a)*.85,-39.7+Math.cos(a)*1.9,.11,i%2?p.orange:p.pink);}
  sign(district,'BARRIO DE LOS ARTESANOS\nTalleres Abiertos',49.65,3.55,-39.7,2.4,.42,-Math.PI/2);

  // Central Courtyard Talavera Fountain at (55.5, 0, -50.6)
  const fountain=new T.Group();fountain.name='Artisan courtyard Talavera fountain';fountain.position.set(55.5,0,-50.6);district.add(fountain);
  solid(cylinder(fountain,m.limestone,0,.22,0,1.45,.42),'artisan fountain basin');
  box(fountain,domestic.talavera,0,.24,0,2.38,.36,2.38);
  cylinder(fountain,p.water,0,.44,0,1.18,.03);
  cylinder(fountain,m.limestone,0,.78,0,.19,.68);
  cylinder(fountain,p.terra,0,1.16,0,.58,.14);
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
  const bannerFlags:{mesh:T.Mesh;baseRotZ:number;phase:number}[]=[];
  for(const [row,x1,z1,x2,z2,h] of [[0,50.5,-44.2,61.8,-53.5,5.1],[1,50.5,-55.5,61.8,-45.2,5.3]] as const){
    const dx=x2-x1,dz=z2-z1;
    const pt=(t:number)=>v(x1+dx*t,h-Math.sin(t*Math.PI)*.65,z1+dz*t);
    line(district,p.iron,[pt(0),pt(.25),pt(.5),pt(.75),pt(1)],.012);
    for(let i=0;i<11;i++){
      const t=(i+.5)/11,q=pt(t);
      if(i%3===1)lantern(district,q.x,q.y-.24,q.z);
      else{
        const f=mesh(living,paperGeo,paperMats[(i+row)%4],q.x,q.y-.32,q.z);
        f.rotation.y=-Math.atan2(dz,dx);bannerFlags.push({mesh:f,baseRotZ:0,phase:i*.7+row});
      }
    }
  }

  // =========================================================================
  // Shared Workshop Portal Helper: flush limestone welcome step, carved jambs,
  // folded open colonial double doors (well outside entry lanes), & sconce lanterns.
  // =========================================================================
  function dressStudioPortal(parent:T.Group,x:number,z:number,angle:number,openWidth:number){
    const portal=new T.Group();portal.position.set(x,0,z);portal.rotation.y=angle;parent.add(portal);
    const threshold=box(portal,m.limestone,0,.014,0,openWidth+.36,.030,.58);threshold.userData.floorHeight=0;
    for(const side of [-1,1]){
      const doorX=side*(openWidth/2+.02);
      const leaf=new T.Group();leaf.position.set(doorX,.02,-.12);leaf.rotation.y=side*1.44;portal.add(leaf);
      const leafW=Math.min(.95,openWidth*.42);
      box(leaf,m.wood,-side*(leafW*.5),1.36,0,leafW,2.68,.075);
      for(const yy of [.68,1.98])box(leaf,p.wood,-side*(leafW*.5),yy,.045,leafW*.68,.84,.025);
      for(const yy of [.36,1.35,2.35])box(leaf,m.iron,0,yy,.045,.07,.08,.025);
      lantern(portal,side*(openWidth/2+.42),2.45,.20);
    }
    box(portal,m.wood,0,2.82,0,openWidth+.36,.13,.34);
  }

  // =========================================================================
  // HOME 1 (South Wing, facing North): TALLER DE ALFARERÍA Y VELAS (x=57.2..64.8, z=-44.4..-38.2)
  // =========================================================================
  const potteryHome=new T.Group();potteryHome.name='Taller de Alfarería y Velas';district.add(potteryHome);
  const pFloor=box(potteryHome,domestic.terracotta,61.0,-.045,-41.3,7.6,.15,6.2);pFloor.userData.floorHeight=0;
  frontage(potteryHome,61.0,-44.4,7.6,height,Math.PI,[
    {x:.6,bottom:0,top:2.85,width:2.4,kind:'open'},
    {x:-2.1,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:2.7,bottom:1.05,top:2.45,width:1.0,kind:'window'},
  ],'pottery studio north facade');
  frontage(potteryHome,61.0,-38.2,7.6,height,0,[
    {x:-1.8,bottom:1.1,top:2.45,width:1.1,kind:'window'},
    {x:1.8,bottom:1.1,top:2.45,width:1.1,kind:'window'},
  ],'pottery studio south wall');
  frontage(potteryHome,57.2,-41.3,6.2,height,-Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'pottery studio west wall');
  frontage(potteryHome,64.8,-41.3,6.2,height,Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'pottery studio east wall');
  solid(box(potteryHome,domestic.plaster,61.0,3.45,-41.3,7.6,.14,6.2),'pottery studio ceiling');
  for(let vx=57.7;vx<=64.3;vx+=.95)box(potteryHome,m.wood,vx,3.28,-41.3,.10,.16,5.8);
  box(potteryHome,domestic.talavera,61.0,.95,-38.35,7.2,.20,.02);
  buildHomeRoof(potteryHome,p,61.0,-41.3,8.0,6.6,3.58,.62,'artisan-quarter');
  dressStudioPortal(potteryHome,60.4,-44.4,Math.PI,2.4);
  sign(potteryHome,'TALLER DE ALFARERÍA Y VELAS',60.4,3.18,-44.62,2.6,.36,Math.PI);

  // Authentic open-frame Mexican potter's kick-wheel (clear knee/leg space beneath the throwing table!)
  const wheel=new T.Group();wheel.name='Open-frame potter kick-wheel';wheel.position.set(58.4,0,-40.6);potteryHome.add(wheel);
  for(const sx of [-.38,.38]){
    solid(box(wheel,m.wood,sx,.40,0,.07,.80,.58),'pottery wheel side frame');
    box(wheel,m.wood,sx,.04,0,.09,.08,.76);
  }
  box(wheel,m.wood,0,.74,.20,.82,.06,.24); // Narrow rear shelf for water bowl (knees clear in front!)
  cylinder(wheel,p.teal,.28,.81,.20,.09,.08); // Slip water bowl
  const wheelHead=new T.Group();wheelHead.position.set(58.4,.78,-40.64);living.add(wheelHead);
  cylinder(wheelHead,m.iron,0,-.30,0,.028,.62); // Vertical steel spindle
  cylinder(wheelHead,p.stone,0,-.54,0,.32,.07); // Lower kick flywheel
  cylinder(wheelHead,p.stone,0,0,0,.24,.05); // Upper throwing wheel head
  cylinder(wheelHead,p.terra,0,.14,0,.11,.23); // Freshly thrown terracotta vase
  cylinder(wheelHead,p.terra,0,.26,0,.08,.04);
  wheelHead.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  solid(cylinder(potteryHome,m.wood,58.4,.26,-41.55,.22,.50),'pottery stool');
  solid(box(potteryHome,m.wood,57.62,1.1,-40.6,.42,2.1,2.6),'pottery drying shelves');
  for(let r=0;r<3;r++)for(let j=0;j<4;j++)pot(potteryHome,57.68,.55+r*.58,-41.5+j*.62,.13,false);
  // Candle dipping rack & wax vat on the east side
  solid(box(potteryHome,m.wood,63.5,.52,-40.2,1.3,.98,.72),'candle maker workbench');
  cylinder(potteryHome,p.gold,63.2,1.12,-40.2,.18,.24);
  for(let k=0;k<6;k++)candle(potteryHome,p,63.6+Math.floor(k/3)*.22,1.04,-40.45+(k%3)*.24,.22+(k%2)*.08);
  box(potteryHome,p.ochre,60.4,.037,-40.8,2.3,.014,2.8);
  buildPaintedPortrait(potteryHome,p,61.0,1.95,-38.36,0,.56,.72,0);
  buildPaintedPortrait(potteryHome,p,62.4,1.95,-38.36,4,.52,.66,0);
  lantern(potteryHome,60.4,2.82,-41.3);
  lantern(potteryHome,58.4,2.72,-38.6);
  lantern(potteryHome,63.5,2.72,-40.2);
  lantern(potteryHome,57.62,2.62,-40.6);

  // =========================================================================
  // HOME 2 (East Wing, facing West): CASA DE ALEBRIJES Y PAPEL PICADO (x=62.6..68.8, z=-55.4..-46.8)
  // =========================================================================
  const alebrijeHome=new T.Group();alebrijeHome.name='Casa de Alebrijes y Papel Picado';district.add(alebrijeHome);
  const aFloor=box(alebrijeHome,domestic.terracotta,65.7,-.045,-51.1,6.2,.15,8.6);aFloor.userData.floorHeight=0;
  frontage(alebrijeHome,62.6,-51.1,8.6,height,-Math.PI/2,[
    {x:0,bottom:0,top:2.85,width:2.6,kind:'open'},
    {x:-2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
    {x:2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
  ],'alebrije home west facade');
  frontage(alebrijeHome,68.8,-51.1,8.6,height,Math.PI/2,[
    {x:-2.1,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:2.1,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'alebrije home east wall');
  frontage(alebrijeHome,65.7,-55.4,6.2,height,Math.PI,[{x:0,bottom:1.05,top:2.45,width:1.2,kind:'window'}],'alebrije home north wall');
  frontage(alebrijeHome,65.7,-46.8,6.2,height,0,[{x:0,bottom:1.05,top:2.45,width:1.2,kind:'window'}],'alebrije home south wall');
  solid(box(alebrijeHome,domestic.plaster,65.7,3.45,-51.1,6.2,.14,8.6),'alebrije home ceiling');
  for(let vz=-54.8;vz<=-47.4;vz+=.95)box(alebrijeHome,m.wood,65.7,3.28,vz,5.8,.16,.10);
  box(alebrijeHome,domestic.talavera,68.64,.95,-51.1,.02,.20,8.2);
  buildHomeRoof(alebrijeHome,p,65.7,-51.1,6.6,9.0,3.58,.62,'artisan-quarter');
  dressStudioPortal(alebrijeHome,62.6,-51.1,-Math.PI/2,2.6);
  sign(alebrijeHome,'ALEBRIJES Y PAPEL PICADO',62.42,3.18,-51.1,2.5,.36,-Math.PI/2);

  // Folk-art carving workbench along the east wall with 3 vibrant miniature Alebrije carvings
  solid(box(alebrijeHome,m.wood,67.65,.46,-51.1,1.05,.92,3.6),'alebrije painting table');
  box(alebrijeHome,p.cream,67.65,.94,-51.1,.96,.03,3.5);
  for(const [az,bodyMat,wingMat] of [[-52.1,p.paperTeal,p.pink],[-51.1,p.orange,p.purple],[-50.1,p.pink,p.ochre]] as const){
    mesh(alebrijeHome,sphereGeo,bodyMat,67.65,1.12,az,.14,.11,.22);
    mesh(alebrijeHome,sphereGeo,wingMat,67.42,1.22,az,.10,.10,.11);
    box(alebrijeHome,wingMat,67.65,1.22,az+.16,.05,.04,.24).rotation.x=.35;
    box(alebrijeHome,wingMat,67.65,1.22,az-.16,.05,.04,.24).rotation.x=-.35;
  }
  // Papel picado cutting table near south corner & colorful banners hung inside
  solid(box(alebrijeHome,m.wood,65.2,.44,-47.85,1.8,.88,.95),'papel picado craft counter');
  for(let k=0;k<4;k++)box(alebrijeHome,[p.pink,p.paperTeal,p.orange,p.purple][k],64.65+k*.36,.90,-47.85,.28,.02,.42);
  box(alebrijeHome,p.teal,65.1,.037,-51.1,2.6,.014,3.8);
  buildPaintedPortrait(alebrijeHome,p,65.7,1.95,-55.24,1,.56,.72,0);
  buildPaintedPortrait(alebrijeHome,p,68.62,1.95,-53.5,3,.56,.72,-Math.PI/2);
  lantern(alebrijeHome,65.3,2.82,-51.1);
  lantern(alebrijeHome,67.65,2.72,-51.1);
  lantern(alebrijeHome,65.2,2.62,-47.85);
  lantern(alebrijeHome,64.65,2.72,-52.1);

  // =========================================================================
  // HOME 3 (North Wing, facing South): CASA DEL LAUDERO Y MÚSICA (x=50.8..59.4, z=-63.4..-57.2)
  // =========================================================================
  const luthierHome=new T.Group();luthierHome.name='Casa del Laudero y Música';district.add(luthierHome);
  const lFloor=box(luthierHome,domestic.terracotta,55.1,-.045,-60.3,8.6,.15,6.2);lFloor.userData.floorHeight=0;
  frontage(luthierHome,55.1,-57.2,8.6,height,0,[
    {x:0,bottom:0,top:2.85,width:2.6,kind:'open'},
    {x:-2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
    {x:2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
  ],'luthier home south facade');
  frontage(luthierHome,55.1,-63.4,8.6,height,Math.PI,[
    {x:-2.0,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:2.0,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'luthier home north wall');
  frontage(luthierHome,50.8,-60.3,6.2,height,-Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'luthier home west wall');
  frontage(luthierHome,59.4,-60.3,6.2,height,Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'luthier home east wall');
  solid(box(luthierHome,domestic.plaster,55.1,3.45,-60.3,8.6,.14,6.2),'luthier home ceiling');
  for(let vx=51.4;vx<=58.8;vx+=.95)box(luthierHome,m.wood,vx,3.28,-60.3,.10,.16,5.8);
  box(luthierHome,domestic.talavera,55.1,.95,-63.24,8.2,.20,.02);
  buildHomeRoof(luthierHome,p,55.1,-60.3,9.0,6.6,3.58,.62,'artisan-quarter');
  dressStudioPortal(luthierHome,55.1,-57.2,0,2.6);
  sign(luthierHome,'CASA DEL LAUDERO · MÚSICA',55.1,3.18,-57.02,2.7,.36,0);

  // Luthier guitar workbench along west side (x = 52.3, z = -61.8) + 3 display guitars on north wall
  solid(box(luthierHome,m.wood,52.3,.46,-62.2,2.2,.92,.90),'luthier guitar workbench');
  ball(luthierHome,p.bread,52.1,.99,-62.2,.20,.06,.16);box(luthierHome,m.wood,52.55,.99,-62.2,.52,.04,.06);
  for(let gIdx=0;gIdx<3;gIdx++){
    const gx=53.8+gIdx*1.25;
    ball(luthierHome,gIdx%2?p.bread:p.terra,gx,1.35,-63.16,.18,.22,.05);
    ball(luthierHome,gIdx%2?p.bread:p.terra,gx,1.58,-63.16,.13,.15,.05);
    box(luthierHome,m.wood,gx,1.88,-63.16,.05,.45,.04);
    cylinder(luthierHome,p.dark,gx,1.42,-63.10,.05,.01).rotation.x=Math.PI/2;
  }
  // Family music ofrenda & portraits on the east side
  solid(box(luthierHome,m.wood,58.15,.44,-60.6,1.1,.88,2.2),'luthier family remembrance altar');
  box(luthierHome,p.cloth,58.15,.90,-60.6,1.18,.04,2.28);
  for(let k=0;k<4;k++)candle(luthierHome,p,58.15,.94,-61.3+k*.46,.22+(k%2)*.06);
  buildPaintedPortrait(luthierHome,p,59.22,1.82,-60.6,6,.56,.72,-Math.PI/2);
  buildPaintedPortrait(luthierHome,p,55.1,1.95,-63.24,7,.56,.72,0);
  box(luthierHome,p.rose,55.1,.037,-60.1,3.2,.014,2.4);
  lantern(luthierHome,55.1,2.82,-60.3);
  lantern(luthierHome,52.3,2.72,-62.2);
  lantern(luthierHome,58.15,2.62,-60.6);
  lantern(luthierHome,53.8,2.72,-63.16);

  // =========================================================================
  // EXTRA MUSICIANS, ARTISANS & CHILDREN (all grounded & clear of route!)
  // =========================================================================
  const actors:{rig:ReturnType<ResidentFactory>;role:'potter'|'painter'|'luthier'|'musician'|'child';phase:number;baseY:number;baseRot:number}[]=[];
  function addArtisan(x:number,z:number,angle:number,color:T.Material,variant:number,role:'potter'|'painter'|'luthier'|'musician'|'child',y=.02,seated=false){
    const rig=makeResident(color,variant,role==='child');
    rig.group.name=`Artisan quarter ${role}`;
    rig.group.position.set(x,seated?-.32:y,z);rig.group.rotation.y=angle;living.add(rig.group);
    if(seated){rig.legs.forEach(l=>l.rotation.x=-1.45);rig.knees.forEach(k=>k.rotation.x=1.45);}
    actors.push({rig,role,phase:variant*1.6,baseY:rig.group.position.y,baseRot:angle});
    return rig;
  }

  // Artisans inside the 3 new enterable homes
  addArtisan(58.4,-41.55,0,p.terra,51,'potter',.02,true);
  addArtisan(62.95,-41.15,.35,p.ochre,52,'child');
  addArtisan(66.6,-51.1,Math.PI/2,p.paperTeal,53,'painter');
  addArtisan(65.2,-48.8,0,p.pink,54,'painter');
  addArtisan(52.4,-61.3,0,p.teal,55,'luthier');
  const homeMusician=addArtisan(57.2,-59.6,-Math.PI*.35,p.rose,56,'musician');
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

  // 3 Extra joyful children playing around the Talavera courtyard fountain!
  addArtisan(53.2,-49.8,.8,p.pink,60,'child');
  addArtisan(53.9,-52.2,-1.1,p.paperTeal,61,'child');
  addArtisan(57.6,-48.2,-2.2,p.ochre,62,'child');

  const center=v(58,1.5,-50.5);
  return {
    update(time:number,motion:boolean,camera:T.Vector3){
      if(!motion||camera.distanceToSquared(center)>78*78)return;
      wheelHead.rotation.y=time*2.8;
      bannerFlags.forEach(f=>{f.mesh.rotation.z=f.baseRotZ+Math.sin(time*1.4+f.phase)*.10;});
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
          // Hands hover squarely beside the spinning clay vessel at wheelHead
          a.rig.torso.rotation.x=.14+Math.sin(t*.6)*.03;
          a.rig.head.rotation.x=.22;a.rig.head.rotation.y=Math.sin(t*.4)*.08;
          a.rig.arms[0].rotation.x=-.78;a.rig.arms[1].rotation.x=-.78;
          a.rig.elbows[0].rotation.x=-.65+Math.sin(t*2.2)*.06;a.rig.elbows[1].rotation.x=-.65-Math.sin(t*2.2)*.06;
          a.rig.legs[1].rotation.x=-1.45+Math.sin(time*5.6)*.14;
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
