import * as T from 'three';
import type {Palette} from './materials';
import {box,candle,cylinder,line,mesh} from './objects';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildLivingHomes} from './living-homes';
import {buildRemembranceHosts} from './remembrance-hosts';

/** Original neighborhood and fictional cemetery, connected at the market's north lane. */
export function buildCityOfRemembrance(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const district=new T.Group();district.name='City of Remembrance';staticRoot.add(district);
  const street=new T.Group();street.name='Family avenue architecture';district.add(street);
  const cemetery=new T.Group();cemetery.name='Decorated cemetery';district.add(cemetery);
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const flowerGeo=new T.SphereGeometry(1,5,3),roundGeo=new T.SphereGeometry(1,8,6);
  const potGeo=new T.CylinderGeometry(.76,1,1,8),ringGeo=new T.TorusGeometry(1,.09,4,12);
  const leafGeo=new T.IcosahedronGeometry(1,1),archGeo=new T.TorusGeometry(1,.075,5,18,Math.PI);
  const pathGeo=new T.PlaneGeometry(1,1);
  const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

  function blossom(parent:T.Object3D,x:number,y:number,z:number,r=.13,material:T.Material=p.orange) {
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5;
      mesh(parent,flowerGeo,material,x+Math.cos(a)*r*.4,y+.02,z+Math.sin(a)*r*.4,r*.64,r*.48,r*.64);
    }
    mesh(parent,flowerGeo,p.yellow,x,y+r*.14,z,r*.45,r*.43,r*.45);
  }
  function flowers(parent:T.Object3D,x:number,y:number,z:number,w:number,d=.3) {
    for(let i=0;i<Math.ceil(w/.25);i++){
      const xx=x-w*.5+.13+i*.25;
      blossom(parent,xx,y+Math.sin(i*2.4)*.035,z,.14,i%4===1?p.yellow:p.orange);
      if(d>.35)blossom(parent,xx+.06,y+.015,z+d*.38,.12);
    }
  }
  function pot(parent:T.Object3D,x:number,z:number,r=.27,y=.05,material:T.Material=p.terra) {
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);
    solid(mesh(g,potGeo,material,0,r*.7,0,r,r*1.4,r),'remembrance flower pot');
    cylinder(g,p.gold,0,r*1.36,0,r*.8,.045);
    cylinder(g,p.dark,0,r*1.4,0,r*.68,.025);
    for(let i=0;i<7;i++){
      const a=i*2.4,rr=Math.sqrt(i/7)*r*.75;
      mesh(g,flowerGeo,p.leaf,Math.cos(a)*rr,r*1.54,Math.sin(a)*rr,r*.35,r*.17,r*.6);
      blossom(g,Math.cos(a)*rr,r*(1.8+(i%2)*.27),Math.sin(a)*rr,r*.46);
    }
  }
  function lantern(parent:T.Object3D,x:number,y:number,z:number,r=.2) {
    mesh(parent,new T.CylinderGeometry(.75,1,1,6),p.flame,x,y,z,r,r*1.35,r);
    for(const side of [-1,1])cylinder(parent,p.iron,x,y+side*r*.75,z,r*.93,r*.15);
    for(const side of [-1,1])box(parent,p.iron,x+side*r*.7,y,z,.025,r*1.5,.025);
    cylinder(parent,p.iron,x,y+r,z,r*.15,r*.3);
  }
  function window(parent:T.Object3D,x:number,y:number,z:number,w=.9,h=1.3) {
    box(parent,p.cream,x,y,z,w+.22,h+.23,.12);
    box(parent,p.wood,x,y,z+.08,w,h,.08);
    box(parent,p.window,x,y,z+.13,w-.12,h-.12,.035);
    box(parent,p.woodLight,x,y,z+.16,.045,h-.1,.035);
    box(parent,p.woodLight,x,y-.05,z+.16,w-.1,.045,.035);
    box(parent,p.cream,x,y-h*.5-.12,z+.06,w+.34,.1,.32);
    for(const side of [-1,1]){
      const shutter=box(parent,p.woodLight,x+side*w*.66,y,z+.1,w*.19,h,.07);shutter.rotation.y=side*.35;
      for(const yy of [-.33,0,.33])box(parent,p.wood,x+side*w*.66,y+yy*h,z+.15,w*.15,.027,.035);
    }
  }
  function balcony(parent:T.Object3D,x:number,y:number,z:number,w:number) {
    box(parent,p.cream,x,y,z,w,.13,.7);
    box(parent,p.iron,x,y+.68,z+.31,w,.045,.04);
    for(let xx=-w*.46;xx<=w*.46;xx+=.28)box(parent,p.iron,x+xx,y+.36,z+.31,.025,.64,.025);
    box(parent,p.terra,x,y+.16,z+.38,w*.76,.22,.28);
    flowers(parent,x,y+.32,z+.4,w*.76);
  }
  function house(x:number,z:number,w:number,h:number,d:number,color:T.Material,angle:number,variant:number) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;street.add(g);
    solid(box(g,color,0,h*.5,-d*.5,w,h,d),'family avenue house');
    box(g,p.terra,0,.32,.03,w,.64,.08);
    for(const yy of [h*.49,h-.1])box(g,p.cream,0,yy,.065,w+.13,.14,.16);
    box(g,p.terra,0,h+.05,-d*.5,w+.3,.19,d+.25);
    for(const side of [-1,1]){
      box(g,color,side*(w*.5-.08),h+.37,-d*.5,.17,.5,d);
      box(g,p.cream,side*(w*.5-.08),h+.65,-d*.5,.25,.08,d+.08);
    }
    box(g,color,0,h+.36,-d+.09,w,.5,.18);
    box(g,p.cream,0,h+.65,-d+.09,w+.16,.08,.23);
    box(g,p.wood,0,1.18,.08,1.05,2.36,.1);
    box(g,p.dark,0,1.24,.145,.82,2.18,.035);
    box(g,p.woodLight,-.28,1.13,.18,.12,2.15,.03);
    box(g,p.woodLight,.28,1.13,.18,.12,2.15,.03);
    box(g,p.gold,.26,1.18,.21,.055,.055,.035);
    const arch=mesh(g,archGeo,p.cream,0,2.41,.14,.64,.64,.64);
    arch.scale.y=.7;
    for(const xx of [-w*.3,w*.3])window(g,xx,1.6,.07,.68,1.1);
    for(const xx of [-w*.25,w*.25])window(g,xx,h*.74,.07,.79,1.22);
    balcony(g,0,h*.74-.8,.24,w*.74);
    // The shallow open porch belongs to the home, rather than enclosing the street.
    box(g,p.woodLight,0,2.65,.64,w*.78,.1,1.15);
    for(const xx of [-w*.36,w*.36])solid(box(g,p.wood,xx,1.33,1.05,.075,2.66,.075),'avenue porch column');
    for(let i=0;i<9;i++)box(g,i%2?p.terra:p.cream,-w*.39+(i+.5)*w*.78/9,2.53,1.2,w*.78/9,.2,.045);
    lantern(g,-w*.38,2.1,.22,.17);
    const roomW=w*.47,roomH=1.25+variant%3*.25,roomX=(variant%2?-.14:.18)*w;
    box(g,variant%2?p.ochre:p.rose,roomX,h+roomH*.5+.15,-d*.67,roomW,roomH,d*.46);
    box(g,p.terra,roomX,h+roomH+.2,-d*.67,roomW+.22,.13,d*.46+.16);
    window(g,roomX,h+roomH*.5+.15,-d*.43,.58,.66);
    for(let i=0;i<3;i++){
      const xx=-w*.24+i*w*.24;
      cylinder(g,p.terra,xx,h+.27,-d*.2,.18,.34);
      blossom(g,xx,h+.52,-d*.2,.19);
    }
    return g;
  }
  function bench(parent:T.Object3D,x:number,z:number,angle=0,w=1.9) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);
    for(const xx of [-w*.38,w*.38]){
      solid(box(g,p.iron,xx,.31,0,.065,.61,.52),'remembrance bench leg');
      box(g,p.iron,xx,.77,-.21,.045,1.05,.045);
      box(g,p.iron,xx,.74,.04,.045,.055,.5);
    }
    solid(box(g,p.wood,0,.52,0,w,.1,.52),'remembrance bench seat');
    for(const zz of [-.16,0,.16])box(g,p.woodLight,0,.585,zz,w,.045,.13);
    solid(box(g,p.wood,0,.95,-.23,w,.65,.07),'remembrance bench back');
    for(const yy of [.76,.97,1.17])box(g,p.woodLight,0,yy,-.18,w,.14,.035);
    return g;
  }
  function tree(parent:T.Object3D,x:number,z:number,h:number,r:number,variant=0) {
    const trunk=solid(cylinder(parent,p.wood,x,h*.35,z,.2+r*.035,h*.7),'remembrance tree trunk');trunk.rotation.z=.035;
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5+variant*.8;
      line(parent,p.wood,[vec(x,h*.42,z),vec(x+Math.cos(a)*r*.4,h*.65,z+Math.sin(a)*r*.4),vec(x+Math.cos(a)*r*.65,h*.8,z+Math.sin(a)*r*.65)],.095);
    }
    for(let i=0;i<9;i++){
      const a=i*2.4,rr=(i%3)*r*.34;
      const crown=mesh(parent,leafGeo,i%3===0?p.leaf:p.green,x+Math.cos(a)*rr,h+Math.sin(i*2.3)*.35,z+Math.sin(a)*rr,r*.68,r*.47,r*.72);
      crown.rotation.set(i*.19,i*.7,i*.1);
    }
    cylinder(parent,p.terra,x,.11,z,.75,.16);
    for(let i=0;i<10;i++){const a=i*Math.PI*.2;blossom(parent,x+Math.cos(a)*.59,.22,z+Math.sin(a)*.59,.13);}
  }

  // The continuous supported deck has a separately supported, unobstructed connector.
  box(district,p.floor,46.5,-.11,-20.15,39,.3,34.7);
  box(district,p.floor,30,-.1,-36.5,1.6,.28,7);
  box(street,p.terra,27.28,.052,-20.15,.16,.025,34.4);
  box(street,p.terra,35.5,.052,-3.12,16.5,.025,.18);
  // Inset bands, irregular cobbles and radial tiles give the open avenues a human scale.
  for(const xx of [32.1,40.9])box(street,p.cream,xx,.052,-20.8,.13,.02,25);
  for(let row=0;row<24;row++)for(let col=0;col<2;col++){
    const tile=box(street,(row+col)%3?p.terra:p.cream,32.8+col*7.3,.06,-32+row*1.14,.24,.018,.44);
    tile.rotation.y=(row%3-1)*.11;
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const tile=box(street,i%2?p.cream:p.terra,36+Math.cos(a)*3.5,.061,-15.3+Math.sin(a)*3.5,.18,.018,.58);tile.rotation.y=-a;
  }
  // Houses fill the perimeter; nothing is placed over the older market's north homes.
  house(29.35,-6.9,4.5,8.2,2.05,p.blue,Math.PI/2,3);
  house(34.6,-6.1,4.7,5.8,2.9,p.ochre,Math.PI,4);
  house(40.25,-6.1,4.7,7.2,2.9,p.rose,Math.PI,5);
  house(40.25,-30.8,4.8,6.6,2.5,p.teal,0,6);
  for(const [x,z] of [[30.3,-24.7],[30.3,-17.5],[30.4,-10.1],[42.1,-7.7],[37.1,-7.5]])pot(street,x,z,.29);

  // A real bicycle leans by a porch: thin tubes and spokes retain its airy silhouette.
  function bicycle(x:number,z:number,angle=0) {
    const g=new T.Group();street.add(g);g.position.set(x,.08,z);g.rotation.y=angle;
    solid(g,'parked bicycle');
    const a=vec(-.63,.39,0),b=vec(.63,.39,0),crank=vec(0,.37,0),saddle=vec(-.22,.9,0),handle=vec(.42,.93,0);
    for(const xx of [-.63,.63]){
      const wheel=mesh(g,ringGeo,p.iron,xx,.39,0,.39,.39,.39);
      for(let i=0;i<6;i++){const t=i*Math.PI/3;line(g,p.gold,[vec(xx,.39,0),vec(xx+Math.cos(t)*.37,.39+Math.sin(t)*.37,0)],.009);}
      wheel.rotation.z=.12;
    }
    for(const points of [[a,saddle,crank,a],[crank,handle,saddle],[b,handle],[crank,b]])line(g,p.paperTeal,points,.027);
    box(g,p.wood,saddle.x,saddle.y+.055,0,.3,.06,.2);
    line(g,p.iron,[handle,vec(.43,1.07,0),vec(.53,1.08,.2)],.024);
    line(g,p.iron,[crank,vec(.03,.29,.16),vec(.17,.29,.16)],.018);
    box(g,p.woodLight,.7,.86,.03,.38,.3,.38);
    flowers(g,.7,1.03,.03,.35);
  }
  bicycle(30.25,-19.6,Math.PI/2);
  bicycle(38.55,-7.4,.12);

  function flowerStall(x:number,z:number,angle:number) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;street.add(g);
    solid(box(g,p.wood,0,.58,0,2.25,1.08,.77),'avenue flower stall');
    box(g,p.woodLight,0,1.17,0,2.43,.13,.94);
    for(const xx of [-1.13,1.13])solid(box(g,p.wood,xx,1.36,-.29,.07,2.72,.07),'flower stall canopy post');
    for(let i=0;i<9;i++){
      const canopy=box(g,i%2?p.cream:p.purple,-1.2+(i+.5)*2.4/9,2.62,.08,2.4/9,.05,1.6);canopy.rotation.x=.14;
      box(g,i%2?p.cream:p.purple,-1.2+(i+.5)*2.4/9,2.35,.87,2.4/9,.3,.045);
    }
    for(let i=0;i<5;i++){
      const xx=(i-2)*.43;
      mesh(g,potGeo,i%2?p.teal:p.terra,xx,1.35,.02,.17,.3,.17);
      for(let j=0;j<5;j++)blossom(g,xx+Math.cos(j*2.4)*.13,1.59+(j%2)*.07,.02+Math.sin(j*2.4)*.13,.11);
    }
    for(const xx of [-.8,.8])lantern(g,xx,2.16,.68,.15);
    pot(g,-1.4,.35,.28);pot(g,1.4,.25,.32);
  }
  flowerStall(40.5,-26.1,-Math.PI/2);
  flowerStall(40.8,-12.7,-Math.PI/2);
  bench(street,32.6,-12.8,Math.PI/2,2.1);
  bench(street,37.7,-10.3,Math.PI,2.1);
  tree(street,32.6,-10.6,5.8,2,1);
  tree(street,40.7,-16.8,6.2,2.05,2);

  // Four children play an original ring-and-stepping-stone courtyard game.
  const gameCenter=vec(35.7,.07,-16.4);
  const gameRing=mesh(street,new T.RingGeometry(1.55,1.61,32),p.cream,gameCenter.x,gameCenter.y,gameCenter.z);gameRing.rotation.x=-Math.PI/2;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const tile=box(street,[p.teal,p.rose,p.ochre,p.blue][i%4],gameCenter.x+Math.cos(a)*1.09,.078,gameCenter.z+Math.sin(a)*1.09,.38,.018,.38);tile.rotation.y=-a;
    const inset=mesh(street,new T.RingGeometry(.08,.095,10),p.cream,tile.position.x,.09,tile.position.z);inset.rotation.x=-Math.PI/2;
  }
  const playBall=mesh(new T.Group(),roundGeo,p.ochre,35.7,.22,-16.4,.16,.16,.16);
  const playDynamic=playBall.parent as T.Group;playDynamic.name='Courtyard play ball';dynamic.add(playDynamic);playBall.castShadow=false;

  // Upper strings make a festive ceiling while leaving the whole street at eye level open.
  for(const [z,height] of [[-27.5,4.8],[-19.8,5],[-10,4.7]]){
    const points=[vec(29.45,height,z),vec(35.2,height-.7,z+.2),vec(41.8,height-.1,z)];line(street,p.iron,points,.012);
    for(let i=0;i<15;i++){
      const t=(i+.5)/15,xx=29.45+t*12.35,yy=height-Math.sin(t*Math.PI)*.7;
      if(i%4===1)lantern(street,xx,yy-.2,z,.16);
      else {
        const flag=new T.Shape();flag.moveTo(-.24,0);flag.lineTo(.24,0);flag.lineTo(.24,-.55);flag.lineTo(.12,-.62);flag.lineTo(0,-.55);flag.lineTo(-.12,-.62);flag.lineTo(-.24,-.55);flag.closePath();
        for(const dx of [-.12,.12]){const hole=new T.Path();hole.absellipse(dx,-.22,.045,.065,0,Math.PI*2,true);flag.holes.push(hole);}
        mesh(street,new T.ShapeGeometry(flag),[p.orange,p.pink,p.paperTeal,p.purple][i%4],xx,yy-.06,z).rotation.y=i%2?Math.PI:0;
      }
    }
  }

  // Low cemetery boundary: its two wings leave a 4.9m opening along the main path.
  function fence(x:number,z:number,length:number,angle:number) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;cemetery.add(g);
    solid(box(g,p.wall,0,.28,0,length,.5,.25),'cemetery boundary plinth');
    box(g,p.cream,0,.55,0,length+.06,.1,.32);
    solid(box(g,p.iron,0,1.22,0,length,.045,.045),'cemetery fence upper rail');
    for(let xx=-length*.5+.12;xx<length*.5;xx+=.3){
      solid(box(g,p.iron,xx,.94,0,.025,.73,.025),'cemetery fence picket');
      mesh(g,roundGeo,p.gold,xx,1.35,0,.035,.08,.035);
    }
  }
  fence(44,-29.25,11.5,Math.PI/2);fence(44,-11,14.8,Math.PI/2);
  fence(54.8,-34.85,21.4,0);fence(65.5,-19.2,31.3,Math.PI/2);fence(54.75,-3.55,21.5,0);
  for(const zz of [-23.65,-18.35]){
    solid(box(cemetery,p.terra,44,1.68,zz,.52,3.28,.52),'cemetery entrance pier');
    box(cemetery,p.cream,44,3.38,zz,.72,.18,.72);
    lantern(cemetery,44,3.8,zz,.28);
    for(let i=0;i<10;i++)blossom(cemetery,43.69,.4+i*.28,zz,.16);
  }
  const gateArch=new T.Group();gateArch.position.set(44,0,-21);gateArch.rotation.y=Math.PI/2;cemetery.add(gateArch);
  const gateCurve=mesh(gateArch,new T.TorusGeometry(2.65,.12,6,24,Math.PI),p.iron,0,3.22,0);gateCurve.scale.y=.42;
  for(let i=0;i<20;i++){
    const a=i*Math.PI/19;
    blossom(gateArch,Math.cos(a)*2.65,3.22+Math.sin(a)*1.11,.03,.17);
  }
  // Open gate leaves sit against the side wings rather than crossing the doorway.
  for(const zz of [-24.7,-17.3]){
    box(cemetery,p.iron,44,1.04,zz,.06,1.3,1.6);
    box(cemetery,p.gold,43.96,1.04,zz,.015,.04,1.46);
    for(let i=0;i<5;i++)box(cemetery,p.gold,43.96,1.04,zz-.65+i*.32,.018,1.1,.022);
  }
  // Flush limestone paths branch from the gate into the memorial garden.
  box(cemetery,p.wall,54.4,.055,-21,20.7,.025,2.6);
  box(cemetery,p.wall,54,.057,-15.2,2.65,.026,14.2);
  box(cemetery,p.wall,49.8,.055,-10.9,9,.024,1.35);
  const branch=box(cemetery,p.wall,56.4,.06,-12.6,6.5,.026,1.6);branch.rotation.y=-Math.PI/4;
  for(const zz of [-22.39,-19.61])box(cemetery,p.terra,54.4,.077,zz,20.7,.018,.08);
  for(let i=0;i<16;i++){
    const xx=44.8+i*1.22;
    for(const zz of [-22.1,-19.9])blossom(cemetery,xx,.115,zz,.095,i%3?p.orange:p.yellow);
  }

  function portrait(parent:T.Object3D,x:number,y:number,z:number,variant:number) {
    box(parent,p.wood,x,y,z,.39,.51,.065);box(parent,p.gold,x,y,z+.04,.33,.45,.025);
    box(parent,variant%2?p.teal:p.blue,x,y,z+.057,.28,.4,.012);
    mesh(parent,roundGeo,p.woodLight,x,y+.065,z+.076,.064,.087,.018);
    mesh(parent,roundGeo,p.wood,x,y+.1,z+.071,.07,.07,.018);
    mesh(parent,roundGeo,variant%2?p.rose:p.cream,x,y-.1,z+.075,.11,.09,.012);
    mesh(parent,roundGeo,p.woodLight,x,y+.045,z+.085,.055,.07,.015);
  }
  function grave(x:number,z:number,variant:number) {
    const g=new T.Group();g.position.set(x,0,z);cemetery.add(g);g.name=`Fictional decorated grave ${variant+1}`;
    if(variant===16)g.rotation.y=-Math.PI/2;
    const w=1.15+(variant%3)*.15,d=2.04+(variant%2)*.3;
    solid(box(g,variant%3===0?p.terra:p.stone,0,.16,0,w,.24,d),'decorated grave stone');
    box(g,p.cream,0,.29,0,w+.1,.065,d+.1);
    box(g,variant%2?p.terra:p.wall,0,.33,0,w-.17,.025,d-.16);
    const headZ=-d*.5+.12;
    if(variant%4===0){
      solid(box(g,p.cream,0,.98,headZ,.16,1.35,.17),'grave memorial cross');
      solid(box(g,p.cream,0,1.28,headZ,.81,.15,.17),'grave memorial cross arm');
      for(let i=0;i<5;i++)blossom(g,0,.6+i*.2,headZ+.11,.095);
    }else if(variant%4===1){
      solid(box(g,p.wall,0,.82,headZ,w*.78,.98,.19),'rounded grave marker');
      const cap=mesh(g,roundGeo,p.wall,0,1.26,headZ,w*.39,.31,.095);solid(cap,'rounded grave marker crown');
      box(g,p.cream,0,.83,headZ+.11,w*.61,.65,.025);
    }else if(variant%4===2){
      solid(box(g,p.terra,0,.84,headZ,w*.83,1,.24),'tiled grave marker');
      for(const xx of [-w*.29,w*.29])for(let yy=.49;yy<1.2;yy+=.2)box(g,p.paperTeal,xx,yy,headZ+.13,.14,.14,.025);
      box(g,p.cream,0,.86,headZ+.14,w*.42,.71,.025);
    }else{
      solid(box(g,p.stone,0,.65,headZ,w*.82,.62,.24),'low grave marker');
      box(g,p.cream,0,.96,headZ,w*.94,.08,.31);
    }
    for(const xx of [-w*.44,w*.44])for(let i=0;i<8;i++)blossom(g,xx,.37,-d*.43+i*d*.12,.11);
    flowers(g,0,.38,d*.42,w*.82);
    portrait(g,0,.65,headZ+.25,variant);
    for(const xx of [-w*.3,w*.3])candle(g,p,xx,.37,d*.28,.2+variant%3*.045);
    cylinder(g,p.terra,w*.29,.47,-d*.15,.12,.23);
    blossom(g,w*.29,.63,-d*.15,.17);
    if(variant%3===1){
      cylinder(g,p.cream,-w*.2,.39,0,.14,.03);
      mesh(g,roundGeo,p.bread,-w*.2,.46,0,.12,.065,.1);
      box(g,p.icing,-w*.2,.51,0,.14,.024,.025);
    }
    if(variant%3===2){
      cylinder(g,p.teal,-w*.21,.47,.05,.09,.22);
      const handle=mesh(g,ringGeo,p.teal,-w*.1,.48,.05,.075,.075,.075);handle.rotation.y=Math.PI/2;
    }
  }
  const graveSites=[
    [47.7,-31.5],[52.05,-31.5],[56.5,-31.5],[61.25,-31.5],
    [47.6,-26.7],[51.9,-26.7],[56.5,-26.7],[61.3,-26.7],
    [47.6,-16.6],[50.4,-16.6],[58.8,-16.4],[62.4,-16.6],
    [47.6,-7.6],[51.5,-7.6],[62.5,-11.7],
    [47.6,-12.1],[60.9,-9.85],
  ];
  graveSites.forEach(([x,z],i)=>grave(x,z,i));
  tree(cemetery,46.2,-33.15,6.5,2.3,0);tree(cemetery,63.6,-33,7.4,2.6,1);
  tree(cemetery,63.8,-18.9,6.5,2.25,2);tree(cemetery,46.3,-5.2,6.4,2.15,3);
  tree(cemetery,64,-4.9,7.6,2.5,4);
  bench(cemetery,46.6,-24.2,Math.PI/2,1.8);
  bench(cemetery,58.7,-28.8,0,2.1);
  bench(cemetery,49.1,-5.15,Math.PI,2.2);
  for(const [x,z] of [[45.6,-18],[45.6,-24.1],[52.1,-24.1],[59.1,-23.7],[57.3,-9.1],[62.7,-8.8]])pot(cemetery,x,z,.26);

  // The open memorial pavilion is a place to sit together, with no closed facade.
  const pavilion=new T.Group();pavilion.position.set(60.5,0,-6.2);cemetery.add(pavilion);pavilion.name='Open family memorial pavilion';
  box(pavilion,p.cream,0,.065,0,5.2,.08,4.4);
  for(const xx of [-2.25,2.25])for(const zz of [-1.8,1.8]){
    solid(box(pavilion,p.terra,xx,1.56,zz,.18,3,.18),'memorial pavilion column');
    box(pavilion,p.cream,xx,.23,zz,.34,.32,.34);box(pavilion,p.cream,xx,3.05,zz,.36,.22,.36);
  }
  for(const zz of [-1.8,1.8])box(pavilion,p.wood,0,3.12,zz,4.8,.2,.19);
  for(const xx of [-2.25,2.25])box(pavilion,p.wood,xx,3.12,0,.18,.2,3.8);
  for(const side of [-1,1]){
    const roof=box(pavilion,p.terra,side*1.22,3.65,0,2.65,.13,4.7);roof.rotation.z=side*-.37;
    for(let i=0;i<13;i++){
      const tile=box(pavilion,i%3?p.terra:p.ochre,side*1.22,3.73,-2.2+i*.36,2.66,.06,.045);tile.rotation.z=side*-.37;
    }
  }
  cylinder(pavilion,p.gold,0,4.2,0,.13,.32);
  bench(pavilion,0,-1.35,0,2.7);
  const table=solid(box(pavilion,p.wood,1.45,.68,-.7,.9,1.2,.55),'pavilion remembrance table');
  box(pavilion,p.cloth,1.45,1.3,-.7,1,.035,.65);portrait(pavilion,1.45,1.64,-.75,1);
  candle(pavilion,p,1.12,1.32,-.55,.26);pot(pavilion,1.75,-.6,.16,1.32);
  table.name='Fictional family remembrance table';
  lantern(pavilion,0,2.72,0,.25);

  // A restrained inhabited horizon grows from masonry terraces beyond the walkable garden.
  const skyline=new T.Group();skyline.name='Distant city terraces';district.add(skyline);
  for(const [x,z,w,d,top] of [
    [71.2,-17.2,9,38,1.3],[78,-15,6.8,40,3.7],[84.8,-10.5,7.3,40,7.1],
    [46.5,1.55,39,8.5,1.1],[49,8.6,41,6.4,3.7],
  ]){
    solid(box(skyline,p.stone,x,(top-2.4)*.5,z,w,top+2.4,d),'distant city retaining terrace');
    box(skyline,p.wall,x,top+.015,z,w+.08,.08,d+.08);
  }
  const horizonHomes=[
    [70.7,-30,4.6,6.8,3.8,1.3],[70.9,-21,5.1,8.7,3.6,1.3],
    [70.8,-11.5,4.7,7.2,3.8,1.3],[70.9,-2.3,4.5,6.4,3.7,1.3],
    [77.3,-27.4,4.4,9.4,3.8,3.7],[77.4,-17.4,5.3,11.8,3.8,3.7],
    [77.3,-7.5,4.7,9.2,3.8,3.7],[77.2,2.1,4.8,10.1,3.8,3.7],
    [84,-23.4,4.8,12.4,3.8,7.1],[84.1,-12.2,5.3,14.2,3.9,7.1],
    [84,-.8,5.1,11.1,3.8,7.1],
    [31.2,1.4,4.6,6.2,3.7,1.1],[37.2,1.7,4.7,8.3,3.5,1.1],
    [43.4,1.3,4.5,6.6,3.8,1.1],[49.6,1.8,4.8,8.8,3.5,1.1],
    [56,1.4,5.1,7.4,3.8,1.1],[38.5,7.2,5.2,9.8,4.1,3.7],
    [50.3,7,5.6,11.4,4.2,3.7],
  ];
  const horizonColors=[p.ochre,p.rose,p.teal,p.terra,p.blue];
  horizonHomes.forEach(([x,z,w,h,d,base],i)=>{
    const g=new T.Group();g.position.set(x,base+.06,z);g.rotation.y=i<11?-Math.PI/2:Math.PI;skyline.add(g);
    solid(g,'distant city house');
    const color=horizonColors[i%horizonColors.length];
    box(g,color,0,h*.5,-d*.5,w,h,d);
    box(g,p.terra,0,h+.06,-d*.5,w+.25,.15,d+.23);
    box(g,p.cream,0,h*.52,.035,w+.08,.1,.1);
    box(g,color,0,h+.35,-d+.08,w,.45,.16);
    box(g,color,(i%2?1:-1)*(w*.5-.08),h+.35,-d*.5,.16,.45,d);
    box(g,p.wood,0,1.05,.06,.8,2.1,.07);
    for(const yy of [h*.31,h*.76])for(const side of [-1,1]){
      box(g,p.cream,side*w*.27,yy,.045,.93,1.35,.1);
      box(g,p.window,side*w*.27,yy,.105,.73,1.13,.025);
    }
    if(i%2===0){
      const roomH=1.3+i%3*.35,roomX=(i%3-1)*w*.15;
      box(g,color,roomX,h+.15+roomH*.5,-d*.58,w*.5,roomH,d*.6);
      box(g,p.terra,roomX,h+.2+roomH,-d*.58,w*.5+.18,.12,d*.6+.16);
      box(g,p.window,roomX,h+.15+roomH*.51,-d*.27,.55,.66,.025);
    }
  });

  // Articulated residents use a compact original everyday silhouette, not dancer costumes.
  const skins=[0xb77954,0xd3a079,0x955e45,0xc08b63].map(color=>new T.MeshStandardMaterial({color,roughness:.85}));
  const headGeo=new T.SphereGeometry(1,10,8),limbGeo=new T.CylinderGeometry(1,1,1,7);
  type Resident={group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
  function rigidBatch(group:T.Group) {
    const groups=new Map<T.Material,T.Mesh[]>();
    for(const child of [...group.children])if(child instanceof T.Group)rigidBatch(child);
    for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
      const list=groups.get(child.material)??[];list.push(child);groups.set(child.material,list);
    }
    for(const [material,list] of groups)if(list.length>1){
      const geos=list.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix);});
      const combined=mergeGeometries(geos,false);
      if(combined){list.forEach(m=>group.remove(m));group.add(new T.Mesh(combined,material));}
      geos.forEach(geo=>geo.dispose());
    }
  }
  function resident(color:T.Material,variant:number,child=false):Resident {
    const group=new T.Group(),torso=new T.Group(),head=new T.Group();group.add(torso);head.position.y=1.53;torso.add(head);
    const skin=skins[variant%4];
    mesh(torso,limbGeo,color,0,1.1,0,.19,.45,.14);
    mesh(torso,roundGeo,color,0,1.28,0,.22,.1,.145);
    cylinder(torso,skin,0,1.37,0,.065,.12);
    mesh(head,headGeo,skin,0,0,0,.133,.18,.13);
    mesh(head,roundGeo,p.wood,0,.065,-.035,.138,.133,.12);
    if(variant%3===0)mesh(head,roundGeo,p.wood,0,.06,-.145,.095,.1,.08);
    for(const side of [-1,1]){
      mesh(head,roundGeo,p.dark,side*.047,.015,.12,.014,.019,.008);
      mesh(head,roundGeo,skin,side*.135,-.005,0,.021,.04,.022);
      box(head,p.wood,side*.05,.057,.12,.045,.011,.012);
    }
    mesh(head,roundGeo,skin,0,-.025,.132,.024,.034,.022);
    box(head,p.rose,0,-.085,.115,.043,.009,.012);
    const arms:T.Group[]=[],elbows:T.Group[]=[],legs:T.Group[]=[],knees:T.Group[]=[];
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(side*.22,1.25,0);torso.add(arm);
      mesh(arm,limbGeo,color,0,-.135,0,.062,.27,.062);
      const elbow=new T.Group();elbow.position.y=-.27;arm.add(elbow);
      mesh(elbow,limbGeo,skin,0,-.115,0,.045,.23,.045);
      mesh(elbow,roundGeo,skin,0,-.258,.012,.045,.065,.03);arm.rotation.z=side*.12;elbow.rotation.x=-.14;
      arms.push(arm);elbows.push(elbow);
      const leg=new T.Group();leg.position.set(side*.095,.86,0);group.add(leg);
      mesh(leg,limbGeo,variant%2?p.blue:p.wood,0,-.2,0,.075,.4,.075);
      const knee=new T.Group();knee.position.y=-.4;leg.add(knee);
      mesh(knee,limbGeo,variant%2?p.blue:p.wood,0,-.18,0,.06,.36,.06);
      mesh(knee,roundGeo,p.dark,0,-.37,.05,.08,.055,.135);legs.push(leg);knees.push(knee);
    }
    if(variant%4===0&&!child){
      cylinder(head,p.woodLight,0,.18,0,.26,.035);cylinder(head,p.woodLight,0,.24,0,.14,.12);
      cylinder(head,p.terra,0,.19,0,.145,.035);
    }
    if(variant%3===1){
      box(torso,p.cream,0,1.09,.145,.3,.18,.025);
      for(const side of [-1,1])box(torso,p.orange,side*.09,1.09,.16,.035,.14,.015);
    }
    if(child)group.scale.setScalar(.68+(variant%2)*.04);
    rigidBatch(group);group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    return {group,torso,head,arms,elbows,legs,knees};
  }
  const livingHomes=buildLivingHomes(district,dynamic,p,resident);
  const storyHosts=buildRemembranceHosts(dynamic,p,resident);
  const clusterData=[
    {name:'Family square residents',center:vec(35,1,-16),radius:25},
    {name:'Avenue neighbors',center:vec(35,1,-27),radius:25},
    {name:'Cemetery families',center:vec(54,1,-25),radius:28},
    {name:'Memorial pavilion family',center:vec(55,1,-8),radius:25},
  ];
  const clusters=clusterData.map(data=>{const group=new T.Group();group.name=data.name;dynamic.add(group);return {...data,group};});
  type Pose='idle'|'seated'|'walk'|'play'|'tend';
  const people:{actor:Resident;x:number;z:number;angle:number;pose:Pose;phase:number;cluster:number}[]=[];
  function addPerson(cluster:number,x:number,z:number,angle:number,color:T.Material,variant:number,pose:Pose='idle',child=false) {
    const actor=resident(color,variant,child);actor.group.position.set(x,.06,z);actor.group.rotation.y=angle;clusters[cluster].group.add(actor.group);
    actor.group.name=child?'Neighborhood child':pose==='seated'?'Seated family member':'Neighborhood resident';
    if(pose==='seated'){
      actor.group.position.y=-.25;actor.legs.forEach(leg=>leg.rotation.x=-Math.PI*.45);actor.knees.forEach(knee=>knee.rotation.x=Math.PI*.47);
      actor.arms.forEach(arm=>arm.rotation.x=-.4);actor.elbows.forEach(elbow=>elbow.rotation.x=-.8);
    }else if(pose==='tend'){
      actor.torso.rotation.x=.17;actor.arms[0].rotation.x=-.6;actor.elbows[0].rotation.x=-.5;
    }else if(pose==='play'){
      actor.arms[0].rotation.z=-.45;actor.arms[1].rotation.z=.45;actor.elbows[0].rotation.x=-.6;
    }else{
      actor.arms[0].rotation.x=-.2;actor.elbows[0].rotation.x=-.45;
    }
    people.push({actor,x,z,angle,pose,phase:variant*1.7,cluster});return actor;
  }
  addPerson(0,34.0,-16.1,1.35,p.pink,1,'play',true);
  addPerson(0,35.4,-18.2,.15,p.paperTeal,2,'play',true);
  addPerson(0,37.3,-16.4,-1.4,p.ochre,3,'play',true);
  addPerson(0,35.7,-14.6,Math.PI,p.blue,4,'play',true);
  addPerson(0,32.65,-12.8,Math.PI/2,p.rose,5,'seated');
  addPerson(0,37.7,-10.3,Math.PI,p.teal,6,'seated');
  addPerson(0,41.15,-12.7,-Math.PI/2,p.cream,7,'idle');
  addPerson(1,41.1,-26.1,-Math.PI/2,p.terra,8,'tend');
  addPerson(1,33.05,-25.5,0,p.paperTeal,9,'walk');
  addPerson(1,38.1,-28.5,Math.PI/2,p.rose,10,'walk');
  addPerson(2,46.6,-24.2,Math.PI/2,p.blue,11,'seated');
  addPerson(2,58.5,-28.8,0,p.ochre,12,'seated');
  addPerson(2,50.55,-27.1,1.6,p.rose,13,'tend');
  addPerson(2,49.7,-28.5,.3,p.teal,14);
  addPerson(2,58.3,-25.2,-1.1,p.cream,15);
  addPerson(3,49.1,-5.15,Math.PI,p.rose,16,'seated');
  addPerson(3,60.05,-7.55,0,p.teal,17,'seated');
  addPerson(3,57.9,-7.1,.6,p.ochre,18);
  addPerson(3,58.6,-8.9,-.8,p.pink,19,'idle',true);
  const clustersCenters=clusters.map(c=>c.center);
  return {colliders:[...livingHomes.colliders,...storyHosts.colliders],hostAnchors:storyHosts.anchors,setHostSpeech:storyHosts.setSpeech,update(time:number,motion:boolean,camera:T.Vector3) {
    livingHomes.update(time,motion,camera);
    storyHosts.update(time,motion,camera);
    clusters.forEach((cluster,i)=>{cluster.group.visible=camera.distanceToSquared(clustersCenters[i])<cluster.radius*cluster.radius;});
    playDynamic.visible=clusters[0].group.visible;
    if(!motion)return;
    for(const {actor,x,z,angle,pose,phase,cluster} of people){
      if(!clusters[cluster].group.visible)continue;
      const t=time+phase;
      actor.head.rotation.y=Math.sin(t*.5)*.13;
      actor.torso.rotation.z=Math.sin(t*.8)*.017;
      if(pose==='walk'){
        // Two small, clear edge lanes, away from the authored visitor corridor.
        const distance=Math.sin(t*.2)*1.1;
        actor.group.position.set(x+Math.sin(angle)*distance,.06,z+Math.cos(angle)*distance);
        actor.group.rotation.y=angle+(Math.cos(t*.2)<0?Math.PI:0);
        for(let i=0;i<2;i++){
          const step=Math.sin(t*2.3+i*Math.PI)*.28;
          actor.legs[i].rotation.x=step;actor.knees[i].rotation.x=Math.max(0,-step)*1.2;actor.arms[i].rotation.x=-step*.7;
        }
      }else if(pose==='play'){
        actor.group.position.y=.06+Math.max(0,Math.sin(t*1.8))*.075;
        actor.arms[0].rotation.x=-.4+Math.sin(t*1.2)*.22;
        actor.arms[1].rotation.x=-.2+Math.cos(t*1.2)*.17;
        actor.legs[0].rotation.x=Math.sin(t*1.8)*.14;
        actor.legs[1].rotation.x=-Math.sin(t*1.8)*.14;
      }else if(pose==='tend'){
        actor.elbows[0].rotation.x=-.5+Math.sin(t*.7)*.13;
      }else{
        actor.elbows[0].rotation.x=(pose==='seated'?-.8:-.45)+Math.sin(t*.65)*.06;
      }
    }
    if(playDynamic.visible){playBall.position.x=35.7+Math.sin(time*.7)*.75;playBall.position.z=-16.4+Math.cos(time*.7)*.5;playBall.position.y=.23+Math.abs(Math.sin(time*1.4))*.1;}
  }};
}
