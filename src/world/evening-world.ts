import {createResidentAttention} from './npc-behavior.mjs';
import * as T from 'three';
import type {Palette} from './materials';
import {arch,ball,box,bouquet,candle,cylinder,flower,frame,line,mesh,sign} from './objects';
import {createTownMaterials} from './town-materials';
import {createPortraitTexture} from './portraits';

/** Open architecture, real doorway gaps and shared textured materials. */
export function buildEveningArchitecture(parent:T.Group,p:Palette){
 const m=createTownMaterials(p),root=new T.Group();root.name='Cathedral and evening homes';parent.add(root);
 const solid=(o:T.Object3D,name:string)=>{o.userData.solid=name;return o;};
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const glassMaterials=['#4376b4','#c67932','#9c5265','#758e67','#ccad68'].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.5,roughness:.32,side:T.DoubleSide}));
 const portraitTextures=[0,1,2,3].map(i=>createPortraitTexture(i));
 function offering(g:T.Group,x:number,z:number,w:number,facing=1){
  for(let tier=0;tier<3;tier++){
   const zz=z+tier*.42,yy=.27+tier*.36,ww=w-tier*.72;
   solid(box(g,m.wood,x,yy,zz,ww,.54,.70),'offering table');box(g,p.cloth,x,yy+.285,zz,ww+.06,.035,.75);
   for(let i=0;i<Math.floor(ww/.28);i++)flower(g,p,x-ww/2+.14+i*.28,yy+.33,zz-.35,.09);
   for(const s of [-1,1])candle(g,p,x+s*(ww/2-.21),yy+.32,zz-.08,.23+tier*.09);
   if(tier===2){for(let i=0;i<3;i++){const xx=x+(i-1)*.77;const portrait=new T.Group();portrait.position.set(xx,yy+.80,zz-.07);portrait.rotation.y=facing===1?0:Math.PI;g.add(portrait);frame(portrait,p,portraitTextures[i],0,0,0,.46,.57);}}
   else{
    for(let i=0;i<4;i++){const xx=x-ww*.30+i*ww*.20;ball(g,p.bread,xx,yy+.40,zz,.17,.09,.13);box(g,p.icing,xx,yy+.47,zz,.2,.025,.035);}
    cylinder(g,p.teal,x+.48,yy+.48,zz+.12,.075,.25);cylinder(g,p.cream,x-.45,yy+.34,zz,.19,.028);
    for(let i=0;i<5;i++)ball(g,i%2?p.orange:p.gold,x-.55+i*.12,yy+.41,zz,.07);
   }
  }
  bouquet(g,p,x-w/2-.23,.0,z+.4,.26);bouquet(g,p,x+w/2+.23,.0,z+.4,.26);
 }
 // A continuous approach to the new district; paving sits below all floors.
 for(const [x,z,w,d] of [[-46,-6,4,24],[-46,12,12,14],[-55,11,6,2.8],[-37,11,6,2.8]])box(root,m.paving,x,-.09,z,w,.16,d);
 for(let i=0;i<30;i++){const z=-15+i*1.13;flower(root,p,-47.72,.035,z,.075);if(i%2===0)flower(root,p,-44.28,.035,z,.075);}
 const church=new T.Group();church.position.set(-46,0,19);church.name='Enterable Cathedral of the Lanterns';root.add(church);
 box(church,m.paving,0,-.07,6,10,.18,12);
 // No solid box encloses the nave: every wall is authored around its opening.
 for(const s of [-1,1]){
  solid(box(church,m.plaster,s*3.38,3.7,0,3.24,7.4,.45),'cathedral entrance pier');
  solid(box(church,m.plaster,s*4.86,3.7,6,.28,7.4,12),'cathedral side wall');
  box(church,m.limestone,s*4.62,.45,6,.15,.8,12);
  for(const z of [2.5,6,9.5]){
   cylinder(church,m.limestone,s*4.44,2.85,z,.19,5.7);cylinder(church,m.limestone,s*4.44,.22,z,.32,.40);cylinder(church,m.limestone,s*4.44,5.56,z,.31,.24);
   const win=new T.Group();win.position.set(s*4.68,4.45,z);win.rotation.y=s*Math.PI/2;church.add(win);
   // Emissive leaded glass is visible from within, without expensive light per pane.
   for(let row=0;row<6;row++)for(let col=0;col<3;col++){
    const glass=glassMaterials[(row+col*2)%5];
    box(win,glass,(col-1)*.32,(row-2.5)*.38,0,.29,.35,.025);
   }
   arch(win,p,0,-1.3,.035,1.14,2.7);box(win,m.iron,0,0,.04,.028,2.3,.04);
  }
 }
 solid(box(church,m.plaster,0,7.3,0,3.55,.3,.45),'cathedral entrance lintel');
 arch(church,p,0,0,-.08,3.6,5.3);
 for(const s of [-1,1]){
  const door=box(church,m.wood,s*1.85,1.9,-.68,.12,3.8,1.35);door.rotation.y=s*.20;
  for(const yy of [.65,1.9,3.1])box(church,m.iron,s*1.82,yy,-.72,.15,.06,1.2);
 }
 // A barrel vault with separate stone ribs gives the interior genuine volume.
 const vaultGeo=new T.CylinderGeometry(4.85,4.85,12.1,32,1,true,0,Math.PI);vaultGeo.rotateX(Math.PI/2);vaultGeo.rotateZ(Math.PI/2);
 // Explicit curved roof surface avoids depending on cylinder orientation.
 const roofShape=new T.Shape();roofShape.absarc(0,0,4.9,0,Math.PI,false);roofShape.lineTo(-4.72,0);roofShape.absarc(0,0,4.72,Math.PI,0,true);
 const roofGeo=new T.ExtrudeGeometry(roofShape,{depth:12.2,bevelEnabled:false,curveSegments:28});mesh(church,roofGeo,m.limestone,0,6.1,-.1);
 vaultGeo.dispose();
 for(const z of [.25,3.2,6.4,9.5,11.8]){
  const pts=Array.from({length:29},(_,i)=>{const a=i/28*Math.PI;return v(Math.cos(a)*4.62,6.1+Math.sin(a)*4.62,z);});line(church,m.limestone,pts,.13);
  for(const s of [-1,1])box(church,m.limestone,s*4.62,5.7,z,.36,.8,.45);
 }
 solid(box(church,m.plaster,0,3.7,12,10,7.4,.3),'cathedral rear wall');
 box(church,m.plaster,0,8.5,12,10,2.3,.3);
 // Low partition opens onto the intimate room of memories at the rear.
 for(const s of [-1,1])solid(box(church,m.plaster,s*3.8,2.4,8,2.4,4.8,.28),'offering room partition');
 arch(church,p,0,0,7.91,5.1,5.1);
 for(const z of [2.3,4.2,6.1])for(const s of [-1,1]){
  const bench=new T.Group();bench.name='Carved wooden pew';bench.position.set(s*2.75,0,z);church.add(bench);
  solid(box(bench,m.wood,0,.47,0,2.75,.14,.58),'cathedral pew');solid(box(bench,m.wood,0,.86,-.24,2.75,.65,.09),'cathedral pew back');
  for(const xx of [-1.1,1.1])box(bench,m.wood,xx,.23,0,.12,.46,.45);
 }
 offering(church,0,10.4,5.6,-1);
 sign(church,'A room for remembering',0,3.55,11.73,3.6,.45,Math.PI);
 for(const s of [-1,1])for(const z of [1,7.1,10.5]){cylinder(church,p.gold,s*4.12,.82,z,.04,1.55);candle(church,p,s*4.12,1.6,z,.35);}
 // Bell tower at one side of the clear doorway.
 for(const s of [-1,1])box(church,m.limestone,-3.55+s*.85,5.8,-.3,.40,11.6,2.6);
 box(church,m.limestone,-3.55,9.1,-.3,1.5,.30,2.6);box(church,m.limestone,-3.55,11.6,-.3,2.4,.32,2.9);
 cylinder(church,p.gold,-3.55,10,-.3,.43,.64);box(church,m.wood,-3.55,12.1,-.3,.12,1.1,.12);box(church,m.wood,-3.55,12.3,-.3,.65,.10,.12);
 sign(root,'Cathedral · open',-46,1.4,17.6,2.9,.45,Math.PI);
 function home(x:number,west:boolean){
  const g=new T.Group();g.position.set(x,0,11);g.name=west?'Candle maker’s open home':'Musicians’ open home';root.add(g);
  box(g,m.paving,0,-.07,0,8,.18,8);
  for(const z of [-4,4])solid(box(g,m.plaster,0,1.8,z,8,3.6,.24),'evening home wall');
  const doorSide=west?1:-1;
  solid(box(g,m.plaster,-doorSide*4,1.8,0,.24,3.6,8),'evening home back wall');
  for(const s of [-1,1])solid(box(g,m.plaster,doorSide*4,1.8,s*2.72,.24,3.6,2.56),'evening home door pier');
  solid(box(g,m.plaster,doorSide*4,3.3,0,.24,.6,2.9),'evening home door lintel');
  arch(g,p,doorSide*4,0,0,2.9,3.1,Math.PI/2);
  // Folded colonial timber entrance doors tucked neatly clear inside the wide archway
  for(const s of [-1,1]){
   const leaf=new T.Group();leaf.position.set(doorSide*3.84,.02,s*1.48);leaf.rotation.y=s*(west?-1.38:1.38);g.add(leaf);
   box(leaf,m.wood,-doorSide*.55,1.42,0,1.1,2.8,.08);
   for(const yy of [.72,2.08])box(leaf,p.wood,-doorSide*.55,yy,s*.045,.78,.92,.025);
   for(const yy of [.38,1.4,2.4])box(leaf,m.iron,0,yy,s*.045,.07,.08,.025);
  }
  // Complete Mexican Colonial roof parapet, cornice, and pitched clay tile cap
  box(g,m.plaster,0,3.66,0,8.3,.18,8.3);
  box(g,m.limestone,0,3.78,0,8.5,.09,8.5);
  for(const side of [-1,1]){
   box(g,m.plaster,0,4.02,side*4.02,8.25,.42,.20);
   box(g,m.plaster,side*4.02,4.02,0,.20,.42,8.25);
   const roofSlope=box(g,p.terra,0,4.16,side*1.85,8.1,.12,4.05);roofSlope.rotation.x=side*.24;
  }
  cylinder(g,p.terra,0,4.62,0,.14,8.15).rotation.z=Math.PI/2;
  for(const z of [-3.3,-1.65,0,1.65,3.3])box(g,m.wood,0,3.40,z,7.8,.22,.17);
  // Warm interior baseboard/wainscot trim & cross-window
  box(g,p.terra,-doorSide*3.85,.92,0,.024,.18,7.6);
  for(const z of [-2.5,2.5]){box(g,m.window,-doorSide*3.84,1.9,z,.025,1.35,1.2);box(g,m.wood,-doorSide*3.81,1.9,z,.035,1.40,.045);box(g,m.wood,-doorSide*3.81,1.9,z,.035,.045,1.25);}
  const rug=box(g,west?p.rose:p.teal,0,.032,0,3.8,.022,3.2);rug.name='Woven family rug';
  for(let i=0;i<8;i++)box(g,p.cream,-1.7+i*.49,.046,0,.04,.012,3.15);
  // Proper human dining height supper table (0.78m top) matching the 0.46m chairs & seated diners
  const supperTable=new T.Group();supperTable.position.set(0,0,2.5);g.add(supperTable);
  const tableTop=solid(box(supperTable,m.wood,0,.74,0,2.8,.08,1.02),'family supper table');tableTop.name='Table set for visiting relatives';
  for(const lx of [-1.22,1.22])for(const lz of [-.38,.38])box(supperTable,m.wood,lx,.36,lz,.08,.72,.08);
  box(g,p.cloth,0,.795,2.5,2.9,.035,1.1);
  // Real carved wooden dining chairs set around the supper table so guests sit on physical chairs
  for(const [cx,cz,ang] of [[.2,1.82,0],[-.85,1.82,0],[.8,1.82,0],[-.4,3.18,Math.PI],[.65,3.18,Math.PI]] as const){
   const chair=new T.Group();chair.position.set(cx,0,cz);chair.rotation.y=ang;g.add(chair);
   solid(box(chair,m.wood,0,.46,0,.48,.06,.48),'supper dining chair');
   for(const lx of [-.19,.19])for(const lz of [-.19,.19])box(chair,m.wood,lx,.22,lz,.048,.44,.048);
   box(chair,m.wood,0,.84,-.21,.46,.74,.05);
   box(chair,west?p.rose:p.teal,0,.505,0,.43,.035,.43);
  }
  for(let i=0;i<4;i++){cylinder(g,p.cream,-1+i*.65,.83,2.5,.19,.035);ball(g,p.bread,-1+i*.65,.91,2.5,.14,.07,.10);}
  candle(g,p,0,.84,2.5,.35);
  offering(g,-doorSide*1.7,-2.7,2.9);
  if(west){for(let i=0;i<5;i++)candle(g,p,-2.8+i*.28,.06,1.25,.32+(i%3)*.14);}
  else{const guitar=new T.Group();guitar.position.set(2.8,.48,-1.9);guitar.rotation.z=-.2;g.add(guitar);ball(guitar,p.bread,0,.25,0,.24,.31,.09);ball(guitar,p.bread,0,.64,0,.17,.23,.08);box(guitar,m.wood,0,1.03,0,.07,.65,.045);ball(guitar,p.dark,0,.48,.09,.075,.075,.012);for(let i=0;i<4;i++)box(guitar,p.cream,-.02+i*.013,.77,.1,.003,.8,.003);}
  // Cozy household bookcase, framed family portraits & warm brass corner lamp in every evening home
  solid(box(g,m.wood,-doorSide*3.15,.72,2.95,.46,1.44,1.35),'evening home bookcase');
  for(const by of [.42,.88,1.28])for(let b=0;b<4;b++)box(g,[p.terra,p.teal,p.ochre,p.rose][b],-doorSide*3.05,by,2.52+b*.24,.28,.22,.10);
  const lampPost=cylinder(g,p.gold,-doorSide*3.25,.82,-3.35,.024,1.56);lampPost.name='Evening home warm lamp';
  mesh(g,new T.CylinderGeometry(.14,.25,.28,12),p.ochre,-doorSide*3.25,1.64,-3.35);
  cylinder(g,p.flame,-doorSide*3.25,1.54,-3.35,.08,.05);
  for(const [px,py,pz,pIdx] of [[-1.6,1.95,-3.84,0],[1.6,1.95,-3.84,1]] as const){
   const pf=new T.Group();pf.position.set(px,py,pz);g.add(pf);frame(pf,p,portraitTextures[pIdx],0,0,0,.48,.60);
  }
  sign(g,west?'The candle maker’s home':'The musicians’ home',doorSide*4.13,3.22,0,2.8,.35,doorSide*Math.PI/2);
 }
 home(-57,true);home(-35,false);
 root.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='evening-interiors';});
 return root;
}

type ResidentFactory=(color:T.Material,variant:number,child?:boolean)=>{group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
/** Living, ordinary-clothed visitors with calm breathing, vigil gestures, and visitor greetings. */
export function buildEveningResidents(parent:T.Group,p:Palette,resident:ResidentFactory){
 const root=new T.Group();root.name='Families keeping an evening vigil';parent.add(root);
 const colors=[p.rose,p.teal,p.ochre,p.cream,p.blue,p.paperTeal,p.terra,p.purple];let variant=2;
 const actors:{a:ReturnType<ResidentFactory>;pose:'stand'|'sit'|'rest';x:number;z:number;angle:number;phase:number;greet:number;attention:ReturnType<typeof createResidentAttention>}[]=[];
 function person(x:number,z:number,angle:number,pose:'stand'|'sit'|'rest',child=false){
  const a=resident(colors[variant%colors.length],variant++,child);root.add(a.group);a.group.position.set(x,.04,z);a.group.rotation.y=angle;
  if(pose==='sit'){a.group.position.y=-.37;a.legs.forEach(l=>l.rotation.x=-Math.PI/2);a.knees.forEach(l=>l.rotation.x=Math.PI/2);a.arms.forEach(l=>l.rotation.x=-.45);a.elbows.forEach(l=>l.rotation.x=-.65);}
  if(pose==='rest'){
   box(root,p.cloth,x,.055,z,1.2,.035,2.1);a.group.rotation.x=-Math.PI/2;a.group.position.y=.27;
   a.legs[0].rotation.x=-.30;a.knees[0].rotation.x=.65;a.arms[0].rotation.z=-1.2;a.elbows[0].rotation.x=-1.1;a.head.rotation.y=.35;
   const pillow=box(root,p.cream,x,.15,z-1.45,.6,.20,.36);pillow.name='Pillow beside a living visitor keeping vigil';
  }
  a.group.name=pose==='rest'?'Living visitor resting beside the family vigil':'Visiting family member';
  actors.push({a,pose,x,z,angle,phase:variant*1.3,greet:0,attention:createResidentAttention([x,a.group.position.y,z],angle,variant)});
 }
 const benchWood=p.wood,benchStone=p.stone;
 function addVigilSeat(x:number,z:number,angle:number,stone=false,w=.92,scale=1){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;root.add(g);
  const seatH=(stone?.48:.46)*scale;
  const seat=box(g,stone?benchStone:benchWood,0,seatH-.03,0,w*scale,.06*scale,.46*scale);
  seat.userData.solid='evening vigil seat';
  for(const lx of [-w*.36*scale,w*.36*scale])box(g,stone?benchStone:benchWood,lx,(seatH-.06)/2,0,.07*scale,seatH-.06,.34*scale);
  if(!stone)box(g,benchWood,0,seatH+.32*scale,-.20*scale,w*scale,.56*scale,.05*scale);
 }
 // Cathedral pew sitters centered on pews (z = 21.3, 23.2, 25.1)
 for(const [x,z,angle] of [[-48.8,21.36,0],[-43.7,23.26,0],[-48.6,25.16,0],[-43.4,25.16,0]])person(x,z,angle,'sit');
 person(-49.4,29.1,.4,'stand');person(-42.5,29.45,-.8,'stand',true);
 person(-49.2,15.8,1,'rest');
 // Cathedral courtyard bench sitter (-42.2, 15.5)
 addVigilSeat(-42.2,15.5,-1,true,1.15,1);person(-42.2,15.5,-1,'sit');
 // Cemetery graveside vigil bench/stool sitters
 person(54.2,-29.6,-.4,'rest');person(59.9,-18.8,.2,'rest');
 addVigilSeat(54.9,-29.75,-1.3,true,.92,1);person(54.9,-29.75,-1.3,'sit');
 addVigilSeat(59.1,-19.5,1,true,.74,.70);person(59.1,-19.5,1,'sit',true);
 // Candle maker's home (-57, 11) & Musicians' home (-35, 11) — seated squarely on supper dining chairs facing the table
 person(-58.6,11.7,1.1,'stand');person(-56.8,12.82,0,'sit');person(-58,10.2,.5,'stand',true);
 person(-34.2,12.82,0,'sit');person(-33.1,10.5,-.6,'stand');person(-35.8,9.1,.7,'stand',true);
 root.traverse(o=>{if(o instanceof T.Mesh){o.userData.cityZone='evening-residents';o.castShadow=false;}});
 const wrap=(a:number)=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
 let lastTime=0;
 return {
  update(time:number,motion:boolean,camera:T.Vector3){
   const dt=Number.isFinite(time)?Math.min(.1,Math.max(0,time-lastTime)):0;
   if(Number.isFinite(time))lastTime=time;
   if(!motion)return;
   for(const s of actors){
    const {a,pose,x,z,angle,phase}=s;
    const dx=camera.x-x,dz=camera.z-z,distSq=dx*dx+dz*dz;
    if(distSq>75*75)continue;
    const t=time+phase;
    if(pose==='rest'){
     a.head.rotation.y=.35+Math.sin(t*.45)*.08;
     a.torso.rotation.x=Math.sin(t*.8)*.025;
     continue;
    }
    const near=distSq<21&&Math.abs(camera.y-a.group.position.y-1.1)<1.8;
    const attention=s.attention.update(dt,camera);s.greet=attention.wave;
    const camYaw=Math.atan2(dx,dz);
    const baseHead=Math.sin(t*.65)*.16;
    const relHead=T.MathUtils.clamp(wrap(camYaw-angle),-.65,.65);
    a.head.rotation.y=attention.headYaw;
    a.head.rotation.x=Math.sin(t*.9)*.04+(pose==='sit'?.06:0);
    a.torso.rotation.z=Math.sin(t*.7)*.025;
    if(pose==='sit'){
     a.arms[0].rotation.x=-.45+Math.sin(t*.75)*.08;
     a.elbows[0].rotation.x=-.65+Math.sin(t*.8)*.08;
     a.arms[1].rotation.x=T.MathUtils.lerp(-.45+Math.cos(t*.7)*.08,-1.15,s.greet);
    }else{
     a.torso.rotation.y=T.MathUtils.lerp(Math.sin(t*.5)*.09,relHead*.35,s.greet);
     a.arms[0].rotation.x=-.22+Math.sin(t*.85)*.10;
     a.arms[1].rotation.x=T.MathUtils.lerp(-.18+Math.cos(t*.8)*.10,-1.25+Math.sin(t*4.8)*.16,s.greet);
     a.elbows[1].rotation.x=-.35-s.greet*.45;
    }
   }
  }
 };
}
