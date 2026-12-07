import * as T from 'three';
import {addHead,torsoGeo,neckGeo,sleeveGeo,cuffSleeveGeo,forearmGeo,handGeo,thighGeo,shinGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,sombreroGeo,hatBandGeo,pelvisGeo} from './anatomy';
import type {Palette} from './materials';
import {pomGeo} from './flora';
import {labelTexture} from './materials';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,14,10),cylGeo=new T.CylinderGeometry(1,1,1,12),petalGeo=new T.SphereGeometry(1,5,3),heroPetalGeo=new T.SphereGeometry(1,6,4),floralGeo=new T.SphereGeometry(1,8,5);
const flameGeo=(()=>{
  const g=new T.SphereGeometry(1,6,4),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),taper=y>0?Math.max(.18,1-y*.56):1;
    pos.setXYZ(i,pos.getX(i)*taper,y>0?y*1.18:y*.88,pos.getZ(i)*taper);
  }
  g.computeVertexNormals();return g;
})();
// Candle flames scale around the wick, rather than around their centre.
const candleFlameGeo=cloneGeometry(flameGeo).translate(0,.88,0);
export const isWickAnchoredFlame=(geometry:T.BufferGeometry)=>geometry===candleFlameGeo;
const seqIndexCache=new Map<number,T.BufferAttribute>();
/** Copies a geometry without re-running its generator: `SphereGeometry.clone()` first builds a default 32×16 sphere, then discards it. */
export function cloneGeometry(geo:T.BufferGeometry){return new T.BufferGeometry().copy(geo);}
export function ensureIndexed(geo:T.BufferGeometry){
  if(geo.index)return geo;
  const count=geo.attributes.position.count;
  let attr=seqIndexCache.get(count);
  if(!attr){
    const arr=count>65535?new Uint32Array(count):new Uint16Array(count);
    for(let i=0;i<count;i++)arr[i]=i;
    attr=new T.BufferAttribute(arr,1);
    seqIndexCache.set(count,attr);
  }
  geo.setIndex(attr);return geo;
}
const personMatCache=new WeakMap<Palette,{skins:T.MeshStandardMaterial[];hairs:T.MeshStandardMaterial[]}>();
const personBlouseGeo=new T.CylinderGeometry(.18,.145,.49,16);
const personDressGeo=new T.CylinderGeometry(.155,.38,.68,24);
const personTrimGeos=[-.52,-.63].map(y=>{const r=.155+(-y/.68)*.225;return {y,geo:new T.CylinderGeometry(r,r+.014,.045,24)};});
const personArmGeo=new T.CapsuleGeometry(.062,.19,4,9);
const personForearmGeo=new T.CapsuleGeometry(.043,.19,4,9);
const personThighGeo=new T.CapsuleGeometry(.068,.28,4,9);
const personShinGeo=new T.CapsuleGeometry(.054,.27,4,9);
export function batchRigid(group:T.Object3D,skip?:Set<T.Object3D>) {
  if(skip?.has(group))return;
  [...group.children].filter(c=>c.children.length&&!skip?.has(c)).forEach(c=>batchRigid(c,skip));
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)&&!skip?.has(child)){const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);}
  for(const [material,list] of batches){if(list.length<2)continue;const geos=list.map(m=>{m.updateMatrix();return ensureIndexed(cloneGeometry(m.geometry).applyMatrix4(m.matrix));});const geo=mergeGeometries(geos,false);if(geo){list.forEach(m=>group.remove(m));const result=new T.Mesh(geo,material);result.castShadow=true;result.receiveShadow=true;group.add(result);}geos.forEach(g=>g.dispose());}
}
export function mesh(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,sx=1,sy=sx,sz=sx) {const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
export function box(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {return mesh(parent,boxGeo,mat,x,y,z,w,h,d);}
export function ball(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,sx:number,sy=sx,sz=sx) {return mesh(parent,(mat as T.MeshBasicMaterial).toneMapped===false&&sx<.07?flameGeo:sx<.07&&sy<.07?petalGeo:sphereGeo,mat,x,y,z,sx,sy,sz);}
export function cylinder(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,h:number) {return mesh(parent,cylGeo,mat,x,y,z,r,h,r);}
export function line(parent:T.Object3D,mat:T.Material,points:T.Vector3[],r=.018) {return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length*4),r,5,false),mat,0,0,0);}
export function flower(parent:T.Object3D,p:Palette,x:number,y:number,z:number,r=.19,color:T.Material=p.orange,detailed=false) {
  for(let layer=0;layer<2;layer++)for(let i=0;i<8;i++){const a=i*Math.PI/4+layer*.35;const m=mesh(parent,detailed?heroPetalGeo:petalGeo,color,x+Math.cos(a)*r*.48,y+Math.sin(a)*r*.48,z+layer*r*.13,r*.44,r*.27,r*.3);m.rotation.z=a;}
  mesh(parent,floralGeo,p.yellow,x,y,z+r*.2,r*.27,r*.27,r*.2);
}
export function bouquet(parent:T.Object3D,p:Palette,x:number,y:number,z:number,r=.55) {
  cylinder(parent,p.terra,x,y+.18,z,r*.45,.36).userData.solid='flower pot';
  cylinder(parent,p.gold,x,y+.37,z,r*.49,.055);
  // A full head of cempasúchil: ruffled poms packed into a dome, a few magenta cockscombs among them.
  for(let i=0;i<19;i++){const a=i*2.4,rr=Math.sqrt(i/19)*r*1.05,size=r*(.30+(i%3)*.045);mesh(parent,pomGeo,i%6===0?p.pink:i%4===1?p.yellow:p.orange,x+Math.cos(a)*rr,y+.50+(1-rr/(r*1.05))*.30+Math.cos(i)*.03,z+Math.sin(a)*rr,size,size,size).rotation.set(Math.cos(a)*.5,i,Math.sin(a)*-.5);}
  for(let i=0;i<6;i++){const a=i*1.05;const m=mesh(parent,floralGeo,p.green,x+Math.cos(a)*r*.75,y+.42,z+Math.sin(a)*r*.6,.16,.35,.06);m.rotation.z=a;}
}
export function candle(parent:T.Object3D,p:Palette,x:number,y:number,z:number,h=.4) {
  cylinder(parent,p.terra,x,y+.016,z,.135,.032);
  cylinder(parent,p.gold,x,y+.038,z,.105,.032);
  cylinder(parent,p.wax,x,y+h/2+.045,z,.072,h);
  cylinder(parent,p.cream,x,y+h+.04,z,.078,.024);
  return mesh(parent,candleFlameGeo,p.flame,x,y+h+.052,z,.038,.088,.038);
}
export function sign(parent:T.Object3D,text:string,x:number,y:number,z:number,w=2,h=.7,rotation=0) {
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);
  const tex=labelTexture(text);box(g,new T.MeshStandardMaterial({map:tex,roughness:.8}),0,0,0,w,h,.075);return g;
}
export function frame(parent:T.Object3D,p:Palette,texture:T.Texture,x:number,y:number,z:number,w=.65,h=.85) {
  box(parent,p.wood,x,y,z,w+.14,h+.14,.09);box(parent,p.gold,x,y,z+.06,w+.06,h+.06,.025);
  return box(parent,new T.MeshStandardMaterial({map:texture,roughness:.85}),x,y,z+.08,w,h,.015);
}
export function chair(parent:T.Object3D,p:Palette,x:number,z:number,rotation=0) {
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;parent.add(g);
  g.userData.solid='chair';
  box(g,p.woodLight,0,.48,0,.55,.08,.55);
  for(const a of [-.22,.22])for(const b of [-.22,.22])box(g,p.wood,a,.24,b,.045,.5,.045);
  for(const a of [-.23,.23])box(g,p.wood,a,.94,-.23,.045,.9,.045);
  for(const y of [.85,1.1,1.32])box(g,p.woodLight,0,y,-.23,.5,.075,.04);
}
export function arch(parent:T.Object3D,p:Palette,x:number,y:number,z:number,width:number,height:number,rotation=0) {
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);
  box(g,p.cream,-width/2,height*.38,0,.25,height*.76,.3);box(g,p.cream,width/2,height*.38,0,.25,height*.76,.3);
  const curve=new T.EllipseCurve(0,height*.76,width/2,height*.24,0,Math.PI,false,0);
  line(g,p.cream,curve.getPoints(22).map(v=>new T.Vector3(v.x,v.y,0)),.14);return g;
}
type CalaveraRole='cream'|'gold'|'pink'|'paperTeal'|'orange'|'yellow'|'white'|'wood';
const calaveraTemplateCache=new Map<boolean,{role:CalaveraRole;geo:T.BufferGeometry}[]>();
function calaveraTemplate(miniature:boolean){
  let cached=calaveraTemplateCache.get(miniature);
  if(cached)return cached;
  const slots=new Map<T.Material,CalaveraRole>();
  const dummy=Object.fromEntries((['cream','gold','pink','paperTeal','orange','yellow','white','wood'] as const).map(k=>{
    const mat=new T.MeshStandardMaterial();slots.set(mat,k);return [k,mat];
  })) as unknown as Palette;
  const g=new T.Group();
  const s=new T.Shape();s.moveTo(0,1.55);s.bezierCurveTo(1.45,1.59,1.43,.32,1.08,-.33);s.bezierCurveTo(.96,-.57,.68,-.51,.63,-.85);s.lineTo(.61,-1.19);s.quadraticCurveTo(0,-1.48,-.61,-1.19);s.lineTo(-.63,-.85);s.bezierCurveTo(-.68,-.51,-.96,-.57,-1.08,-.33);s.bezierCurveTo(-1.43,.32,-1.45,1.59,0,1.55);
  for(const x of [-.58,.58]){const hole=new T.Path();hole.absellipse(x,.48,.39,.46,0,Math.PI*2,true,x>0?-.14:.14);s.holes.push(hole);}
  const nose=new T.Path();nose.moveTo(0,-.03);nose.lineTo(.15,-.42);nose.quadraticCurveTo(0,-.32,-.15,-.42);nose.closePath();s.holes.push(nose);
  let geo:T.BufferGeometry=new T.ExtrudeGeometry(s,{depth:.67,bevelEnabled:true,bevelSegments:miniature?2:6,steps:miniature?1:3,bevelSize:.14,bevelThickness:.19,curveSegments:miniature?10:40});
  geo.translate(0,0,-.5);
  if(!miniature)geo=new TessellateModifier(.16,5).modify(geo);
  // Round the front surface and temples without closing the actual eye tunnels.
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);pos.setZ(i,z+.22*Math.max(0,1-x*x/.98-y*y/3));}
  geo.deleteAttribute('normal');geo=mergeVertices(geo);geo.computeVertexNormals();mesh(g,geo,dummy.cream,0,0,0);
  // Raised piped icing, scalloped sockets, jewel-like floral decorations.
  const ringSteps=miniature?24:48;
  for(const x of [-.58,.58]) {
    const pts=Array.from({length:ringSteps+1},(_,i)=>{const a=i/ringSteps*Math.PI*2;return new T.Vector3(x+Math.cos(a)*.48,.48+Math.sin(a)*.55,.42);});
    line(g,dummy.gold,pts,.025);
    for(let i=0;i<18;i++){const a=i/18*Math.PI*2;ball(g,i%2?dummy.pink:dummy.paperTeal,x+Math.cos(a)*.46,.48+Math.sin(a)*.53,.45,.045,.065,.04);}
    line(g,dummy.pink,[new T.Vector3(x-.32,1.12,.38),new T.Vector3(x,1.3,.38),new T.Vector3(x+.32,1.12,.38)],.038);
  }
  flower(g,dummy,0,1.19,.4,.25,dummy.pink,!miniature);flower(g,dummy,0,.78,.45,.12,dummy.paperTeal,!miniature);
  for(const side of [-1,1]) {
    flower(g,dummy,side*.9,-.25,.4,.2,dummy.pink,!miniature);
    line(g,dummy.paperTeal,[new T.Vector3(side*.85,-.5,.4),new T.Vector3(side*.5,-.65,.4),new T.Vector3(side*.3,-.48,.45)],.025);
    for(let i=0;i<5;i++)ball(g,dummy.gold,side*(.85+i*.035),.95-i*.22,.39,.025);
  }
  for(let i=0;i<9;i++){const x=(i-4)*.126;const tooth=box(g,dummy.white,x,-.96+Math.abs(i-4)*.014,.48,.11,.28,.13);tooth.rotation.z=(i-4)*.025;}
  line(g,dummy.wood,[new T.Vector3(-.57,-.88,.5),new T.Vector3(0,-.93,.57),new T.Vector3(.57,-.88,.5)],.014);
  for(let i=0;i<9;i++){const a=Math.PI*.06+i/8*Math.PI*.88;flower(g,dummy,Math.cos(a)*1.02,1.27+Math.sin(a)*.48,.2,.27,i%3===0?dummy.pink:dummy.orange,!miniature);}
  for(const child of g.children.slice(1))child.position.z+=.23;
  batchRigid(g);
  cached=[];
  for(const child of g.children){
    if(child instanceof T.Mesh&&!Array.isArray(child.material)){
      const role=slots.get(child.material);
      if(role){child.updateMatrix();const baked=cloneGeometry(child.geometry).applyMatrix4(child.matrix);cached.push({role,geo:baked});}
    }
  }
  for(const mat of slots.keys())mat.dispose();
  calaveraTemplateCache.set(miniature,cached);
  return cached;
}
export function calavera(p:Palette,miniature=false) {
  const g=new T.Group();g.name='CalaveraThreshold';
  for(const {role,geo} of calaveraTemplate(miniature)){
    const m=new T.Mesh(geo,p[role]);m.castShadow=!miniature;
    // Avoid shadow-map acne on the close-up bevel while preserving its cast shadow.
    m.receiveShadow=miniature;g.add(m);
  }
  const eye=new T.Object3D();eye.name='EyePortalAnchor';eye.position.set(.58,.48,.35);g.add(eye);
  return g;
}
export function person(p:Palette,color:T.Material,hat=false,variant=0) {
  const g=new T.Group(),torso=new T.Group();g.add(torso);
  let cached=personMatCache.get(p);
  if(!cached){
    cached={
      skins:['#b77954','#d3a079','#955e45','#c08b63'].map(c=>new T.MeshStandardMaterial({color:c,roughness:.72})),
      hairs:['#3a261f','#1d1415'].map(c=>new T.MeshStandardMaterial({color:c,roughness:.62})),
    };
    personMatCache.set(p,cached);
  }
  const skin=cached.skins[variant%4],hair=cached.hairs[variant%3?1:0],accent=variant%2?p.pink:p.paperTeal;
  // Dancers are people in calavera face paint and festival dress: a sculpted head, tapered limbs, hands and shoes.
  mesh(torso,torsoGeo(1.3,!hat),color,0,0,0);mesh(torso,neckGeo,skin,0,1.375,0);
  const head=new T.Group();head.position.y=1.63;torso.add(head);
  const face=addHead(head,{skin,hair,paint:p.icing},{feminine:!hat,variant,moustache:hat&&variant%2===0,smile:.8});
  for(const side of [-1,1]){
    flower(face,p,side*.082,-.058,.104,.022,accent);
    for(let k=0;k<3;k++)ball(face,accent,side*(.046+Math.cos(k*1.05+.5)*.044),.016+Math.sin(k*1.05+.5)*.046,.106,.0075,.0075,.004);
  }
  ball(face,accent,0,.088,.112,.012,.016,.006);
  mesh(torso,cylGeo,p.gold,0,.905,0,.150,.062,.098);
  const skirt=new T.Group();skirt.position.y=.84;torso.add(skirt);
  if(!hat){
    mesh(skirt,skirtGeo(.68,.37),color,0,0,0);
    mesh(skirt,skirtBandGeo(.68,.37,.90,.985),p.gold,0,0,0);mesh(skirt,skirtBandGeo(.68,.37,.74,.80),accent,0,0,0);mesh(skirt,skirtBandGeo(.68,.37,.66,.69),p.gold,0,0,0);
    if(variant%3===0)mesh(torso,shawlGeo(1.3),variant%2?p.purple:p.paperTeal,0,0,0);
    else for(let i=0;i<5;i++)flower(torso,p,(i-2)*.05,1.275-Math.abs(i-2)*.012,.112-Math.abs(i-2)*.008,.03,i%2?p.pink:p.orange);
  }else{
    mesh(torso,pelvisGeo,p.dark,0,.875,0);
    // Charro jacket: short lapels, a line of gold buttons and a bow at the collar.
    for(const side of [-1,1]){const lapel=box(torso,p.gold,side*.052,1.2,.097,.014,.19,.012);lapel.rotation.z=-side*.2;for(let i=0;i<3;i++)ball(torso,p.gold,side*.105,1.06+i*.07,.082-i*.004,.011);}
    for(let i=0;i<4;i++)ball(torso,p.gold,0,1.0+i*.065,.099,.012);
    ball(torso,accent,-.035,1.355,.062,.034,.022,.012);ball(torso,accent,.035,1.355,.062,.034,.022,.012);ball(torso,p.gold,0,1.355,.068,.012);
  }
  const arms:T.Object3D[]=[],legs:T.Object3D[]=[],elbows:T.Object3D[]=[],knees:T.Object3D[]=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.21,1.3,0);torso.add(arm);mesh(arm,sleeveGeo,color,0,0,0);
    const elbow=new T.Group();elbow.position.y=-.255;arm.add(elbow);
    if(hat){mesh(elbow,cuffSleeveGeo,color,0,0,0);mesh(elbow,cylGeo,p.gold,0,-.215,0,.043,.02,.043);}else{mesh(elbow,forearmGeo,skin,0,0,0);mesh(arm,cylGeo,p.gold,0,-.262,0,.056,.022,.056);}
    mesh(elbow,side<0?handGeo.left:handGeo.right,skin,0,-.232,0);elbow.rotation.x=-.35;arm.rotation.z=side*.16;arms.push(arm);elbows.push(elbow);
    const leg=new T.Group();leg.position.set(side*.092,.84,0);g.add(leg);mesh(leg,hat?trouserThighGeo:thighGeo,hat?p.dark:skin,0,0,0);
    const knee=new T.Group();knee.position.y=-.39;leg.add(knee);mesh(knee,hat?trouserShinGeo:shinGeo,hat?p.dark:skin,0,0,0);
    if(hat)for(let i=0;i<4;i++)ball(knee,p.gold,side*.064,-.06-i*.075,0,.009);
    mesh(knee,shoeGeo,hat?p.wood:p.dark,0,-.44,0);legs.push(leg);knees.push(knee);
  }
  if(hat){mesh(face,sombreroGeo,p.dark,0,.105,-.01);mesh(face,hatBandGeo,p.gold,0,.105,-.01);flower(face,p,.13,.19,.11,.055,p.pink);}
  else for(let i=0;i<7;i++)flower(face,p,(i-3)*.043,.168-Math.abs(i-3)*.017,.078-Math.abs(i-3)*.012,.05,i%2?p.pink:p.orange);
  batchRigid(g);return {group:g,torso,head,skirt,arms,legs,elbows,knees};
}
