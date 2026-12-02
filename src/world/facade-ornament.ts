import * as T from 'three';
import {InstancedProps,propPiece,propTemplate} from './prop-instancing';

/**
 * Per-district facade ornament for the detail lane.
 *
 * Three families of static, instanced detail:
 *   bays        - balconies with real iron railings, corbels and brackets
 *   dressing    - hanging banners, flower-box garlands, lantern brackets
 *   ofrendas    - window altars: sill ofrenda trays, papel picado, portrait, marigolds,
 *                 candles and a dish of fruit, set into a facade niche
 *   posters     - printed wall notices and printed civic plaques
 *
 * All of it is baked into instanced vertex-coloured geometry; none of it moves.
 */

const BOX=new T.BoxGeometry(1,1,1);
const OCTA=new T.OctahedronGeometry(1,0);
const cyl=(top:number,bottom:number,sides=8)=>new T.CylinderGeometry(top,bottom,1,sides);
const torus=(tube:number,radial=4,tubular=12)=>new T.TorusGeometry(1,tube,radial,tubular);

const IRON='#2a2d33',LIMESTONE='#cdbfa6',CREAM='#f3e6cd';
const PAPER=['#e83c78','#46b5a4','#f29821','#813f8b'];
const MARIGOLD=['#f29821','#ffc852'];

export const ORNAMENT={
  balcony:'ornament balcony',
  balconyFull:'ornament balcony with garland',
  banner:'ornament hanging banner',
  windowAltar:'ornament window altar',
  poster:'ornament wall poster',
  plaque:'ornament civic plaque',
  lanternBracket:'ornament lantern bracket',
  cornerShrine:'ornament corner shrine',
};

/**
 * A balcony in facade-local space: +z is out of the wall, y=0 is the balcony floor.
 * Widths are real; the railing is a top rail, a bottom rail and turned spindles on a
 * limestone slab carried by two corbels. This is the same silhouette as the town
 * builder's balcony, rebuilt as a low-poly instanced template.
 */
function balconyParts(width:number,withGarland:boolean){
  const parts:T.BufferGeometry[]=[];
  const half=width/2;
  parts.push(propPiece(BOX,LIMESTONE,0,-.045,0.30,width+.16,.09,.60));
  parts.push(propPiece(BOX,IRON,0,-.012,0.30,width+.14,.02,.60));
  for(const side of [-1,1])parts.push(propPiece(BOX,IRON,side*(half+.02),.34,.28,.045,.045,.56));
  for(const side of [-1,1])parts.push(propPiece(BOX,LIMESTONE,side*half*.72,-.30,.10,.10,.20,.34));
  parts.push(propPiece(BOX,IRON,0,.66,.55,width+.02,.045,.045));
  parts.push(propPiece(BOX,IRON,0,.06,.55,width+.02,.030,.030));
  const spindles=Math.max(5,Math.round(width/.16));
  for(let i=0;i<spindles;i++){
    const x=-half+((i+.5)/spindles)*width;
    parts.push(propPiece(BOX,IRON,x,.36,.55,.017,.62,.017));
    if(i%2===0)parts.push(propPiece(OCTA,IRON,x,.36,.55,.030,.030,.014));
  }
  // Side returns keep the balcony reading as a box, not a shelf.
  for(const side of [-1,1]){
    parts.push(propPiece(BOX,IRON,side*half,.36,.30,.017,.62,.50));
    parts.push(propPiece(BOX,IRON,side*half,.66,.30,.045,.045,.50));
  }
  if(withGarland){
    // A swag of cempasúchil along the outer rail, the town's balcony signature.
    const blooms=Math.max(5,Math.round(width/.24));
    for(let i=0;i<blooms;i++){
      const t=i/(blooms-1),x=-half*.94+t*(width*.94);
      const y=.66-Math.sin(t*Math.PI)*.20;
      parts.push(propPiece(OCTA,MARIGOLD[i%2],x,y,.58,.052,.044,.052));
      if(i%2===0)parts.push(propPiece(OCTA,'#7f9a55',x,y+.055,.57,.030,.022,.030));
    }
    // Terracotta flower trough tucked inside the rail.
    parts.push(propPiece(BOX,'#a34e34',0,.16,.44,width*.86,.13,.17));
    for(let i=0;i<Math.max(4,Math.round(width/.20));i++){
      const x=-half*.78+((i+.5)/Math.max(4,Math.round(width/.20)))*width*.78;
      parts.push(propPiece(OCTA,i%3===0?'#e83c78':MARIGOLD[i%2],x,.27,.44,.046,.040,.046));
    }
  }
  return parts;
}

let ready=false;
export function prepareOrnaments(){
  if(ready)return;ready=true;

  propTemplate(ORNAMENT.balcony,()=>balconyParts(1.55,false));
  propTemplate(ORNAMENT.balconyFull,()=>balconyParts(1.95,true));

  // A tall merchant banner: cloth, gold fringe, two marigolds and a bold emblem band.
  propTemplate(ORNAMENT.banner,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(cyl(.035,.035,6),IRON,0,.86,0,.014,.26,.014));
    parts.push(propPiece(BOX,'#d8a94e',0,.68,0,.30,.020,.026));
    parts.push(propPiece(BOX,'#a8344e',0,.34,.006,.26,.62,.010));
    parts.push(propPiece(BOX,'#6d1f33',0,.34,.012,.26,.070,.006));
    parts.push(propPiece(BOX,PAPER[0],0,.56,.013,.20,.016,.005));
    parts.push(propPiece(BOX,PAPER[1],0,.46,.013,.20,.016,.005));
    parts.push(propPiece(BOX,'#d8a94e',0,.645,.013,.22,.022,.005));
    // Fringed hem, each tassel a wedge.
    for(let i=0;i<7;i++)parts.push(propPiece(OCTA,'#d8a94e',-.12+i*.04,.020,.008,.014,.026,.008));
    for(const side of [-1,1])parts.push(propPiece(OCTA,MARIGOLD[0],side*.13,.30,.012,.038,.034,.012));
    parts.push(propPiece(OCTA,PAPER[2],0,.30,.014,.032,.030,.010));
    return parts;
  });

  // Window altar: a facade niche with a sill shelf, papel picado arch, portrait,
  // two tiers of marigolds, candles and a dish of fruit. Origin sits at the sill.
  propTemplate(ORNAMENT.windowAltar,()=>{
    const parts:T.BufferGeometry[]=[];
    // Recessed niche and frame.
    parts.push(propPiece(BOX,'#3a2a24',0,.28,-.045,.78,.56,.045));
    parts.push(propPiece(BOX,LIMESTONE,0,.55,.010,.84,.075,.075));
    for(const side of [-1,1])parts.push(propPiece(BOX,LIMESTONE,side*.40,.28,.006,.065,.56,.06));
    parts.push(propPiece(BOX,LIMESTONE,0,.00,.055,.86,.055,.11));
    // Papel picado arch across the top of the niche.
    for(let i=0;i<7;i++){
      const t=i/6,x=-.32+t*.64,y=.505-Math.sin(t*Math.PI)*.075;
      parts.push(propPiece(BOX,PAPER[i%4],x,y,.012,.085,.075,.006));
    }
    // Two step tiers carrying the ofrenda.
    parts.push(propPiece(BOX,'#8a5a34',0,.045,.055,.56,.090,.20));
    parts.push(propPiece(BOX,'#a8713f',0,.135,.055,.38,.090,.18));
    // Framed portrait of an invented ancestor.
    parts.push(propPiece(BOX,'#d8a94e',0,.270,-.020,.20,.24,.014));
    parts.push(propPiece(BOX,'#f0e2c4',0,.270,-.012,.166,.205,.010));
    parts.push(propPiece(BOX,'#6f5a4c',0,.285,-.006,.110,.130,.006));
    parts.push(propPiece(OCTA,'#c9a88c',0,.320,-.002,.036,.042,.006));
    parts.push(propPiece(BOX,'#7d6455',0,.240,-.002,.088,.058,.006));
    // Marigold garland across both tiers, then candles, then the fruit dish.
    for(let i=0;i<8;i++){
      const t=i/7,x=-.235+t*.47;
      parts.push(propPiece(OCTA,MARIGOLD[i%2],x,.095+Math.sin(t*Math.PI)*.022,.145,.030,.026,.030));
    }
    for(const [x,y] of [[-.215,.135],[-.155,.135],[.155,.135],[.215,.135]])parts.push(propPiece(cyl(1,1,6),'#f7ecd2',x,y+.028,.145,.014,.056,.014));
    for(const x of [-.13,0,.13])parts.push(propPiece(cyl(1,1,6),'#efd9a4',x,.190,.120,.012,.044,.012));
    for(const x of [-.215,-.155,.155,.215])parts.push(propPiece(new T.ConeGeometry(1,1,5),'#ffd98a',x,.162,.145,.009,.020,.009));
    parts.push(propPiece(cyl(1,.7,10),'#b3502f',0,.180,.010,.062,.034,.062));
    for(const [x,z] of [[-.022,.006],[.022,-.004],[0,.020]])parts.push(propPiece(OCTA,'#f3a02c',x,.200,z,.024,.022,.024));
    return parts;
  });

  // Printed wall poster: dark card, cream field, coloured heading and an emblem.
  propTemplate(ORNAMENT.poster,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#2a1b24',0,.30,.004,.44,.60,.008));
    parts.push(propPiece(BOX,'#f5e6c8',0,.30,.010,.40,.55,.005));
    parts.push(propPiece(BOX,PAPER[0],0,.535,.014,.34,.070,.004));
    for(let i=0;i<4;i++)parts.push(propPiece(BOX,'#6b5a4a',0,.445-i*.055,.014,.30,.014,.004));
    parts.push(propPiece(OCTA,PAPER[1],-.10,.155,.014,.062,.056,.005));
    parts.push(propPiece(OCTA,PAPER[3],0,.155,.014,.062,.056,.005));
    parts.push(propPiece(OCTA,PAPER[2],.10,.155,.014,.062,.056,.005));
    parts.push(propPiece(BOX,'#2a1b24',0,.062,.014,.24,.014,.004));
    return parts;
  });

  // Civic plaque: engraved limestone tablet with a pair of brass studs.
  propTemplate(ORNAMENT.plaque,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,LIMESTONE,0,.28,.004,.62,.52,.020));
    parts.push(propPiece(BOX,'#b9a98c',0,.28,.016,.56,.46,.006));
    parts.push(propPiece(BOX,'#7d6f58',0,.44,.020,.42,.026,.004));
    for(let i=0;i<3;i++)parts.push(propPiece(BOX,'#7d6f58',0,.355-i*.055,.020,.36,.014,.004));
    for(const side of [-1,1])parts.push(propPiece(OCTA,'#d8a94e',side*.26,.05,.020,.026,.026,.012));
    return parts;
  });

  // Iron bracket for a hanging lantern, forged in one piece.
  propTemplate(ORNAMENT.lanternBracket,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,IRON,0,.16,.02,.055,.34,.02));
    parts.push(propPiece(BOX,IRON,0,.32,.14,.04,.04,.26));
    parts.push(propPiece(BOX,IRON,0,.12,.20,.035,.035,.15));
    parts.push(propPiece(cyl(1,1,6),IRON,0,.30,.26,.026,.062,.026));
    parts.push(propPiece(torus(.10,4,8),IRON,0,.26,.26,.024,1,.024,Math.PI/2));
    for(const side of [-1,1])parts.push(propPiece(BOX,IRON,side*.03,.05,.01,.018,.10,.018));
    return parts;
  });

  // A street-corner shrine cluster: cross, arch, candles and marigolds.
  propTemplate(ORNAMENT.cornerShrine,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#8a5a34',0,.055,0,.60,.11,.34));
    parts.push(propPiece(torus(.075,4,10),CREAM,0,.11,0,.30,1,1,Math.PI/2));
    parts.push(propPiece(BOX,LIMESTONE,0,.19,-.07,.42,.26,.08));
    parts.push(propPiece(BOX,'#3a2a24',0,.19,-.028,.30,.18,.02));
    parts.push(propPiece(BOX,'#6f5a4c',0,.185,-.018,.20,.12,.01));
    for(let i=0;i<5;i++)parts.push(propPiece(OCTA,MARIGOLD[i%2],-.24+i*.12,.135,.08,.040,.034,.040));
    for(const x of [-.22,-.06,.10,.24]){
      parts.push(propPiece(cyl(1,1,6),'#f7ecd2',x,.11,.10,.016,.070,.016));
      parts.push(propPiece(new T.ConeGeometry(1,1,5),'#ffd98a',x,.152,.10,.010,.024,.010));
    }
    parts.push(propPiece(BOX,'#d8a94e',0,.44,-.03,.030,.30,.030));
    parts.push(propPiece(BOX,'#d8a94e',0,.50,-.03,.18,.030,.030));
    return parts;
  });
}

prepareOrnaments();

export type FacadeBay={parent:T.Object3D;x:number;y:number;z:number;ry:number;width?:number};

/** Places a balcony facing out of a facade whose local +z is outward. */
export function placeBalcony(props:InstancedProps,bay:FacadeBay,garland=false){
  props.addOn(bay.parent,garland?ORNAMENT.balconyFull:ORNAMENT.balcony,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
export function placeBanner(props:InstancedProps,bay:FacadeBay){
  props.addOn(bay.parent,ORNAMENT.banner,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
export function placeWindowAltar(props:InstancedProps,bay:FacadeBay){
  props.addOn(bay.parent,ORNAMENT.windowAltar,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
export function placePoster(props:InstancedProps,bay:FacadeBay){
  props.addOn(bay.parent,ORNAMENT.poster,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
export function placePlaque(props:InstancedProps,bay:FacadeBay){
  props.addOn(bay.parent,ORNAMENT.plaque,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
export function placeLanternBracket(props:InstancedProps,bay:FacadeBay){
  props.addOn(bay.parent,ORNAMENT.lanternBracket,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});
}
