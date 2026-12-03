import * as T from 'three';
import {propPiece,propTemplate} from './prop-instancing';
import {pomGeo} from './flora';

/**
 * Instanced motif templates for the Calavera town gate (and any future gate furniture).
 *
 * Both templates follow the detail-lane contract: one merged, vertex-coloured,
 * low-poly geometry per motif, placed later as a single InstancedMesh with static
 * draw usage and no shadow casting (see prop-instancing.ts). Nothing here creates
 * materials, lights or per-instance meshes.
 *
 * The medallion is a flattened sugar skull built from beveled primitives — an
 * extruded skull slab with real beveled eye tunnels, piped icing rings and petal
 * jewels — echoing the shared close-up calavera in objects.ts at caravan-detail cost.
 * The bloom is a cempasúchil pom: stem, calyx and two ruffled petal rings.
 */

export const GATE_SKULL='gate:calavera medallion';
export const GATE_BLOOM='gate:marigold bloom';

const OCTA=new T.OctahedronGeometry(1,0);
const BOX=new T.BoxGeometry(1,1,1);
const cyl=(sides=8)=>new T.CylinderGeometry(1,1,1,sides);
const torus=(tube:number,radial=4,tubular=12)=>new T.TorusGeometry(1,tube,radial,tubular);

const CREAM='#f6e7c6',GOLD='#e9b45b',DARK='#2f1e2c',PINK='#e83c78',TEAL='#46b5a4',WHITE='#fff4d8';
const ORANGE='#f29821',YELLOW='#ffc852',GREEN='#5c7a44';

function skullSlab(){
  const s=new T.Shape();
  s.moveTo(0,.92);
  s.bezierCurveTo(.62,.92,.58,.42,.52,.18);
  s.bezierCurveTo(.48,.02,.40,-.04,.34,-.18);
  s.lineTo(.30,-.52);s.quadraticCurveTo(.28,-.66,.16,-.66);
  s.lineTo(-.16,-.66);s.quadraticCurveTo(-.28,-.66,-.30,-.52);
  s.lineTo(-.34,-.18);
  s.bezierCurveTo(-.40,-.02,-.48,.02,-.52,.18);
  s.bezierCurveTo(-.58,.42,-.62,.92,0,.92);
  for(const x of [-.225,.225]){const eye=new T.Path();eye.absellipse(x,.36,.16,.19,0,Math.PI*2,true,0);s.holes.push(eye);}
  const nose=new T.Path();nose.moveTo(0,-.02);nose.lineTo(.10,-.22);nose.quadraticCurveTo(0,-.17,-.10,-.22);nose.closePath();s.holes.push(nose);
  const geo=new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.045,bevelThickness:.045,curveSegments:12});
  geo.translate(0,0,-.07);
  return geo;
}

function flowerCrown(x:number,y:number,z:number,parts:T.BufferGeometry[]){
  parts.push(propPiece(OCTA,YELLOW,x,y,z,.055,.05,.055));
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;parts.push(propPiece(OCTA,i%3===0?PINK:ORANGE,x+Math.cos(a)*.105,y+Math.sin(a)*.105,z,.042,.03,.042,0,0,a));}
}

let ready=false;
export function prepareGateMotifs(){
  if(ready)return;ready=true;
  propTemplate(GATE_SKULL,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(skullSlab(),CREAM,0,0,0));
    // Piped gold rings and petal jewels scallop each eye tunnel; dark backs keep them readable.
    for(const x of [-.225,.225]){
      parts.push(propPiece(torus(.11),GOLD,x,.36,.10,.205,.205,.05));
      parts.push(propPiece(cyl(10),DARK,x,.36,.055,.26,.05,.26,Math.PI/2));
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;parts.push(propPiece(OCTA,i%2?PINK:TEAL,x+Math.cos(a)*.27,.36+Math.sin(a)*.27,.10,.045,.03,.045,0,0,a));}
    }
    parts.push(propPiece(OCTA,DARK,0,-.10,.07,.08,.09,.04));
    for(let i=0;i<5;i++)parts.push(propPiece(BOX,WHITE,-.16+i*.08,-.55,.075,.08,.12,.05));
    flowerCrown(0,.70,.10,parts);
    parts.push(propPiece(OCTA,PINK,0,-.44,.10,.035,.03,.035));
    return parts;
  });
  propTemplate(GATE_BLOOM,()=>{
    const parts:T.BufferGeometry[]=[];
    parts.push(propPiece(cyl(6),GREEN,0,.055,0,.013,.11,.013));
    parts.push(propPiece(new T.ConeGeometry(1,1,5),GREEN,0,.15,0,.045,.06,.045));
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2;parts.push(propPiece(OCTA,ORANGE,Math.cos(a)*.088,.225,Math.sin(a)*.088,.05,.034,.05,0,0,a));}
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;parts.push(propPiece(OCTA,YELLOW,Math.cos(a)*.05,.26,Math.sin(a)*.05,.04,.028,.04,0,0,a));}
    parts.push(propPiece(pomGeo,'#ffd166',0,.27,0,.034,.028,.034));
    return parts;
  });
}

prepareGateMotifs();
