import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,bouquet,candle,sign,batchRigid} from './objects';
import {memoryWindowPosition} from './memory-window-layout.mjs';
/** A memory vignette, not a second copy of the Living city. Kept within the isolated realm. */
export function createMemoryWindow(root:T.Group,p:Palette){
 const g=new T.Group();g.name='El Mirador · memories of the Living World';g.position.fromArray(memoryWindowPosition);g.rotation.y=Math.PI;root.add(g);// The vignettes face the visitor on the balcony, not the open sky behind.
 // A supported side bay joins the overlook slab. Keep the incoming bridge centre clear.
 box(g,p.stone,0,-.16,1,7.6,.32,4.8);
 box(g,p.terra,0,.55,0,7,1.1,1.5);box(g,p.gold,0,1.13,0,7.1,.08,1.55);
 const home=new T.Group();home.name='Memory of the family ofrenda';home.position.set(-1.8,1.17,0);g.add(home);
 box(home,p.cream,0,.7,-.32,2.5,1.4,.12);for(const x of [-1.2,1.2])box(home,p.ochre,x,.7,.08,.12,1.4,.8);box(home,p.terra,0,1.5,0,2.7,.18,1);
 box(home,p.wood,0,.3,.03,1.6,.6,.5);box(home,p.rose,0,.62,.04,1.7,.05,.55);box(home,p.gold,0,.97,-.20,.38,.48,.07);box(home,p.cream,0,.97,-.15,.28,.38,.02);
 for(const x of [-.6,.6]){candle(home,p,x,.66,.08,.2);bouquet(home,p,x,.66,-.2,.18);}
 const cemetery=new T.Group();cemetery.name='Memory of the cemetery vigil';cemetery.position.set(1.6,1.17,0);g.add(cemetery);
 for(let i=0;i<3;i++){const x=-.75+i*.8;box(cemetery,p.stone,x,.12,0,.6,.24,.9);box(cemetery,p.cream,x,.45,-.35,.5,.65,.12);candle(cemetery,p,x,.27,.24,.20);bouquet(cemetery,p,x,.3,-.05,.18);}
 for(const x of [-3.3,3.3]){cylinder(g,p.gold,x,1.55,-.48,.055,.9);}
 sign(g,'RECUERDOS DEL MUNDO VIVO',0,3,-.4,5,.4);batchRigid(g);
 return {root:g};
}
