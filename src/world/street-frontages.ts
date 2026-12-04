import * as T from 'three';
import type {Palette} from './materials';
import {arch,ball,bouquet,box,cylinder,flower,sign} from './objects';
import {buildHomeRoof} from './entrance-home';

/** The guided street and its QA snapshot share the same frontages and flower arch. */
export function buildStreetFrontages(staticRoot:T.Group,p:Palette,plaster:T.MeshStandardMaterial){
  const facadePaints=new Map<T.Material,T.MeshStandardMaterial>();
  function building(side:number,z:number,color:T.Material,height=6.5,width=5.8,distance=4.25) {
    const g=new T.Group();g.name='Living street house · '+side+' / '+z;g.position.set(side*distance,0,z);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;staticRoot.add(g);
    let paint=facadePaints.get(color);if(!paint){paint=plaster.clone();paint.color.copy((color as T.MeshStandardMaterial).color).lerp(new T.Color('#ebd5b0'),.28);facadePaints.set(color,paint);}
    box(g,paint,0,height/2,-1.7,width,height,3.4).userData.solid='house';
    box(g,p.terra,0,.42,.035,width,.84,.08);box(g,p.cream,0,3.16,.08,width,.12,.18);
    box(g,p.cream,0,height-.1,.06,width+.2,.24,.26);box(g,p.terra,0,height+.1,-1.7,width+.3,.18,3.7);
    box(g,p.dark,0,1.23,.035,1.35,2.46,.065);arch(g,p,0,0,.1,1.45,2.75);
    for(const x of [-.5,-.25,0,.25,.5])box(g,p.wood,x,1.12,.09,.035,2.2,.07);
    ball(g,p.gold,.46,1.13,.2,.04);
    for(const x of [-1.8,1.8]) {
      box(g,p.cream,x,1.9,.04,.96,1.4,.09);box(g,p.window,x,1.9,.105,.79,1.2,.04);
      for(const dx of [-.27,0,.27])box(g,p.iron,x+dx,1.9,.18,.028,1.24,.04);
      box(g,p.iron,x,1.9,.18,.8,.035,.04);box(g,p.cream,x,1.15,.2,1.1,.1,.35);
    }
    for(const x of [-1.65,1.65]) {
      box(g,p.dark,x,4.62,.05,1.05,1.75,.08);box(g,p.window,x,4.62,.11,.8,1.55,.05);
      for(const dx of [-.48,.48])box(g,p.wood,x+dx,4.6,.15,.18,1.83,.12);
      box(g,p.cream,x,3.72,.4,1.55,.14,.85);
      for(let k=0;k<7;k++)cylinder(g,p.iron,x-.65+k*.216,4.06,.8,.018,.62);
      box(g,p.iron,x,4.38,.8,1.4,.035,.04);
      bouquet(g,p,x-.5,3.8,.55,.28);
    }
    buildHomeRoof(g,p,0,-1.7,width+.45,3.9,height+.30,.52,'street-house-roof');
    box(g,p.iron,-1.1,2.6,.35,.03,.03,.65);
    // Open iron lantern cage around glowing warm pane instead of opaque black cube
    box(g,p.window,-1.1,2.23,.65,.18,.34,.18);
    box(g,p.flame,-1.1,2.20,.65,.07,.15,.07);
    for(const yy of [2.04,2.42])box(g,p.iron,-1.1,yy,.65,.23,.035,.23);
    for(const lx of [-.10,.10])for(const lz of [-.10,.10])box(g,p.iron,-1.1+lx,2.23,.65+lz,.022,.39,.022);
    bouquet(g,p,-.97,.12,.5,.38);
    // Rear elevations are part of the town, visible from the canal and side lanes.
    for(const y of [1.85,4.55])for(const x of [-1.7,1.7]){
      box(g,p.cream,x,y,-3.46,.95,1.38,.12);box(g,p.window,x,y,-3.54,.76,1.18,.035);
      box(g,p.wood,x,y,-3.57,.045,1.2,.035);
    }
    for(const side of [-1,1])for(const y of [1.85,4.55]){
      box(g,p.cream,side*(width/2+.03),y,-1.7,.12,1.38,.95);box(g,p.window,side*(width/2+.11),y,-1.7,.035,1.18,.76);
    }
    return g;
  }
  const colors=[p.ochre,p.teal,p.rose,p.blue,p.terra];
  for(let i=0;i<5;i++){building(1,-6-i*5.9,colors[i],5.8+(i%3)*.6);if(i!==1&&i!==2&&i!==3)building(-1,-6-i*5.9,colors[(i+2)%5],6.4+(i%2)*.65,5.8,i===4?3.5:4.25);}
  sign(staticRoot,'CALLE DE LAS FLORES',-3.98,3,-6,2.2,.5,Math.PI/2);
  sign(staticRoot,'Panadería\nLa memoria',4.02,2.95,-12,1.9,.85,-Math.PI/2);
  // The welcome letters belong to a physical flower arch across the street.
  const span=6.1,height=4.35,spring=height*.76;
  const welcome=arch(staticRoot,p,0,0,-16.15,span,height);
  welcome.name='Welcome flower arch';
  for(const pillar of welcome.children.slice(0,2))pillar.userData.solid='welcome arch';
  for(const x of [-span/2,span/2])for(let y=.35;y<spring-.1;y+=.3)flower(welcome,p,x,y,.17,.18);
  for(let i=0;i<25;i++){const a=i/24*Math.PI;flower(welcome,p,Math.cos(a)*span/2,spring+Math.sin(a)*height*.24,.16,.21,i%5?p.orange:p.pink);}
  return {building,colors};
}
