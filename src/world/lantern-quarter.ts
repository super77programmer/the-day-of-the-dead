import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {ball,box,cylinder,line,mesh,person} from './objects';

/** An original hillside market: the bridge and the court share the street's ground plane. */
export function buildLanternQuarter(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const district=new T.Group();district.name='Lantern Quarter architecture';staticRoot.add(district);
  const living=new T.Group();living.name='Lantern Quarter residents';dynamic.add(living);
  const solid=(object:T.Object3D,name:string)=>{object.userData.solid=name;return object;};
  const lowSphere=new T.SphereGeometry(1,5,3);
  const potGeo=new T.CylinderGeometry(.72,1,1,10);
  const rimGeo=new T.TorusGeometry(1,.12,5,12);
  const lanternGeo=new T.CylinderGeometry(.8,.66,1,8);
  const paper=paperTexture();paper.colorSpace=T.SRGBColorSpace;
  const paperMats=[p.orange,p.pink,p.paperTeal,p.purple].map(m=>new T.MeshStandardMaterial({color:m.color,map:paper,alphaTest:.45,side:T.DoubleSide,roughness:1}));
  const paperGeo=new T.PlaneGeometry(.53,.68);

  function blossom(parent:T.Object3D,x:number,y:number,z:number,r=.13) {
    // A compact ruffled flower mass keeps long balcony garlands inexpensive.
    for(let i=0;i<5;i++){const a=i*Math.PI*.4;mesh(parent,lowSphere,i%2?p.orange:p.yellow,x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.45,z,r*.57,r*.48,r*.54);}
    mesh(parent,lowSphere,p.orange,x,y,z+r*.28,r*.5,r*.5,r*.45);
  }
  function flowerbox(parent:T.Object3D,x:number,y:number,z:number,w:number) {
    box(parent,p.terra,x,y,z,w,.25,.38);
    box(parent,p.gold,x,y+.11,z+.2,w+.04,.05,.04);
    for(let i=0;i<Math.ceil(w/.22);i++)blossom(parent,x-w*.44+i*.22,y+.21+Math.sin(i*1.8)*.045,z+.05,.14);
    for(let i=0;i<3;i++)mesh(parent,lowSphere,p.green,x+(i-1)*w*.27,y+.07,z+.21,.1,.24,.055);
  }
  function pot(parent:T.Object3D,x:number,y:number,z:number,r=.24,color:T.Material=p.terra,flowers=false) {
    const body=mesh(parent,potGeo,color,x,y+r*.7,z,r,r*1.35,r);
    solid(body,flowers?'market flower pot':'ceramic pot');
    const rim=mesh(parent,rimGeo,p.gold,x,y+r*1.38,z,r*.73,r*.73,r*.73);rim.rotation.x=Math.PI/2;
    cylinder(parent,p.dark,x,y+r*1.39,z,r*.6,.015);
    if(flowers)for(let i=0;i<7;i++){const a=i*2.4;blossom(parent,x+Math.cos(a)*r*.65,y+r*1.8+Math.sin(i)*r*.2,z+Math.sin(a)*r*.65,r*.55);}
  }
  function lantern(parent:T.Object3D,x:number,y:number,z:number,s=.23) {
    cylinder(parent,p.iron,x,y+s*.63,z,s*.2,s*.25);
    mesh(parent,lanternGeo,p.flame,x,y,z,s,s*1.1,s);
    for(const yy of [-.56,.56])cylinder(parent,p.gold,x,y+s*yy,z,s*.83,s*.11);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;box(parent,p.wood,x+Math.cos(a)*s*.69,y,z+Math.sin(a)*s*.69,.025,s*1.22,.025);}
    cylinder(parent,p.gold,x,y-s*.8,z,s*.045,s*.4);
  }
  function railing(parent:T.Object3D,x:number,y:number,z:number,w:number) {
    box(parent,p.cream,x,y,z,w,.13,.28);
    box(parent,p.iron,x,y+.8,z,w,.055,.055);
    for(let xx=-w/2;xx<=w/2+.01;xx+=.36)box(parent,p.iron,x+xx,y+.43,z,.032,.77,.035);
  }
  function window(parent:T.Object3D,x:number,y:number,z:number,w=.9,h=1.3,balcony=false) {
    box(parent,p.cream,x,y,z,w+.18,h+.18,.13);
    box(parent,p.wood,x,y,z+.08,w,h,.06);
    box(parent,p.window,x,y,z+.12,w-.12,h-.12,.035);
    box(parent,p.woodLight,x,y,z+.16,.045,h,.04);
    box(parent,p.woodLight,x,y+.06,z+.16,w,.045,.04);
    // Open shutters create a silhouette beyond the flat facade.
    for(const side of [-1,1]){
      const shutter=box(parent,p.woodLight,x+side*(w*.62),y,z+.12,.18,h,.07);shutter.rotation.y=side*.3;
      for(const dy of [-.34,0,.34])box(parent,p.wood,x+side*(w*.62),y+dy*h*.6,z+.17,.15,.025,.025);
    }
    box(parent,p.cream,x,y-h*.5-.12,z+.08,w+.35,.13,.36).userData.solid='window sill';
    if(balcony){box(parent,p.cream,x,y-h*.5-.19,z+.34,w+.58,.14,.75);railing(parent,x,y-h*.5-.14,z+.68,w+.58);flowerbox(parent,x,y-h*.5+.13,z+.76,w+.26);}
  }
  function house(x:number,z:number,w:number,h:number,d:number,color:T.Material,rotation=0,variant=0) {
    const home=new T.Group();home.position.set(x,0,z);home.rotation.y=rotation;district.add(home);
    solid(box(home,color,0,h*.5,-d*.5,w,h,d),'lantern quarter house');
    box(home,p.terra,0,.32,.045,w,.64,.09);
    for(const yy of [h*.47,h-.15])box(home,p.cream,0,yy,.07,w+.15,.13,.2);
    box(home,p.terra,0,h+.05,-d*.5,w+.32,.18,d+.28);
    // Low roof parapets and corner piers make distinct stepped terraces.
    box(home,color,0,h+.38,-d+.1,w,.54,.18);
    for(const side of [-1,1]){
      box(home,color,side*(w*.5-.1),h+.38,-d*.5,.2,.54,d);
      box(home,p.cream,side*(w*.5-.1),h+.67,-d*.5,.27,.08,d+.1);
      box(home,p.cream,side*(w*.5-.16),h+.73,.03,.34,.34,.34);
    }
    railing(home,0,h+.14,.02,w-.3);
    const columns=w>4.3?[-w*.3,w*.3]:[0];
    for(const xx of columns)window(home,xx,h*.7,.1,w>4.3?.87:1.1,1.35,true);
    box(home,p.cream,0,1.25,.065,1.38,2.5,.16);
    box(home,p.dark,0,1.2,.16,1.13,2.4,.045);
    box(home,p.wood,0,1.12,.2,.94,2.24,.04);
    for(const xx of [-.28,0,.28])box(home,p.woodLight,xx,1.12,.235,.035,2.18,.025);
    ball(home,p.gold,.31,1.15,.29,.045);
    const lintel=mesh(home,new T.TorusGeometry(.57,.085,5,16,Math.PI),p.cream,0,2.38,.13);lintel.rotation.z=0;
    if(w>4.3)for(const side of [-1,1])window(home,side*w*.34,1.65,.1,.72,1.05);
    flowerbox(home,0,h+.32,.24,Math.min(w-1,2.3));
    lantern(home,-w*.4,2.76,.42,.19);
    if(variant%2===0){pot(home,w*.27,h+.15,-d*.48,.29,p.teal,true);pot(home,-w*.24,h+.15,-d*.65,.21,p.terra);}
    // The upper roof room varies in width, height and position on each home.
    if(variant%3!==1){
      const xx=(variant%2?-.13:.16)*w,rw=w*.46,rh=1.5+variant%3*.32;
      box(home,variant%2?p.rose:p.ochre,xx,h+rh*.5+.15,-d*.64,rw,rh,d*.52);
      box(home,p.terra,xx,h+rh+.22,-d*.64,rw+.23,.14,d*.52+.18);
      window(home,xx,h+rh*.52+.15,-d*.38,.6,.78);
    }
    const rear=new T.Group();rear.position.z=-d-.02;rear.rotation.y=Math.PI;home.add(rear);
    for(let y=1.7;y<h-.8;y+=2.6)for(const x of [-w*.27,w*.27])window(rear,x,y,0,.68,1.05);
    for(const side of [-1,1]){
      const flank=new T.Group();flank.position.set(side*(w/2+.02),0,-d*.5);flank.rotation.y=side*Math.PI/2;home.add(flank);
      for(let y=1.7;y<h-.8;y+=2.6)window(flank,0,y,0,.65,1.05);
    }
    return home;
  }

  // The canal is deliberately below the continuous walking deck.
  box(district,p.dark,21,-1.12,-51.5,12,.35,33);
  box(district,p.water,21,-.85,-51.5,11.6,.04,33);
  for(const xx of [15,26.7])for(const [zz,depth] of [[-60.5,15],[-41.6,15.8]]){
    box(district,p.stone,xx,-.44,zz,.52,.8,depth);
    box(district,p.cream,xx,.015,zz,.66,.11,depth);
  }
  // Reflected window streaks sit on the water rather than adding lights.
  for(let i=0;i<27;i++)box(district,i%3?p.gold:p.paperTeal,16.5+(i%6)*1.72,-.818,-66+(i*2.1)%30,.045+(i%3)*.024,.009,.24+(i%4)*.22);
  box(district,p.floor,38,-.12,-50,22,.28,28);
  box(district,p.stone,20.5,-.115,-51.5,15,.43,3);
  box(district,p.floor,20.5,.108,-51.5,15,.015,2.9);
  for(const zz of [-53.05,-49.95]){
    solid(box(district,p.cream,20.5,.38,zz,15,.52,.24),'marigold bridge parapet');
    solid(box(district,p.iron,20.5,1.16,zz,15,.065,.065),'marigold bridge handrail');
    for(let i=0;i<17;i++){
      const xx=13.1+i*.92;
      solid(box(district,p.iron,xx,.84,zz,.043,.62,.043),'marigold bridge baluster');
      blossom(district,xx,.78,zz,.145);
      blossom(district,xx+.24,.74,zz,.12);
    }
    for(const xx of [13.35,20.5,27.5]){
      solid(box(district,p.terra,xx,.66,zz,.42,1.1,.42),'bridge lantern pier');
      box(district,p.cream,xx,1.24,zz,.53,.12,.53);lantern(district,xx,1.61,zz,.24);
    }
  }
  // Flush paving bands lead visitors into the open court without raised steps.
  for(const zz of [-63.4,-36.6])box(district,p.terra,38,.026,zz,21,.016,.24);
  for(const xx of [27.5,48.5])box(district,p.terra,xx,.027,-50,.22,.018,27);
  for(let i=0;i<9;i++)box(district,p.cream,28+i*1.25,.031,-51.5,.22,.012,.7);
  const courtRim=mesh(district,new T.RingGeometry(2.5,2.64,40),p.cream,35,.036,-47.3);courtRim.rotation.x=-Math.PI/2;
  const courtInner=mesh(district,new T.RingGeometry(2.24,2.29,40),p.terra,35,.037,-47.3);courtInner.rotation.x=-Math.PI/2;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const tile=box(district,p.gold,35+Math.cos(a)*2.44,.039,-47.3+Math.sin(a)*2.44,.15,.012,.15);tile.rotation.y=a;}

  // The western homes frame the landing; eastern storefronts face across the court.
  house(28.8,-56.5,4.1,5.1,1.65,p.rose,Math.PI/2,0);
  house(28.8,-41.7,4.1,6.8,1.65,p.teal,Math.PI/2,1);
  house(42.35,-57.3,5.0,7.1,5.5,p.ochre,-Math.PI/2,2);
  house(42.35,-50.9,5.1,8.5,5.4,p.rose,-Math.PI/2,3);
  house(42.35,-44.3,5.0,6.3,5.5,p.teal,-Math.PI/2,4);
  house(33,-37.7,5.2,6.4,3.2,p.ochre,Math.PI,5);
  house(39,-37.7,5.5,8.2,3.3,p.blue,Math.PI,6);
  house(34,-60.9,5.5,5.8,3.1,p.teal,0,7);
  house(40.1,-60.9,5.6,7.5,3.1,p.rose,0,8);

  // A second and third rising layer replaces a flat horizon with an inhabited skyline.
  const backdrop=[
    [51.2,-39,5.1,10.1,5.6,0],[56.7,-40.4,4.4,13.5,5.3,1],[62,-42,5.3,17,5.4,2],
    [51.6,-47,4.8,12.2,5.8,3],[57,-48.9,4.5,16,5.5,4],[63,-51,5,20,5.7,5],
    [51.2,-56.2,5,10.8,5.8,6],[57.1,-57.8,5,14.6,5.4,7],[63,-60,5.1,18.2,5.2,8],
    [31.9,-67.4,5.3,9.2,5.2,9],[38,-68.5,5.3,12.2,5.4,10],[44.2,-70.4,5.3,15.8,5.2,11],
  ];
  const colors=[p.ochre,p.terra,p.rose,p.teal,p.blue];
  // Broad, deep masonry terraces connect the distant homes to the island.
  // Each course has its own footprint, so the skyline rests on a built hillside.
  for(const [xx,zz,ww,dd,top] of [
    [56.9,-40.7,17.6,9.8,-.13],[57.25,-50.5,18.3,10.1,-.25],
    [57.1,-60.4,18,10.3,-.12],[31.9,-69.5,6.4,11.5,-.18],
    [38.05,-70.1,6.5,12.5,-.3],[44.2,-70.8,6.5,13.9,-.16],
  ]){
    solid(box(district,p.stone,xx,top-.82,zz,ww,1.64,dd),'hillside retaining terrace');
    box(district,p.terra,xx,top-.13,zz,ww+.12,.14,dd+.12);
    box(district,p.cream,xx,top-.025,zz,ww+.18,.07,dd+.18);
    // Individual stone courses finish the exposed west and front retaining faces.
    for(let i=0;i<Math.floor(dd/.95);i++){
      box(district,p.wall,xx-ww*.5-.018,top-.73,zz-dd*.5+.5+i*.95,.045,.36,.72);
    }
    for(let i=0;i<Math.floor(ww/.95);i++){
      box(district,p.wall,xx-ww*.5+.5+i*.95,top-1.19,zz+dd*.5+.018,.73,.29,.045);
    }
  }
  for(const [xx,zz,ww,hh,dd,i] of backdrop){
    const home=house(xx,zz,ww,hh,dd,colors[i%colors.length],0,i);
    solid(box(home,p.stone,0,-.36,-dd*.5,ww+.42,.84,dd+.4),'hillside house foundation');
    box(home,p.cream,0,.015,-dd*.5,ww+.56,.09,dd+.52);
    box(home,p.terra,0,-.15,.23,ww+.45,.13,.075);
    for(let yy=3;yy<hh-3;yy+=2.6)for(const side of [-1,1])window(home,side*ww*.29,yy,.11,.69,1.05);
    // Side windows are important from the bridge's oblique approach.
    for(let yy=3;yy<hh-1;yy+=3){
      box(home,p.cream,-ww*.5-.02,yy,-dd*.48,.09,1.27,1.05);
      box(home,p.window,-ww*.5-.08,yy,-dd*.48,.035,1.08,.85);
      box(home,p.wood,-ww*.5-.11,yy,-dd*.48,.03,1.12,.04);
    }
  }

  function stall(x:number,z:number,w:number,color:T.Material,kind:'bread'|'pots'|'flowers',rotation=0) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;district.add(g);
    solid(box(g,p.wood,0,.62,0,w,1.12,.85),'lantern market counter');
    box(g,p.woodLight,0,1.23,0,w+.14,.14,1.04);
    box(g,color,0,.8,.445,w,.62,.035);
    for(const xx of [-w*.5,w*.5])solid(box(g,p.wood,xx,1.47,-.34,.09,2.9,.09),'market awning post');
    // Pitched striped canvas with a scalloped hanging edge.
    for(let i=0;i<8;i++){
      const xx=-w*.5+(i+.5)*w/8;
      const canopy=box(g,i%2?p.cream:color,xx,2.75,.04,w/8,.045,1.65);canopy.rotation.x=.15;
      box(g,i%2?p.cream:color,xx,2.47,.84,w/8,.35,.055);
      mesh(g,lowSphere,i%2?p.cream:color,xx,2.295,.84,w/16,.075,.03);
    }
    for(let i=0;i<6;i++){
      const xx=(i-2.5)*w*.135;
      if(kind==='pots'){pot(g,xx,1.32,.06,.15,i%2?p.teal:p.terra);}
      else if(kind==='flowers'){pot(g,xx,1.32,.06,.16,p.terra,true);}
      else {
        cylinder(g,p.cream,xx,1.34,.04,.19,.027);
        mesh(g,lowSphere,p.bread,xx,1.43,.04,.16,.09,.13);
        for(const side of [-1,1])mesh(g,lowSphere,p.icing,xx+side*.07,1.5,.04,.045,.018,.045);
      }
    }
    for(const xx of [-w*.36,w*.36])lantern(g,xx,2.18,.8,.16);
    box(g,p.woodLight,0,.26,.49,w-.15,.09,.13);
    return g;
  }
  stall(40.7,-56.6,3.25,p.purple,'pots',-Math.PI/2);
  stall(40.7,-40.7,3.4,p.terra,'bread',-Math.PI/2);
  stall(30.1,-58.1,2.3,p.teal,'flowers',Math.PI/2);
  for(const [xx,zz] of [[29.55,-55.2],[28.7,-44.2],[40.55,-53.3],[40.6,-43.5],[31.2,-39.1],[37.8,-59.8]]){
    pot(district,xx,.025,zz,.35,p.terra,true);
    pot(district,xx+.46,.025,zz+.14,.21,p.teal);
  }
  // Small stacks and food baskets live against the storefronts, clear of all lanes.
  for(const [xx,zz] of [[41.1,-58.8],[41.1,-46.7],[29.6,-60]]){
    solid(box(district,p.woodLight,xx,.31,zz,.64,.58,.62),'market crate');
    for(const yy of [.11,.29,.48])box(district,p.wood,xx,yy,zz+.32,.64,.035,.025);
    for(let i=0;i<7;i++)mesh(district,lowSphere,i%2?p.orange:p.yellow,xx+Math.sin(i*2.4)*.21,.65+(i%2)*.06,zz+Math.cos(i*2.4)*.2,.09,.085,.09);
  }

  // Lamps, cut paper and sagging strings define a luminous ceiling over the open plaza.
  const strands=[
    [29.15,-55.8,41.8,-55.8,4.5],[29.15,-48.5,41.8,-48.5,5.5],
    [29.15,-40.1,41.8,-40.1,4.7],[31,-60.1,40.4,-38.4,6.25],
  ];
  strands.forEach(([x1,z1,x2,z2,height],row)=>{
    const dx=x2-x1,dz=z2-z1;
    const position=(t:number)=>new T.Vector3(x1+dx*t,height-Math.sin(t*Math.PI)*.85,z1+dz*t);
    line(district,p.iron,[position(0),position(.25),position(.5),position(.75),position(1)],.014);
    for(let i=0;i<13;i++){
      const t=(i+.5)/13,pos=position(t);
      if(i%3===1)lantern(district,pos.x,pos.y-.26,pos.z,.18);
      else {
        const flag=mesh(district,paperGeo,paperMats[(i+row)%4],pos.x,pos.y-.36,pos.z);
        flag.rotation.y=-Math.atan2(dz,dx);flag.rotation.z=Math.sin(i*1.8)*.035;
      }
    }
  });
  // Taller lantern posts stay at the edges, leaving the court's view and floor open.
  for(const [xx,zz] of [[30,-54.8],[31.2,-40.2],[40.1,-59.4],[40.7,-38.7]]){
    solid(cylinder(district,p.iron,xx,1.65,zz,.075,3.3),'lantern post');
    cylinder(district,p.cream,xx,.18,zz,.23,.3);
    line(district,p.iron,[new T.Vector3(xx,3.24,zz),new T.Vector3(xx+.3,3.54,zz),new T.Vector3(xx+.65,3.36,zz)],.035);
    lantern(district,xx+.65,3.04,zz,.27);
  }

  const residents=[
    {x:39.35,z:-56.6,angle:-Math.PI/2,color:p.teal,hat:true},
    {x:39.6,z:-40.7,angle:Math.PI*.6,color:p.rose,hat:false},
    {x:30.05,z:-46.1,angle:Math.PI*.38,color:p.ochre,hat:true},
    {x:39.45,z:-44.9,angle:-Math.PI*.65,color:p.pink,hat:false},
  ].map((data,i)=>{
    const actor=person(p,data.color,data.hat,i);
    actor.group.position.set(data.x,.035,data.z);actor.group.rotation.y=data.angle;
    actor.arms[0].rotation.x=-.25;actor.elbows[0].rotation.x=-.8;
    actor.arms[1].rotation.z=.25;actor.elbows[1].rotation.x=-.55;
    actor.head.rotation.y=i%2?.17:-.12;living.add(actor.group);
    actor.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    return {actor,data};
  });
  const center=new T.Vector3(35,1.6,-49);
  return {update(time:number,motion:boolean,camera:T.Vector3) {
    living.visible=camera.distanceToSquared(center)<34*34;
    if(!living.visible||!motion)return;
    residents.forEach(({actor},i)=>{
      const phase=time*.85+i*1.7;
      actor.torso.rotation.z=Math.sin(phase)*.025;
      actor.torso.rotation.y=Math.sin(phase*.63)*.065;
      actor.head.rotation.y=Math.sin(phase*.7+i)*.17;
      actor.arms[0].rotation.x=-.25+Math.sin(phase)*.12;
      actor.elbows[0].rotation.x=-.8+Math.sin(phase*.8)*.12;
      actor.skirt.rotation.z=Math.sin(phase)*.023;
    });
  }};
}
