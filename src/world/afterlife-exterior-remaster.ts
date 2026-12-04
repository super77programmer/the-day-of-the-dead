import * as T from 'three';
import type {Palette} from './materials';
import {box,mesh} from './objects';
import {LANE16_GEOMETRY_BUDGET,LANE16_ROUTE_LINKS,LANE16_SHOP_ACTIVITY} from './lane-16-metadata.mjs';

/** Lane 16 exterior layer: grounded landform, connected pavements and urban edge silhouettes. */

function islandGeometry(){
 const cx=58,cz=-177;
 const outline=[
  [-62,103],[-27,114],[22,112],[70,108],[119,94],[131,60],[130,17],[124,-21],
  [117,-58],[91,-93],[48,-109],[5,-101],[-27,-83],[-50,-54],[-64,-19],[-68,24],[-66,66],
 ];
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const add=(x:number,y:number,z:number,c:T.Color)=>{positions.push(x,y,z);colors.push(c.r,c.g,c.b);return positions.length/3-1;};
 const top=new T.Color('#716077'),mid=new T.Color('#47364f'),low=new T.Color('#282238');
 const center=add(cx,81.52,cz,top);
 const upper:number[]=[],middle:number[]=[],base:number[]=[];
 for(const [dx,dz] of outline){upper.push(add(cx+dx,81.52,cz+dz,top));middle.push(add(cx+dx*1.035,75.5,cz+dz*1.035,mid));base.push(add(cx+dx*1.12,66.8,cz+dz*1.12,low));}
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;
  indices.push(center,upper[i],upper[j]);
  indices.push(upper[i],middle[i],middle[j],upper[i],middle[j],upper[j]);
  indices.push(middle[i],base[i],base[j],middle[i],base[j],middle[j]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function buildLane16Exterior(parent:T.Group,p:Palette,own:<G extends T.BufferGeometry|T.Material>(x:G)=>G){
 const root=new T.Group();root.name='Lane 16 · grounded exterior composition';parent.add(root);
 const earth=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:.015}));
 const terrain=new T.Mesh(own(islandGeometry()),earth);terrain.name='Continuous terraced basalt island beneath the city';terrain.receiveShadow=true;terrain.frustumCulled=true;root.add(terrain);

 // Thin, inset promenade shoulders articulate the existing paving without changing its collision boundaries.
 const paving=own(new T.MeshStandardMaterial({color:'#53465d',roughness:.88}));
 const curb=own(new T.MeshStandardMaterial({color:'#b28a5e',roughness:.78}));
 const roads=new T.Group();roads.name='Lane 16 · connected streets and pavements';root.add(roads);
 const pavement=(x:number,y:number,z:number,w:number,d:number,material:T.Material,name:string)=>{
  const m=box(roads,material,x,y,z,w,.055,d);m.name=name;
 };
 // East-west shaded sidewalks sit inside the existing route corridor; door aprons remain open.
  const sideWest=70.9,sideEast=93.0,streetNorth=-151.9,streetSouth=-108.25,width=.62;
  const midX=(sideWest+sideEast)/2,midZ=(streetNorth+streetSouth)/2;
  for(const [z,side] of [[streetNorth,-1],[streetSouth,1]]){
   pavement(midX,82.09,z,sideEast-sideWest+width,width,paving,'Spirit Street continuous stone pavement');
   pavement(midX,82.125,z+side*.32,sideEast-sideWest+width,.055,curb,'Spirit Street low curb');
  }
  // North-south side walks connect the plaza to each shop apron without crossing the entrances.
  for(const x of [sideWest,sideEast])pavement(x,82.09,midZ,width,streetSouth-streetNorth-width,paving,'Calle de los Espíritus side pavement');
 // A softly stepped approach apron ties the eastern gate threshold to the avenue paving.
 pavement(69.1,82.10,-119.4,1.9,3.0,paving,'Opera east gateway threshold apron');

 // Varied three-storey / two-storey fringe facades beyond the eastern parapet act as a real urban edge.
 const fringe=new T.Group();fringe.name='Lane 16 · eastern artisan-quarter backdrop';root.add(fringe);
 const plaster=[
  own(new T.MeshStandardMaterial({color:'#b87858',roughness:.9})),
  own(new T.MeshStandardMaterial({color:'#748c83',roughness:.92})),
  own(new T.MeshStandardMaterial({color:'#b69a67',roughness:.9})),
 ];
 const roof=own(new T.MeshStandardMaterial({color:'#49334a',roughness:.93}));
 const trim=own(new T.MeshStandardMaterial({color:'#e0bd7c',roughness:.72}));
 const houses=[
  {x:124,z:-111,w:7.2,d:8.4,h:8.8,style:0},
  {x:131,z:-126,w:6.6,d:9.2,h:6.7,style:1},
  {x:124,z:-142,w:8.0,d:8.0,h:10.4,style:2},
  {x:131,z:-157,w:6.8,d:8.0,h:7.4,style:0},
 ];
 for(const [i,h] of houses.entries()){
  const wall=plaster[h.style];
   const foundation=81.50,wallTop=82+h.h;
   box(fringe,wall,h.x,(foundation+wallTop)/2,h.z,h.w,wallTop-foundation,h.d).name=`Artisan fringe house ${i+1} · plaster mass`;
  // Distinct roof silhouettes: stepped parapet, twin gable shoulders, flat lantern crown, or sloped tile cap.
  if(i===0){
   box(fringe,roof,h.x,82+h.h+.24,h.z,h.w+.65,.48,h.d+.65);
   for(const s of [-1,1])box(fringe,trim,h.x+s*h.w*.31,82+h.h+.6,h.z,.14,.28,h.d*.9);
  }else if(i===1){
   const gable=mesh(fringe,new T.ConeGeometry(h.w*.63,1.8,4),roof,h.x,82+h.h+.78,h.z);gable.rotation.y=Math.PI/4;
   box(fringe,trim,h.x,82+h.h*.55,h.z+h.d/2+.045,h.w*.48,h.h*.045,.09);
  }else if(i===2){
   box(fringe,roof,h.x,82+h.h+.16,h.z,h.w+.55,.32,h.d+.55);
   box(fringe,trim,h.x,82+h.h+.42,h.z,h.w*.38,.42,h.d*.38);
  }else{
   const cap=mesh(fringe,new T.ConeGeometry(h.w*.75,1.45,4),roof,h.x,82+h.h+.62,h.z);cap.rotation.y=Math.PI/4;
  }
  // Recessed-looking lit upper windows and a readable street-level door, arranged in one facade plane.
  const frontZ=h.z+h.d/2+.06;
  for(const wx of [-h.w*.27,h.w*.27]){
   box(fringe,trim,h.x+wx,82+h.h*.68,frontZ,.86,1.42,.12);
   box(fringe,plaster[(h.style+1)%plaster.length],h.x+wx,82+h.h*.68,frontZ+.07,.60,1.12,.08);
   box(fringe,trim,h.x+wx,82+h.h*.68,frontZ+.12,.05,1.12,.04);
  }
  box(fringe,trim,h.x,82+1.05,frontZ,.92,2.05,.13);
  box(fringe,wall,h.x,82+1.05,frontZ+.08,.64,1.72,.1);
 }

 // Provide an explicit, stable visual/placement record for characters and shop activity.
 root.userData.lane16={routes:LANE16_ROUTE_LINKS,shopActivity:LANE16_SHOP_ACTIVITY,geometryBudget:LANE16_GEOMETRY_BUDGET};
 return {group:root,terrain,roads,fringe,routeLinks:LANE16_ROUTE_LINKS,shopActivity:LANE16_SHOP_ACTIVITY,geometryBudget:LANE16_GEOMETRY_BUDGET};
}
