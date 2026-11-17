import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {arch,ball,box,candle,cylinder,line,mesh,person,sign} from './objects';
import {createTownBuilder} from './town-houses';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPaintedPortrait} from './portraits';
import {buildHomeRoof} from './entrance-home';

type ResidentFactory=(color:T.Material,variant:number,child?:boolean)=>{group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};

/**
 * Barrio de los Artesanos (NE Quarter, x=49..69, z=-64..-37.5):
 * Connects seamlessly from Lantern Market's east lane (z=-41.8..-37.5) and adds
 * three richly furnished enterable artisan homes, a courtyard serenata ensemble,
 * children playing around a Talavera fountain, and handmade folk-art workshops.
 */
export function buildArtisanQuarter(staticRoot:T.Group,dynamic:T.Group,p:Palette,makeResident:ResidentFactory){
  const district=new T.Group();district.name='Barrio de los Artesanos';staticRoot.add(district);
  const living=new T.Group();living.name='Artisan quarter residents';dynamic.add(living);
  const {m,solid,frontage,bloom,pot,lantern}=createTownBuilder(district,p);
  const domestic=createDomesticSurfaces(p);
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const sphereGeo=new T.SphereGeometry(1,8,6),ringGeo=new T.TorusGeometry(1,.09,5,16);
  const paperAlpha=paperTexture();paperAlpha.colorSpace=T.SRGBColorSpace;
  const paperMats=[p.pink,p.paperTeal,p.orange,p.purple].map(src=>new T.MeshStandardMaterial({color:src.color,map:paperAlpha,alphaTest:.45,side:T.DoubleSide,roughness:.9}));
  const paperGeo=new T.PlaneGeometry(.48,.60);
  const height=3.45;

  // Flush courtyard cobblestone slab (top at y = +0.02, seamlessly matching Lantern Market)
  box(district,p.floor,59.1,-.12,-50.75,20.2,.28,26.5);
  // Decorative terracotta walkway runner bridging Lantern Market east lane (x=48.5..55.5, z=-39.7)
  box(district,p.terra,52.2,.028,-39.7,7.4,.016,3.4);
  box(district,p.cream,55.5,.030,-48.2,2.2,.016,14.2);

  // Welcoming stone entrance archway at x=49.5, z=-39.7 opening from Lantern Market
  arch(district,p,49.5,0,-39.7,3.8,3.6,Math.PI/2);
  for(let i=0;i<=12;i++){const a=i/12*Math.PI;bloom(district,49.5,2.75+Math.sin(a)*.85,-39.7+Math.cos(a)*1.9,.11,i%2?p.orange:p.pink);}
  sign(district,'BARRIO DE LOS ARTESANOS\nTalleres Abiertos',49.65,3.55,-39.7,2.4,.42,-Math.PI/2);

  // Central Courtyard Talavera Fountain at (55.5, 0, -50.6)
  const fountain=new T.Group();fountain.name='Artisan courtyard Talavera fountain';fountain.position.set(55.5,0,-50.6);district.add(fountain);
  solid(cylinder(fountain,m.limestone,0,.22,0,1.45,.42),'artisan fountain basin');
  box(fountain,domestic.talavera,0,.24,0,2.38,.36,2.38);
  cylinder(fountain,p.water,0,.44,0,1.18,.03);
  cylinder(fountain,m.limestone,0,.78,0,.19,.68);
  cylinder(fountain,p.terra,0,1.16,0,.58,.14);
  cylinder(fountain,p.water,0,1.24,0,.46,.02);
  ball(fountain,p.water,0,1.45,0,.07,.10,.07);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;pot(fountain,Math.cos(a)*1.68,.02,Math.sin(a)*1.68,.19);}

  // Shade tree & courtyard benches framing the western market promenade
  const treeX=51.4,treeZ=-52.8;
  solid(cylinder(district,m.wood,treeX,1.75,treeZ,.22,3.5),'artisan courtyard shade tree trunk');
  cylinder(district,p.terra,treeX,.11,treeZ,.68,.18);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    line(district,m.wood,[v(treeX,2.5,treeZ),v(treeX+Math.cos(a)*1.5,4.1,treeZ+Math.sin(a)*1.5)],.065);
    mesh(district,sphereGeo,i%2?m.leaf:p.green,treeX+Math.cos(a)*1.45,4.45+(i%2)*.25,treeZ+Math.sin(a)*1.45,1.05,.72,1.05);
  }
  const plazaBench=new T.Group();plazaBench.position.set(50.3,0,-46.4);plazaBench.rotation.y=Math.PI/2;district.add(plazaBench);
  solid(box(plazaBench,m.wood,0,.46,0,1.9,.08,.48),'artisan plaza bench seat');
  for(const lx of [-.75,.75])solid(box(plazaBench,m.iron,lx,.22,0,.07,.44,.42),'artisan plaza bench leg');
  solid(box(plazaBench,m.wood,0,.84,-.20,1.9,.52,.07),'artisan plaza bench back');

  // Overhead Courtyard Papel Picado & Hanging Lanterns
  const bannerFlags:{mesh:T.Mesh;baseRotZ:number;phase:number}[]=[];
  for(const [row,x1,z1,x2,z2,h] of [[0,50.5,-44.2,61.8,-53.5,5.1],[1,50.5,-55.5,61.8,-45.2,5.3]] as const){
    const dx=x2-x1,dz=z2-z1;
    const pt=(t:number)=>v(x1+dx*t,h-Math.sin(t*Math.PI)*.65,z1+dz*t);
    line(district,p.iron,[pt(0),pt(.25),pt(.5),pt(.75),pt(1)],.012);
    for(let i=0;i<11;i++){
      const t=(i+.5)/11,q=pt(t);
      if(i%3===1)lantern(district,q.x,q.y-.24,q.z);
      else{
        const f=mesh(living,paperGeo,paperMats[(i+row)%4],q.x,q.y-.32,q.z);
        f.rotation.y=-Math.atan2(dz,dx);bannerFlags.push({mesh:f,baseRotZ:0,phase:i*.7+row});
      }
    }
  }

  // =========================================================================
  // Shared Workshop Portal Helper: flush limestone welcome step, carved jambs,
  // folded open colonial double doors (well outside entry lanes), & sconce lanterns.
  // =========================================================================
  function dressStudioPortal(parent:T.Group,x:number,z:number,angle:number,openWidth:number){
    const portal=new T.Group();portal.position.set(x,0,z);portal.rotation.y=angle;parent.add(portal);
    const threshold=box(portal,m.limestone,0,.014,0,openWidth+.36,.030,.58);threshold.userData.floorHeight=0;
    for(const side of [-1,1]){
      const doorX=side*(openWidth/2+.02);
      const leaf=new T.Group();leaf.position.set(doorX,.02,-.12);leaf.rotation.y=side*1.44;portal.add(leaf);
      const leafW=Math.min(.95,openWidth*.42);
      box(leaf,m.wood,-side*(leafW*.5),1.36,0,leafW,2.68,.075);
      for(const yy of [.68,1.98])box(leaf,p.wood,-side*(leafW*.5),yy,.045,leafW*.68,.84,.025);
      for(const yy of [.36,1.35,2.35])box(leaf,m.iron,0,yy,.045,.07,.08,.025);
      lantern(portal,side*(openWidth/2+.42),2.45,.20);
    }
    box(portal,m.wood,0,2.82,0,openWidth+.36,.13,.34);
  }

  // =========================================================================
  // HOME 1 (South Wing, facing North): TALLER DE ALFARERÍA Y VELAS
  // Enlarged from x=57.2..64.8, z=-44.4..-38.2 (47.1 m² drawn, 41.3 m² walkable)
  // to x=57.2..68.8, z=-44.4..-37.0 (85.8 m² drawn, 78.1 m² walkable).
  //
  // Where the space came from, measured before building:
  //   - 4.0 m eastward, x 64.8..68.8. That pocket was drawn-free but reached by
  //     no groundRooms rectangle (the courtyard room [48,62.6,-57.2,-37.5] stops
  //     at x=62.6 and this room stopped at x=64.5), so it was dead ground. It is
  //     now inside the shop and inside the walkable envelope.
  //   - 1.2 m southward, z -38.2..-37.0, stopping exactly at the edge of the
  //     northern circulation band [27.5,65.5,-37,-3.3] so none of it is taken.
  //   - Nothing was taken from the courtyard west of x=57.2, from the 2.4 m gap
  //     north of Casa de Alebrijes that serves as its west-facing doorstep, or
  //     from any lane: the row pitch and the fountain are untouched.
  //
  // The doorway keeps its exact world position on the north facade at z=-44.4:
  // the two stone jambs are measured at x 59.15..59.25 and x 61.55..61.65, so the
  // drawn opening spans x 59.2..61.6 and is CENTRED on x=60.40. (An earlier draft
  // of this comment gave the span as "x 60.4..62.8", treating the centre as the
  // west edge; that contradicted the correct span quoted four lines below and put
  // the door 1.2 m east of where it is drawn. tests/living-shop-integrity.test.mjs
  // now scans the wall plane for the opening instead of restating an offset, and
  // reports centre 60.40 +/- 0.05 with a 1.5..2.2 m passable width.) The courtyard
  // approach, the connector room [59.0,61.8,-45.2,-43.8], the dressed portal and
  // the sign - all authored at x=60.4, i.e. the centre - therefore all still work.
  // A 0.24 m-radius walker gets 1.80 m of clear run, x 59.50..61.30.
  // Only the facade's local offset changes, because the facade centre moves from
  // x=61.0 to x=63.0 and frontage() mirrors local x at angle Math.PI: +0.6 becomes
  // +2.6 for the same 2.4 m opening at world x 59.2..61.6.
  //
  // tests/living-shop-integrity.test.mjs pins the floor area, the ceiling height,
  // the derived doorway width and the finite-transform check.
  //
  // tests/city.test.mjs used to bound the walkable growth with a window
  // (city/baseline in [2.10,2.20)); this enlargement took that ratio from 2.1467
  // to 2.1684, i.e. cityGroundRooms 3,165.28 m2 over a 1,459.76 m2 baseline. The
  // window has since been REPLACED, because a 0.10-ratio window tolerates 146 m2
  // of unexplained drift: the test now itemises every rect and pins the intended
  // total to +/-1 m2, with a documented <2.55 sprawl guard. With the Mercado de
  // Recuerdos added, cityGroundRooms is 3,517.04 m2 and the ratio 2.4093.
  // =========================================================================
  const potteryHome=new T.Group();potteryHome.name='Taller de Alfarería y Velas';district.add(potteryHome);
  const pFloor=box(potteryHome,domestic.terracotta,63.0,-.045,-40.7,11.6,.15,7.4);pFloor.userData.floorHeight=0;
  // frontage() at angle Math.PI mirrors local x, so world x = 63.0 - local x. The
  // original shell used local +0.6 about a centre of 61.0 to put the door at world
  // 60.4; about the new centre of 63.0 that same door is local +2.6. Getting this
  // sign wrong silently shifts the entrance 4 m east and leaves a window where the
  // doorway was, which blocks the doorstep - measured, not assumed.
  frontage(potteryHome,63.0,-44.4,11.6,height,Math.PI,[
    {x:2.6,bottom:0,top:2.85,width:2.4,kind:'open'},
    {x:4.8,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:-.2,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:-3.4,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'pottery studio north facade');
  frontage(potteryHome,63.0,-37.0,11.6,height,0,[
    {x:-4.0,bottom:1.1,top:2.45,width:1.1,kind:'window'},
    {x:-1.3,bottom:1.1,top:2.45,width:1.1,kind:'window'},
    {x:1.4,bottom:1.1,top:2.45,width:1.1,kind:'window'},
    {x:4.1,bottom:1.1,top:2.45,width:1.1,kind:'window'},
  ],'pottery studio south wall');
  frontage(potteryHome,57.2,-40.7,7.4,height,-Math.PI/2,[
    {x:-1.7,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:1.7,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'pottery studio west wall');
  frontage(potteryHome,68.8,-40.7,7.4,height,Math.PI/2,[
    {x:-1.7,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:1.7,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'pottery studio east wall');
  solid(box(potteryHome,domestic.plaster,63.0,3.45,-40.7,11.6,.14,7.4),'pottery studio ceiling');
  for(let vx=57.7;vx<=68.3;vx+=.95)box(potteryHome,m.wood,vx,3.28,-40.7,.10,.16,7.0);
  box(potteryHome,domestic.talavera,63.0,.95,-37.15,11.2,.20,.02);
  buildHomeRoof(potteryHome,p,63.0,-40.7,12.0,7.8,3.58,.62,'artisan-quarter');
  dressStudioPortal(potteryHome,60.4,-44.4,Math.PI,2.4);
  sign(potteryHome,'TALLER DE ALFARERÍA Y VELAS',60.4,3.18,-44.62,2.6,.36,Math.PI);

  // Authentic open-frame Mexican potter's kick-wheel (clear knee/leg space beneath the throwing table!)
  const wheel=new T.Group();wheel.name='Open-frame potter kick-wheel';wheel.position.set(58.4,0,-40.6);potteryHome.add(wheel);
  for(const sx of [-.38,.38]){
    solid(box(wheel,m.wood,sx,.40,0,.07,.80,.58),'pottery wheel side frame');
    box(wheel,m.wood,sx,.04,0,.09,.08,.76);
  }
  box(wheel,m.wood,0,.74,.20,.82,.06,.24); // Narrow rear shelf for water bowl (knees clear in front!)
  cylinder(wheel,p.teal,.28,.81,.20,.09,.08); // Slip water bowl
  const wheelHead=new T.Group();wheelHead.position.set(58.4,.78,-40.64);living.add(wheelHead);
  cylinder(wheelHead,m.iron,0,-.30,0,.028,.62); // Vertical steel spindle
  cylinder(wheelHead,p.stone,0,-.54,0,.32,.07); // Lower kick flywheel
  cylinder(wheelHead,p.stone,0,0,0,.24,.05); // Upper throwing wheel head
  cylinder(wheelHead,p.terra,0,.14,0,.11,.23); // Freshly thrown terracotta vase
  cylinder(wheelHead,p.terra,0,.26,0,.08,.04);
  wheelHead.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  solid(cylinder(potteryHome,m.wood,58.4,.26,-41.55,.22,.50),'pottery stool');
  solid(box(potteryHome,m.wood,57.62,1.1,-40.6,.42,2.1,2.6),'pottery drying shelves');
  for(let r=0;r<3;r++)for(let j=0;j<4;j++)pot(potteryHome,57.68,.55+r*.58,-41.5+j*.62,.13,false);
  // Clay wedging & kneading bench with raw stoneware blocks & slip buckets (SW corner, clear of wheel & aisle)
  const wedgeBench=new T.Group();wedgeBench.name='Clay kneading and slip station';wedgeBench.position.set(58.2,0,-37.75);potteryHome.add(wedgeBench);
  solid(box(wedgeBench,m.wood,0,.44,0,1.4,.88,.72),'clay kneading bench');
  box(wedgeBench,p.stone,0,.90,0,1.46,.06,.78);
  box(wedgeBench,p.terra,-.35,.99,0,.38,.12,.28);box(wedgeBench,p.bread,.18,.98,0,.32,.10,.24);
  solid(cylinder(wedgeBench,m.wood,.95,.22,.05,.20,.44),'pottery slip water bucket');cylinder(wedgeBench,p.water,.95,.43,.05,.18,.02);
  // Decorative painted ceramic gallery plates & Talavera vases along the south wall
  for(let pl=0;pl<4;pl++){
    const px=59.2+pl*.95;
    const plate=cylinder(potteryHome,[p.paperTeal,p.ochre,p.terra,p.gold][pl],px,2.22,-37.16,.24,.03);
    plate.rotation.x=Math.PI/2;
    cylinder(potteryHome,p.cream,px,2.22,-37.14,.15,.032).rotation.x=Math.PI/2;
  }
  box(potteryHome,p.ochre,60.4,.037,-40.8,2.3,.014,2.8);
  buildPaintedPortrait(potteryHome,p,59.0,1.82,-37.16,0,.56,.72,0);
  buildPaintedPortrait(potteryHome,p,60.6,1.82,-37.16,4,.52,.66,0);

  // The candle-dipping bench moves out of the middle of the enlarged room, where
  // it would have stood at the new centre (63.0,-40.7) and made the room's own
  // midpoint unstandable, and into the east bay beside the kiln: wax and firing
  // are the two hot processes, so keeping them together is also how such a
  // workshop would be arranged.
  solid(box(potteryHome,m.wood,65.4,.52,-38.6,1.3,.98,.72),'candle maker workbench');
  cylinder(potteryHome,p.gold,65.1,1.12,-38.6,.18,.24);
  cylinder(potteryHome,p.ochre,65.1,1.25,-38.6,.15,.02); // Melted golden beeswax vat
  for(let k=0;k<8;k++)candle(potteryHome,p,65.5+Math.floor(k/4)*.22,1.04,-38.85+(k%4)*.22,.22+(k%2)*.08);
  // Suspended overhead candle-dipping carousel wheel (estrella de velas, well above 2.1 m headroom!)
  const dipWheel=new T.Group();dipWheel.name='Suspended beeswax candle dipping wheel';dipWheel.position.set(65.4,2.58,-38.6);potteryHome.add(dipWheel);
  cylinder(dipWheel,m.iron,0,.44,0,.025,.88);
  mesh(dipWheel,ringGeo,m.wood,0,0,0,.44,.44,.44).rotation.x=Math.PI/2;
  for(let d=0;d<8;d++){
    const a=d*Math.PI/4,dx=Math.cos(a)*.42,dz=Math.sin(a)*.42;
    box(dipWheel,m.wood,dx/2,0,dz/2,.42,.025,.025).rotation.y=-a;
    cylinder(dipWheel,p.ochre,dx,-.22,dz,.024,.36);
  }

  // --- East bay, the 4.0 x 7.4 m extension (x 64.8..68.8) -------------------
  // The kiln is the room's warmest and brightest surface, and it is built from
  // emissive material only. The neighborhood is capped at 8 PointLights by
  // tests/phase4-world-life.test.mjs and tests/phase5-two-concerts-parades.test.mjs
  // and the static root must hold 0 by tests/home-layout.test.mjs, and all 8 are
  // already spent on the home and arrival area, so a brighter interior has to
  // come from materials and the visitor-following warmth light in runtime.ts
  // rather than from lamps. p.flame is the same emissive material the flame-halo
  // system already keys on.
  // The mouth faces NORTH, into the room. It was authored facing local +z, which is
  // world +z, i.e. SOUTH - straight at the south wall, with only 0.43 m between the
  // fire and the plaster. AI 2's rendered review found the mouth invisible from the
  // entrance and from sampled central views, and raycasting agrees exactly: 0 of 416
  // standable interior points could see the fire, because the kiln's own limestone
  // body stood between every viewer in the room and the flame.
  //
  // Rotating the group by PI is the cheapest correct fix, and it was chosen by
  // measurement over the alternatives:
  //   y=0     (south, as authored) 0.43 m of open room in front,  0.0% of floor sees it
  //   y=PI    (north)              4.83 m of open room in front, 74.8% of floor sees it
  //   y=-PI/2 (west)               0.41 m - it would face the candle-dipping bench at
  //                                x 64.75..66.05, i.e. a wax process 0.41 m from an
  //                                open fire, and only 56.7% of the floor sees it
  //   y=+PI/2 (east)               0.33 m, into the east wall,     0.0% of floor sees it
  // The body is 1.9 x 1.24 x 1.7 m centred on the group origin, so it is symmetric in
  // both x and z and its world AABB - the only solid() this group contributes - is
  // UNCHANGED by the rotation: 266 colliders, byte-identical, and the standable
  // interior is the same 1237 samples either way. Nothing about clearance, the
  // walkable envelope or any route moves. The fire, pane and mouth recess all rotate
  // rigidly with the group, so glow attachment is preserved by construction.
  //
  // The fire stands 0.178 m proud of the body face (deliberately, see the containment test),
  // so turning the mouth into the room put 7 of the 1237 standable samples - one row at
  // z=-39.7, x 66.8..68.0 - inside that protrusion: a visitor could stand in the fire at shin
  // height. That is removed below by making the flames solid, not accepted.
  //
  // Checking it properly then found a second, older intersection that has nothing to do with
  // the rotation: the plaster cornice is 2.02 x 1.82 m over a 1.9 x 1.7 m body, so it
  // overhangs by 0.06 m on every side at y 1.21..1.63 - chest height - and it was not solid
  // either. Four samples down the kiln's west side, at x=66.2, could stand inside it. The
  // cornice is masonry, so it is made solid as well.
  //
  // Together: 1237 -> 1226 standable interior samples (7 for the fire, 4 for the cornice,
  // 0.89% of the floor grid), 266 -> 275 colliders, and 0 samples anywhere in the room can
  // reach anything that protrudes from the kiln, at maximum flicker, with 0.263 m to spare.
  // The sightline is untouched: still 74.8% of the floor can see the fire.
  const kiln=new T.Group();kiln.name='Pottery kiln with a glowing mouth';kiln.position.set(67.4,0,-38.5);kiln.rotation.y=Math.PI;potteryHome.add(kiln);
  solid(box(kiln,m.limestone,0,.62,0,1.9,1.24,1.7),'pottery kiln body');
  // Solid: it overhangs the body by 0.06 m all round at chest height, so without a collider a
  // visitor walking past the kiln's side stood inside it. See the note above the group.
  solid(box(kiln,domestic.plaster,0,1.42,0,2.02,.42,1.82),'pottery kiln cornice');
  box(kiln,m.dado,0,1.66,0,1.7,.14,1.5);
  cylinder(kiln,m.iron,-.55,2.28,-.45,.20,1.0);
  cylinder(kiln,m.iron,-.55,2.86,-.45,.24,.16);
  box(kiln,p.dark,0,.66,.86,1.06,.78,.08);
  box(kiln,m.window,0,.62,.90,.92,.60,.04);
  // The fire is SOLID. It was not, and that is the whole of the clipping problem: the kiln body
  // has a collider, the flames did not, so the 0.178 m the fire stands proud of the body face was
  // walkable floor. Turning the mouth into the room (see above) put 7 standable samples - one row
  // at z=-39.7, x 66.8..68.0 - inside that protrusion, i.e. a visitor could stand in the fire at
  // shin height. Making the flames solid removes the band instead of accepting it: those same 7
  // samples become correctly non-walkable and nothing else changes, because the samples either
  // side of them were already blocked by the body. You cannot walk into a kiln mouth, and the
  // collision model now says so.
  // The two p.orange balls sit inside the p.flame envelope in x and z, so they are solid too for
  // the same reason - they are part of the same fire - but the flame boxes alone would already
  // cover them. Reverting only part of this set does not restore the clipping, which is worth
  // knowing when reading a mutation result: with just the cornice unsolid 4 samples clip, with
  // just the main slab unsolid none do, and with all of it unsolid 11 do.
  solid(box(kiln,p.flame,0,.52,.92,.78,.34,.06),'pottery kiln fire');
  solid(box(kiln,p.flame,-.22,.44,.94,.26,.18,.05),'pottery kiln fire');
  solid(box(kiln,p.flame,.24,.46,.94,.22,.22,.05),'pottery kiln fire');
  for(const cx of [-.3,0,.32])solid(ball(kiln,p.flame,cx,.36,.94,.09,.07,.09),'pottery kiln fire');
  for(const cx of [-.16,.18])solid(ball(kiln,p.orange,cx,.30,.95,.06,.05,.06),'pottery kiln fire');

  // Long decorating bench facing the kiln, with ware in progress on it.
  const decoBench=new T.Group();decoBench.name='Painting and decorating bench';decoBench.position.set(66.6,0,-41.6);potteryHome.add(decoBench);
  solid(box(decoBench,m.wood,0,.48,0,2.4,.10,.9),'decorating bench top');
  for(const sx of [-1.05,1.05])for(const sz of [-.34,.34])box(decoBench,m.wood,sx,.24,sz,.09,.48,.09);
  box(decoBench,m.iron,0,.06,0,2.2,.06,.7);
  for(let j=0;j<5;j++){
    pot(decoBench,-.92+j*.46,.53,(j%2)?.18:-.2,.11,false);
    if(j%2===0)ball(decoBench,p.paperTeal,-.92+j*.46,.72,(j%2)?.18:-.2,.07,.05,.07);
  }
  for(const sx of [-.7,.7])cylinder(decoBench,p.purple,sx,.60,-.30,.035,.14);

  // Shop counter beside the doorway, so the workshop reads as a shop as well as
  // a place of work, with finished ware on the shelf behind it.
  const counter=new T.Group();counter.name='Pottery shop counter';counter.position.set(65.2,0,-43.4);potteryHome.add(counter);
  solid(box(counter,m.wood,0,.52,0,2.6,1.04,.7),'pottery shop counter');
  box(counter,domestic.talavera,0,1.06,0,2.72,.08,.82);
  box(counter,m.dado,0,.30,.36,2.4,.06,.04);
  for(let j=0;j<4;j++)pot(counter,-.9+j*.6,1.10,0,.12,false);
  ball(counter,p.gold,.95,1.14,.18,.09,.07,.09);
  box(counter,p.cloth,-.55,1.11,-.16,.62,.03,.42);

  // Finished-ware rack on the south wall, west of the kiln.
  solid(box(potteryHome,m.wood,64.2,1.02,-37.52,2.4,2.04,.40),'finished ware rack');
  for(let r=0;r<3;r++)for(let j=0;j<4;j++)pot(potteryHome,63.3+j*.6,.58+r*.62,-37.52,.12,false);

  // Warm interior lighting, all emissive and all inside the bounded policy: the
  // deeper room now needs more than the two lanterns the 6.2 m shell carried.
  lantern(potteryHome,60.4,2.82,-41.3);
  lantern(potteryHome,58.4,2.72,-37.5);
  lantern(potteryHome,63.5,2.82,-40.2);
  lantern(potteryHome,57.62,2.62,-40.6);
  lantern(potteryHome,66.4,2.82,-43.2);
  lantern(potteryHome,68.3,2.72,-40.7);
  lantern(potteryHome,64.6,2.72,-37.5);
  // Wall sconces: a warm glazed panel over an iron bracket, no light object.
  for(const [sx,sz] of [[57.36,-42.4],[57.36,-39.0],[68.64,-42.4],[68.64,-39.0]] as [number,number][]){
    box(potteryHome,m.iron,sx,2.06,sz,.06,.30,.06);
    box(potteryHome,m.window,sx,2.30,sz,.10,.34,.22);
    box(potteryHome,p.flame,sx,2.28,sz,.05,.14,.10);
  }

  // Keep this workshop in one batching zone. neighborhood.ts:530 classifies static
  // meshes by world position, and the test for this quarter is `x>48.5 && z<=-37.5`.
  // The enlarged room's south wall sits at z=-37.0 and its roof eave reaches z=-36.54,
  // so both fall through that test and land in the 'skyline' zone, spawning two batch
  // cells - skyline:1:-2 and skyline:2:-2 - that did not exist before and that hold
  // nothing but this building. cityZone is the designed override; twelve other modules
  // set it, including buildHomeRoof, which already receives 'artisan-quarter' here.
  // Measured effect: 315 meshes / 8,912 triangles move back into the cells this
  // workshop already fills, and both skyline batches disappear from the entrance,
  // interior and courtyard views. 'skyline' and 'artisan-quarter' are both matched by
  // noShadowZone, so shadow casting is unchanged for every mesh this touches.
  //
  // TubeGeometry is excluded deliberately. line() bakes world coordinates into the
  // geometry and leaves the mesh transform at the identity, so the batcher reads its
  // position as (0,0,0) and files it into whichever cell covers the world origin no
  // matter what zone it is given - naming it 'artisan-quarter' would not move those
  // garlands anywhere useful, and it WOULD flip them out of street-north, which is not
  // in noShadowZone, silently stopping four thin cables from casting shadows. Fixing
  // that properly means teaching neighborhood.ts:530 to zone identity-transform meshes
  // by their geometry bounds, which re-batches every line() mesh in the Living World.
  // Out of scope here; recorded instead.
  potteryHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // HOME 2 (East Wing, facing West): CASA DE ALEBRIJES Y PAPEL PICADO (x=62.6..68.8, z=-55.4..-46.8)
  // Fully Redesigned Multi-Station Folk Carving & Papel Picado Craft Studio
  // =========================================================================
  const alebrijeHome=new T.Group();alebrijeHome.name='Casa de Alebrijes y Papel Picado';district.add(alebrijeHome);
  const aFloor=box(alebrijeHome,domestic.terracotta,65.7,-.045,-51.1,6.2,.15,8.6);aFloor.userData.floorHeight=0;
  frontage(alebrijeHome,62.6,-51.1,8.6,height,-Math.PI/2,[
    {x:0,bottom:0,top:2.85,width:2.6,kind:'open'},
    {x:-2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
    {x:2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
  ],'alebrije home west facade');
  frontage(alebrijeHome,68.8,-51.1,8.6,height,Math.PI/2,[
    {x:-2.1,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:2.1,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'alebrije home east wall');
  frontage(alebrijeHome,65.7,-55.4,6.2,height,Math.PI,[{x:0,bottom:1.05,top:2.45,width:1.2,kind:'window'}],'alebrije home north wall');
  frontage(alebrijeHome,65.7,-46.8,6.2,height,0,[{x:0,bottom:1.05,top:2.45,width:1.2,kind:'window'}],'alebrije home south wall');
  solid(box(alebrijeHome,domestic.plaster,65.7,3.45,-51.1,6.2,.14,8.6),'alebrije home ceiling');
  for(let vz=-54.8;vz<=-47.4;vz+=.95)box(alebrijeHome,m.wood,65.7,3.28,vz,5.8,.16,.10);
  box(alebrijeHome,domestic.talavera,68.64,.95,-51.1,.02,.20,8.2);
  buildHomeRoof(alebrijeHome,p,65.7,-51.1,6.6,9.0,3.58,.62,'artisan-quarter');
  dressStudioPortal(alebrijeHome,62.6,-51.1,-Math.PI/2,2.6);
  sign(alebrijeHome,'ALEBRIJES Y PAPEL PICADO',62.42,3.18,-51.1,2.5,.36,-Math.PI/2);

  // Station 1: East Carving & Painting Bench with 4 Multi-Part Alebrijes, Pigment Jars & Copal Wood Blanks
  const alebrijeBench=new T.Group();alebrijeBench.name='Alebrije carving and painting gallery';alebrijeBench.position.set(67.65,0,-51.1);alebrijeHome.add(alebrijeBench);
  solid(box(alebrijeBench,m.wood,0,.46,0,1.1,.92,4.4),'alebrije painting table');
  box(alebrijeBench,p.cream,0,.94,0,1.0,.035,4.3);
  // Raw copal logs & carving mallet tucked neatly on the lower shelf
  for(let c=0;c<4;c++)cylinder(alebrijeBench,p.bread,-.15,.22,-1.4+c*.35,.09,.55).rotation.z=Math.PI/2;
  cylinder(alebrijeBench,m.wood,.18,.98,1.55,.065,.18);box(alebrijeBench,m.wood,.18,.97,1.72,.03,.03,.24);
  // 8 Pigment paint pots along the back edge of the bench
  for(let j=0;j<8;j++){
    const pz=-1.75+j*.50;
    cylinder(alebrijeBench,[p.pink,p.paperTeal,p.orange,p.purple,p.ochre,p.teal,p.rose,p.gold][j],.36,.99,pz,.045,.10);
  }
  // 4 Sculpted, winged/horned Oaxacan Alebrijes on display pedestals
  for(const [az,bodyMat,wingMat,crestMat] of [
    [-1.55,p.paperTeal,p.pink,p.gold],
    [-.55,p.orange,p.purple,p.cream],
    [.45,p.pink,p.ochre,p.teal],
    [1.45,p.purple,p.paperTeal,p.orange],
  ] as const){
    box(alebrijeBench,p.dark,-.06,.97,az,.38,.05,.38);
    mesh(alebrijeBench,sphereGeo,bodyMat,-.06,1.14,az,.14,.11,.23);
    mesh(alebrijeBench,sphereGeo,wingMat,-.26,1.25,az,.10,.10,.11);
    mesh(alebrijeBench,sphereGeo,crestMat,-.30,1.35,az,.05,.07,.05);
    box(alebrijeBench,wingMat,-.04,1.25,az+.18,.045,.04,.26).rotation.x=.38;
    box(alebrijeBench,wingMat,-.04,1.25,az-.18,.045,.04,.26).rotation.x=-.38;
    cylinder(alebrijeBench,crestMat,.16,1.20,az,.03,.22).rotation.z=-.55;
  }

  // Station 2: Tall North Alebrije Curing Wall Shelf & Carved Mask Alcove (z = -54.8)
  const alebrijeShelf=new T.Group();alebrijeShelf.name='Alebrije curing shelves';alebrijeShelf.position.set(66.2,0,-54.82);alebrijeHome.add(alebrijeShelf);
  solid(box(alebrijeShelf,m.wood,0,1.1,0,3.2,2.1,.45),'alebrije wall shelf');
  for(const sy of [.56,1.18,1.76])box(alebrijeShelf,domestic.timber,0,sy,.04,3.1,.06,.42);
  for(let r=0;r<3;r++)for(let k=0;k<4;k++){
    const sx=-1.1+k*.74,sy=.68+r*.58;
    mesh(alebrijeShelf,sphereGeo,[p.pink,p.paperTeal,p.orange,p.purple][(r+k)%4],sx,sy,.06,.11,.10,.14);
    box(alebrijeShelf,p.gold,sx,sy+.09,.06,.04,.09,.04);
  }

  // Station 3: South Papel Picado Chisel Press & Tissue Ream Table (z = -47.75)
  const papelBench=new T.Group();papelBench.name='Papel picado cutting station';papelBench.position.set(65.6,0,-47.75);alebrijeHome.add(papelBench);
  solid(box(papelBench,m.wood,0,.44,0,2.8,.88,.95),'papel picado craft counter');
  box(papelBench,domestic.timber,0,.90,0,2.9,.05,1.02);
  for(let k=0;k<6;k++)box(papelBench,[p.pink,p.paperTeal,p.orange,p.purple,p.ochre,p.cream][k],-1.05+k*.42,.95,0,.32,.04,.46);
  // Heavy iron chisel press & wooden mallet
  box(papelBench,m.iron,.95,1.06,-.15,.36,.22,.28);cylinder(papelBench,m.iron,.95,1.24,-.15,.035,.18);
  // Overhead interior papel picado drying strings high above headroom (y = 2.75)
  for(const dz of [-53.2,-49.2]){
    line(alebrijeHome,m.iron,[v(63.4,2.85,dz),v(68.2,2.85,dz)],.010);
    for(let b=0;b<5;b++){
      const bx=64.0+b*.9;
      mesh(alebrijeHome,paperGeo,paperMats[(b+Math.round(Math.abs(dz)))%4],bx,2.62,dz);
    }
  }
  box(alebrijeHome,p.teal,65.1,.037,-51.1,2.6,.014,3.8);
  box(alebrijeHome,p.gold,65.1,.040,-51.1,2.4,.008,3.6);
  buildPaintedPortrait(alebrijeHome,p,64.0,1.88,-55.24,1,.56,.72,0);
  buildPaintedPortrait(alebrijeHome,p,68.62,1.88,-53.8,3,.56,.72,-Math.PI/2);
  for(const [sx,sz] of [[68.62,-48.6],[68.62,-53.2],[62.78,-48.6],[62.78,-53.6]] as [number,number][]){
    box(alebrijeHome,m.iron,sx,2.06,sz,.06,.28,.06);
    box(alebrijeHome,m.window,sx,2.28,sz,.10,.32,.20);
  }
  lantern(alebrijeHome,65.3,2.82,-51.1);
  lantern(alebrijeHome,67.65,2.72,-51.1);
  lantern(alebrijeHome,65.6,2.62,-47.75);
  lantern(alebrijeHome,66.2,2.72,-54.2);
  alebrijeHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // HOME 3 (North Wing, facing South): CASA DEL LAUDERO Y MÚSICA (x=50.8..59.4, z=-63.4..-57.2)
  // Fully Redesigned Mexican Luthier Studio, Instrument Gallery & Family Ofrenda
  // =========================================================================
  const luthierHome=new T.Group();luthierHome.name='Casa del Laudero y Música';district.add(luthierHome);
  const lFloor=box(luthierHome,domestic.terracotta,55.1,-.045,-60.3,8.6,.15,6.2);lFloor.userData.floorHeight=0;
  frontage(luthierHome,55.1,-57.2,8.6,height,0,[
    {x:0,bottom:0,top:2.85,width:2.6,kind:'open'},
    {x:-2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
    {x:2.6,bottom:1.05,top:2.45,width:1.1,kind:'window'},
  ],'luthier home south facade');
  frontage(luthierHome,55.1,-63.4,8.6,height,Math.PI,[
    {x:-2.0,bottom:1.05,top:2.45,width:1.15,kind:'window'},
    {x:2.0,bottom:1.05,top:2.45,width:1.15,kind:'window'},
  ],'luthier home north wall');
  frontage(luthierHome,50.8,-60.3,6.2,height,-Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'luthier home west wall');
  frontage(luthierHome,59.4,-60.3,6.2,height,Math.PI/2,[{x:0,bottom:1.05,top:2.45,width:1.15,kind:'window'}],'luthier home east wall');
  solid(box(luthierHome,domestic.plaster,55.1,3.45,-60.3,8.6,.14,6.2),'luthier home ceiling');
  for(let vx=51.4;vx<=58.8;vx+=.95)box(luthierHome,m.wood,vx,3.28,-60.3,.10,.16,5.8);
  box(luthierHome,domestic.talavera,55.1,.95,-63.24,8.2,.20,.02);
  buildHomeRoof(luthierHome,p,55.1,-60.3,9.0,6.6,3.58,.62,'artisan-quarter');
  dressStudioPortal(luthierHome,55.1,-57.2,0,2.6);
  sign(luthierHome,'CASA DEL LAUDERO · MÚSICA',55.1,3.18,-57.02,2.7,.36,0);

  // Station 1: Luthier Oak Workbench with Guitar Mold, Clamps, Hand Plane & Spruce Soundboard (x = 52.3, z = -62.2)
  const luthierBench=new T.Group();luthierBench.name='Luthier workbench and molds';luthierBench.position.set(52.3,0,-62.2);luthierHome.add(luthierBench);
  solid(box(luthierBench,m.wood,0,.46,0,2.4,.92,.96),'luthier guitar workbench');
  box(luthierBench,domestic.timber,0,.94,0,2.48,.05,1.02);
  // Figure-8 wooden guitar rib mold & brass C-clamps
  ball(luthierBench,p.bread,-.35,.99,0,.22,.07,.17);ball(luthierBench,p.bread,-.15,.99,0,.17,.07,.14);
  for(const cx of [-.52,-.02])box(luthierBench,p.gold,cx,1.05,.16,.04,.14,.08);
  // Hand plane, cedar neck blank & wooden chisel rack
  box(luthierBench,m.wood,.45,1.00,-.08,.62,.045,.065);
  box(luthierBench,m.iron,.82,1.00,.14,.18,.07,.06);
  for(let ch=0;ch<4;ch++)cylinder(luthierBench,p.woodLight,.65+ch*.09,1.00,-.26,.016,.24).rotation.x=Math.PI/2;
  // Tonewood curing rack against west wall (x = 51.2, z = -58.9)
  const woodRack=new T.Group();woodRack.name='Seasoned tonewood rack';woodRack.position.set(51.18,0,-58.8);luthierHome.add(woodRack);
  solid(box(woodRack,m.wood,0,.78,0,.46,1.56,1.4),'tonewood rack frame');
  for(let w=0;w<6;w++)box(woodRack,w%2?p.bread:p.woodLight,.05,.72,-.48+w*.19,.03,1.25,.14);

  // Station 2: Grand Arched North Instrument Gallery on solid wall piers (Classical Guitar, Guitarrón, Vihuela, Violín)
  for(const [gIdx,gx,col,scale,isViolin] of [[0,54.1,p.bread,1.0,false],[1,55.1,p.terra,1.25,false],[2,56.0,p.ochre,.88,false],[3,58.3,p.woodLight,.65,true]] as const){
    const inst=new T.Group();inst.position.set(gx,1.38,-63.16);luthierHome.add(inst);
    box(inst,domestic.timber,0,.18,-.06,.62*scale,1.35*scale,.05);
    ball(inst,col,0,-.06,0,.18*scale,.22*scale,.06*scale);
    ball(inst,col,0,.18*scale,0,.13*scale,.16*scale,.055*scale);
    box(inst,m.wood,0,.50*scale,0,.05*scale,.48*scale,.04);
    cylinder(inst,p.dark,0,.04*scale,.055*scale,.05*scale,.01).rotation.x=Math.PI/2;
    for(const sx of [-.015,0,.015])box(inst,p.gold,sx,.26*scale,.06*scale,.004,.64*scale,.004);
    if(isViolin)box(inst,p.cream,.18,.12,.04,.014,.62,.014).rotation.z=-.12;
  }

  // Station 3: Two-Tiered Candlelit Family Music Ofrenda & Acoustic Testing Stool
  const luthierAltar=new T.Group();luthierAltar.name='Luthier family remembrance altar';luthierAltar.position.set(58.15,0,-60.5);luthierHome.add(luthierAltar);
  solid(box(luthierAltar,m.wood,0,.44,0,1.2,.88,2.4),'luthier family remembrance altar');
  box(luthierAltar,p.cloth,0,.90,0,1.28,.04,2.48);
  box(luthierAltar,m.wood,.28,1.16,0,.55,.48,1.8);box(luthierAltar,p.rose,.28,1.41,0,.60,.03,1.86);
  for(let k=0;k<5;k++)candle(luthierAltar,p,-.18,.94,-.85+k*.42,.22+(k%2)*.06);
  for(let f=0;f<5;f++)bloom(luthierAltar,.28,1.46,-.65+f*.32,.11,f%2?p.orange:p.pink);
  solid(cylinder(luthierHome,m.wood,54.8,.25,-61.4,.22,.50),'luthier acoustic stool');
  buildPaintedPortrait(luthierHome,p,59.22,1.92,-60.5,6,.56,.72,-Math.PI/2);
  buildPaintedPortrait(luthierHome,p,50.96,1.92,-62.0,7,.52,.64,Math.PI/2);
  box(luthierHome,p.rose,55.1,.037,-60.0,3.2,.014,2.4);
  box(luthierHome,p.gold,55.1,.040,-60.0,3.0,.008,2.2);
  for(const [sx,sz] of [[50.98,-61.8],[59.22,-62.2],[59.22,-58.6],[50.98,-58.6]] as [number,number][]){
    box(luthierHome,m.iron,sx,2.06,sz,.06,.28,.06);
    box(luthierHome,m.window,sx,2.28,sz,.10,.32,.20);
  }
  lantern(luthierHome,55.1,2.82,-60.3);
  lantern(luthierHome,52.3,2.72,-62.2);
  lantern(luthierHome,58.15,2.62,-60.5);
  lantern(luthierHome,55.1,2.72,-63.16);
  luthierHome.traverse(node=>{
    if(node instanceof T.Mesh&&node.geometry.type!=='TubeGeometry'&&!node.userData.cityZone)node.userData.cityZone='artisan-quarter';
  });

  // =========================================================================
  // EXTRA MUSICIANS, ARTISANS & CHILDREN (all grounded & clear of route!)
  // =========================================================================
  const actors:{rig:ReturnType<ResidentFactory>;role:'potter'|'painter'|'luthier'|'musician'|'child'|'decorator'|'shopkeeper'|'visitor';phase:number;baseY:number;baseRot:number}[]=[];
  function addArtisan(x:number,z:number,angle:number,color:T.Material,variant:number,role:'potter'|'painter'|'luthier'|'musician'|'child'|'decorator'|'shopkeeper'|'visitor',y=.02,seated=false){
    const rig=makeResident(color,variant,role==='child');
    rig.group.name=`Artisan quarter ${role}`;
    rig.group.position.set(x,seated?-.32:y,z);rig.group.rotation.y=angle;living.add(rig.group);
    if(seated){rig.legs.forEach(l=>l.rotation.x=-1.45);rig.knees.forEach(k=>k.rotation.x=1.45);}
    actors.push({rig,role,phase:variant*1.6,baseY:rig.group.position.y,baseRot:angle});
    return rig;
  }

  // Artisans inside the 3 new enterable homes
  addArtisan(58.4,-41.55,0,p.terra,51,'potter',.02,true);
  addArtisan(62.95,-41.15,.35,p.ochre,52,'child');
  addArtisan(66.6,-51.1,Math.PI/2,p.paperTeal,53,'painter');
  addArtisan(65.2,-48.8,0,p.pink,54,'painter');
  addArtisan(52.4,-61.3,Math.PI,p.teal,55,'luthier');
  const homeMusician=addArtisan(57.2,-59.6,-Math.PI*.35,p.rose,56,'musician');
  // People for the enlarged Taller de Alfarería y Velas. All are invented workshop
  // figures with no real-world counterpart: a decorator painting ware at the long
  // bench, a shopkeeper behind the counter, a visitor examining the finished rack
  // beside the kiln, and a child watching the wheel from the doorway side. They
  // stand clear of the walking aisle, which runs from the door CENTRE (60.40,
  // -44.4) - the opening spans x 59.2..61.6, not "60.4..62.8" as an earlier draft
  // of this comment claimed - to the room centre at (63.0,-40.7). Measured east of
  // that aisle centreline: the child by 2.43 m, the shopkeeper by 3.50 m and the
  // decorator by 4.76 m; the visitor at (66.2,-39.75) is south-east of the room
  // centre, past where the aisle ends. All four are also clear of every solid added
  // with the extension, and none is a collider, so the interior walking asserted by
  // tests/living-shop-integrity.test.mjs ("every workshop can be walked into, and
  // its middle is standable") and the walkable bounds are unaffected by them.
  const decorator=addArtisan(66.6,-42.35,0,p.paperTeal,61,'decorator');
  decorator.group.name='Pottery workshop decorator';
  const shopkeeper=addArtisan(65.2,-42.55,Math.PI,p.purple,62,'shopkeeper');
  shopkeeper.group.name='Pottery workshop shopkeeper';
  const visitor=addArtisan(66.2,-39.75,-Math.PI/2,p.rose,63,'visitor');
  visitor.group.name='Visitor examining the finished ware';
  const youngVisitor=addArtisan(63.6,-43.3,Math.PI*.85,p.yellow,64,'child');
  youngVisitor.group.name='Young visitor at the pottery counter';

  const hGuitar=new T.Group();hGuitar.position.set(.03,1.02,.22);hGuitar.rotation.z=.45;homeMusician.torso.add(hGuitar);
  ball(hGuitar,p.bread,0,0,0,.17,.20,.06);box(hGuitar,m.wood,.22,.14,0,.40,.04,.03);
  homeMusician.arms[0].rotation.x=-.85;homeMusician.elbows[0].rotation.x=-.95;

  // Courtyard Serenata Trio at west side of fountain plaza (x = 51.0, z = -49.2)
  const plazaViolinist=addArtisan(50.9,-48.4,Math.PI*.42,p.cream,57,'musician');
  ball(plazaViolinist.torso,p.woodLight,-.12,1.25,.24,.09,.12,.04);
  const plazaGuitarist=addArtisan(50.7,-49.9,Math.PI*.55,p.ochre,58,'musician');
  ball(plazaGuitarist.torso,p.bread,.03,1.02,.23,.18,.21,.06);
  const plazaSinger=addArtisan(51.4,-49.15,Math.PI*.5,p.rose,59,'musician');
  box(plazaSinger.torso,p.gold,0,1.02,0,.34,.06,.22);

  // 3 Extra joyful children playing around the Talavera courtyard fountain & bustling courtyard shoppers!
  addArtisan(53.2,-49.8,.8,p.pink,60,'child');
  addArtisan(53.9,-52.2,-1.1,p.paperTeal,61,'child');
  addArtisan(57.6,-48.2,-2.2,p.ochre,62,'child');
  addArtisan(52.4,-47.8,-Math.PI*.35,p.teal,63,'visitor');
  addArtisan(52.2,-50.6,-Math.PI*.62,p.rose,64,'visitor');
  addArtisan(58.8,-50.2,Math.PI*.75,p.cream,65,'visitor');
  addArtisan(60.2,-46.8,Math.PI*.15,p.paperTeal,66,'visitor');

  const center=v(58,1.5,-50.5);
  return {
    update(time:number,motion:boolean,camera:T.Vector3){
      if(!motion||camera.distanceToSquared(center)>78*78)return;
      wheelHead.rotation.y=time*2.8;
      bannerFlags.forEach(f=>{f.mesh.rotation.z=f.baseRotZ+Math.sin(time*1.4+f.phase)*.10;});
      for(const a of actors){
        const t=time*2.2+a.phase;
        if(a.role==='child'){
          a.rig.group.position.y=a.baseY+Math.max(0,Math.sin(t*1.4))*.065;
          a.rig.group.rotation.y=a.baseRot+Math.sin(t*.55)*.38;
          a.rig.arms[0].rotation.x=-.35+Math.sin(t*1.4)*.32;
          a.rig.arms[1].rotation.x=-.35-Math.sin(t*1.4)*.32;
        }else if(a.role==='musician'){
          a.rig.torso.rotation.z=Math.sin(t*.7)*.045;
          a.rig.head.rotation.y=Math.sin(t*.6)*.14;
          a.rig.elbows[0].rotation.x=-.88+Math.sin(t*2.1)*.18;
        }else if(a.role==='potter'){
          // Hands hover squarely beside the spinning clay vessel at wheelHead
          a.rig.torso.rotation.x=.14+Math.sin(t*.6)*.03;
          a.rig.head.rotation.x=.22;a.rig.head.rotation.y=Math.sin(t*.4)*.08;
          a.rig.arms[0].rotation.x=-.78;a.rig.arms[1].rotation.x=-.78;
          a.rig.elbows[0].rotation.x=-.65+Math.sin(t*2.2)*.06;a.rig.elbows[1].rotation.x=-.65-Math.sin(t*2.2)*.06;
          a.rig.legs[1].rotation.x=-1.45+Math.sin(time*5.6)*.14;
        }else if(a.role==='decorator'){
          // Painting the ware on the decorating bench. These angles were solved
          // numerically against the real rig kinematics - shoulder at world y 1.27,
          // upper arm 0.27 m plus forearm 0.232 m, so 0.502 m of total reach - and
          // then re-measured on the built rig: the brush hand lands on the rim of
          // the centred bench pot at (66.599,0.729,-41.799), 1.5 mm from target, and
          // the steadying hand on that pot's west face at (66.481,0.661,-41.797),
          // 12.5 mm from target. Standing upright the decorator could not reach the
          // bench at all (the pot rim is 0.87 m from its shoulder), so the torso
          // leans; the lean is what makes the contact real rather than decorative.
          // The actor's position never changes - only the torso leans and the hands
          // work - so no collider, walkable bound or aisle clearance is affected.
          const stroke=Math.sin(t*1.15);
          a.rig.torso.rotation.x=.48+stroke*.018;
          a.rig.torso.rotation.z=.12;
          a.rig.head.rotation.x=.34;a.rig.head.rotation.y=Math.sin(t*.29)*.06;
          // The brush hand: small deliberate strokes along the rim, never leaving it.
          a.rig.arms[1].rotation.x=.14+stroke*.045;
          a.rig.arms[1].rotation.z=-.32;
          a.rig.elbows[1].rotation.x=-1.15+Math.sin(t*1.15+.7)*.055;
          // The steadying hand: holds the ware, so it barely moves at all.
          a.rig.arms[0].rotation.x=-.45+Math.sin(t*.31)*.02;
          a.rig.arms[0].rotation.z=.41;
          a.rig.elbows[0].rotation.x=.03;
        }else if(a.role==='shopkeeper'){
          // Tending the shop counter. Solved the same way and re-measured: standing
          // upright with no lean at all, both hands rest on the talavera lip at
          // (65.420,1.111,-43.000) and (64.980,1.110,-43.002) - 0.6 mm and 1.7 mm
          // from target - 0.28 m clear of the four pots standing deeper at z=-43.40.
          // The counter is 1.04 m high with a lip to 1.10 m, and the shoulder is at
          // 1.27 m, so this is a genuine rest, not a hover. One hand lifts clear of
          // the lip on a slow envelope and returns; the head glances toward the
          // doorway, which lies at local +x for this -z-facing rig (rotation.y
          // positive turns the face that way).
          const reach=Math.max(0,Math.sin(t*.42));
          a.rig.torso.rotation.x=reach*.05;
          a.rig.torso.rotation.z=Math.sin(t*.3)*.03;
          a.rig.head.rotation.x=reach*.10;
          a.rig.head.rotation.y=Math.max(0,Math.sin(t*.25))*.35;
          // The hand that stays on the lip, holding the counter while the other works.
          a.rig.arms[0].rotation.x=-.94;a.rig.arms[0].rotation.z=0;a.rig.elbows[0].rotation.x=-.63;
          // The working hand: lifts 0.31 m clear of the counter as though raising a
          // wrapped parcel, then returns to the lip. Measured over the whole
          // interpolation: 0 samples inside any counter pot, lip or body box, and a
          // closest approach to the pots of 0.2743 m. (An earlier version raised
          // arm.x while bending elbow.x by nearly the same amount, and the two
          // rotations cancelled into a 37 mm shuffle - the lift is measured, not
          // assumed.) At full lift the hand is at (64.980,1.420,-42.877): above the
          // shoulder at 1.27 m, below the head at 1.55 m, 0.415 m clear of the head
          // and 0.23 m clear of the torso, so nothing intersects.
          a.rig.arms[1].rotation.x=-.95-reach*.35;a.rig.arms[1].rotation.z=0;
          a.rig.elbows[1].rotation.x=-.61-reach*.94;
        }else{
          // Painter, luthier and visitor: no single work surface to solve a contact
          // pose against, so they keep the general attentive sway.
          a.rig.torso.rotation.x=.12+Math.sin(t*.6)*.035;
          a.rig.head.rotation.y=Math.sin(t*.5)*.14;
          a.rig.arms[0].rotation.x=-.72+Math.sin(t)*.14;
          a.rig.arms[1].rotation.x=-.68+Math.cos(t)*.14;
        }
      }
    }
  };
}
