import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,line,mesh} from './objects';
import {HOME_LAYOUT} from './home-layout.mjs';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createPortraitTexture} from './portraits';

/** The everyday rig belongs to the city so these neighbors share its silhouette. */
export type EverydayResident={group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
type Activity='paper'|'flowers'|'bread'|'portrait'|'garland'|'carry'|'guitar';
type Actor={rig:EverydayResident;activity:Activity;phase:number;armX:number[];elbowX:number[];torsoX:number;cluster:number};
type PreparerCollider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};

/** Three imagined family rooms open onto the avenue, with everyday preparation. */
export function buildLivingHomes(staticRoot:T.Group,dynamic:T.Group,p:Palette,makeResident:(color:T.Material,variant:number,child?:boolean)=>EverydayResident) {
  const architecture=new T.Group();architecture.name='Three open preparation homes';staticRoot.add(architecture);
  const domestic=createDomesticSurfaces(p);
  const sphere=new T.SphereGeometry(1,8,5),petal=new T.SphereGeometry(1,5,3),ring=new T.TorusGeometry(1,.095,4,12);
  const paperMaterials=[p.pink,p.paperTeal,p.orange,p.purple].map(source=>{const material=source.clone();material.side=T.DoubleSide;return material;});
  const paperShape=new T.Shape();paperShape.moveTo(-.2,0);paperShape.lineTo(.2,0);paperShape.lineTo(.2,-.32);
  for(let i=0;i<5;i++)paperShape.lineTo(.2-i*.1,-.32-(i%2)*.07);
  paperShape.lineTo(-.2,0);paperShape.closePath();
  for(const dx of [-.09,.09]){const hole=new T.Path();hole.absellipse(dx,-.15,.034,.055,0,Math.PI*2,true);paperShape.holes.push(hole);}
  const paperGeometry=new T.ShapeGeometry(paperShape);
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const actors:Actor[]=[];
  const colliders:PreparerCollider[]=[];
  const centers=[...HOME_LAYOUT.centers.map(z=>new T.Vector3(24.65,1.5,z)),new T.Vector3(38,1.5,-20),new T.Vector3(34.8,1.5,-8.5),new T.Vector3(0,1.5,-14)];
  const clusters=centers.map((center,i)=>{const group=new T.Group();group.name=i===5?'Old street preparations':i<3?'Home preparations':'Street preparations';dynamic.add(group);const radius=i===5?18:i<3?23:26;return {group,center,radius,sphere:new T.Sphere(center.clone(),radius)};});

  function bloom(parent:T.Object3D,x:number,y:number,z:number,r=.12,material:T.Material=p.orange) {
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      mesh(parent,petal,material,x+Math.cos(a)*r*.44,y+.015,z+Math.sin(a)*r*.44,r*.66,r*.5,r*.66);
    }
    mesh(parent,petal,p.yellow,x,y+r*.18,z,r*.39,r*.38,r*.39);
  }
  function vase(parent:T.Object3D,x:number,y:number,z:number,r=.17,material:T.Material=p.teal,flowers=true) {
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);
    solid(cylinder(g,material,0,r*.9,0,r,r*1.8),'preparation ceramic vase');
    cylinder(g,p.gold,0,r*1.82,0,r*.73,.035);
    cylinder(g,p.dark,0,r*1.85,0,r*.6,.02);
    if(flowers)for(let i=0;i<5;i++){
      const a=i*2.4,xx=Math.cos(a)*r*.75,zz=Math.sin(a)*r*.75,top=r*(2.8+(i%2)*.45);
      line(g,p.leaf,[v(0,r*1.4,0),v(xx,top,zz)],.012);
      bloom(g,xx,top,zz,r*.62,i===3?p.pink:p.orange);
    }
    return g;
  }
  function bread(parent:T.Object3D,x:number,y:number,z:number,r=.16) {
    mesh(parent,sphere,p.bread,x,y+r*.45,z,r,r*.53,r*.9);
    box(parent,p.icing,x,y+r*.88,z,r*1.45,.025,.035);
    box(parent,p.icing,x,y+r*.88,z,.035,.025,r*1.35);
    mesh(parent,sphere,p.bread,x,y+r,z,r*.24,r*.23,r*.24);
  }
  function portrait(parent:T.Object3D,x:number,y:number,z:number,variant:number,w=.48,h=.62) {
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=Math.PI/2;parent.add(g);
    solid(box(g,p.wood,0,0,0,w+.12,h+.12,.08),'family portrait frame');
    box(g,p.gold,0,0,.05,w+.045,h+.045,.028);
    const canvasMat=new T.MeshStandardMaterial({map:createPortraitTexture(variant),roughness:.76});
    box(g,canvasMat,0,0,.072,w,h,.016);
    return g;
  }
  function paperFlag(parent:T.Object3D,x:number,y:number,z:number,index:number,scale=1) {
    return mesh(parent,paperGeometry,paperMaterials[index%4],x,y,z,scale,scale,scale);
  }
  function table(parent:T.Object3D,x:number,z:number,w:number,d:number,top=.9) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'preparation work table');
    box(g,domestic.timber,0,top-.06,0,w,.12,d);
    for(const xx of [-w*.42,w*.42])for(const zz of [-d*.35,d*.35])box(g,p.wood,xx,top*.45,zz,.075,top*.9,.075);
    box(g,domestic.timber,0,.24,0,w*.88,.075,.07);
    return g;
  }
  function stool(parent:T.Object3D,x:number,z:number,color:T.Material=p.woodLight) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'preparation stool');
    cylinder(g,color,0,.48,0,.23,.1);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;box(g,p.wood,Math.cos(a)*.16,.25,Math.sin(a)*.16,.05,.46,.05);}
  }
  function textile(parent:T.Object3D,x:number,z:number,w:number,d:number,color:T.Material) {
    box(parent,color,x,.063,z,w,.025,d);
    for(const side of [-1,1]){
      box(parent,p.cream,x+side*(w*.5-.12),.079,z,.055,.012,d-.12);
      for(let i=0;i<Math.ceil(d/.15);i++)box(parent,p.cream,x+side*(w*.5+.045),.065,z-d*.5+.08+i*.15,.12,.012,.025);
    }
    for(let i=0;i<3;i++)box(parent,p.gold,x+(i-1)*w*.22,.081,z,.035,.012,d*.78);
  }
  function shelf(parent:T.Object3D,x:number,y:number,z:number,d:number) {
    solid(box(parent,p.woodLight,x,y,z,.38,.09,d),'home display shelf');
    for(const zz of [-d*.36,d*.36])box(parent,p.wood,x-.045,y-.14,z+zz,.2,.22,.055);
  }
  function sideWall(parent:T.Object3D,side:number,color:T.Material) {
    const z=side*2.48,height=3.15,bottom=1.02,top=2.43;
    const windows=[{x:22.2,w:1.45},{x:27.05,w:1.45}];
    // Each .24m wall is split around two genuinely recessed openings.
    function panel(x:number,y:number,w:number,h:number,name='preparation home side wall') {
      solid(box(parent,color,x,y,z,w,h,.24),name);
      box(parent,domestic.plaster,x,y,z-side*.132,w,h,.024);
    }
    let left=19.82;
    for(const {x,w} of windows){
      panel((left+x-w/2)/2,height/2,x-w/2-left,height);
      panel(x,bottom/2,w,bottom,'preparation window low wall');
      panel(x,(top+height)/2,w,height-top,'preparation window upper wall');
      solid(box(parent,p.window,x,(bottom+top)/2,z+.025*side,w-.13,top-bottom-.13,.025),'preparation window glass');
      for(const xx of [x-w/2,x,x+w/2])solid(box(parent,domestic.timber,xx,(bottom+top)/2,z,.055,top-bottom+.08,.245),'preparation window frame');
      for(const yy of [bottom,top])solid(box(parent,domestic.plaster,x,yy,z,w+.18,.085,.34),'preparation window sill');
      box(parent,domestic.timber,x,1.75,z-side*.08,w,.045,.045);
      for(const xx of [x-w/2+.115,x+w/2-.115])box(parent,p.cream,xx,1.78,z-side*.18,.17,1.24,.045);
      solid(box(parent,p.iron,x,2.55,z-side*.19,w+.28,.025,.025),'home curtain rod');
      left=x+w/2;
    }
    panel((left+29.35)/2,height/2,29.35-left,height);
    box(parent,color,24.65,.43,z-side*.15,9.48,.75,.026);
    solid(box(parent,domestic.timber,24.65,.14,z-side*.17,9.48,.16,.055),'preparation room skirting');
    box(parent,domestic.plaster,24.65,.83,z-side*.17,9.48,.045,.055);
  }
  function switchPlate(parent:T.Object3D,x:number,z:number,side=1) {
    solid(box(parent,p.cream,x,1.13,z,.12,.19,.025),'home light switch plate');
    box(parent,p.white,x,1.13,z-side*.018,.045,.085,.012);
    box(parent,p.cream,x-1.25,.37,z,.14,.09,.025);
    for(const dx of [-.027,.027])box(parent,p.iron,x-1.25+dx,.37,z-side*.017,.012,.025,.008);
  }
  function shell(z:number,color:T.Material,name:string,patterned=false) {
    const g=new T.Group();g.position.z=z;g.name=name;architecture.add(g);
    const center=(HOME_LAYOUT.west+HOME_LAYOUT.east)/2;
    box(g,patterned?domestic.hydraulic:domestic.terracotta,center,-.062,0,HOME_LAYOUT.width,.22,HOME_LAYOUT.depth);
    box(g,domestic.plaster,29.85,.022,0,.78,.044,2.35).userData.floorHeight=0;
    solid(box(g,color,19.82,1.575,0,.24,3.15,5.2),'preparation home back wall');
    box(g,domestic.plaster,19.953,1.575,0,.026,3.15,4.73);
    box(g,color,19.972,.43,0,.025,.75,4.73);
    solid(box(g,domestic.timber,19.992,.14,0,.055,.16,4.73),'preparation room skirting');
    sideWall(g,-1,color);sideWall(g,1,color);
    // The original two street wings and 2m east entrance remain in place.
    for(const side of [-1,1]){
      solid(box(g,color,29.35,1.575,side*1.79,.22,3.15,1.58),'open preparation home facade wing');
      box(g,domestic.plaster,29.226,1.575,side*1.79,.025,3.15,1.58);
      solid(box(g,p.terra,29.49,.29,side*1.79,.09,.5,1.58),'preparation home facade base');
      solid(box(g,domestic.plaster,29.5,1.42,side*1.055,.15,2.76,.11),'preparation doorway jamb');
      const door=solid(box(g,domestic.timber,28.85,1.315,side*1.13,.83,2.55,.09),'open preparation door leaf');
      for(const yy of [.65,1.88]){
        box(g,p.wood,28.85,yy,side*1.185,.66,.92,.035);
        box(g,domestic.timber,28.85,yy,side*1.207,.57,.82,.025);
      }
      for(const yy of [.35,1.3,2.3])box(g,p.iron,29.21,yy,side*1.19,.045,.08,.025);
      box(g,p.gold,28.58,1.22,side*1.235,.055,.07,.035);door.name='Open door, folded into room';
    }
    solid(box(g,color,29.35,2.98,0,.22,.34,2),'preparation doorway lintel');
    solid(box(g,domestic.plaster,29.5,2.79,0,.15,.12,2.23),'preparation doorway head trim');
    solid(box(g,domestic.plaster,center,3.15,0,9.9,.14,5.2),'finished preparation room ceiling');
    for(const xx of [20.45,22.05,23.65,25.25,26.85,28.45])solid(box(g,domestic.timber,xx,3.0,0,.13,.16,4.74),'preparation ceiling beam');
    // Complete low terrace and tiled service wing replace the decorative tall storey.
    solid(box(g,domestic.plaster,center,3.25,0,10.14,.14,5.42),'preparation home finished cornice');
    solid(box(g,p.terra,center,3.36,0,10.22,.12,5.48),'preparation home finished roof');
    for(const side of [-1,1]){
      solid(box(g,color,center,3.65,side*2.49,9.9,.47,.22),'preparation roof parapet');
      box(g,domestic.plaster,center,3.92,side*2.49,10.03,.08,.29);
      solid(box(g,color,side<0?19.82:29.35,3.65,0,.22,.47,5.2),'preparation roof parapet');
    }
    solid(box(g,color,21.25,4.08,-.72,2.1,1.38,1.8),'preparation rooftop service wing');
    box(g,domestic.plaster,22.32,4.11,-.72,.08,.81,.77);
    box(g,p.window,22.37,4.11,-.72,.035,.63,.59);
    for(const side of [-1,1]){
      const roof=solid(box(g,p.terra,21.25,4.84,-.72+side*.51,2.48,.13,1.15),'tiled service wing roof');roof.rotation.x=side*.22;
      for(let i=0;i<11;i++){const tile=cylinder(g,p.terra,20.1+i*.23,4.87,-.72+side*.51,.055,1.13);tile.rotation.x=Math.PI/2+side*.22;}
    }
    for(const zz of [-1.75,1.75])vase(g,28.3,3.44,zz,.18,p.terra);
    // The electrical details sit near actual room edges, away from the door lane.
    switchPlate(g,28.15,-2.31,-1);
    return g;
  }
  function cabinet(parent:T.Object3D,x:number,z:number,depth:number,height=1.02) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'domestic timber cupboard');
    box(g,p.wood,0,height/2+.06,0,.59,height,depth);
    box(g,domestic.timber,.31,height/2+.06,0,.045,height-.12,depth-.12);
    box(g,domestic.timber,0,height+.1,0,.67,.08,depth+.08);
    const doors=Math.ceil(depth/.7);
    for(let i=0;i<doors;i++){
      const zz=-depth/2+(i+.5)*depth/doors;
      box(g,p.wood,.342,height/2+.06,zz,.025,height-.22,depth/doors-.085);
      box(g,domestic.timber,.36,height/2+.06,zz,.025,height-.29,depth/doors-.15);
      mesh(g,sphere,p.gold,.386,height*.64,zz+.17,.022,.022,.022);
    }
    for(const zz of [-depth*.4,depth*.4])box(g,p.wood,0,.09,zz,.45,.14,.08);
    return g;
  }
  function bench(parent:T.Object3D,x:number,z:number,width:number,color:T.Material) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'family sitting bench');
    for(const xx of [-width*.42,width*.42])for(const zz of [-.25,.25])box(g,domestic.timber,xx,.25,zz,.075,.46,.075);
    box(g,domestic.timber,0,.48,0,width,.09,.65);
    box(g,domestic.timber,0,.89,.29,width,.74,.075);
    for(const xx of [-width*.45,width*.45])box(g,domestic.timber,xx,.73,0,.075,.12,.65);
    box(g,color,0,.565,-.015,width-.13,.1,.56);
    for(const xx of [-width*.25,width*.25])box(g,p.cream,xx,.85,.16,.42,.36,.14);
    for(let i=0;i<4;i++)box(g,p.gold,(i-1.5)*.13,.86,.08,.025,.25,.012);
    return g;
  }
  function chair(parent:T.Object3D,x:number,z:number,angle=0) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);solid(g,'home timber chair');
    box(g,domestic.timber,0,.49,0,.56,.08,.56);
    for(const xx of [-.23,.23])for(const zz of [-.23,.23])box(g,p.wood,xx,.25,zz,.055,.49,.055);
    for(const xx of [-.24,.24])box(g,domestic.timber,xx,.86,-.24,.055,.72,.055);
    for(const yy of [.78,1.0,1.18])box(g,domestic.timber,0,yy,-.24,.5,.055,.045);
    box(g,p.cream,0,.55,0,.49,.055,.48);
    return g;
  }
  function cup(parent:T.Object3D,x:number,y:number,z:number,color:T.Material=p.terra) {
    solid(cylinder(parent,color,x,y+.065,z,.065,.13),'household ceramic cup');
    cylinder(parent,p.dark,x,y+.134,z,.052,.009);
    mesh(parent,ring,color,x+.071,y+.075,z,.047,.052,.047).rotation.y=Math.PI/2;
  }
  function frontSitting(parent:T.Object3D,color:T.Material,variant:number) {
    bench(parent,26.5,1.98,2.2,color);
    const sideTable=table(parent,28.12,1.82,.63,.7,.66);sideTable.name='Family side table';
    cup(parent,28.1,.67,1.84,p.teal);
    box(parent,p.cream,28.1,.681,1.61,.36,.028,.22);
    box(parent,p.blue,28.1,.7,1.61,.34,.018,.21);
    // Warm glowing ceramic table lamp on side table so every living-room corner feels bright and lived-in
    cylinder(parent,p.gold,28.16,.76,2.0,.06,.16);
    mesh(parent,new T.CylinderGeometry(.11,.20,.22,12),p.ochre,28.16,.93,2.0);
    cylinder(parent,p.flame,28.16,.86,2.0,.05,.04);
    chair(parent,27.7,-1.75,Math.PI*.15);
    table(parent,26.6,-1.85,.82,.67,.64);vase(parent,26.6,.65,-1.85,.105,p.ochre);
    // Extra cozy reading corner chair & coffee cup on opposite side
    chair(parent,25.4,-1.72,-Math.PI*.22);
    cup(parent,26.4,.65,-1.75,p.cream);
    textile(parent,26.55,0,2.8,.91,variant===1?p.cloth:p.paperTeal);
    solid(cylinder(parent,domestic.timber,25.35,.23,-1.93,.25,.36),'household woven storage basket');
    for(const yy of [.09,.18,.27,.36])cylinder(parent,p.wood,25.35,yy,-1.93,.255,.018);
    box(parent,p.cream,25.36,.42,-1.93,.37,.12,.29);
    for(let i=0;i<4;i++)box(parent,color,25.21+i*.085,.49,-1.93,.035,.015,.29);
  }
  // Seated/standing casual family residents inside the spacious sitting areas (clear of central lane & keeping homes.colliders === 14!)
  const extraHomeResidents:Array<{rig:EverydayResident;phase:number;kind:'sit'|'child';cluster:number}>=[];
  function addLoungeFamily(clusterIdx:number,x:number,z:number,angle:number,color:T.Material,variant:number,kind:'sit'|'child'){
    const rig=makeResident(color,variant,kind==='child');
    rig.group.name=`Living room ${kind==='child'?'child':'relative'}`;
    rig.group.position.set(x,kind==='sit'?-.32:.04,z);
    rig.group.rotation.y=angle;
    if(kind==='sit'){rig.legs.forEach(l=>l.rotation.x=-1.42);rig.knees.forEach(k=>k.rotation.x=1.42);rig.arms.forEach(a=>a.rotation.x=-.55);rig.elbows.forEach(e=>e.rotation.x=-.65);}
    else{rig.group.scale.setScalar(.72);rig.group.position.y=.01;}
    clusters[clusterIdx].group.add(rig.group);
    rig.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    extraHomeResidents.push({rig,phase:variant*1.3,kind,cluster:clusterIdx});
  }
  addLoungeFamily(0,26.5,HOME_LAYOUT.centers[0]+1.82,Math.PI,p.teal,35,'sit');
  addLoungeFamily(0,27.5,HOME_LAYOUT.centers[0]-1.45,Math.PI*.4,p.pink,36,'child');
  addLoungeFamily(1,26.2,HOME_LAYOUT.centers[1]+1.82,Math.PI,p.rose,37,'sit');
  addLoungeFamily(1,27.7,HOME_LAYOUT.centers[1]-1.72,Math.PI*.15,p.ochre,38,'sit');
  addLoungeFamily(2,26.8,HOME_LAYOUT.centers[2]+1.82,Math.PI,p.paperTeal,39,'sit');
  addLoungeFamily(2,25.4,HOME_LAYOUT.centers[2]-1.68,-Math.PI*.22,p.cream,40,'child');
  // Extra busy apprentices & craft helpers inside Chapter 17 (Paper & Flower Workshop, clear of central lane & keeping homes.colliders === 14)
  addLoungeFamily(0,24.15,HOME_LAYOUT.centers[0]-1.75,Math.PI*.78,p.ochre,41,'sit');
  addLoungeFamily(0,24.30,HOME_LAYOUT.centers[0]+1.82,-Math.PI*.82,p.teal,42,'sit');
  addLoungeFamily(0,26.80,HOME_LAYOUT.centers[0]-1.55,Math.PI*.25,p.pink,43,'child');
  function actor(cluster:number,x:number,z:number,angle:number,color:T.Material,variant:number,activity:Activity,y=.04) {
    const rig=makeResident(color,variant);rig.group.position.set(x,y,z);rig.group.rotation.y=angle;clusters[cluster].group.add(rig.group);
    rig.group.name=`Neighbor preparing ${activity}`;
    const armX=activity==='guitar'?[-.90,-.92]:activity==='garland'?[-2,-1.83]:activity==='carry'?[-.82,-.76]:[-.9,-.76];
    const elbowX=activity==='guitar'?[-.8,-.86]:activity==='garland'?[-.35,-.46]:activity==='portrait'?[-1.02,-.95]:[-.61,-.7];
    rig.arms.forEach((arm,i)=>{arm.rotation.x=armX[i];arm.rotation.z=(i?1:-1)*.13;});
    rig.elbows.forEach((elbow,i)=>elbow.rotation.x=elbowX[i]);
    rig.torso.rotation.x=activity==='bread'||activity==='paper'?.09:0;
    if(activity==='flowers'||activity==='carry'){
      const hand=rig.elbows[0];
      for(let i=0;i<4;i++){
        const xx=(i-1.5)*.045;line(hand,p.leaf,[v(0,-.26,.015),v(xx,-.12,.19)],.009);
        bloom(hand,xx,-.12,.19,.07,i===2?p.pink:p.orange);
      }
    }else if(activity==='paper'){
      box(rig.elbows[0],p.pink,0,-.265,.02,.21,.015,.17);
      const scissors=rig.elbows[1];
      for(const side of [-1,1])mesh(scissors,ring,p.iron,side*.025,-.26,.03,.026,.026,.026).rotation.x=Math.PI/2;
      box(scissors,p.gold,0,-.26,.09,.015,.015,.12);
    }else if(activity==='bread'){
      const rollingPin=cylinder(rig.elbows[0],p.woodLight,0,-.275,.035,.025,.34);rollingPin.rotation.z=Math.PI/2;
    }else if(activity==='guitar'){
      const guitar=new T.Group();guitar.name='Guitar in the second home';
      guitar.position.set(-.01,-.46,.325);guitar.rotation.z=-.75;rig.torso.add(guitar);
      mesh(guitar,sphere,domestic.timber,0,-.072,0,.165,.185,.045);
      mesh(guitar,sphere,domestic.timber,0,.085,0,.133,.14,.04);
      mesh(guitar,sphere,p.dark,0,.056,.042,.04,.047,.008);
      box(guitar,p.wood,0,.275,.019,.065,.31,.043);
      box(guitar,p.woodLight,0,.44,.028,.083,.10,.051);
      for(let i=0;i<4;i++)box(guitar,p.gold,(i-1.5)*.006,.18,.05,.003,.43,.004);
    }else if(activity==='portrait'){
      solid(box(rig.elbows[0],p.wood,0,-.25,.05,.28,.35,.035),'portrait being prepared');
      box(rig.elbows[0],new T.MeshStandardMaterial({map:createPortraitTexture(3),roughness:.76}),0,-.25,.075,.22,.29,.015);
    }else if(activity==='garland'){
      bloom(rig.elbows[0],0,-.27,.025,.095);
      line(rig.elbows[1],p.woodLight,[v(0,-.26,.02),v(.08,-.3,.13)],.008);
    }
    rig.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    // These neighbors work in place. A fixed torso proxy blocks walking through
    // them without treating their animated hands or carried flowers as walls.
    rig.group.updateWorldMatrix(true,true);
    const headBounds=new T.Box3().setFromObject(rig.head);
    const footY=Math.min(...rig.legs.map(leg=>new T.Box3().setFromObject(leg).min.y));
    colliders.push({minX:x-.23,maxX:x+.23,minZ:z-.23,maxZ:z+.23,minY:footY,maxY:headBounds.max.y,name:cluster<3?'home preparer':'street preparer'});
    actors.push({rig,activity,phase:variant*1.7,armX,elbowX,torsoX:rig.torso.rotation.x,cluster});return rig;
  }

  // Rear work spaces are furnished independently of the front family sitting areas.
  // Their clear center and the wider eastern approach accommodate an adult visitor.
  const paper=shell(HOME_LAYOUT.centers[0],p.rose,'Open paper flower workshop');
  const paperTable=table(paper,22.05,-1.6,2.7,.8);
  box(paper,p.cloth,22.05,.913,-1.6,1.6,.025,.84);
  for(let i=0;i<7;i++){
    const sheet=box(paper,[p.pink,p.paperTeal,p.purple,p.orange][i%4],21.1+(i%4)*.48,.94+Math.floor(i/4)*.012,-1.7+Math.floor(i/4)*.3,.35,.014,.23);sheet.rotation.y=i*.19;
    if(i<4)bloom(paper,21.18+i*.45,.99,-1.5,.13,i%2?p.orange:p.pink);
  }
  box(paper,domestic.timber,22.9,.95,-1.8,.5,.035,.19);
  for(let i=0;i<5;i++)cylinder(paper,p.cream,22.7+i*.09,.986,-1.8,.024,.045);
  vase(paper,21.1,.92,-1.84,.13,p.ochre,false);stool(paper,23.55,-1.95);
  cabinet(paper,20.3,0,2.5,1.02);
  shelf(paper,20.18,1.62,0,2.7);shelf(paper,20.18,2.28,0,2.7);
  for(let i=0;i<7;i++){
    const zz=-1.1+i*.36;vase(paper,20.21,1.69,zz,.085,i%2?p.teal:p.terra,i%3!==0);
    box(paper,[p.pink,p.purple,p.paperTeal][i%3],20.18,2.37,zz,.26,.075,.29);
  }
  line(paper,p.wood,[v(20.25,2.83,-1.95),v(20.4,2.72,0),v(20.25,2.83,1.95)],.012);
  for(let i=0;i<9;i++)paperFlag(paper,20.44,2.8,-1.7+i*.42,i,.7).rotation.y=Math.PI/2;
  // Overhead festive papel picado cross-garlands & warm paper lanterns across the workshop ceiling
  for(const xPos of [22.6,25.2,27.8]){
    line(paper,p.wood,[v(xPos,2.84,-2.2),v(xPos,2.62,0),v(xPos,2.84,2.2)],.01);
    for(let i=0;i<7;i++)paperFlag(paper,xPos,2.78-Math.sin((i+1)/8*Math.PI)*.18,-1.6+i*.53,i+1,.58).rotation.y=Math.PI/2;
    cylinder(paper,p.ochre,xPos,2.46,-1.65,.14,.22);cylinder(paper,p.flame,xPos,2.46,-1.65,.07,.10);
    cylinder(paper,p.pink,xPos,2.46,1.65,.14,.22);cylinder(paper,p.flame,xPos,2.46,1.65,.07,.10);
  }
  // Display counter of vibrant finished marigolds, painted skull masks & ribbon spools along the north craft bench
  box(paper,p.cream,23.95,.92,-1.95,.95,.04,.62);
  for(let i=0;i<5;i++){
    bloom(paper,23.60+i*.17,.98,-1.96,.11,i%2?p.orange:p.yellow);
    cylinder(paper,i%2?p.paperTeal:p.rose,23.62+i*.17,.96,-1.74,.05,.09);
  }
  table(paper,22.0,1.75,2.65,.62,.84);
  for(let i=0;i<9;i++)bloom(paper,20.95+i*.25,.92,1.74,.13,i%3?p.orange:p.pink);
  vase(paper,22.92,.85,1.78,.13,p.teal,false);
  frontSitting(paper,p.paperTeal,0);
  portrait(paper,29.19,1.83,1.75,2,.42,.57).rotation.y=-Math.PI/2;
  actor(0,22.1,-28.95,Math.PI,p.paperTeal,20,'paper');
  actor(0,21.65,-27.1,0,p.ochre,21,'flowers');
  paperTable.name='Paper cutting and folding table';

  const kitchen=shell(HOME_LAYOUT.centers[1],p.ochre,'Open bread and family kitchen');
  frontSitting(kitchen,p.cloth,1);
  // Built-in .9m counter with cabinet doors, tile splashback and a recessed sink.
  const counter=new T.Group();counter.name='Bread preparation counter';kitchen.add(counter);solid(counter,'family kitchen bread counter');
  box(counter,domestic.plaster,22.15,.46,1.99,3.55,.82,.67);
  box(counter,p.cream,22.15,.91,1.99,3.65,.09,.76);
  for(let i=0;i<5;i++){
    const x=20.77+i*.69;box(counter,domestic.timber,x,.48,1.64,.61,.67,.045);box(counter,p.wood,x,.48,1.61,.51,.55,.025);
    box(counter,p.gold,x+.17,.69,1.582,.13,.025,.025);
  }
  for(let i=0;i<13;i++)for(let row=0;row<2;row++)box(kitchen,(i+row)%4?p.cream:p.teal,20.48+i*.28,1.06+row*.24,2.324,.26,.22,.027);
  box(kitchen,p.cream,22.15,1.46,2.315,3.62,.045,.04);
  box(kitchen,domestic.timber,22.18,.985,1.96,.8,.045,.5);
  for(let i=0;i<3;i++)bread(kitchen,22.85+i*.27,.965,1.98,.115);
  mesh(kitchen,sphere,p.icing,22.17,1.025,1.94,.15,.055,.12);
  cylinder(kitchen,p.terra,21.5,1.04,2.03,.12,.16);cylinder(kitchen,p.icing,21.5,1.13,2.03,.1,.02);
  const sink=new T.Group();sink.name='Recessed kitchen sink';kitchen.add(sink);solid(sink,'family kitchen sink cabinet');
  box(sink,domestic.plaster,20.31,.45,-.63,.64,.8,1.51);
  box(sink,domestic.timber,20.65,.48,-.63,.045,.65,1.32);
  for(const zz of [-1.28,.02])box(sink,p.cream,20.31,.9,zz,.73,.09,.19);
  for(const xx of [20.0,20.62])box(sink,p.cream,xx,.9,-.63,.12,.09,1.13);
  box(sink,p.iron,20.31,.81,-.63,.49,.035,1.02);
  for(const xx of [20.055,20.565])box(sink,p.iron,xx,.85,-.63,.025,.09,1.04);
  box(sink,p.water,20.31,.845,-.63,.47,.012,.99);
  line(sink,p.iron,[v(20.03,.95,-.63),v(20.03,1.18,-.63),v(20.22,1.21,-.63),v(20.31,1.09,-.63)],.022);
  cylinder(sink,p.gold,20.04,.97,-1.02,.034,.09);
  cabinet(kitchen,20.33,-1.84,.66,1.27);vase(kitchen,20.35,1.4,-1.84,.12,p.teal,false);
  solid(box(kitchen,p.terra,20.5,.47,1.18,.97,.86,1.06),'family kitchen masonry stove');
  box(kitchen,p.cream,20.5,.94,1.18,1.06,.09,1.14);
  for(const zz of [1.25,1.85]){
    const localZ=zz-.38;cylinder(kitchen,p.iron,20.51,1.005,localZ,.2,.035);
    const pot=cylinder(kitchen,p.iron,20.51,1.15,localZ,.17,.25);solid(pot,'kitchen cooking pot');
    cylinder(kitchen,p.gold,20.51,1.29,localZ,.18,.035);cylinder(kitchen,p.wood,20.51,1.33,localZ,.04,.05);
    for(const side of [-1,1])box(kitchen,p.iron,20.51+side*.22,1.16,localZ,.12,.035,.06);
  }
  box(kitchen,p.iron,21.002,.49,1.18,.04,.49,.72);box(kitchen,p.gold,21.035,.71,1.18,.035,.035,.46);
  shelf(kitchen,20.18,1.76,-.68,2.55);shelf(kitchen,20.18,2.42,-.68,2.55);
  for(let i=0;i<5;i++){
    const zz=-1.7+i*.49;vase(kitchen,20.21,1.83,zz,.09,i%2?p.teal:p.cream,false);
    cylinder(kitchen,p.terra,20.21,2.51,zz,.12,.1);cylinder(kitchen,p.cream,20.21,2.58,zz,.11,.025);
  }
  portrait(kitchen,20.02,2.03,.99,2,.42,.55);
  line(kitchen,p.iron,[v(21.35,1.79,2.29),v(22.7,1.79,2.29)],.016);
  for(let i=0;i<3;i++){
    const x=21.6+i*.37;line(kitchen,p.wood,[v(x,1.77,2.27),v(x,1.51,2.27)],.016);
    mesh(kitchen,sphere,domestic.timber,x,1.44,2.27,.055,.09,.025);
  }
  box(kitchen,p.cloth,23.5,.64,1.575,.42,.48,.025);
  for(let i=0;i<4;i++)box(kitchen,p.cream,23.35+i*.1,.64,1.558,.025,.43,.012);
  cup(kitchen,23.65,.97,2.04,p.cream);
  actor(1,22.2,-20.4,0,p.cream,22,'bread');
  actor(1,21.28,-22.05,-Math.PI/2,p.rose,23,'carry');

  const portraits=shell(HOME_LAYOUT.centers[2],p.teal,'Open portrait and garland preparation home',true);
  frontSitting(portraits,p.rose,2);
  table(portraits,22.08,-1.62,2.7,.75,.9);
  box(portraits,p.cloth,22.05,.912,-1.62,1.8,.025,.79);
  for(let i=0;i<9;i++){
    bloom(portraits,21.05+i*.26,.97,-1.61,.13,i%3?p.orange:p.yellow);
  }
  line(portraits,p.woodLight,[v(20.95,.963,-1.62),v(23.28,.963,-1.62)],.008);
  portrait(portraits,21.3,1.27,-1.84,1,.34,.44);portrait(portraits,22.13,1.25,-1.85,0,.31,.4);
  cabinet(portraits,20.32,0,3.1,.97);
  box(portraits,p.cream,20.34,1.085,0,.72,.035,3.18);
  for(let i=0;i<10;i++)for(const side of [-1,1])box(portraits,p.rose,20.34,1.108,side*(1.25+i*.025),.48,.012,.012);
  for(const [zz,yy,index] of [[0,2.08,0],[-1.17,1.91,1],[1.17,1.91,2]])portrait(portraits,20.025,yy,zz,index,.55,.72);
  for(const zz of [-1.17,1.17])vase(portraits,20.37,1.11,zz,.13,p.terra);
  for(let i=0;i<9;i++)bloom(portraits,20.45,1.16,-1.1+i*.27,.1);
  cylinder(portraits,p.water,20.47,1.18,.42,.066,.12);bread(portraits,20.45,1.12,-.4,.105);
  for(const zz of [-1.76,1.76])solid(box(portraits,domestic.timber,20.1,1.81,zz,.11,1.92,.09),'family flower frame upright');
  solid(box(portraits,domestic.timber,20.1,2.76,0,.11,.11,3.6),'family flower frame lintel');
  line(portraits,p.wood,[v(20.17,2.76,-1.8),v(20.24,2.57,0),v(20.17,2.76,1.8)],.015);
  for(let i=0;i<15;i++)bloom(portraits,20.24,2.61+Math.abs(i-7)*.024,-1.76+i*.25,.1,i%4?p.orange:p.pink);
  // A small household bookshelf belongs to the sitting zone, separate from the memorial.
  const bookcase=solid(box(portraits,domestic.timber,24.25,.67,1.99,.63,1.24,.54),'family bookshelf');
  for(const yy of [.19,.57,.95]){
    box(portraits,p.wood,24.25,yy,1.705,.49,.27,.025);
    for(let i=0;i<4;i++)box(portraits,[p.cream,p.blue,p.rose,p.teal][i],24.07+i*.12,yy+.015,1.68,.075,.24,.045);
  }
  bookcase.name='Everyday family books';
  actor(2,22.08,-14.75,Math.PI/2,p.ochre,24,'guitar');
  actor(2,21.28,-12.95,-Math.PI/2,p.pink,25,'flowers');
  [paper,kitchen,portraits].forEach((room,index)=>room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone=['living-home-paper','living-home-kitchen','living-home-portrait'][index];}));

  // Street preparations use the avenue's east edge, never the home approach at x31.
  const street=new T.Group();street.name='Neighbors preparing the street';architecture.add(street);
  const ladder=new T.Group();ladder.position.set(39.45,0,-23.65);street.add(ladder);ladder.rotation.z=-.16;
  for(const zz of [-.32,.32])solid(box(ladder,p.woodLight,0,1.49,zz,.085,2.98,.085),'garland preparation ladder rail');
  for(let i=0;i<9;i++)solid(box(ladder,p.wood,0,.22+i*.31,0,.09,.055,.68),'garland preparation ladder rung');
  solid(box(ladder,p.wood,0,.84,0,.17,.055,.68),'garland preparation ladder standing step');
  line(street,p.wood,[v(40.5,3.05,-24.7),v(39.7,2.85,-23.6),v(38.7,2.65,-23.35)],.014);
  for(let i=0;i<10;i++)bloom(street,40.45-i*.19,3.02-i*.039,-24.64+i*.14,.12,i%3?p.orange:p.pink);
  actor(3,39.58,-23.65,Math.PI/2,p.paperTeal,26,'garland',.85);
  actor(3,38.9,-23.45,Math.PI/2,p.rose,27,'carry');
  const cart=new T.Group();cart.position.set(39.40,0,-18.35);street.add(cart);solid(cart,'street flower preparation cart');
  box(cart,p.wood,0,.63,0,1.24,.58,.75);box(cart,p.woodLight,0,.94,0,1.34,.085,.87);
  for(const xx of [-.51,.51])for(const zz of [-.39,.39]){
    const wheel=mesh(cart,ring,p.iron,xx,.28,zz,.24,.24,.24);wheel.rotation.y=Math.PI/2;
    cylinder(cart,p.gold,xx,.28,zz,.045,.08).rotation.z=Math.PI/2;
  }
  for(let i=0;i<5;i++)vase(cart,-.48+i*.24,.99,0,.095,i%2?p.terra:p.teal);
  for(const zz of [-.28,.28])line(cart,p.wood,[v(-.5,.7,zz),v(-1.01,.95,zz)],.035);
  actor(3,37.77,-18.35,Math.PI/2,p.ochre,28,'carry');
  actor(3,40.68,-18.20,-Math.PI/2,p.cream,29,'flowers');
  // A pair in front of the northern house tie a new string, with a basket of flowers.
  line(street,p.wood,[v(32.8,2.5,-7.5),v(34.5,2.27,-7.65),v(36.6,2.5,-7.5)],.014);
  for(let i=0;i<10;i++)paperFlag(street,33+i*.36,2.37+Math.abs(i-4.5)*.03,-7.55,i,.65);
  solid(cylinder(street,p.woodLight,36.0,.27,-8.3,.27,.43),'street flower basket');
  mesh(street,ring,p.wood,36,.58,-8.3,.27,.27,.27);
  for(let i=0;i<6;i++)bloom(street,35.84+(i%3)*.16,.57+Math.floor(i/3)*.05,-8.39+Math.floor(i/3)*.16,.12);
  actor(4,34.15,-8.0,0,p.teal,30,'garland');
  actor(4,35.35,-8.6,-.7,p.pink,31,'carry');

  // The first street is inhabited as the welcome arch approaches, with its own
  // nearby visibility cluster rather than the distant family avenue's range.
  actor(5,2.6,-14.7,0,p.cream,32,'bread',0);
  actor(5,-2.6,-16.1,-Math.PI/2,p.paperTeal,33,'garland',0);
  const welcomeBasket=new T.Group();welcomeBasket.name='Welcome arch flower basket';welcomeBasket.position.set(-2.65,0,-15.25);architecture.add(welcomeBasket);
  solid(welcomeBasket,'welcome flower preparation basket');
  cylinder(welcomeBasket,p.woodLight,0,.24,0,.24,.38);
  for(const yy of [.1,.22,.35])cylinder(welcomeBasket,p.wood,0,yy,0,.246,.025);
  mesh(welcomeBasket,ring,p.wood,0,.53,0,.24,.24,.24);
  for(let i=0;i<6;i++)bloom(welcomeBasket,(i%3-1)*.13,.49+Math.floor(i/3)*.055,-.07+Math.floor(i/3)*.14,.105,i%3?p.orange:p.pink);

  return {colliders,update(time:number,motion:boolean,camera:T.Vector3,cull?:{frustum:T.Frustum}) {
    for(const c of clusters){
      const r=22+c.radius;
      c.group.visible=!cull||(camera.distanceToSquared(c.center)<=r*r&&cull.frustum.intersectsSphere(c.sphere));
    }
    if(!motion)return;
    for(const e of extraHomeResidents){
      if(camera.distanceToSquared(clusters[e.cluster].center)>48*48)continue;
      const t=time*1.35+e.phase;
      e.rig.head.rotation.y=Math.sin(t*.8)*.18;
      e.rig.head.rotation.x=Math.sin(t*1.1)*.06;
      e.rig.torso.rotation.z=Math.sin(t*.65)*.035;
      if(e.kind==='child'){e.rig.arms[0].rotation.x=-.35+Math.sin(t*1.8)*.26;e.rig.arms[1].rotation.x=-.35-Math.sin(t*1.8)*.26;}
      else{e.rig.arms[0].rotation.x=-.55+Math.sin(t*1.4)*.14;e.rig.arms[1].rotation.x=-.62-Math.cos(t*1.6)*.16;e.rig.elbows[0].rotation.x=-.72+Math.cos(t*1.4)*.12;e.rig.elbows[1].rotation.x=-.78+Math.sin(t*1.6)*.16;}
    }
    for(const {rig,activity,phase,armX,elbowX,torsoX,cluster} of actors){
      if(camera.distanceToSquared(clusters[cluster].center)>48*48)continue;
      const t=time*.72+phase,work=Math.sin(t)*.075;
      rig.head.rotation.y=Math.sin(t*.52)*.13;rig.head.rotation.x=activity==='paper'||activity==='bread'?.15+work*.2:work*.3;
      rig.torso.rotation.x=torsoX+work*.14;rig.torso.rotation.z=Math.sin(t*.55)*.012;
      for(let i=0;i<2;i++){
        rig.arms[i].rotation.x=armX[i]+Math.sin(t+i*.8)*(activity==='garland'?.055:.08);
        rig.elbows[i].rotation.x=elbowX[i]+(activity==='guitar'&&i===1?Math.sin(time*10)*.15:Math.sin(t+i*.9)*(activity==='bread'?.14:.09));
      }
    }
  }};
}
