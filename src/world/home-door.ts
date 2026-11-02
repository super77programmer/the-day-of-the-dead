import * as T from 'three';
import {gsap} from 'gsap';
import type {Palette} from './materials';
import {ball,box} from './objects';

/** A reversible GSAP door sequence, scrubbed by the visitor's actual approach. */
export function buildHomeDoor(parent:T.Group,p:Palette){
  const group=new T.Group();group.name='The opening home doors';parent.add(group);
  const hinges=[-23.25,-18.75].map((z,i)=>{
    const hinge=new T.Group(),side=i===0?1:-1;hinge.position.set(-3.85,0,z);group.add(hinge);
    box(hinge,p.wood,0,1.53,side*1.11,.11,3.06,2.22);
    for(const y of [.64,1.7,2.54])box(hinge,p.woodLight,.065,y,side*1.11,.028,y===1.7?.88:.61,1.87);
    for(const dz of [.12,2.1])box(hinge,p.gold,.084,1.52,side*dz,.012,2.83,.025);
    ball(hinge,p.gold,.13,1.32,side*2.03,.055);
    return hinge;
  });
  const timeline=gsap.timeline({paused:true}).to(hinges[0].rotation,{y:-Math.PI*.49,duration:1.8,ease:'power2.inOut'},0).to(hinges[1].rotation,{y:Math.PI*.49,duration:1.8,ease:'power2.inOut'},.1);
  const bounds=hinges.map(()=>({name:'home door',minX:0,maxX:0,minZ:0,maxZ:0,minY:0,maxY:3.06})),box3=new T.Box3();
  return {bounds,update(camera:T.Vector3){
    const distance=Math.hypot(camera.x+3.85,(camera.z+21)*.45),openness=1-T.MathUtils.smoothstep(distance,2,6.7);
    timeline.progress(openness);group.visible=distance<22;group.updateMatrixWorld(true);
    hinges.forEach((hinge,i)=>{box3.setFromObject(hinge);Object.assign(bounds[i],{minX:box3.min.x,maxX:box3.max.x,minZ:box3.min.z,maxZ:box3.max.z});});
  }};
}
