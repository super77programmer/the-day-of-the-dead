import * as T from 'three';
import {InstancedProps,propPiece,propTemplate} from './prop-instancing';
import {panDeMuertoGeometry,sugarSkullGeometry} from './objects';

/**
 * Market goods for the detail lane: low-poly, vertex-coloured templates that are
 * placed only through InstancedProps, so a whole stall's merchandise is a handful
 * of instanced draws. Nothing here animates.
 *
 * Every template's origin sits on its own base plane, so a caller can drop the
 * origin straight onto a counter or shelf top and the goods stand on it. Sizes are
 * real: a pan de muerto is ~15 cm across, a sugar skull ~15 cm tall, a fruit ~8 cm.
 */

const BOX=new T.BoxGeometry(1,1,1);
const OCTA=new T.OctahedronGeometry(1,0);
const cyl=(top:number,bottom:number,sides=8)=>new T.CylinderGeometry(top,bottom,1,sides);
const cone=(sides=5)=>new T.ConeGeometry(1,1,sides);
const torus=(tube:number,radial=4,tubular=12)=>new T.TorusGeometry(1,tube,radial,tubular);

const FRUIT_COLORS=['#e8702a','#f3a02c','#d8412f','#7fae46','#f2c23c','#c1362f'];
const POTTERY_COLORS=['#b3502f','#d07b3e','#2c6f78','#e6d3b0','#8a3a52','#3a5a86'];
const CANDLE_COLORS=['#f7ecd2','#f1c98a','#efd9a4','#f9e6c4'];
const PAPER_COLORS=['#e83c78','#46b5a4','#f29821','#813f8b'];
const FLAME='#ffd98a';
const CREAM='#f1e3c6';
const MARIGOLD=['#f29821','#ffc852'];

export const GOOD={
  fruitPile:'fruit pile pyramid',
  fruitCrate:'fruit crate pyramid',
  breadPyramid:'pan de muerto pyramid',
  breadTray:'pan de muerto tray',
  skullCluster:'sugar skull cluster',
  skullRiser:'sugar skull riser',
  candleCluster:'candle cluster',
  candleTray:'candle tray',
  potteryGroup:'pottery cluster',
  clayJars:'clay jar cluster',
  plateStack:'talavera plate stack',
  hangingLabel:'hanging paper label',
  marigoldBunch:'marigold posy bunch',
  shelfRow:'market shelf goods row',
};

let ready=false;
/** Builds every goods template once; repeated quarters share the cached geometry. */
export function prepareMarketGoods(){
  if(ready)return;ready=true;

  // ---- Fruit -------------------------------------------------------------
  propTemplate(GOOD.fruitPile,()=>{
    const parts:T.BufferGeometry[]=[];
    // A woven round basket: flared drum, two rims, proud band.
    parts.push(propPiece(cyl(.80,1,10),'#b98a4e',0,.055,0,.115,.11,.115));
    parts.push(propPiece(torus(.022),'#9d6f38',0,.112,0,.108,1,.108,Math.PI/2));
    parts.push(propPiece(torus(.016),'#c9a067',0,.062,0,.098,1,.098,Math.PI/2));
    // Pyramid of fruit: three courses of low octahedra that read round at distance.
    const courses=[[3,.115],[2,.092],[1,.078]];
    courses.forEach(([count,radius],tier)=>{
      const y=.112+tier*.062;
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)/2)*radius*.92;
        parts.push(propPiece(OCTA,FRUIT_COLORS[(tier*3+i)%FRUIT_COLORS.length],offset,y,0,radius*.56,radius*.54,radius*.56));
      }
    });
    // A marigold at the crown marks the basket as market stock.
    parts.push(propPiece(OCTA,'#f29821',0,.112+courses.length*.062,0,.040,.030,.040));
    parts.push(propPiece(OCTA,'#ffc852',0,.112+courses.length*.062+.022,0,.020,.016,.020));
    return parts;
  });

  propTemplate(GOOD.fruitCrate,()=>{
    const parts:T.BufferGeometry[]=[];
    for(const side of [-1,1]){
      parts.push(propPiece(BOX,'#8b5a33',side*.19,.115,0,.026,.23,.40));
      parts.push(propPiece(BOX,'#8b5a33',0,.115,side*.19,.40,.23,.026));
    }
    for(const y of [.05,.115,.180])parts.push(propPiece(BOX,'#a4703f',0,y,-.194,.38,.017,.014));
    parts.push(propPiece(BOX,'#7a4a2a',0,.011,0,.40,.022,.40));
    const heap=[[-.11,.00],[0,-.02],[.11,.00],[-.055,.075],[.055,.075],[0,.150]];
    heap.forEach(([hx,hz],i)=>parts.push(propPiece(OCTA,FRUIT_COLORS[i%FRUIT_COLORS.length],hx,.228+(i>3?.03:0),hz,.042,.040,.042)));
    return parts;
  });

  // ---- Pan de muerto -----------------------------------------------------
  propTemplate(GOOD.breadPyramid,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(cyl(1,1,10),'#a37a45',0,.014,0,.135,.028,.135));
    parts.push(propPiece(cyl(1,1,10),'#f7efe0',0,.031,0,.122,.008,.122));
    const loaf=panDeMuertoGeometry();
    // The loaf bake is already vertex-coloured, so each course is a copy of the same
    // authored crust-and-icing geometry, yawed and shrunk as the pile narrows.
    const courses:number[][]=[[3,.076],[2,.070],[1,.062]];
    courses.forEach(([count,scale],tier)=>{
      const y=.034+tier*.026;
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)/2)*.070;
        parts.push(propPiece(loaf,'#ffffff',offset,y,0,scale,scale,scale,0,(tier*3+i)*.9));
      }
    });
    return parts;
  });

  propTemplate(GOOD.breadTray,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#a37a45',0,.010,0,.46,.020,.28));
    parts.push(propPiece(BOX,'#f7efe0',0,.022,0,.43,.008,.25));
    const loaf=panDeMuertoGeometry();
    for(let i=0;i<3;i++)parts.push(propPiece(loaf,'#ffffff',-.13+i*.13,.022,-.015,.078,.078,.078,0,i*.7));
    return parts;
  });

  // ---- Sugar skulls ------------------------------------------------------
  propTemplate(GOOD.skullCluster,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#c98f56',0,.018,0,.30,.036,.22));
    parts.push(propPiece(BOX,'#8a3a52',0,.038,0,.27,.006,.19));
    const skull=sugarSkullGeometry(0);
    const layout:[number,number,number,number][]=[[-.070,.030,.135,0],[.070,.030,.130,.9],[0,.085,.150,-.55]];
    for(const [x,z,scale,yaw] of layout)parts.push(propPiece(skull,'#ffffff',x,.038,z,scale,scale,scale,0,yaw));
    return parts;
  });

  propTemplate(GOOD.skullRiser,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#b07c48',-.10,.022,0,.19,.044,.18));
    parts.push(propPiece(BOX,'#b07c48',.10,.049,0,.19,.098,.18));
    const skull=sugarSkullGeometry(1);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)
      parts.push(propPiece(skull,'#ffffff',-.10+(i?-.040:.040),.044,-.042+j*.084,.112,.112,.112,0,(i*2+j)*1.3));
    parts.push(propPiece(skull,'#ffffff',.10,.098,0,.150,.150,.150,0,-.7));
    return parts;
  });

  // ---- Candles -----------------------------------------------------------
  propTemplate(GOOD.candleCluster,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(cyl(1,1,10),'#9b9a86',0,.008,0,.085,.016,.085));
    const candles:[number,number,number][]=[[-.050,0,.055],[-.014,.030,.078],[.020,-.012,.046],[.050,.026,.068],[0,-.040,.040]];
    candles.forEach(([x,z,height],i)=>{
      parts.push(propPiece(cyl(1,1,6),CANDLE_COLORS[i%CANDLE_COLORS.length],x,.016+height*.5,z,.019,height,.019));
      parts.push(propPiece(cone(),FLAME,x,.016+height+.014,z,.012,.028,.012));
    });
    return parts;
  });

  propTemplate(GOOD.candleTray,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#7c5230',0,.010,0,.58,.020,.11));
    for(let i=0;i<7;i++){
      const x=-.236+i*.079,height=.048+(i%3)*.024;
      parts.push(propPiece(cyl(1,1,6),CANDLE_COLORS[i%CANDLE_COLORS.length],x,.020+height*.5,0,.015,height,.015));
      parts.push(propPiece(cone(),FLAME,x,.020+height+.012,0,.010,.024,.010));
    }
    return parts;
  });

  // ---- Pottery -----------------------------------------------------------
  propTemplate(GOOD.potteryGroup,()=>{
    const parts:T.BufferGeometry[]=[];
    const vessel=(x:number,z:number,radius:number,height:number,color:string)=>{
      parts.push(propPiece(new T.SphereGeometry(1,8,5),color,x,height*.44,z,radius,height*.48,radius));
      parts.push(propPiece(cyl(.55,1,8),color,x,height*.80,z,radius*.62,height*.26,radius*.62));
      parts.push(propPiece(torus(.13,4,10),CREAM,x,height*.90,z,radius*.85,1,radius*.85,Math.PI/2));
    };
    vessel(-.062,.014,.052,.135,POTTERY_COLORS[0]);
    vessel(.048,.042,.040,.170,POTTERY_COLORS[2]);
    parts.push(propPiece(cyl(1,.62,10),POTTERY_COLORS[3],.010,-.056,0,.055,.034,.055));
    return parts;
  });

  propTemplate(GOOD.clayJars,()=>{
    const parts:T.BufferGeometry[]=[];
    const jar=(x:number,z:number,radius:number,height:number,color:string)=>{
      parts.push(propPiece(new T.SphereGeometry(1,8,5),color,x,height*.44,z,radius,height*.46,radius));
      parts.push(propPiece(cyl(.62,.72,8),CREAM,x,height*.74,z,radius*.92,height*.22,radius*.92));
      parts.push(propPiece(cyl(.52,.64,8),color,x,height*.90,z,radius*.80,height*.16,radius*.80));
      parts.push(propPiece(torus(.10,4,10),color,x,height*.50,z,radius,1,radius,Math.PI/2));
    };
    jar(-.130,.040,.078,.300,POTTERY_COLORS[0]);
    jar(.120,.060,.062,.235,POTTERY_COLORS[4]);
    jar(.020,-.110,.052,.170,POTTERY_COLORS[1]);
    return parts;
  });

  propTemplate(GOOD.plateStack,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#8b5a33',0,.015,0,.28,.030,.13));
    for(let i=0;i<4;i++)parts.push(propPiece(cyl(1,1,12),i%2?'#f8f1e2':'#1d4f8c',0,.030+i*.010,0,.072,.008,.072));
    for(let i=0;i<2;i++){
      const plate=propPiece(cyl(1,1,12),i?'#2c6f78':'#d07b3e',0,0,0,.066,.007,.066);
      plate.rotateX(Math.PI/2.4);
      plate.translate(-.062+i*.124,.062,.010);
      parts.push(plate);
    }
    return parts;
  });

  // ---- Labels and flowers ------------------------------------------------
  propTemplate(GOOD.hangingLabel,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(BOX,'#2a1b24',0,.075,0,.150,.130,.006));
    parts.push(propPiece(BOX,'#f5e6c8',0,.075,.004,.136,.116,.005));
    parts.push(propPiece(BOX,PAPER_COLORS[0],0,.124,.009,.118,.010,.003));
    parts.push(propPiece(BOX,PAPER_COLORS[1],0,.026,.009,.118,.010,.003));
    parts.push(propPiece(OCTA,PAPER_COLORS[2],-.041,.075,.009,.015,.018,.004));
    parts.push(propPiece(OCTA,PAPER_COLORS[3],.041,.075,.009,.015,.018,.004));
    parts.push(propPiece(OCTA,'#2a1b24',0,.075,.010,.008,.011,.003));
    return parts;
  });

  // A dressed shelf: one long board of mixed goods in a single template, so a
  // trading wall (or a whole lantern-market stall) stays one instanced draw.
  propTemplate(GOOD.shelfRow,()=>{
    const parts:T.BufferGeometry[]=[];
    const loaf=panDeMuertoGeometry(),skull=sugarSkullGeometry(0);
    for(let i=0;i<6;i++){
      const x=-.55+i*.22;
      if(i%3===0)parts.push(propPiece(loaf,'#ffffff',x,.010,0,.070,.070,.070,0,i*.8));
      else if(i%3===1){
        parts.push(propPiece(cyl(1,1,10),'#a37a45',x,.008,0,.048,.016,.048));
        for(const [dx,dz] of [[-.020,.012],[.020,-.010]])parts.push(propPiece(OCTA,FRUIT_COLORS[(i+1)%FRUIT_COLORS.length],x+dx,.030,dz,.024,.022,.024));
      }else{
        parts.push(propPiece(skull,'#ffffff',x,.006,0,.070,.070,.070,0,i*.6));
        parts.push(propPiece(cyl(1,1,6),'#f7ecd2',x+.075,.006,-.010,.010,.036,.010));
      }
    }
    for(let i=0;i<3;i++)parts.push(propPiece(OCTA,MARIGOLD[i%2],-.60+i*.60,.026,.070,.030,.026,.030));
    return parts;
  });

  propTemplate(GOOD.marigoldBunch,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(cyl(.45,.75,6),'#7f9a55',0,.055,0,.052,.11,.052));
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      parts.push(propPiece(OCTA,i%2?'#f29821':'#ffc852',Math.cos(a)*.030,.118,Math.sin(a)*.030,.036,.030,.036));
    }
    parts.push(propPiece(OCTA,'#ffc852',0,.142,0,.032,.026,.032));
    return parts;
  });
}

prepareMarketGoods();

/** Small helper: a candle tray on a counter or shelf, with the shared scale. */
export function candleTrayAt(props:InstancedProps,parent:T.Object3D,x:number,y:number,z:number,ry=0){
  props.addOn(parent,GOOD.candleTray,{x,y,z,ry});
}
