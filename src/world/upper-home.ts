import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,mesh,person} from './objects';

/** The stair hall and upstairs family playroom. Navigation supplies the floor heights. */
export function buildUpperHome(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const hall=new T.Group(),playroom=new T.Group(),living=new T.Group();
  hall.name='Home stair hall';playroom.name='Upstairs playroom';living.name='Children playing upstairs';
  staticRoot.add(hall,playroom);dynamic.add(living);
  const upper=3.3,rise=upper/18,run=.3;
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const wall=(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,name:string)=>solid(box(parent,p.cream,x,y,z,w,h,d),name);
  const floor=(parent:T.Group,name:string,x:number,y:number,z:number,w:number,d:number)=>{
    const slab=box(parent,p.woodLight,x,y-.09,z,w,.18,d);slab.name=name;
    // Floor slabs and treads deliberately have no horizontal-obstacle marker.
    slab.userData.floorHeight=y;return slab;
  };

  floor(hall,'Ground stair hall floor',-15.5,0,-12.225,4.6,8.85);
  floor(hall,'North stair landing',-15.5,upper,-8.3,4.6,1);
  floor(hall,'Dining room overlook gallery',-14,upper,-12.65,1.6,7.7);
  floor(playroom,'Playroom upper floor',-20.4,upper,-12.225,5.2,8.85);
  box(playroom,p.cream,-20.4,6.36,-12.225,5.2,.16,8.85);
  box(hall,p.cream,-15.5,6.36,-12.225,4.6,.16,8.85);
  for(let i=0;i<18;i++){
    const height=(i+1)*rise,z=-14.2+(i+.5)*run;
    const step=box(hall,p.wall,-16.2,height/2,z,1.8,height,run);
    step.name=`Stair tread ${i+1}`;step.userData.floorHeight=height;
    // Inset tile and a pale bullnose finish the riser without raising the walking surface.
    box(hall,p.terra,-16.2,height-.023,z,1.74,.046,run-.012);
    box(hall,p.cream,-16.2,height-.026,z-run/2+.012,1.8,.052,.035);
    for(const x of [-16.78,-16.2,-15.62])box(hall,p.ochre,x,height-.005,z-.003,.012,.008,.25);
    if(i%3===1){const tile=box(hall,p.teal,-16.2,height-rise/2,z-run/2-.002,.14,.085,.008);tile.name='Glazed stair riser accent';}
  }
  // The west wall ends at the upper floor: the north landing opens into the playroom.
  wall(hall,-17.8,upper/2,-12.225,.2,upper,8.85,'stair hall west ground wall');
  wall(hall,-15.5,3.1,-16.55,4.6,6.2,.2,'stair hall south wall');
  wall(hall,-15.5,3.1,-7.9,4.6,6.2,.2,'stair hall north wall');
  wall(playroom,-22.9,4.8,-12.225,.2,3,8.85,'playroom west wall');
  wall(playroom,-20.4,4.8,-16.55,5.2,3,.2,'playroom south wall');
  wall(playroom,-20.4,4.8,-7.9,5.2,3,.2,'playroom north wall');
  wall(playroom,-17.8,4.8,-13.625,.18,3,5.85,'playroom east wall');
  // A broad gallery opening keeps the departure view clear; a low guard protects the void.
  box(playroom,p.woodLight,-17.8,4.75,-10.745,.24,2.9,.09);
  box(playroom,p.woodLight,-17.8,6.12,-9.3,.24,.12,2.8);
  for(const x of [-22.77,-17.91])box(playroom,p.ochre,x,3.45,-12.8,.045,.3,7.3);
  box(playroom,p.ochre,-20.4,3.45,-16.42,4.9,.3,.045);
  for(const z of [-16.38,-8.12])box(playroom,p.wood,-20.4,6.12,z,4.95,.14,.16);
  for(const x of [-22.77,-17.91])box(playroom,p.wood,x,6.12,-12.2,.12,.14,8.2);
  box(hall,p.ochre,-15.5,.16,-16.42,4.3,.32,.04);

  // Slender ironwork leaves the dining-room sightline open. A single top rail
  // follows each pitch; individual spindles land on the actual stepped treads.
  const rail=(x1:number,z1:number,y1:number,x2:number,z2:number,y2:number,name:string)=>{
    const a=new T.Vector3(x1,y1,z1),b=new T.Vector3(x2,y2,z2),length=a.distanceTo(b);
    const beam=box(hall,p.iron,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,.038,length,.038);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    return solid(beam,name);
  };
  const guard=(x:number,z1:number,z2:number,base1:number,base2:number,name:string)=>{
    rail(x,z1,base1+1.02,x,z2,base2+1.02,name);
    const count=Math.ceil(Math.abs(z2-z1)/.42);
    for(let i=0;i<=count;i++){
      const t=i/count,z=T.MathUtils.lerp(z1,z2,t),base=T.MathUtils.lerp(base1,base2,t);
      const foot=base1===base2?base:Math.ceil((z+14.2)/run)*rise;
      const h=base+1.02-foot;
      solid(box(hall,p.iron,x,foot+h/2,z,.022,h,.022),name);
    }
  };
  guard(-17.13,-14.08,-8.89,rise,upper,'stair west balustrade');
  guard(-15.27,-14.08,-8.89,rise,upper,'stair east balustrade');
  guard(-14.82,-16.35,-8.86,upper,upper,'gallery stair void railing');
  guard(-13.28,-16.35,-8.09,upper,upper,'dining overlook railing');
  guard(-17.8,-10.65,-8.95,upper,upper,'playroom gallery guard');
  // Guard the landing's south edge beside the open top of the staircase.
  rail(-17.69,-8.84,upper+1.02,-17.15,-8.84,upper+1.02,'landing west return railing');
  rail(-15.25,-8.84,upper+1.02,-14.86,-8.84,upper+1.02,'landing east return railing');
  for(const x of [-17.68,-15.22,-14.88])solid(box(hall,p.iron,x,upper+.51,-8.84,.028,1.02,.028),'landing return post');
  // Continuous plaster cheeks sit below the nosings, visibly supporting the stair.
  for(const x of [-17.07,-15.33]){
    const a=new T.Vector3(x,.045,-14.18),b=new T.Vector3(x,upper-.13,-8.82);
    const cheek=box(hall,p.cream,x,(a.y+b.y)/2,(a.z+b.z)/2,.1,a.distanceTo(b),.2);
    cheek.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    solid(cheek,'stair plaster stringer');
  }
  // Finished coves unify the hall and playroom at their shared ceiling height.
  for(const z of [-16.38,-8.08])box(hall,p.cream,-15.5,6.18,z,4.4,.16,.16);
  box(hall,p.cream,-17.63,6.18,-12.225,.16,.16,8.3);
  for(const z of [-16.37,-8.13])box(playroom,p.cream,-20.4,6.23,z,4.95,.12,.19);
  for(const x of [-22.72,-17.99])box(playroom,p.cream,x,6.23,-12.225,.19,.12,8.3);
  // Wall-mounted warm sconces borrow the existing room light; no extra light passes.
  for(const z of [-15.55,-10.25]){
    box(hall,p.iron,-17.665,4.93,z,.06,.36,.2);
    box(hall,p.window,-17.61,4.93,z,.06,.25,.14);
    box(hall,p.gold,-17.59,5.1,z,.12,.035,.23);
  }

  // Tiles and a high window make the small stair hall feel like part of the same home.
  for(let i=0;i<5;i++)box(hall,i%2?p.teal:p.terra,-14.3,.01,-15.95+i*.3,.22,.02,.22);
  const hallWindow=new T.Group();hallWindow.position.set(-15.4,4.8,-7.985);hallWindow.rotation.y=Math.PI;hall.add(hallWindow);
  box(hallWindow,p.wood,0,0,0,1.5,1.45,.07);box(hallWindow,p.window,0,0,.05,1.35,1.29,.025);
  for(const x of [-.66,0,.66])box(hallWindow,p.woodLight,x,0,.08,.045,1.32,.04);
  box(hallWindow,p.woodLight,0,0,.08,1.35,.045,.04);
  box(hallWindow,p.cream,0,-.76,.02,1.63,.08,.24).userData.solid='upper landing window sill';
  // An upper window faces into the room, above the clear landing-to-sofa path.
  box(playroom,p.wood,-20.7,5,-8.03,1.8,1.55,.07);
  box(playroom,p.window,-20.7,5,-8.08,1.65,1.4,.025);
  for(const x of [-21.5,-20.7,-19.9])box(playroom,p.woodLight,x,5,-8.11,.05,1.45,.05);
  box(playroom,p.woodLight,-20.7,5,-8.11,1.65,.05,.05);
  for(const x of [-21.69,-19.71])box(playroom,p.cloth,x,4.98,-8.17,.25,1.8,.07);
  box(playroom,p.cream,-20.7,4.19,-8.16,2.07,.08,.3);

  // A low sofa faces west; all furniture stays south of the north passage.
  const sofa=new T.Group();sofa.name='Everyday playroom sofa';playroom.add(sofa);
  solid(box(sofa,p.wood,-19.25,3.46,-12.3,1.16,.25,3.05),'playroom sofa base');
  box(sofa,p.teal,-19.25,3.68,-12.3,1.16,.3,3.05);
  solid(box(sofa,p.teal,-18.77,4.04,-12.3,.24,.87,3.05),'playroom sofa back');
  for(const z of [-13.76,-10.84])solid(box(sofa,p.teal,-19.26,3.93,z,1.21,.62,.24),'playroom sofa arm');
  for(const z of [-13.18,-12.3,-11.42])box(sofa,p.paperTeal,-19.35,3.84,z,.9,.15,.84);
  const cushion1=ball(sofa,p.ochre,-18.96,4.18,-13.32,.18,.32,.3);cushion1.rotation.x=.18;
  const cushion2=ball(sofa,p.cream,-18.96,4.15,-11.16,.18,.29,.3);cushion2.rotation.x=-.18;
  box(sofa,p.cloth,-19.3,4.28,-13.78,.84,.035,.31);
  box(sofa,p.cloth,-19.81,3.97,-13.78,.035,.62,.31);
  for(const z of [-13.86,-13.74,-13.62])box(sofa,p.gold,-19.83,3.66,z,.018,.14,.026);
  // Flat woven rug, with a quiet central pattern and no obstacle marker.
  box(playroom,p.cloth,-20.85,upper+.015,-12.3,2.25,.03,4.1);
  for(const x of [-21.88,-21.77,-19.93,-19.82])box(playroom,p.gold,x,upper+.033,-12.3,.035,.006,3.92);
  for(const z of [-14.2,-14.09,-10.51,-10.4])box(playroom,p.paperTeal,-20.85,upper+.034,z,2.12,.006,.035);
  for(let i=0;i<5;i++){
    const diamond=box(playroom,p.ochre,-20.85,upper+.036,-13.5+i*.6,.19,.008,.19);diamond.rotation.y=Math.PI/4;
  }

  const media=new T.Group();media.name='Home game console and television';media.position.set(-22.33,upper,-12.35);media.rotation.y=Math.PI/2;playroom.add(media);
  solid(box(media,p.wood,0,.37,0,2.6,.68,.58),'playroom media cabinet');
  box(media,p.woodLight,0,.75,0,2.72,.09,.67);
  for(const x of [-.85,.85])box(media,p.woodLight,x,.4,.302,.76,.48,.035);
  box(media,p.dark,0,.4,.303,.62,.46,.025);
  for(const x of [-.64,.64])ball(media,p.gold,x,.43,.33,.023);
  // A familiar white/black two-fin silhouette, with original proportions and no logo.
  const console=new T.Group();console.name='White and black home game console';console.position.set(.76,.8,0);media.add(console);
  solid(box(console,p.iron,0,.33,0,.2,.65,.28),'home game console');
  for(const side of [-1,1]){
    const fin=new T.Shape();fin.moveTo(side*.1,0);fin.lineTo(side*.165,.03);fin.lineTo(side*.18,.69);
    fin.quadraticCurveTo(side*.12,.75,side*.11,.66);fin.lineTo(side*.09,.13);fin.closePath();
    const geometry=new T.ExtrudeGeometry(fin,{depth:.31,steps:1,bevelEnabled:false});geometry.translate(0,0,-.155);
    mesh(console,geometry,p.white,0,0,0);
  }
  box(console,p.dark,0,.02,0,.34,.035,.36);
  box(console,p.paperTeal,.106,.39,.148,.014,.48,.008);
  box(console,p.iron,-.017,.11,.15,.072,.014,.008);
  box(media,p.cream,-.8,.835,0,.55,.065,.34);box(media,p.rose,-.8,.88,0,.51,.025,.32);
  box(media,p.woodLight,-.77,.9,0,.47,.015,.3);

  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
  const context=canvas.getContext('2d');
  const gameTexture=new T.CanvasTexture(canvas);gameTexture.colorSpace=T.SRGBColorSpace;
  gameTexture.minFilter=T.LinearFilter;gameTexture.magFilter=T.LinearFilter;gameTexture.generateMipmaps=false;
  const television=new T.Group();television.name='Original co-op kite game on TV';television.position.set(-22.67,5.03,-12.35);television.rotation.y=Math.PI/2;playroom.add(television);
  solid(box(television,p.iron,0,0,0,2.76,1.61,.13),'playroom television');
  box(television,p.dark,0,0,.074,2.65,1.5,.025);
  mesh(television,new T.PlaneGeometry(2.53,1.423),new T.MeshBasicMaterial({map:gameTexture,toneMapped:false}),0,.012,.09);
  ball(television,p.paperTeal,1.2,-.749,.087,.016,.009,.006);
  box(television,p.iron,0,-.96,-.035,.1,.4,.13);
  box(television,p.iron,0,-1.14,.02,.86,.045,.38);
  let lastTVTick=0;
  const drawGame=(tick:number)=>{
    if(!context)return;
    const c=context,t=tick/10;
    c.fillStyle='#253a5b';c.fillRect(0,0,384,216);
    c.fillStyle='#3e6578';c.beginPath();c.moveTo(0,161);c.lineTo(52,108);c.lineTo(111,163);c.lineTo(184,101);c.lineTo(274,162);c.lineTo(338,115);c.lineTo(384,153);c.lineTo(384,216);c.lineTo(0,216);c.fill();
    c.fillStyle='#466c60';c.beginPath();c.moveTo(0,188);c.quadraticCurveTo(83,147,165,181);c.quadraticCurveTo(278,142,384,180);c.lineTo(384,216);c.lineTo(0,216);c.fill();
    c.fillStyle='#f7daa3';c.beginPath();c.arc(331,45,16,0,Math.PI*2);c.fill();
    for(let i=0;i<11;i++){
      const x=27+i*31,y=48+(i*47)%91;
      c.fillStyle=i%2?'#ffe3a2':'#8acbc3';c.fillRect(x,y,3,3);
    }
    for(let i=0;i<4;i++){
      const x=88+i*69,y=117+Math.sin(t*.9+i)*12;
      c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#f4bb5c';c.fillRect(-4,-4,8,8);c.restore();
    }
    for(let i=0;i<2;i++){
      const x=118+i*137+Math.sin(t*.85+i*2)*17,y=91+Math.sin(t*1.1+i*1.8)*18;
      c.strokeStyle=i?'#e5a77e':'#95d0c0';c.lineWidth=2;c.beginPath();c.moveTo(x,y+12);c.quadraticCurveTo(x-13,y+33,x+4,y+52);c.stroke();
      c.fillStyle=i?'#ef9e70':'#91c6b3';c.beginPath();c.moveTo(x,y-18);c.lineTo(x+13,y);c.lineTo(x,y+19);c.lineTo(x-13,y);c.closePath();c.fill();
      c.strokeStyle='#fff1c8';c.lineWidth=1;c.beginPath();c.moveTo(x,y-16);c.lineTo(x,y+17);c.moveTo(x-11,y);c.lineTo(x+11,y);c.stroke();
      c.fillStyle='#243c54';c.fillRect(x-5,y-3,2,3);c.fillRect(x+3,y-3,2,3);
    }
    c.fillStyle='#1c2c49';c.fillRect(0,0,384,27);c.fillStyle='#fae6bd';c.font='bold 12px sans-serif';c.fillText('PAPALOTE',13,18);
    c.font='10px sans-serif';c.fillStyle='#a8d8c7';c.fillText('1 + 2  /  JUNTOS',258,17);
    c.fillStyle='#f9dda1';c.font='10px sans-serif';c.fillText('VUELEN EN EQUIPO',139,204);
    gameTexture.needsUpdate=true;
  };
  drawGame(0);

  // Books, a partly built toy town, and a basket make this a shared, everyday room.
  const shelf=new T.Group();shelf.name='Playroom books and toys';playroom.add(shelf);
  solid(box(shelf,p.wood,-20.45,4.02,-16.14,3.1,1.44,.47),'playroom bookshelf');
  for(const y of [3.38,3.94,4.6])box(shelf,p.woodLight,-20.45,y,-16.14,3.17,.075,.54);
  for(const x of [-21.95,-20.6,-18.95])box(shelf,p.woodLight,x,4,-16.13,.07,1.37,.5);
  for(let i=0;i<10;i++){
    const book=box(shelf,[p.terra,p.teal,p.ochre,p.cream,p.blue][i%5],-21.75+i*.105,4.22+(i%3)*.025,-16.105,.075,.46+(i%3)*.05,.29);
    book.rotation.z=i===2?-.12:0;
    box(shelf,p.gold,-21.75+i*.105,4.12,-15.955,.05,.022,.008);
  }
  box(shelf,p.cream,-19.85,3.55,-16.09,.64,.24,.35);box(shelf,p.paperTeal,-19.85,3.7,-16.09,.64,.055,.35);
  for(let i=0;i<3;i++)box(shelf,[p.ochre,p.rose,p.teal][i],-20.93,3.51+i*.105,-16.1,.64,.09,.34);
  const toy=ball(shelf,p.terra,-19.65,4.84,-16.08,.17,.2,.12);
  ball(shelf,p.terra,-19.65,5.06,-16.08,.13,.13,.1);
  for(const side of [-1,1]){ball(shelf,p.terra,-19.65+side*.11,5.15,-16.08,.055);ball(shelf,p.dark,-19.65+side*.045,5.08,-15.986,.014);}
  ball(shelf,p.cream,-19.65,5.015,-15.978,.052,.036,.022);toy.name='Well-loved teddy bear';
  const basket=new T.Group();basket.name='Toy basket';basket.position.set(-22.15,upper,-14.94);playroom.add(basket);
  solid(box(basket,p.ochre,0,.21,0,.64,.42,.62),'playroom toy basket');
  box(basket,p.woodLight,0,.44,0,.69,.06,.67);
  for(let i=0;i<4;i++)box(basket,p.woodLight,0,.08+i*.09,.315,.64,.018,.012);
  ball(basket,p.paperTeal,-.15,.49,0,.16);box(basket,p.cream,.13,.48,.05,.23,.19,.21);
  for(let i=0;i<4;i++){
    const x=-21.92+(i%2)*.38,z=-15.57+Math.floor(i/2)*.36;
    box(playroom,[p.terra,p.paperTeal,p.ochre,p.blue][i],x,upper+.09,z,.23,.18,.23);
    if(i<2){const roof=box(playroom,p.cream,x,upper+.23,z,.2,.15,.2);roof.rotation.z=Math.PI/4;}
  }
  // A child's unframed drawing and paper stars, made from geometry rather than art assets.
  box(playroom,p.cream,-19.45,5.22,-16.42,.78,.62,.015);
  box(playroom,p.paperTeal,-19.45,5.13,-16.403,.29,.21,.007);
  const roof=box(playroom,p.rose,-19.45,5.3,-16.401,.23,.23,.007);roof.rotation.z=Math.PI/4;
  ball(playroom,p.orange,-19.68,5.4,-16.4,.065,.065,.008);
  for(const x of [-19.77,-19.13])box(playroom,p.ochre,x,5.51,-16.399,.1,.05,.008);

  const lamp=new T.Group();lamp.name='Warm playroom reading lamp';lamp.position.set(-18.45,upper,-15.58);playroom.add(lamp);
  solid(cylinder(lamp,p.iron,0,.045,0,.24,.09),'playroom floor lamp');
  cylinder(lamp,p.iron,0,.93,0,.022,1.8);
  mesh(lamp,new T.CylinderGeometry(.2,.38,.46,12),p.ochre,0,1.93,0);
  cylinder(lamp,p.flame,0,1.706,0,.33,.018);
  const light=new T.PointLight('#ffd19a',15,8,2);light.name='Upstairs warm light';light.castShadow=false;light.position.set(-19.7,5.5,-12.4);living.add(light);

  const shirt1=new T.MeshStandardMaterial({color:'#7d9f97',roughness:1});
  const shirt2=new T.MeshStandardMaterial({color:'#d6b88f',roughness:1});
  const shorts=new T.MeshStandardMaterial({color:'#5b6473',roughness:1});
  const decorative=new Set<T.Material>([p.gold,p.pink,p.orange,p.yellow,p.paperTeal]);
  const children=[{z:-11.65,scale:.65,color:shirt1},{z:-12.79,scale:.7,color:shirt2}].map((seat,i)=>{
    const actor=person(p,seat.color,false,i+1);actor.group.name=`Seated child ${i+1} with controller`;
    actor.group.position.set(-19.4,upper+.53-.84*seat.scale,seat.z);
    actor.group.scale.setScalar(seat.scale);actor.group.rotation.y=-Math.PI/2;living.add(actor.group);
    // Reuse the articulated human rig, replacing festival dress with cotton shorts.
    actor.skirt.clear();
    for(const part of [actor.torso,actor.head])for(const child of [...part.children]){
      if(child instanceof T.Mesh&&!Array.isArray(child.material)&&decorative.has(child.material))part.remove(child);
    }
    actor.legs.forEach(leg=>{leg.rotation.x=-Math.PI/2;box(leg,shorts,0,-.12,0,.152,.27,.16);});
    actor.knees.forEach(knee=>{knee.rotation.x=Math.PI/2;});
    actor.arms.forEach((arm,index)=>arm.rotation.set(-.7,0,index===0?.32:-.32));
    actor.elbows.forEach(elbow=>{elbow.rotation.x=-1.05;});
    actor.head.rotation.set(.07,i===0?-.04:.04,0);
    // Each controller is centered between the actual hand transforms, so it stays held.
    const controller=new T.Group();controller.name=`Child ${i+1} held game controller`;actor.group.add(controller);
    box(controller,p.iron,0,0,0,.26,.065,.15);
    for(const side of [-1,1]){
      const grip=ball(controller,p.white,side*.13,-.03,-.009,.075,.065,.12);grip.rotation.y=side*.22;
      cylinder(controller,p.dark,side*.071,.044,.025,.023,.017);
    }
    box(controller,p.dark,0,.039,-.017,.084,.009,.071);
    box(controller,p.iron,-.137,.037,-.022,.062,.012,.016);box(controller,p.iron,-.137,.038,-.022,.016,.012,.062);
    for(const [j,mat] of [p.rose,p.paperTeal,p.ochre,p.blue].entries()){
      const a=j*Math.PI/2;ball(controller,mat,.133+Math.cos(a)*.022,.04,-.019+Math.sin(a)*.022,.008,.005,.008);
    }
    const thumbs=actor.elbows.map((elbow,index)=>ball(elbow,shirt1, index===0?.027:-.027,-.246,.052,.019,.025,.027));
    // Match the added thumbs to each rig's own hand skin material, avoiding extra materials.
    actor.elbows.forEach((elbow,index)=>{
      const hand=elbow.children.find(child=>child instanceof T.Mesh&&child!==thumbs[index]) as T.Mesh|undefined;
      if(hand&&!Array.isArray(hand.material))thumbs[index].material=hand.material;
    });
    return {actor,controller,thumbs};
  });
  const leftHand=new T.Vector3(),rightHand=new T.Vector3();
  const placeControllers=()=>{
    living.updateMatrixWorld(true);
    children.forEach(({actor,controller})=>{
      leftHand.set(0,-.27,.02);rightHand.set(0,-.27,.02);
      actor.elbows[0].localToWorld(leftHand);actor.elbows[1].localToWorld(rightHand);
      leftHand.add(rightHand).multiplyScalar(.5);actor.group.worldToLocal(leftHand);
      controller.position.copy(leftHand);controller.position.z+=.018;controller.rotation.x=-.15;
    });
  };
  placeControllers();

  return {
    update(time:number,motion:boolean) {
      if(!motion||!Number.isFinite(time))return;
      const t=Math.max(0,time%36000);
      children.forEach(({actor,thumbs},i)=>{
        const phase=t*.82+i*2.1,reaction=Math.sin(phase)*.5+.5;
        actor.torso.rotation.z=Math.sin(phase*.75)*.018;
        actor.torso.rotation.x=-.025+reaction*.025;
        actor.head.rotation.x=.06+Math.sin(phase*.9)*.035;
        actor.head.rotation.y=(i===0?-.04:.04)+Math.sin(phase*.63)*.045;
        actor.arms.forEach((arm,index)=>{arm.rotation.x=-.7+Math.sin(phase+index*.6)*.026;});
        actor.elbows.forEach((elbow,index)=>{elbow.rotation.x=-1.05+Math.sin(phase+index*.6)*.025;});
        thumbs.forEach((thumb,index)=>{thumb.rotation.x=Math.sin(t*4.5+i+index)*.2;});
      });
      placeControllers();
      const tick=Math.floor(t*10);if(tick!==lastTVTick){lastTVTick=tick;drawGame(tick);}
    },
  };
}
