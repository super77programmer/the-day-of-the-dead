import {petalCarpet,pomScatter,pomGeo} from './flora';
import {detailAfterlifeArchitecture,batchStaticElevation} from './afterlife-architecture';
import {createTownMaterials} from './town-materials';
import {furnishAfterlife} from './afterlife-craft';
import {elbowSwing} from './character-motion';
import {createSpiritStreetMotion} from './spirit-street-motion.mjs';
import {streetLegPose} from './street-neighbor-motion.mjs';
import {nearbyShopkeeper} from './npc-proximity.mjs';
import {npcConversation} from '../npc-conversations.mjs';
import {createSpiritNeighbor} from './spirit-neighbor';
import {createResidentAttention} from './npc-behavior.mjs';
import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,ball,flower,bouquet,sign,calavera,candle,batchRigid,line,mesh} from './objects';
import {paperTexture} from './materials';
import {createArchitectureKit,absorb,archWallGeo,archFrameGeo,archPanelGeo,ringGeo} from './architecture';
import {afterlifeDistricts,afterlifePlanters,afterlifeCourtyardPlanters,streetBenches,districtBlocked,avenueFacades,crossStreet,bellTower,streetBandStage,crossStreetRoundel,northBalustrade,northBalustradeWest} from './afterlife-layout.mjs';
import {doorTrailPetals,doorTrailPetal} from './afterlife-trail-routes.mjs';
import {createGranMercado} from './afterlife-mercado';
import {isSpiritStreetPrototype,buildSpiritStreetPrototype} from './spirit-street-facades';
/** Five open-front interiors share the town palette and are batched independently for culling. */
export function createAfterlifeDistricts(root:T.Group,p:Palette){
 const town=createTownMaterials(p),wallMaterials:T.MeshStandardMaterial[]=[];
 const groups:T.Group[]=[],neighbors:{rig:ReturnType<typeof createSpiritNeighbor>;attention:ReturnType<typeof createResidentAttention>;base:number;job:string}[]=[];
 const tileCanvas=document.createElement('canvas');tileCanvas.width=tileCanvas.height=256;const tc=tileCanvas.getContext('2d')!;tc.fillStyle='#45435a';tc.fillRect(0,0,256,256);for(let row=0;row<4;row++)for(let col=-1;col<4;col++){const x=col*85+(row%2)*42;tc.fillStyle=(row+col)%2?'#55526a':'#5d5770';tc.fillRect(x+2,row*64+2,81,60);tc.fillStyle='#bc9557';tc.fillRect(x+12,row*64+56,25,1);}const tileMap=new T.CanvasTexture(tileCanvas);tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(14,20);tileMap.colorSpace=T.SRGBColorSpace;tileMap.anisotropy=4;const paving=new T.MeshStandardMaterial({color:'#c5bcc8',map:tileMap,roughness:.88});
 const kit=createArchitectureKit(p),paper=paperTexture(),cutPaper=['#ff4f9a','#35d0c4','#ffa02e','#a35cff','#ffe066'].map(color=>new T.MeshBasicMaterial({color,map:paper,alphaTest:.45,side:T.DoubleSide}));
 const flagGeo=new T.PlaneGeometry(.78,.98),cordMat=p.dark,ceiling=kit.plaster('#efe2cf');
 const shopColor:Record<string,string>={customs:'#c8553a',bakery:'#e0a23c','flower-shop':'#d8527a','alebrije-gallery':'#2f9c95',cafe:'#7a4fb0',market:'#e87f3a',cantina:'#b83d6a',workshop:'#3f6fc0','music-hall':'#a35cff','candle-maker':'#ffa02e'};
 const street=new T.Group();street.name='Calle de los Espíritus · walkable avenue';root.add(street);groups.push(street);
 box(street,paving,86.5,81.89,-126.25,33,.26,67.5);box(street,paving,68.5,81.88,-105.5,3,.26,5);
 // A stone gutter line and gold inlay keep the long paving from reading as one flat sheet.
 for(const x of [81.3,90.7])box(street,kit.stone,x,82.013,-126.25,.5,.02,67.5);
 for(let z=-108;z>=-157;z-=3)box(street,p.gold,86,82.012,z,.12,.015,1.1);
 for(let z=-108;z>=-157;z-=4.5){kit.streetLamp(street,81.3,82.01,z,3.2,[1]);kit.streetLamp(street,90.7,82.01,z,3.2,[-1]);}
 // Cut-paper banners on sagging cords, alternating with marigold swags.
 for(let z=-106;z>=-157;z-=4.5){
  const points=Array.from({length:11},(_,i)=>new T.Vector3(81.3+i*.94,86.3-Math.sin(i/10*Math.PI)*.62,z+.9));line(street,cordMat,points,.012);
  for(let i=1;i<10;i++)mesh(street,flagGeo,cutPaper[(i+Math.round(-z))%cutPaper.length],points[i].x,points[i].y-.5,points[i].z);
 }
 const swag:[number,number,number][]=[];
 for(let z=-110.5;z>=-157;z-=9)for(let i=0;i<=56;i++){const u=i/56;swag.push([81.3+u*9.4,85.3-Math.sin(u*Math.PI)*.95,z-1.3]);}
 for(const [bx,bz] of streetBenches){
  const face=bx<86?1:-1;
  box(street,kit.wood,bx,82.47,bz,.5,.07,2.2);box(street,kit.wood,bx-face*.24,82.86,bz,.06,.5,2.2);for(const dz of [-.95,.95]){box(street,kit.iron,bx,82.23,bz+dz,.46,.44,.06);box(street,kit.iron,bx-face*.24,82.62,bz+dz,.05,.98,.06);}
  for(const dz of [-1.48,1.48]){box(street,kit.stone,bx,82.26,bz+dz,.62,.5,.42);box(street,p.dark,bx,82.5,bz+dz,.52,.04,.32);ball(street,p.green,bx,82.6,bz+dz,.28,.16,.19);for(let k=0;k<5;k++)mesh(street,pomGeo,k%3===0?p.pink:k%2?p.yellow:p.orange,bx+Math.cos(k*1.3)*.17,82.72+Math.sin(k*2.2)*.03,bz+dz+Math.sin(k*1.3)*.1,.11,.11,.11);}
 }
 // House fronts close the avenue on both long sides; the gap on the west side is the arched way in from the terrace.
 const fronts=['#d8527a','#e0a23c','#2f9c95','#7a4fb0','#c8553a','#3f6fc0','#e87f3a','#b83d6a'];
 let house=0;
 const row=(x:number,from:number,to:number,count:number,rotation:number)=>{const width=(to-from)/count;for(let i=0;i<count;i++){kit.rowHouse(street,{x,y:82,z:from+(i+.5)*width,width:width-.04,height:7.4+(house*37%5)*.75,depth:x<86?2.2:4.6,color:fronts[house*3%fronts.length],rotation,variant:house});house++;}};
 // Fronts and extents come from afterlife-layout.mjs, where the same numbers are the colliders.
 avenueFacades.westRows.forEach(([from,to],i)=>row(avenueFacades.westFront,from,to,i?1:3,Math.PI/2));row(avenueFacades.eastFront,avenueFacades.eastRow[0],avenueFacades.eastRow[1],4,-Math.PI/2);
 {
  // The entrance arch from the terrace: cantera piers, a tiled cap and the name of the street.
  const gate=new T.Group();gate.position.set(avenueFacades.gate.x,82,avenueFacades.gate.z);gate.rotation.y=Math.PI/2;street.add(gate);
  mesh(gate,archWallGeo(6.6,6.3,4.2,4.9,.7),kit.stone,0,0,-.35);mesh(gate,archFrameGeo(4.2,4.9,.24,.1),ceiling,0,0,.35);mesh(gate,archFrameGeo(4.2,4.9,.24,.1),ceiling,0,0,-.45);
  box(gate,kit.stone,0,6.38,0,7,.18,.95);kit.eave(gate,0,6.5,0,7,0,.55);kit.eave(gate,0,6.5,0,7,Math.PI,.55);
  sign(gate,'Calle de los Espíritus',0,5.6,.38,4.6,.6);
  for(let i=0;i<=44;i++){const a=i/44*Math.PI;mesh(gate,pomGeo,i%5===0?p.pink:i%2?p.yellow:p.orange,Math.cos(a)*2.24,2.8+Math.sin(a)*2.24,.42,.12,.12,.12);}
  for(const side of [-1,1])kit.wallLamp(gate,side*2.75,3.1,.35,.4);
  absorb(street,gate);
 }
 {
  // Templo de la Memoria closes the far end of the avenue: twin bell towers, a tiled dome and a lit rose window.
  const temple=new T.Group();temple.position.set(86,82,-160.9);street.add(temple);
  const lime=kit.plaster('#f3d7c6'),tile=kit.plaster('#e8b33c'),blue=kit.plaster('#2f8fa8');
  box(temple,lime,0,4.6,-2.1,9.2,9.2,4.2);box(temple,kit.stone,0,.55,.04,9.3,1.1,.1);
  kit.door(temple,0,0,.03,2.7,4.9);
  for(const x of [-2.25,2.25,-3.5,3.5])kit.column(temple,x,0,.42,5.6,.22);
  box(temple,kit.stone,0,5.82,.3,8.2,.36,.8);box(temple,kit.stone,0,6.08,.36,8.5,.14,.94);
  mesh(temple,ringGeo,kit.stone,0,7.55,.06,1.0,1.0,.5);mesh(temple,new T.CircleGeometry(.9,20),p.window,0,7.55,.09);
  for(let k=0;k<8;k++){const spoke=box(temple,kit.stone,0,7.55,.12,.05,1.8,.04);spoke.rotation.z=k/8*Math.PI;}
  // Curved gable (espadaña) with a small bell opening.
  const gable=mesh(temple,new T.CylinderGeometry(3.3,3.3,.5,24,1,false,-Math.PI/2,Math.PI),lime,0,9.2,-.25);gable.rotation.x=Math.PI/2;
  mesh(temple,archFrameGeo(.8,1.3,.14,.6),kit.stone,0,10.3,-.55);ball(temple,p.gold,0,10.95,-.25,.26,.3,.26);
  box(temple,kit.stone,0,9.26,-.2,7.2,.16,.8);
  for(const side of [-1,1]){
   const tx=side*6.15;
   box(temple,lime,tx,6.5,-1.7,3.1,13,3.4);box(temple,kit.stone,tx,.55,.04,3.2,1.1,.1);
   for(const y of [5.9,9.3,13.0])box(temple,kit.stone,tx,y,-1.7,3.4,.2,3.7);
   kit.window(temple,tx,2.3,.02,.9,1.7,{grille:true});kit.window(temple,tx,6.6,.02,.9,1.7,{shutters:true});
   mesh(temple,archFrameGeo(1.2,2.4,.16,.2),kit.stone,tx,10.0,-.02);mesh(temple,archPanelGeo(1.2,2.4),p.dark,tx,10.0,.03);ball(temple,p.gold,tx,11.3,.1,.42,.5,.42);box(temple,kit.wood,tx,11.85,.1,1.1,.1,.1);
   kit.dome(temple,tx,13.1,-1.7,1.45,side<0?tile:blue);
  }
  kit.dome(temple,0,9.2,-2.6,2.9,tile);
  for(let i=0;i<=24;i++){const a=i/24*Math.PI;mesh(temple,pomGeo,i%4===0?p.pink:i%2?p.yellow:p.orange,Math.cos(a)*1.62,3.55+Math.sin(a)*1.62,.3,.17,.17,.17);}
  for(const x of [-1.9,1.9])kit.wallLamp(temple,x,3.2,.06,.5);
  sign(temple,'Templo de la Memoria',0,5.82,.72,5.2,.3);
  absorb(street,temple);
  kit.rowHouse(street,{x:75.2,y:82,z:-160.9,width:9.4,height:8.6,depth:4,color:'#3f6fc0',variant:1});
  kit.rowHouse(street,{x:97.3,y:82,z:-160.9,width:9.4,height:9.4,depth:4,color:'#b83d6a',variant:2});
 }
 {
  // Paseo de las Campanas: the cross street the entrance arch opens onto. A gold inlay and paper
  // banners lead the eye from the terrace, through the arch, to the bell tower on the east side.
  const midZ=(crossStreet[2]+crossStreet[3])/2;
  for(let x=72;x<=99;x+=3)if(Math.abs(x-86)>4)box(street,p.gold,x,82.012,midZ,1.1,.015,.12);
  for(const x of [74.2,77.8,94.2,97.8]){
   // Each cord is tied to a wall bracket on the shop behind it at both ends.
   const z0=-103.34,z1=x<86?-108.72:-107.72,points=Array.from({length:9},(_,i)=>new T.Vector3(x,86.1-Math.sin(i/8*Math.PI)*.45,z0+(z1-z0)*i/8));
   line(street,cordMat,points,.012);for(const z of [z0,z1])box(street,kit.iron,x,86.1,z,.08,.08,.16);
   for(let i=1;i<8;i++){const flag=mesh(street,flagGeo,cutPaper[(i+Math.round(x))%cutPaper.length],points[i].x,points[i].y-.5,points[i].z,.72);flag.rotation.y=Math.PI/2;}
  }
  const tower=new T.Group();tower.name='Torre de las Campanas · bell tower';tower.position.set(bellTower.front+1,82,bellTower.z);tower.rotation.y=-Math.PI/2;street.add(tower);
  const lime=kit.plaster('#f1dcc0'),tile=kit.plaster('#e8b33c'),W=bellTower.width,H=bellTower.height;
  box(tower,lime,0,H/2,-.4,W,H,2.8);box(tower,kit.stone,0,.55,1.03,W+.1,1.1,.1);
  for(const y of [4.4,7.6,10.4,H])box(tower,kit.stone,0,y,-.4,W+.3,.2,3.1);
  for(const x of [-W/2,W/2])box(tower,kit.stone,x,H/2,1,.22,H,.22);
  kit.door(tower,0,0,1.02,1.3,2.7);for(const x of [-1.05,1.05])kit.wallLamp(tower,x,2.6,1.02,.4);
  kit.window(tower,0,5.9,1.01,.8,1.5,{shutters:true});
  sign(tower,'Torre de las Campanas',0,3.75,1.06,2.6,.42);
  // Clock: a lit face in a stone ring, with hands set at ten past ten.
  mesh(tower,ringGeo,kit.stone,0,9,1.02,.95,.95,.5);mesh(tower,new T.CircleGeometry(.84,24),p.window,0,9,1.06);
  for(const [angle,length] of [[-1.05,.48],[1.05,.68]]){const hand=box(tower,p.dark,-Math.sin(angle)*length/2,9+Math.cos(angle)*length/2,1.09,.06,length,.02);hand.rotation.z=angle;}
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;box(tower,p.dark,Math.sin(a)*.72,9+Math.cos(a)*.72,1.08,.05,.05,.02);}
  // Belfry: an open arch on the street side with the bell hung from a timber yoke.
  mesh(tower,archFrameGeo(1.3,2,.16,.2),kit.stone,0,10.6,.98);mesh(tower,archPanelGeo(1.3,2),p.dark,0,10.6,1.03);
  box(tower,kit.wood,0,12.25,1.12,1.2,.1,.1);cylinder(tower,kit.iron,0,12.05,1.12,.02,.4);ball(tower,p.gold,0,11.7,1.12,.34,.4,.34);
  kit.dome(tower,0,H+.1,-.4,1.45,tile);
  for(let i=0;i<=20;i++){const a=i/20*Math.PI;mesh(tower,pomGeo,i%4===0?p.pink:i%2?p.yellow:p.orange,Math.cos(a)*.9,1.6+Math.sin(a)*1.45,1.1,.13,.13,.13);}
  absorb(street,tower);
 // The roundel the lantern procession turns round: a gold disc ringed with marigold heads, flush with the paving.
  cylinder(street,p.gold,crossStreetRoundel.x,82.014,crossStreetRoundel.z,crossStreetRoundel.radius,.02);cylinder(street,kit.stone,crossStreetRoundel.x,82.012,crossStreetRoundel.z,crossStreetRoundel.radius+.14,.012);
  pomScatter(street,[p.orange,p.yellow,p.pink],Array.from({length:22},(_,k)=>{const a=k/22*Math.PI*2;return [crossStreetRoundel.x+Math.cos(a)*(crossStreetRoundel.radius+.06),82.07,crossStreetRoundel.z+Math.sin(a)*(crossStreetRoundel.radius+.06)] as [number,number,number];}),.09);
  // Street band on a low stone stage against the Mercado's back wall, facing the cross street.
  const [sx0,sx1,sz0,sz1]=streetBandStage;
  box(street,kit.stone,(sx0+sx1)/2,82.11,(sz0+sz1)/2,sx1-sx0,.2,sz1-sz0);box(street,kit.wood,(sx0+sx1)/2,82.215,(sz0+sz1)/2,sx1-sx0-.1,.02,sz1-sz0-.08);
  for(const x of [sx0+.12,sx1-.12])kit.wallLamp(street,x,84.9,-103.36,.4);
   // Parapets close the two open paving edges at the south corners, where the floor used to end in air.
  for(const [x,from,to] of [[69.84,-159.6,-142.9],[103.16,-159.6,-142.9]] as const){
   box(street,kit.stone,x,82.5,(from+to)/2,.3,1,to-from);box(street,kit.stone,x,83.04,(from+to)/2,.44,.1,to-from+.1);
   for(let z=from+1.2;z<to;z+=5.1){box(street,kit.stone,x,82.75,z,.46,1.5,.46);kit.lantern(street,x,83.82,z,.2);}
  }
 }
 // Balustrades with lamps close the north end either side of the market hall's forecourt, where the
 // hall now stands in the old skyline gap. The two runs are separate solids so the forecourt stays open.
 for(const [x0,x1] of [northBalustrade,northBalustradeWest]){const cx=(x0+x1)/2,w=x1-x0;
  box(street,kit.stone,cx,82.98,-92.75,w,.14,.34);box(street,kit.stone,cx,82.1,-92.75,w,.2,.4);
  for(let x=x0+.3;x<=x1-.25;x+=.42)cylinder(street,kit.stone,x,82.55,-92.75,.07,.74);
  for(const x of [x0+.22,x1-.22]){box(street,kit.stone,x,82.62,-92.75,.44,1.24,.44);kit.lantern(street,x,83.55,-92.75,.2);}}
 // Ground-level marigold planters and spirit lanterns along the street edge for a complete night-time feel.
 for(const [x,z] of afterlifePlanters){
     cylinder(street,p.terra,x,82.02,z,.34,.28);
     for(let k=0;k<4;k++)mesh(street,pomGeo,k%2?p.orange:p.yellow,x+Math.cos(k*1.7)*.2,82.35+Math.sin(k*2.3)*.03,z+Math.sin(k*1.7)*.2,.14,.14,.14);
     kit.lantern(street,x,83.3,z,.16);
 }
 for(const d of afterlifeDistricts){
  const g=new T.Group();g.name=d.name+' · open interior';g.position.set(d.x,82,d.z);root.add(g);groups.push(g);
  const wall=kit.plaster(shopColor[d.id]);
  box(g,wall,-4,2.3,0,.28,4.6,8);box(g,wall,4,2.3,0,.28,4.6,8);box(g,wall,0,2.3,-4,8,4.6,.28);
  for(const x of [-4.17,4.17])box(g,kit.stone,x,.5,0,.07,1,8.3);box(g,kit.stone,0,.5,-4.17,8.3,1,.07);
  // Ceiling on timber vigas, then a whole upper storey so each shop is a house on the street, not a kiosk.
  box(g,ceiling,0,4.8,0,8.6,.35,8.6);for(let i=-3;i<=3;i++)box(g,kit.wood,i*1.15,4.56,0,.17,.2,7.7);
  mesh(g,archWallGeo(8.28,4.64,6.6,4.25,.3),wall,0,0,3.86);mesh(g,archFrameGeo(6.6,4.25,.22,.12),kit.stone,0,0,4.14);
  // Portico columns flank the arch opening of every shop, the Florería included. Their 0.54 m bases
  // stand 0.5 m proud of the facade, so the row's 10 m pitch in afterlife-layout.mjs is what keeps a
  // walkable lane in front of each door; tools/afterlife-trail-audit.mjs measures that lane.
  for(const x of [-3.72,3.72])kit.column(g,x,0,4.5,4.62,.2);
  box(g,kit.stone,0,4.72,4.5,8.5,.2,.5);
  // Two shops are prototypes for a richer street: spirit-street-facades.ts builds their upper storey
  // and roof instead of the shared ones below. The string courses, the slab over the arch and
  // everything at walking height stay shared, so doorways, colliders and trails are the same for all ten.
  const prototype=isSpiritStreetPrototype(d.id);
  box(g,kit.stone,0,5.02,0,8.5,.14,8.5);box(g,kit.stone,0,8.1,0,8.48,.18,8.48);
  box(g,kit.stone,0,5.1,4.62,7.9,.14,1.0);
  if(prototype)buildSpiritStreetPrototype(g,kit,p,d.id,wall,ceiling,d.x<86?1:-1);
  else{
  box(g,wall,0,6.58,0,8.28,3.2,8.28);
  for(const x of [-2.6,0,2.6])kit.window(g,x,5.55,4.14,.95,1.75,{shutters:x!==0});
  // Roof slab and eave ring, shared by all ten shops. The street-facing front carries most of the
  // budget above; the side elevations are NOT plain, despite what this comment used to claim —
  // detailAfterlifeArchitecture in afterlife-architecture.ts gives every shop a limestone plinth, a
  // timber beam and four recessed shuttered side windows. That matters because the perimeter walkway
  // outside both rows is reachable (tools/afterlife-world-audit.mjs), so those elevations are seen at
  // close range, not only from the avenue. Only the back elevation stays plain plaster on a stone
  // plinth; it is read from the alleys between shops and from behind the two end shops.
  // The rooftop furniture below
  // varies with it: customs a teal dome, bakery a chimney, alebrije-gallery its own arch, the rest a
  // timber pergola carrying pots (or lanterns at the cafe).
  box(g,kit.roof,0,8.24,0,8.3,.14,8.3);kit.eaveRing(g,0,8.22,0,8.28,8.28);
  if(d.id==='customs')kit.dome(g,0,8.3,0,2.7,p.teal);
  else if(d.id==='bakery'){box(g,wall,2.2,9.2,-2,1.1,1.9,1.1);box(g,kit.stone,2.2,10.2,-2,1.36,.16,1.36);for(const cx of [-.3,.3])box(g,kit.roof,2.2+cx,10.42,-2,.3,.3,1.1);for(const x of [-2.6,-1.3])kit.pots(g,x,8.3,2.8,1);}
  else if(d.id==='alebrije-gallery'){mesh(g,archWallGeo(4.2,3.1,1.1,2.0,.5),wall,0,8.3,3.3);const cap=mesh(g,new T.CylinderGeometry(2.1,2.1,.5,18,1,false,-Math.PI/2,Math.PI),wall,0,11.4,3.55);cap.rotation.x=Math.PI/2;ball(g,p.gold,0,9.75,3.55,.34,.4,.34);box(g,kit.wood,0,10.2,3.55,1,.09,.09);}
  else{for(const x of [-3.4,3.4])for(const z of [-3.4,3.4])box(g,kit.wood,x,9.4,z,.16,2.2,.16);for(const z of [-3.4,-1.7,0,1.7,3.4])box(g,kit.wood,0,10.55,z,7.2,.12,.14);for(const x of [-3.4,3.4])box(g,kit.wood,x,10.45,0,.14,.14,7.2);
   if(d.id==='cafe')for(const x of [-2,0,2])kit.lantern(g,x,10.15,0,.2);else for(const z of [-2.6,0,2.6])kit.pots(g,0,8.3,z,5.5);}
  }
  // Marigolds strung around the shop arch, a hanging signboard and two lanterns under the balcony.
  for(let i=0;i<=40;i++){const a=i/40*Math.PI;mesh(g,pomGeo,i%6===0?p.pink:i%2?p.yellow:p.orange,Math.cos(a)*3.44,.95+Math.sin(a)*3.44,4.3,.15,.15,.15);}
  for(const x of [-3.05,3.05]){box(g,kit.iron,x,4.36,4.95,.02,.5,.02);kit.lantern(g,x,3.86,4.95,.2);}
  box(g,p.wood,0,1.75,-3.78,5.6,.10,.25);for(let i=0;i<8;i++){box(g,i%2?p.ochre:p.teal,-2.4+i*.68,2.05,-3.74,.28,.5,.22);}
  for(const x of [-3.15,3.15]){cylinder(g,p.terra,x,.28,3.1,.35,.56);bouquet(g,p,x,.54,3.1,.52);}
  sign(g,d.name,0,3.74,4.22,4.6,.58);
  box(g,p.wood,0,.8,-1.8,4.8,.16,1.0);for(const x of [-2,2])box(g,p.dark,x,.38,-1.8,.12,.76,.7);
  for(let i=0;i<5;i++){candle(g,p,-1.8+i*.9,.9,-1.8,.28);}
  const rig=createSpiritNeighbor(p,[p.teal,p.ochre,p.rose,p.paperTeal,p.cream][neighbors.length%5],neighbors.length),resident=rig.group;
  resident.name=d.name+' · neighbor';resident.position.set(-2.95,.025,-2.85);g.add(resident);
  const base=.25;resident.rotation.y=base;
  const attention=createResidentAttention([d.x-2.95,82.025,d.z-2.85],base,neighbors.length);
  neighbors.push({rig,attention,base,job:d.id});
  sign(g,npcConversation(d.id)?.name||d.name,-2.8,2.55,-3.75,1.4,.3);
  if(d.id==='cafe'){for(const x of [-1.8,1.8]){cylinder(g,p.wood,x,.8,1.2,.7,.12);cylinder(g,p.dark,x,.38,1.2,.08,.76);for(const z of [.1,2.3]){box(g,p.wood,x,.38,z,.65,.75,.65);box(g,p.wood,x,.85,z-.25,.65,.35,.10);}}}
  furnishAfterlife(g,p,d.id);detailAfterlifeArchitecture(g,p,d.id,false);
  batchStaticElevation(g,new Set([resident]));
  // The threshold carpet stops short of anything the app blocks for a visitor, so its petals never
  // end inside a collision margin. The adaptive loop below is a guard, not something that currently
  // fires: since the row pitch was evened to 10 m in afterlife-layout.mjs every front has at least
  // 2.25 m of clear street, so all ten resolve to the full 1.3 m and no carpet is truncated. It stays
  // so that narrowing a doorway again shortens that shop's carpet rather than pushing petals into a
  // wall. The wayfinding tests check the resulting carpets.
  const openFront=(depth:number)=>{for(let x=-1.3;x<=1.3;x+=.13)if(districtBlocked(d.x+x,d.z+3.3+depth))return false;return true;};
  let threshold=1.3;while(threshold>.45&&!openFront(threshold))threshold-=.05;
  petalCarpet(g,p.orange,240,r=>[(r()-.5)*2.6,.045,3.3+r()*threshold],d.id.length*31);
 }
 // Afterlife courtyard bougainvillea planters at the two outer street corners. Their positions live
 // in afterlife-layout.mjs beside their colliders, so the drawn pot and the solid pot cannot drift.
 // `.entries()` already supplies the index: the old form listed `[[0,[x,z]],[1,[x,z]]]` and then cast
 // with `as number[]`, so x became the index and z became the whole pair. `position.set` stored the
 // array as NaN, every world matrix went NaN, and both planters silently rendered nowhere.
 for(const [i,[x,z]]of afterlifeCourtyardPlanters.entries()){
  const planter=new T.Group();planter.name='Afterlife courtyard bougainvillea '+(i+1);planter.position.set(x,82,z);root.add(planter);groups.push(planter);
  cylinder(planter,p.terra,0,.32,0,.5,.64);cylinder(planter,p.cream,0,.63,0,.52,.09);cylinder(planter,p.dark,0,.69,0,.44,.015);cylinder(planter,p.wood,0,1.45,0,.10,1.6);
  for(let branch=0;branch<7;branch++){const angle=branch*2.4,reach=.45+(branch%2)*.18,xx=Math.cos(angle)*reach,zz=Math.sin(angle)*reach,y=2.4+(branch%3)*.38;const b=cylinder(planter,p.wood,xx*.5,2.0,zz*.5,.035,.95);b.rotation.z=-xx*.6;b.rotation.x=zz*.6;ball(planter,p.leaf,xx,y,zz,.5,.4,.45);for(let k=0;k<3;k++)flower(planter,p,xx+(k-1)*.18,y+.14,zz+.34,.09,p.pink);}
  batchRigid(planter);
 }
 batchRigid(street);
 // Instanced flowers and petals join the street after batching, so they stay instanced.
 pomScatter(street,[p.orange,p.yellow],swag,.1,411);
 // Continue the wayfinding carpet to the farthest doors, not just the first half of the street.
 petalCarpet(street,p.orange,3200,r=>[86+(r()+r()+r()-1.5)*1.5,82.03+r()*.02,-94-r()*63],431);
 petalCarpet(street,p.yellow,750,r=>[86+(r()+r()-1)*1.9,82.035+r()*.02,-94-r()*63],432);
 // Each branch follows a planned route from the centreline to its own open front, going around the
 // benches, planters, lamp posts, portico columns and wall corners instead of through them. Baked by
 // tools/afterlife-trail-plan.mjs against the real geometry plus the visitor's 0.28 m collision margin.
 // Still one instanced draw, still not a collider and not an assertion of a mandatory route.
 const doorTrails=new T.Group();doorTrails.name='Marigold trails to open doors';street.add(doorTrails);
 petalCarpet(doorTrails,p.orange,doorTrailPetals.length,(rng,i)=>doorTrailPetal(rng,i) as [number,number,number],433);
 for(const g of groups)g.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 // The tallest shop facades extend over 13 units from their visibility center.
 // Include their roofs and ornaments so they do not pop out at the view edge.
 // The market hall at the head of the avenue: its own group, culled and lit on its own.
 const mercado=createGranMercado(root,p,kit,paving);groups.push(mercado.group);
 const visibleBounds=groups.map(g=>({g,b:new T.Sphere(new T.Vector3(g===street?86:g.position.x,84,g===street?-126:g.position.z),g===street?42:15)}));
 const gondolas=new T.Group();gondolas.name='Sky gondolas';root.add(gondolas);
 for(let i=0;i<6;i++){const g=new T.Group();g.position.set(72+i*6,98,-116);box(g,i%2?p.teal:p.rose,0,0,0,1.8,1.4,1.6);box(g,p.gold,0,.85,0,2,.16,1.8);cylinder(g,p.dark,0,1.7,0,.04,1.6);gondolas.add(g);}batchRigid(gondolas);gondolas.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const bandGroup=new T.Group();bandGroup.name='Cross street band';root.add(bandGroup);
 const streetBand=(['guitar','violin','trumpet'] as const).map((instrument,i)=>{
  const rig=createSpiritNeighbor(p,[p.purple,p.teal,p.ochre][i],i*3),g=rig.group;g.name='Cross street musician · '+instrument;
  g.position.set(streetBandStage[0]+.75+i*1.25,82.225,(streetBandStage[2]+streetBandStage[3])/2+.05);g.rotation.y=Math.PI;bandGroup.add(g);
  const held=new T.Group();rig.torso.add(held);
  if(instrument==='guitar'){held.position.set(.02,1.02,.17);held.rotation.z=.5;ball(held,p.woodLight,0,0,0,.17,.21,.06);ball(held,p.woodLight,0,.19,0,.12,.14,.05);ball(held,p.dark,0,.08,.05,.05,.05,.012);box(held,p.wood,0,.5,0,.05,.5,.03);}
  else if(instrument==='violin'){held.position.set(-.16,1.31,.13);held.rotation.z=-.9;ball(held,p.woodLight,0,0,0,.075,.12,.035);box(held,p.wood,0,.17,0,.025,.2,.02);const bow=box(held,p.cream,.05,.02,.045,.012,.46,.012);bow.rotation.z=1.1;}
  else{held.position.set(0,1.33,.3);const tube=cylinder(held,p.gold,0,0,0,.022,.4);tube.rotation.x=Math.PI/2;const bell=cylinder(held,p.gold,0,0,.22,.07,.08);bell.rotation.x=Math.PI/2;}
  held.traverse(o=>{o.userData.npcPart=true;});
  // Playing poses: both hands are on the instrument from the first frame, motion or not.
  const base=instrument==='guitar'?[[-.55,-.95],[-.75,-.6]]:instrument==='violin'?[[-1.25,-1.3],[-.9,-1.0]]:[[-1.15,-1.25],[-1.15,-1.25]];
  rig.arms.forEach((arm,k)=>{arm.rotation.x=base[k][0];rig.elbows[k].rotation.x=base[k][1];});
  return {rig,instrument,base,phase:i*1.3};
 });
 // The trio is drawn as one static batch per material; only each player's bowing or strumming arm
 // stays articulated. Three fully rigged figures cost 75 draw objects, this costs under 20.
 batchStaticElevation(bandGroup,new Set(streetBand.map(b=>b.rig.arms[1])));
 bandGroup.traverse(o=>{o.userData.npcPart=true;if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});bandGroup.userData.npcFootprint={radius:2.1,height:2.1};
 const pedestrianMotion=createSpiritStreetMotion(),pedestrians=pedestrianMotion.agents.map((a,i)=>{const rig=createSpiritNeighbor(p,[p.ochre,p.teal,p.rose,p.paperTeal][i],i+5);rig.group.name='Spirit Street pedestrian '+(i+1);rig.group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});root.add(rig.group);rig.group.position.set(a.x,82.025,a.z);return rig;});
 const spaces=pedestrians.map(()=>({x:0,y:82.025,z:0,radius:.42}));
 const posePedestrians=()=>pedestrians.forEach((rig,i)=>{const a=pedestrianMotion.agents[i];rig.group.position.set(a.x,82.025,a.z);rig.group.rotation.y=a.yaw;for(let side=0;side<2;side++){const q=streetLegPose(a.gait+side*Math.PI,a.speed/.6),hip=rig.legs[side],knee=rig.knees[side];hip.rotation.x=-Math.atan2(q.kneeZ,q.hipY-q.kneeY);knee.rotation.x=-Math.atan2(q.footZ-q.kneeZ,q.kneeY-q.ankleY)-hip.rotation.x;rig.feet[side].rotation.x=-hip.rotation.x-knee.rotation.x;rig.arms[side].rotation.x=Math.sin(a.gait+side*Math.PI)*.3*(a.speed/.6);rig.elbows[side].rotation.x=elbowSwing(a.gait+side*Math.PI+Math.PI,a.speed/.6);}rig.torso.rotation.y=Math.sin(a.gait)*.06*(a.speed/.6);spaces[i].x=a.x;spaces[i].z=a.z;});
 posePedestrians();
 let lastTime=0;const distantVisitor=new T.Vector3(1000,0,1000);
 return {spaces:()=>spaces,mercado,dispose(){tileMap.dispose();paving.dispose();paper.dispose();cutPaper.forEach(m=>m.dispose());flagGeo.dispose();},update(time:number,motion:boolean,camera:T.Vector3,frustum?:T.Frustum){
  const dt=Number.isFinite(time)?Math.min(.08,Math.max(0,time-lastTime)):0;if(Number.isFinite(time))lastTime=time;
  for(const {g,b} of visibleBounds)g.visible=camera.distanceToSquared(b.center)<90*90&&(!frustum||frustum.intersectsSphere(b));
  mercado.update(time,motion,camera);
  bandGroup.visible=camera.y>75&&camera.distanceToSquared(streetBand[1].rig.group.position)<60*60;
  if(motion&&bandGroup.visible)for(const {rig,instrument,base,phase} of streetBand){
   // Small, bounded playing motion of the bowing or strumming arm.
   const beat=time*3.1+phase,rate=instrument==='guitar'?2:1,reach=instrument==='trumpet'?.02:.12;
   rig.arms[1].rotation.x=base[1][0]+Math.sin(beat*rate)*reach;rig.elbows[1].rotation.x=base[1][1]+Math.cos(beat*rate)*reach*.8;
  }
  if(motion){pedestrianMotion.step(dt,camera);posePedestrians();}
  pedestrians.forEach(r=>r.group.visible=camera.y>75&&camera.distanceToSquared(r.group.position)<55*55);
  const nearby=nearbyShopkeeper(camera);
  for(const {rig,attention,job} of neighbors)if(motion&&rig.group.parent?.visible){
   const a=attention.update(dt,nearby===job?camera:distantVisitor);rig.head.rotation.y=a.headYaw;rig.head.rotation.x=a.headPitch;
   rig.torso.rotation.z=Math.sin(a.time*.8)*.008;
   // They stay anchored behind their own counter, using small job-specific gestures.
   rig.arms[0].rotation.x=job==='flower-shop'?-.55+Math.sin(a.time*.65)*.1:job==='bakery'?-.4:job==='cafe'?-.65:-.22;
   rig.elbows[0].rotation.x=job==='cafe'?-.95:-.45;
   rig.arms[1].rotation.x=-.18-a.wave*.95;rig.elbows[1].rotation.x=-.25-a.wave*(.65+Math.sin(a.time*5.5)*.10);
  }
  gondolas.visible=camera.y>35;if(motion)gondolas.position.z=Math.sin(time*.08)*12;
 }};
}
