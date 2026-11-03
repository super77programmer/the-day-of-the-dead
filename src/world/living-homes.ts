import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,line,mesh} from './objects';

/** The everyday rig belongs to the city so these neighbors share its silhouette. */
export type EverydayResident={group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
type Activity='paper'|'flowers'|'bread'|'portrait'|'garland'|'carry';
type Actor={rig:EverydayResident;activity:Activity;phase:number;armX:number[];elbowX:number[];torsoX:number;cluster:number};
type PreparerCollider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};

/** Three genuine rooms open directly onto the avenue, with preparation at its edges. */
export function buildLivingHomes(staticRoot:T.Group,dynamic:T.Group,p:Palette,makeResident:(color:T.Material,variant:number,child?:boolean)=>EverydayResident) {
  const architecture=new T.Group();architecture.name='Three open preparation homes';staticRoot.add(architecture);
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
  const centers=[new T.Vector3(26.3,1.5,-28.1),new T.Vector3(26.3,1.5,-21.4),new T.Vector3(26.3,1.5,-13.9),new T.Vector3(38,1.5,-20),new T.Vector3(34.8,1.5,-8.5),new T.Vector3(0,1.5,-14)];
  const clusters=centers.map((center,i)=>{const group=new T.Group();group.name=i===5?'Old street preparations':i<3?'Home preparations':'Street preparations';dynamic.add(group);return {group,center,radius:i===5?18:i<3?23:26};});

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
    box(g,variant%2?p.teal:p.blue,0,0,.071,w,h,.018);
    mesh(g,sphere,p.woodLight,0,h*.09,.09,w*.17,h*.18,.018);
    mesh(g,sphere,p.wood,0,h*.17,.085,w*.2,h*.16,.02);
    mesh(g,sphere,variant%2?p.rose:p.cream,0,-h*.28,.091,w*.33,h*.19,.014);
    mesh(g,sphere,p.woodLight,0,h*.055,.105,w*.16,h*.16,.015);
    for(const side of [-1,1])mesh(g,sphere,p.dark,side*w*.065,h*.075,.121,.008,.01,.005);
    return g;
  }
  function paperFlag(parent:T.Object3D,x:number,y:number,z:number,index:number,scale=1) {
    return mesh(parent,paperGeometry,paperMaterials[index%4],x,y,z,scale,scale,scale);
  }
  function table(parent:T.Object3D,x:number,z:number,w:number,d:number,top=.9) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'preparation work table');
    box(g,p.woodLight,0,top-.06,0,w,.12,d);
    for(const xx of [-w*.42,w*.42])for(const zz of [-d*.35,d*.35])box(g,p.wood,xx,top*.45,zz,.075,top*.9,.075);
    box(g,p.wood,0,.24,0,w*.88,.075,.07);
    return g;
  }
  function stool(parent:T.Object3D,x:number,z:number,color:T.Material=p.woodLight) {
    const g=new T.Group();g.position.set(x,0,z);parent.add(g);solid(g,'preparation stool');
    cylinder(g,color,0,.48,0,.23,.1);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;box(g,p.wood,Math.cos(a)*.16,.25,Math.sin(a)*.16,.05,.46,.05);}
  }
  function textile(parent:T.Object3D,x:number,z:number,w:number,d:number,color:T.Material) {
    box(parent,color,x,.055,z,w,.025,d);
    for(const side of [-1,1]){
      box(parent,p.cream,x+side*(w*.5-.12),.071,z,.055,.012,d-.12);
      for(let i=0;i<Math.ceil(d/.15);i++)box(parent,p.cream,x+side*(w*.5+.045),.057,z-d*.5+.08+i*.15,.12,.012,.025);
    }
    for(let i=0;i<3;i++)box(parent,p.gold,x+(i-1)*w*.22,.073,z,.035,.012,d*.78);
  }
  function shelf(parent:T.Object3D,x:number,y:number,z:number,d:number) {
    solid(box(parent,p.woodLight,x,y,z,.38,.09,d),'home display shelf');
    for(const zz of [-d*.36,d*.36])box(parent,p.wood,x-.045,y-.14,z+zz,.2,.22,.055);
  }
  function windowAlongSide(parent:T.Object3D,z:number,side:number,color:T.Material,h:number) {
    // The glass is in a real opening; plaster is split around it, inside and out.
    const x=25.65,w=1.5,bottom=1.18,top=2.52,left=23.08,right=29.35;
    solid(box(parent,color,(left+x-w*.5)*.5,h*.5,z,x-w*.5-left,h,.18),'preparation home side wall');
    solid(box(parent,color,(x+w*.5+right)*.5,h*.5,z,right-x-w*.5,h,.18),'preparation home side wall');
    solid(box(parent,color,x,bottom*.5,z,w,bottom,.18),'preparation window low wall');
    solid(box(parent,color,x,(top+h)*.5,z,w,h-top,.18),'preparation window upper wall');
    solid(box(parent,p.window,x,(bottom+top)*.5,z,w-.14,top-bottom-.12,.035),'preparation window glass');
    for(const xx of [x-w*.5,x,x+w*.5])solid(box(parent,p.woodLight,xx,(bottom+top)*.5,z,.055,top-bottom+.08,.23),'preparation window frame');
    for(const yy of [bottom,top])solid(box(parent,p.cream,x,yy,z,w+.2,.1,.3),'preparation window sill');
    box(parent,p.woodLight,x,1.87,z+side*.1,w,.045,.04);
    // Short pulled curtains leave the warm window visible from both sides.
    for(const xx of [x-w*.5+.11,x+w*.5-.11])box(parent,p.cloth,xx,1.99,z-side*.14,.16,1.08,.055);
  }
  function shell(z:number,height:number,color:T.Material,name:string) {
    const g=new T.Group();g.position.z=z;g.name=name;architecture.add(g);
    // A flush supported threshold: the floor continues beyond the open door leaves.
    box(g,p.floor,26.3,-.07,0,6.6,.22,5.2);
    for(const zz of [-2.37,2.37])box(g,p.cream,26.3,.052,zz,6.5,.02,.1);
    solid(box(g,color,23.08,height*.5,0,.18,height,5.18),'preparation home back wall');
    windowAlongSide(g,-2.51,-1,color,height);windowAlongSide(g,2.51,1,color,height);
    // East facade has two wings and a lintel, never a hidden solid across the entrance.
    for(const side of [-1,1]){
      solid(box(g,color,29.35,1.67,side*1.79,.19,3.34,1.58),'open preparation home facade wing');
      solid(box(g,p.terra,29.46,.27,side*1.79,.08,.5,1.58),'preparation home facade base');
      solid(box(g,p.cream,29.49,1.34,side*1.055,.13,2.6,.11),'preparation doorway jamb');
      // Open leaves lie along the side wings, well outside the visitor's body lane.
      const door=solid(box(g,p.wood,28.85,1.27,side*1.13,.83,2.46,.09),'open preparation door leaf');
      for(const yy of [.65,1.83])box(g,p.woodLight,28.85,yy,side*1.186,.65,.69,.035);
      box(g,p.gold,28.6,1.22,side*1.2,.05,.065,.035);door.name='Open door, folded into room';
    }
    solid(box(g,color,29.35,3,0,.19,.7,2),'preparation doorway lintel');
    solid(box(g,p.cream,29.49,2.7,0,.13,.14,2.23),'preparation doorway head trim');
    solid(box(g,p.cream,26.3,3.4,0,6.6,.16,5.2),'finished preparation room ceiling');
    for(const xx of [23.5,25.3,27.1,28.9])solid(box(g,p.wood,xx,3.24,0,.11,.16,4.9),'preparation ceiling beam');
    solid(box(g,color,29.35,(height+3.48)*.5,0,.19,height-3.48,5.2),'preparation home upper facade');
    for(const zz of [-1.55,1.55]){
      box(g,p.cream,29.47,height*.74,zz,.12,1.4,1.08);
      box(g,p.window,29.54,height*.74,zz,.035,1.15,.84);
      for(const yy of [-.38,0,.38])box(g,p.woodLight,29.58,height*.74+yy,zz,.035,.035,.83);
      box(g,p.cream,29.55,height*.74-.77,zz,.4,.11,1.2);
    }
    for(const yy of [3.48,height-.1])solid(box(g,p.cream,26.3,yy,0,6.78,.13,5.34),'preparation home finished cornice');
    solid(box(g,p.terra,26.3,height+.06,0,6.86,.19,5.48),'preparation home finished roof');
    for(const side of [-1,1]){
      solid(box(g,color,26.3,height+.36,side*2.54,6.6,.46,.18),'preparation roof parapet');
      box(g,p.cream,26.3,height+.62,side*2.54,6.78,.09,.27);
      box(g,color,side<0?23.08:29.35,height+.36,0,.18,.46,5.2);
    }
    // The upper roof remains a complete terrace with a small tiled service room.
    solid(box(g,color,24.4,height+.86,-.65,1.7,1.4,2.05),'preparation rooftop room');
    box(g,p.terra,24.4,height+1.6,-.65,1.94,.15,2.29);
    box(g,p.cream,25.3,height+.91,-.65,.12,.74,.71);
    box(g,p.window,25.38,height+.91,-.65,.03,.58,.55);
    for(const zz of [-1.5,1.5])vase(g,28.55,height+.17,zz,.22,p.terra);
    for(const zz of [-2.37,2.37])solid(box(g,p.cream,26.2,.18,zz,6.25,.24,.075),'preparation room skirting');
    box(g,p.cream,23.21,3.1,0,.075,.12,4.9);
    return g;
  }
  function actor(cluster:number,x:number,z:number,angle:number,color:T.Material,variant:number,activity:Activity,y=.04) {
    const rig=makeResident(color,variant);rig.group.position.set(x,y,z);rig.group.rotation.y=angle;clusters[cluster].group.add(rig.group);
    rig.group.name=`Neighbor preparing ${activity}`;
    const armX=activity==='garland'?[-2,-1.83]:activity==='carry'?[-.82,-.76]:[-.9,-.76];
    const elbowX=activity==='garland'?[-.35,-.46]:activity==='portrait'?[-1.02,-.95]:[-.61,-.7];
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
    }else if(activity==='portrait'){
      solid(box(rig.elbows[0],p.wood,0,-.25,.05,.28,.35,.035),'portrait being prepared');
      box(rig.elbows[0],p.cream,0,-.25,.075,.22,.29,.015);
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

  const paper=shell(-28.1,6.2,p.rose,'Open paper flower workshop');
  textile(paper,26.1,0,3.9,1.35,p.paperTeal);
  const paperTable=table(paper,25.05,-1.57,2.8,.8);
  box(paper,p.cloth,25.05,.913,-1.57,1.6,.025,.84);
  for(let i=0;i<7;i++){
    const sheet=box(paper,[p.pink,p.paperTeal,p.purple,p.orange][i%4],24.1+(i%4)*.48,.94+Math.floor(i/4)*.012,-1.67+Math.floor(i/4)*.3,.35,.014,.23);sheet.rotation.y=i*.19;
    if(i<4)bloom(paper,24.18+i*.45,.99,-1.47,.13,i%2?p.orange:p.pink);
  }
  box(paper,p.woodLight,25.9,.95,-1.77,.5,.035,.19);
  for(let i=0;i<5;i++)cylinder(paper,p.cream,25.7+i*.09,.986,-1.77,.024,.045);
  vase(paper,24.1,.92,-1.81,.13,p.ochre,false);stool(paper,26.15,-2.05);
  solid(box(paper,p.wood,23.63,.63,0,.65,1.18,3.6),'paper flower supply cabinet');
  box(paper,p.woodLight,23.99,.65,0,.045,1.02,3.36);
  for(const zz of [-1.16,0,1.16]){box(paper,p.wood,24.02,.65,zz,.04,.88,.025);mesh(paper,sphere,p.gold,24.055,.7,zz+.23,.025,.025,.025);}
  shelf(paper,23.45,1.67,0,4);shelf(paper,23.45,2.35,0,4);
  for(let i=0;i<7;i++){
    const zz=-1.65+i*.53;vase(paper,23.48,1.74,zz,.11,i%2?p.teal:p.terra,i%3!==0);
    box(paper,[p.pink,p.purple,p.paperTeal][i%3],23.45,2.44,zz,.26,.075,.33);
  }
  // Completed flowers and cut-through paper show the workshop's purpose from the door.
  line(paper,p.wood,[v(23.4,2.85,-2),v(23.52,2.65,0),v(23.4,2.85,2)],.012);
  for(let i=0;i<9;i++)paperFlag(paper,23.56,2.75,-1.75+i*.44,i,.83).rotation.y=Math.PI/2;
  for(let i=0;i<6;i++)bloom(paper,23.95,1.29,-1.5+i*.6,.17,i%2?p.pink:p.orange);
  vase(paper,27.7,0,1.88,.26,p.teal);table(paper,25.2,1.73,1.75,.6,.83);
  for(let i=0;i<7;i++)bloom(paper,24.55+i*.21,.91,1.72,.14,i%3?p.orange:p.pink);
  actor(0,24.75,-29.12,Math.PI,p.paperTeal,20,'paper');
  actor(0,25.45,-26.98,0,p.ochre,21,'flowers');
  paperTable.name='Paper cutting and folding table';

  const kitchen=shell(-21.4,7.7,p.ochre,'Open bread and family kitchen');
  textile(kitchen,26.2,0,3.7,1.35,p.cloth);
  table(kitchen,25.65,1.59,2.4,.8,.92);
  box(kitchen,p.cream,25.55,.93,1.58,1.7,.025,.75);
  box(kitchen,p.woodLight,25.15,.961,1.52,.75,.045,.5);
  for(let i=0;i<3;i++)bread(kitchen,25.85+i*.28,.95,1.57,.115);
  mesh(kitchen,sphere,p.icing,25.15,1.015,1.52,.15,.055,.12);
  cylinder(kitchen,p.terra,24.77,1.03,1.72,.12,.16);cylinder(kitchen,p.icing,24.77,1.12,1.72,.1,.02);
  solid(box(kitchen,p.terra,23.82,.64,1.58,1.12,1.2,1.28),'family kitchen masonry stove');
  box(kitchen,p.cream,23.82,1.27,1.58,1.2,.09,1.35);
  for(const zz of [1.25,1.85]){
    cylinder(kitchen,p.iron,23.86,1.33,zz,.22,.035);
    const pot=cylinder(kitchen,p.iron,23.85,1.48,zz,.18,.26);solid(pot,'kitchen cooking pot');
    cylinder(kitchen,p.gold,23.85,1.62,zz,.19,.035);cylinder(kitchen,p.wood,23.85,1.66,zz,.045,.055);
    for(const side of [-1,1])box(kitchen,p.iron,23.85+side*.23,1.5,zz,.13,.035,.06);
  }
  box(kitchen,p.wood,24.39,.67,1.57,.04,.65,.76);box(kitchen,p.gold,24.43,.91,1.57,.035,.035,.5);
  solid(box(kitchen,p.wood,23.55,.66,-.8,.57,1.24,2.4),'family kitchen hutch');
  shelf(kitchen,23.45,1.68,-.8,2.6);shelf(kitchen,23.45,2.4,-.8,2.6);
  for(let i=0;i<5;i++){
    const zz=-1.8+i*.49;vase(kitchen,23.48,1.75,zz,.105,i%2?p.teal:p.cream,false);
    cylinder(kitchen,p.terra,23.48,2.51,zz,.13,.12);cylinder(kitchen,p.cream,23.48,2.59,zz,.12,.025);
  }
  for(let i=0;i<4;i++)bread(kitchen,23.72,1.31,-1.58+i*.43,.15);
  portrait(kitchen,23.25,2.05,.64,2,.48,.63);
  line(kitchen,p.iron,[v(23.35,2.13,1.1),v(23.35,2.13,2.15)],.016);
  for(let i=0;i<3;i++){
    const zz=1.28+i*.32;line(kitchen,p.wood,[v(23.4,2.1,zz),v(23.4,1.78,zz)],.018);
    mesh(kitchen,sphere,p.woodLight,23.4,1.71,zz,.025,.1,.055);
  }
  stool(kitchen,27.55,1.85);vase(kitchen,27.75,0,-1.9,.23,p.terra);
  box(kitchen,p.cloth,26.5,.78,2.12,.57,.6,.025);
  for(let i=0;i<5;i++)box(kitchen,p.cream,26.28+i*.11,.79,2.145,.025,.55,.012);
  actor(1,25.55,-20.42,0,p.cream,22,'bread');
  actor(1,24.65,-22.8,-Math.PI/2,p.rose,23,'carry');

  const portraits=shell(-13.9,6.5,p.teal,'Open portrait and garland preparation home');
  textile(portraits,26.1,0,3.85,1.32,p.rose);
  table(portraits,25.1,-1.58,2.75,.85,.9);
  box(portraits,p.cloth,25.05,.912,-1.58,1.8,.025,.89);
  for(let i=0;i<9;i++){
    bloom(portraits,24.05+i*.26,.97,-1.55,.13,i%3?p.orange:p.yellow);
    line(portraits,p.woodLight,[v(23.95,.963,-1.56),v(26.28,.963,-1.56)],.008);
  }
  portrait(portraits,24.3,1.29,-1.78,1,.36,.46);
  portrait(portraits,25.13,1.27,-1.85,0,.32,.42);
  solid(box(portraits,p.wood,23.62,.63,0,.66,1.18,3.1),'portrait home family sideboard');
  box(portraits,p.cloth,23.65,1.24,0,.72,.04,3.18);
  for(const [zz,yy,index] of [[0,2.15,0],[-1.17,2.05,1],[1.17,2.05,2]])portrait(portraits,23.28,yy,zz,index,.62,.82);
  for(const zz of [-1.15,1.15])vase(portraits,23.68,1.27,zz,.14,p.terra);
  for(let i=0;i<11;i++)bloom(portraits,23.73,1.31,-1.35+i*.27,.11);
  solid(box(portraits,p.wood,25.2,.43,1.99,2.5,.72,.59),'portrait home family bench');
  solid(box(portraits,p.wood,25.2,.99,2.23,2.5,.5,.09),'portrait home bench back');
  box(portraits,p.paperTeal,25.2,.82,1.97,2.4,.13,.54);
  for(const xx of [24.45,25.85])box(portraits,p.cloth,xx,1.05,2.1,.43,.35,.14);
  vase(portraits,27.8,0,1.89,.23,p.ochre);stool(portraits,26.65,-2.05);
  line(portraits,p.wood,[v(23.4,2.9,-2),v(23.48,2.62,0),v(23.4,2.9,2)],.015);
  for(let i=0;i<15;i++)bloom(portraits,23.48,2.68+Math.abs(i-7)*.03,-1.89+i*.27,.11,i%4?p.orange:p.pink);
  actor(2,25.6,-14.92,Math.PI,p.ochre,24,'portrait');
  actor(2,24.85,-12.8,0,p.pink,25,'flowers');

  // Street preparations use the avenue's east edge, never the home approach at x31.
  const street=new T.Group();street.name='Neighbors preparing the street';architecture.add(street);
  const ladder=new T.Group();ladder.position.set(40,-.01,-23.65);street.add(ladder);ladder.rotation.z=.16;
  for(const zz of [-.32,.32])solid(box(ladder,p.woodLight,0,1.49,zz,.085,2.98,.085),'garland preparation ladder rail');
  for(let i=0;i<9;i++)solid(box(ladder,p.wood,0,.22+i*.31,0,.09,.055,.68),'garland preparation ladder rung');
  line(street,p.wood,[v(40.5,3.05,-24.7),v(39.7,2.85,-23.6),v(38.7,2.65,-23.35)],.014);
  for(let i=0;i<10;i++)bloom(street,40.45-i*.19,3.02-i*.039,-24.64+i*.14,.12,i%3?p.orange:p.pink);
  actor(3,39.92,-23.56,Math.PI/2,p.paperTeal,26,'garland',.91);
  actor(3,38.9,-23.45,Math.PI/2,p.rose,27,'carry');
  const cart=new T.Group();cart.position.set(38.9,0,-18.35);street.add(cart);solid(cart,'street flower preparation cart');
  box(cart,p.wood,0,.63,0,1.24,.58,.75);box(cart,p.woodLight,0,.94,0,1.34,.085,.87);
  for(const xx of [-.51,.51])for(const zz of [-.39,.39]){
    const wheel=mesh(cart,ring,p.iron,xx,.28,zz,.24,.24,.24);wheel.rotation.y=Math.PI/2;
    cylinder(cart,p.gold,xx,.28,zz,.045,.08).rotation.z=Math.PI/2;
  }
  for(let i=0;i<5;i++)vase(cart,-.48+i*.24,.99,0,.095,i%2?p.terra:p.teal);
  for(const zz of [-.28,.28])line(cart,p.wood,[v(-.5,.7,zz),v(-1.01,.95,zz)],.035);
  actor(3,37.72,-18.35,Math.PI/2,p.ochre,28,'carry');
  actor(3,39.72,-18.2,-Math.PI/2,p.cream,29,'flowers');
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

  return {colliders,update(time:number,motion:boolean,camera:T.Vector3) {
    clusters.forEach(cluster=>{cluster.group.visible=camera.distanceToSquared(cluster.center)<cluster.radius*cluster.radius;});
    if(!motion)return;
    for(const {rig,activity,phase,armX,elbowX,torsoX,cluster} of actors){
      if(!clusters[cluster].group.visible)continue;
      const t=time*.72+phase,work=Math.sin(t)*.075;
      rig.head.rotation.y=Math.sin(t*.52)*.13;rig.head.rotation.x=activity==='paper'||activity==='bread'?.15+work*.2:work*.3;
      rig.torso.rotation.x=torsoX+work*.14;rig.torso.rotation.z=Math.sin(t*.55)*.012;
      for(let i=0;i<2;i++){
        rig.arms[i].rotation.x=armX[i]+Math.sin(t+i*.8)*(activity==='garland'?.055:.08);
        rig.elbows[i].rotation.x=elbowX[i]+Math.sin(t+i*.9)*(activity==='bread'?.14:.09);
      }
    }
  }};
}
