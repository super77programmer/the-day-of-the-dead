import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,bouquet,flower,sign,sugarSkulls,mesh} from './objects';
import {createFurnitureKit,createGuitarOnStand,createMusicStand} from './furniture';
import {createCarryable,createFarolLantern,createKiln,createMarigoldGarland,createPetalFringe,createPotterWheel} from './decor-props';
/** Authored room furnishings, placed behind counters, along side walls, or above visitor headroom. */
export function furnishAfterlife(g:T.Group,p:Palette,id:string){
 const kit=createFurnitureKit(p);
 const brass=(x:number,y:number,z:number,r:number)=>{const m=mesh(g,new T.TorusGeometry(r,.025,5,18),p.gold,x,y,z);m.rotation.x=Math.PI/2;};
 const cup=(x:number,y:number,z:number)=>{cylinder(g,p.cream,x,y,z,.10,.16);cylinder(g,p.dark,x,y+.082,z,.077,.006);const h=mesh(g,new T.TorusGeometry(.065,.018,4,12),p.cream,x+.105,y,z);h.rotation.y=Math.PI/2;};
 const name=(s:string)=>{const h=new T.Group();h.name=s;g.add(h);return h;};
 const chair=(parent:T.Group,x:number,z:number,yaw:number)=>{
  const c=new T.Group();c.position.set(x,0,z);c.rotation.y=yaw;parent.add(c);
  box(c,p.wood,0,.46,0,.44,.06,.44);
  box(c,p.wood,0,.78,-.19,.44,.58,.06);
  for(const lx of [-.18,.18])for(const lz of [-.18,.18])box(c,p.wood,lx,.22,lz,.05,.44,.05);
 };
 const sconceCandle=(parent:T.Group,x:number,y:number,z:number)=>{
  cylinder(parent,p.cream,x,y,z,.04,.22);
  ball(parent,p.flame,x,y+.15,z,.048,.065,.048);
 };

 if(id==='bakery'){
  const oven=name('Masonry bread oven · hearth and peel');
  // The horno was a coloured brick with a sphere on top and nine cream boxes faking an arch. It is the
  // shared adobe kiln now — swept dome on a stone hearth pad, brick-laid stoke mouth, flue, fuel pile
  // and four loaves actually baking inside — turned to face the counter so the family can see the bread
  // come out. The room keeps its own tall flue stack and the baker's peel beside it.
  createKiln(oven,kit,{label:'Barrio bread horno',ware:'bread',fire:p.flame}).position.set(2.85,0,-3.18);
  box(oven,p.terra,3.2,3.5,-3.3,.55,2,.55);box(oven,p.wood,2.2,1.65,-3.7,.07,1.9,.09);
  for(const x of [-1.45,-.55,.35,1.25]){ball(g,p.ochre,x,1.02,-1.65,.26,.13,.23);for(const a of [0,Math.PI/2]){const bone=ball(g,p.cream,x,1.14,-1.65,.22,.025,.035);bone.rotation.y=a;}ball(g,p.cream,x,1.17,-1.65,.055,.035,.055);}
  for(const z of [-3.5,-3.1]){cylinder(g,p.cream,-.8,.35,z,.22,.7);box(g,p.wood,.1,.35,z,.6,.55,.32);}
  // Perimeter bakery display shelving (west wall x = -4.85, z = -2.4..2.0) loaded with pan de muerto, conchas & sugar skulls
  const rack=name('Bakery wall bread & calavera display shelves');
  const calaveras:{x:number;y:number;z:number;s:number;ry:number}[]=[];
  box(rack,p.wood,-4.85,1.15,-.2,.48,2.25,4.6);
  for(const sy of [.55,1.12,1.68]){
   box(rack,p.woodLight,-4.78,sy,-.2,.52,.05,4.5);
   for(let k=0;k<6;k++){
    const pz=-2.1+k*.74;
    if((k+Math.round(sy*2))%2===0){
     ball(rack,p.ochre,-4.72,sy+.10,pz,.16,.10,.16);
     ball(rack,p.cream,-4.72,sy+.18,pz,.06,.04,.06);
    }else{
     calaveras.push({x:-4.72,y:sy+.02,z:pz,s:.19,ry:k%2?.5:-.4});
    }
   }
  }
  // Iced sugar skulls, not white ellipsoids: one instanced batch of the tour's own calavera, with
  // piped flowers and sockets already baked into the vertices.
  sugarSkulls(rack,calaveras,0,'Bakery wall calaveras',g);
  // East-side dough kneading & pastry display table (x = 4.45, z = 0.6) + hanging copper pans above counter
  box(rack,p.wood,4.45,.46,.6,1.2,0.92,2.8);
  box(rack,p.cream,4.45,.94,.6,1.26,.05,2.86);
  ball(rack,p.bread,4.45,1.04,.1,.28,.11,.26);
  cylinder(rack,p.wood,4.45,1.01,.6,.045,.46).rotation.x=Math.PI/2;
  for(let k=0;k<4;k++){
   const bx=4.45,bz=1.10+k*.28;
   ball(rack,p.ochre,bx,1.02,bz,.15,.08,.15);
  }
  for(let i=0;i<5;i++){
   const px=-2.1+i*1.05;
   cylinder(rack,p.gold,px,2.95,-1.7,.012,.65);
   cylinder(rack,p.terra,px,2.55,-1.7,.22,.06).rotation.x=Math.PI/2;
  }
  for(let i=0;i<7;i++)box(g,i%2?p.terra:p.cream,-3.5+i*1.15,4.4,4.38,1.1,.13,1.15);
  sign(g,'Horno de familia · recetas que viajan',0,2.9,-5.2,5.6,.42);
 }

 if(id==='flower-shop'){
  const pergola=name('Florist pergola · woven baskets and cempasúchil');
  for(const x of [-3.35,3.35])cylinder(pergola,p.wood,x,1.75,2.95,.09,3.5);
  for(const z of [1.9,2.5,3.1])box(pergola,p.wood,0,3.55,z,7,.12,.12);
  for(let i=0;i<12;i++){const x=-3+i*.55,z=i%2?2:3;flower(pergola,p,x,3.5,z,.16,i%3?p.orange:p.pink);ball(pergola,p.leaf,x,3.38,z,.13,.12,.08);}
  for(let i=0;i<4;i++){const x=-1.2+i*.8;cylinder(g,p.terra,x,1,-1.7,.23,.26);bouquet(g,p,x,1.17,-1.7,.42);brass(x,.94,-1.7,.24);}
  for(let i=0;i<3;i++){cylinder(g,p.wood,1+i*.7,.4,-3.2,.28,.8);bouquet(g,p,1+i*.7,.85,-3.2,.5);}
  // Marigold swags strung between the pergola beams, with the petal fringe that hangs below them,
  // and one bunch already tied for carrying out of the shop.
  createMarigoldGarland(pergola,kit,{from:[-3.3,3.4,2.6],to:[3.3,3.4,2.6],sag:.30,count:16,seed:611,name:'Florist marigold swag'});
  createPetalFringe(pergola,kit,{span:6.4,count:36,seed:733,label:'Florist petal fringe'}).position.set(0,3.05,2.62);
  // One bunch already tied and waiting on the counter's free left end, at pick-up height. The counter
  // is a registered shop solid, so the bunch is covered by a collider instead of standing in the aisle.
  createCarryable(g,kit,'marigoldBunch',{label:'Tied cempasúchil bunch for carrying'}).position.set(-2.6,1.06,-1.7);
  // Twin 3-tiered marigold & celosia flower bleachers along west (x=-3.55) and east (x=+3.55) walls
  const tiers=name('Tiered marigold & celosia flower bleachers');
  for(const side of [-1,1]){
   const wx=side*4.6;
   for(let row=0;row<3;row++){
    const stepX=wx-side*(row*.28);
    box(tiers,p.wood,stepX,.24+row*.38,-.2,0.52,0.48+row*.76,4.8);
    for(let k=0;k<5;k++){
     const fz=-2.0+k*1.0;
     cylinder(tiers,p.terra,stepX,.56+row*.38,fz,.16,.24);
     bouquet(tiers,p,stepX,.74+row*.38,fz,.34);
    }
   }
  }
  // West-back terracotta pot & brass watering can nook + hanging floral wreaths overhead
  for(let k=0;k<3;k++){
   cylinder(tiers,p.terra,-2.6+k*.65,.22,-3.35,.20,.44);
   flower(tiers,p,-2.6+k*.65,.48,-3.35,.18,k%2?p.pink:p.orange);
  }
  for(const wx of [-2.0,0,2.0]){
   const wreath=mesh(tiers,new T.TorusGeometry(.42,.08,6,18),p.orange,wx,2.65,-5.25);
   wreath.name='Marigold corona wreath';
   for(let j=0;j<6;j++){
    const a=j/6*Math.PI*2;
    flower(tiers,p,wx+Math.cos(a)*.42,2.65+Math.sin(a)*.42,-5.17,.10,j%2?p.yellow:p.pink);
   }
  }
  sign(g,'Cempasúchil · un camino de bienvenida',0,2.9,-5.25,5.6,.42);
 }

 if(id==='alebrije-gallery'){
  const shelf=name('Artisan display · owl, rabbit, lizard and flying spirit');
  for(let i=0;i<3;i++){
   const x=-1.5+i*1.5,col=[p.paperTeal,p.pink,p.orange][i],a=new T.Group();a.name=['Painted owl','Painted rabbit','Painted lizard'][i];a.position.set(x,1,-1.75);shelf.add(a);
   ball(a,col,0,.25,0,i===2?.34:.23,.28,.18);ball(a,col,0,.62,.02,.2,.18,.16);
   if(i===0)for(const side of [-1,1]){const wing=ball(a,p.orange,side*.26,.3,0,.12,.25,.04);wing.rotation.z=side*.35;ball(a,p.cream,side*.085,.65,.16,.078,.084,.025);ball(a,p.dark,side*.085,.65,.185,.034,.04,.015);}
   if(i===1)for(const side of [-1,1]){const ear=ball(a,p.paperTeal,side*.10,.95,0,.06,.26,.055);ear.rotation.z=side*.18;ball(a,p.cream,side*.075,.66,.16,.04,.05,.02);}
   if(i===2){for(const side of [-1,1])for(const z of [-.12,.12])ball(a,p.teal,side*.30,.08,z,.18,.045,.06);for(let k=0;k<5;k++)ball(a,p.pink,.25+k*.1,.20-k*.02,-.03,.11-k*.015,.06,.06);}
   for(let dot=0;dot<5;dot++)ball(a,p.gold,-.14+dot*.07,.32,.181,.018,.025,.012);
  }
  box(g,p.wood,2.5,1.05,-3.2,1.7,.12,.8);for(let i=0;i<5;i++){cylinder(g,[p.pink,p.teal,p.orange][i%3],1.95+i*.25,1.2,-3.15,.075,.17);cylinder(g,p.wood,1.95+i*.25,1.43,-3.15,.012,.3);}
  for(const x of [-2.9,2.9]){box(g,p.gold,x,2.75,-5.25,1.1,1.15,.05);box(g,p.teal,x,2.75,-5.20,.95,1,.025);for(let i=0;i<5;i++)flower(g,p,x,2.5+i*.1,-5.16,.08,i%2?p.pink:p.orange);}
  // 6 Sculpted gallery pedestals along the west & east side walls (clear of central 6.4 m aisle)
  const pedColors:[T.Material,T.Material,T.Material][]=[
   [p.purple,p.orange,p.gold],[p.teal,p.pink,p.cream],[p.rose,p.paperTeal,p.yellow],
   [p.orange,p.purple,p.pink],[p.paperTeal,p.gold,p.rose],[p.pink,p.teal,p.orange],
  ];
  for(let idx=0;idx<6;idx++){
   const side=idx<3?-1:1,pz=-1.8+(idx%3)*1.8,px=side*4.6,[bMat,wMat,cMat]=pedColors[idx];
   box(shelf,p.stone,px,.50,pz,.78,1.00,.78);
   box(shelf,p.gold,px,1.02,pz,.84,.06,.84);
   ball(shelf,bMat,px,1.25,pz,.18,.15,.26);
   ball(shelf,wMat,px-side*.16,1.42,pz,.12,.12,.14);
   for(const ws of [-1,1])box(shelf,wMat,px,1.34,pz+ws*.22,.05,.04,.30).rotation.x=ws*.42;
   cylinder(shelf,cMat,px-side*.20,1.56,pz,.035,.18);
  }
  // Dramatic 3.4 m Winged Dragon-Owl Alebrije suspended in the soaring double-height atrium (y = 5.4 m)
  const aerial=name('Suspended flying gallery alebrije');
  aerial.position.set(0,5.4,.6);aerial.scale.setScalar(1.35);
  cylinder(aerial,p.gold,0,1.22,0,.018,2.45).name='Gallery sculpture ceiling cable';
  ball(aerial,p.paperTeal,0,0,0,.32,.26,.55);
  ball(aerial,p.pink,0,.24,.46,.22,.22,.24);
  for(const side of [-1,1]){
   const w=box(aerial,p.orange,side*.65,.12,0,.95,.05,.52);w.rotation.z=side*.24;
   const h=cylinder(aerial,p.gold,side*.12,.42,.42,.03,.26);h.rotation.z=-side*.35;
  }
  box(g,p.wood,0,2.66,-6.20,6.32,.79,.11);
  sign(g,'ALEBRIJES · PINTADOS A MANO',0,2.66,-6.14,6.16,.64);
 }

 if(id==='cafe'){
  // Wooden bistro chairs around FOUR round tables + cozy back café sconce lamps & hot chocolate counter
  for(const x of [-2.4,2.4])for(const tz of [-0.4,2.0]){
   for(const z of [tz-.25,tz+.25])cup(x,.95,z);
   brass(x,.87,tz,.55);
   chair(g,x-.82,tz,Math.PI/2);
   chair(g,x+.82,tz,-Math.PI/2);
   chair(g,x,tz-.82,0);
   chair(g,x,tz+.82,Math.PI);
  }
  // Bar counter mugs, copper chocolate pots, molinillos & rear espresso shelf (z = -3.85)
  for(let i=0;i<7;i++){cup(-2.1+i*.7,1.02,-3.65);}
  for(const px of [-2.85,2.85]){
   cylinder(g,p.terra,px,1.16,-3.65,.22,.46);
   cylinder(g,p.gold,px,1.41,-3.65,.16,.06);
  }
  box(g,p.wood,0,1.90,-4.95,6.8,.10,.46);
  for(let i=0;i<9;i++){
   const sx=-2.8+i*.7;
   cylinder(g,i%2?p.cream:p.terra,sx,2.08,-4.92,.11,.24);
   cup(sx,2.04,-4.80);
  }
  // Framed musical song & poetry plaques on side walls
  for(const side of [-1,1]){
   box(g,p.gold,side*5.2,2.05,-1.4,.05,1.15,.95);
   box(g,p.rose,side*5.17,2.05,-1.4,.02,.96,.76);
   box(g,p.gold,side*5.2,2.05,1.6,.05,1.15,.95);
   box(g,p.teal,side*5.17,2.05,1.6,.02,.96,.76);
  }
  const guitar=name('Café guitar and small song stage');ball(guitar,p.ochre,3.2,1.8,-4.8,.30,.40,.10);ball(guitar,p.ochre,3.2,2.1,-4.8,.24,.28,.1);ball(guitar,p.dark,3.2,2.03,-4.68,.10,.10,.02);box(guitar,p.wood,3.2,2.7,-4.8,.09,1,.07);for(let i=0;i<4;i++)box(guitar,p.cream,3.17+i*.02,2.5,-4.67,.004,1.2,.004);
  for(const x of [-4.4,4.4]){cylinder(g,p.wood,x,1.85,4.6,.07,3.7);box(g,p.wood,x,3.6,1.2,.14,.14,6.4);}
  for(let i=0;i<11;i++)box(g,i%2?p.cream:p.teal,-4.0+i*.8,3.65,4.6,.76,.14,2.3);
  sign(g,'Café del Reencuentro · chocolate y canción',0,2.9,-5.1,5.6,.42);
 }

 if(id==='customs'){
  const welcome=name('Family portrait · the grandmother from the Living World');
  box(welcome,p.gold,.8,1.7,-1.78,.95,1.2,.1);const texture=new T.TextureLoader().load('/assets/abuelita-portrait.jpg');texture.colorSpace=T.SRGBColorSpace;texture.userData.realmOwned=true;
  const material=new T.MeshBasicMaterial({map:texture});material.userData.realmOwned=true;mesh(welcome,new T.PlaneGeometry(.79,1.04),material,.8,1.7,-1.71);
  box(g,p.cream,-.65,.94,-1.7,.65,.05,.45);box(g,p.rose,-.65,.975,-1.7,.62,.01,.4);flower(g,p,-.6,1,-1.7,.13,p.orange);
  // Brass scales, archival memory ledger & candlelights on the customs counter
  box(g,p.cream,-1.75,.98,-1.7,.56,.06,.38);
  cylinder(g,p.gold,-2.25,1.16,-1.7,.04,.38);box(g,p.gold,-2.25,1.34,-1.7,.44,.03,.03);
  sconceCandle(g,1.95,1.08,-1.7);sconceCandle(g,-1.25,1.08,-1.7);
  // Rear archival cubby wall filled with golden memory scrolls & remembrance albums (z = -4.95)
  const archive=name('Customs memory scroll archives');
  box(archive,p.wood,0,1.25,-4.95,8.6,2.45,.46);
  for(const ry of [.65,1.25,1.85]){
   box(archive,p.gold,0,ry,-4.72,8.4,.04,.44);
   for(let k=0;k<10;k++){
    const sx=-3.6+k*.8;
    cylinder(archive,k%2?p.cream:p.ochre,sx,ry+.12,-4.76,.055,.32).rotation.x=Math.PI/2;
    box(archive,[p.rose,p.teal,p.purple,p.gold][k%4],sx+.24,ry+.14,-4.78,.18,.22,.26);
   }
  }
  // West & east side remembrance gallery shelves & framed portraits + waiting bench
  for(const side of [-1,1]){
   const wx=side*5.25;
   box(archive,p.wood,wx,1.15,-.3,.28,.10,4.8);
   for(let k=0;k<4;k++){
    const fz=-1.8+k*1.1;
    sconceCandle(archive,wx-side*.06,1.30,fz);
    box(archive,p.gold,wx+side*.06,2.05,fz,.05,.82,.64);
    box(archive,k%2?p.teal:p.rose,wx+side*.03,2.05,fz,.02,.66,.48);
   }
  }
  // Visitor welcome bench along west foyer edge (clear of central aisle)
  box(archive,p.wood,-3.8,.44,1.6,.68,.10,2.1);
  box(archive,p.purple,-3.8,.50,1.6,.64,.04,2.04);
  for(const bz of [.85,2.35])box(archive,p.wood,-3.8,.22,bz,.62,.44,.08);
  sign(g,'La misma fotografía · el mismo cariño',0,2.9,-5.1,5.6,.42);
 }

 // Market: stacked pottery, woven mats and a fruit pyramid.
 if(id==='market'){
  const stall=name('Market stall · pottery, woven mats and fruit');
  box(stall,p.wood,0,.9,-1.8,6.5,.18,1.8);
  for(let row=0;row<3;row++)for(let i=0;i<7;i++){const x=-2.6+i*.75,col=[p.terra,p.ochre,p.teal][row%3];cylinder(stall,col,x,1.05+row*.32,-1.8,.16,.22);cylinder(stall,p.cream,x,1.18+row*.32,-1.8,.18,.03);}
  for(const x of [-2.8,-1.4,0,1.4,2.8])bouquet(stall,p,x,1.55,-1.8,.45);
  for(let i=0;i<6;i++)box(stall,i%2?p.ochre:p.rose,-2.5+i*.9,2.1,-3.4,.7,.3,.5);
  sign(g,'Mercado de las Ofrendas · cada objeto viaja con su historia',0,2.9,-3.81,5,.35);
 }
 // Cantina: long counter, mugs and a hanging piñata.
 if(id==='cantina'){
  const bar=name('Cantina counter · mugs and a piñata');
  box(bar,p.wood,0,.9,-1.8,5.5,.2,1.8);box(bar,p.dark,0,1.1,-1.8,5.6,.1,1.9);
  for(let i=0;i<8;i++){cylinder(bar,p.cream,-2+i*.55,1.25,-1.8,.1,.14);cylinder(bar,p.gold,-2+i*.55,1.33,-1.8,.12,.02);}
  for(const x of [-2.5,2.5]){cylinder(g,p.wood,x,3.5,3.2,.06,3.5);box(g,p.wood,x,3.6,3.2,.14,.14,5);}
  for(let i=0;i<7;i++)box(g,i%2?p.rose:p.teal,-2.3+i*.7,3.65,3.2,.7,.12,2.3);
  const pinata=name('Piñata de papel');mesh(pinata,new T.SphereGeometry(.4,12,10),p.paperTeal,-1,2.8,3.4,.4,.4,.4);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(pinata,new T.ConeGeometry(.08,.3,5),i%2?p.rose:p.yellow,Math.cos(a)*.35,2.8,3.4+Math.sin(a)*.35,.08,.3);}
  sign(g,'Cantina de los Sueños · una copa por el camino',0,2.9,-3.81,5,.35);
 }
 // Workshop: richly outfitted mask-carving counter, tiered mask blanks, mirror fitting bay, and overhead drying rack.
 if(id==='workshop'){
  const bench=name('Mask-making workshop · sculpted masks, pigments and drying line');
  const maskGeo=new T.SphereGeometry(1,6,5);
   box(bench,p.wood,0,.385,-1.8,5.45,.77,1.48);
   box(bench,p.wood,0,.85,-1.8,5.6,.16,1.65);
   box(bench,p.gold,0,.94,-1.8,5.7,.04,1.72).name='Mask workshop worktop';
  for(let i=0;i<5;i++){
   const x=-2.0+i*1.0,faceMat=[p.rose,p.paperTeal,p.ochre,p.purple,p.gold][i];
   mesh(bench,maskGeo,faceMat,x,1.12,-1.68,.20,.26,.11);
   for(const sx of [-.065,.065])box(bench,p.dark,x+sx,1.17,-1.58,.06,.05,.04);
   if(i%2===0){for(const sx of [-.14,.14])cylinder(bench,p.gold,x+sx,1.34,-1.68,.035,.18).rotation.z=-sx*1.8;}
   else{for(let f=0;f<3;f++)box(bench,[p.pink,p.teal,p.orange][f],x+(f-1)*.11,1.38,-1.70,.05,.18,.02);}
   cylinder(bench,[p.teal,p.pink,p.orange,p.cream,p.purple][i],x+.32,1.01,-2.05,.075,.11);
  }
  box(bench,p.wood,.45,1.65,-4.92,6.4,.12,.55);
  box(bench,p.wood,.45,2.30,-4.92,6.4,.12,.55);
  for(let row=0;row<2;row++)for(let k=0;k<6;k++){
   const mx=-2.1+k*1.0,my=1.84+row*.65;
   mesh(bench,maskGeo,[p.cream,p.rose,p.teal,p.ochre,p.purple,p.pink][(k+row)%6],mx,my,-4.84,.16,.21,.08);
   box(bench,p.dark,mx,my+.04,-4.76,.14,.05,.03);
  }
  box(bench,p.gold,-4.2,1.85,-5.05,.95,1.35,.06);box(bench,p.window,-4.2,1.85,-5.01,.80,1.20,.03);
  box(bench,p.wood,0,2.92,4.2,6.4,.10,.45);
  for(let i=0;i<6;i++){
   const x=-2.5+i*1.0;
   mesh(bench,maskGeo,[p.rose,p.teal,p.ochre,p.purple,p.pink,p.gold][i],x,2.66,4.2,.19,.24,.10);
   box(bench,p.gold,x,2.86,4.2,.06,.08,.06);
  }
  // A clay wheel for pressing positives off the mask, at working height with a vessel mid-throw.
  const clayWheel=createPotterWheel(bench,kit,{label:'Mask shop clay positive wheel'});
  clayWheel.position.set(-3.4,0,-3.6);clayWheel.rotation.y=Math.PI*.22;
  // Beeswax candle-dipping wheel on the east craft wing
  brass(3.8,2.55,-1.8,.85);cylinder(bench,p.gold,3.8,3.25,-1.8,.03,1.4);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,dx=3.8+Math.cos(a)*.80,dz=-1.8+Math.sin(a)*.80;cylinder(bench,p.cream,dx,2.24,dz,.036,.52);box(bench,p.gold,dx,2.52,dz,.03,.08,.03);}
  sign(g,'Taller de Máscaras · cada rostro es una historia',0,2.9,-5.1,5.6,.42);
 }
 // Music hall: instruments on wall racks and a small stage.
 if(id==='music-hall'){
  const stage=name('Music hall · instruments and small stage');
  box(stage,p.wood,0,.5,-3.2,4,.12,2);box(stage,p.wood,0,.6,-3.2,4,.06,2.2);
  // Two of those three "instruments" were a post with an ellipsoid on top. They are a raked
  // classical guitar on its stand, a second guitar a quarter-turn off it, and a wire music stand
  // with engraved pages, all at real dimensions and all from the tour's shared factories.
  for(const [x,ry] of [[-2,.5],[0,-.35]] as const){
   const guitar=createGuitarOnStand(stage,kit,{label:'Music hall house guitar'});
   guitar.position.set(x,.6,-3.1);guitar.rotation.y=ry;
  }
  createMusicStand(stage,kit,{label:'Music hall music stand',at:[2,.6,-3.1]});
  for(const x of [-2.8,2.8]){for(let i=0;i<3;i++){box(g,p.wood,x,2.5+i*.6,3.4,.1,.2,.1);ball(g,[p.rose,p.teal,p.ochre][i],x,2.8+i*.6,3.4,.15,.1,.15);}}
  for(let i=0;i<6;i++){cylinder(g,p.cream,-2.5+i*.8,1.2,-1.8,.08,.12);}
  sign(g,'Sala de los Acordes · la música no se deja',0,2.9,-3.81,5,.35);
 }
 // Candle maker: wax pots, suspended brass dipping carousel wheel, wick racks and tiered candelabrum display.
 if(id==='candle-maker'){
  const wax=name('Candle-making · wax pots, dipping wheel and wick racks');
  box(wax,p.wood,0,.48,-1.8,5.4,.96,1.45);
  for(let i=0;i<5;i++){const x=-2+i*1;cylinder(wax,p.terra,x,1.13,-1.8,.30,.34);ball(wax,p.ochre,x,1.27,-1.8,.23,.12,.23);ball(wax,p.flame,x,1.38,-1.8,.07,.06,.07);}
  brass(0,2.55,-1.8,.95);cylinder(wax,p.gold,0,3.15,-1.8,.03,1.2);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.cos(a)*.92,dz=-1.8+Math.sin(a)*.92;cylinder(wax,p.cream,dx,2.24,dz,.036,.52);box(wax,p.gold,dx,2.52,dz,.03,.08,.03);}
  for(let i=0;i<7;i++){const x=-2.7+i*.9;cylinder(wax,p.cream,x,1.5+i*.05,-3.4,.10,.88);ball(wax,p.flame,x,2.0+i*.05,-3.4,.06,.05,.06);}
  for(const x of [-2.5,2.5]){box(wax,p.wood,x,2.2,3.2,.1,.1,4);for(let i=0;i<4;i++)cylinder(wax,p.cream,x,2.3+i*.3,3.2+i*.5-.75,.06,.6);}
  // Shop goods the visitor can pick up: a pair of dipped beeswax candles on the counter, and one
  // finished tin farol with its candle inside, hung where the wick rack lights it.
  createCarryable(wax,kit,'candleBundle',{label:'Candle shop pair for carrying'}).position.set(1.6,1.16,-1.5);
  createFarolLantern(wax,kit,{height:.36,label:'Candle shop farol sample'}).position.set(2.5,2.02,3.0);
  sign(g,'Fábrica de Velas · cada luz guía a alguien',0,2.9,-3.81,5,.35);
 }
}
