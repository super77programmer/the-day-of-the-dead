import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,ball,sign,candle,mesh} from './objects';
import {pomGeo} from './flora';
import {archWallGeo,archFrameGeo,archPanelGeo} from './architecture';
import type {createArchitectureKit} from './architecture';
import {batchStaticElevation} from './afterlife-architecture';
import {createSpiritNeighbor} from './spirit-neighbor';
import {granMercado,granMercadoFixtures,granMercadoPeople} from './afterlife-layout.mjs';

type Kit=ReturnType<typeof createArchitectureKit>;
type Rect=number[];
/** Positions of the ceiling lamps in the hall's local frame. Each hangs on a rod from a roof beam (beams run at x = 0, ±3, ±6, ±9). */
export const granMercadoLamps:[number,number][]=[[0,5.2],[0,-4.6],[-6,3.5],[6,3.5],[-6,-3.4],[6,-2.6],[-9,-6],[9,-5.2]];

/**
 * Gran Mercado de las Ofrendas: a market hall at the head of the avenue, not another 8 m pavilion.
 * Local frame: +z is the facade (the group is turned to face south), the floor is y 0.
 * Zones: flowers (front west), keepsakes (front east), bakery and candles (middle), checkout with a
 * queue (centre east), portraits and printing (back west), offering preparation (back east).
 * Every solid fixture is drawn from granMercadoFixtures, so what is seen is what blocks.
 */
export function createGranMercado(root:T.Object3D,p:Palette,kit:Kit,paving:T.Material){
 const {halfWidth:W,halfDepth:D,door,forecourt,wallHeight:H}=granMercado,F=granMercadoFixtures;
 const g=new T.Group();g.name='Gran Mercado de las Ofrendas · market hall';g.position.set(granMercado.x,82,granMercado.z);g.rotation.y=Math.PI;root.add(g);
 const wall=kit.plaster('#e87f3a'),lining=kit.plaster('#f7e6c6'),ceiling=kit.plaster('#efe2cf');
 const mid=(r:Rect)=>({x:(r[0]+r[1])/2,z:(r[2]+r[3])/2,w:r[1]-r[0],d:r[3]-r[2]});
 const ico=new T.IcosahedronGeometry(1,1),lowBall=(m:T.Material,x:number,y:number,z:number,sx:number,sy=sx,sz=sx)=>mesh(g,ico,m,x,y,z,sx,sy,sz);
 const pom=(x:number,y:number,z:number,i:number,s=.15)=>mesh(g,pomGeo,i%6===0?p.pink:i%2?p.yellow:p.orange,x,y,z,s,s,s);

 // ── Platform: the hall stands on its own paved slab on a stone foundation, flush with the avenue. ──
 box(g,paving,0,-.115,(D+forecourt-D-.7)/2,W*2+2,.26,D*2+forecourt+.7);
 box(g,kit.stone,0,-1.0,(forecourt-.7)/2,W*2+1.4,1.52,D*2+forecourt+.1);box(g,kit.stone,0,-2.3,(forecourt-.7)/2,W*2-1.2,1.1,D*2+forecourt-2.4);
 box(g,p.floor,0,.03,0,W*2-.4,.04,D*2-.4);
 // A tiled centre aisle from the door to the back wall.
 box(g,p.teal,0,.052,0,.5,.012,D*2-.6);for(const x of [-1.9,1.9])box(g,p.ochre,x,.052,0,.12,.012,D*2-.6);

 // ── Shell ──
 box(g,wall,0,H/2,-D,W*2+.4,H,.4);for(const x of [-W,W])box(g,wall,x,H/2,0,.4,H,D*2);
 mesh(g,archWallGeo(door*2+2,H,door*2,5.2,.4),wall,0,0,D-.2);mesh(g,archFrameGeo(door*2,5.2,.3,.16),kit.stone,0,0,D+.2);
 for(const side of [-1,1]){
  const cx=side*(door+1+(W-door-1)/2),width=W-door-1+.2;
  mesh(g,archWallGeo(width,H,3.6,4.1,.4),wall,cx,0,D-.2);mesh(g,archFrameGeo(3.6,4.1,.22,.14),kit.stone,cx,0,D+.2);
  // Shop window: a stone sill, glowing glass and a display of marigolds behind it.
  box(g,kit.stone,cx,.5,D,3.6,1,.44);mesh(g,archPanelGeo(3.6,4.1),kit.glass,cx,0,D-.05);
  for(const bar of [-.6,.6])box(g,kit.iron,cx+bar,2.2,D+.02,.05,3.2,.05);box(g,kit.iron,cx,2.3,D+.02,3.5,.05,.05);
  // Striped awning over the window, carried on two iron arms let into the wall.
  for(let i=0;i<8;i++){const strip=box(g,i%2?p.cream:p.rose,cx-1.925+i*.55,4.82,D+.92,.55,.05,1.56);strip.rotation.x=.4;}
  for(const arm of [-2.1,2.1]){box(g,kit.iron,cx+arm,4.5,D+.9,.05,.05,1.5);const stay=box(g,kit.iron,cx+arm,4.82,D+.92,.04,.04,1.6);stay.rotation.x=.4;}
  // Corner pilaster and a wall lantern on a bracket.
  kit.column(g,side*(W+.05),0,D+.3,H,.3);kit.column(g,side*(door+.55),0,D+.3,H,.26);
  box(g,kit.iron,side*(door+1.35),4.75,D+.5,.05,.05,.6);box(g,kit.iron,side*(door+1.35),4.58,D+.78,.025,.34,.025);kit.lantern(g,side*(door+1.35),4.0,D+.78,.26);
  // Forecourt end parapet with a lamp post on it.
  box(g,kit.stone,side*W,.5,D+forecourt/2,.4,1,forecourt);box(g,kit.stone,side*W,1.06,D+forecourt/2,.52,.12,forecourt+.1);
  box(g,kit.stone,side*W,1.5,D+forecourt-.3,.3,.8,.3);kit.lantern(g,side*W,2.2,D+forecourt-.3,.24);
 }
 // Plinth, cornice, parapet and coping all round.
 box(g,kit.stone,0,.5,-D-.22,W*2+.5,1,.06);for(const x of [-W-.22,W+.22])box(g,kit.stone,x,.5,0,.06,1,D*2+.4);
 box(g,kit.stone,0,H+.1,0,W*2+.9,.22,D*2+.9);
 for(const z of [-D,D])box(g,wall,0,H+.65,z,W*2+.4,.9,.4);for(const x of [-W,W])box(g,wall,x,H+.65,0,.4,.9,D*2);
 for(const z of [-D,D])box(g,kit.stone,0,H+1.14,z,W*2+.6,.1,.56);for(const x of [-W,W])box(g,kit.stone,x,H+1.14,0,.56,.1,D*2+.6);
 // Espadaña over the entrance carrying the name of the hall, with a gilded sun.
 box(g,wall,0,H+2.1,D,10,2.1,.4);box(g,kit.stone,0,H+3.2,D,10.3,.12,.56);box(g,wall,0,H+3.85,D,5.6,1.2,.4);box(g,kit.stone,0,H+4.5,D,5.9,.12,.56);
 for(const x of [-4.6,4.6]){box(g,kit.stone,x,H+3.6,D,.5,.7,.5);lowBall(p.gold,x,H+4.1,D,.2);}
 sign(g,'Gran Mercado de las Ofrendas',0,H+2.1,D+.22,8.6,1.3);
 lowBall(p.gold,0,H+3.85,D+.22,.42,.42,.06);for(let i=0;i<12;i++){const a=i/12*Math.PI*2,ray=box(g,p.gold,Math.cos(a)*.6,H+3.85+Math.sin(a)*.6,D+.22,.26,.05,.04);ray.rotation.z=a;}
 for(let i=0;i<=44;i++){const a=i/44*Math.PI;pom(Math.cos(a)*(door+.2),2.2+Math.sin(a)*(door+.2),D+.36,i,.17);}
 for(const side of [-1,1])for(let i=0;i<8;i++)pom(side*(door+.2),.25+i*.27,D+.36,i,.17);
 // Roof: flat deck with a raised clerestory lantern, lit from inside, under a tiled roof.
 box(g,ceiling,0,H-.1,0,W*2-.2,.2,D*2-.2);for(let x=-9;x<=9;x+=3)box(g,kit.wood,x,H-.33,0,.24,.26,D*2-.5);
 box(g,wall,0,H+1.1,0,11,2.0,7.6);for(const z of [-3.82,3.82])for(let i=-2;i<=2;i++)box(g,kit.glass,i*2,H+1.25,z,1.3,1.1,.04);
 for(const x of [-5.52,5.52])for(let i=-1;i<=1;i++)box(g,kit.glass,x,H+1.25,i*2.2,.04,1.1,1.3);
 box(g,kit.roof,0,H+2.2,0,11.8,.2,8.4);kit.eaveRing(g,0,H+2.18,0,11.6,8.2);

 // ── Interior finishes ──
 box(g,lining,0,H/2,-D+.23,W*2-.4,H,.06);for(const x of [-W+.23,W-.23])box(g,lining,x,H/2,0,.06,H,D*2-.4);
 box(g,p.teal,0,.62,-D+.27,W*2-.5,1.2,.03);box(g,p.ochre,0,1.26,-D+.275,W*2-.5,.1,.04);
 for(const x of [-W+.27,W-.27]){box(g,p.teal,x,.62,0,.03,1.2,D*2-.5);box(g,p.ochre,x,1.26,0,.04,.1,D*2-.5);}

 // ── Practical lighting: pendant lamps on rods from the roof beams, lit by the realm's one budgeted local light (see `lamp`). ──
 for(const [x,z] of granMercadoLamps){box(g,kit.iron,x,(H-.46+4.72)/2,z,.04,H-.46-4.72,.04);kit.lantern(g,x,4.3,z,.3);
  // Enamel shade over the lamp so it reads as a work light, not a candle.
  cylinder(g,p.teal,x,4.74,z,.52,.06);}
 // Iron wheel chandelier on a rod under the centre beam.
 box(g,kit.iron,0,(H-.46+4.9)/2,.4,.06,H-.46-4.9,.06);for(let i=0;i<3;i++){const arm=box(g,kit.iron,0,4.88,.4,3,.05,.05);arm.rotation.y=i*Math.PI/3;}
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=Math.cos(a)*1.5,z=.4+Math.sin(a)*1.5;box(g,kit.iron,x,4.74,z,.025,.26,.025);kit.lantern(g,x,4.3,z,.22);}

 // ── Display tables shared by flowers and keepsakes: a skirted base with a raised back tier. ──
 const table=(r:Rect,skirt:T.Material)=>{const m=mid(r);box(g,skirt,m.x,.4,m.z,m.w-.06,.8,m.d-.06);box(g,p.woodLight,m.x,.84,m.z,m.w,.08,m.d);return m;};
 for(const [r,skirt] of [[F.flowerFront,p.rose],[F.flowerBack,p.teal]] as [Rect,T.Material][]){const m=table(r,skirt);
  for(let i=0;i<7;i++){const x=m.x-m.w/2+.45+i*(m.w-.9)/6;cylinder(g,i%2?p.teal:p.ochre,x,1.04,m.z,.17,.32);for(let k=0;k<5;k++)pom(x+(k?Math.cos(k*1.57)*.13:0),k?1.3:1.42,m.z+(k?Math.sin(k*1.57)*.13:0),k+i+(skirt===p.teal?1:0),.16);}}
 for(const [r,skirt] of [[F.keepsakeFront,p.purple],[F.keepsakeBack,p.ochre]] as [Rect,T.Material][]){const m=table(r,skirt);box(g,p.woodLight,m.x,1.06,m.z-m.d*.2,m.w-.2,.36,m.d*.4);
  for(let i=0;i<9;i++){const x=m.x-m.w/2+.4+i*(m.w-.8)/8;
   // Sugar skulls on the upper tier, folded papel picado and small candles in front.
   lowBall(p.cream,x,1.36,m.z-m.d*.2,.12,.13,.12);lowBall(i%2?p.pink:p.teal,x,1.47,m.z-m.d*.2,.05,.03,.05);
   if(i%3===2)candle(g,p,x,.88,m.z+m.d*.24,.24);else box(g,[p.pink,p.paperTeal,p.yellow,p.purple][i%4],x,.93,m.z+m.d*.24,.34,.1,.24);}}
 // Wall shelving on both side walls: uprights, four shelves, rows of jars, textiles and boxed candles.
 for(const r of [F.shelvesWest,F.shelvesEast]){const m=mid(r),goods=[p.ochre,p.teal,p.rose,p.cream,p.purple,p.orange];
  for(let z=r[2];z<=r[3]+.01;z+=(r[3]-r[2])/4)box(g,kit.wood,m.x,1.5,z,m.w,3,.08);
  for(let level=0;level<4;level++){const y=.45+level*.75;box(g,kit.wood,m.x,y,m.z,m.w,.06,m.d);
   for(let i=0;i<16;i++){const z=r[2]+.35+i*(m.d-.7)/15,tall=.26+((i*7+level*3)%4)*.07;box(g,goods[(i+level*2)%6],m.x,y+.03+tall/2,z,.34,tall,.36);}}}
 // Bakery island: pan de muerto on stepped boards under a hanging sign.
 {const m=table(F.bakery,p.cream);box(g,p.woodLight,m.x,1.0,m.z,m.w-.8,.24,m.d-.6);
  for(let i=0;i<8;i++){const x=m.x-m.w/2+.35+i*(m.w-.7)/7,z=m.z+(i%2?.42:-.42);lowBall(p.ochre,x,.96,z,.2,.11,.2);lowBall(p.cream,x,1.05,z,.06,.04,.06);}
  for(let i=0;i<4;i++){const x=m.x-.9+i*.6;lowBall(p.woodLight,x,1.2,m.z,.22,.12,.22);lowBall(p.cream,x,1.3,m.z,.07,.04,.07);}
  for(const x of [-1,1])box(g,kit.iron,m.x+x,(H-.2+3.72)/2,m.z,.03,H-.2-3.72,.03);sign(g,'Pan de Muerto',m.x,3.5,m.z,2.4,.44);}
 // Candle table.
 {const m=table(F.candles,p.dark);for(let i=0;i<14;i++){const a=i*2.4,r=.18+(i%3)*.2;candle(g,p,m.x+Math.cos(a)*r,.88,m.z+Math.sin(a)*r,.2+(i%4)*.09);}}

 // ── Checkout: counter, till, a hanging "Caja" sign and a railed queue lane. ──
 {const r=F.checkout,cz=(r[2]+r[3])/2,d=r[3]-r[2];box(g,kit.wood,r[0]+.4,.5,cz,.8,1,d);box(g,p.cream,r[0]+.4,1.03,cz,.9,.06,d+.06);
  box(g,p.teal,r[0]-.005,.5,cz,.02,.8,d-.2);
  box(g,p.dark,r[0]+.5,1.2,cz-.5,.34,.28,.4);box(g,p.window,r[0]+.33,1.3,cz-.5,.02,.2,.3);box(g,p.dark,r[0]+.3,1.1,cz+.2,.12,.08,.2);
  // A wrapped offering waiting on the counter.
  box(g,p.rose,r[0]+.4,1.2,cz+.7,.36,.28,.36);box(g,p.gold,r[0]+.4,1.2,cz+.7,.38,.06,.38);
  for(const z of [-.7,.7])box(g,kit.iron,r[0]+.6,(H-.2+3.72)/2,cz+z,.03,H-.2-3.72,.03);sign(g,'Caja',r[0]+.6,3.5,cz,1.8,.44,-Math.PI/2);
  const rail=F.queueRail;for(const z of [rail[2]+.1,(rail[2]+rail[3])/2,rail[3]-.1]){cylinder(g,p.gold,.95,.5,z,.045,1);cylinder(g,p.gold,.95,.03,z,.16,.05);}
  box(g,p.rose,.95,.93,(rail[2]+rail[3])/2,.045,.045,rail[3]-rail[2]-.2);}

 // ── Portraits and printing: counter with printer and screen, a camera on a tripod, framed portraits. ──
 {const r=F.printStudio,cx=(r[0]+r[1])/2,w=r[1]-r[0],front=r[3]-.35;
  box(g,kit.wood,cx,.5,front,w,1,.7);box(g,p.cream,cx,1.03,front,w+.06,.06,.76);box(g,p.purple,cx,.5,r[3]+.005,w-.2,.8,.02);
  // Printer with a print coming out, a stack of finished prints, and a preview screen.
  box(g,p.cream,cx-1.6,1.26,front,.9,.4,.56);box(g,p.dark,cx-1.6,1.3,front+.285,.7,.1,.02);box(g,p.cream,cx-1.6,1.1,front+.42,.5,.012,.36);
  box(g,p.cream,cx-.5,1.09,front,.4,.06,.3);box(g,p.dark,cx+.9,1.36,front-.1,.74,.5,.05);box(g,p.window,cx+.9,1.36,front-.07,.66,.42,.02);box(g,p.dark,cx+.9,1.09,front-.1,.3,.05,.2);
  for(const leg of [0,1,2]){const a=leg*2.094,stick=box(g,p.dark,cx+2.2+Math.cos(a)*.22,.62,-6.3+Math.sin(a)*.22,.035,1.3,.035);stick.rotation.z=-Math.cos(a)*.32;stick.rotation.x=Math.sin(a)*.32;}
  box(g,p.dark,cx+2.2,1.36,-6.3,.26,.2,.2);cylinder(g,p.dark,cx+2.2,1.36,-6.16,.07,.1).rotation.x=Math.PI/2;
  // Two rows of framed portraits on the back wall.
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){const x=r[0]+.55+i*(w-1.1)/5,y=2.35+row*1.15,z=-D+.3;
   box(g,kit.wood,x,y,z,.72,.92,.06);box(g,p.gold,x,y,z+.035,.62,.82,.02);box(g,[p.teal,p.rose,p.purple,p.ochre][(i+row)%4],x,y,z+.05,.54,.74,.012);
   lowBall(p.cream,x,y+.1,z+.07,.13,.15,.03);box(g,p.cream,x,y-.2,z+.065,.3,.2,.02);}
  sign(g,'Retratos e Impresión',cx,4.75,-D+.3,4.6,.56);}

 // ── Offering preparation: a stepped altar against the back wall and a work table in front of it. ──
 {const r=F.altar,cx=(r[0]+r[1])/2,w=r[1]-r[0];
  box(g,p.cream,cx,.4,-7.1,w,.8,1.4);box(g,p.rose,cx,1.05,-7.35,w-.3,.5,.9);box(g,p.cream,cx,1.55,-7.55,w-.6,.5,.5);
  for(let i=0;i<7;i++){const x=cx-w/2+.5+i*(w-1)/6;candle(g,p,x,.82,-6.62,.3);if(i%2===0)candle(g,p,x,1.32,-7.05,.26);else{lowBall(p.ochre,x,1.38,-7.05,.17,.1,.17);}
   if(i>0&&i<6){box(g,kit.wood,x,2.08,-7.6,.4,.5,.05);box(g,[p.teal,p.purple,p.ochre][i%3],x,2.08,-7.57,.3,.4,.012);lowBall(p.cream,x,2.12,-7.555,.08,.09,.02);}}
  for(let i=0;i<=30;i++){const a=i/30*Math.PI;pom(cx+Math.cos(a)*(w/2-.2),1.2+Math.sin(a)*2.5,-D+.34,i,.16);}
  sign(g,'Preparación de Ofrendas',cx,4.75,-D+.3,5,.56);
  const m=table(F.prepTable,p.teal);
  for(let i=0;i<5;i++){const x=m.x-m.w/2+.5+i*(m.w-1)/4;
   if(i%2===0){cylinder(g,p.woodLight,x,.96,m.z,.24,.16);for(let k=0;k<5;k++)pom(x+Math.cos(k*1.3)*.12,1.07,m.z+Math.sin(k*1.3)*.12,k,.11);}
   else{box(g,[p.pink,p.paperTeal][i%4>>1],x,1.02,m.z,.4,.28,.34);box(g,p.gold,x,1.02,m.z,.06,.3,.36);box(g,p.gold,x,1.02,m.z,.42,.3,.06);}}}

 // ── People: staff at their stations, a queue at the till, shoppers at the displays. ──
 const articulated=new Set<T.Object3D>(),people=granMercadoPeople.map(([x,z,yaw,role],i)=>{
  const rig=createSpiritNeighbor(p,[p.teal,p.rose,p.ochre,p.purple,p.paperTeal][i%5],i+11),figure=rig.group;
  figure.name='Gran Mercado · '+role;figure.position.set(x as number,.055,z as number);figure.rotation.y=yaw as number;g.add(figure);
  const reach=role==='cashier'||role==='preparer'||role==='printer'?[-.85,-.75]:role==='queue'?[-.35,-1.15]:role==='browser'?[-.7,-.5]:[-.5,-.6];
  rig.arms.forEach((arm,k)=>{arm.rotation.x=reach[0]+(k?.12:0);rig.elbows[k].rotation.x=reach[1];});
  if(role==='queue'||role==='browser'){
   // A shopping basket with something in it, held in front in both hands.
   const basket=new T.Group();basket.position.set(0,.98,.36);rig.torso.add(basket);
   box(basket,p.woodLight,0,0,0,.36,.2,.24);box(basket,p.wood,0,.11,0,.38,.03,.26);ball(basket,i%2?p.orange:p.pink,-.07,.15,0,.09);ball(basket,p.cream,.08,.14,0,.07);
  }
  figure.traverse(o=>{o.userData.npcPart=true;});
  // Only the working arm of the three staff stays articulated; everyone else is part of the static batch.
  if(role==='cashier'||role==='preparer'||role==='printer')articulated.add(rig.arms[1]);
  return {rig,role:role as string,reach,phase:i*1.7};
 });
 batchStaticElevation(g,articulated);
 g.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const centre=new T.Vector3(granMercado.x,84,granMercado.z);
 // World position of the chandelier. The World of the Dead is budgeted for a single PointLight, so the hall
 // does not add one: world-of-the-dead.ts carries that light here while the visitor is at or inside the hall.
 const lamp=new T.Vector3(granMercado.x,82+4.5,granMercado.z-.4);
 return {group:g,centre,lamp,radius:22,
  /** 0 away from the hall, 1 from the forecourt inwards: how much of the shared light the hall takes. */
  lightShare(camera:T.Vector3){return T.MathUtils.clamp((21-Math.hypot(camera.x-centre.x,camera.z-centre.z))/6,0,1);},
  update(time:number,motion:boolean,camera:T.Vector3){
   const distance=Math.hypot(camera.x-centre.x,camera.z-centre.z);
   if(motion&&g.visible&&distance<40)for(const {rig,role,reach,phase} of people){if(role!=='cashier'&&role!=='preparer'&&role!=='printer')continue;
    const beat=time*(role==='cashier'?1.9:1.2)+phase;rig.arms[1].rotation.x=reach[0]+.12+Math.sin(beat)*.16;rig.elbows[1].rotation.x=reach[1]+Math.cos(beat)*.14;}
  }};
}
