import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,mesh,sign} from './objects';
import {createArchitectureKit,archFrameGeo,ringGeo} from './architecture';
import {batchStaticElevation} from './afterlife-architecture';
import {operaExterior} from './opera-layout.mjs';

/**
 * Street architecture of the Gran Teatro de los Recuerdos, built around the existing hall.
 *
 * The hall itself (afterlife-theatre.ts) is a plain shell: four flat walls and a flat lid. From the
 * Arrival Terrace it read as a grey box, and from the air as a grey slab. This adds what makes it the
 * landmark the procession walks towards: a columned front with a curved gable and the theatre's name,
 * lit windows, two domed corner towers, a tiled roof, and the lantern over the door that carries the
 * approach light. Nothing here enters the walkable floor: the columns stand at |x| >= 3.7, outside the
 * 3.2 m half-width of the promenade, and everything else is on or above the walls.
 * Coordinates are local to the plaza at [58,82,-126]; the front faces +z (north, towards the terrace).
 */
export function createOperaExterior(plaza:T.Group,p:Palette){
 const g=new T.Group();g.name='Gran Teatro de los Recuerdos · exterior';plaza.add(g);
 const kit=createArchitectureKit(p),E=operaExterior,F=E.front,W=E.halfWidth,TOP=E.wallTop;
 const plaster=kit.plaster('#f0d9b8'),accent=kit.plaster('#b83d5a'),tile=kit.plaster('#e8b33c'),blue=kit.plaster('#2f8fa8');
 // Front: plinth, coloured lower storey panels, giant columns, entablature and attic.
 for(const side of [-1,1]){
  box(g,kit.stone,side*6.1,.55,F+.2,7.8,1.1,.1);
  box(g,accent,side*6.1,3.6,F+.17,7.8,5,.04);
  for(const x of [5.2,8.4]){kit.window(g,side*x,2.5,F+.2,1.05,2.1,{grille:true});kit.window(g,side*x,7.7,F+.2,.85,1.15,{shutters:true});}
  kit.wallLamp(g,side*2.85,3.05,F+.2,.4);
 }
 for(const x of E.columns)kit.column(g,x,0,E.columnZ,6.1,.3);
 for(const x of [-W+.25,W-.25])box(g,kit.stone,x,TOP/2,F+.22,.5,TOP,.14);
 box(g,kit.stone,0,6.38,F+.42,2*W+.5,.5,1);box(g,kit.stone,0,6.7,F+.48,2*W+.8,.14,1.16);
 box(g,plaster,0,8.2,F+.17,2*W,2.9,.04);
 box(g,kit.stone,0,TOP+.1,F+.3,2*W+.7,.3,.9);
 // Name of the house on the attic, between the upper windows.
 sign(g,'Gran Teatro de los Recuerdos',0,7.75,F+.24,7.6,.9);
 // Curved gable with a lit rose window, and stepped shoulders either side.
 const gableShape=new T.Shape();gableShape.moveTo(-4.7,0);gableShape.lineTo(4.7,0);gableShape.quadraticCurveTo(4.5,1.1,2.6,1.25);gableShape.quadraticCurveTo(1.2,2.45,0,2.5);gableShape.quadraticCurveTo(-1.2,2.45,-2.6,1.25);gableShape.quadraticCurveTo(-4.5,1.1,-4.7,0);
 const gable=mesh(g,new T.ExtrudeGeometry(gableShape,{depth:.5,bevelEnabled:false,curveSegments:8}),plaster,0,TOP+.25,F-.2);gable.name='Opera curved gable';
 mesh(g,ringGeo,kit.stone,0,TOP+1.25,F+.32,.74,.74,.5);mesh(g,new T.CircleGeometry(.66,20),p.window,0,TOP+1.25,F+.33);
 for(let k=0;k<4;k++){const spoke=box(g,kit.stone,0,TOP+1.25,F+.36,.05,1.32,.04);spoke.rotation.z=k/4*Math.PI;}
 ball(g,p.gold,0,TOP+2.62,F+.05,.2,.24,.2);
 for(const side of [-1,1]){box(g,kit.stone,side*5.6,TOP+.55,F+.05,1.5,.6,.5);ball(g,p.gold,side*5.6,TOP+1,F+.05,.17,.2,.17);}
 // Marigold garland around the door arch and the marquee lantern on its iron bracket.
 const [lx,ly,lz]=E.marqueeLantern;
 box(g,kit.iron,lx,6.05,(F+lz)/2+.3,.09,.09,lz-F+.4);cylinder(g,kit.iron,lx,(6.05+ly+.55)/2,lz,.022,6.05-ly-.55);
 kit.lantern(g,lx,ly,lz,.42);
 // Domed towers on the two front corners give the house a skyline.
 for(const side of [-1,1]){
  const tx=side*(W-1.45),tz=F-1.45;
  box(g,plaster,tx,TOP+.75,tz,2.6,1.3,2.6);box(g,kit.stone,tx,TOP+1.42,tz,2.9,.14,2.9);
  for(const [dx,dz,ry] of [[0,1.31,0],[side*1.31,0,Math.PI/2]] as const){const arch=mesh(g,archFrameGeo(.7,.9,.1,.06),kit.stone,tx+dx,TOP+.2,tz+dz);arch.rotation.y=ry;const glow=mesh(g,new T.PlaneGeometry(.66,.84),p.window,tx+dx*1.004,TOP+.64,tz+dz*1.004);glow.rotation.y=ry*side;}
  kit.dome(g,tx,TOP+1.45,tz,.78,side<0?tile:blue);
 }
 // Tiled hip roof over the hall, so the house is not a flat lid from the overlook or the flight.
 const hipGeo=new T.ConeGeometry(Math.SQRT1_2,1,4,1,true);hipGeo.rotateY(Math.PI/4);
 const hip=mesh(g,hipGeo,kit.roof,0,TOP+1.1,-1.4,2*W-.6,1.5,19.4);hip.name='Opera tiled hip roof';
 box(g,kit.stone,0,TOP+.32,0,2*W+.6,.16,23.6);
 // West side, facing the procession court: pilasters, cornice and lit windows either side of the door.
 box(g,kit.stone,-W-.2,.55,-3.05,.1,1.1,16.9);box(g,kit.stone,-W-.3,TOP+.1,0,.5,.3,23.4);
 for(const z of [-11,-6.5,-2,2.5,9.5])box(g,kit.stone,-W-.22,TOP/2,z,.14,TOP,.5);
 const west=new T.Group();west.position.set(-W-.17,0,0);west.rotation.y=-Math.PI/2;g.add(west);
 for(const z of [-8.75,-4.25,.25]){kit.window(west,z,2.6,0,1.05,2.1,{grille:true});kit.window(west,z,7.3,0,.85,1.15,{shutters:true});}
 for(const z of [4.9,8.3])kit.wallLamp(west,z,3,0,.4);
 batchStaticElevation(g);
 return {group:g};
}
