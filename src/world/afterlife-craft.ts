import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,bouquet,flower,sign,mesh} from './objects';
/** Authored room furnishings, placed behind counters or above visitor headroom. */
export function furnishAfterlife(g:T.Group,p:Palette,id:string){
 const brass=(x:number,y:number,z:number,r:number)=>{const m=mesh(g,new T.TorusGeometry(r,.025,5,18),p.gold,x,y,z);m.rotation.x=Math.PI/2;};
 const cup=(x:number,y:number,z:number)=>{cylinder(g,p.cream,x,y,z,.10,.16);cylinder(g,p.dark,x,y+.082,z,.077,.006);const h=mesh(g,new T.TorusGeometry(.065,.018,4,12),p.cream,x+.105,y,z);h.rotation.y=Math.PI/2;};
 const name=(s:string)=>{const h=new T.Group();h.name=s;g.add(h);return h;};
 if(id==='bakery'){
  const oven=name('Masonry bread oven · hearth and peel');
  box(oven,p.terra,2.85,1.05,-3.18,1.5,2.1,1.05);ball(oven,p.terra,2.85,2.05,-3.18,.77,.7,.52);box(oven,p.dark,2.85,1.55,-2.64,1,.68,.025);
  for(let i=0;i<9;i++){const a=i/8*Math.PI;box(oven,p.cream,2.85+Math.cos(a)*.55,1.5+Math.sin(a)*.5,-2.60,.20,.18,.12);}
  box(oven,p.ochre,2.85,1.23,-2.6,.78,.08,.36);box(oven,p.terra,3.2,3.5,-3.3,.55,2,.55);box(oven,p.wood,2.2,1.65,-3.7,.07,1.9,.09);
  for(const x of [-1.45,-.55,.35,1.25]){ball(g,p.ochre,x,1.02,-1.65,.26,.13,.23);for(const a of [0,Math.PI/2]){const bone=ball(g,p.cream,x,1.14,-1.65,.22,.025,.035);bone.rotation.y=a;}ball(g,p.cream,x,1.17,-1.65,.055,.035,.055);}
  for(const z of [-3.5,-3.1]){cylinder(g,p.cream,-.8,.35,z,.22,.7);box(g,p.wood,.1,.35,z,.6,.55,.32);}
  for(let i=0;i<7;i++)box(g,i%2?p.terra:p.cream,-3.5+i*1.15,4.4,4.38,1.1,.13,1.15);
  sign(g,'Horno de familia · recetas que viajan',0,2.9,-3.81,5,.35);
 }
 if(id==='flower-shop'){
  const pergola=name('Florist pergola · woven baskets and cempasúchil');
  for(const x of [-3.35,3.35])cylinder(pergola,p.wood,x,1.75,2.95,.09,3.5);
  for(const z of [1.9,2.5,3.1])box(pergola,p.wood,0,3.55,z,7,.12,.12);
  for(let i=0;i<12;i++){const x=-3+i*.55,z=i%2?2:3;flower(pergola,p,x,3.5,z,.16,i%3?p.orange:p.pink);ball(pergola,p.leaf,x,3.38,z,.13,.12,.08);}
  for(let i=0;i<4;i++){const x=-1.2+i*.8;cylinder(g,p.terra,x,1,-1.7,.23,.26);bouquet(g,p,x,1.17,-1.7,.42);brass(x,.94,-1.7,.24);}
  for(let i=0;i<3;i++){cylinder(g,p.wood,1+i*.7,.4,-3.2,.28,.8);bouquet(g,p,1+i*.7,.85,-3.2,.5);}
  sign(g,'Cempasúchil · un camino de bienvenida',0,2.9,-3.81,5,.35);
 }
 if(id==='alebrije-gallery'){
  const shelf=name('Artisan display · owl, rabbit and lizard');
  for(let i=0;i<3;i++){
   const x=-1.5+i*1.5,col=[p.paperTeal,p.pink,p.orange][i],a=new T.Group();a.name=['Painted owl','Painted rabbit','Painted lizard'][i];a.position.set(x,1,-1.75);shelf.add(a);
   ball(a,col,0,.25,0,i===2?.34:.23,.28,.18);ball(a,col,0,.62,.02,.2,.18,.16);
   if(i===0)for(const side of [-1,1]){const wing=ball(a,p.orange,side*.26,.3,0,.12,.25,.04);wing.rotation.z=side*.35;ball(a,p.cream,side*.085,.65,.16,.078,.084,.025);ball(a,p.dark,side*.085,.65,.185,.034,.04,.015);}
   if(i===1)for(const side of [-1,1]){const ear=ball(a,p.paperTeal,side*.10,.95,0,.06,.26,.055);ear.rotation.z=side*.18;ball(a,p.cream,side*.075,.66,.16,.04,.05,.02);}
   if(i===2){for(const side of [-1,1])for(const z of [-.12,.12])ball(a,p.teal,side*.30,.08,z,.18,.045,.06);for(let k=0;k<5;k++)ball(a,p.pink,.25+k*.1,.20-k*.02,-.03,.11-k*.015,.06,.06);}
   for(let dot=0;dot<5;dot++)ball(a,p.gold,-.14+dot*.07,.32,.181,.018,.025,.012);
  }
  box(g,p.wood,2.5,1.05,-3.2,1.7,.12,.8);for(let i=0;i<5;i++){cylinder(g,[p.pink,p.teal,p.orange][i%3],1.95+i*.25,1.2,-3.15,.075,.17);cylinder(g,p.wood,1.95+i*.25,1.43,-3.15,.012,.3);}
  for(const x of [-2.9,2.9]){box(g,p.gold,x,2.75,-3.8,1.1,1.15,.05);box(g,p.teal,x,2.75,-3.75,.95,1,.025);for(let i=0;i<5;i++)flower(g,p,x,2.5+i*.1,-3.71,.08,i%2?p.pink:p.orange);}
 }
 if(id==='cafe'){
  for(const x of [-1.8,1.8]){for(const z of [.95,1.45])cup(x,.95,z);brass(x,.87,1.2,.55);}
  for(let i=0;i<5;i++){cup(-1.5+i*.65,1.9,-3.65);}
  const guitar=name('Café guitar and small song stage');ball(guitar,p.ochre,2.8,1.8,-3.6,.30,.40,.10);ball(guitar,p.ochre,2.8,2.1,-3.6,.24,.28,.1);ball(guitar,p.dark,2.8,2.03,-3.48,.10,.10,.02);box(guitar,p.wood,2.8,2.7,-3.6,.09,1,.07);for(let i=0;i<4;i++)box(guitar,p.cream,2.77+i*.02,2.5,-3.47,.004,1.2,.004);
  for(const x of [-3.4,3.4]){cylinder(g,p.wood,x,1.85,3.5,.07,3.7);box(g,p.wood,x,3.6,1,.14,.14,5);}
  for(let i=0;i<9;i++)box(g,i%2?p.cream:p.teal,-3.2+i*.8,3.65,3.45,.76,.14,2.3);
 }
 if(id==='customs'){
  const welcome=name('Family portrait · the grandmother from the Living World');
  box(welcome,p.gold,.8,1.7,-1.78,.95,1.2,.1);const texture=new T.TextureLoader().load('/assets/abuelita-portrait.jpg');texture.colorSpace=T.SRGBColorSpace;texture.userData.realmOwned=true;
  const material=new T.MeshBasicMaterial({map:texture});material.userData.realmOwned=true;mesh(welcome,new T.PlaneGeometry(.79,1.04),material,.8,1.7,-1.71);
  box(g,p.cream,-.65,.94,-1.7,.65,.05,.45);box(g,p.rose,-.65,.975,-1.7,.62,.01,.4);flower(g,p,-.6,1,-1.7,.13,p.orange);
  sign(g,'La misma fotografía · el mismo cariño',0,2.9,-3.81,5,.35);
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
  box(bench,p.wood,0,.85,-1.8,5.6,.16,1.65);
  box(bench,p.gold,0,.94,-1.8,5.7,.04,1.72);
  // 5 ornate carved carnival & calavera masks along the counter + pigment glaze bowls
  for(let i=0;i<5;i++){
   const x=-2.0+i*1.0,faceMat=[p.rose,p.paperTeal,p.ochre,p.purple,p.gold][i];
   mesh(bench,maskGeo,faceMat,x,1.12,-1.68,.20,.26,.11);
   for(const sx of [-.065,.065])box(bench,p.dark,x+sx,1.17,-1.58,.06,.05,.04);
   if(i%2===0){for(const sx of [-.14,.14])cylinder(bench,p.gold,x+sx,1.34,-1.68,.035,.18).rotation.z=-sx*1.8;}
   else{for(let f=0;f<3;f++)box(bench,[p.pink,p.teal,p.orange][f],x+(f-1)*.11,1.38,-1.70,.05,.18,.02);}
   cylinder(bench,[p.teal,p.pink,p.orange,p.cream,p.purple][i],x+.32,1.01,-2.05,.075,.11);
  }
  // Rear mask-blank shelves (shifted right so framed trying-on mirror sits clear on the west bay)
  box(bench,p.wood,.45,1.65,-3.62,4.6,.12,.55);
  box(bench,p.wood,.45,2.30,-3.62,4.6,.12,.55);
  for(let row=0;row<2;row++)for(let k=0;k<5;k++){
   const mx=-1.45+k*.95,my=1.84+row*.65;
   mesh(bench,maskGeo,[p.cream,p.rose,p.teal,p.ochre,p.purple,p.pink][(k+row)%6],mx,my,-3.54,.16,.21,.08);
   box(bench,p.dark,mx,my+.04,-3.46,.14,.05,.03);
  }
  box(bench,p.gold,-2.95,1.85,-3.74,.95,1.35,.06);box(bench,p.window,-2.95,1.85,-3.70,.80,1.20,.03);
  // Overhead mask-curing rack hung high above the entrance bay (bottom > 2.4 m headroom)
  box(bench,p.wood,0,2.92,3.2,5.4,.10,.45);
  for(let i=0;i<5;i++){
   const x=-2.0+i*1.0;
   mesh(bench,maskGeo,[p.rose,p.teal,p.ochre,p.purple,p.pink][i],x,2.66,3.2,.19,.24,.10);
   box(bench,p.gold,x,2.86,3.2,.06,.08,.06);
  }
  sign(g,'Taller de Máscaras · cada rostro es una historia',0,2.9,-3.81,5,.35);
 }
 // Music hall: instruments on wall racks and a small stage.
 if(id==='music-hall'){
  const stage=name('Music hall · instruments and small stage');
  box(stage,p.wood,0,.5,-3.2,4,.12,2);box(stage,p.wood,0,.6,-3.2,4,.06,2.2);
  for(let i=0;i<3;i++){const x=-2+i*2;cylinder(stage,p.wood,x,2.2,-3.2,.04,2.2);ball(stage,p.ochre,x,2.3,-3.2,.25,.22,.22);box(stage,p.wood,x,3.5,-3.2,.08,1.8,.08);}
  for(const x of [-2.8,2.8]){for(let i=0;i<3;i++){box(g,p.wood,x,2.5+i*.6,3.4,.1,.2,.1);ball(g,[p.rose,p.teal,p.ochre][i],x,2.8+i*.6,3.4,.15,.1,.15);}}
  for(let i=0;i<6;i++){cylinder(g,p.cream,-2.5+i*.8,1.2,-1.8,.08,.12);}
  sign(g,'Sala de los Acordes · la música no se deja',0,2.9,-3.81,5,.35);
 }
 // Candle maker: wax pots, suspended brass dipping carousel wheel, wick racks and tiered candelabrum display.
 if(id==='candle-maker'){
  const wax=name('Candle-making · wax pots, dipping wheel and wick racks');
  box(wax,p.wood,0,.48,-1.8,5.4,.96,1.45);
  for(let i=0;i<5;i++){const x=-2+i*1;cylinder(wax,p.terra,x,1.13,-1.8,.30,.34);ball(wax,p.ochre,x,1.27,-1.8,.23,.12,.23);ball(wax,p.flame,x,1.38,-1.8,.07,.06,.07);}
  // Suspended brass dipping wheel over the wax vats (dipped tapers hang wick-up from hooks)
  brass(0,2.55,-1.8,.95);cylinder(wax,p.gold,0,3.15,-1.8,.03,1.2);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.cos(a)*.92,dz=-1.8+Math.sin(a)*.92;cylinder(wax,p.cream,dx,2.24,dz,.036,.52);box(wax,p.gold,dx,2.52,dz,.03,.08,.03);}
  for(let i=0;i<7;i++){const x=-2.7+i*.9;cylinder(wax,p.cream,x,1.5+i*.05,-3.4,.10,.88);ball(wax,p.flame,x,2.0+i*.05,-3.4,.06,.05,.06);}
  for(const x of [-2.5,2.5]){box(wax,p.wood,x,2.2,3.2,.1,.1,4);for(let i=0;i<4;i++)cylinder(wax,p.cream,x,2.3+i*.3,3.2+i*.5-.75,.06,.6);}
  sign(g,'Fábrica de Velas · cada luz guía a alguien',0,2.9,-3.81,5,.35);
 }
}
