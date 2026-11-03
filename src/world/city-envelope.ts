import * as T from 'three';
import type {Palette} from './materials';
import {arch,ball,box,cylinder} from './objects';

/** A grounded surrounding town, so looking away never reveals a floating set. */
export function buildCityEnvelope(parent:T.Group,p:Palette){
  const root=new T.Group();root.name='Continuous city surroundings';parent.add(root);
  // Four land parcels deliberately leave the real canal exposed below its banks.
  for(const [x,z,w,d] of [[-142.75,-50,314.5,700],[213.5,-50,373,700],[20.75,132.5,12.5,335],[20.75,-234.25,12.5,331.5]])box(root,p.stone,x,-.34,z,w,.4,d).userData.cityZone='city-ground';
  box(root,p.dark,20.75,-1.4,-51.75,12.5,.25,33.5);
  box(root,p.stone,20.75,-.6,-34.7,12.5,.9,1.3);
  arch(root,p,20.75,-2,-35.42,5.5,1.7);
  for(const x of [14.65,26.85]){
    box(root,p.terra,x,-.54,-51.75,.28,.78,33.5);
    box(root,p.cream,x,-.12,-51.75,.42,.08,33.5);
  }
  const colors=[p.ochre,p.rose,p.teal,p.blue,p.terra];
  function block(x:number,z:number,w:number,h:number,d:number,index:number,zone:string){
    const g=new T.Group();g.position.set(x,0,z);root.add(g);
    const color=colors[index%colors.length];
    box(g,p.stone,0,-.3,0,w+.35,.65,d+.35).userData.solid='city building foundation';
    box(g,color,0,h/2,0,w,h,d).userData.solid='surrounding city building';
    box(g,p.terra,0,.35,0,w+.03,.7,d+.03);
    box(g,p.cream,0,h-.12,0,w+.24,.18,d+.24);
    box(g,p.terra,0,h+.1,0,w+.4,.2,d+.4);
    for(const side of [-1,1]){
      box(g,color,side*(w/2-.12),h+.42,0,.24,.52,d);
      box(g,p.cream,side*(w/2-.12),h+.71,0,.3,.08,d+.06);
      box(g,color,0,h+.42,side*(d/2-.12),w,.52,.24);
      // Real backs and side windows are visible when the visitor turns around.
      for(let level=1.65;level<h-.8;level+=2.45){
        for(const xx of [-w*.27,w*.27]){
          box(g,p.cream,xx,level,side*(d/2+.025),.9,1.32,.1);
          box(g,p.window,xx,level,side*(d/2+.085),.72,1.13,.035);
          box(g,p.wood,xx,level,side*(d/2+.11),.045,1.16,.025);
        }
        box(g,p.cream,side*(w/2+.025),level,0,.1,1.32,.9);
        box(g,p.window,side*(w/2+.085),level,0,.035,1.13,.72);
      }
    }
    box(g,p.wood,0,1.2,d/2+.04,1.12,2.4,.09);
    box(g,p.cream,0,2.48,d/2+.1,1.4,.15,.18);
    box(g,p.gold,.36,1.2,d/2+.12,.055,.07,.035);
    if(index%3!==1){
      box(g,colors[(index+2)%5],w*.15,h+.9,-d*.13,w*.48,1.6,d*.52);
      box(g,p.terra,w*.15,h+1.78,-d*.13,w*.48+.2,.16,d*.52+.2);
      box(g,p.window,w*.15,h+.95,d*.14,.65,.75,.04);
    }
    g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone=zone;});
  }
  // Back lots between the original street and the family avenue are enclosed,
  // inhabited blocks rather than bare gaps beside the playable ground.
  for(const [i,z] of [-5,-16,-28].entries())block(16.4,z,6.8,6.3+i*1.7,7.2,i,'city-backlots');
  for(const [i,z] of [-8,-22].entries())block(10.7,z,3.2,5.5+i,5.1,i+3,'city-backlots');
  // Distant rows leave real street gaps. Fog softens distance, not missing land.
  let index=5;
  for(const z of [-72,-57,-42,-27,-12,4])block(-34.5,z,8.2,6.5+(index%4)*1.6,9,index++,'city-west');
  for(const x of [-22,-8,8,24,40,56,72,88])block(x,-88,9.4,7+(index%5)*1.7,9,index++,'city-south');
  for(const x of [-22,-8,8,24,40,56,72,88])block(x,18,9,7.5+(index%4)*1.9,8.5,index++,'city-north');
  for(const z of [-73,-56,-39,-22,-5,12])block(103,z,10,9+(index%4)*2,10,index++,'city-east');
  for(const x of [-8,13,35,57,79])block(x,39,11,11+(index%3)*2.4,10,index++,'city-far-north');
  for(const x of [-45,-25,0,25,50,78])block(x,-113,12,12+(index%4)*2.3,11,index++,'city-far-south');
  // Courtyard edges and planting give the surrounding blocks a finished base.
  for(const z of [-34,-1])box(root,p.terra,16.5,-.04,z,20,.16,.28);
  for(const [x,z] of [[21,-8],[21,-23],[11,-32],[-27,-34],[-27,-5],[78,6],[82,-76]]){
    const g=new T.Group();root.add(g);g.name='Surrounding courtyard tree';
    cylinder(g,p.terra,x,.12,z,.6,.38);cylinder(g,p.wood,x,1.5,z,.15,2.8);
    for(let i=0;i<5;i++){const a=i*2.4;ball(g,p.green,x+Math.sin(a)*.7,3.1+Math.cos(i)*.35,z+Math.cos(a)*.7,.9,.75,.9);}
    g.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='city-courtyards';});
  }
  for(const x of [-25,12,80])for(const z of [-75,3]){
    cylinder(root,p.iron,x,1.65,z,.055,3.4);
    box(root,p.flame,x,3.3,z,.2,.34,.2);box(root,p.iron,x,3.51,z,.3,.07,.3);
  }
}
