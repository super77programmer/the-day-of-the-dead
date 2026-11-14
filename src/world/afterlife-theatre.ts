import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder} from './objects';

/** Seated side galleries leave the promenade and the central stage view open.
 * Shared scene materials let the plaza merge these pieces into its static batches. */
export function createAfterlifeTheatre(plaza:T.Group,p:Palette){
 const group=new T.Group();group.name='Teatro de los Recuerdos · audience and lighting';plaza.add(group);
 const spaces:{g:T.Group;radius:number}[]=[];
 const colors=[p.teal,p.rose,p.ochre,p.purple];
 for(const side of [-1,1])for(let row=0;row<4;row++){
  const seat=new T.Group();seat.name=`Theatre seated guest ${side<0?'west':'east'} ${row+1}`;
  seat.position.set(side*3.2,.08,-3.8+row*1.8);seat.rotation.y=Math.PI;group.add(seat);
  box(seat,p.wood,0,.43,0,.78,.10,.66);
  for(const x of [-.30,.30])for(const z of [-.24,.24])box(seat,p.wood,x,.21,z,.055,.42,.055);
  box(seat,p.wood,0,.77,-.27,.76,.46,.07);
  const color=colors[(row+(side>0?1:0))%colors.length];
  cylinder(seat,color,0,.78,0,.21,.52);
  ball(seat,p.cream,0,1.23,.015,.155,.18,.135);
  box(seat,p.cream,0,1.10,.10,.20,.09,.10);
  for(const x of [-.06,.06])ball(seat,p.dark,x,1.25,.128,.038,.044,.018);
  ball(seat,p.dark,0,1.18,.146,.021,.026,.012);
  for(const x of [-.07,0,.07])box(seat,p.white,x,1.095,.157,.035,.045,.015);
  for(const sideX of [-1,1]){
   cylinder(seat,color,sideX*.24,.77,.08,.065,.33);
   ball(seat,p.cream,sideX*.18,.58,.20,.055,.045,.06);
   box(seat,color,sideX*.12,.49,.20,.16,.15,.38);
   cylinder(seat,p.dark,sideX*.12,.26,.34,.065,.39);
   box(seat,p.dark,sideX*.12,.065,.40,.18,.12,.30);
  }
  spaces.push({g:seat,radius:.60});
 }
 // A physical source and supporting posts for the existing stage beam.
 const rig=new T.Group();rig.name='Theatre supported stage lighting';group.add(rig);
 for(const x of [-4.8,4.8]){
  const post=new T.Group();post.name='Theatre lighting support';post.position.set(x,0,-7.1);rig.add(post);
  box(post,p.stone,0,.13,0,.58,.26,.58);
  cylinder(post,p.iron,0,3.0,0,.075,6.0);
  spaces.push({g:post,radius:.42});
 }
 box(rig,p.iron,0,6.0,-7.1,9.75,.16,.20);
 for(const x of [-2.8,0,2.8]){
  const lamp=new T.Group();lamp.name='Theatre downward stage lamp';lamp.position.set(x,5.80,-7.1);rig.add(lamp);
  box(lamp,p.iron,0,.12,0,.08,.20,.08);
  cylinder(lamp,p.dark,0,-.05,0,.23,.24);
  cylinder(lamp,p.window,0,-.18,0,.18,.025);
 }
 return {group,spaces};
}
