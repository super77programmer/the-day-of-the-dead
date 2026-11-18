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
 // Front: a stone basement storey, two floors of windows over a coloured piano nobile, giant
 // columns, then the entablature and attic that carry the house's name. The d40 front was written
 // for a 9.6 m wall; against main's 16 m hall the same bays were a bare plaster field, so the storeys
 // are stacked to the full height rather than the wall being left to show above the portico.
 for(const side of [-1,1]){
  // Both storeys stop at |x| 2.45, clear of the 4.4 m doorway: a panel reaching to 1.5 crossed the
  // opening and the house's own test found it blocking the threshold.
  box(g,kit.stone,side*7.275,.7,F+.2,9.65,1.4,.12);
  box(g,accent,side*7.275,2.6,F+.17,9.65,3.8,.04);
  for(const x of [4.9,7.3,9.7,11.3]){kit.window(g,side*x,2.5,F+.2,1.05,2.1,{grille:true});kit.window(g,side*x,6.6,F+.2,.95,1.55,{balcony:x===4.9||x===9.7});kit.window(g,side*x,10.7,F+.2,.95,1.5,{shutters:true});}
  kit.pots(g,side*10.2,4.3,F+.42,1.2);
  for(const y of [4.55,8.7])box(g,kit.stone,side*7.275,y,F+.3,9.65,.16,.34);
  kit.wallLamp(g,side*2.85,3.05,F+.2,.4);
 }
 for(const x of E.columns)kit.column(g,x,0,E.columnZ,6.1,.3);
 for(const x of [-W+.25,W-.25])box(g,kit.stone,x,TOP/2,F+.22,.5,TOP,.14);
 box(g,kit.stone,0,6.38,F+.42,2*W+.5,.5,1);box(g,kit.stone,0,6.7,F+.48,2*W+.8,.14,1.16);
 box(g,plaster,0,8.2,F+.17,2*W,2.9,.04);
 box(g,kit.stone,0,TOP+.1,F+.3,2*W+.7,.3,.9);
 // Name of the house on the attic, between the upper windows.
  // The name sits on the frieze over the portico, under a shallow marquee canopy: at the attic it was a
 // small plaque lost on a 16 m wall, and this is the one line of text that identifies the building.
 box(g,kit.stone,0,7.05,F+.55,2*W-.6,.34,1.4);
 box(g,kit.stone,0,8.0,F+.32,2*W-.6,.16,.5);
 sign(g,'Gran Teatro de los Recuerdos',0,7.6,F+.26,8.4,.95);
 for(const x of [-W+.9,W-.9])kit.lantern(g,x,6.75,F+.72,.24);
 // Curved gable with a lit rose window, and stepped shoulders either side.
 // The curved gable is kept shallow: the companion flight crosses the front at local y 19.8, and
 // tests/afterlife-remaster.test.mjs requires 1.2 m of air over the tallest ornament. A 2.5 m apex with
 // its finial reached 18.9 and left 0.75 m, so the crown is flattened into the entablature instead.
 const gableShape=new T.Shape();gableShape.moveTo(-4.7,0);gableShape.lineTo(4.7,0);gableShape.quadraticCurveTo(4.5,.85,2.6,.95);gableShape.quadraticCurveTo(1.2,1.85,0,1.9);gableShape.quadraticCurveTo(-1.2,1.85,-2.6,.95);gableShape.quadraticCurveTo(-4.5,.85,-4.7,0);
 const gable=mesh(g,new T.ExtrudeGeometry(gableShape,{depth:.5,bevelEnabled:false,curveSegments:8}),plaster,0,TOP+.25,F-.2);gable.name='Opera curved gable';
 mesh(g,ringGeo,kit.stone,0,TOP+1.05,F+.32,.64,.64,.5);mesh(g,new T.CircleGeometry(.56,20),p.window,0,TOP+1.05,F+.33);
 for(let k=0;k<4;k++){const spoke=box(g,kit.stone,0,TOP+1.05,F+.36,.05,1.1,.04);spoke.rotation.z=k/4*Math.PI;}
 ball(g,p.gold,0,TOP+2.05,F+.05,.16,.2,.16);
 for(const side of [-1,1]){box(g,kit.stone,side*5.6,TOP+.55,F+.05,1.5,.6,.5);ball(g,p.gold,side*5.6,TOP+1,F+.05,.17,.2,.17);}
 // Marigold garland around the door arch and the marquee lantern on its iron bracket.
 const [lx,ly,lz]=E.marqueeLantern;
 box(g,kit.iron,lx,6.05,(F+lz)/2+.3,.09,.09,lz-F+.4);cylinder(g,kit.iron,lx,(6.05+ly+.55)/2,lz,.022,6.05-ly-.55);
 kit.lantern(g,lx,ly,lz,.42);
 // Domed towers on the two front corners give the house a skyline.
 for(const side of [-1,1]){
  const tx=side*(W-1.45),tz=F-1.45;
  // Tower crowns are held at local y 18.3: the companion flight crosses the front at 19.8 and the
  // house's own test requires 1.2 m of air over the tallest ornament.
  box(g,plaster,tx,TOP+.5,tz,2.6,1.0,2.6);box(g,kit.stone,tx,TOP+1.05,tz,2.9,.14,2.9);
  for(const [dx,dz,ry] of [[0,1.31,0],[side*1.31,0,Math.PI/2]] as const){const arch=mesh(g,archFrameGeo(.7,.9,.1,.06),kit.stone,tx+dx,TOP+.16,tz+dz);arch.rotation.y=ry;const glow=mesh(g,new T.PlaneGeometry(.66,.84),p.window,tx+dx*1.004,TOP+.56,tz+dz*1.004);glow.rotation.y=ry*side;}
  kit.dome(g,tx,TOP+1.08,tz,.68,side<0?tile:blue);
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
