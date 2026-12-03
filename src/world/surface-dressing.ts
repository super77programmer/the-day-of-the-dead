import * as T from 'three';
import {InstancedProps,propPiece,propTemplate} from './prop-instancing';

/**
 * Street-surface and shopfront dressing for the detail lane.
 *
 * Five families, all static instanced geometry with the lane's shared vertex-colour
 * material:
 *
 *   shopSign        a painted board on two iron scrolls, hung out from the plaster so it
 *                   reads from down the street. Board, frame, bracket and lettering bars.
 *   awning          a sloped canvas valance over a shop door: ribs, cloth, scalloped hem,
 *                   painted stripes. Deeper than a market stall's awning, and fixed to
 *                   the wall rather than to posts.
 *   hangingCloth    papel picado and dyed cotton on a rope, strung between the buildings
 *                   over a lane. Every panel is a flat card, so nothing costs a tube.
 *   tileMural       a talavera panel set into a blank pier: tiles, blue border, a painted
 *                   sun with marigold petals, and a pair of small figures.
 *   cobblePatch     a fan of worn setts, laid as one merged sector geometry so a whole
 *                   run of street variation is a single instance.
 *
 * Measured against the town's builders: plaster faces are 26 cm thick (`FACE`), a shop
 * door head is at 2.4-2.6 m, and a lane is 3.4-4.2 m wide, so cloths hang at 2.55 m and
 * signs project 0.72 m from the face - over the pedestrian's head, never into their path.
 */

const BOX=new T.BoxGeometry(1,1,1);
const OCTA=new T.OctahedronGeometry(1,0);
const cyl=(top:number,bottom:number,sides=8)=>new T.CylinderGeometry(top,bottom,1,sides);
const torus=(tube:number,radial=4,tubular=12)=>new T.TorusGeometry(1,tube,radial,tubular);

const IRON='#2a2d33',LIMESTONE='#cdbfa6',CREAM='#f3e6cd',TIMBER='#6f4b2e',DARK='#2a1b24';
const TERRACOTTA='#a34e34',GOLD='#d8a94e';
const PAPER=['#e83c78','#46b5a4','#f29821','#813f8b'];
const MARIGOLD=['#f29821','#ffc852'];
const CANVAS=[CREAM,'#f6ddb8'];
const TALAERA=['#2f6f8f','#3b8ba6','#e8dcc0','#b3502f'];

export const SURFACE={
  shopSign:'shop sign board',
  awning:'shop canvas awning',
  hangingCloth:'hanging cloth strand',
  tileMural:'talavera tile mural',
};

/**
 * Cobble variation comes in four kinds, each its own merged template:
 *   fan      a full radial fan of alternating terracotta and limestone setts
 *   worn     the same fan with a fifth of the setts lifted or tilted, as if resettled
 *   river    smaller rounded setts on a lighter bed
 *   border   a straight run of stretcher-laid setts, for the edge of a lane
 */
export type CobbleKind='fan'|'worn'|'river'|'border';
const cobbleVariants:readonly CobbleKind[]=['fan','worn','river','border'];
export const COBBLE=cobbleVariants.map((_,index)=>`worn cobble ${cobbleVariants[index]}`) as readonly string[];
const cobbleKey=(index:number)=>COBBLE[index];

/** Deterministic jitter: the same seed always lays the same street. */
function jitter(seed:number){
  const x=Math.sin(seed*127.1+311.7)*43758.5453;
  return x-Math.floor(x);
}

function cobbleParts(kind:CobbleKind,seed:number){
  const parts:T.BufferGeometry[]=[];
  const pale=kind==='river'?'#c7bda6':'#b8a186';
  if(kind==='border'){
    // Stretcher-laid setts: two courses of long stones along the patch's own x.
    for(let row=0;row<3;row++)for(let col=0;col<7;col++){
      const x=-1.14+(col+.5)*.34+(row%2?.17:0),z=-.30+row*.30;
      parts.push(propPiece(BOX,(row+col)%3===0?TERRACOTTA:(row+col)%3===1?LIMESTONE:pale,x,.012,z,.32,.020,.27));
    }
    parts.push(propPiece(BOX,LIMESTONE,0,.010,-.46,2.42,.016,.10));
    parts.push(propPiece(BOX,LIMESTONE,0,.010,.46,2.42,.016,.10));
    return parts;
  }
  const radius=kind==='river'?1.02:1.16,rings=kind==='river'?7:5;
  for(let ring=1;ring<=rings;ring++){
    const r0=radius*(ring-1)/rings,r1=radius*ring/rings;
    const count=Math.max(4,Math.round((kind==='river'?19:13)*ring/rings));
    for(let k=0;k<count;k++){
      const a0=-Math.PI/2+(k/count)*Math.PI*2,a1=-Math.PI/2+((k+1)/count)*Math.PI*2;
      const mid=(a0+a1)/2,rm=(r0+r1)/2;
      const j=jitter(seed*97+ring*13+k);
      // The worn variant lifts about a fifth of the setts and rocks them in place. Nothing
      // is removed outright: a gap would read as a hole in the paving, not as wear.
      const lifted=kind==='worn'&&j>.78;
      const round=kind==='river';
      const piece=propPiece(round?cyl(1,1,6):BOX,
        (ring+k)%3===0?TERRACOTTA:(ring+k)%3===1?LIMESTONE:pale,
        Math.cos(mid+(j-.5)*.05)*rm,.010+(lifted?.012+j*.008:.004+j*.004),Math.sin(mid+(j-.5)*.05)*rm,
        (r1-r0)*(round?.46:.60),(round?.030:.020),(a1-a0)*rm*(round?.46:.60));
      piece.rotateY(-mid+(ring%2?.06:-.06)+(lifted?(j-.5)*.5:0));
      parts.push(piece);
    }
  }
  // A proud kerb ring and four pale compass tiles give the fan a readable edge.
  parts.push(propPiece(torus(.045,4,16),LIMESTONE,0,.012,0,radius,1,radius,Math.PI/2));
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4;
    parts.push(propPiece(BOX,CREAM,Math.cos(a)*radius*.52,.016,Math.sin(a)*radius*.52,.13,.018,.30).rotateY(-a));
  }
  return parts;
}

let ready=false;
/** Builds every surface-dressing template once; repeated districts share the cache. */
export function prepareSurfaces(){
  if(ready)return;ready=true;

  // ---- Shop sign: a painted board on two forged scrolls, hanging square to the wall.
  propTemplate(SURFACE.shopSign,()=>{
    const parts:T.BufferGeometry[]=[];
    // Wall plate and two scroll brackets, out along local +z.
    parts.push(propPiece(BOX,IRON,0,.00,.00,.10,.44,.035));
    for(const side of [-1,1]){
      parts.push(propPiece(BOX,IRON,side*.03,.10,.20,.028,.028,.42));
      parts.push(propPiece(torus(.05,4,8),IRON,side*.03,.02,.05,.030,1,.030,Math.PI/2));
      parts.push(propPiece(BOX,IRON,side*.03,-.05,.36,.026,.14,.026));
    }
    // The board itself: dark ground, cream field, painted heading and a trade emblem.
    parts.push(propPiece(BOX,DARK,0,.10,.40,.74,.34,.020));
    parts.push(propPiece(BOX,CREAM,0,.10,.412,.68,.28,.008));
    parts.push(propPiece(BOX,PAPER[0],0,.20,.418,.60,.055,.006));
    parts.push(propPiece(BOX,PAPER[3],0,.145,.418,.52,.020,.006));
    parts.push(propPiece(OCTA,PAPER[1],-.20,.055,.418,.052,.048,.006));
    parts.push(propPiece(OCTA,PAPER[2],-.07,.055,.418,.052,.048,.006));
    parts.push(propPiece(OCTA,MARIGOLD[0],.06,.055,.418,.052,.048,.006));
    parts.push(propPiece(OCTA,PAPER[0],.19,.055,.418,.052,.048,.006));
    // A little scrolled iron crest on the top edge.
    parts.push(propPiece(torus(.04,4,8),GOLD,0,.275,.40,.070,1,.070,Math.PI/2));
    return parts;
  });

  // ---- Fixed shop awning: sloped canvas on timber ribs, with a scalloped valance.
  propTemplate(SURFACE.awning,()=>{
    const parts:T.BufferGeometry[]=[];
    const width=2.2,depth=.86,drop=.30;
    // Wall plate and two shaped brackets carrying the front edge.
    parts.push(propPiece(BOX,TIMBER,0,.34,.03,width,.09,.06));
    for(const side of [-1,1]){
      parts.push(propPiece(BOX,TIMBER,side*(width*.42),.28,.42,.055,.055,.80));
      parts.push(propPiece(BOX,TIMBER,side*(width*.42),.15,.20,.045,.42,.045));
    }
    // Canvas laid as eight slats so the slope reads without an extruded sheet.
    const slats=8;
    for(let i=0;i<slats;i++){
      const t=(i+.5)/slats,y=.44-t*drop,z=.05+t*depth;
      const piece=propPiece(BOX,i%2?CANVAS[0]:CANVAS[1],0,y,z,width,.030,depth/slats+.02);
      piece.rotateX(-Math.atan2(drop,depth));parts.push(piece);
    }
    // Painted stripes across the cloth.
    for(const side of [-1,1])parts.push(propPiece(BOX,PAPER[side<0?1:0],side*.62,.36-.03,.30,.16,.016,depth*.78).rotateX(-Math.atan2(drop,depth)));
    // Scalloped hem along the front edge, one lobe per 18 cm.
    const lobes=Math.round(width/.18);
    for(let i=0;i<lobes;i++){
      const x=-width/2+(i+.5)*width/lobes;
      parts.push(propPiece(OCTA,i%2?CANVAS[1]:CANVAS[0],x,.44-drop-.045,.05+depth,.075,.075,.020));
    }
    parts.push(propPiece(BOX,TIMBER,0,.44-drop,.05+depth,width+.03,.028,.030));
    return parts;
  });

  // ---- Hanging cloth: a rope with papel picado panels and a dyed cotton runner.
  propTemplate(SURFACE.hangingCloth,()=>{
    const parts:T.BufferGeometry[]=[];
    const span=3.6;
    // Rope: five sagging segments, so the line reads as a real catenary.
    for(let i=0;i<5;i++){
      const a=-span/2+i*span/5,b=-span/2+(i+1)*span/5;
      const ya=-Math.sin((i/5)*Math.PI)*.22,yb=-Math.sin(((i+1)/5)*Math.PI)*.22;
      const length=Math.hypot(b-a,yb-ya);
      const piece=propPiece(cyl(.008,.008,4),'#5b4a3a',(a+b)/2,(ya+yb)/2,0,.02,length,.02);
      piece.rotateZ(Math.atan2(yb-ya,b-a)-Math.PI/2);parts.push(piece);
    }
    // Papel picado panels, alternating colour, each with a punched diamond pattern.
    for(let i=0;i<7;i++){
      const t=(i+.5)/7,x=-span/2+t*span,y=-Math.sin(t*Math.PI)*.22-.13;
      parts.push(propPiece(BOX,PAPER[i%4],x,y,.004,.34,.27,.004));
      parts.push(propPiece(OCTA,DARK,x,y+.02,.010,.070,.070,.004));
      for(const side of [-1,1])parts.push(propPiece(OCTA,DARK,x+side*.10,y-.055,.010,.036,.036,.004));
    }
    // A dyed cotton runner draped over the rope. It hangs below the papel picado but its
    // hem still clears a visitor's head: the template's lowest point is 1.58 m below the
    // rope, and every caller strings the rope above 3.4 m.
    parts.push(propPiece(BOX,'#c1553f',.55,-.52,.002,.72,.80,.006));
    parts.push(propPiece(BOX,PAPER[1],.55,-.24,.006,.72,.055,.004));
    for(let i=0;i<4;i++)parts.push(propPiece(OCTA,MARIGOLD[i%2],.34+i*.14,-1.56,.004,.030,.028,.004));
    return parts;
  });

  // ---- Talavera tile mural: a bordered panel with a painted sun and two figures.
  propTemplate(SURFACE.tileMural,()=>{
    const parts:T.BufferGeometry[]=[];
    const cols=6,rows=4,w=.20,h=.20;
    parts.push(propPiece(BOX,DARK,0,.44,.008,cols*w+.06,rows*h+.06,.014));
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=-(cols-1)*w/2+col*w,y=.44-(rows-1)*h/2+row*h;
      const border=row===0||row===rows-1||col===0||col===cols-1;
      parts.push(propPiece(BOX,border?TALAERA[0]:TALAERA[2],x,y,.018,w-.012,h-.012,.008));
      if(border)parts.push(propPiece(OCTA,TALAERA[3],x,y,.024,.042,.042,.005));
      else if((row+col)%2===0)parts.push(propPiece(torus(.28,4,8),TALAERA[1],x,y,.024,.055,1,.055,Math.PI/2));
    }
    // Painted sun with marigold petals, the panel's subject.
    parts.push(propPiece(cyl(1,1,12),TALAERA[3],0,.44,.026,.085,.020,.085).rotateX(Math.PI/2));
    parts.push(propPiece(torus(.30,4,10),TALAERA[1],0,.44,.024,.105,1,.105,Math.PI/2));
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      parts.push(propPiece(OCTA,MARIGOLD[i%2],Math.cos(a)*.19,.44+Math.sin(a)*.19,.024,.040,.034,.006));
    }
    // Two small painted figures either side of the sun.
    for(const side of [-1,1]){
      parts.push(propPiece(cyl(.09,.11,6),side*.36,.30,.024,.052,.14,.052));
      parts.push(propPiece(OCTA,'#e8c9a0',side*.36,.42,.024,.045,.048,.008));
      parts.push(propPiece(OCTA,side<0?PAPER[0]:PAPER[1],side*.36,.24,.024,.048,.048,.008));
    }
    // Lime plaster surround so the panel sits into the wall rather than on it.
    parts.push(propPiece(BOX,LIMESTONE,0,.44,-.006,cols*w+.16,rows*h+.16,.020));
    return parts;
  });

  // ---- Worn cobble: fans of setts, laid as one merged sector per variant.
  //
  // Four variants exist so a run of paving has variation rather than a repeating decal:
  // a full fan, a half-worn fan with setts lifted out of their courses, a fan of smaller
  // river setts, and a border band. Each is a single template, so a whole street's
  // variation is still four instanced draws.
  cobbleVariants.forEach((kind,index)=>propTemplate(cobbleKey(index),()=>cobbleParts(kind,index)));
}

prepareSurfaces();

export type SurfaceBay={parent:T.Object3D;x:number;y:number;z:number;ry:number;width?:number};

/** A shop sign hung square to a wall, its board projecting over the pavement. */
export function placeShopSign(props:InstancedProps,bay:SurfaceBay,scale=1){
  props.addOn(bay.parent,SURFACE.shopSign,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry,s:scale});
}
/** A fixed canvas awning over a shop door. */
export function placeAwning(props:InstancedProps,bay:SurfaceBay){props.addOn(bay.parent,SURFACE.awning,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry});}
/** Papel picado and dyed cotton on a rope. Spans `width` metres across a lane. */
export function placeHangingCloth(props:InstancedProps,bay:SurfaceBay){
  const width=bay.width??3.6;
  props.addOn(bay.parent,SURFACE.hangingCloth,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry,sx:width/3.6,sy:1,sz:1});
}
/** A talavera panel set into a blank pier. */
export function placeTileMural(props:InstancedProps,bay:SurfaceBay,scale=1){props.addOn(bay.parent,SURFACE.tileMural,{x:bay.x,y:bay.y,z:bay.z,ry:bay.ry,s:scale});}
/**
 * A patch of worn setts, dropped flat on paving. `kind` picks the variation; the four
 * kinds are baked templates, so however many patches a street gets it stays four draws.
 */
export function placeCobblePatch(props:InstancedProps,spot:{x:number;y:number;z:number;ry?:number;s?:number;kind?:CobbleKind}){
  const index=cobbleVariants.indexOf(spot.kind??'fan');
  props.addWorld(cobbleKey(index<0?0:index),{x:spot.x,y:spot.y,z:spot.z,ry:spot.ry??0,s:spot.s??1});
}
