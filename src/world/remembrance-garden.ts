import * as T from 'three';
import {arch,ball,box,candle,chair,flower,mesh,person} from './objects';
import {MEMORIAL} from './memorial-location.mjs';
import type {Palette} from './materials';
import {random} from './materials';
import {createRemembranceSkin,type RemembranceSkin,type RemembranceTextures} from './remembrance-skin';

/**
 * The remembrance ground - the candle table at the end of the cemetery walk - which is
 * tour stop 24, "A final light".
 *
 * This used to be a dozen lines inline in `createNeighborhood`: a box table, eight
 * candles, two bouquets and the interactive flame, on bare paving. It is now a laid-out
 * forecourt, and the layout is constrained by what already stands here, which is why the
 * walls are a north backdrop and one short west return rather than a closed room:
 *
 *   - decorated graves 13-17 run along z = -7.6 to -12.1,
 *   - the open memorial pavilion occupies x 57.9-63.1, z -8.6 to -3.9,
 *   - a planted court sits at x 47.5-50.5, z -0.6 to 2.1,
 *   - living mourners and the vigil guitarist already ring the table.
 *
 * Everything added here clears those by construction. The room gets its depth from the
 * tiled courtyard floor, the tiled wall with candle niches, the arch, the two candelabra
 * and the marigold beds - not from walling the player in.
 */
export function buildRemembranceGarden(staticRoot:T.Object3D,dynamic:T.Object3D,p:Palette,addCandle:(parent:T.Object3D,x:number,y:number,z:number,h:number)=>unknown,textures?:RemembranceTextures){
  const skin=createRemembranceSkin(textures);
  const room=staticRoot;
  const rng=random(5124);
  const CX=56,CZ=-5;
  const WALL_Z=-2.7;

  // ---- Ground -------------------------------------------------------------------
  // Tiled courtyard across the whole forecourt, set below every prop that stands on it.
  const ground=box(room,skin.tileFloor,CX,-.03,-5.45,13.2,.05,6.5);
  ground.name='remembrance courtyard tiling';
  // Stone flags frame the tiling, so the courtyard edge is a line, not a fade.
  for(const [x,z,w,d] of [[CX,-8.72,13.3,.34],[CX,WALL_Z+.02,13.3,.34],[49.15,-5.45,.34,6.6],[62.85,-5.45,.34,6.6]] as const){
    box(room,skin.limestonePale,x,.005,z,w,.07,d).name='remembrance courtyard kerb';
  }
  // Inlaid rings around the table: a medallion of small cut stones, instanced once.
  const flagGeo=new T.BoxGeometry(1,.04,1);
  const ringStones:{x:number;y:number;z:number;w:number;d:number;a:number}[]=[];
  for(let ring=0;ring<3;ring++){
    const radius=2.55+ring*.62,count=Math.round(radius*9);
    for(let i=0;i<count;i++){
      const a=(i/count)*Math.PI*2+(ring%2)*.09;
      ringStones.push({x:CX+Math.cos(a)*radius,y:.02,z:CZ+Math.sin(a)*radius,w:.24+rng()*.07,d:.30+rng()*.09,a});
    }
  }
  const inlay=new T.InstancedMesh(flagGeo,skin.limestonePale,ringStones.length);
  inlay.name='remembrance inlaid stone rings';
  const m4=new T.Matrix4(),qt=new T.Quaternion(),sv=new T.Vector3(),pv=new T.Vector3(),up=new T.Vector3(0,1,0);
  ringStones.forEach((s,i)=>{
    qt.setFromAxisAngle(up,s.a);
    m4.compose(pv.set(s.x,s.y,s.z),qt,sv.set(s.w,1,s.d));
    inlay.setMatrixAt(i,m4);
  });
  inlay.instanceMatrix.needsUpdate=true;
  room.add(inlay);

  // Marigold beds on both flanks, instanced, with a candle every so often among them.
  const petalGeo=new T.SphereGeometry(1,7,5);
  const bedMat=new T.MeshStandardMaterial({color:'#e8892a',roughness:.82,emissive:'#b4470a',emissiveIntensity:.16});
  const blooms:{x:number;y:number;z:number;s:number;tone:number}[]=[];
  const inBed=(x:number,z:number)=>{
    if(z>WALL_Z+.25||z<-8.55)return false;
    if(Math.abs(x-CX)<4.2)return false;
    if(Math.hypot(x-CX,z-CZ)<3.4)return false;
    // Keep out of the pavilion and its bench, and off the approach to the table.
    if(x>57.4&&z>-8.8)return false;
    return x>48.6&&x<62.2;
  };
  for(let i=0;i<2400;i++){
    const x=48.6+rng()*13.6,z=WALL_Z+rng()*5.8;
    if(!inBed(x,z))continue;
    blooms.push({x,y:.06+rng()*.06,z,s:.06+rng()*.075,tone:rng()});
  }
  const bed=new T.InstancedMesh(petalGeo,bedMat,blooms.length);
  bed.name='remembrance marigold beds';
  const bedColor=new T.Color();
  blooms.forEach((b,i)=>{
    qt.setFromAxisAngle(up,rng()*Math.PI*2);
    m4.compose(pv.set(b.x,b.y,b.z),qt,sv.set(b.s,b.s*.62,b.s));
    bed.setMatrixAt(i,m4);
    bedColor.setHSL(.068+b.tone*.03,.82,.5+b.tone*.12);
    bed.setColorAt(i,bedColor);
  });
  bed.instanceMatrix.needsUpdate=true;
  if(bed.instanceColor)bed.instanceColor.needsUpdate=true;
  room.add(bed);

  // ---- Courtyard wall: a north backdrop with a tiled dado and candle niches --------
  const NORTH_W=12.2;
  const northWall=box(room,skin.plaster,CX,1.45,WALL_Z,NORTH_W,2.9,.4);northWall.name='remembrance courtyard wall';
  box(room,skin.tileWall,CX,.5,WALL_Z,NORTH_W+.05,.98,.52).name='courtyard tile dado';
  box(room,skin.limestonePale,CX,2.95,WALL_Z,NORTH_W+.3,.14,.62).name='courtyard wall coping';
  skin.under(room,CX,.02,WALL_Z-.32,NORTH_W+1.4,1.5,.5);
  // Short west return, so the courtyard has a corner rather than a single flat face.
  const westWall=box(room,skin.plaster,49.5,1.45,-4.05,.4,2.9,2.7);westWall.name='remembrance courtyard west return';
  box(room,skin.tileWall,49.5,.5,-4.05,.52,.98,2.75).name='courtyard west tile dado';
  box(room,skin.limestonePale,49.5,2.95,-4.05,.62,.14,2.9).name='courtyard west coping';
  skin.under(room,49.32,.02,-4.05,1.4,3.4,.5);
  // Niches: a candle, a paper flower and an indigo back, five along the north wall.
  for(const x of [CX-4.6,CX-2.3,CX,CX+2.3,CX+4.6]){
    const g=new T.Group();g.position.set(x,1.86,WALL_Z-.22);room.add(g);
    box(g,skin.limestonePale,0,0,0,.02,.82,.34).name='courtyard wall niche surround';
    mesh(g,new T.CircleGeometry(.30,20),skin.indigo,0,0,-.16,1,1,1).name='courtyard wall niche back';
    addCandle(g,0,.24,0,.2);
    flower(g,p,0,-.14,0,.13,p.orange);
  }
  // The gateway the room looks through: a plastered arch with a marigold crown, and the
  // path beyond it lined with luminarias, so the wall reads as an opening rather than a
  // face. This is the "one last light" line of sight the view is composed around.
  arch(room,p,CX,0,WALL_Z+.05,2.5,3.85);
  for(let i=0;i<15;i++)flower(room,p,CX-1.25+i*.178,3.9+Math.sin(i/14*Math.PI)*.32,WALL_Z+.16,.17,i%2?p.orange:p.pink);
  for(const side of [-1,1]){
    // Gate piers, tiled and capped, with a lantern in each.
    const px=CX+side*1.62;
    box(room,skin.tileWall,px,.78,WALL_Z+.05,.5,1.56,.62).name='gateway tiled pier';
    box(room,skin.limestonePale,px,1.62,WALL_Z+.05,.64,.14,.76).name='gateway pier coping';
    mesh(room,new T.BoxGeometry(.28,.34,.28),p.window,px,1.94,WALL_Z+.05,1,1,1).name='gateway lantern glow';
    mesh(room,new T.ConeGeometry(.22,.26,6),p.iron,px,2.16,WALL_Z+.05,1,1,1).name='gateway lantern cap';
    skin.under(room,px,.02,WALL_Z+.05,.8,.8,.45);
    // Luminarias marching through the opening, each a small warm paper bag.
    for(let i=0;i<6;i++){
      const lx=CX+side*(1.15-i*.06),lz=WALL_Z-1.1-i*1.25;
      mesh(room,new T.BoxGeometry(.24,.28,.24),p.cream,lx,.14,lz,1,1,1).name='gateway luminaria bag';
      mesh(room,new T.BoxGeometry(.16,.1,.16),p.window,lx,.24,lz,1,1,1).name='gateway luminaria glow';
      skin.under(room,lx,.02,lz,.4,.4,.35);
    }
  }
  // A cross of marigold and a stone bench sit in the path beyond the gateway.
  const beyond=box(room,skin.paving,CX,.0,WALL_Z-4.6,2.6,.04,1.6);beyond.name='gateway path beyond';
  // A stone seat beyond the gateway, built from two piers and a slab.
  for(const side of [-1,1])box(room,skin.limestone,CX-2.0+side*.6,.22,WALL_Z-3.4,.26,.44,.5).name='gateway seat pier';
  box(room,skin.marblePale,CX-2.0,.49,WALL_Z-3.4,1.6,.1,.56).name='gateway seat slab';
  skin.under(room,CX-2.0,.02,WALL_Z-3.4,1.8,.8,.5);

  // ---- The remembrance table -----------------------------------------------------
  const tableTop=1.0;
  for(const lx of [CX-1.5,CX+1.5])for(const lz of [CZ-.5,CZ+.5]){
    box(room,skin.timber,lx,.44,lz,.17,.88,.17).name='remembrance table leg';
    mesh(room,new T.CylinderGeometry(.13,.17,.08,10),skin.limestone,lx,.04,lz,1,1,1).name='remembrance table foot';
    skin.under(room,lx,.05,lz,.55,.55,.5);
  }
  box(room,skin.timberDark,CX,.82,CZ,3.3,.16,1.05).name='remembrance table apron';
  box(room,skin.timber,CX,tableTop,CZ,3.6,.12,1.3).name='final remembrance table';
  box(room,skin.cloth,CX,tableTop+.07,CZ,3.66,.035,1.34).name='remembrance table cloth';
  mesh(room,new T.PlaneGeometry(3.66,.52,1,1),skin.cloth,CX,tableTop-.18,CZ+.665,1,1,1).name='remembrance table cloth drape';
  skin.under(room,CX,.055,CZ,4.6,2.2,.6);

  // Ofrenda on the table: bread, fruit, cempasúchil, a photograph, plates, a skull.
  const breadOn=(x:number,z:number,ry:number)=>{
    const g=new T.Group();g.position.set(x,tableTop+.10,z);g.rotation.y=ry;room.add(g);
    for(let i=0;i<3;i++){const m=mesh(g,new T.SphereGeometry(.13,12,9),p.bread,Math.cos(i*2.1)*.075,0,Math.sin(i*2.1)*.075,.11,.095,.11);m.name='pan de muerto';}
    mesh(g,new T.TorusGeometry(.085,.022,6,14),p.icing,0,.06,0,1,1,1).rotation.x=Math.PI/2;
    ball(g,p.icing,0,.105,0,.028,.018,.028);
    skin.under(room,x,tableTop+.08,z,.42,.42,.45);
  };
  breadOn(CX-.95,CZ+.18,.3);breadOn(CX+.15,CZ-.2,-.6);
  for(const [px,pz] of [[CX-1.5,CZ-.3],[CX+1.5,CZ+.22]] as const){
    mesh(room,new T.CylinderGeometry(.17,.12,.3,14),p.terra,px,tableTop+.2,pz,1,1,1).name='ofrenda marigold pot';
    for(let i=0;i<9;i++){const a=i*2.2,r=Math.sqrt(i/9)*.2;flower(room,p,px+Math.cos(a)*r,tableTop+.4+(1-r)*.1,pz+Math.sin(a)*r,.13,i%2?p.orange:p.yellow);}
    skin.under(room,px,tableTop+.07,pz,.5,.5,.42);
  }
  mesh(room,new T.CylinderGeometry(.24,.16,.09,16),p.terra,CX+.85,tableTop+.1,CZ+.3,1,1,1).name='ofrenda fruit bowl';
  for(const [fx,fz,tone] of [[-.09,.02,p.orange],[.08,-.04,p.pink],[.0,.07,p.yellow],[.12,.06,p.orange]] as const){
    mesh(room,new T.SphereGeometry(.075,12,9),tone,CX+.85+fx,tableTop+.17,CZ+.3+fz,1,.9,1).name='ofrenda fruit';
  }
  // The family's own photograph in a tin frame, angled toward the room.
  const frameGroup=new T.Group();frameGroup.position.set(CX-.25,tableTop+.30,CZ-.28);frameGroup.rotation.y=Math.PI-.18;room.add(frameGroup);
  box(frameGroup,p.gold,0,0,0,.26,.34,.03).name='remembrance photograph frame';
  const photoMat=new T.MeshStandardMaterial({color:'#e6d3b4',roughness:.8});
  box(frameGroup,photoMat,0,0,.012,.20,.27,.012).name='remembrance photograph';
  mesh(frameGroup,new T.CircleGeometry(.035,12),p.dark,0,.06,.02,1,1,1).name='photograph figure head';
  mesh(frameGroup,new T.CapsuleGeometry(.05,.08,4,10),p.dark,0,-.06,.02,1,1,1).name='photograph figure body';
  skin.under(room,CX-.25,tableTop+.09,CZ-.28,.4,.4,.4);
  const skullG=new T.Group();skullG.position.set(CX+1.15,tableTop+.13,CZ-.32);room.add(skullG);
  mesh(skullG,new T.SphereGeometry(.075,14,11),p.cream,0,0,0,1,.92,.86).name='ofrenda sugar skull';
  box(skullG,p.cream,0,-.055,.05,.13,.035,.02).name='sugar skull jaw';
  for(const sx of [-1,1]){
    mesh(skullG,new T.CircleGeometry(.022,10),p.dark,sx*.032,.008,.066,1,1,1).name='sugar skull eye';
    flower(skullG,p,sx*.032,.012,.072,.026,p.pink);
  }
  skin.under(room,CX+1.15,tableTop+.09,CZ-.32,.34,.34,.4);
  for(let i=0;i<3;i++)mesh(room,new T.CylinderGeometry(.16,.15,.022,16),p.cream,CX-.9,tableTop+.1+i*.024,CZ-.5,1,1,1).name='ofrenda plate stack';

  // ---- Candelabra, the light the room is named for ------------------------------
  // Two tiered floor candelabra flank the table. Each tier is an arm on a turned post,
  // with four veladoras and a paper flower, and a contact shadow at the foot.
  const candelabrum=(x:number,z:number)=>{
    const g=new T.Group();g.position.set(x,0,z);room.add(g);
    mesh(g,new T.CylinderGeometry(.24,.30,.12,14),skin.limestone,0,.06,0,1,1,1).name='candelabrum foot';
    mesh(g,new T.CylinderGeometry(.055,.075,1.95,10),p.iron,0,1.05,0,1,1,1).name='candelabrum post';
    for(const [tier,y,radius] of [[0,.86,.38],[1,1.5,.30],[2,2.02,.2]] as const){
      const count=tier===2?1:4;
      for(let i=0;i<count;i++){
        const a=(i/(count||1))*Math.PI*2+tier*.5;
        const cx=Math.cos(a)*radius,cz=Math.sin(a)*radius;
        if(radius>0)mesh(g,new T.CylinderGeometry(.018,.018,radius,6),p.iron,cx*.5,y-.06,cz*.5,1,1,1).rotation.z=Math.PI/2;
        mesh(g,new T.CylinderGeometry(.055,.04,.05,10),p.gold,cx,y,cz,1,1,1).name='candelabrum cup';
        addCandle(g,cx,y+.03,cz,.22+((i+tier)%3)*.06);
        if(i%2===0)flower(g,p,cx,y-.02,cz,.055,tier?p.orange:p.pink);
      }
    }
    mesh(g,new T.ConeGeometry(.1,.22,10),p.gold,0,2.24,0,1,1,1).name='candelabrum finial';
    skin.under(room,x,.05,z,.9,.9,.55);
    return g;
  };
  candelabrum(CX-3.15,CZ+1.55);
  candelabrum(CX+2.95,CZ+1.85);
  // Veladoras ringing the table, small and many, on the inlaid rings.
  for(let i=0;i<20;i++){
    const a=(i/20)*Math.PI*2+.2,r=3.3+rng()*.55;
    addCandle(room,CX+Math.cos(a)*r,.03,CZ+Math.sin(a)*r,.16+rng()*.14);
  }
  // A smoking copal brazier to one side of the approach.
  const brazier=new T.Group();brazier.position.set(CX+1.35,.06,CZ+2.35);room.add(brazier);
  mesh(brazier,new T.CylinderGeometry(.30,.22,.26,14),p.terra,0,.14,0,1,1,1).name='copal brazier bowl';
  for(const lx of [-1,1])mesh(brazier,new T.CylinderGeometry(.035,.035,.34,8),p.iron,lx*.22,.32,0,1,1,1).name='copal brazier leg';
  for(let i=0;i<5;i++)ball(brazier,p.flame,Math.cos(i*1.7)*.12,.3+i*.012,Math.sin(i*1.7)*.12,.05,.07,.05);
  skin.under(room,CX+1.35,.05,CZ+2.35,.9,.9,.5);

  // ---- Seating and light ---------------------------------------------------------
  chair(room,p,52.1,-6.4,Math.PI/2.1);
  chair(room,p,59.9,-6.9,-Math.PI/2.1);
  chair(room,p,51.6,-4.35,Math.PI/2.4);
  for(const [px,pz] of [[50.1,-8.25],[61.9,-8.35]] as const){
    mesh(room,new T.CylinderGeometry(.055,.07,2.5,8),p.iron,px,1.25,pz,1,1,1).name='remembrance lantern post';
    mesh(room,new T.ConeGeometry(.24,.3,6),p.iron,px,2.62,pz,1,1,1).name='remembrance lantern cap';
    mesh(room,new T.BoxGeometry(.3,.36,.3),p.window,px,2.4,pz,1,1,1).name='remembrance lantern glow';
    skin.under(room,px,.05,pz,.6,.6,.45);
  }
  // Marigold petals scattered along the approach, one instanced batch.
  const pathBlooms:{x:number;y:number;z:number;s:number}[]=[];
  for(let i=0;i<380;i++){
    const t=rng(),z=CZ+2.6+t*2.4,x=CX+(rng()-.5)*2.2*(1-t*.3);
    pathBlooms.push({x,y:.06+rng()*.04,z,s:.05+rng()*.055});
  }
  const pathMesh=new T.InstancedMesh(petalGeo,bedMat,pathBlooms.length);
  pathMesh.name='remembrance path petals';
  pathBlooms.forEach((b,i)=>{
    qt.setFromAxisAngle(up,rng()*Math.PI*2);
    m4.compose(pv.set(b.x,b.y,b.z),qt,sv.set(b.s,b.s*.6,b.s));
    pathMesh.setMatrixAt(i,m4);
    bedColor.setHSL(.075+rng()*.03,.8,.52+rng()*.1);
    pathMesh.setColorAt(i,bedColor);
  });
  pathMesh.instanceMatrix.needsUpdate=true;
  if(pathMesh.instanceColor)pathMesh.instanceColor.needsUpdate=true;
  room.add(pathMesh);

  // ---- The living vigil ----------------------------------------------------------
  // Three residents keep the watch with raised candles, each with a sculpted face.
  const watchers:[number,number,number,T.Material,number,string][] = [
    [CX-1.55,CZ+2.55,-.55,p.rose,3,'Vigil keeper'],
    [CX+1.6,CZ+2.35,.62,p.teal,4,'Vigil keeper'],
    [CX+.1,CZ+3.15,3.05,p.ochre,5,'Vigil keeper'],
  ];
  const rigs:T.Object3D[]=[];
  for(const [x,z,ry,color,variant,name] of watchers){
    const actor=person(p,color,false,variant);
    actor.group.position.set(x,.06,z);
    actor.group.rotation.y=ry;
    actor.group.name=name;
    actor.arms[0].rotation.x=-.82;actor.elbows[0].rotation.x=-.9;
    actor.arms[1].rotation.x=-.62;actor.elbows[1].rotation.x=-.7;
    candle(actor.torso,p,-.16,1.2,.28,.2);
    skin.under(room,x,.05,z,.72,.72,.5);
    dynamic.add(actor.group);
    rigs.push(actor.group);
  }

  // ---- The interactive flame -----------------------------------------------------
  const memoryGroup=new T.Group();memoryGroup.position.fromArray(MEMORIAL.candle);dynamic.add(memoryGroup);
  const memoryFlame=candle(memoryGroup,p,0,0,0,.5);memoryFlame.visible=false;
  mesh(room,new T.CylinderGeometry(.16,.22,.2,10),p.terra,CX,1.06,CZ,1,1,1).name='remembrance lamp base';
  mesh(room,new T.SphereGeometry(.11,12,10),skin.candleGlow,CX,1.24,CZ,1,1.25,1).name='remembrance lamp glow';
  // A cool indigo wash on the wall and a warm key at the table: the two-light treatment
  // that stops the backdrop reading as flat plaster at night.
  const wash=new T.PointLight('#5b6bd6',.7,10,2);wash.position.set(CX,2.35,WALL_Z+.6);wash.name='remembrance indigo wash';
  const warm=new T.PointLight('#ffb765',1.7,9,2);warm.position.set(CX,1.95,CZ+1.5);warm.name='remembrance candle key';

  return {memoryGroup,memoryFlame,pathMesh,lights:[wash,warm],rigs,skin};
}

/** The candle light that belongs to the "remember" hotspot. */
export function remembranceLight(scene:T.Object3D){
  const light=new T.PointLight('#ffbc63',0,5,2);
  light.position.set(56,1.8,-5);
  light.name='final remembrance candle light';
  scene.add(light);
  return light;
}

export type {RemembranceSkin};
