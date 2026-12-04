import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {createTownMaterials} from './town-materials';
import {arch,ball,batchRigid,box,cylinder,line,mesh,person,sign} from './objects';

import {stepLegs} from './character-motion';
import {InstancedProps} from './prop-instancing';
import {placeCobblePatch} from './surface-dressing';
import type {DistrictFacade} from './facades';
import {dressDistrict,tagFrontage} from './facades';
import {dressLanternStalls,finishGoods} from './market-dressing';
import {addSideStreetCarts} from './side-street-carts';
/** An original hillside market: the bridge and the court share the street's ground plane. */
export function buildLanternQuarter(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const district=new T.Group();district.name='Lantern Quarter architecture';staticRoot.add(district);
  // Detail lane: the shared prop collector is created here on the district root, so the
  // hand-placed market stalls (siblings of the town builder's own root) place into it too.
  const props=new InstancedProps(district);
  // Two district characters meet here. The landings either side of the marigold bridge are
  // the crossing: sparse, civic, cloth-strung. The court east of the canal is the market:
  // shopfronts with signs, awnings and painted panels. Each keeps its own ornament budget,
  // so the bridge never looks like a trading street and the stalls never look like a shrine.
  const crossingFrontages:DistrictFacade[]=[],marketFrontages:DistrictFacade[]=[];
  const dressMarket=()=>{
    dressDistrict(props,'crossing',crossingFrontages,[
      // Papel picado and cotton strung across the bridge itself, well above the handrail.
      {x:20.6,y:4.15,z:-51.5,ry:0,width:14.4},
      {x:20.6,y:4.05,z:-50.55,ry:0,width:14.0},
    ]);
    dressDistrict(props,'market',marketFrontages,[
      // Three strands over the court's lanes, at 4.3 m over the paving.
      {x:35.0,y:4.35,z:-47.6,ry:0,width:9.4},
      {x:35.0,y:4.25,z:-57.4,ry:0,width:9.0},
      {x:33.6,y:4.40,z:-52.2,ry:Math.PI/2,width:8.0},
    ]);
    // Worn cobble fans break up the plain court paving; the bridge keeps its smooth runner.
    for(const [x,z,ry,sc,kind] of [[33.2,-44.6,.2,1.05,'fan'],[38.6,-46.2,-.4,1.1,'worn'],[35.4,-57.6,.7,1,'river'],[40.2,-55.0,.3,.95,'fan'],
      [31.6,-52.4,-.6,1.05,'worn'],[43.4,-49.4,.5,1,'fan'],[36.8,-49.0,-.2,.9,'river'],[29.9,-46.0,.9,1,'worn'],
      [41.6,-57.4,.4,.95,'border'],[16.4,-53.6,.3,.9,'fan'],[24.6,-49.4,-.5,.9,'worn'],[19.8,-57.0,.8,.85,'river']] as const)
      placeCobblePatch(props,{x,y:z>-53.05&&z<-49.95?.118:.026,z,ry,s:sc,kind});
    finishGoods(props);
  };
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
  // Painted lime plaster: the town's plaster relief and wear under each house colour, instead of flat paint.
  const town=createTownMaterials(p),plasterCache=new Map<T.Material,T.Material>();
  const plastered=(paint:T.Material)=>{let wall=plasterCache.get(paint);if(!wall){const made=town.plaster.clone();made.color.copy((paint as T.MeshStandardMaterial).color).lerp(new T.Color('#ffffff'),.16);made.normalScale.set(.75,.75);made.roughness=.94;wall=made;plasterCache.set(paint,made);}return wall;};
  function house(x:number,z:number,w:number,h:number,d:number,paint:T.Material,rotation=0,variant=0) {
    const color=plastered(paint),marketShop=[2,3,4,7,8].includes(variant),wall=.20,doorWidth=1.72;
    const home=new T.Group();home.name=`Lantern Quarter house · variant ${variant}`;home.userData.marketInteriorVariant=marketShop?variant:undefined;home.position.set(x,0,z);home.rotation.y=rotation;district.add(home);
    if(marketShop){
      // The storefronts are true rooms: retain collidable plaster on three sides and split
      // the market-facing wall around a generous, walkable 1.72 m doorway.
      solid(box(home,color,-w/2+wall/2,h*.5,-d*.5,wall,h,d),`market shop side wall · ${variant}`);
      solid(box(home,color,w/2-wall/2,h*.5,-d*.5,wall,h,d),`market shop side wall · ${variant}`);
      solid(box(home,color,0,h*.5,-d+wall/2,w,h,wall),`market shop rear wall · ${variant}`);
      const wing=(w-doorWidth)/2;
      for(const side of [-1,1])solid(box(home,color,side*(doorWidth/2+wing/2),h*.5,-wall/2,wing,h,wall),`market shop entrance pier · ${variant}`);
      solid(box(home,color,0,(h+2.52)/2,-wall/2,doorWidth,h-2.52,wall),`market shop entrance lintel · ${variant}`);
    }else solid(box(home,color,0,h*.5,-d*.5,w,h,d),'lantern quarter house');
    if(marketShop){const wing=(w-doorWidth)/2;for(const side of [-1,1])box(home,p.terra,side*(doorWidth/2+wing/2),.32,.045,wing,.64,.09);}
    else box(home,p.terra,0,.32,.045,w,.64,.09);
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
    const columns=w>4.3?[-w*.3,w*.3]:[0],shopWindows=w>4.3?[-w*.34,w*.34]:[];
    for(const xx of columns)window(home,xx,h*.7,.1,w>4.3?.87:1.1,1.35,true);
    // Record the front elevation for the detail lane: bare plaster beside the bay windows
    // and above the doors takes banners and notices, the ground windows take a small altar.
    const front=new T.Group();front.position.set(0,0,.001);home.add(front);
    // West of the canal is the bridge landing (the crossing); east of it is the market court.
    (x<30?crossingFrontages:marketFrontages).push(tagFrontage(front,w,[
      ...columns.map(xx=>({x:xx,bottom:h*.7-.675,top:h*.7+.675,width:w>4.3?.87:1.1,kind:'window',balcony:true})),
      ...shopWindows.map(xx=>({x:xx,bottom:1.125,top:2.175,width:.72,kind:'window'})),
      {x:0,bottom:0,top:2.5,width:1.13,kind:'door'},
    ]));
    if(marketShop){
      for(const side of [-1,1])box(home,p.cream,side*(doorWidth/2-.07),1.24,.065,.14,2.48,.16);
      box(home,p.cream,0,2.46,.065,doorWidth,.16,.16);
      // A hinged leaf is swung out of the threshold, so the actual shop floor reads from the lane.
      const openLeaf=new T.Group();openLeaf.position.set(-doorWidth/2+.08,1.12,.30);openLeaf.rotation.y=-Math.PI/2;home.add(openLeaf);
      box(openLeaf,p.wood,.47,0,0,.94,2.24,.05);
      for(const xx of [.24,.47,.70])box(openLeaf,p.woodLight,xx,0,.03,.026,2.16,.018);
      ball(openLeaf,p.gold,.80,0,.07,.045);
    }else{
      box(home,p.cream,0,1.25,.065,1.38,2.5,.16);
      box(home,p.dark,0,1.2,.16,1.13,2.4,.045);
      box(home,p.wood,0,1.12,.2,.94,2.24,.04);
      for(const xx of [-.28,0,.28])box(home,p.woodLight,xx,1.12,.235,.035,2.18,.025);
      ball(home,p.gold,.31,1.15,.29,.045);
    }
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
  // Reflected window and marigold bridge streaks sit at cleanly separated heights above the water.
  for(let i=0;i<27;i++)box(district,i%3?p.gold:p.paperTeal,16.5+(i%6)*1.72,i%3?-.823:-.813,-66+(i*2.1)%30,.045+(i%3)*.024,.009,.24+(i%4)*.22);
  for(let i=0;i<16;i++)box(district,i%3?p.orange:p.gold,15.8+i*.64,-.802,-51.5+Math.sin(i*1.7)*1.4,.36,.009,.12);
  // Meet the avenue at z=-37.5 without two nearly coincident walking slabs.
  const courtPavingY=-.12,courtPavingHeight=.28;
  box(district,p.floor,38,courtPavingY,-50.75,22,courtPavingHeight,26.5);
  box(district,p.stone,20.5,-.115,-51.5,15,.43,3);
  box(district,p.floor,20.5,.108,-51.5,15,.015,2.9);
  // Coco-inspired luminous marigold bridge path: glowing petal curbs, bridge runner, and draped handrail garlands.
  for(let i=0;i<26;i++){
    const xx=13.4+i*.56,edgeZ=i%2?-52.45:-50.55;
    mesh(district,lowSphere,i%3===0?p.yellow:p.orange,xx,.126,edgeZ,.11,.035,.095);
    if(i%2===0)mesh(district,lowSphere,i%4===0?p.flame:p.gold,xx+.18,.123,-51.5+Math.sin(i*1.9)*.65,.085,.016,.065);
  }
  for(const zz of [-53.05,-49.95]){
    solid(box(district,p.cream,20.5,.38,zz,15,.52,.24),'marigold bridge parapet');
    solid(box(district,p.iron,20.5,1.16,zz,15,.065,.065),'marigold bridge handrail');
    for(let i=0;i<17;i++){
      const xx=13.1+i*.92;
      solid(box(district,p.iron,xx,.84,zz,.043,.62,.043),'marigold bridge baluster');
      blossom(district,xx,.78,zz,.145);
      blossom(district,xx+.24,.74,zz,.12);
    }
    for(const spanStart of [13.5,20.65])for(let k=0;k<11;k++){
      const t=(k+.5)/11,xx=spanStart+t*6.7,sag=Math.sin(t*Math.PI)*.32;
      blossom(district,xx,1.14-sag,zz+(zz<-51?.15:-.15),.115);
    }
    for(const xx of [13.35,20.5,27.5]){
      solid(box(district,p.terra,xx,.66,zz,.42,1.1,.42),'bridge lantern pier');
      box(district,p.cream,xx,1.24,zz,.53,.12,.53);lantern(district,xx,1.61,zz,.24);
    }
  }
  // Flush paving bands lead visitors into the open court without raised steps.
  for(const zz of [-63.4,-38.1])box(district,p.terra,38,.026,zz,21,.016,.24);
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

  // The market joins the surrounding town, without detached high-rise backdrops.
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
  const stalls=[stall(40.7,-56.6,3.25,p.purple,'pots',-Math.PI/2),
    stall(41.0,-49.5,2.8,p.terra,'bread',-Math.PI/2),
    stall(30.1,-58.1,2.3,p.teal,'flowers',Math.PI/2)];
  // Detail lane: fruit pyramids, bread trays, candle boards, clay jars and hanging price
  // placards across all three stalls, on the free counter ends and the ground behind them.
  dressLanternStalls(props,stalls);
  addSideStreetCarts(props,courtPavingY+courtPavingHeight/2);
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
  const marketFlags:{mesh:T.Mesh;baseRotZ:number;phase:number}[]=[];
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
        const flag=mesh(living,paperGeo,paperMats[(i+row)%4],pos.x,pos.y-.36,pos.z);
        flag.rotation.y=-Math.atan2(dz,dx);flag.rotation.z=Math.sin(i*1.8)*.035;
        marketFlags.push({mesh:flag,baseRotZ:flag.rotation.z,phase:i*.65+row*1.1});
      }
    }
  });
  // Two traditional flower-decked Trajineras gliding on the south and north canal basins.
  const trajineras=[
    {name:'Trajinera La Catrina',label:'LA CATRINA',x:18.8,centerZ:-43.0,amp:4.2,speed:.20,phase:0,accent:p.pink,trim:p.paperTeal},
    {name:'Trajinera Cempasúchil',label:'CEMPASÚCHIL',x:22.9,centerZ:-59.5,amp:4.3,speed:.18,phase:1.7,accent:p.orange,trim:p.purple},
  ].map(cfg=>{
    const boat=new T.Group();boat.name=cfg.name;living.add(boat);
    box(boat,p.wood,0,.14,0,1.72,.30,4.2);box(boat,p.woodLight,0,.31,0,1.54,.06,3.95);
    box(boat,cfg.accent,0,.22,2.14,1.62,.20,.22);box(boat,cfg.trim,0,.22,-2.14,1.62,.20,.22);
    for(const sx of [-.68,.68])for(const sz of [-1.25,0,1.25])cylinder(boat,p.gold,sx,1.02,sz,.045,1.42);
    box(boat,cfg.accent,0,1.76,0,1.66,.12,2.85);box(boat,cfg.trim,0,1.84,0,1.44,.06,2.65);
    for(const sz of [-.7,0,.7])box(boat,p.woodLight,0,.44,sz,1.28,.10,.36);
    arch(boat,p,0,.32,1.65,1.52,1.95);
    for(let i=0;i<=8;i++){const a=i/8*Math.PI;blossom(boat,Math.cos(a)*.74,1.38+Math.sin(a)*.68,1.72,.13);}
    sign(boat,cfg.label,0,2.08,1.52,1.38,.36);
    lantern(boat,-.52,1.46,1.28,.16);lantern(boat,.52,1.46,1.28,.16);
    batchRigid(boat);
    boat.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    boat.position.set(cfg.x,-.84,cfg.centerZ+Math.sin(cfg.phase)*cfg.amp);
    return {boat,cfg};
  });

  // Drifting marigold blossoms & bobbing floating canal paper lanterns (2 instanced draws).
  const canalPetalCount=36,canalLanternCount=12;
  const canalPetals=new T.InstancedMesh(lowSphere,p.orange,canalPetalCount);
  canalPetals.name='Canal drifting marigold petals';canalPetals.castShadow=false;canalPetals.instanceMatrix.setUsage(T.DynamicDrawUsage);living.add(canalPetals);
  const canalFloats=new T.InstancedMesh(lanternGeo,p.flame,canalLanternCount);
  canalFloats.name='Canal floating paper candles';canalFloats.castShadow=false;canalFloats.instanceMatrix.setUsage(T.DynamicDrawUsage);living.add(canalFloats);
  const canalSeeds=Array.from({length:canalPetalCount},(_,i)=>({x:16.2+(i%6)*1.85,z:-66+((i*2.37)%30),speed:.22+(i%4)*.07,phase:i*1.17}));
  const floatSeeds=Array.from({length:canalLanternCount},(_,i)=>({x:16.4+(i%3)*3.6+Math.sin(i)*0.7,z:-65+i*2.55,phase:i*1.41}));
  const cObj=new T.Object3D();
  const poseCanalFloats=(time:number)=>{
    for(let i=0;i<canalPetalCount;i++){
      const s=canalSeeds[i],dz=((s.z+66+time*s.speed)%30)-66;
      cObj.position.set(s.x+Math.sin(time*.5+s.phase)*.35,-.815+Math.sin(time*1.8+s.phase)*.008,dz);
      cObj.rotation.set(0,time*.4+s.phase,0);cObj.scale.set(.12,.045,.10);cObj.updateMatrix();
      canalPetals.setMatrixAt(i,cObj.matrix);
    }
    canalPetals.instanceMatrix.needsUpdate=true;
    for(let i=0;i<canalLanternCount;i++){
      const s=floatSeeds[i],dz=((s.z+66+time*.16)%30)-66;
      cObj.position.set(s.x+Math.sin(time*.35+s.phase)*.28,-.75+Math.sin(time*2.1+s.phase)*.015,dz);
      cObj.rotation.set(Math.sin(time*1.3+s.phase)*.05,s.phase,Math.cos(time*1.2+s.phase)*.05);
      cObj.scale.set(.14,.16,.14);cObj.updateMatrix();
      canalFloats.setMatrixAt(i,cObj.matrix);
    }
    canalFloats.instanceMatrix.needsUpdate=true;
  };
  poseCanalFloats(0);

  // Warm copper chocolate-caliente kettle & rising steam/ember motes at the Pan de Muerto stall.
  cylinder(district,p.terra,40.95,1.44,-48.32,.18,.28);
  cylinder(district,p.gold,40.95,1.59,-48.32,.14,.04);
  const steamCount=18,steamPos=new Float32Array(steamCount*3);
  const fillSteam=(time:number)=>{
    for(let i=0;i<steamCount;i++){
      const ph=((i/steamCount)+time*.24)%1;
      steamPos[i*3]=40.95+Math.sin(time*2.1+i*1.7)*.14*ph;
      steamPos[i*3+1]=1.64+ph*1.25;
      steamPos[i*3+2]=-48.32+Math.cos(time*1.8+i*1.3)*.12*ph;
    }
  };
  fillSteam(0);
  const steamGeo=new T.BufferGeometry();steamGeo.setAttribute('position',new T.BufferAttribute(steamPos,3).setUsage(T.DynamicDrawUsage));
  const steamPts=new T.Points(steamGeo,new T.PointsMaterial({color:'#ffd694',size:.11,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));
  steamPts.name='Pan de muerto stall warm steam';living.add(steamPts);
  // Taller lantern posts stay at the edges, leaving the court's view and floor open.
  for(const [xx,zz] of [[30,-54.8],[31.2,-40.2],[40.1,-59.4],[42.2,-37.9]]){
    solid(cylinder(district,p.iron,xx,1.65,zz,.075,3.3),'lantern post');
    cylinder(district,p.cream,xx,.18,zz,.23,.3);
    line(district,p.iron,[new T.Vector3(xx,3.24,zz),new T.Vector3(xx+.3,3.54,zz),new T.Vector3(xx+.65,3.36,zz)],.035);
    lantern(district,xx+.65,3.04,zz,.27);
  }

  // Concert #2: Serenata del Farol Folklorico & Mariachi Stage at the south end of Lantern Market Court.
  const stage=new T.Group();stage.name='Lantern Market Serenata Stage';stage.position.set(35,0,-56.0);district.add(stage);
  solid(box(stage,p.terra,0,.13,0,4.8,.26,2.2),'lantern market concert stage');
  box(stage,p.woodLight,0,.29,0,4.5,.10,1.95);
  arch(stage,p,0,.32,-.78,4.0,3.5);
  for(let i=0;i<=16;i++){const a=i/16*Math.PI;blossom(stage,Math.cos(a)*2.0,2.78+Math.sin(a)*.85,-.65,.15);}
  for(let i=-5;i<=5;i++)blossom(stage,i*.38,.31,1.02,.12);
  for(const sx of [-2.1,2.1]){cylinder(stage,p.iron,sx,.84,.92,.035,1.08);ball(stage,p.flame,sx,1.42,.92,.09,.12,.09);}
  sign(stage,'SERENATA DEL FAROL\nConcierto en vivo',0,3.26,-.65,2.6,.48);
  const marketSinger=person(p,p.pink,true,11);marketSinger.group.name='Market concert singer';marketSinger.group.position.set(35,.34,-55.7);
  box(marketSinger.torso,p.gold,0,.86,0,.34,.06,.23);
  for(let f=0;f<5;f++)blossom(marketSinger.head,-.12+f*.06,.18,.04,.065);
  batchRigid(marketSinger.head);
  const micPole=new T.Group();micPole.position.set(35,.34,-55.34);living.add(micPole);
  cylinder(micPole,p.iron,0,.02,0,.11,.04);cylinder(micPole,p.gold,0,.68,0,.016,1.28);ball(micPole,p.cream,0,1.34,-.03,.034,.04,.034);
  const marketGuitarist=person(p,p.ochre,true,12);marketGuitarist.group.name='Market concert guitarist';marketGuitarist.group.position.set(33.75,.34,-55.92);marketGuitarist.group.rotation.y=.18;
  const mGuitar=new T.Group();mGuitar.position.set(0,.98,.22);mGuitar.rotation.z=.28;marketGuitarist.torso.add(mGuitar);
  cylinder(mGuitar,p.bread,0,0,0,.16,.08);ball(mGuitar,p.woodLight,.15,.13,.02,.10,.12,.04);box(mGuitar,p.wood,-.25,.21,.02,.42,.04,.03);
  marketGuitarist.arms[0].rotation.x=-.75;marketGuitarist.elbows[0].rotation.x=-.95;marketGuitarist.arms[1].rotation.x=-.85;marketGuitarist.elbows[1].rotation.x=-.8;
  const marketTrumpeter=person(p,p.purple,true,13);marketTrumpeter.group.name='Market concert trumpeter';marketTrumpeter.group.position.set(36.25,.34,-55.92);marketTrumpeter.group.rotation.y=-.18;
  const mHorn=cylinder(marketTrumpeter.torso,p.gold,.24,1.24,.36,.048,.40);mHorn.rotation.x=Math.PI/2;
  ball(marketTrumpeter.torso,p.gold,.24,1.24,.58,.11,.10,.032);marketTrumpeter.arms[1].rotation.x=-.95;
  living.add(marketSinger.group,marketGuitarist.group,marketTrumpeter.group);
  [marketSinger,marketGuitarist,marketTrumpeter].forEach(a=>a.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;}));

  // Joyful market dancers celebrating in front of the Lantern Stage.
  const marketDancers=[
    {x:33.5,z:-53.4,angle:.4,color:p.rose,hat:false},
    {x:36.5,z:-53.4,angle:-.4,color:p.teal,hat:true},
    {x:34.2,z:-52.5,angle:.2,color:p.ochre,hat:true},
    {x:35.8,z:-52.5,angle:-.2,color:p.pink,hat:false},
  ].map((d,i)=>{
    const actor=person(p,d.color,d.hat,i+14);
    actor.group.name='Lantern market dancer';actor.group.position.set(d.x,.035,d.z);actor.group.rotation.y=d.angle;
    living.add(actor.group);actor.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    return {actor,baseAngle:d.angle};
  });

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
  dressMarket();
  const center=new T.Vector3(35,1.6,-49);
  const canalView=new T.Vector3(24,1,-50);
  return {update(time:number,motion:boolean,camera:T.Vector3) {
    if(!motion)return;
    if(camera.distanceToSquared(canalView)<76*76){
      poseCanalFloats(time);
      trajineras.forEach(({boat,cfg},i)=>{
        const pPhase=time*cfg.speed+cfg.phase;
        boat.position.set(cfg.x+Math.sin(pPhase*.7)*.22,-.84+Math.sin(time*1.35+i)*.03,cfg.centerZ+Math.sin(pPhase)*cfg.amp);
        boat.rotation.z=Math.sin(time*1.1+i)*.026;
        boat.rotation.x=Math.cos(pPhase)*.022;
      });
    }
    if(camera.distanceToSquared(center)>72*72)return;
    fillSteam(time);steamGeo.attributes.position.needsUpdate=true;
    marketFlags.forEach(f=>{f.mesh.rotation.z=f.baseRotZ+Math.sin(time*1.45+f.phase)*.11;});
    const pulse=time*2.6;
    marketSinger.torso.rotation.z=Math.sin(pulse*.6)*.05;marketSinger.torso.rotation.y=Math.sin(pulse*.45)*.15;
    marketSinger.head.rotation.x=-.07+Math.sin(pulse*1.1)*.05;
    marketSinger.arms[0].rotation.x=-.88+Math.sin(pulse)*.22;marketSinger.elbows[0].rotation.x=-.92;
    marketSinger.arms[1].rotation.x=-.55+Math.sin(pulse*.85)*.26;marketSinger.skirt.rotation.z=Math.sin(pulse*.6)*.06;
    marketGuitarist.torso.rotation.z=Math.sin(pulse*.7)*.04;marketGuitarist.elbows[0].rotation.x=-.95+Math.sin(pulse*4.2)*.16;
    marketTrumpeter.torso.rotation.z=-Math.sin(pulse*.7)*.04;marketTrumpeter.head.rotation.x=-.06+Math.sin(pulse)*.05;
    marketDancers.forEach(({actor,baseAngle},i)=>{
      const t=time*2.9+i*1.45,faldeo=Math.sin(t*.75);
      actor.group.position.y=.035+Math.abs(Math.sin(t))*.055;
      actor.group.rotation.y=baseAngle+Math.sin(t*.5)*.45;
      actor.torso.rotation.z=faldeo*.09;actor.torso.rotation.y=Math.cos(t*.6)*.16;
      actor.head.rotation.y=Math.sin(t*.4)*.15;actor.skirt.rotation.z=Math.sin(t+.5)*.14;
      stepLegs(actor,t,.28,1.15);
      actor.arms[0].rotation.z=-.75+faldeo*.45;actor.arms[1].rotation.z=.75+faldeo*.45;
      actor.arms[0].rotation.x=-.35+Math.sin(t)*.3;actor.elbows[0].rotation.x=-.65+Math.cos(t)*.25;
      actor.elbows[1].rotation.x=-.65-Math.cos(t)*.25;
    });
    residents.forEach(({actor},i)=>{
      const phase=time*1.05+i*1.7;
      actor.torso.rotation.z=Math.sin(phase)*.035;
      actor.torso.rotation.y=Math.sin(phase*.7)*.14;
      actor.head.rotation.y=Math.sin(phase*.9+i)*.22;
      actor.head.rotation.x=Math.sin(phase*1.4)*.04;
      actor.arms[0].rotation.x=-.32+Math.sin(phase*1.1)*.18;
      actor.elbows[0].rotation.x=-.82+Math.sin(phase*.9)*.18;
      actor.arms[1].rotation.x=-.15+Math.cos(phase*.85)*.12;
      actor.skirt.rotation.z=Math.sin(phase)*.03;
    });
  }};
}
