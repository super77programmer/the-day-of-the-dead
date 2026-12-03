import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {ball,box,butterflies,candle,cylinder,line,marigolds,mesh,panDeMuertoBatch,risingSteam,sign,slimFlowers,sugarSkulls} from './objects';
import {petalCarpet} from './flora';
import {createTownBuilder} from './town-houses';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPaintedPortrait,createPortraitTexture} from './portraits';
import {buildHomeRoof} from './entrance-home';
import {InstancedProps} from './prop-instancing';
import {GOOD} from './market-goods';
import {collectFrontages,dressDistrict} from './facades';

type ResidentFactory=(color:T.Material,variant:number,child?:boolean)=>{group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};

/** A full remembrance department store. The north hall extends into measured empty
 * ground; the existing west doorway and its town approach remain at (73,-49).
 * Invented portrait subjects and residents depict family preparation, not real mourners.
 */
export function buildMemorialMarket(staticRoot:T.Group,dynamic:T.Group,p:Palette,makeResident:ResidentFactory){
  const market=new T.Group();market.name='Mercado de Recuerdos';staticRoot.add(market);
  const living=new T.Group();living.name='Memorial market visitors';dynamic.add(living);
  const {m,solid,frontage,bloom,pot,lantern}=createTownBuilder(market,p);
  const domestic=createDomesticSurfaces(p);
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const height=4.65,ceilingFace=height-.07;

  // 496 m², 72% larger than the previous store, with a generous high ceiling.
  // Preserve the approach and doorway while extending north into clear ground.
  const cx=81.0,cz=-55.5,roomW=16.0,roomD=31.0,entryZ=-49.0;

  function floorMaterial(base:T.MeshStandardMaterial,width:number,depth:number){
    const material=base.clone();
    if(base.map){material.map=base.map.clone();material.map.repeat.set(width/1.6,depth/1.6);}
    return material;
  }
  const floor=box(market,floorMaterial(domestic.terracotta,roomW,roomD),cx,-.045,cz,roomW,.15,roomD);floor.userData.floorHeight=0;
  // Keep tile sizes consistent in world space instead of stretching a small-room
  // texture across the new hall. Inlays make the two clear aisles recognizable.
  box(market,floorMaterial(domestic.talavera,15,2.6),81.0,.035,-49.0,15.0,.012,2.6);
  box(market,floorMaterial(domestic.talavera,2.6,roomD-1),80.5,.035,cz,2.6,.012,roomD-1.0);

  // Town frontages use local +x = world +z on the west face, and -z on
  // the east. Derive window offsets from world positions to preserve the door.
  const westWindows=[-68,-63.5,-59,-54.5,-45.4,-42.1];
  const eastWindows=[-68,-63.5,-59,-54.5,-50,-45.4,-42.1];
  frontage(market,73.0,cz,roomD,height,-Math.PI/2,[
    {x:entryZ-cz,bottom:0,top:3.35,width:3.2,kind:'open'},
    ...westWindows.map(z=>({x:z-cz,bottom:1.05,top:2.75,width:1.2,kind:'window' as const})),
    ...[-66,-57,-43].map(z=>({x:z-cz,bottom:3.45,top:4.08,width:2.0,kind:'window' as const})),
  ],'memorial market west facade');
  frontage(market,89.0,cz,roomD,height,Math.PI/2,[
    ...eastWindows.map(z=>({x:cz-z,bottom:1.05,top:2.75,width:1.2,kind:'window' as const})),
    ...[-66,-57,-48].map(z=>({x:cz-z,bottom:3.45,top:4.08,width:2.0,kind:'window' as const})),
  ],'memorial market east wall',false);
  frontage(market,cx,-71.0,roomW,height,Math.PI,[
    {x:-3.2,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:3.2,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:-6.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:6.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
  ],'memorial market north wall',false);
  frontage(market,cx,-40.0,roomW,height,0,[
    {x:-3.2,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:3.2,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:-6.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
    {x:6.6,bottom:1.05,top:2.45,width:1.2,kind:'window'},
  ],'memorial market south wall',false);

  solid(box(market,domestic.plaster,cx,height,cz,roomW,.14,roomD),'memorial market ceiling');
  for(let vz=-70.2;vz<=-40.8;vz+=2.04)box(market,m.wood,cx,height-.17,vz,roomW-.5,.16,.11);
  for(let vx=74.2;vx<=87.8;vx+=1.7)box(market,m.wood,vx,height-.09,cz,.12,.10,roomD-.5);
  // Talavera dado round the room, at the height a hand reaches.
  box(market,domestic.talavera,cx,.62,-70.86,roomW-.4,1.05,.03);
  box(market,domestic.talavera,cx,.62,-40.14,roomW-.4,1.05,.03);
  // Split the west decorative band at the actual doorway, including its offset
  // from the enlarged room centre. No tile is allowed to cross the opening.
  for(const [lo,hi] of [[-70.8,entryZ-1.6],[entryZ+1.6,-40.2]])
    box(market,domestic.talavera,73.14,.62,(lo+hi)/2,.03,1.05,hi-lo);
  box(market,domestic.talavera,88.86,.62,cz,.03,1.05,roomD-.4);

  buildHomeRoof(market,p,cx,cz,roomW+.6,roomD+.6,height+.13,.85,'artisan-quarter');
  sign(market,'MERCADO DE RECUERDOS\nFotografías · Velas · Ofrendas',72.84,3.77,entryZ,4.2,.72,-Math.PI/2);

  // Match the support length to the visible underside of the ceiling.
  function ceilingRod(parent:T.Group,x:number,z:number,bottom:number,width=.04){
    box(parent,m.iron,x,(ceilingFace+bottom)/2,z,width,ceilingFace-bottom,width).name='Market ceiling hanger';
    box(parent,m.iron,x,ceilingFace-.026,z,.17,.052,.17);
  }
  // A recognizable frontage and suspended lanterns, with stems meeting the ceiling.
  function hangingLantern(parent:T.Group,x:number,y:number,z:number){
    lantern(parent,x,y,z);
    ceilingRod(parent,x,z-.05,y+.27,.028);
  }
  const paperAlpha=paperTexture();paperAlpha.colorSpace=T.SRGBColorSpace;
  const paperMats=[p.pink,p.paperTeal,p.orange,p.purple].map(src=>new T.MeshStandardMaterial({color:src.color,map:paperAlpha,alphaTest:.45,side:T.DoubleSide,roughness:.9}));
  const paperGeo=new T.PlaneGeometry(.46,.58).translate(0,-.29,0);
  const pennants=paperMats.map(()=>[] as {at:T.Vector3;phase:number}[]);
  for(const row of [0,1]){
    const z0=-50.9+row*3.8,x0=72.5,x1=76.5,y=3.05-row*.12;
    const points=[v(x0,y,z0),v((x0+x1)/2,y-.16,z0),v(x1,y,z0)];
    const cord=new T.CatmullRomCurve3(points);
    line(market,m.iron,points,.014);
    box(market,m.iron,(72.98+x0)/2,y,z0,72.98-x0,.055,.055).name='Market bunting wall bracket';
    ceilingRod(market,x1,z0,y);
    for(let i=0;i<7;i++)pennants[(i+row)%4].push({at:cord.getPoint((i+.5)/7),phase:i*.7+row*2.1});
  }
  // Two more strings cross the hall: one where the photograph room opens into it, one over the rear browse aisle.
  for(const [row,z0,y] of [[0,-60.4,3.12],[1,-68.5,3.20]] as const){
    const x0=74.6,x1=87.4,points=[v(x0,y,z0),v((x0+x1)/2,y-.18,z0),v(x1,y,z0)],cord=new T.CatmullRomCurve3(points);
    line(market,m.iron,points,.014);
    for(const x of [x0,x1])ceilingRod(market,x,z0,y-.02,.032);
    for(let i=0;i<7;i++)pennants[(i+row+2)%4].push({at:cord.getPoint((i+.5)/7),phase:i*.9+row*1.7+4});
  }
  const pennantPose=new T.Object3D();
  const flagBatches=pennants.map((row,i)=>{
    const mesh=new T.InstancedMesh(paperGeo,paperMats[i],row.length);
    mesh.name='Market suspended papel picado';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    living.add(mesh);
    return {mesh,row};
  });
  function swayPennants(time:number){
    for(const {mesh,row} of flagBatches){
      row.forEach(({at,phase},index)=>{
        pennantPose.position.copy(at);
        pennantPose.rotation.x=Math.sin(time*1.3+phase)*.16;
        pennantPose.updateMatrix();
        mesh.setMatrixAt(index,pennantPose.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  swayPennants(0);
  for(const {mesh} of flagBatches){mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=.12;}
  for(const z of [-51.6,-46.4]){
    const entranceMount=new T.Group();entranceMount.position.set(72.86,0,z);entranceMount.rotation.y=-Math.PI/2;market.add(entranceMount);
    box(entranceMount,m.iron,0,2.89,-.08,.18,.28,.18).name='Entry lantern wall plate';
    lantern(entranceMount,0,2.62,0);
  }
  for(const [lx,lz] of [[73.4,-52.4],[73.4,-45.6]])pot(market,lx,0,lz,.24);

  // ---------------------------------------------------------------------------
  // PHOTOGRAPH BAY (z -57.6..-50.6): photographs of loved ones, viewed and printed.
  // ---------------------------------------------------------------------------
  const photoHall=new T.Group();photoHall.name='Photograph room';market.add(photoHall);
  const printMaterials=Array.from({length:8},(_,i)=>new T.MeshBasicMaterial({map:createPortraitTexture(i),side:T.DoubleSide}));
  const tablePortraitGeometry=new T.PlaneGeometry(.30,.38);

  // Two long viewing tables, either side of the cross aisle, with framed
  // photographs propped on easels so a visitor can stand and look at them.
  for(const tz of [-56.2,-52.6]){
    solid(box(photoHall,m.wood,85.2,.78,tz,5.6,.09,1.5),'photograph viewing table');
    for(const lx of [82.8,87.6])for(const lz of [tz-.58,tz+.58])box(photoHall,m.wood,lx,.38,lz,.09,.74,.09);
    box(photoHall,p.woodLight,85.2,.845,tz,5.4,.02,1.34);
    for(let i=0;i<6;i++){
      const fx=82.9+i*.92,fz=tz+(i%2?.42:-.42);
      const portrait=new T.Group();portrait.name='Framed family portrait';
      portrait.position.set(fx,1.07,fz);portrait.rotation.x=-.12;photoHall.add(portrait);
      box(portrait,p.wood,0,0,0,.44,.52,.06);
      box(portrait,p.gold,0,0,.025,.36,.44,.025);
      mesh(portrait,tablePortraitGeometry,printMaterials[(i+(tz<-54?0:3))%8],0,0,.041);
    }
  }
  // Framed portraits on the north wall: procedurally painted, invented faces.
  for(let i=0;i<5;i++)buildPaintedPortrait(photoHall,p,75.4+i*1.55,1.86,-70.82,i+11,.52,.66,0);
  for(let i=0;i<4;i++)buildPaintedPortrait(photoHall,p,88.82,1.86,-56.4+i*1.6,i+21,.52,.66,-Math.PI/2);

  // Printing bench against the west wall: a press, a tray of developer, a stack
  // of blank paper and a pendant wired to the ceiling.
  const printBench=new T.Group();printBench.name='Photograph printing bench';photoHall.add(printBench);
  solid(box(printBench,m.wood,75.6,.86,-54.4,3.4,.10,1.3),'photograph printing bench');
  for(const lx of [74.3,76.9])for(const lz of [-54.95,-53.85])box(printBench,m.wood,lx,.42,lz,.10,.84,.10);
  box(printBench,m.iron,75.0,1.14,-54.4,.86,.46,.62);
  box(printBench,m.iron,75.0,1.42,-54.4,.94,.10,.70);
  cylinder(printBench,p.dark,75.0,1.52,-54.4,.05,.14);
  box(printBench,p.dark,76.3,.94,-54.5,.72,.06,.52);
  box(printBench,m.window,76.3,.985,-54.5,.66,.02,.46);
  for(let i=0;i<5;i++)box(printBench,p.cream,74.4+i*.06,.93,-53.95,.34,.02,.44);
  // Keep the flame in its globe, with a shade and a continuous suspension rod.
  ceilingRod(printBench,75.6,-54.4,2.24,.05);
  cylinder(printBench,m.iron,75.6,2.24,-54.4,.24,.10).name='Printing pendant shade';
  mesh(printBench,new T.SphereGeometry(.17,10,8),m.window,75.6,2.06,-54.4);
  ball(printBench,p.flame,75.6,2.02,-54.4,.09,.12,.09);
  box(printBench,m.iron,73.9,.30,-56.9,.9,.22,.7);
  for(let i=0;i<4;i++)box(printBench,p.cream,73.9,.42+i*.012,-56.9+i*.05,.40,.012,.30);

  const printGeometry=new T.PlaneGeometry(.30,.22);
  // Drying line of fresh prints, strung across the north bay at head height plus.
  for(const row of [0,1]){
    const lz=-57.0+row*3.0;
    line(photoHall,m.iron,[v(81.9,2.44,lz),v(88.4,2.44,lz)],.012).name='Photograph drying wire';
    for(const x of [81.9,88.4])ceilingRod(photoHall,x,lz,2.43,.032);
    for(let i=0;i<8;i++){
      const fx=82.2+i*.78;
      box(photoHall,p.cream,fx,2.24,lz,.36,.28,.012);
      const printMat=printMaterials[i%printMaterials.length];
      mesh(photoHall,printGeometry,printMat,fx,2.23,lz+.009);
      box(photoHall,m.iron,fx,2.411,lz,.026,.065,.02);
    }
  }

  // ---------------------------------------------------------------------------
  // SOUTH-WEST (x 73.4..79.4, z -47.6..-40.4): the cashier and the queue.
  // ---------------------------------------------------------------------------
  const till=new T.Group();till.name='Market cashier counter';market.add(till);
  solid(box(till,m.wood,76.4,.52,-45.4,3.6,1.04,.86),'market cashier counter');
  box(till,p.woodLight,76.4,1.06,-45.4,3.7,.08,.94);
  box(till,domestic.talavera,76.4,.62,-45.84,3.5,.62,.03);
  // Till, ledger, wrapped parcels and a small bowl of coins on the counter.
  box(till,m.iron,75.2,1.20,-45.4,.54,.24,.40);
  box(till,p.dark,75.2,1.34,-45.4,.46,.04,.30);
  box(till,p.cream,76.1,1.12,-45.35,.42,.02,.30);
  box(till,p.dark,76.1,1.135,-45.35,.30,.012,.02);
  for(let i=0;i<3;i++){
    box(till,p.ochre,77.0+i*.34,1.16,-45.45,.30,.14,.34);
    box(till,p.rose,77.0+i*.34,1.245,-45.45,.32,.02,.06);
  }
  ball(till,p.gold,77.9,1.14,-45.05,.13,.05,.13);
  // Stock shelving on the west wall, NOT behind the cashier. Behind the counter the
  // shelf's south face at z=-46.30 and the counter's north face at z=-45.83 leave a
  // 0.47 m gap, and a walker of radius 0.24 occupies 0.48 m: the cashier would have
  // been walled in. On the west wall it leaves the 1.6 m behind the counter open, and
  // the 1.2 m gap east of the counter (x 78.2..79.4) still lets a visitor walk round
  // to the queue.
  solid(box(till,m.wood,73.72,1.10,-45.0,.52,.08,4.0),'cashier stock shelf');
  solid(box(till,m.wood,73.72,1.86,-45.0,.52,.08,4.0),'cashier stock shelf upper');
  for(const lz of [-46.9,-43.1])box(till,m.wood,73.72,1.48,lz,.50,.86,.09);
  for(let i=0;i<7;i++){
    const sz=-46.6+i*.55,sy=i%2?1.18:1.94;
    candle(till,p,73.72,sy,sz,.34);
    if(i%3===0)box(till,p.paperTeal,73.72,sy+.10,sz+.20,.24,.20,.20);
  }

  // Queue: stanchions and a rope defining the line, kept clear of the main aisle
  // (z -50.4..-47.6) and of the cross aisle (x 79.4..81.6).
  const queue=new T.Group();queue.name='Cashier queue line';market.add(queue);
  for(const [sx,sz] of [[74.6,-44.2],[78.2,-44.2],[74.6,-40.9],[78.2,-40.9]] as [number,number][]){
    cylinder(queue,m.iron,sx,.52,sz,.045,1.04);
    ball(queue,p.gold,sx,1.08,sz,.07,.07,.07);
    cylinder(queue,m.iron,sx,.04,sz,.15,.08);
  }
  for(const [z0,z1] of [[-44.2,-40.9]] as [number,number][]){
    line(queue,p.rose,[v(74.6,.92,z0),v(74.6,.86,(z0+z1)/2),v(74.6,.92,z1)],.016);
    line(queue,p.rose,[v(78.2,.92,z0),v(78.2,.86,(z0+z1)/2),v(78.2,.92,z1)],.016);
  }
  // Floor marks showing where to stand, so the queue reads as a queue.
  for(let i=0;i<4;i++)box(queue,p.ochre,76.4,.038,-43.4+i*.86,.52,.012,.10);
  box(queue,p.cream,76.4,2.30,-41.2,.02,.42,.02);
  sign(queue,'FORME SU FILA\nPor favor espere aquí',76.4,2.02,-41.2,1.0,.30,0);

  // ---------------------------------------------------------------------------
  // SOUTH-EAST (x 81.6..88.6, z -47.6..-40.4): an altar being prepared.
  // ---------------------------------------------------------------------------
  const altarBay=new T.Group();altarBay.name='Altar preparation';market.add(altarBay);

  // Three tiers, partly dressed: the top tier is still bare timber so it reads as
  // work in progress rather than a finished exhibit.
  solid(box(altarBay,m.wood,85.2,.30,-41.6,5.6,.60,1.5),'altar first tier');
  solid(box(altarBay,m.wood,85.2,.86,-42.2,4.2,.52,1.2),'altar second tier');
  solid(box(altarBay,m.wood,85.2,1.36,-42.8,2.8,.48,.9),'altar third tier');
  box(altarBay,p.purple,85.2,.62,-41.6,5.7,.04,1.56);
  box(altarBay,p.rose,85.2,1.14,-42.2,4.3,.04,1.26);
  // Marigolds and candles on the two dressed tiers; the top tier stays bare.
  for(let i=0;i<9;i++){
    const bx=83.2+i*.5;
    bloom(altarBay,bx,.68,-41.4,.13,i%3===0?p.yellow:p.orange);
    if(i%2===0)candle(altarBay,p,bx,.66,-41.9,.30);
  }
  for(let i=0;i<6;i++){
    const bx=83.6+i*.62;
    bloom(altarBay,bx,1.20,-42.1,.12,i%2?p.orange:p.yellow);
    if(i%2===1)candle(altarBay,p,bx,1.18,-42.5,.26);
  }
  for(const [bx,bz] of [[84.2,-42.9],[85.2,-42.9],[86.2,-42.9]])candle(altarBay,p,bx,1.60,bz,.36);
  // A framed photograph at the centre of the altar, which is what the altar is for.
  buildPaintedPortrait(altarBay,p,85.2,1.98,-43.1,31,.62,.78,0);
  // Bread, salt and a jug of water on the first tier.
  panDeMuertoBatch(altarBay,[0,1,2,3].map(i=>({x:83.4+i*.42,y:.64,z:-41.0,s:.15,ry:i*.8})),'Altar pan de muerto',market);
  // A clay copalero smoulders at the centre of the first tier, and a path of loose petals leads to it.
  cylinder(altarBay,p.terra,85.85,.685,-41.05,.11,.09);
  cylinder(altarBay,p.dark,85.85,.735,-41.05,.085,.016);
  ball(altarBay,p.flame,85.85,.752,-41.05,.03,.022,.03);
  petalCarpet(altarBay,p.orange,340,(rng)=>{const w=(rng()+rng()-1)*.36;return [85.2+w,.036,-47.25+rng()*4.55];},23);
  box(altarBay,p.cream,86.9,.68,-41.0,.20,.10,.20);
  cylinder(altarBay,m.window,87.5,.80,-41.0,.11,.34);
  cylinder(altarBay,p.gold,87.5,.98,-41.0,.12,.04);

  // Crates of stock waiting to be carried over, and bundles of papel picado.
  for(const [bx,bz,r] of [[82.4,-45.4,0],[83.2,-46.2,.4],[82.2,-46.9,-.3]] as [number,number,number][]){
    const crate=new T.Group();crate.position.set(bx,0,bz);crate.rotation.y=r;altarBay.add(crate);
    solid(box(crate,m.wood,0,.34,0,.86,.68,.66),'crate of candles and marigolds');
    for(const s of [-1,1])box(crate,p.woodLight,s*.44,.34,0,.04,.70,.68);
    box(crate,p.woodLight,0,.66,0,.88,.06,.68);
    for(let i=0;i<5;i++){
      bloom(crate,-.28+i*.14,.74+(i%2)*.05,-.10+((i*37)%5)*.06,.10,i%2?p.orange:p.yellow);
      if(i%2)candle(crate,p,.02+i*.09,.72,.16,.24);
    }
  }
  for(let i=0;i<4;i++){
    const bx=86.6+i*.44;
    box(altarBay,paperMats[i%4],bx,.20,-46.4,.34,.40,.02);
    box(altarBay,m.wood,bx,.42,-46.4,.36,.03,.05);
  }
  // A workbench with a half-assembled tier and tools, so the bay reads as work.
  solid(box(altarBay,m.wood,87.4,.78,-44.2,2.4,.09,1.1),'altar preparation bench');
  for(const lx of [86.5,88.3])for(const lz of [-44.65,-43.75])box(altarBay,m.wood,lx,.38,lz,.09,.74,.09);
  box(altarBay,p.woodLight,87.0,.86,-44.2,1.1,.08,.70);
  box(altarBay,m.iron,87.9,.86,-44.3,.42,.05,.05);
  box(altarBay,m.iron,88.2,.86,-43.9,.05,.05,.40);
  for(let i=0;i<3;i++)box(altarBay,p.paperTeal,86.7+i*.18,.92,-44.0,.16,.02,.44);
  hangingLantern(altarBay,86.9,2.48,-44.52);

  // The new north sales hall has two display islands, a broad central aisle,
  // a rear browse aisle and low perimeter stock. Nothing spans the circulation.
  const salesHall=new T.Group();salesHall.name='Remembrance department hall';market.add(salesHall);
  for(const [sx,label] of [[75.8,'VELAS · CANDLES'],[85.8,'OFRENDAS · OFFERINGS']] as [number,string][]){
    const island=new T.Group();island.name=label; salesHall.add(island);
    solid(box(island,m.wood,sx,.47,-64.7,2.9,.94,6.0),'market department display');
    box(island,p.woodLight,sx,.97,-64.7,3.02,.07,6.12);
    box(island,domestic.talavera,sx,.52,-67.72,2.76,.65,.025);
    sign(island,label,sx,2.75,-64.7,2.9,.44,0);
    // The signs hang from beams rather than floating in the room.
    for(const dx of [-1.1,1.1])box(island,m.iron,sx+dx,(height+2.97)/2,-64.7,.02,height-2.97,.02);
    // Barro holders between the candle rows.
    if(sx<80)for(const pz of [-66.5,-64.7,-62.9])pot(island,sx,1.005,pz,.12,false);
    for(let i=0;i<6;i++)for(const dx of [-.76,.76]){
      const z=-67.0+i*.92;
      if(sx<80){candle(island,p,sx+dx,1.02,z,.20+(i%3)*.10);}
      else{
        const parcel=box(island,[p.orange,p.paperTeal,p.purple][i%3],sx+dx,1.15,z,.49,.26,.50);
        parcel.name='Wrapped altar supplies';
        box(island,p.cream,sx+dx,1.287,z,.51,.014,.07);
      }
    }
  }
  // A stepped calaveras de azúcar table where the photograph room opens into the hall: the
  // store's one self-serve display, clear of the central aisle (x 79.4..81.6) and of both islands.
  const skullTable=new T.Group();skullTable.name='Sugar skull display table';salesHall.add(skullTable);
  solid(box(skullTable,m.wood,76.2,.44,-59.4,2.4,.88,.86),'market sugar skull table');
  box(skullTable,p.woodLight,76.2,.91,-59.4,2.5,.06,.94);
  box(skullTable,p.cloth,76.2,.70,-58.96,2.4,.44,.02);
  const skullTiers=[[-59.10,.12],[-59.40,.26],[-59.70,.40]] as const,skullSpots:{x:number;y:number;z:number;s:number;ry:number}[]=[];
  for(const [z,h] of skullTiers){
    box(skullTable,p.woodLight,76.2,.94+h/2,z,2.3,h,.26);
    for(let i=0;i<4;i++)skullSpots.push({x:75.45+i*.5,y:.94+h,z,s:.15,ry:i%2?-.35:.35});
  }
  sugarSkulls(skullTable,skullSpots,0,'Sugar skull display',market);
  marigolds(skullTable,[p.orange,p.yellow],Array.from({length:11},(_,i)=>[75.1+i*.22,.92,-58.90,.09] as [number,number,number,number]),'Sugar skull table marigold swag',31,market);
  sign(market,'CALAVERAS DE AZÚCAR',76.2,2.62,-59.4,2.4,.36,0);
  // A papel picado rack at the north end of the photograph room: three rails of cut-paper
  // banners in the store's four colours, with folded stacks on the plinth.
  const paperRack=new T.Group();paperRack.name='Papel picado display rack';paperRack.position.set(76.0,0,-57.15);salesHall.add(paperRack);
  solid(box(paperRack,m.wood,0,.09,0,2.8,.18,.50),'market papel picado rack plinth');
  for(const x of [-1.3,1.3])solid(box(paperRack,m.wood,x,1.2,0,.07,2.4,.07),'market papel picado rack post');
  [2.30,1.85,1.40].forEach((y,row)=>{
    box(paperRack,m.wood,0,y,0,2.6,.04,.04);
    for(let i=0;i<5;i++)mesh(paperRack,paperGeo,paperMats[(i+row)%4],-1.0+i*.5,y-.02,0);
  });
  for(let i=0;i<4;i++)box(paperRack,paperMats[i],-.9+i*.6,.205,0,.34,.05,.30);
  sign(paperRack,'PAPEL PICADO',0,2.64,0,2.0,.30,0,{width:512,height:128,size:40});
  // A barro shelf on the east wall between two windows: the clay jars and cazuelas an altar needs.
  const barroShelf=new T.Group();barroShelf.name='Barro pottery shelf';barroShelf.position.set(88.36,0,-65.75);barroShelf.rotation.y=-Math.PI/2;salesHall.add(barroShelf);
  box(barroShelf,m.wood,0,1.0,-.20,3.0,2.0,.04);
  for(const x of [-1.47,0,1.47])box(barroShelf,m.wood,x,1.0,-.02,.06,2.0,.36);
  [.45,1.0,1.55].forEach((y,row)=>{
    solid(box(barroShelf,m.wood,0,y,0,3.0,.05,.40),'market barro pottery shelf board');
    for(let i=0;i<5;i++){
      const x=-1.2+i*.6,r=.10+((i+row)%3)*.015;
      pot(barroShelf,x,y+.025,.02,r,false);
      if((i+row)%2===0)cylinder(barroShelf,[p.paperTeal,p.gold,p.pink][(i+row)%3],x,y+.025+r*1.05,.02,r*1.03,.035);
    }
  });
  sign(barroShelf,'BARRO · ALFARERÍA',0,2.24,0,2.4,.30,0,{width:512,height:128,size:40});
  for(const dx of [-1.0,1.0])box(market,m.iron,76.2+dx,(height+2.80)/2,-59.4,.02,height-2.80,.02);
  // Pan de muerto among the wrapped offerings: the bread that belongs on every altar.
  panDeMuertoBatch(salesHall,[{x:85.8,y:1.005,z:-66.2,s:.14,ry:.3},{x:85.8,y:1.005,z:-64.7,s:.15,ry:1.2},{x:85.8,y:1.005,z:-63.2,s:.14,ry:2.0}],'Offerings island pan de muerto',market);
  solid(box(salesHall,m.wood,81,.56,-69.95,13.5,1.12,.80),'market rear flower counter');
  box(salesHall,p.woodLight,81,1.16,-69.95,13.6,.08,.90);
  sign(salesHall,'FLORES PARA RECORDAR · FLOWERS OF REMEMBRANCE',81,2.90,-70.75,8.8,.58,0);
  const flowerStockGeometry=new T.SphereGeometry(1,6,4);
  for(let i=0;i<12;i++){
    const x=75.1+i*1.07;
    cylinder(salesHall,p.terra,x,1.33,-69.95,.16,.30);
    // Compact shared low-poly petals keep the larger store's stock inexpensive.
    for(let j=0;j<3;j++)mesh(salesHall,flowerStockGeometry,i%2?p.orange:p.yellow,x+(j-1)*.11,1.59+(j%2)*.09,-69.95,.15,.13,.15);
  }
  for(const [text,x,y,z,w,h] of [
    ['CAJA / CHECKOUT',76.4,2.70,-45.7,2.3,.40],
    ['FOTOGRAFÍAS / PORTRAITS',81,2.85,-58.9,4.2,.48],
  ] as [string,number,number,number,number,number][]){
    sign(market,text,x,y,z,w,h,0);
    const bottom=y+h/2;
    for(const dx of [-w*.38,w*.38])box(market,m.iron,x+dx,(height+bottom)/2,z,.02,height-bottom,.02);
  }

  // ---------------------------------------------------------------------------
  // At the preparer's table and across the photo room, the neighborhood
  // positions its two shared practical lights at the actual fittings.
  const preparationLight=v(86.9,2.43,-44.2),printerLight=v(75.6,2.04,-54.4);
  // ---------------------------------------------------------------------------
  for(const [lx,lz] of [[76.0,-68.0],[81.0,-68.0],[86.6,-68.0],[76.0,-61.2],[81.0,-61.2],[86.6,-61.2],[76.0,-56.6],[81.0,-56.6],[86.6,-56.6],[76.0,-42.4],[81.0,-42.4],[86.6,-47.6],[76.0,-49.0],[86.6,-49.0]] as [number,number][])
    hangingLantern(market,lx,3.36,lz);
  for(const [sx,sz,rot] of [[73.2,-53.6,Math.PI/2],[73.2,-44.8,Math.PI/2],[88.8,-53.6,-Math.PI/2],[88.8,-44.8,-Math.PI/2],[78.0,-70.8,0],[84.0,-70.8,0],[78.0,-40.2,Math.PI],[84.0,-40.2,Math.PI]] as [number,number,number][]){
    const sconce=new T.Group();sconce.position.set(sx,0,sz);sconce.rotation.y=rot;market.add(sconce);
    box(sconce,m.iron,0,2.10,-.095,.18,.30,.24).name='Market sconce wall plate';
    box(sconce,m.iron,0,2.10,.05,.08,.055,.28);
    box(sconce,m.iron,0,2.06,.16,.06,.30,.06);
    box(sconce,m.window,0,2.30,.10,.10,.34,.22);
    // Concentric with the glass at local z=+0.10, matching the workshop's sconces.
    // It was authored at z=+0.05, i.e. 5 cm toward the wall, which left the flame
    // flush against the glass's rear inner face; neighborhood.ts poseFlames grows a
    // candle-classified flame 26.1 percent and lifts it 0.0201 m, and at that
    // maximum excursion the flame broke the rear face by 0.2 mm. Measured, not
    // assumed: centred, the tightest clearance to any glass face is 0.0498 m.
    box(sconce,p.flame,0,2.28,.10,.05,.14,.10);
  }
  // Candles along the main aisle and on the photograph tables: warmth without watts.
  // Just outside the 2.6 m talavera inlay that marks the main aisle, so nobody has to
  // step over a flame. Candles are not solid() and so are not colliders, but a candle
  // in the middle of a walking path still reads as an obstacle.
  for(const [kx,kz] of [[79.0,-51.2],[83.0,-51.2],[87.0,-51.2],[79.0,-46.8],[83.0,-46.8],[87.0,-46.8]] as [number,number][])
    candle(market,p,kx,.04,kz,.42);

  // ---------------------------------------------------------------------------
  // People. All invented, none a real-world counterpart. Placed clear of the main
  // aisle (z -50.4..-47.6), the cross aisle (x 79.4..81.6) and the 0.8 m
  // perimeter, and clear of every solid above.
  // ---------------------------------------------------------------------------
  // Rig facing, derived from the pottery workshop's shopkeeper, who stands south of that
  // counter at angle Math.PI in order to face it: rotation 0 faces +z (south, toward the
  // larger z), rotation Math.PI faces -z (north). Every angle below is chosen so the figure
  // faces the thing they are working at. This is a deduction from existing code, not
  // something anyone has seen rendered.
  type Role='cashier'|'shopper'|'printer'|'mourner'|'preparer'|'child';
  const actors:{rig:ReturnType<ResidentFactory>;role:Role;phase:number;baseY:number;baseRot:number}[]=[];
  function addVisitor(x:number,z:number,angle:number,color:T.Material,variant:number,role:Role,child=false){
    const rig=makeResident(color,variant,child);
    rig.group.name=`Memorial market ${role}`;
    rig.group.position.set(x,0,z);rig.group.rotation.y=angle;living.add(rig.group);
    actors.push({rig,role,phase:variant*1.7,baseY:0,baseRot:angle});
    return rig;
  }

  // The cashier, behind the counter facing the queue.
  const cashier=addVisitor(76.4,-46.6,0,p.purple,71,'cashier');
  cashier.arms[0].rotation.x=-.55;cashier.elbows[0].rotation.x=-.70;
  // The queue, four deep, facing the cashier. Spacing 0.86 m matches the floor
  // marks so the line reads as a real checkout line.
  const q1=addVisitor(76.4,-43.4,Math.PI,p.teal,72,'shopper');
  box(q1.torso,p.ochre,0,.96,.22,.22,.16,.18);
  const q2=addVisitor(76.4,-42.5,Math.PI,p.rose,73,'shopper');
  box(q2.torso,p.orange,0,.96,.22,.24,.16,.20);
  const queuedChild=addVisitor(75.9,-41.7,Math.PI,p.yellow,74,'child',true);
  queuedChild.arms[1].rotation.x=-1.15;
  const q4=addVisitor(76.5,-40.9,Math.PI*.94,p.cream,75,'shopper');
  box(q4.torso,p.purple,0,.96,.22,.20,.16,.18);
  // Two visitors at the photograph tables, and one waiting at the printer.
  const viewer=addVisitor(84.4,-55.4,Math.PI,p.paperTeal,76,'mourner'); // faces the table at z=-56.2
  viewer.arms[0].rotation.x=-.95;viewer.elbows[0].rotation.x=-1.05;
  const viewer2=addVisitor(86.6,-52.0,Math.PI,p.orange,77,'mourner'); // faces the table at z=-52.6
  viewer2.head.rotation.y=.42;
  const printer=addVisitor(75.6,-53.4,Math.PI,p.ochre,78,'printer'); // faces the bench at z=-54.4
  printer.arms[1].rotation.x=-1.25;printer.elbows[1].rotation.x=-.85;
  // Two people preparing the altar and a child handing up marigolds.
  const preparer=addVisitor(85.2,-40.6,Math.PI,p.pink,79,'preparer');
  preparer.arms[0].rotation.x=-1.35;preparer.elbows[0].rotation.x=-.55;
  const preparer2=addVisitor(83.0,-44.6,Math.PI,p.teal,80,'preparer'); // faces the bench at z=-44.2
  preparer2.arms[1].rotation.x=-1.05;
  const altarChild=addVisitor(86.8,-40.8,Math.PI,p.gold,81,'child',true); // faces the altar at z=-41.6
  altarChild.arms[0].rotation.x=-1.45;
  // Browsers in the enlarged sales hall stay beside displays, outside the aisle.
  addVisitor(77.8,-65.4,-Math.PI/2,p.teal,83,'shopper');
  addVisitor(83.9,-63.4,Math.PI/2,p.rose,84,'shopper');
  addVisitor(78.3,-68.5,Math.PI,p.ochre,85,'mourner');
  addVisitor(86.7,-68.6,Math.PI,p.paperTeal,86,'shopper');
  addVisitor(78.6,-59.0,-Math.PI*.35,p.pink,87,'shopper');
  addVisitor(84.8,-58.5,Math.PI*.35,p.cream,88,'shopper');
  addVisitor(84.6,-46.8,Math.PI*.75,p.ochre,90,'shopper');
  // The shopper browses beside the photo tables, clear of the doorway and the
  // centre of the cross aisle. Keep a body space even when animation is off.
  const walker=addVisitor(81.55,-54.6,0,p.rose,82,'shopper');
  const visitorSpaces=actors.map(({rig,role})=>{
    const {x,z}=rig.group.position,r=.28;
    return {minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:.06,maxY:role==='child'?1.28:1.85,name:rig.group.name};
  });
  const walkerSpace=visitorSpaces[visitorSpaces.length-1];
  // Copal smoke from the altar and monarchs over the petal path: two extra draws, no lights.
  const copalSmoke=risingSteam(living,'Altar copal incense smoke',85.85,.78,-41.05,12,'#e5ddff',1.5,.16);
  const altarButterflies=butterflies(living,'Memorial market monarch butterflies',6,[{x:85.2,y:1.0,z:-45.2,r:.9,h:.35},{x:85.3,y:.9,z:-43.4,r:.7,h:.3}],.085);

  // Detail lane: the store's street elevation carries a printed notice board and its
  // district's civic plaque; the two checkout counters trade candles and bread as well
  // as remembrance goods. All instanced, none of it animated.
  const props=new InstancedProps(market);
  dressDistrict(props,'market',collectFrontages(market,/memorial market west facade/));
  // Trade on the two counters that already exist: candles and a fruit dish on the
  // cashier's board (beside the till and the wrapped parcels), and votives at the end of
  // the rear flower counter, clear of the twelve vases ranged along it.
  // The till group is authored in world coordinates, so the goods are placed in world too.
  props.addWorld(GOOD.candleTray,{x:75.9,y:1.12,z:-45.16,s:.85});
  props.addWorld(GOOD.candleCluster,{x:74.72,y:1.12,z:-45.16,s:.9});
  props.addOn(salesHall,GOOD.candleCluster,{x:-6.9,y:1.20,z:-69.95,s:.9});
  props.addOn(salesHall,GOOD.candleCluster,{x:-6.3,y:1.20,z:-69.95,s:.85});
  props.flush();
  // Fold the builder's per-flower meshes into instanced blooms, leaves and stems.
  slimFlowers(market,p,[m.leaf,p.leaf],[m.leaf,m.wood]);

  // Keep the enlarged store in the artisan zone, including roof eaves. Geometry
  // is merged into spatial batches by the neighborhood builder.
  market.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  const center=v(cx,1.5,cz);
  return {
    visitorSpaces,
    placePracticalLights(camera:T.Vector3,print:T.PointLight,prep:T.PointLight){
      if(camera.x<69||camera.x>90||camera.z<-72||camera.z>-39||camera.y>height+1)return false;
      print.position.copy(printerLight);
      print.color.set('#ffc477');print.intensity=53;print.distance=24;print.decay=1.55;
      prep.position.copy(preparationLight);
      prep.color.set('#ffdcaa');prep.intensity=52;prep.distance=25;prep.decay=1.55;
      return true;
    },
    update(time:number,motion:boolean,camera:T.Vector3){
      if(!motion||camera.distanceToSquared(center)>82*82)return;
      swayPennants(time);copalSmoke.pose(time);altarButterflies.pose(time);
      for(const a of actors){
        const t=time*2.0+a.phase;
        if(a.role==='child'){
          a.rig.group.position.y=a.baseY+Math.max(0,Math.sin(t*1.5))*.055;
          a.rig.arms[0].rotation.x=-.35+Math.sin(t*1.5)*.55;
          a.rig.arms[1].rotation.x=-.35+Math.sin(t*1.5+Math.PI)*.55;
        }else if(a.role==='cashier'){
          // Stamp and wrap: a small repeated motion at the till.
          a.rig.arms[0].rotation.x=-.55+Math.sin(t*1.9)*.22;
          a.rig.elbows[0].rotation.x=-.70+Math.sin(t*1.9+.6)*.18;
          a.rig.head.rotation.y=Math.sin(t*.42)*.16;
        }else if(a.role==='printer'){
          a.rig.arms[1].rotation.x=-1.25+Math.sin(t*1.5)*.16;
          a.rig.elbows[1].rotation.x=-.85+Math.sin(t*1.5+.5)*.20;
          a.rig.head.rotation.x=-.18+Math.sin(t*.8)*.05;
        }else if(a.role==='mourner'){
          // Looking at a photograph: slow, small, mostly still.
          a.rig.head.rotation.y=Math.sin(t*.28)*.10;
          a.rig.head.rotation.x=-.10+Math.sin(t*.36)*.035;
          a.rig.group.position.y=a.baseY+Math.sin(t*.6)*.006;
        }else if(a.role==='preparer'){
          a.rig.arms[0].rotation.x=-1.10+Math.sin(t*1.25)*.30;
          a.rig.arms[1].rotation.x=-1.10+Math.sin(t*1.25+Math.PI)*.30;
          a.rig.elbows[0].rotation.x=-.60+Math.sin(t*1.25+.4)*.22;
          a.rig.elbows[1].rotation.x=-.60+Math.sin(t*1.25+.4)*.22;
        }else{
          // Shoppers in the queue shift their weight and glance at displays; front buyer offers parcel.
          const isQueueFront=a.rig===q1;
          a.rig.group.rotation.y=a.baseRot+Math.sin(t*.45)*.055;
          a.rig.head.rotation.y=Math.sin(t*.38+.6)*.18;
          if(isQueueFront){
            const offer=Math.max(0,Math.sin(t*.55));
            a.rig.arms[0].rotation.x=-.72-offer*.25;
            a.rig.arms[1].rotation.x=-.70-offer*.25;
          }else{
            a.rig.arms[0].rotation.x=Math.sin(t*.9)*.10;
            a.rig.arms[1].rotation.x=Math.sin(t*.9+Math.PI)*.10;
          }
        }
      }
      const speed=Math.cos(time*.32), stride=Math.sin(time*4.3)*Math.abs(speed);
      walker.group.position.z=-54.6+Math.sin(time*.32)*3.2;
      walker.group.rotation.y=Math.PI*T.MathUtils.smoothstep(-speed,-.16,.16);
      walker.legs[0].rotation.x=stride*.26;walker.legs[1].rotation.x=-stride*.26;
      walker.arms[0].rotation.x=-stride*.16;walker.arms[1].rotation.x=stride*.16;
      walkerSpace.minZ=walker.group.position.z-.28;walkerSpace.maxZ=walker.group.position.z+.28;
    },
  };
}
