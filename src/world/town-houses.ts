import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,line,mesh} from './objects';
import {createTownMaterials} from './town-materials';
import {InstancedProps} from './prop-instancing';
import {dressShopCounter} from './market-dressing';
import {dressWindowOpening} from './window';

const clayTileGeometry=new T.CylinderGeometry(1,1,1,8);
const petalGeometry=new T.SphereGeometry(1,6,4),leafGeometry=new T.IcosahedronGeometry(1,1);
const vesselGeometry=new T.CylinderGeometry(.82,1,1,10),ringGeometry=new T.TorusGeometry(1,.075,4,14);
const lanternCapGeometry=new T.ConeGeometry(.19,.11,4);
const archCache=new Map<number,{spandrel:T.BufferGeometry;stones:T.BufferGeometry[]}>();
const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export type TownOpening={x:number;bottom:number;top:number;width:number;kind:'window'|'door'|'open';balcony?:boolean};
export type TownBuilder=ReturnType<typeof createTownBuilder>;

/** Shared construction details for the image-led town; every opening is cut from its wall. */
export function createTownBuilder(root:T.Group,p:Palette){
  const m=createTownMaterials(p);
  // Detail lane: one shared instanced-prop collector for the whole district. District
  // builders flush it once, after every house and stall has been placed.
  const props=new InstancedProps(root);
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  function wall(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d=.26,name='town plaster wall'){
    if(w<=.0001||h<=.0001)return;
    solid(box(parent,m.plaster,x,y,z,w,h,d),name);
    const bottom=y-h/2,top=y+h/2;
    if(bottom<.79&&top>.035){const lo=Math.max(.035,bottom),hi=Math.min(.79,top);if(hi>lo)box(parent,m.dado,x,(lo+hi)/2,z,w+.008,hi-lo,d+.012);}
    if(bottom<.19&&top>.035)box(parent,m.limestone,x,.115,z,w+.016,.15,d+.025);
  }
  function bloom(parent:T.Object3D,x:number,y:number,z:number,r=.11,color:T.Material=p.orange){
    for(let i=0;i<5;i++){const a=i*Math.PI*.4;mesh(parent,petalGeometry,color,x+Math.cos(a)*r*.43,y+.01,z+Math.sin(a)*r*.43,r*.62,r*.52,r*.62);}
    mesh(parent,petalGeometry,p.yellow,x,y+r*.18,z,r*.32,r*.35,r*.32);
  }
  function pot(parent:T.Object3D,x:number,y:number,z:number,r=.21,flowers=true){
    solid(mesh(parent,vesselGeometry,p.terra,x,y+r*.83,z,r,r*1.66,r),'town terracotta flower pot');
    cylinder(parent,m.dado,x,y+r*1.64,z,r*.86,.04);cylinder(parent,p.dark,x,y+r*1.68,z,r*.72,.017);
    if(flowers)for(let i=0;i<7;i++){
      const a=i*2.4,xx=x+Math.cos(a)*r*.72,zz=z+Math.sin(a)*r*.72,top=y+r*(2.55+(i%3)*.24);
      line(parent,m.leaf,[vec(x,y+r,z),vec(xx,top,zz)],.009);
      mesh(parent,leafGeometry,m.leaf,xx,y+r*1.95,zz,r*.31,r*.38,r*.16);bloom(parent,xx,top,zz,r*.60,i%6===0?p.pink:p.orange);
    }
  }
  function flowerBox(parent:T.Object3D,x:number,y:number,z:number,w=.85){
    box(parent,m.dado,x,y,z,w,.19,.25);
    for(const side of [-1,1])box(parent,m.iron,x+side*w*.32,y-.16,z-.035,.035,.20,.18);
    for(let i=0;i<Math.ceil(w/.14);i++){
      const xx=x-w*.43+i*.14;mesh(parent,leafGeometry,m.leaf,xx,y+.14,z,.12,.13,.13);bloom(parent,xx,y+.21+(i%2)*.03,z+.025,.09,i%4===0?p.pink:p.orange);
    }
  }
  function lantern(parent:T.Object3D,x:number,y:number,z:number){
    line(parent,m.iron,[vec(x,y+.27,z-.05),vec(x,y+.41,z+.28),vec(x,y+.25,z+.32)],.018);
    // Open iron cage lantern so warm glowing glass & flame are visible from all four sides instead of occluded inside a black cube
    box(parent,m.window,x,y,z+.32,.20,.30,.19);
    box(parent,p.flame,x,y-.03,z+.32,.075,.14,.075);
    box(parent,m.iron,x,y+.165,z+.32,.24,.03,.23);
    box(parent,m.iron,x,y-.165,z+.32,.24,.03,.23);
    for(const xx of [-.105,.105])for(const zz of [-.095,.095])box(parent,m.iron,x+xx,y,z+.32+zz,.022,.34,.022);
    const cap=mesh(parent,lanternCapGeometry,m.iron,x,y+.23,z+.32);cap.rotation.y=Math.PI/4;
    cylinder(parent,m.iron,x,y-.20,z+.32,.045,.06);
  }
  function balcony(parent:T.Object3D,x:number,bottom:number,z:number,w=1.3){
    solid(box(parent,m.limestone,x,bottom,z+.22,w+.18,.12,.60),'town balcony slab');
    for(const xx of [-w*.38,w*.38])line(parent,m.iron,[vec(x+xx,bottom-.31,z),vec(x+xx,bottom-.05,z+.39)],.025);
    solid(box(parent,m.iron,x,bottom+.81,z+.49,w,.045,.045),'town balcony upper rail');
    for(let xx=-w*.46;xx<=w*.46;xx+=.15)solid(box(parent,m.iron,x+xx,bottom+.43,z+.49,.018,.75,.018),'town balcony spindle');
    for(const side of [-1,1]){
      solid(box(parent,m.iron,x+side*w/2,bottom+.81,z+.25,.025,.04,.48),'town balcony side rail');
      for(const zz of [.09,.25,.43])box(parent,m.iron,x+side*w/2,bottom+.43,z+zz,.018,.75,.018);
    }
    flowerBox(parent,x,bottom+.36,z+.46,w*.70);
  }
  function frontage(parent:T.Object3D,x:number,z:number,width:number,height:number,angle:number,openings:TownOpening[],name='town frontage',decorateWindows=true){
    const facade=new T.Group();facade.position.set(x,0,z);facade.rotation.y=angle;facade.name=name;parent.add(facade);
    // Partition both axes around every opening, including windows directly above a doorway.
    const edges=[-width/2,width/2,...openings.flatMap(o=>[o.x-o.width/2,o.x+o.width/2])].sort((a,b)=>a-b);
    for(let i=0;i<edges.length-1;i++){
      const lo=edges[i],hi=edges[i+1];if(hi-lo<.0001)continue;
      const middle=(lo+hi)/2,voids=openings.filter(o=>middle>o.x-o.width/2-.00001&&middle<o.x+o.width/2+.00001).sort((a,b)=>a.bottom-b.bottom);
      let cursor=0;
      for(const opening of voids){wall(facade,middle,(cursor+opening.bottom)/2,0,hi-lo,opening.bottom-cursor,.26,name+' pier');cursor=Math.max(cursor,opening.top);}
      wall(facade,middle,(cursor+height)/2,0,hi-lo,height-cursor,.26,name+' lintel');
    }
    box(facade,m.limestone,0,height-.08,.035,width+.12,.12,.36);
    // The detail lane needs to know where the plaster gaps are before it dresses a
    // wall (balconies, banners, window altars, notices). Record the cut openings on
    // the frontage group itself so nothing has to guess at a facade's layout.
    facade.userData.frontageWidth=width;
    facade.userData.openings=openings.map(o=>({x:o.x,bottom:o.bottom,top:o.top,width:o.width,kind:o.kind,balcony:!!o.balcony}));
    for(const opening of openings){
      const h=opening.top-opening.bottom,cy=(opening.top+opening.bottom)/2,left=opening.x-opening.width/2,right=opening.x+opening.width/2;
      for(const xx of [left,right])solid(box(facade,m.limestone,xx,cy,.10,.10,h+.09,.24),'town opening stone jamb');
      box(facade,m.limestone,opening.x,opening.top+.015,.12,opening.width+.23,.12,.30);
      if(opening.kind==='window'){
        solid(box(facade,m.window,opening.x,cy,-.015,opening.width-.10,h-.10,.035),'town recessed window glass');
        for(const xx of [left+.065,opening.x,right-.065])box(facade,m.wood,xx,cy,.115,.045,h-.08,.065);
        for(const yy of [opening.bottom+.045,cy,opening.top-.045])box(facade,m.wood,opening.x,yy,.115,opening.width-.08,.04,.065);
        solid(box(facade,m.limestone,opening.x,opening.bottom-.04,.12,opening.width+.27,.12,.38),'town window sill');
        // REMASTER: every window gets an outside-view glow, hanging curtains and a
        // light shaft pouring into the room. The shaft mesh is collected later by
        // the shared window shaft field for one merged draw across the whole town.
        dressWindowOpening(facade,{x:opening.x,bottom:opening.bottom,top:opening.top,width:opening.width},p,Math.round((opening.x*131+opening.bottom*73)%997));
        if(decorateWindows&&opening.bottom<2){
          for(let xx=left+.14;xx<right;xx+=.17)box(facade,m.iron,xx,cy,.26,.018,h-.04,.018);
          for(const yy of [opening.bottom+.20,opening.top-.20])box(facade,m.iron,opening.x,yy,.26,opening.width-.05,.023,.023);
          flowerBox(facade,opening.x,opening.bottom+.09,.33,opening.width*.72);
        }else if(decorateWindows&&opening.balcony)balcony(facade,opening.x,opening.bottom-.09,.02,opening.width+.32);
        else if(decorateWindows)flowerBox(facade,opening.x,opening.bottom-.04,.28,opening.width*.82);
      }else if(opening.kind==='door'){
        for(const side of [-1,1]){
          const leaf=new T.Group();leaf.position.set(opening.x+side*(opening.width/2-.045),.02,.01);leaf.rotation.y=side*1.32;facade.add(leaf);solid(leaf,'open timber town door');
          const leafWidth=opening.width*.47;box(leaf,m.wood,-side*leafWidth*.5,h*.5,0,leafWidth,h-.05,.065);
          for(const yy of [h*.27,h*.72])box(leaf,p.wood,-side*leafWidth*.5,yy,.04,leafWidth*.68,h*.29,.018);
          ball(leaf,m.iron,-side*leafWidth*.82,h*.46,.06,.025,.025,.02);
          for(const yy of [.30,h-.30])box(leaf,m.iron,0,yy,.04,.07,.08,.025);
        }
        box(facade,m.limestone,opening.x,.035,0,opening.width+.08,.05,.40);
      }
    }
    return facade;
  }
  function tiledRoof(parent:T.Object3D,x:number,z:number,width:number,depth:number,eave:number,rise=.65,angle=0,distant=false){
    const roof=new T.Group();roof.position.set(x,0,z);roof.rotation.y=angle;roof.name='Supported clay tile roof';parent.add(roof);
    const half=depth/2,slope=Math.hypot(half,rise),pitch=Math.atan2(rise,half),tileColumns=Math.ceil(width/(distant?.40:.20)),courses=distant?1:Math.max(2,Math.ceil(slope/.42));
    for(const side of [-1,1]){
      const deck=solid(box(roof,m.roof,0,eave+rise/2,side*half/2,width,.085,slope),'town roof deck');deck.rotation.x=side*pitch;
      for(let i=0;i<=Math.ceil(width/.65)&&!distant;i++){
        const rafter=box(roof,m.wood,-width/2+i*.65,eave+rise/2-.11,side*half/2,.07,.12,slope+.13);rafter.rotation.x=side*pitch;
      }
      box(roof,m.wood,0,eave-.12,side*(half-.10),width,.16,.12);
      const direction=vec(0,-Math.sin(pitch),side*Math.cos(pitch)),rotation=new T.Quaternion().setFromUnitVectors(vec(0,1,0),direction);
      for(let column=0;column<tileColumns;column++)for(let course=0;course<courses;course++){
        const u=distant?.97:(course+.5)/courses;
        const tile=mesh(roof,clayTileGeometry,m.roof,-width/2+(column+.5)*width/tileColumns,eave+rise*(1-u)+.066,side*u*half,.101,distant?.24:slope/courses+.045,.101);tile.quaternion.copy(rotation);
      }
    }
    const ridgeCaps=Math.ceil(width/.37);
    for(let i=0;i<ridgeCaps;i++){const ridge=mesh(roof,clayTileGeometry,m.roof,-width/2+(i+.5)*width/ridgeCaps,eave+rise+.09,0,.13,width/ridgeCaps+.035,.13);ridge.rotation.z=Math.PI/2;}
    const triangle=new T.Shape();triangle.moveTo(-half,eave-.045);triangle.lineTo(half,eave-.045);triangle.lineTo(0,eave+rise-.04);triangle.closePath();
    const gableGeometry=new T.ExtrudeGeometry(triangle,{depth:.10,bevelEnabled:false});
    for(const side of [-1,1]){const gable=mesh(roof,gableGeometry,m.plaster,side*(width/2-.10),0,0);gable.rotation.y=Math.PI/2;}
    return roof;
  }
  function arcadeBay(parent:T.Object3D,x:number,z:number,width=3.3){
    let geometry=archCache.get(width);
    if(!geometry){
      const inner=width/2-.20,outer=width/2-.035,spring=2.20,innerH=1.0;
      const shape=new T.Shape();shape.moveTo(-inner,spring);shape.lineTo(-width/2,spring);shape.lineTo(-width/2,3.55);shape.lineTo(width/2,3.55);shape.lineTo(width/2,spring);shape.lineTo(inner,spring);shape.absellipse(0,spring,inner,innerH,0,Math.PI,false);shape.closePath();
      const spandrel=new T.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:false});spandrel.translate(0,0,-.14);
      const stones:T.BufferGeometry[]=[];
      for(let i=0;i<13;i++){
        const a=i*Math.PI/13+.012,b=(i+1)*Math.PI/13-.012,s=new T.Shape();
        s.moveTo(Math.cos(a)*inner,spring+Math.sin(a)*innerH);s.lineTo(Math.cos(a)*outer,spring+Math.sin(a)*1.19);
        s.lineTo(Math.cos(b)*outer,spring+Math.sin(b)*1.19);s.lineTo(Math.cos(b)*inner,spring+Math.sin(b)*innerH);s.closePath();
        const stone=new T.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1});stone.translate(0,0,-.17);stones.push(stone);
      }
      geometry={spandrel,stones};archCache.set(width,geometry);
    }
    const bay=new T.Group();bay.position.set(x,0,z);bay.rotation.y=Math.PI/2;parent.add(bay);
    // Curved spandrels stay overhead; piers receive individual body colliders below.
    solid(mesh(bay,geometry.spandrel,m.plaster,0,0,0),'stone arcade curved spandrel');
    for(const stone of geometry.stones)mesh(bay,stone,m.limestone,0,0,.035);
    return bay;
  }
  function vine(parent:T.Object3D,x:number,z:number,angle=0,height=3.2,pink=true){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);
    line(g,m.wood,[vec(0,.12,0),vec(.06,1.25,.01),vec(-.12,2.15,.02),vec(.10,height,.01)],.026);
    for(let i=0;i<32;i++){
      const yy=.38+i*(height-.35)/32,xx=Math.sin(i*.71)*(.12+yy*.075),zz=.08+Math.sin(i*.7)*.04;
      line(g,m.wood,[vec(.04,Math.max(.35,yy-.22),.02),vec(xx,yy,zz)],.008);
      for(let j=0;j<4;j++){
        const a=j*2.4+i,lx=xx+Math.cos(a)*.11,ly=yy+Math.sin(a)*.10;
        const leaf=mesh(g,leafGeometry,j%3===0?p.leaf:m.leaf,lx,ly,zz,.10,.055,.055);leaf.rotation.z=a;
        if((i+j)%3===0)bloom(g,lx,ly+.02,zz+.07,.045,pink?p.pink:p.orange);
      }
    }
  }
  return {p,m,root,props,solid,wall,bloom,pot,flowerBox,lantern,balcony,frontage,tiledRoof,arcadeBay,vine};
}

/** Three-sided roofed wings surround an actual open planted court, with an open street door. */
export function buildCourtyardHouse(t:TownBuilder,x:number,frontZ:number,width=6.2,depth=5.1,variant=0){
  const {root,p,m,wall,frontage,tiledRoof,lantern,pot,vine}=t;
  const g=new T.Group();g.name='Planted family courtyard home';g.position.set(x,0,frontZ);g.rotation.y=Math.PI;root.add(g);
  const h=5.85,back=-depth;
  box(g,m.paving,0,.019,back/2,width,.038,depth);
  frontage(g,0,0,width,h,0,[{x:0,bottom:0,top:2.63,width:1.45,kind:'door'},{x:-width*.32,bottom:1.05,top:2.45,width:.87,kind:'window'},{x:width*.32,bottom:1.05,top:2.45,width:.87,kind:'window'},{x:-width*.27,bottom:3.80,top:5.30,width:1.0,kind:'window',balcony:variant!==1},{x:width*.27,bottom:3.80,top:5.30,width:1.0,kind:'window',balcony:variant===1}],'family courtyard street wall');
  frontage(g,0,back,width,h,Math.PI,[{x:-1.5,bottom:1.1,top:2.5,width:.9,kind:'window'},{x:1.5,bottom:3.9,top:5.25,width:1.0,kind:'window'}],'family courtyard rear wall');
  for(const side of [-1,1]){
    wall(g,side*width/2,h/2,back/2,.26,h,depth,'family courtyard outer side wall');
    // Inner sides are windowed rooms, rather than an opaque building block filling the plot.
    frontage(g,side*(width/2-1.25),back/2,depth-1.15,h,side===-1?Math.PI/2:-Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:.95,kind:'window'},{x:0,bottom:3.8,top:5.2,width:.95,kind:'window'}],'family planted-court room wall');
    box(g,m.plaster,side*(width/2-.63),3.05,back/2,1.28,.15,depth);
    tiledRoof(g,side*(width/2-.52),back/2,depth+.25,1.50,5.89,.44,Math.PI/2);
  }
  // The front and back bands roof only the rooms around the court, leaving its center under the sky.
  box(g,m.plaster,0,3.05,-.50,width,.15,1.0);box(g,m.plaster,0,3.05,back+.48,width,.15,.96);
  tiledRoof(g,0,-.42,width+.28,1.30,5.89,.38);tiledRoof(g,0,back+.40,width+.28,1.25,5.89,.38);
  frontage(g,0,-depth+.97,width-2.5,2.85,0,[{x:0,bottom:0,top:2.40,width:1.1,kind:'open'}],'family court rear porch');
  lantern(g,1.10,2.55,.08);pot(g,-1.10,.04,.35,.22);pot(g,1.10,.04,.35,.22);
  vine(g,-width*.47,.18,0,3.9,variant%2===0);
  pot(g,-.70,.04,-depth*.51,.30);pot(g,.75,.04,-depth*.66,.23);
  const orangeTree=new T.Group();orangeTree.position.set(.50,.04,-depth*.48);g.add(orangeTree);
  cylinder(orangeTree,m.wood,0,1.15,0,.07,2.25);
  for(let i=0;i<7;i++){const a=i*2.4;ball(orangeTree,m.leaf,Math.sin(a)*.50,2.45+(i%3)*.22,Math.cos(a)*.45,.67,.60,.63);ball(orangeTree,p.orange,Math.sin(a)*.60,2.3+(i%3)*.21,Math.cos(a)*.55,.055);}
  return g;
}

/** Low continuous street homes give the parked-car street the same red-base frontage as the reference. */
export function buildStreetHouse(t:TownBuilder,x:number,frontZ:number,width:number,depth=3.6,variant=0,angle=Math.PI){
  const {root,p,m,solid,wall,frontage,tiledRoof,pot,lantern,vine,bloom,props}=t;
  const g=new T.Group();g.name='Everyday street family house';g.position.set(x,0,frontZ);g.rotation.y=angle;root.add(g);
  const h=3.13;
  box(g,m.paving,0,.019,-depth/2,width,.038,depth);
  frontage(g,0,0,width,h,0,[{x:-width*.18,bottom:0,top:2.50,width:1.12,kind:'door'},{x:width*.28,bottom:1.05,top:2.45,width:.87,kind:'window'}],'low street house facade');
  frontage(g,0,-depth,width,h,Math.PI,[{x:-width*.22,bottom:1.05,top:2.40,width:.85,kind:'window'},{x:width*.22,bottom:1.05,top:2.40,width:.85,kind:'window'}],'low house square rear wall');
  for(const side of [-1,1])wall(g,side*width/2,h/2,-depth/2,.25,h,depth,'low house side wall');
  box(g,m.plaster,0,3.10,-depth/2,width,.12,depth);
  // A furnished room is visible through every open door, with the entry lane
  // kept on the left. Furniture has real legs, seats and collision bounds.
  const tableX=width*.24,tableZ=-depth*.57;
  solid(box(g,m.wood,tableX,.76,tableZ,.74,.07,.65),'street home dining table');
  for(const dx of [-.28,.28])for(const dz of [-.23,.23])solid(box(g,m.wood,tableX+dx,.38,tableZ+dz,.055,.72,.055),'street home table leg');
  cylinder(g,p.cream,tableX,.806,tableZ,.15,.018);ball(g,p.bread,tableX,.852,tableZ,.12,.055,.10);
  pot(g,tableX+.19,.80,tableZ-.15,.07);
  const chairZ=Math.min(-.60,tableZ+.67);
  solid(box(g,m.wood,tableX,.43,chairZ,.44,.06,.43),'street home chair seat');
  for(const dx of [-.18,.18])for(const dz of [-.17,.17])solid(box(g,m.wood,tableX+dx,.22,chairZ+dz,.045,.41,.045),'street home chair leg');
  solid(box(g,m.wood,tableX,.86,chairZ+.17,.44,.72,.05),'street home chair back');
  solid(box(g,m.dado,0,.38,-depth+.22,Math.min(width-1.1,1.8),.70,.38),'street home low cabinet');
  for(const dx of [-.35,.35])box(g,m.wood,dx,.40,-depth+.42,.54,.54,.025);
  pot(g,.35,.74,-depth+.22,.10,false);
  box(g,m.wood,0,1.72,-depth+.16,.72,.74,.06);box(g,p.cream,0,1.72,-depth+.20,.62,.64,.018);
  bloom(g,0,1.73,-depth+.225,.16,variant%2?p.pink:p.orange);
  box(g,p.cloth,-width*.18,.048,-depth*.42,.72,.012,1.02);
  // The family trade counter just inside the open door (the house's entry lane is on
  // the left, the window and its pier on the right): candles, bread and a plate stack,
  // instanced. Its board is at 0.82 m and the low back cabinet leaves it clear.
  dressShopCounter(props,g,.820,.78,'luthier',.42,2,-.52,-width*.18);
  tiledRoof(g,0,-depth/2,width+.22,depth+.42,3.22,.72);
  lantern(g,-width*.38,2.45,.05);pot(g,width*.43,.04,.24,.18);
  if(variant%2===0)vine(g,width*.47,.15,0,2.7,true);
  return g;
}
