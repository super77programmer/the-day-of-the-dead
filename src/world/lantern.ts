import * as T from 'three';
import {gsap} from 'gsap';
import {labelTexture} from './materials';
import {ball,cylinder,mesh} from './objects';
import type {Palette} from './materials';
import {MEMORIAL} from './memorial-location.mjs';

/** An imagined gesture for this experience, not a claim about a traditional ritual. */
export function createLantern(scene:T.Scene,p:Palette,name:string,finale=false,finaleDuration=28) {
  const group=new T.Group();group.position.fromArray(MEMORIAL.launch);group.rotation.y=MEMORIAL.facing;scene.add(group);
  // The paper body is opaque so the lantern reads as a solid object against any background; the warm light is a
  // separate core (flame below, glowing crown above). It only becomes transparent while it fades out of sight.
  const paper=new T.MeshStandardMaterial({name:'Lantern paper body',color:'#f3b765',emissive:'#d9611c',emissiveIntensity:.42,roughness:.82,side:T.DoubleSide,flatShading:true});
  const fading=()=>{const t=paper.opacity<.999;if(t!==paper.transparent){paper.transparent=t;paper.depthWrite=!t;paper.needsUpdate=true;}};
  const profile=[new T.Vector2(.21,-.35),new T.Vector2(.3,-.18),new T.Vector2(.36,.13),new T.Vector2(.32,.4),new T.Vector2(.22,.48)];
  mesh(group,new T.LatheGeometry(profile,12),paper,0,0,0);
  const top=mesh(group,new T.CircleGeometry(.22,12),paper,0,.48,0);top.rotation.x=-Math.PI/2;top.rotation.z=Math.PI/12;
  const crown=mesh(group,new T.TorusGeometry(.2,.022,5,12),new T.MeshBasicMaterial({name:'Lantern glow core',color:'#ffc266',toneMapped:false}),0,.49,0);crown.rotation.x=Math.PI/2;
  const ring=mesh(group,new T.TorusGeometry(.215,.009,5,28),p.gold,0,-.35,0);ring.rotation.x=Math.PI/2;
  cylinder(group,p.iron,0,-.36,0,.025,.025);const fireMaterial=new T.MeshBasicMaterial({name:'Lantern glow core',color:'#ff8e29',toneMapped:false});ball(group,fireMaterial,0,-.18,0,.055,.15,.055);ball(group,p.flame,0,-.23,0,.028,.09,.028);
  // Emissive paper and flame keep the precompiled scene light count unchanged.
  const texture=labelTexture(name,{background:'#8c452c',color:'#ffe8be',height:180,width:768,size:56});
  const label=mesh(group,new T.PlaneGeometry(.5,.13),new T.MeshBasicMaterial({map:texture,toneMapped:false}),0,-.02,.345);
  const state={attention:0,seconds:0};
  const timeline=gsap.timeline();
  if(finale){
    timeline.to(state,{seconds:finaleDuration,duration:finaleDuration,ease:'none'},0).to(state,{attention:1,duration:1.4,ease:'power2.inOut'},0);
    if(finaleDuration>28)timeline.to(paper,{opacity:0,duration:1.2,onUpdate:fading},27.4);
  }
  else timeline.to(state,{attention:1,duration:1.2,ease:'power2.inOut'},0)
    .to(group.position,{y:48,x:MEMORIAL.launch[0]+1.8,z:MEMORIAL.launch[2]-5.5,duration:22,ease:'power1.in'},.8)
    .to(group.rotation,{z:.12,y:MEMORIAL.facing-.35,duration:9,ease:'sine.inOut',yoyo:true,repeat:1},.8)
    .to(state,{attention:0,duration:2,ease:'power2.inOut'},16)
    .to(paper,{opacity:0,duration:3,onUpdate:fading},19);
  const ownedGeometry=new Set<T.BufferGeometry>();group.traverse(o=>{if(o instanceof T.Mesh){o.geometry=o.geometry.clone();ownedGeometry.add(o.geometry);}});
  return {group,state,label,timeline,paper,dispose(){timeline.kill();group.removeFromParent();texture.dispose();ownedGeometry.forEach(g=>g.dispose());group.traverse(o=>{if(o instanceof T.Mesh&&o.material!==p.gold&&o.material!==p.iron&&o.material!==p.flame)(o.material as T.Material).dispose();});}};
}
