import * as T from 'three';
import type {Palette} from './materials';
import {arch,ball,box,cylinder,line,mesh} from './objects';
import {createTownMaterials} from './town-materials';
import {createTownBuilder} from './town-houses';
import {buildLandscape} from './landscape';

/** Continuous street blocks and a landform horizon around the detailed visitor route. */
export function buildCityEnvelope(parent:T.Group,p:Palette){
 const root=new T.Group();root.name='Connected town fabric';parent.add(root);
 const m=createTownMaterials(p),t=createTownBuilder(root,p);
 const soil=new T.MeshStandardMaterial({color:'#67695a',roughness:1});
 const road=new T.MeshStandardMaterial({color:'#6f736c',roughness:1,map:m.paving.map,normalMap:m.paving.normalMap,normalScale:new T.Vector2(.25,.25)});
 buildLandscape(root);
 // Flush land parcels preserve the actual open canal instead of paving to infinity.
 for(const [x,z,w,d] of [[-142.75,-50,314.5,700],[213.5,-50,373,700],[20.75,132.5,12.5,335],[20.75,-234.25,12.5,331.5]])box(root,soil,x,-.34,z,w,.4,d).userData.cityZone='city-ground';
 box(root,p.dark,20.75,-1.4,-51.75,12.5,.25,33.5);
 box(root,m.limestone,20.75,-.6,-34.7,12.5,.9,1.3);arch(root,p,20.75,-2,-35.42,5.5,1.7);
 for(const x of [14.65,26.85]){box(root,m.dado,x,-.54,-51.75,.28,.78,33.5);box(root,m.limestone,x,-.12,-51.75,.42,.08,33.5);}
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const solid=(o:T.Object3D,name:string)=>{o.userData.solid=name;return o;};
 let houseNumber=0;
 function house(x:number,z:number,width=6,depth=5.8,angle=0,upper=true,zone='city-street-blocks'){
  const halfX=Math.abs(Math.cos(angle))*width/2+Math.abs(Math.sin(angle))*depth/2,halfZ=Math.abs(Math.sin(angle))*width/2+Math.abs(Math.cos(angle))*depth/2;
  const cx=x-Math.sin(angle)*depth/2,cz=z-Math.cos(angle)*depth/2;
  if(cx+halfX>-52&&cx-halfX<-40&&cz+halfZ>6&&cz-halfZ<32)return;
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;g.name='Connected town house '+(++houseNumber);root.add(g);
  const h=upper?6.12:3.25;
  solid(box(g,m.limestone,0,-.105,-depth/2,width+.04,.25,depth+.04),'town house grounded foundation');
  // Enclosed context homes have closed doors; furnished route homes advertise entry.
  solid(box(g,m.plaster,0,h/2,-depth/2,width,h,depth),'surrounding town house');
  box(g,m.dado,0,.45,-depth/2,width+.025,.9,depth+.025);box(g,m.limestone,0,.105,-depth/2,width+.05,.15,depth+.05);
  for(const xx of [-width*.32,width*.32]){
   box(g,m.limestone,xx,1.75,.035,.99,1.56,.12);box(g,m.window,xx,1.75,.105,.79,1.34,.035);
   for(const dx of [-.27,0,.27])box(g,m.iron,xx+dx,1.75,.155,.018,1.38,.022);
   box(g,m.wood,xx,1.75,.142,.035,1.39,.025);box(g,m.limestone,xx,.98,.16,1.08,.10,.34);
   if(houseNumber%3===0)t.flowerBox(g,xx,1.0,.27,.73);
  }
  box(g,m.limestone,0,1.27,.04,1.19,2.54,.15);box(g,m.wood,0,1.25,.13,1.0,2.45,.07);
  for(const yy of [.63,1.75])box(g,p.wood,0,yy,.175,.75,.80,.018);ball(g,p.gold,.34,1.20,.20,.026);
  if(upper)for(const xx of [-width*.30,width*.30]){
   box(g,m.limestone,xx,4.55,.025,1.06,1.75,.12);box(g,m.window,xx,4.55,.10,.84,1.53,.03);
   for(const dx of [-.40,0,.40])box(g,m.wood,xx+dx,4.55,.13,.035,1.55,.05);box(g,m.wood,xx,4.55,.13,.87,.035,.04);
   if(houseNumber%2===0){box(g,m.limestone,xx,3.64,.24,1.36,.12,.58);box(g,m.iron,xx,4.39,.48,1.25,.035,.035);for(let j=0;j<7;j++)box(g,m.iron,xx-.55+j*.183,4.02,.48,.018,.74,.018);}
  }
  box(g,m.limestone,0,h-.12,.04,width+.12,.16,.20);
  // Rear and end elevations remain complete from the gallery and lantern ascent.
  for(const y of upper?[1.7,4.55]:[1.7])for(const xx of [-width*.29,width*.29]){box(g,m.limestone,xx,y,-depth-.025,.94,1.38,.10);box(g,m.window,xx,y,-depth-.09,.74,1.17,.035);box(g,m.wood,xx,y,-depth-.12,.035,1.20,.02);}
  for(const side of [-1,1])for(const y of upper?[1.7,4.55]:[1.7]){box(g,m.limestone,side*(width/2+.025),y,-depth/2,.10,1.38,.95);box(g,m.window,side*(width/2+.09),y,-depth/2,.035,1.17,.75);}
  t.tiledRoof(g,0,-depth/2,width+.35,depth+.45,h,.85,0,true);if(houseNumber%3===0)t.lantern(g,-width*.18,2.55,.10);
  const cell=zone+':'+Math.floor(cx/24)+':'+Math.floor(cz/24);
  g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone=cell;});return g;
 }
 function street(x:number,z:number,w:number,d:number,horizontal=true){
  const g=new T.Group();g.name='Connected paved street and footpaths';root.add(g);box(g,road,x,-.095,z,w,.08,d);
  if(horizontal)for(const side of [-1,1]){box(g,m.paving,x,-.075,z+side*(d/2+.70),w,.22,1.4);box(g,m.limestone,x,-.045,z+side*(d/2+.025),w,.224,.10);}
  else for(const side of [-1,1]){box(g,m.paving,x+side*(w/2+.70),-.075,z,1.4,.22,d);box(g,m.limestone,x+side*(w/2+.025),-.045,z,.10,.224,d);}
  for(let i=0;i<Math.max(w,d)/12;i++){
   const xx=horizontal?x-w/2+5+i*12:x+w/2-.23,zz=horizontal?z+d/2-.23:z-d/2+5+i*12;
   box(g,m.iron,xx,-.043,zz,.52,.018,.24);for(let j=0;j<6;j++)box(g,m.limestone,xx-.22+j*.088,-.03,zz,.018,.008,.19);
  }
  g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-streets';});
 }
 // Back lots close gaps behind the old facades and east-side family homes.
 for(const z of [-5,-16,-28])house(19.4,z,7.2,6.8,Math.PI/2,true,'city-backlots');
 for(const z of [-8,-22])house(12.3,z,5.1,3.2,Math.PI/2,false,'city-backlots');
 // House fronts share side walls along a connected network of footpaths and roads.
 street(-39,-53.8,48,3.8);for(let i=0;i<7;i++)house(-59+i*6.15,-57.5,6.10,5.8,0,i%3!==1);
 street(-56.6,-30,3.5,49,false);for(let i=0;i<6;i++)house(-59.8,-46+i*6.15,6.10,6,Math.PI/2,i%3!==1);
 street(-72,-29,3.8,59,false);for(let i=0;i<8;i++)house(-75.3,-51+i*6.15,6.10,6,Math.PI/2,i%3!==2);
 street(-36,3.5,78,4);for(let i=0;i<8;i++)house(-62+i*6.15,6.8,6.10,5.7,Math.PI,i%4!==1);
 // Continue the first street behind the entrance; retain its clear central approach.
 street(0,7,5.8,20,false);for(const side of [-1,1])for(let i=0;i<2;i++)house(side*6.3,10+i*6.15,6.10,5.8,side<0?Math.PI/2:-Math.PI/2,i%3!==1);
 street(39,3.5,72,4);for(let i=0;i<8;i++)house(16+i*6.15,9.3,6.10,5.8,Math.PI,i%3!==2);
 // Quiet street beyond the cemetery, with a planted edge rather than exposed empty land.
 street(73,-16,4.2,47,false);for(let i=0;i<6;i++)house(77,-33+i*6.15,6.10,6,-Math.PI/2,i%3!==1);
 street(43,-70,85,4);for(let i=0;i<12;i++)house(5+i*6.15,-73.4,6.10,5.8,0,i%4!==2);
 for(let i=0;i<3;i++)house(-13.5+i*6.2,-60.7,6.10,5.8,0,i%3!==1);
 // Secondary rows complete blocks and leave planted courts between their rear walls.
 street(-16,-82,69,3.6);for(const z of [-86,-99])for(let i=0;i<10;i++)house(-43+i*6.3,z,6.2,5.8,0,i%3!==0,'city-distant-blocks');
 for(const z of [23,36])for(let i=0;i<13;i++)house(-40+i*6.3,z,6.2,6,Math.PI,i%3!==1,'city-distant-blocks');
 for(let i=0;i<7;i++)house(93,-48+i*7.2,7.1,6,-Math.PI/2,i%3!==2,'city-distant-blocks');
 box(root,m.paving,-46,-.045,12,12,.16,14).userData.cityZone='city-church';
 const church=new T.Group();church.name='Town church beyond the public square';church.position.set(-46,0,20);church.rotation.y=Math.PI;root.add(church);
 solid(box(church,m.limestone,0,-.105,-5,10.1,.25,12.1),'town church foundation');
 solid(box(church,m.plaster,0,3,-5,10,6,12),'town church');t.tiledRoof(church,0,-5,10.6,12.5,6,2.4,0,true);
 box(church,m.limestone,0,2.15,1.1,2.5,4.3,.26);box(church,m.wood,0,1.95,1.25,1.95,3.8,.08);arch(church,p,0,0,1.34,2.2,4.1);
 box(church,m.limestone,-4,4.6,0,2.8,9.2,3.0);box(church,m.plaster,-4,5.7,0,2.42,6.6,2.65);
 for(const side of [-1,1])box(church,p.dark,-4+side*.83,7.4,0,.16,1.5,1.35);
 box(church,m.wood,-4,9.9,0,.12,1.8,.12);box(church,m.wood,-4,10.25,0,.85,.10,.12);cylinder(church,p.gold,-4,7.6,0,.28,.45);
 church.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-church';});
 const leafGeometry=new T.IcosahedronGeometry(1,1);
 for(const [x,z] of [[-53.9,-12],[-69,-7],[-52,0],[-38,0],[-26,-.5],[8,.8],[28,.8],[49,.8],[66,-2],[68,-14],[68,-30],[16,-66],[5,-63],[-18,-62],[-83,-34]]){
  const g=new T.Group();root.add(g);g.name='Town edge planted court';cylinder(g,p.terra,x,.10,z,.55,.48);cylinder(g,m.wood,x,1.7,z,.15,3.4);
  for(let i=0;i<5;i++){const a=i*2.399,xx=x+Math.cos(a)*.75,zz=z+Math.sin(a)*.75;line(g,m.wood,[v(x,1.8,z),v(xx,3.5,zz)],.055);for(let j=0;j<5;j++){const aa=a+j;mesh(g,leafGeometry,j%2?m.leaf:p.leaf,xx+Math.cos(aa)*.32,3.55+(j%2)*.24,zz+Math.sin(aa)*.32,.43,.31,.36);}}
  g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-courtyards';});
 }
 for(const [x,z] of [[-54,-48],[-54,-22],[-70,-42],[-65,.65],[-20,1.32],[4,6.2],[29,6.2],[52,6.2],[69.7,-30],[69.7,-6],[16,-68],[50,-68]]){
  const g=new T.Group();root.add(g);cylinder(g,m.limestone,x,-.04,z,.13,.25);cylinder(g,m.iron,x,1.65,z,.047,3.4);box(g,m.iron,x,3.3,z,.23,.38,.23);box(g,p.flame,x,3.3,z,.16,.27,.16);box(g,m.iron,x,3.54,z,.31,.08,.31);g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-lamps';});
 }
 // The low stone-and-iron boundary belongs to the complete town, beyond every
 // supported visitor parcel. Real approach roads pass through open paired gates.
 street(-87,3.5,30,4.2);street(92,-16,38,4.2);
 street(-72,-88,4.2,61,false);street(-72,30,4.2,61,false);
 const boundary=new T.Group();boundary.name='Town perimeter fence';root.add(boundary);
 function fenceRun(x:number,z:number,length:number,angle=0){
  if(length<=.01)return;
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;boundary.add(g);
  solid(box(g,m.limestone,0,.015,0,length,.67,.32),'town perimeter stone plinth');
  box(g,m.limestone,0,.39,0,length+.025,.10,.39);
  // The continuous stone plinth already blocks a visitor's body. Ironwork is
  // visible detail rather than thousands of redundant far-away collision boxes.
  for(const y of [.55,1.38])box(g,m.iron,0,y,0,length,.04,.04);
  const bays=Math.max(1,Math.ceil(length/3.1)),spacing=length/bays;
  for(let i=0;i<=bays;i++){
   const xx=-length/2+i*spacing;
   box(g,m.limestone,xx,.60,0,.34,1.84,.38);box(g,m.limestone,xx,1.56,0,.44,.09,.47);
  }
  for(let x=-length/2+.16;x<length/2;x+=.22){box(g,m.iron,x,.97,0,.018,.91,.018);ball(g,m.iron,x,1.45,0,.027,.038,.027);}
 }
 function side(from:number,to:number,fixed:number,horizontal:boolean,gaps:number[][]){
  let cursor=from;
  for(const [lo,hi] of [...gaps,[to,to]]){
   if(lo>cursor)fenceRun(horizontal?(cursor+lo)/2:fixed,horizontal?fixed:(cursor+lo)/2,lo-cursor,horizontal?0:Math.PI/2);
   cursor=hi;
  }
 }
 side(-91,108,-112,true,[[-75.5,-68.5]]);
 side(-91,108,51,true,[[-75.5,-68.5]]);
 side(-112,51,-91,false,[[0,7]]);side(-112,51,108,false,[[-19.5,-12.5]]);
 function gate(x:number,z:number,angle=0){
  const g=new T.Group();g.name='Open town road gate';g.position.set(x,0,z);g.rotation.y=angle;boundary.add(g);
  for(const side of [-1,1]){
   solid(box(g,m.limestone,side*3.62,.85,0,.52,2.34,.58),'town boundary road gate pier');box(g,m.limestone,side*3.62,2.08,0,.65,.13,.70);
   const leaf=new T.Group();leaf.position.x=side*3.35;leaf.rotation.y=side*Math.PI*.47;g.add(leaf);
   // Leaves fold toward the outside edge, leaving the entire seven metre road open.
   for(const yy of [.48,1.58])solid(box(leaf,m.iron,-side*1.47,yy,0,2.94,.065,.065),'town boundary open gate rail');
   for(let i=0;i<=14;i++)solid(box(leaf,m.iron,-side*i*.21,1.03,0,.026,1.10,.026),'town boundary open gate spindle');
  }
 }
 gate(-91,3.5,Math.PI/2);gate(108,-16,Math.PI/2);gate(-72,-112);gate(-72,51);
 boundary.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-boundary';});
}
