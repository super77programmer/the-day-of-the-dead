import * as T from 'three';
import type {Palette} from './materials';
import {box,ball,cylinder,line,mesh,sign} from './objects';
import {createTownBuilder} from './town-houses';
import {createTownMaterials} from './town-materials';
import {expandedGroundRooms,eastTourPoints,distanceToEastRoute,eastDestinations} from './east-district.mjs';

/** Connected new streets and courts, constructed at the town's existing human scale. */
export function buildEastNeighborhood(parent:T.Group,p:Palette){
 const root=new T.Group();root.name='Eastern garden district expansion';parent.add(root);
 const m=createTownMaterials(p),builder=createTownBuilder(root,p);
 const solid=(object:T.Object3D,name:string)=>{object.userData.solid=name;return object;};
 for(const [minX,maxX,minZ,maxZ] of expandedGroundRooms){const floor=box(root,p.floor,(minX+maxX)/2,-.12,(minZ+maxZ)/2,maxX-minX,.22,maxZ-minZ);floor.userData.cityZone='east-ground';}
 const route=[[64.5,1.75,-21],...eastTourPoints.map(point=>point.position),[64.5,1.75,-21]];
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  const road=box(root,m.paving,(a[0]+b[0])/2,.005,(a[2]+b[2])/2,3.7,.025,length);road.rotation.y=Math.atan2(dx,dz);
  cylinder(root,m.paving,b[0],.005,b[2],1.85,.025);
 }
 const houseColors=[p.rose,p.teal,p.ochre,p.blue,p.terra];let houses=0;
 for(const x of [60,65.5,72.5,80,87,99,105])for(const z of [-42,-52,-64,-76,-88,-99,-105]){
  if(distanceToEastRoute(x,z)<5.5)continue;
  if(Math.hypot(x-83,z+64)<6||Math.hypot(x-88,z+82)<5)continue;
  const house=new T.Group();house.name='Garden district home '+(++houses);house.position.set(x,0,z);root.add(house);
  const h=3.5+(houses%3)*1.25,w=4.6,d=4.5;
  solid(box(house,houseColors[houses%5],0,h/2,0,w,h,d),'garden district house');
  box(house,p.terra,0,.32,0,w+.02,.64,d+.02);
  for(const side of [-1,1]){
   box(house,p.cream,side*1.40,1.65,2.29,.82,1.25,.09);box(house,p.window,side*1.4,1.65,2.35,.66,1.08,.035);
   box(house,p.wood,side*1.4,1.65,2.38,.035,1.09,.03);builder.flowerBox(house,side*1.4,1.03,2.47,.85);
   if(h>4.5){box(house,p.cream,side*1.35,4.15,2.29,.82,1.25,.09);box(house,p.window,side*1.35,4.15,2.35,.66,1.08,.035);}
  }
  box(house,p.wood,0,1.16,2.30,.85,2.32,.08);ball(house,p.gold,.28,1.13,2.36,.026);
  builder.tiledRoof(house,0,0,w+.4,d+.35,h,.7);builder.lantern(house,-1,2.6,2.33);
 }
 const treeGeo=new T.IcosahedronGeometry(1,1);
 for(let row=0;row<8;row++)for(let col=0;col<4;col++){
  const x=64+col*12,z=-40-row*8.8;if(distanceToEastRoute(x,z)<2.9)continue;
  const g=new T.Group();g.name='Garden district planted court';root.add(g);
  solid(cylinder(g,p.terra,x,.13,z,.65,.25),'garden district planter');solid(cylinder(g,p.wood,x,1.8,z,.13,3.6),'garden district tree trunk');
  for(let leaf=0;leaf<5;leaf++){const a=leaf*2.399;mesh(g,treeGeo,leaf%2?p.leaf:p.green,x+Math.cos(a)*.55,3.5+(leaf%2)*.4,z+Math.sin(a)*.55,.85,.72,.8);}
  for(let petal=0;petal<8;petal++){const a=petal*Math.PI/4;builder.bloom(g,x+Math.cos(a)*.48,.31,z+Math.sin(a)*.48,.13);}
 }
 // Decorative lights are shared emissive geometry, without added point lights.
 eastDestinations.forEach((place,i)=>{
  const [x,,z]=place.position;
  const dx=place.look[0]-x,dz=place.look[2]-z,length=Math.hypot(dx,dz),sx=-dz/length,sz=dx/length;
  const bx=x+sx*2.25,bz=z+sz*2.25;
  cylinder(root,p.iron,bx,1.8,bz,.045,3.6);box(root,p.iron,bx,3.4,bz,.22,.35,.22);box(root,p.flame,bx,3.4,bz,.16,.26,.16);
  const board=sign(root,place.name,bx,2.1,bz,1.4,.5,Math.atan2(x-bx,z-bz));board.name='Garden district place sign';
  if(i%3===0){
   for(const side of [-1,1])cylinder(root,p.wood,x+sx*side*2.8,2.25,z+sz*side*2.8,.065,4.5);
   const start=new T.Vector3(x-sx*2.8,4.4,z-sz*2.8),end=new T.Vector3(x+sx*2.8,4.4,z+sz*2.8);
   line(root,p.iron,[start,new T.Vector3(x,3.8,z),end],.012);
   for(let flag=0;flag<9;flag++){const t=flag/8-.5;box(root,[p.orange,p.paperTeal,p.pink][flag%3],x+sx*t*5,3.75+Math.abs(t)*.9,z+sz*t*5,.36,.42,.025);}
  }
 });
 // A low ornamental basin and shaded seats sit inside the court, off the path.
 if(distanceToEastRoute(87,-78)>2.5){cylinder(root,p.cream,87,.24,-78,1.65,.48);cylinder(root,p.water,87,.50,-78,1.40,.025);cylinder(root,p.terra,87,.68,-78,.25,.35);}
 const pavilion=new T.Group();pavilion.name='Open community garden pavilion';pavilion.position.set(83,0,-64);root.add(pavilion);
 for(const x of [-1.8,1.8])for(const z of [-1.8,1.8])solid(cylinder(pavilion,p.wood,x,1.65,z,.09,3.3),'garden pavilion column');
 builder.tiledRoof(pavilion,0,0,4.5,4.5,3.35,.65);
 for(const z of [-1.4,1.4]){solid(box(pavilion,p.wood,0,.46,z,2.4,.10,.48),'garden pavilion bench');for(const x of [-.9,.9])box(pavilion,p.iron,x,.24,z,.055,.44,.34);}
 for(const [x,z] of [[86,-50],[90,-51]]){
  const table=new T.Group();table.name='Makers’ flower and pottery table';root.add(table);table.position.set(x,0,z);
  solid(box(table,p.wood,0,.8,0,2.1,.12,.78),'makers court table');for(const xx of [-.85,.85])for(const zz of [-.28,.28])box(table,p.wood,xx,.4,zz,.065,.8,.065);
  for(let pot=0;pot<5;pot++){cylinder(table,[p.teal,p.terra,p.purple][pot%3],-.7+pot*.35,1.02,0,.11,.28);builder.bloom(table,-.7+pot*.35,1.20,0,.12);}
 }
 const stage=new T.Group();stage.name='Lantern music patio bandstand';stage.position.set(88,0,-82);root.add(stage);
 solid(box(stage,p.terra,0,.14,0,2.8,.28,2.1),'garden music patio platform');
 for(const xx of [-1.5,1.5])cylinder(stage,p.wood,xx,1.7,-.8,.06,3.4);
 line(stage,p.iron,[new T.Vector3(-1.5,3.4,-.8),new T.Vector3(0,3,-.8),new T.Vector3(1.5,3.4,-.8)],.012);
 for(let i=0;i<9;i++)ball(stage,p.flame,-1.4+i*.35,3.05+Math.abs(4-i)*.08,-.8,.03,.06,.03);
 // New neighbors are authored beside actual lanes and checked against furnishings.
 root.updateMatrixWorld(true);const obstacles:T.Box3[]=[];
 root.traverse(object=>{if(object.userData.solid)obstacles.push(new T.Box3().setFromObject(object));});
 const walkers:eastWalker[]=[];
 type eastWalker={id:string;corridor:string;axis:string;x:number;z:number;reach:number;period:number;phase:number;height:number;variant:number;sidewalk:number[]};
 for(const place of eastDestinations)for(const side of [-1,1])for(const offset of [2.6,3.8]){
  const dx=place.look[0]-place.position[0],dz=place.look[2]-place.position[2],length=Math.hypot(dx,dz);
  const x=place.position[0]-dz/length*side*offset,z=place.position[2]+dx/length*side*offset;
  if(!expandedGroundRooms.some(([a,b,c,d])=>x>a+.35&&x<b-.35&&z>c+.5&&z<d-.5)||distanceToEastRoute(x,z)<1.2)continue;
  if(obstacles.some(b=>b.max.y>.2&&b.min.y<1.9&&x>b.min.x-.35&&x<b.max.x+.35&&z>b.min.z-.5&&z<b.max.z+.5))continue;
  const i=walkers.length;walkers.push({id:'garden-neighbor-'+i,corridor:'garden',axis:'z',x,z,reach:.12,period:15+i%6*2,phase:i*1.4,height:i%7===0?1.28:1.66+i%4*.04,variant:i%10,sidewalk:[x-.4,x+.4,z-.6,z+.6]});
 }
 root.traverse(object=>{if(object instanceof T.Mesh&&!object.userData.cityZone)object.userData.cityZone='east-district:'+Math.floor(object.getWorldPosition(new T.Vector3()).x/16)+':'+Math.floor(object.getWorldPosition(new T.Vector3()).z/16);});
 return {houses,walkers};
}
