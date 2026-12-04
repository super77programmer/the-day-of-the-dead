import * as T from 'three';
import {stepLegs} from './character-motion';
import type {Palette} from './materials';
import {arch,ball,box,butterflies,candle,cylinder,line,marigolds,mesh,panDeMuertoBatch,pinataBatch,pigeons,risingSteam,sign,slimFlowers,sugarSkulls} from './objects';
import {petalCarpet} from './flora';
import {createEverydayResident,type EverydayResident} from './everyday-resident';
import {buildPaintedPortrait} from './portraits';
import {buildCourtyardHouse,buildStreetHouse,createTownBuilder} from './town-houses';
import {collectFrontages,dressDistrict} from './facades';
import {placeCobblePatch} from './surface-dressing';

type TorsoCollider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};
type Role='baker'|'customer'|'florist'|'grandparent'|'child'|'garland'|'helper'|'carrier'|'gardener'|'arranger'|'ribbon'|'delivery'|'shoemaker'|'shoe-customer'|'violinist'|'guitarist'|'singer'|'dancer'|'spectator'|'shopper'|'pinatero';
type Neighbor={rig:EverydayResident;role:Role;phase:number;originY:number;prop?:T.Group;bow?:T.Group;collider:TorsoCollider;errand?:{x:number;z:number;reach:number;period:number;axis?:'x'|'z'}};
const crownGeometry=new T.IcosahedronGeometry(1,1),ringGeometry=new T.TorusGeometry(1,.075,4,18);
const treeLeafGeometry=new T.SphereGeometry(1,4,2);
const lampCapGeometry=new T.ConeGeometry(.25,.15,4);
const paperCache=new WeakMap<Palette,T.Material[]>();
const paperShape=new T.Shape();paperShape.moveTo(-.22,0);paperShape.lineTo(.22,0);paperShape.lineTo(.22,-.35);
for(let i=0;i<8;i++)paperShape.lineTo(.22-i*.0628,-.35-(i%2)*.055);paperShape.lineTo(-.22,0);paperShape.closePath();
for(const x of [-.12,0,.12])for(const y of [-.09,-.22]){const hole=new T.Path();hole.absellipse(x,y,.029,.038,0,Math.PI*2,true);paperShape.holes.push(hole);}
const paperGeometry=new T.ShapeGeometry(paperShape);
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

/** Image-led neighborhood block: covered shops, planted family courts and an everyday street. */
export function buildPlazuela(staticRoot:T.Group,dynamic:T.Group,p:Palette){
  const root=new T.Group();root.name='Plazuela de las Flores community quarter';staticRoot.add(root);
  const actors=new T.Group();actors.name='Community quarter neighbors';dynamic.add(actors);
  const t=createTownBuilder(root,p),{m,solid,wall,frontage,tiledRoof,arcadeBay,bloom,pot,flowerBox,lantern,vine,props}=t;
  // The shared roof lays every clay tile as its own 32-triangle mesh. A corrugated sheet with
  // the same half-round profile reads the same from the square for a few hundred triangles per
  // slope, so this quarter's roofs stop dominating every frame that can see them.
  function lightTiledRoof(parent:T.Object3D,x:number,z:number,width:number,depth:number,eave:number,rise=.65,angle=0){
    const roof=tiledRoof(parent,x,z,width,depth,eave,rise,angle);
    const isTile=(c:T.Object3D):c is T.Mesh=>c instanceof T.Mesh&&c.geometry.type==='CylinderGeometry';
    const tiles=roof.children.filter(isTile).filter(c=>Math.abs(c.position.z)>1e-4),caps=roof.children.filter(isTile).filter(c=>Math.abs(c.position.z)<=1e-4);
    if(tiles.length<8||!caps.length)return roof;
    const half=depth/2,pitch=Math.atan2(rise,half),slope=Math.hypot(half,rise),sin=Math.sin(pitch),cos=Math.cos(pitch),u0=-.0225/slope,u1=1+.0225/slope;
    const material=tiles[0].material as T.Material;
    for(const side of [-1,1]){
      const mine=tiles.filter(tile=>Math.sign(tile.position.z)===side);
      const columns=new Set(mine.map(tile=>tile.position.x.toFixed(3))).size,spacing=width/columns,points:number[]=[],index:number[]=[];
      // Across the width: a valley, three points on the half-round tile, then the next valley.
      const profile=(px:number,ph:number)=>{for(const u of [u0,u1])points.push(px,eave+rise*(1-u)+.066+ph*cos,side*(u*half+ph*sin));};
      for(let c=0;c<columns;c++){
        const cx=-width/2+(c+.5)*spacing;
        profile(cx-spacing/2,0);profile(cx-.0714,.0714);profile(cx,.101);profile(cx+.0714,.0714);
      }
      profile(width/2,0);
      const quads=columns*4;
      for(let q=0;q<quads;q++){const a=q*2,b=a+2;index.push(a,a+1,b,b,a+1,b+1);}
      // The sheet carries the same attributes as the builder's boxes so the neighborhood's
      // per-material merge accepts it alongside the roof decks and rafters.
      const sheet=new T.BufferGeometry();sheet.setAttribute('position',new T.Float32BufferAttribute(points,3));
      sheet.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2));sheet.setIndex(index);sheet.computeVertexNormals();
      // The roof material is single sided: wind every triangle so its normal points off the deck.
      // Every quad of a slope shares one orientation, so the whole sheet is flipped together.
      const n=sheet.attributes.normal as T.BufferAttribute;
      let facing=0;for(let q=0;q<quads;q++)facing+=n.getY(q*2);
      if(facing<0){
        for(let q=0;q<quads;q++)for(let t=0;t<2;t++){const i=q*6+t*3+1,j=i+1,tmp=index[i];index[i]=index[j];index[j]=tmp;}
        sheet.setIndex(index);sheet.computeVertexNormals();
      }
      const tileSheet=new T.Mesh(sheet,material);tileSheet.name='Clay tile roof sheet';roof.add(tileSheet);
    }
    const ridge=new T.Mesh(new T.CylinderGeometry(.13,.13,width+.035,8,1),material);
    ridge.name='Clay tile roof ridge';ridge.position.set(0,eave+rise+.09,0);ridge.rotation.z=Math.PI/2;roof.add(ridge);
    for(const tile of [...tiles,...caps])tile.parent?.remove(tile);
    return roof;
  }
  const town={...t,tiledRoof:lightTiledRoof};
  const colliders:TorsoCollider[]=[],people:Neighbor[]=[];
  const center=v(-37.3,1.5,-31.5);
  let paperMaterials=paperCache.get(p);if(!paperMaterials){paperMaterials=[p.pink,p.paperTeal,p.orange,p.purple].map(source=>{const material=source.clone();material.side=T.DoubleSide;return material;});paperCache.set(p,paperMaterials);}

  // One real ground parcel under every street and plot; the tour is level through every connection.
  box(root,m.paving,-37.65,-.08,-33.5,32.7,.20,33);
  box(root,m.limestone,-37.2,.029,-40.65,26.8,.012,.16);
  for(const x of [-45.15,-33.0])box(root,m.limestone,x,.031,-41.15,.12,.012,3.7);
  // Curbs stop with the frontage; there is no step across either tour connector at x=-30.5 or -23.2.
  solid(box(root,m.limestone,-39.05,.105,-43.16,12.35,.17,.22),'everyday street frontage curb');
  for(const [left,right] of [[-47.6,-38],[-34,-26.65]]){
    solid(box(root,m.limestone,(left+right)/2,.105,-49,right-left,.17,.20),'everyday street southern curb');
  }
  const foodCourt=new T.Group();foodCourt.name='Pan y Atole · Neighborhood supper court';root.add(foodCourt);
  box(foodCourt,m.paving,-37.5,-.092,-53.3,20,.23,6.8).userData.floorHeight=0;
  for(const [x,z] of [[-43.4,-54.6],[-31.4,-54.6]]){
    for(const corner of [-1,1]){
      solid(box(foodCourt,m.wood,x+corner*1.57,1.35,z-1.0,.13,2.7,.13),'supper stall timber post');
      solid(box(foodCourt,m.wood,x+corner*1.57,1.32,z+1.0,.13,2.64,.13),'supper stall timber post');
    }
    box(foodCourt,m.wood,x,2.61,z-1.0,3.35,.13,.16);
    box(foodCourt,m.wood,x,2.58,z+1.0,3.35,.13,.16);
    for(let slat=0;slat<9;slat++)box(foodCourt,m.wood,x+(slat-4)*.40,2.61,z,.10,.12,2.15);
    const roof=box(foodCourt,x<-38?p.rose:p.paperTeal,x,2.71,z,3.53,.09,2.28);roof.rotation.x=.025;
    solid(box(foodCourt,m.wood,x,.52,z+.70,2.95,1.04,.46),'supper stall serving counter');
    box(foodCourt,m.limestone,x,1.06,z+.7,3.01,.10,.55);
    box(foodCourt,m.iron,x,2.43,z+1,.028,.28,.028);
    box(foodCourt,m.window,x,2.23,z+1,.17,.26,.17);
    box(foodCourt,m.iron,x,2.07,z+1,.23,.05,.23);
    sign(foodCourt,x<-38?'PAN DULCE':'ATOLE CALIENTE',x,2.31,z+1.17,2.18,.36);
  }
  for(let i=0;i<5;i++){
    ball(foodCourt,p.bread,-44.40+i*.45,1.20,-53.91,.16,.11,.13);
    cylinder(foodCourt,p.bread,-32.36+i*.44,1.23,-53.91,.10,.23);
  }
  cylinder(foodCourt,p.iron,-30.23,1.34,-53.98,.27,.47);
  ball(foodCourt,p.gold,-30.23,1.59,-53.98,.1,.05,.1);
  for(const [x,z] of [[-46.15,-51.4],[-29.05,-51.4],[-46.15,-55.75],[-28.65,-55.75]]){
    solid(box(foodCourt,m.limestone,x,.23,z,1.28,.46,.82),'supper court planters');
    for(let i=0;i<3;i++)bloom(foodCourt,x+(i-1)*.36,.49,z,.18,p.orange);
  }
  for(const x of [-40.55,-34.65]){
    solid(box(foodCourt,m.wood,x,.28,-55.25,1.45,.55,.54),'supper court bench');
    box(foodCourt,m.wood,x,.57,-55.25,1.52,.08,.58);
  }
  sign(foodCourt,'PATIO DEL PAN Y ATOLE',-36,2.76,-49.0,3.34,.47);
  for(const x of [-38,-34])solid(box(foodCourt,m.wood,x,1.46,-49,.16,2.92,.18),'supper court entry post');
  box(foodCourt,m.wood,-36,2.84,-49,4.16,.16,.20);
  // The entry beam carries a marigold swag and a short papel picado string over the doorway.
  marigolds(foodCourt,[p.orange,p.yellow],Array.from({length:11},(_,i)=>[-37.8+i*.36,2.86+Math.sin(i/10*Math.PI)*.05,-48.86,.12] as [number,number,number,number]),'Supper court entry marigold swag',19,root);
  for(let i=0;i<7;i++)mesh(foodCourt,paperGeometry,paperMaterials![i%4],-37.5+i*.5,2.74,-48.88);
  const atoleSteam=risingSteam(actors,'Atole stall steam',-30.23,1.64,-53.98,12,'#ffe2b0',1.25,.13);
  for(const [x,z] of [[-44.6,-43.45],[-35.1,-43.45],[-26.4,-48.55]]){
    box(root,m.iron,x,.029,z,.68,.012,.25);for(let i=0;i<7;i++)box(root,m.limestone,x-.28+i*.09,.039,z,.025,.006,.21);
  }

  // Six coherent shop bays share the same deep arcade, upper rooms and low tiled ridge.
  const shopSouth=-39.1,shopNorth=-20.2,bayWidth=3.15,shopCenter=(shopSouth+shopNorth)/2;
  const bayCenters=Array.from({length:6},(_,i)=>shopSouth+bayWidth*(i+.5));
  const localBayX=(z:number)=>shopCenter-z;
  box(root,m.paving,-48.85,.030,shopCenter,4.72,.014,shopNorth-shopSouth);
  frontage(root,-51.2,shopCenter,shopNorth-shopSouth,6.05,-Math.PI/2,bayCenters.map((z,i)=>({x:-localBayX(z),bottom:i%2?3.8:1.12,top:i%2?5.30:2.55,width:.90,kind:'window' as const})),'covered shops west rear wall');
  frontage(root,-48.75,shopCenter,shopNorth-shopSouth,3.55,Math.PI/2,bayCenters.map(z=>({x:localBayX(z),bottom:0,top:2.65,width:1.45,kind:'door' as const})),'covered shops timber storefronts');
  frontage(root,-46.55,shopCenter,shopNorth-shopSouth,6.05,Math.PI/2,[{x:0,bottom:0,top:3.55,width:shopNorth-shopSouth,kind:'open'},...bayCenters.map((z,i)=>({x:localBayX(z),bottom:3.98,top:5.35,width:1.02,kind:'window' as const,balcony:i%2===0}))],'white rooms above the stone arcade');
  for(let i=0;i<=6;i++){
    const z=shopSouth+i*bayWidth;
    if(i>0&&i<6)wall(root,-49.98,1.73,z,2.45,3.46,.18,'shop room dividing wall');
    solid(box(root,m.limestone,-46.55,.16,z,.49,.27,.49),'covered shop stone pier base');
    solid(box(root,m.limestone,-46.55,1.22,z,.33,1.96,.33),'covered shop stone pier');
    box(root,m.limestone,-46.55,2.20,z,.48,.16,.48);
  }
  for(const z of bayCenters)arcadeBay(root,-46.55,z,bayWidth);
  for(const z of [shopSouth,shopNorth]){
    wall(root,-49.98,1.73,z,2.45,3.46,.26,'covered shop end wall');
    wall(root,-48.85,4.80,z,4.70,2.50,.26,'covered shop upper end wall');
  }
  solid(box(root,m.wood,-48.85,3.47,shopCenter,4.75,.16,shopNorth-shopSouth),'supported arcade upper floor');
  box(root,m.wood,-46.55,3.43,shopCenter,.18,.20,shopNorth-shopSouth);
  for(let i=0;i<30;i++)box(root,m.wood,-47.65,3.35,shopSouth+.27+i*.63,2.23,.14,.08);
  lightTiledRoof(root,-48.85,shopCenter,shopNorth-shopSouth+.42,5.10,6.10,.82,Math.PI/2);
  for(const z of [bayCenters[0],bayCenters[2],bayCenters[4]]){
    const g=new T.Group();g.position.set(-46.40,0,z+1.05);g.rotation.y=Math.PI/2;root.add(g);lantern(g,0,2.57,0);
  }
  for(const z of [bayCenters[1]+.95,bayCenters[5]-.95]){
    pot(root,-47.1,2.60,z,.16,false);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;line(root,m.iron,[v(-47.1,3.35,z),v(-47.1+Math.cos(a)*.13,2.86,z+Math.sin(a)*.13)],.009);}
    for(let i=0;i<9;i++){const a=i*2.4;line(root,m.leaf,[v(-47.1,2.87,z),v(-47.1+Math.cos(a)*.23,2.76,z+Math.sin(a)*.23),v(-47.1+Math.cos(a)*.27,2.42+(i%3)*.06,z+Math.sin(a)*.27)],.018);}
  }
  for(const z of [shopSouth+.8,shopNorth-.8]){pot(root,-46.05,.02,z,.28);vine(root,-46.35,z,Math.PI/2,4.9,true);}

  // Family plots line the north side of the square. Their centers remain visibly open to the sky.
  for(const [i,x] of [-41.5,-34.6,-27.7].entries())buildCourtyardHouse(town,x,-22.35,6.2,5.08,i);
  // The low red-base foreground houses reproduce the continuous everyday-street edge in the board.
  buildStreetHouse(town,-42.05,-43.0,6.0,3.60,0);buildStreetHouse(town,-35.98,-43.0,6.0,3.60,1);
  // A small eastern end house frames the turn without closing the x=-23.2 return lane.
  buildStreetHouse(town,-27.25,-40.85,3.10,3.25,2);
  // Complete houses at the two far street ends leave the two central parked-car volumes open.
  buildStreetHouse(town,-50.50,-47.10,5.50,2.60,3,0);buildStreetHouse(town,-24.10,-47.0,4.80,2.75,4,0);

  function counter(x:number,z:number,name:string){
    const g=new T.Group();g.position.set(x,0,z);root.add(g);solid(g,name);
    box(g,m.wood,0,.43,0,.60,.82,2.12);box(g,m.wood,0,.89,0,.75,.10,2.26);
    for(const zz of [-.72,0,.72])box(g,p.wood,.312,.45,zz,.025,.61,.54);
    for(const yy of [.18,.72])box(g,m.limestone,.335,yy,0,.045,.05,2.10);
    return g;
  }
  function bread(parent:T.Object3D,x:number,y:number,z:number,r=.13){ball(parent,p.bread,x,y+r*.44,z,r,r*.52,r*.86);box(parent,p.icing,x,y+r*.82,z,r*1.33,.018,.027);box(parent,p.icing,x,y+r*.82,z,.027,.018,r*1.24);ball(parent,p.bread,x,y+r*.92,z,r*.23,r*.20,r*.23);}
  const bakeryZ=bayCenters[3],floristZ=bayCenters[4],bakery=counter(-49.58,bakeryZ,'family bakery wood counter'),floristCounter=counter(-49.58,floristZ,'family florist counter');
  for(let i=0;i<7;i++)bread(bakery,(i%2)*.22-.11,.955,-.80+Math.floor(i/2)*.48,.13);
  for(let i=0;i<5;i++)pot(floristCounter,0,.95,-.78+i*.38,.105);
  for(const z of [bakeryZ,floristZ]){
    for(const yy of [1.15,1.73]){
      box(root,m.wood,-50.98,yy,z,.29,.08,2.12);
      for(const zz of [-.78,.78])box(root,m.iron,-51.03,yy-.16,z+zz,.15,.27,.025);
      for(let i=0;i<5;i++)if(z===bakeryZ)bread(root,-50.98,yy+.06,z-.78+i*.38,.11);else pot(root,-50.97,yy+.05,z-.76+i*.38,.075);
    }
  }
  // Other bays have ordinary domestic goods, not repeated decorative storefront blocks.
  const produce=counter(-49.62,bayCenters[0],'covered shop produce counter');
  for(let i=0;i<12;i++)ball(produce,i%3?p.orange:p.green,(i%2)*.23-.11,.99+(Math.floor(i/6))*.09,-.77+(i%6)*.30,.09,.08,.09);
  const ceramics=counter(-49.62,bayCenters[1],'covered shop pottery counter');for(const z of [-.70,-.20,.34,.78])pot(ceramics,0,.95,z,.12,false);
  const benchGoods=new T.Group();benchGoods.position.set(-50.1,0,bayCenters[2]);root.add(benchGoods);
  for(const z of [-.56,.56]){solid(box(benchGoods,m.wood,0,.42,z,.65,.76,.63),'shop woven-goods storage chest');box(benchGoods,p.cream,0,.82,z,.68,.05,.66);}

  // A fully outfitted family-run shoe repair workshop: leather hide rolls, cobbler's iron anvil,
  // tiered shoe & boot shelves, polish tins, and low fitting stool.
  const shoeZ=bayCenters[5],shoeShop=new T.Group();shoeShop.name='Family shoe workshop';shoeShop.position.set(-50.12,0,shoeZ);root.add(shoeShop);
  const shoeCounter=counter(-49.62,shoeZ,'shoemaker workbench');
  for(const y of [1.28,1.90,2.42]){
    box(shoeShop,m.wood,-.78,y,0,.32,.07,2.15);
    for(let i=0;i<4;i++)for(const pair of [-1,1]){
      const z=-.78+i*.50+pair*.09;
      box(shoeShop,y>2.2?p.terra:p.dark,-.73,y+.095,z,.25,.11,.14);
      ball(shoeShop,i%2?p.terra:p.woodLight,-.64,y+.16,z,.13,.09,.07);
      if(y>2.2)cylinder(shoeShop,p.terra,-.73,y+.22,z,.07,.16);
    }
  }
  // Rolled leather hides rack on south wall & iron cobbler anvil/shoe lasts on workbench
  box(shoeShop,m.wood,-.72,.68,-.68,.28,.05,.82);
  for(let h=0;h<3;h++){
    cylinder(shoeShop,[p.terra,p.ochre,p.bread][h],-.72,.78,-.90+h*.22,.07,.38).rotation.z=Math.PI/2;
  }
  box(shoeCounter,p.woodLight,0,.97,-.55,.32,.04,.40);
  box(shoeCounter,p.iron,.12,1.01,.20,.25,.025,.04);
  cylinder(shoeCounter,p.iron,-.08,1.04,-.12,.06,.16); // Cast-iron cobbler's last anvil
  box(shoeCounter,p.iron,-.08,1.14,-.12,.18,.04,.07);
  cylinder(shoeCounter,p.gold,-.10,1.02,.55,.04,.10);
  cylinder(shoeCounter,p.rose,.08,1.01,.62,.045,.04); // Leather polish tin
  const stool=new T.Group();stool.name='Shoe fitting stool';stool.position.set(-48.80,0,shoeZ+.83);root.add(stool);
  solid(box(stool,m.wood,0,.46,0,.50,.08,.50),'shoe fitting stool');
  for(const x of [-.18,.18])for(const z of [-.18,.18])box(stool,m.wood,x,.23,z,.055,.46,.055);
  sign(root,'ZAPATERÍA FAMILIAR\nReparación y cuidado',-48.69,2.96,shoeZ,2.05,.48,Math.PI/2);
  const shoeLamp=new T.Group();shoeLamp.position.set(-48.55,0,shoeZ-.94);shoeLamp.rotation.y=Math.PI/2;root.add(shoeLamp);lantern(shoeLamp,0,2.45,0);
  // Each arcade bay names its trade above the shop door, so the row reads as six different shops.
  ([['FRUTAS Y VERDURAS',0],['ALFARERÍA',1],['TEJIDOS',2],['PANADERÍA',3],['FLORERÍA',4]] as [string,number][]).forEach(([text,bay])=>{
    sign(root,text,-48.69,2.96,bayCenters[bay],2.05,.48,Math.PI/2,{width:512,height:128,size:40});
  });
  // Pan de muerto joins the bakery's shelves and counter.
  const bakeryPan:{x:number;y:number;z:number;s:number;ry:number}[]=[{x:-49.71,y:.94,z:bakeryZ+.98,s:.12,ry:.3},{x:-49.45,y:.94,z:bakeryZ+.98,s:.12,ry:1.1}];
  for(let i=0;i<5;i++)bakeryPan.push({x:-50.98,y:1.79,z:bakeryZ-.78+i*.38,s:.115,ry:i*.9});
  panDeMuertoBatch(root,bakeryPan,'Bakery pan de muerto',root);

  // Neighbors use the street frontage as a practical shared work area. The
  // full-width walking lane remains south of the table, beside the parked cars.
  const streetWork=new T.Group();streetWork.name='Street neighbors flower preparation table';streetWork.position.set(-39.45,0,-43.7);root.add(streetWork);
  solid(box(streetWork,m.wood,0,.87,0,1.14,.08,.67),'street flower preparation tabletop');
  for(const xx of [-.46,.46])for(const zz of [-.24,.24])solid(box(streetWork,m.wood,xx,.425,zz,.065,.81,.065),'street flower preparation table leg');
  box(streetWork,p.cloth,.12,.919,0,.81,.018,.61);
  for(let i=0;i<9;i++){const x=-.32+(i%3)*.24,z=-.19+Math.floor(i/3)*.18;line(streetWork,m.leaf,[v(x,.94,z),v(x+.13,.94,z+.06)],.008);bloom(streetWork,x,.98,z,.075,i%3?p.orange:p.pink);}
  for(const x of [-.40,-.23])cylinder(streetWork,p.paperTeal,x,.95,.21,.055,.065);
  // Two open scissor loops and crossed blades beside the ribbons.
  for(const x of [.30,.39]){const loop=mesh(streetWork,ringGeometry,m.iron,x,.943,-.20,.038,.052,.038);loop.rotation.x=Math.PI/2;}
  for(const x of [.30,.39])line(streetWork,m.iron,[v(x,.943,-.17),v(.345,.943,-.10),v(.69-x,.943,.02)],.006);
  const crates=new T.Group();crates.name='Street preparation flower crates';crates.position.set(-38.2,.02,-43.48);root.add(crates);
  for(const z of [-.22,.22]){
    for(const x of [-.27,.27])solid(box(crates,m.wood,x,.20,z,.045,.38,.40),'flower crate side');
    for(const zz of [-.17,.17])for(const y of [.07,.19,.31])box(crates,p.woodLight,0,y,z+zz,.57,.07,.035);
    box(crates,m.wood,0,.025,z,.58,.05,.39);
    for(let i=0;i<6;i++)bloom(crates,-.19+(i%3)*.18,.31+(i%2)*.05,z-.09+Math.floor(i/3)*.18,.10);
  }
  // Domestic traces make each frontage feel occupied without filling the road.
  for(const [x,z] of [[-44.5,-43.35],[-33.3,-43.35],[-25.8,-41.2]]){
    box(root,m.wood,x,.15,z,.43,.26,.34);box(root,p.cream,x,.30,z,.40,.035,.31);
    for(let i=0;i<3;i++)box(root,p.cloth,x-.12+i*.12,.33,z,.10,.045,.27);
  }

  // Broad two-bowl stone fountain; the basin is a tangible obstacle, clear of the entire guided lane.
  const fountain=new T.Group();fountain.name='Community square stone fountain';fountain.position.set(-38,0,-28);root.add(fountain);solid(fountain,'community square fountain basin');
  cylinder(fountain,m.limestone,0,.14,0,1.56,.24);cylinder(fountain,m.limestone,0,.43,0,1.48,.38);cylinder(fountain,p.water,0,.625,0,1.31,.025);
  const rim=mesh(fountain,ringGeometry,m.limestone,0,.64,0,1.39,1.39,1.39);rim.rotation.x=Math.PI/2;
  cylinder(fountain,m.limestone,0,1.04,0,.18,.77);cylinder(fountain,m.limestone,0,1.46,0,.65,.18);cylinder(fountain,p.water,0,1.56,0,.56,.018);
  const bowlRim=mesh(fountain,ringGeometry,m.limestone,0,1.57,0,.59,.59,.59);bowlRim.rotation.x=Math.PI/2;
  cylinder(fountain,m.limestone,0,1.76,0,.085,.35);ball(fountain,p.water,0,1.96,0,.055,.075,.055);
  // Warm golden candle-lanterns ringing the fountain rim & crowning finial so the fountain glows clearly
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,rx=Math.cos(a)*1.42,rz=Math.sin(a)*1.42;
    cylinder(fountain,p.wax,rx,.72,rz,.036,.12);
    ball(fountain,p.flame,rx,.82,rz,.044,.068,.044);
    if(i%2===0){cylinder(fountain,p.wax,Math.cos(a+.2)*.58,1.61,Math.sin(a+.2)*.58,.026,.08);ball(fountain,p.flame,Math.cos(a+.2)*.58,1.68,Math.sin(a+.2)*.58,.032,.048,.032);}
  }
  cylinder(fountain,p.gold,0,2.04,0,.05,.12);ball(fountain,p.flame,0,2.14,0,.075,.11,.075);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(fountain,p.water,[v(Math.cos(a)*.625,1.586,Math.sin(a)*.625),v(Math.cos(a)*.68,1.18,Math.sin(a)*.68),v(Math.cos(a)*.72,.635,Math.sin(a)*.72)],.011);}
  for(let i=0;i<10;i++){const a=i*Math.PI/5;pot(root,-38+Math.cos(a)*2.18,.02,-28+Math.sin(a)*2.18,.18);}

  function shadeTree(x:number,z:number,r:number,height:number){
    solid(cylinder(root,m.wood,x,height*.27,z,.25,height*.53),'mature square tree trunk');
    for(let i=0;i<5;i++){
      const a=i*2.4,xx=x+Math.cos(a)*r*.63,zz=z+Math.sin(a)*r*.63;
      line(root,m.wood,[v(x,.10,z),v(x+Math.cos(a)*.10,1.55,z+Math.sin(a)*.10),v(xx,height*.63,zz),v(x+Math.cos(a)*r*.86,height*.76,z+Math.sin(a)*r*.86)],.11-i*.01);
      for(let j=0;j<6;j++){
        const aa=a+(j-2.5)*.30,rr=r*(.44+(j%3)*.21),tx=x+Math.cos(aa)*rr,tz=z+Math.sin(aa)*rr,ty=height*.80+Math.sin(j*1.8+i)*.39;
        line(root,m.wood,[v(xx,height*.63,zz),v(tx,ty,tz)],.022);
        // Individual overlapping leaves leave small windows of sky between
        // branch tips instead of a few opaque balls over the whole square.
        for(let k=0;k<14;k++){
          const theta=k*2.399+i,spread=.19+Math.sqrt(k/14)*.55;
          const leaf=mesh(root,treeLeafGeometry,k%4===0?p.leaf:m.leaf,tx+Math.cos(theta)*spread,ty+Math.sin(k*1.7)*.25,tz+Math.sin(theta)*spread,.25+(k%3)*.035,.065,.13);
          leaf.rotation.set(Math.sin(k)*.5,theta,Math.cos(k*2)*.25);
        }
      }
    }
    cylinder(root,p.dark,x,.025,z,1.0,.015);const kerb=mesh(root,ringGeometry,m.limestone,x,.11,z,1.05,1.05,1.05);kerb.rotation.x=Math.PI/2;
    for(let i=0;i<10;i++){const a=i*Math.PI/5;mesh(root,crownGeometry,m.leaf,x+Math.cos(a)*.90,.20,z+Math.sin(a)*.90,.21,.14,.20);bloom(root,x+Math.cos(a)*1.02,.24,z+Math.sin(a)*1.02,.13);}
  }
  shadeTree(-41.4,-31.7,2.65,6.45);shadeTree(-35.5,-23.8,2.15,6.1);
  function bench(x:number,z:number,angle=0,w=2.1){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;root.add(g);
    for(const xx of [-w*.38,w*.38]){
      solid(box(g,m.iron,xx,.245,0,.065,.45,.52),'square bench leg');box(g,m.iron,xx,.77,-.23,.045,.88,.045);
      line(g,m.iron,[v(xx,.50,.20),v(xx,.78,.23),v(xx,.79,-.16)],.025);
    }
    solid(box(g,m.wood,0,.425,0,w,.05,.54),'square bench seat');
    for(const yy of [.70,.90,1.10])solid(box(g,m.wood,0,yy,-.23,w,.13,.05),'square bench backrest');
    return g;
  }
  const familyBench=bench(-40.65,-30.65,.78,2.0);bench(-36.2,-25.65,-2.45,1.9);bench(-43.6,-26.4,Math.PI/2,1.9);

  // Traditional lamp standards, flower edges and practical bins belong to the square's perimeter.
  function streetLamp(x:number,z:number){
    solid(cylinder(root,m.iron,x,1.67,z,.045,3.30),'community square lamp post');cylinder(root,m.limestone,x,.15,z,.16,.26);
    // Open-sided iron lantern cage around glowing warm glass so no black block hides the light
    box(root,m.window,x,3.35,z,.24,.34,.22);
    box(root,p.flame,x,3.32,z,.09,.17,.09);
    box(root,m.iron,x,3.54,z,.29,.035,.27);
    box(root,m.iron,x,3.16,z,.29,.035,.27);
    for(const xx of [-.13,.13])for(const zz of [-.12,.12])box(root,m.iron,x+xx,3.35,z+zz,.023,.39,.023);
    const cap=mesh(root,lampCapGeometry,m.iron,x,3.65,z);cap.rotation.y=Math.PI/4;
  }
  for(const [x,z] of [[-43.9,-23.7],[-43.8,-35.2],[-34.9,-35.5],[-25.0,-25.1]])streetLamp(x,z);
  for(const [x,z] of [[-44.7,-33.8],[-44.9,-29.0],[-43.7,-37.3],[-34.9,-36.0],[-26.2,-24.0],[-28.5,-34.8]])pot(root,x,.02,z,.26);
  solid(cylinder(root,m.iron,-43.65,.39,-35.85,.21,.70),'community square litter bin');
  function paperString(a:T.Vector3,b:T.Vector3,count:number,sag=.28){
    line(root,m.iron,[a,a.clone().lerp(b,.5).add(v(0,-sag,0)),b],.009);
    for(let i=0;i<count;i++){
      const f=(i+.5)/count,position=a.clone().lerp(b,f);position.y-=Math.sin(f*Math.PI)*sag;
      const paper=mesh(root,paperGeometry,paperMaterials![i%4],position.x,position.y-.04,position.z);paper.rotation.y=Math.atan2(b.z-a.z,b.x-a.x);
      if(i%3===0)ball(root,p.flame,position.x,position.y+.03,position.z,.025,.042,.025);
    }
  }
  paperString(v(-46.3,3.45,-32.7),v(-34.8,3.80,-32.7),21,.38);
  paperString(v(-44.2,3.55,-24.1),v(-28.0,3.70,-24.1),27,.35);
  paperString(v(-44.4,2.87,-39.20),v(-37.1,2.85,-39.20),13,.11);

  // A real ladder leans against the rear wall where a neighbor hangs the paper decorations.
  const ladder=new T.Group();ladder.name='Garland worker supported ladder';ladder.position.set(-39.7,0,-38.10);root.add(ladder);
  for(const x of [-.26,.26])solid(line(ladder,m.wood,[v(x,.05,0),v(x,3.05,-.90)],.035),'garland ladder rail');
  for(let i=0;i<10;i++){const y=.20+i*.285;solid(box(ladder,m.wood,0,y,-(y-.05)/3*.90,.56,.045,.065),'garland ladder rung');}
  // Wide work step at rung 4 (y=1.34, z=-38.49) so the garland worker stands squarely on a real rung
  const rungY=1.34,rungZ=-(rungY-.05)/3*.90;
  solid(box(ladder,m.wood,0,rungY,rungZ,.56,.045,.15),'garland ladder standing step');

  // The neighbors' ofrenda in the south-west corner: three dressed tiers, a family portrait,
  // candles, sugar skulls, pan de muerto and a marigold arch with papel picado. It faces east,
  // toward the fountain, so the stage lights and the square both look onto it.
  const ofrenda=new T.Group();ofrenda.name='Plazuela neighbors ofrenda';ofrenda.position.set(-42.4,0,-36.6);ofrenda.rotation.y=Math.PI/2;root.add(ofrenda);
  solid(box(ofrenda,m.wood,0,.26,0,2.9,.52,1.3),'neighbors ofrenda first tier');
  solid(box(ofrenda,m.wood,0,.75,-.2,2.3,.46,.9),'neighbors ofrenda second tier');
  solid(box(ofrenda,m.wood,0,1.20,-.38,1.5,.44,.56),'neighbors ofrenda third tier');
  box(ofrenda,p.purple,0,.535,0,2.96,.03,1.36);box(ofrenda,p.rose,0,.995,-.2,2.36,.03,.96);box(ofrenda,p.orange,0,1.435,-.38,1.56,.03,.62);
  box(ofrenda,p.purple,0,.30,.66,2.9,.44,.02);box(ofrenda,p.rose,0,.78,.26,2.3,.36,.02);
  buildPaintedPortrait(ofrenda,p,0,1.80,-.56,4,.50,.64,0);
  for(const x of [-1.25,-.9,.9,1.25])candle(ofrenda,p,x,.55,.46,.30);
  for(const x of [-.95,-.6,.6,.95])candle(ofrenda,p,x,.98,.12,.26);
  for(const x of [-.62,.62])candle(ofrenda,p,x,1.42,-.22,.22);
  sugarSkulls(ofrenda,[{x:-.28,y:.98,z:.06,s:.17,ry:.25},{x:0,y:.98,z:.10,s:.19,ry:0},{x:.28,y:.98,z:.06,s:.17,ry:-.25},{x:-.62,y:.55,z:.40,s:.21,ry:.4},{x:.62,y:.55,z:.40,s:.21,ry:-.4}],0,'Ofrenda sugar skulls',root);
  panDeMuertoBatch(ofrenda,[{x:-.2,y:.55,z:.44,s:.13,ry:.2},{x:.06,y:.55,z:.48,s:.12,ry:1.2},{x:.3,y:.55,z:.42,s:.13,ry:2.1}],'Ofrenda pan de muerto',root);
  pot(ofrenda,-.95,.55,.30,.10,false);
  // Copalero on the top tier, with smoke that rises from it.
  cylinder(ofrenda,p.terra,0,1.47,-.16,.09,.08);cylinder(ofrenda,p.dark,0,1.515,-.16,.07,.012);ball(ofrenda,p.flame,0,1.53,-.16,.026,.02,.026);
  const ofrendaSmoke=risingSteam(actors,'Ofrenda copal smoke',-42.56,1.55,-36.6,10,'#e5ddff',1.25,.12);
  for(const x of [-1.6,1.6])solid(box(ofrenda,m.wood,x,1.25,-.62,.09,2.5,.09),'ofrenda arch post');
  line(ofrenda,m.iron,[v(-1.6,2.08,-.62),v(1.6,2.08,-.62)],.008);
  for(let i=0;i<5;i++)mesh(ofrenda,paperGeometry,paperMaterials![i%4],-1.0+i*.5,2.06,-.62);
  marigolds(ofrenda,[p.orange,p.yellow],Array.from({length:15},(_,i)=>{const a=i/14*Math.PI;return [Math.cos(a)*1.6,2.25+Math.sin(a)*.66,-.62,.13] as [number,number,number,number];}),'Ofrenda marigold arch',43,root);
  // A dense path of loose petals from the ofrenda toward the fountain: thick along the
  // centre line, thinning toward the edges.
  petalCarpet(root,p.orange,560,(rng)=>{const t=rng(),w=(rng()+rng()-1)*.46;return [-41.3+t*1.4+w*.95,.036,-36.6+t*4.2-w*.32];},53);

  // A piñata workshop on the south-east side: a timber frame with finished piñatas turning
  // on their strings, a bench with one half-covered, and the maker at work. Its open front
  // faces the square, five metres south of the guided route's turning point.
  const pinataStand=new T.Group();pinataStand.name='Piñata workshop stand';pinataStand.position.set(-28.6,0,-35.6);root.add(pinataStand);
  for(const x of [-1.6,1.6])for(const z of [-1.0,1.0])solid(box(pinataStand,m.wood,x,1.4,z,.10,2.8,.10),'piñata stand post');
  for(const z of [-1.0,1.0])box(pinataStand,m.wood,0,2.8,z,3.4,.10,.10);
  for(const x of [-1.6,1.6])box(pinataStand,m.wood,x,2.8,0,.10,.10,2.1);
  box(pinataStand,m.wood,0,2.78,0,3.3,.08,.08);
  solid(box(pinataStand,m.wood,-.35,.43,-.35,1.7,.86,.62),'piñata workbench');
  box(pinataStand,p.woodLight,-.35,.885,-.35,1.78,.05,.70);
  // A half-covered piñata, a pot of paste, sheets of colored paper and a brush on the bench.
  ball(pinataStand,p.cream,-.75,1.10,-.35,.22,.22,.22);
  for(const [dx,dy,dz,mat] of [[.24,0,0,p.pink],[-.24,0,0,p.paperTeal],[0,.24,0,p.orange]] as const)cylinder(pinataStand,mat,-.75+dx,1.10+dy,-.35+dz,.09,.30).rotation.set(dz*4.1,0,-dx*4.1);
  cylinder(pinataStand,p.terra,.25,.96,-.5,.09,.12);
  for(let i=0;i<4;i++)box(pinataStand,[p.pink,p.paperTeal,p.orange,p.purple][i],-.05+i*.16,.915,-.22,.14,.012,.40);
  const pinataHangs=[-1.2,-.6,0,.6,1.2].map((x,i)=>({x:-28.6+x,y:2.74,z:-35.6,drop:.42+(i%2)*.14,s:.27+(i%3)*.03,phase:i*1.9}));
  const pinatas=pinataBatch(actors,'Piñata workshop hanging piñatas',pinataHangs);
  for(const h of pinataHangs){const length=h.drop-h.s*1.22;if(length>0)box(root,m.iron,h.x,h.y-length/2,h.z,.012,length,.012);}

  // Pigeons own the paving east of the fountain and scatter as the visitor walks up to them.
  const squarePigeons=pigeons(actors,'Plazuela pigeons',[{x:-34.6,z:-31.6,r:.7},{x:-33.4,z:-32.7,r:.5},{x:-35.6,z:-33.0,r:.6},{x:-34.9,z:-32.2,r:.4},{x:-33.8,z:-31.5,r:.45},{x:-35.2,z:-31.4,r:.5},{x:-34.2,z:-33.3,r:.4},{x:-33.2,z:-32.0,r:.35},{x:-35.9,z:-32.3,r:.4}]);
  const fountainButterflies=butterflies(actors,'Plazuela monarch butterflies',8,[{x:-38,y:.95,z:-28,r:2.25,h:.35}],.09);

  function neighbor(x:number,z:number,angle:number,color:T.Material,variant:number,role:Role,y=-.015){
    const rig=createEverydayResident(p,color,variant);rig.group.name='Community '+role;rig.group.position.set(x,y,z);rig.group.rotation.y=angle;actors.add(rig.group);
    let height=1.81,half=.25;
    if(role==='grandparent'){rig.group.position.y=-.335;rig.legs.forEach(leg=>leg.rotation.x=-1.43);rig.knees.forEach(knee=>knee.rotation.x=1.43);height=1.45;}
    if(role==='child'){rig.group.scale.setScalar(.68);rig.group.position.y=-.0038;height=1.22;half=.19;}
    const collider={minX:x-half,maxX:x+half,minZ:z-half,maxZ:z+half,minY:Math.max(.02,y),maxY:(role==='grandparent'?0:y)+height,name:'community '+role};colliders.push(collider);
    const person:Neighbor={rig,role,phase:variant*1.7,originY:rig.group.position.y,collider};people.push(person);return person;
  }
  for(const [x,z,yaw,color,variant,role] of [
    [-43.35,-54.52,0,p.cream,141,'baker'],[-31.42,-54.46,0,p.ochre,142,'baker'],
    [-42.72,-52.83,Math.PI,p.purple,143,'customer'],[-32.01,-52.80,Math.PI,p.teal,144,'customer'],
  ] as const){
    const server=neighbor(x,z,yaw,color,variant,role,.022);
    const tray=new T.Group();
    box(tray,m.wood,0,0,0,.35,.032,.26);
    if(x<-38)bread(tray,0,.015,0,.10);
    else cylinder(tray,p.terra,0,.071,0,.066,.115);
    server.rig.group.add(tray);server.prop=tray;
  }
  const baker=neighbor(-50.25,bakeryZ,Math.PI/2,p.cream,61,'baker');
  const customer=neighbor(-48.85,bakeryZ,-Math.PI/2,p.rose,62,'customer');
  const florist=neighbor(-50.32,floristZ,Math.PI/2,p.teal,63,'florist');
  neighbor(-50.30,shoeZ,Math.PI/2,p.ochre,79,'shoemaker');
  neighbor(-47.75,shoeZ-.45,-Math.PI/2,p.blue,80,'shoe-customer');
  familyBench.updateMatrixWorld(true);const grandPosition=familyBench.localToWorld(v(-.43,0,0)),childPosition=familyBench.localToWorld(v(1.18,0,.92));
  neighbor(grandPosition.x,grandPosition.z,.78,p.ochre,64,'grandparent');neighbor(childPosition.x,childPosition.z,-2.4,p.paperTeal,65,'child');
  const garland=neighbor(-39.7,-38.49,Math.PI,p.cream,66,'garland',1.355);
  // The ladder worker folds a real strip held between the hands before hanging it.
  const heldStrip=new T.Group();heldStrip.name='Paper strip held by ladder decorator';garland.rig.torso.add(heldStrip);heldStrip.position.set(0,1.27,.47);
  box(heldStrip,p.paperTeal,0,0,0,.46,.035,.20);
  for(const x of [-.15,0,.15])box(heldStrip,p.pink,x,.022,0,.10,.018,.14);
  const helper=neighbor(-39.1,-37.72,-2.45,p.blue,67,'helper');
  const carrier=neighbor(-42.65,-25.10,.73,p.rose,68,'carrier');
  const gardener=neighbor(-33.50,-24.45,0,p.terra,69,'gardener');
  neighbor(-39.75,-44.28,Math.PI,p.teal,70,'arranger');
  const ribbon=neighbor(-38.95,-44.28,Math.PI,p.ochre,71,'ribbon');
  const ribbonSpool=new T.Group();cylinder(ribbonSpool,p.paperTeal,0,0,0,.065,.10);ribbon.rig.torso.add(ribbonSpool);ribbon.prop=ribbonSpool;
  const delivery=neighbor(-47.65,-33.75,0,p.blue,72,'delivery');delivery.errand={x:-47.65,z:-33.75,reach:2.55,period:30};
  const breadTray=new T.Group();delivery.rig.torso.add(breadTray);box(breadTray,m.wood,0,0,0,.44,.045,.31);for(const x of [-.12,.10])bread(breadTray,x,.03,0,.09);delivery.prop=breadTray;
  const streetCarrier=neighbor(-44.0,-44.0,Math.PI/2,p.rose,75,'carrier');streetCarrier.errand={x:-44,z:-44,reach:1.4,period:24,axis:'x'};
  const pinatero=neighbor(-28.95,-36.6,0,p.purple,88,'pinatero');
  const pasteBrush=new T.Group();pinatero.rig.torso.add(pasteBrush);box(pasteBrush,p.woodLight,0,0,0,.03,.03,.26);box(pasteBrush,p.cream,0,0,.15,.07,.03,.05);pasteBrush.position.set(.14,1.02,.44);pinatero.prop=pasteBrush;
  // Concert #3: Plazuela Candlelight Serenata Stage beside the shaded arcade benches.
  const serenataStage=new T.Group();serenataStage.name='Plazuela Serenata Stage';serenataStage.position.set(-44.45,0,-29.25);serenataStage.rotation.y=Math.PI/2;root.add(serenataStage);
  arch(serenataStage,p,0,.02,-.42,3.4,3.1);
  for(let i=0;i<=12;i++){const a=i/12*Math.PI;bloom(serenataStage,Math.cos(a)*1.7,2.45+Math.sin(a)*.75,-.30,.12,i%3===0?p.pink:p.orange);}
  for(const sx of [-1.65,1.65]){cylinder(serenataStage,m.iron,sx,.75,.28,.03,1.5);ball(serenataStage,p.flame,sx,1.54,.28,.075,.11,.075);}
  sign(serenataStage,'SERENATA EN LA PLAZUELA\nMúsica de cámara',0,2.95,-.28,2.2,.40);
  const micStand=new T.Group();micStand.position.set(-43.35,.02,-29.25);root.add(micStand);
  cylinder(micStand,m.iron,0,.02,0,.09,.04);cylinder(micStand,p.gold,0,.69,0,.014,1.32);ball(micStand,p.cream,0,1.37,0,.032,.04,.032);
  const violinist=neighbor(-43.55,-28.55,1.0,p.cream,73,'violinist'),guitarist=neighbor(-43.95,-29.95,1.0,p.terra,74,'guitarist');
  const serenataSinger=neighbor(-43.82,-29.25,Math.PI/2,p.rose,76,'singer');
  box(serenataSinger.rig.torso,p.gold,0,1.02,0,.35,.07,.24);
  const courtyardDancerA=neighbor(-42.15,-28.05,-Math.PI*.35,p.paperTeal,77,'dancer');
  const courtyardDancerB=neighbor(-42.30,-29.85,-Math.PI*.65,p.ochre,78,'dancer');
  // Lively square spectators clapping around the serenata & shoppers bustling outside the arcade stalls
  neighbor(-40.95,-30.85,-Math.PI*.72,p.pink,81,'spectator');
  neighbor(-41.25,-27.15,-Math.PI*.28,p.teal,82,'spectator');
  neighbor(-40.35,-29.10,-Math.PI*.50,p.cream,83,'spectator');
  neighbor(-45.35,-31.22,Math.PI*.48,p.ochre,84,'shopper');
  neighbor(-45.35,-28.07,-Math.PI*.45,p.rose,85,'shopper');
  neighbor(-45.35,-24.92,Math.PI*.35,p.blue,86,'shopper');
  neighbor(-45.35,-21.77,-Math.PI*.60,p.paperTeal,87,'shopper');
  const violin=new T.Group();violinist.rig.torso.add(violin);violin.position.set(-.12,1.25,.26);violin.rotation.z=.9;violinist.prop=violin;
  for(const yy of [-.075,.075])ball(violin,p.woodLight,0,yy,0,.105,.12,.045);
  box(violin,p.wood,0,.25,0,.038,.32,.045);box(violin,p.wood,0,.43,0,.065,.08,.05);
  for(const x of [-.022,-.007,.007,.022])line(violin,p.cream,[v(x,-.14,.047),v(x,.43,.047)],.0015);
  const bow=new T.Group();violinist.rig.torso.add(bow);line(bow,m.wood,[v(-.28,0,0),v(.28,0,0)],.006);line(bow,p.cream,[v(-.27,-.018,.012),v(.27,-.018,.012)],.002);violinist.bow=bow;
  const guitar=new T.Group();guitarist.rig.torso.add(guitar);guitar.position.set(.03,1.06,.23);guitar.rotation.z=.62;guitarist.prop=guitar;
  ball(guitar,p.woodLight,0,-.12,0,.20,.24,.065);ball(guitar,p.woodLight,0,.11,0,.16,.17,.06);
  box(guitar,m.wood,0,.42,0,.065,.48,.055);box(guitar,m.wood,0,.70,0,.105,.13,.055);cylinder(guitar,p.dark,0,.04,.067,.065,.008).rotation.x=Math.PI/2;
  box(guitar,m.wood,0,-.17,.07,.19,.025,.02);
  for(let i=0;i<6;i++)line(guitar,p.cream,[v(-.023+i*.009,-.17,.084),v(-.023+i*.009,.73,.042)],.0012);
  for(const person of [baker,customer]){
    const prop=new T.Group();person.rig.torso.add(prop);bread(prop,0,.025,0,.105);cylinder(prop,p.cream,0,0,0,.145,.019);person.prop=prop;
  }
  for(const person of [florist,carrier,streetCarrier]){
    const prop=new T.Group();person.rig.torso.add(prop);
    if(person.role==='carrier'){mesh(prop,new T.CylinderGeometry(.19,.15,.22,10),p.woodLight,0,0,0);const handle=mesh(prop,ringGeometry,m.wood,0,.16,0,.20,.21,.20);}
    for(let i=0;i<5;i++){const a=i*2.4;line(prop,m.leaf,[v(0,0,0),v(Math.cos(a)*.12,.22+(i%2)*.04,Math.sin(a)*.10)],.008);bloom(prop,Math.cos(a)*.12,.23+(i%2)*.04,Math.sin(a)*.10,.08);}
    person.prop=prop;
  }
  const paperBundle=new T.Group();helper.rig.torso.add(paperBundle);box(paperBundle,p.paperTeal,0,0,0,.30,.045,.18);box(paperBundle,p.pink,0,.027,0,.28,.018,.16);helper.prop=paperBundle;
  const wateringCan=new T.Group();gardener.rig.torso.add(wateringCan);cylinder(wateringCan,m.iron,0,0,0,.10,.18);line(wateringCan,m.iron,[v(0,-.01,.08),v(0,.06,.25)],.028);mesh(wateringCan,ringGeometry,m.iron,-.11,.04,0,.09,.10,.05);gardener.prop=wateringCan;

  // Live water shimmer on the stone fountain & drifting petals around the serenata square (+3 draws in actors)
  const rippleGeo=new T.RingGeometry(.68,.75,24);rippleGeo.rotateX(-Math.PI/2);
  const rippleMat=new T.MeshBasicMaterial({color:'#bdeeff',transparent:true,opacity:.45,depthWrite:false});
  const fountainRipples=new T.InstancedMesh(rippleGeo,rippleMat,2);fountainRipples.name='Plazuela fountain water ripples';fountainRipples.frustumCulled=false;actors.add(fountainRipples);
  const dropCount=28,dropPos=new Float32Array(dropCount*3);
  const dropGeo=new T.BufferGeometry();dropGeo.setAttribute('position',new T.BufferAttribute(dropPos,3).setUsage(T.DynamicDrawUsage));
  const fountainSplash=new T.Points(dropGeo,new T.PointsMaterial({color:'#d8f6ff',size:.075,transparent:true,opacity:.78,depthWrite:false}));
  fountainSplash.name='Plazuela fountain droplets';fountainSplash.frustumCulled=false;actors.add(fountainSplash);
  const plazuelaPetalCount=18,plazuelaPetals=new T.InstancedMesh(new T.PlaneGeometry(.09,.06),p.orange,plazuelaPetalCount);
  plazuelaPetals.name='Plazuela drifting marigold petals';plazuelaPetals.frustumCulled=false;actors.add(plazuelaPetals);
  const fxDummy=new T.Object3D();
  const posePlazuelaFx=(time:number,camera:T.Vector3)=>{
    pinatas.pose(time);squarePigeons.pose(time,camera);fountainButterflies.pose(time);
    for(let i=0;i<2;i++){
      const s=.72+((time*.48+i*.5)%1)*.85;
      fxDummy.position.set(-38,.642,-28);fxDummy.rotation.set(0,0,0);fxDummy.scale.set(s,1,s);fxDummy.updateMatrix();
      fountainRipples.setMatrixAt(i,fxDummy.matrix);
    }
    fountainRipples.instanceMatrix.needsUpdate=true;
    for(let i=0;i<dropCount;i++){
      const ph=((i/dropCount)+time*1.15)%1,a=(i%8)*Math.PI/4+Math.sin(i*1.9)*.18,rad=.53+ph*.20;
      dropPos[i*3]=-38+Math.cos(a)*rad;
      dropPos[i*3+1]=1.56-ph*ph*.92;
      dropPos[i*3+2]=-28+Math.sin(a)*rad;
    }
    dropGeo.attributes.position.needsUpdate=true;
    for(let i=0;i<plazuelaPetalCount;i++){
      const ang=i*2.399+time*.18,rad=2.4+(i%5)*1.45,y=1.1+((i*.41+time*.24)%3.2);
      fxDummy.position.set(-38+Math.cos(ang)*rad,y,-28+Math.sin(ang)*rad);
      fxDummy.rotation.set(Math.sin(time*1.7+i)*.9,ang+time*.9,Math.cos(time*1.3+i)*.7);
      fxDummy.scale.setScalar(1);fxDummy.updateMatrix();
      plazuelaPetals.setMatrixAt(i,fxDummy.matrix);
    }
    plazuelaPetals.instanceMatrix.needsUpdate=true;
  };

  const down=v(0,-1,0),direction=new T.Vector3(),pole=new T.Vector3(),bend=new T.Vector3(),elbowPoint=new T.Vector3(),distal=new T.Vector3(),upper=new T.Vector3(),inverse=new T.Quaternion();
  function reach(rig:EverydayResident,index:number,x:number,y:number,z:number){
    const arm=rig.arms[index],elbow=rig.elbows[index];direction.set(x,y,z).sub(arm.position);const distance=T.MathUtils.clamp(direction.length(),.04,.52);direction.normalize();
    const along=(.27*.27-.258*.258+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,.27*.27-along*along));
    pole.set(index===0?-.8:.8,-.15,.5);bend.copy(pole).addScaledVector(direction,-pole.dot(direction)).normalize();elbowPoint.copy(direction).multiplyScalar(along).addScaledVector(bend,height);
    arm.quaternion.setFromUnitVectors(down,upper.copy(elbowPoint).normalize());distal.set(x,y,z).sub(arm.position).sub(elbowPoint).applyQuaternion(inverse.copy(arm.quaternion).invert()).normalize();elbow.quaternion.setFromUnitVectors(down,distal);
  }
  function pose(time:number,camera:T.Vector3){
    posePlazuelaFx(time,camera);
    for(const person of people){
      const {rig,role,phase,prop}=person,q=Math.sin(time*.60+phase);rig.head.rotation.y=q*.10;
      if(person.errand){
        const route=person.errand,a=time*Math.PI*2/route.period,velocity=Math.cos(a),strength=Math.abs(velocity),stride=time*4.3;
        rig.group.position.x=route.x+(route.axis==='x'?Math.sin(a)*route.reach:0);rig.group.position.z=route.z+(route.axis==='x'?0:Math.sin(a)*route.reach);
        rig.group.rotation.y=(route.axis==='x'?Math.PI/2:0)+Math.PI*(.5-.5*Math.tanh(velocity*7)/Math.tanh(7));
        rig.torso.position.y=-Math.abs(Math.sin(stride))*.008*strength;
        stepLegs(rig,stride,.26*strength);
        person.collider.minZ=rig.group.position.z-.25;person.collider.maxZ=rig.group.position.z+.25;
        person.collider.minX=rig.group.position.x-.25;person.collider.maxX=rig.group.position.x+.25;
      }
      if(role==='baker'||role==='customer'){
        const y=1.00+q*.035,talk=Math.sin(time*1.35+phase);
        reach(rig,0,-.19,y,.43);reach(rig,1,.19,y+talk*.035,.43);prop!.position.set(0,y-.015,.43);
        rig.head.rotation.x=.06+talk*.05;rig.torso.rotation.y=talk*.08;
      }else if(role==='shoemaker'){
        reach(rig,0,-.14,1.02,.41);reach(rig,1,.12,1.05+q*.06,.41);rig.head.rotation.x=.20+q*.025;
      }else if(role==='shoe-customer'){
        rig.head.rotation.y=q*.10;rig.torso.rotation.y=q*.04;
      }else if(role==='florist'){
        reach(rig,0,-.16,1.10,.43);reach(rig,1,.16,1.12+q*.035,.43);prop!.position.set(.16,1.12+q*.035,.43);rig.head.rotation.x=.12;
      }else if(role==='carrier'||role==='delivery'){
        reach(rig,0,-.18,.96,.33);reach(rig,1,.18,.96,.33);prop!.position.set(0,.94,.33);
      }else if(role==='pinatero'){
        // The piñata maker brushes paste onto the paper shell on the bench.
        reach(rig,0,-.16,1.02,.44);reach(rig,1,.14,1.04+q*.05,.44);rig.head.rotation.x=.17+q*.04;rig.torso.rotation.z=q*.03;
        prop!.position.set(.14,1.04+q*.05,.44);prop!.rotation.x=-.5+q*.2;
      }else if(role==='arranger'||role==='ribbon'){
        reach(rig,0,-.15,1.01,.44);reach(rig,1,.14,1.02+q*.055,.44);rig.head.rotation.x=.17+q*.04;rig.torso.rotation.z=q*.03;
        if(prop)prop.position.set(.14,1.02+q*.055,.44);
      }else if(role==='violinist'){
        reach(rig,0,-.34,1.38,.30);reach(rig,1,.18+q*.08,1.20,.40);rig.head.rotation.z=.11;rig.torso.rotation.z=Math.sin(time*1.4)*.04;
        person.bow!.position.set(.05+q*.08,1.25,.34);person.bow!.rotation.z=-.22;
      }else if(role==='guitarist'){
        reach(rig,0,-.24,1.34,.25);reach(rig,1,.16,1.00+Math.sin(time*4.2)*.04,.33);rig.head.rotation.x=.08+Math.sin(time*1.5)*.04;rig.torso.rotation.y=Math.sin(time*1.1)*.06;
      }else if(role==='singer'){
        const s=Math.sin(time*2.2),sway=Math.cos(time*1.4);
        rig.torso.rotation.z=sway*.045;rig.torso.rotation.y=Math.sin(time*.9)*.12;
        rig.head.rotation.x=-.08+s*.06;rig.head.rotation.y=Math.sin(time*.8)*.15;
        reach(rig,0,-.22,1.14+s*.05,.38);reach(rig,1,.19,1.24-s*.06,.41);
      }else if(role==='dancer'){
        const waltz=time*2.4+phase,sway=Math.sin(waltz);
        rig.group.position.y=-.015+Math.abs(Math.sin(waltz))*.045;
        rig.torso.rotation.z=sway*.06;rig.torso.rotation.y=Math.cos(waltz*.5)*.16;
        rig.head.rotation.y=Math.sin(waltz*.5)*.16;
        reach(rig,0,-.28,1.18+sway*.08,.33);reach(rig,1,.28,1.18-sway*.08,.33);
        rig.legs[0].rotation.x=sway*.20;rig.legs[1].rotation.x=-sway*.20;
        rig.knees[0].rotation.x=Math.max(0,-sway)*.28;rig.knees[1].rotation.x=Math.max(0,sway)*.28;
      }else if(role==='garland'){
        reach(rig,0,-.22,1.26,.47);reach(rig,1,.22,1.28+q*.03,.47);rig.head.rotation.x=-.04;
      }else if(role==='helper'){
        reach(rig,0,-.18,1.05,.40);reach(rig,1,.18,1.05,.40);prop!.position.set(0,1.06,.40);rig.head.rotation.x=-.10;
      }else if(role==='grandparent'){
        reach(rig,0,-.25,1.02,.30);reach(rig,1,.25,1.15+q*.045,.30);rig.head.rotation.y=-.15+q*.08;
      }else if(role==='child'){
        reach(rig,0,-.20,1.15,.26);reach(rig,1,.20,1.17+Math.abs(q)*.04,.26);rig.head.rotation.x=-.12+q*.05;
      }else if(role==='spectator'){
        const clap=Math.abs(Math.sin(time*3.8+phase)),sway=Math.sin(time*1.6+phase);
        rig.torso.rotation.z=sway*.045;rig.head.rotation.y=sway*.14;rig.head.rotation.x=-.04+clap*.05;
        reach(rig,0,-.06-.07*clap,1.14+clap*.05,.38);reach(rig,1,.06+.07*clap,1.14+clap*.05,.38);
      }else if(role==='shopper'){
        const chat=Math.sin(time*1.9+phase),nod=Math.sin(time*2.6+phase);
        rig.torso.rotation.y=chat*.14;rig.head.rotation.y=chat*.18;rig.head.rotation.x=.04+nod*.06;
        reach(rig,0,-.19,1.04+chat*.04,.34);reach(rig,1,.18,1.12-chat*.05,.40);
      }else{
        reach(rig,0,-.18,.98,.38);reach(rig,1,.20,.95,.38);prop!.position.set(.20,.95,.38);prop!.rotation.z=-.12+q*.055;rig.head.rotation.x=.12;
      }
    }
  }
  // The first pose is taken from far away so the pigeons start on the paving, not in the air.
  pose(0,v(0,1.75,0));
  atoleSteam.pose(0);ofrendaSmoke.pose(0);
  // Fold the builder's per-flower meshes into instanced blooms, leaves and stems. The shrubs
  // round the tree pits are bigger than a leaf and stay as they are.
  slimFlowers(root,p,[m.leaf,p.leaf],[m.leaf,m.wood],.16);
  // Detail lane: the arcade elevation and the timber storefronts get this community
  // quarter's own ornament - balconies above the piers, banners in the bays and a
  // plaque on the pier base - then the shared prop collector flushes once.
  dressDistrict(props,'plazuela',collectFrontages(root,/white rooms above the stone arcade|covered shops timber storefronts|street house facade|family courtyard street wall/),[
    // Papel picado over the supper court, well clear of the stall beams at 2.61 m.
    {x:-37.5,y:3.75,z:-52.0,ry:0,width:8.4},
    {x:-44.6,y:3.60,z:-46.2,ry:Math.PI/2,width:7.0},
  ]);
  // Worn setts across the paved square, in all four variations.
  for(const [x,z,ry,s,kind] of [[-37.2,-37.4,.2,1.15,'fan'],[-31.0,-33.6,-.5,1.05,'worn'],[-43.8,-33.0,.7,1.1,'river'],
    [-37.6,-30.2,.3,1,'fan'],[-44.6,-38.8,-.3,1.05,'worn'],[-30.4,-38.9,.6,.95,'river'],
    [-41.2,-44.6,.15,1,'border'],[-33.4,-45.4,-.2,1,'border'],[-35.0,-27.6,.4,1.05,'fan'],[-40.4,-27.0,-.6,.95,'worn']] as const)
    placeCobblePatch(props,{x,y:.032,z,ry,s,kind});
  props.flush();
  root.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='plazuela';});
  actors.traverse(object=>{if(object instanceof T.Mesh)object.castShadow=false;});
  let elapsed=0,lastTime=0;
  return {colliders,update(time:number,motion:boolean,camera:T.Vector3){
    actors.visible=true;
    const delta=Number.isFinite(time)?Math.max(0,time-lastTime):0;if(Number.isFinite(time))lastTime=time;
    if(!motion)return;elapsed+=delta;if(camera.distanceToSquared(center)<6400)pose(elapsed,camera);
  }};
}
