import * as T from 'three';
import {gsap} from 'gsap';
import {labelTexture} from './materials';
import {ball,cylinder,mesh} from './objects';
import type {Palette} from './materials';
import {MEMORIAL} from './memorial-location.mjs';

/** An imagined gesture for this experience, not a claim about a traditional ritual. */
export function createLantern(scene:T.Scene,p:Palette,name:string,finale=false,finaleDuration=28) {
  const group=new T.Group();group.position.fromArray(MEMORIAL.launch);group.rotation.y=MEMORIAL.facing;scene.add(group);
  const paper=new T.MeshStandardMaterial({color:'#ffe0a4',emissive:'#f58135',emissiveIntensity:.5,roughness:.8,side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false});
  const profile=[new T.Vector2(.21,-.35),new T.Vector2(.3,-.18),new T.Vector2(.36,.13),new T.Vector2(.32,.4),new T.Vector2(.22,.48)];
  mesh(group,new T.LatheGeometry(profile,28),paper,0,0,0);
  const top=mesh(group,new T.CircleGeometry(.22,28),paper,0,.48,0);top.rotation.x=-Math.PI/2;
  const ring=mesh(group,new T.TorusGeometry(.215,.009,5,28),p.gold,0,-.35,0);ring.rotation.x=Math.PI/2;
  cylinder(group,p.iron,0,-.36,0,.025,.025);const fireMaterial=new T.MeshBasicMaterial({color:'#ff8e29',toneMapped:false});ball(group,fireMaterial,0,-.18,0,.055,.15,.055);ball(group,p.flame,0,-.23,0,.028,.09,.028);
  // Emissive paper and flame keep the precompiled scene light count unchanged.
  const texture=labelTexture(name,{background:'#8c452c',color:'#ffe8be',height:180,width:768,size:56});
  const label=mesh(group,new T.PlaneGeometry(.5,.13),new T.MeshBasicMaterial({map:texture,toneMapped:false}),0,-.02,.345);
  const state={attention:0,seconds:0};
  const timeline=gsap.timeline();
  if(finale){
    paper.opacity=.88;
    timeline.to(state,{seconds:finaleDuration,duration:finaleDuration,ease:'none'},0).to(state,{attention:1,duration:1.4,ease:'power2.inOut'},0);
    if(finaleDuration>28)timeline.to(paper,{opacity:0,duration:1.2},27.4);
  }
  else timeline.to(state,{attention:1,duration:1.2,ease:'power2.inOut'},0)
    .to(group.position,{y:48,x:MEMORIAL.launch[0]+1.8,z:MEMORIAL.launch[2]-5.5,duration:22,ease:'power1.in'},.8)
    .to(group.rotation,{z:.12,y:MEMORIAL.facing-.35,duration:9,ease:'sine.inOut',yoyo:true,repeat:1},.8)
    .to(state,{attention:0,duration:2,ease:'power2.inOut'},16)
    .to(paper,{opacity:0,duration:3},19);
  const ownedGeometry=new Set<T.BufferGeometry>();group.traverse(o=>{if(o instanceof T.Mesh){o.geometry=o.geometry.clone();ownedGeometry.add(o.geometry);}});
  return {group,state,label,timeline,dispose(){timeline.kill();group.removeFromParent();texture.dispose();ownedGeometry.forEach(g=>g.dispose());group.traverse(o=>{if(o instanceof T.Mesh&&o.material!==p.gold&&o.material!==p.iron&&o.material!==p.flame)(o.material as T.Material).dispose();});}};
}
