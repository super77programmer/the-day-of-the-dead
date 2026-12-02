import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cloneGeometry,ensureIndexed} from '../world/objects';
import {tintGeometry} from '../world/prop-instancing';

/**
 * Original low-poly Mexico-style vehicles, built procedurally from primitives.
 *
 * Every vehicle is split into five merged part geometries so the traffic lane
 * can instance them cheaply (one InstancedMesh per part per vehicle kind):
 *   body   - painted shell, left white so per-instance paint colour shows through
 *   glass  - windows and windshield, left white for the shared glass material
 *   detail - vertex-coloured trim: chrome, grille, mirrors, bumpers, decals, dirt
 *   light  - vertex-coloured headlights / taillights (unlit, always readable)
 *   signal - turn signals, left white so the blink colour shows through
 * Wheels are one shared vertex-coloured geometry (axle along X) scaled per
 * instance, so a single InstancedMesh serves the whole fleet.
 *
 * Car forward is +Z, up is +Y, ground is y=0. All dimensions are metres.
 */

export type VehicleKind='beetle'|'pickup'|'taxi'|'bus'|'delivery';

export type VehicleGeometry={
  kind:VehicleKind;
  body:T.BufferGeometry;
  glass:T.BufferGeometry;
  detail:T.BufferGeometry;
  light:T.BufferGeometry;
  signal:T.BufferGeometry;
  /** Paint colours this kind is offered in (traffic picks deterministically). */
  paints:string[];
  length:number;width:number;height:number;
  wheelRadius:number;wheelBase:number;track:number;
};

const box=new T.BoxGeometry(1,1,1);
const sphere=new T.SphereGeometry(1,12,9);
const cyl=(r:number,seg=12)=>new T.CylinderGeometry(r,r,1,seg);
const cone=(r:number,seg=8)=>new T.ConeGeometry(r,1,seg);

function piece(geometry:T.BufferGeometry,color:T.ColorRepresentation|null,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
  const g=ensureIndexed(cloneGeometry(geometry));
  if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);
  g.scale(sx,sy,sz);g.translate(x,y,z);
  if(color!==null)tintGeometry(g,color);
  return g;
}

function merge(pieces:T.BufferGeometry[]):T.BufferGeometry{
  const parts=pieces.map(part=>{ensureIndexed(part);part.deleteAttribute('uv');return part;});
  const merged=mergeGeometries(parts,false);
  parts.forEach(part=>part.dispose());
  if(!merged)throw new Error('vehicle part did not merge');
  return merged;
}

/** Extruded side profile (x = length, front +x) mapped to car space (front +z). */
function profileBody(points:[number,number][],width:number,bevel=.04){
  const shape=new T.Shape();
  shape.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);
  shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:10});
  geo.translate(0,0,-width/2);
  geo.rotateY(-Math.PI/2);
  return ensureIndexed(geo);
}

/** Wheel-arch arc points (centre z, radius) appended to a profile point list. */
function arch(points:[number,number][],centre:number,radius:number,baseY:number){
  for(let i=1;i<=10;i++){const a=i*Math.PI/10;points.push([centre+Math.cos(a)*radius,baseY+Math.sin(a)*radius]);}
}

/** A small marigold: orange heart with a ring of petals, for doors, hoods and cargo. */
function marigold(pieces:T.BufferGeometry[],x:number,y:number,z:number,s:number,ry=0){
  pieces.push(piece(sphere,'#e8860f',x,y,z,s*.42,s*.30,s*.42));
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    pieces.push(piece(sphere,i%2?'#f5a623':'#e8860f',x+Math.cos(a)*s*.62,y+Math.sin(a)*s*.62,z,s*.34,s*.20,s*.34,0,ry,0));
  }
}

/** Dusty lower band so the fleet reads as lived-in, not showroom-new. */
function dirtBand(pieces:T.BufferGeometry[],width:number,length:number,y:number){
  pieces.push(piece(box,'#6b543a',0,y,0,width*.94,.10,length*.92));
  pieces.push(piece(box,'#5d4832',0,y+.07,0,width*.96,.05,length*.80));
}

/** Chrome bumper bar across the front or rear. */
function bumper(pieces:T.BufferGeometry[],width:number,y:number,z:number){
  pieces.push(piece(box,'#c9cdd2',0,y,z,width*.96,.10,.10));
  pieces.push(piece(box,'#9aa0a6',0,y-.07,z,width*.90,.05,.06));
}

/** Side mirror on a short stalk (both sides). */
function mirrors(pieces:T.BufferGeometry[],width:number,y:number,z:number){
  for(const side of [-1,1]){
    pieces.push(piece(cyl(.016,6),'#3a3f45',side*(width/2+.03),y,z,.05,.05));
    pieces.push(piece(box,'#c9cdd2',side*(width/2+.09),y+.02,z,.05,.13,.09));
  }
}

/** Round headlight pair + red taillight pair, vertex-coloured for the lamp material. */
function roundLamps(light:T.BufferGeometry[],width:number,y:number,zFront:number,zRear:number,r=.09){
  for(const side of [-1,1]){
    light.push(piece(cyl(r,10),'#ffe9b0',side*width*.30,y,zFront,r*2,.05,r*2,Math.PI/2));
    light.push(piece(cyl(r*.7,8),'#d23b2e',side*width*.30,y-.02,zRear,r*1.4,.05,r*1.4,Math.PI/2));
  }
}

/** Rectangular headlight pair + taillight pair. */
function slabLamps(light:T.BufferGeometry[],width:number,y:number,zFront:number,zRear:number,w=.30,h=.11){
  for(const side of [-1,1]){
    light.push(piece(box,'#ffe9b0',side*width*.30,y,zFront,w,h,.05));
    light.push(piece(box,'#d23b2e',side*width*.30,y,zRear,w*.8,h*.8,.05));
  }
}

/** Amber turn signals at the front corners (blink via instance colour). */
function signals(signal:T.BufferGeometry[],width:number,y:number,zFront:number,zRear:number){
  for(const side of [-1,1]){
    signal.push(piece(box,null,side*(width/2-.02),y,zFront,.07,.09,.05));
    signal.push(piece(box,null,side*(width/2-.02),y,zRear,.07,.09,.05));
  }
}

/** Dark grille slats across the front. */
function grille(detail:T.BufferGeometry[],width:number,y:number,z:number){
  detail.push(piece(box,'#2c2f33',0,y,z,width*.62,.14,.05));
  for(let i=0;i<5;i++)detail.push(piece(box,'#8f959c',-width*.25+i*width*.125,y,z+.03,.03,.10,.02));
}

/* ------------------------------------------------------------------ beetle */

function beetle():VehicleGeometry{
  const body:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],light:T.BufferGeometry[]=[],signal:T.BufferGeometry[]=[];
  // Rounded dome profile with wheel arches; front is +x here, mapped to +z.
  const profile:[number,number][]=[[-2.02,.34],[-2.03,.62],[-1.96,.84],[-1.55,.97],[-1.15,1.24],[-.72,1.44],[-.05,1.50],[.55,1.44],[.92,1.22],[1.45,1.02],[1.88,.88],[2.02,.66],[2.02,.34],[1.62,.30]];
  arch(profile,1.22,.40,.30);profile.push([-.82,.30]);arch(profile,-1.22,.40,.30);profile.push([-1.66,.30]);
  body.push(profileBody(profile,1.42,.05));
  // Curved glass: windshield, rear window and two side windows per side.
  glass.push(piece(box,null,0,1.16,.78,1.18,.02,.52,0,0,.42));
  glass.push(piece(box,null,0,1.18,-.92,1.10,.02,.48,0,0,-.38));
  for(const side of [-1,1]){
    glass.push(piece(box,null,side*.715,1.18,.28,.02,.34,.78));
    glass.push(piece(box,null,side*.715,1.18,-.52,.02,.32,.62));
  }
  // Chrome bumpers, mirrors, door handles, running-board trim and a hood marigold.
  bumper(detail,1.50,.42,2.06);bumper(detail,1.50,.42,-2.06);
  mirrors(detail,1.54,1.06,.62);
  for(const side of [-1,1]){
    detail.push(piece(box,'#c9cdd2',side*.73,.88,.05,.03,.04,.30));
    detail.push(piece(box,'#8f959c',side*.72,.34,.0,.04,.06,2.30));
  }
  marigold(detail,.28,.86,1.62,.16);
  dirtBand(detail,1.46,3.70,.33);
  roundLamps(light,1.54,.72,2.03,-2.03,.095);
  signals(signal,1.54,.66,1.98,-1.98);
  return {kind:'beetle',body:merge(body),glass:merge(glass),detail:merge(detail),light:merge(light),signal:merge(signal),
    paints:['#2a9d8f','#e8dcc0','#c0392b','#e9c46a','#7a4a8c'],length:4.10,width:1.54,height:1.52,
    wheelRadius:.31,wheelBase:2.44,track:1.44};
}

/* ------------------------------------------------------------------ pickup */

function pickup():VehicleGeometry{
  const body:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],light:T.BufferGeometry[]=[],signal:T.BufferGeometry[]=[];
  // Lower body, hood, cab and an open cargo bed with side walls.
  body.push(piece(box,null,0,.62,0,1.80,.56,4.90));
  body.push(piece(box,null,0,1.02,1.95,1.72,.30,.95));
  body.push(piece(box,null,0,1.30,1.15,1.76,.82,1.70));
  body.push(piece(box,null,0,1.06,-1.55,1.80,.24,2.30));
  for(const side of [-1,1])body.push(piece(box,null,side*.86,1.28,-1.55,.08,.44,2.30));
  body.push(piece(box,null,0,1.28,-2.66,.08,.44,1.80));
  body.push(piece(box,null,0,1.28,.42,.08,.44,1.80));
  // Cab glass: windshield, side windows, rear cab window.
  glass.push(piece(box,null,0,1.42,1.98,1.56,.02,.55,0,0,.30));
  for(const side of [-1,1])glass.push(piece(box,null,side*.885,1.40,1.15,.02,.48,1.30));
  glass.push(piece(box,null,0,1.42,.32,1.50,.02,.40,0,0,-.25));
  // Grille, bumpers, mirrors, bed rails, door marigold and dust.
  grille(detail,1.80,.78,2.46);
  bumper(detail,1.84,.44,2.48);bumper(detail,1.84,.44,-2.48);
  mirrors(detail,1.86,1.42,1.85);
  for(const side of [-1,1]){
    detail.push(piece(box,'#c9cdd2',side*.91,1.02,1.15,.03,.04,.34));
    detail.push(piece(box,'#8f959c',side*.90,1.52,-1.55,.10,.05,2.30));
  }
  marigold(detail,.91,1.02,1.55,.15);
  dirtBand(detail,1.82,4.70,.36);
  slabLamps(light,1.80,.82,2.46,-2.46,.34,.12);
  signals(signal,1.80,.74,2.44,-2.44);
  return {kind:'pickup',body:merge(body),glass:merge(glass),detail:merge(detail),light:merge(light),signal:merge(signal),
    paints:['#e8e4da','#b03a2e','#2e5a88','#3a7d44','#c8a24a'],length:4.95,width:1.86,height:1.74,
    wheelRadius:.36,wheelBase:2.90,track:1.56};
}

/* -------------------------------------------------------------------- taxi */

function taxi():VehicleGeometry{
  const body:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],light:T.BufferGeometry[]=[],signal:T.BufferGeometry[]=[];
  // Sedan profile: long hood, upright cabin, short trunk.
  const profile:[number,number][]=[[-2.28,.34],[-2.28,.72],[-2.05,.88],[-1.30,.94],[-1.05,1.36],[-.55,1.44],[.45,1.44],[.95,1.30],[1.55,.98],[2.10,.86],[2.28,.64],[2.28,.34],[1.95,.30]];
  arch(profile,1.35,.38,.30);profile.push([-.95,.30]);arch(profile,-1.35,.38,.30);profile.push([-1.95,.30]);
  body.push(profileBody(profile,1.66,.05));
  // Glass: windshield, rear window, front and rear side windows.
  glass.push(piece(box,null,0,1.16,.92,1.42,.02,.50,0,0,.48));
  glass.push(piece(box,null,0,1.18,-1.02,1.34,.02,.46,0,0,-.42));
  for(const side of [-1,1]){
    glass.push(piece(box,null,side*.835,1.16,.42,.02,.36,.80));
    glass.push(piece(box,null,side*.835,1.16,-.55,.02,.34,.70));
  }
  // Roof taxi sign, checker band, bumpers, mirrors, handles and a door marigold.
  detail.push(piece(box,'#f5f2e8',0,1.56,0,.62,.20,.30));
  detail.push(piece(box,'#ffe9b0',0,1.56,0,.50,.10,.20));
  for(const side of [-1,1]){
    for(let i=0;i<6;i++)detail.push(piece(box,i%2?'#20242a':'#f5f2e8',side*.845,.78,-1.15+i*.42,.02,.14,.40));
    detail.push(piece(box,'#c9cdd2',side*.84,.94,.05,.03,.04,.30));
    detail.push(piece(box,'#c9cdd2',side*.84,.94,-.75,.03,.04,.30));
  }
  bumper(detail,1.72,.42,2.30);bumper(detail,1.72,.42,-2.30);
  mirrors(detail,1.76,1.08,.78);
  marigold(detail,.85,.80,.55,.14);
  dirtBand(detail,1.68,4.30,.33);
  roundLamps(light,1.72,.72,2.28,-2.28,.10);
  signals(signal,1.72,.66,2.26,-2.26);
  return {kind:'taxi',body:merge(body),glass:merge(glass),detail:merge(detail),light:merge(light),signal:merge(signal),
    paints:['#f0b429','#f0b429','#f5f2e8'],length:4.62,width:1.76,height:1.68,
    wheelRadius:.32,wheelBase:2.70,track:1.50};
}

/* --------------------------------------------------------------------- bus */

function bus():VehicleGeometry{
  const body:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],light:T.BufferGeometry[]=[],signal:T.BufferGeometry[]=[];
  // Long box body with a slightly crowned roof.
  body.push(piece(box,null,0,1.52,0,2.20,2.24,8.50));
  body.push(piece(cyl(1.06,14),null,0,2.66,0,2.12,.22,8.30,0,0,Math.PI/2));
  body.push(piece(box,null,0,.42,0,2.10,.30,8.30));
  // Window band: windshield, six side windows per side, rear window.
  glass.push(piece(box,null,0,1.98,4.26,1.90,.78,.04));
  glass.push(piece(box,null,0,1.98,-4.26,1.90,.78,.04));
  for(const side of [-1,1])for(let i=0;i<6;i++)glass.push(piece(box,null,side*1.105,1.98,-3.30+i*1.32,.02,.78,1.10));
  // Cream upper band, destination sign, door, mirrors, bumpers, marigold stripe.
  detail.push(piece(box,'#efe3c8',0,2.42,0,2.24,.42,8.54));
  detail.push(piece(box,'#20242a',0,2.52,4.28,1.50,.26,.06));
  detail.push(piece(box,'#ffe9b0',0,2.52,4.28,1.30,.14,.02));
  detail.push(piece(box,'#3a3f45',1.06,1.30,3.55,.04,1.90,.90));
  detail.push(piece(box,'#c9cdd2',1.11,1.30,3.55,.03,1.70,.70));
  for(let i=0;i<7;i++)marigold(detail,1.12,2.05,-3.60+i*1.20,.13);
  bumper(detail,2.20,.48,4.28);bumper(detail,2.20,.48,-4.28);
  mirrors(detail,2.26,2.10,4.10);
  dirtBand(detail,2.22,8.30,.44);
  slabLamps(light,2.20,.78,4.26,-4.26,.42,.16);
  signals(signal,2.20,.70,4.24,-4.24);
  return {kind:'bus',body:merge(body),glass:merge(glass),detail:merge(detail),light:merge(light),signal:merge(signal),
    paints:['#2e7d4f','#2e5a88','#8c3a3a'],length:8.55,width:2.26,height:2.80,
    wheelRadius:.45,wheelBase:4.50,track:1.90};
}

/* ---------------------------------------------------------------- delivery */

function delivery():VehicleGeometry{
  const body:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],light:T.BufferGeometry[]=[],signal:T.BufferGeometry[]=[];
  // Cab plus a tall cargo box.
  body.push(piece(box,null,0,.66,2.55,1.96,.56,1.80));
  body.push(piece(box,null,0,1.28,2.45,2.00,.86,1.90));
  body.push(piece(box,null,0,1.55,-.95,2.00,2.10,4.30));
  body.push(piece(box,null,0,.44,-.95,1.96,.34,4.20));
  // Cab glass.
  glass.push(piece(box,null,0,1.50,3.38,1.76,.02,.52,0,0,.28));
  for(const side of [-1,1])glass.push(piece(box,null,side*1.005,1.48,2.45,.02,.52,1.20));
  glass.push(piece(box,null,0,1.52,1.52,1.80,.02,.44,0,0,-.22));
  // Cargo marigold, company stripe, grille, bumpers, mirrors, dust.
  marigold(detail,1.01,1.75,-.95,.55);
  marigold(detail,-1.01,1.75,-.95,.55);
  detail.push(piece(box,'#e67e22',0,.95,-.95,2.04,.22,4.34));
  grille(detail,2.00,.80,3.46);
  bumper(detail,2.04,.46,3.48);bumper(detail,2.04,.46,-3.12);
  mirrors(detail,2.06,1.62,3.20);
  for(const side of [-1,1])detail.push(piece(box,'#c9cdd2',side*1.01,1.06,2.45,.03,.04,.34));
  dirtBand(detail,2.02,6.50,.40);
  slabLamps(light,2.00,.84,3.46,-3.12,.36,.14);
  signals(signal,2.00,.76,3.44,-3.10);
  return {kind:'delivery',body:merge(body),glass:merge(glass),detail:merge(detail),light:merge(light),signal:merge(signal),
    paints:['#ece7db','#d8e2ea','#f0b429'],length:6.85,width:2.06,height:2.62,
    wheelRadius:.40,wheelBase:3.80,track:1.70};
}

/* ------------------------------------------------------------------- wheel */

let sharedWheel:T.BufferGeometry|undefined;
/** One shared wheel (axle along X): rubber torus, chrome rim, five spokes, hub. */
export function wheelGeometry():T.BufferGeometry{
  if(sharedWheel)return sharedWheel;
  const pieces:T.BufferGeometry[]=[];
  const tire=new T.TorusGeometry(.30,.105,8,20);
  tire.rotateY(Math.PI/2);
  pieces.push(piece(tire,'#23211f',0,0,0));
  const rim=new T.CylinderGeometry(.20,.20,.10,14);
  rim.rotateZ(Math.PI/2);
  pieces.push(piece(rim,'#c9cdd2',0,0,0));
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    pieces.push(piece(box,'#8f959c',0,Math.sin(a)*.11,Math.cos(a)*.11,.09,.05,.05,0,0,0));
  }
  const hub=new T.CylinderGeometry(.06,.06,.13,8);
  hub.rotateZ(Math.PI/2);
  pieces.push(piece(hub,'#3a3f45',0,0,0));
  sharedWheel=merge(pieces);
  return sharedWheel;
}

/* ------------------------------------------------------------------- cache */

const cache=new Map<VehicleKind,VehicleGeometry>();
export function vehicleGeometry(kind:VehicleKind):VehicleGeometry{
  let geo=cache.get(kind);
  if(!geo){
    geo=kind==='beetle'?beetle():kind==='pickup'?pickup():kind==='taxi'?taxi():kind==='bus'?bus():delivery();
    cache.set(kind,geo);
  }
  return geo;
}

export const VEHICLE_KINDS:VehicleKind[]=['beetle','pickup','taxi','bus','delivery'];
