import * as T from 'three';
import type {Palette} from './materials';
import {labelTexture} from './materials';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {residentTorsoGeometry} from './character-geometry.mjs';

const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,14,10),cylGeo=new T.CylinderGeometry(1,1,1,12),petalGeo=new T.SphereGeometry(1,5,3),heroPetalGeo=new T.SphereGeometry(1,6,4),floralGeo=new T.SphereGeometry(1,8,5);
const fenceCapGeo=new T.IcosahedronGeometry(1,0);
export function fenceCap(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number){return mesh(parent,fenceCapGeo,mat,x,y,z,.027,.038,.027);}
const residentTorso=residentTorsoGeometry();
const characterMaterials=new WeakMap<Palette,{skin:T.MeshStandardMaterial[];hair:T.MeshStandardMaterial[]}>();
function batchRigid(group:T.Object3D) {
  [...group.children].filter(c=>c.children.length).forEach(batchRigid);
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);}
  for(const [material,list] of batches){if(list.length<2)continue;const geos=list.map(m=>{m.updateMatrix();const geo=m.geometry.clone().applyMatrix4(m.matrix);if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));return geo;});const geo=mergeGeometries(geos,false);if(geo){list.forEach(m=>group.remove(m));const result=new T.Mesh(geo,material);result.castShadow=true;result.receiveShadow=true;group.add(result);}geos.forEach(g=>g.dispose());}
}
export function mesh(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,sx=1,sy=sx,sz=sx) {const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
export function box(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {return mesh(parent,boxGeo,mat,x,y,z,w,h,d);}
export function ball(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,sx:number,sy=sx,sz=sx) {return mesh(parent,sphereGeo,mat,x,y,z,sx,sy,sz);}
export function cylinder(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,h:number) {return mesh(parent,cylGeo,mat,x,y,z,r,h,r);}
export function line(parent:T.Object3D,mat:T.Material,points:T.Vector3[],r=.018) {return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length*4),r,5,false),mat,0,0,0);}
export function flower(parent:T.Object3D,p:Palette,x:number,y:number,z:number,r=.19,color:T.Material=p.orange,detailed=false) {
  for(let layer=0;layer<2;layer++)for(let i=0;i<8;i++){const a=i*Math.PI/4+layer*.35;const m=mesh(parent,detailed?heroPetalGeo:petalGeo,color,x+Math.cos(a)*r*.48,y+Math.sin(a)*r*.48,z+layer*r*.13,r*.44,r*.27,r*.3);m.rotation.z=a;}
  mesh(parent,floralGeo,p.yellow,x,y,z+r*.2,r*.27,r*.27,r*.2);
}
export function bouquet(parent:T.Object3D,p:Palette,x:number,y:number,z:number,r=.55) {
  cylinder(parent,p.terra,x,y+.2,z,r*.45,.4).userData.solid='flower pot';
  for(let i=0;i<9;i++){const a=i*2.4,rr=Math.sqrt(i/9)*r;flower(parent,p,x+Math.cos(a)*rr,y+.65+Math.cos(i)*.12,z+Math.sin(a)*rr,.18+(i%3)*.025);}
  for(let i=0;i<6;i++){const a=i*1.05;const m=mesh(parent,floralGeo,p.green,x+Math.cos(a)*r*.75,y+.4,z+Math.sin(a)*r*.6,.16,.35,.06);m.rotation.z=a;}
}
export function candle(parent:T.Object3D,p:Palette,x:number,y:number,z:number,h=.4) {
  cylinder(parent,p.gold,x,y+.025,z,.12,.05);cylinder(parent,p.wax,x,y+h/2+.04,z,.075,h);
  const flame=ball(parent,p.flame,x,y+h+.12,z,.036,.085,.036);return flame;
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
export function calavera(p:Palette,miniature=false) {
  const g=new T.Group();g.name='CalaveraThreshold';g.position.set(0,2.3,0);
  const portalGold=miniature?p.gold:new T.MeshStandardMaterial({color:'#ffc66c',emissive:'#ff941f',emissiveIntensity:.48,roughness:.45});
  const s=new T.Shape();s.moveTo(0,1.55);s.bezierCurveTo(1.45,1.59,1.43,.32,1.08,-.33);s.bezierCurveTo(.96,-.57,.68,-.51,.63,-.85);s.lineTo(.61,-1.19);s.quadraticCurveTo(0,-1.48,-.61,-1.19);s.lineTo(-.63,-.85);s.bezierCurveTo(-.68,-.51,-.96,-.57,-1.08,-.33);s.bezierCurveTo(-1.43,.32,-1.45,1.59,0,1.55);
  for(const x of [-.58,.58]){const hole=new T.Path();hole.absellipse(x,.48,.39,.46,0,Math.PI*2,true,x>0?-.14:.14);s.holes.push(hole);}
  const nose=new T.Path();nose.moveTo(0,-.03);nose.lineTo(.15,-.42);nose.quadraticCurveTo(0,-.32,-.15,-.42);nose.closePath();s.holes.push(nose);
  let geo:T.BufferGeometry=new T.ExtrudeGeometry(s,{depth:.67,bevelEnabled:true,bevelSegments:miniature?2:6,steps:miniature?1:3,bevelSize:.14,bevelThickness:.19,curveSegments:miniature?10:40});
  geo.translate(0,0,-.5);
  if(!miniature)geo=new TessellateModifier(.16,5).modify(geo);
  // Round the front surface and temples without closing the actual eye tunnels.
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);pos.setZ(i,z+.22*Math.max(0,1-x*x/.98-y*y/3));}
  geo.deleteAttribute('normal');geo=mergeVertices(geo);geo.computeVertexNormals();mesh(g,geo,p.cream,0,0,0);
  // Raised piped icing, scalloped sockets, jewel-like floral decorations.
  for(const x of [-.58,.58]) {
    const pts=Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return new T.Vector3(x+Math.cos(a)*.48,.48+Math.sin(a)*.55,.42);});
    line(g,portalGold,pts,.025);
    for(let i=0;i<18;i++){const a=i/18*Math.PI*2;ball(g,i%2?p.pink:p.paperTeal,x+Math.cos(a)*.46,.48+Math.sin(a)*.53,.45,.045,.065,.04);}
    line(g,p.pink,[new T.Vector3(x-.32,1.12,.38),new T.Vector3(x,1.3,.38),new T.Vector3(x+.32,1.12,.38)],.038);
  }
  flower(g,p,0,1.19,.4,.25,p.pink,!miniature);flower(g,p,0,.78,.45,.12,p.paperTeal,!miniature);
  for(const side of [-1,1]) {
    flower(g,p,side*.9,-.25,.4,.2,p.pink,!miniature);
    line(g,p.paperTeal,[new T.Vector3(side*.85,-.5,.4),new T.Vector3(side*.5,-.65,.4),new T.Vector3(side*.3,-.48,.45)],.025);
    for(let i=0;i<5;i++)ball(g,p.gold,side*(.85+i*.035),.95-i*.22,.39,.025);
  }
  for(let i=0;i<9;i++){const x=(i-4)*.126;const tooth=box(g,p.white,x,-.96+Math.abs(i-4)*.014,.48,.11,.28,.13);tooth.rotation.z=(i-4)*.025;}
  line(g,p.wood,[new T.Vector3(-.57,-.88,.5),new T.Vector3(0,-.93,.57),new T.Vector3(.57,-.88,.5)],.014);
  for(let i=0;i<9;i++){const a=Math.PI*.06+i/8*Math.PI*.88;flower(g,p,Math.cos(a)*1.02,1.27+Math.sin(a)*.48,.2,.27,i%3===0?p.pink:p.orange,!miniature);}
  for(const child of g.children.slice(1))child.position.z+=.23;
  const eye=new T.Object3D();eye.name='EyePortalAnchor';eye.position.set(.58,.48,.35);g.add(eye);batchRigid(g);return g;
}
export function person(p:Palette,color:T.Material,hat=false,variant=0) {
  const g=new T.Group(),torso=new T.Group();g.add(torso);
  let materials=characterMaterials.get(p);if(!materials){materials={skin:['#b77954','#d3a079','#955e45','#c08b63'].map(color=>new T.MeshStandardMaterial({color,roughness:.72})),hair:['#271a1a','#473127','#332a26'].map(color=>new T.MeshStandardMaterial({color,roughness:.8}))};characterMaterials.set(p,materials);}
  const skin=materials.skin[variant%4],hair=materials.hair[variant%3];
  mesh(torso,residentTorso,color,0,0,0);cylinder(torso,skin,0,1.41,0,.065,.14);
  const head=new T.Group();head.position.y=1.63;torso.add(head);
  ball(head,skin,0,0,0,.135,.19,.135);ball(head,hair,0,.055,-.027,.142,.16,.13);
  ball(head,skin,0,-.117,.02,.092,.065,.090);
  // The dancers are people wearing calavera face paint: noses, eyes, lips and ears remain human.
  ball(head,p.icing,0,-.015,.093,.115,.15,.057);
  for(const side of [-1,1]){
    ball(head,skin,side*.139,-.01,0,.025,.049,.027);
    ball(head,p.dark,side*.047,.015,.139,.036,.031,.012);ball(head,p.white,side*.047,.018,.15,.018,.012,.008);ball(head,p.wood,side*.047,.017,.157,.008,.009,.004);
    ball(head,p.white,side*.044,.022,.161,.0035,.0035,.002);
    ball(head,skin,side*.077,-.037,.093,.036,.028,.027);
    line(head,hair,[new T.Vector3(side*.024,.071,.14),new T.Vector3(side*.053,.078,.137),new T.Vector3(side*.08,.063,.125)],.009);
    flower(head,p,side*.079,-.06,.14,.026,variant%2?p.pink:p.paperTeal);
  }
  ball(head,skin,0,-.02,.16,.026,.04,.035);ball(head,p.rose,0,-.098,.14,.034,.009,.01);
  for(let i=0;i<4;i++){const lock=ball(head,hair,(i-1.5)*.054,.126-Math.sin(i+variant)*.014,.019,.048,.041,.07);lock.rotation.z=(i-1.5)*-.19;}
  for(let i=0;i<7;i++)box(head,p.dark,(i-3)*.017,-.099,.15,.005,.018,.006);
  cylinder(torso,p.gold,0,.91,0,.17,.075);
  const skirt=new T.Group();skirt.position.y=.84;torso.add(skirt);
  if(!hat){
    const dress=mesh(skirt,new T.CylinderGeometry(.155,.38,.68,24),color,0,-.34,0);dress.scale.z=.8;
    for(const y of [-.52,-.63]){const r=.155+(-y/.68)*.225;const trim=mesh(skirt,new T.CylinderGeometry(r,r+.014,.045,24),p.gold,0,y,0);trim.scale.z=.81;}
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const pleat=ball(skirt,color,Math.sin(a)*.2,-.38,Math.cos(a)*.17,.065,.31,.035);pleat.rotation.z=Math.sin(a)*.22;}
    for(const side of [-1,1]){ball(head,hair,side*.11,.08,-.09,.07,.09,.065);}
  }else{
    for(const side of [-1,1]){box(torso,p.gold,side*.15,1.17,.115,.025,.28,.018);for(let i=0;i<3;i++)ball(torso,p.gold,side*.15,1.1+i*.06,.14,.014);}
  }
  for(let i=0;i<4;i++)flower(torso,p,(i-1.5)*.065,1.29,.14,.036,i%2?p.pink:p.orange);
  const arms:T.Object3D[]=[],legs:T.Object3D[]=[],elbows:T.Object3D[]=[],knees:T.Object3D[]=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.21,1.3,0);torso.add(arm);mesh(arm,new T.CapsuleGeometry(.062,.19,4,9),color,0,-.12,0);
    const elbow=new T.Group();elbow.position.y=-.255;arm.add(elbow);mesh(elbow,new T.CapsuleGeometry(.043,.19,4,9),skin,0,-.12,0);ball(elbow,skin,0,-.27,.009,.041,.065,.027);ball(elbow,skin,side*.036,-.24,.02,.019,.035,.019);elbow.rotation.x=-.35;arm.rotation.z=side*.16;arms.push(arm);elbows.push(elbow);
    const leg=new T.Group();leg.position.set(side*.092,.84,0);g.add(leg);mesh(leg,new T.CapsuleGeometry(.068,.28,4,9),hat?p.dark:skin,0,-.18,0);
    const knee=new T.Group();knee.position.y=-.39;leg.add(knee);mesh(knee,new T.CapsuleGeometry(.054,.27,4,9),hat?p.dark:skin,0,-.17,0);ball(knee,p.wood,0,-.385,.035,.073,.055,.125);legs.push(leg);knees.push(knee);
  }
  if(hat){cylinder(head,p.dark,0,.24,0,.29,.032);cylinder(head,p.dark,0,.31,0,.15,.15);cylinder(head,p.gold,0,.27,0,.157,.028);flower(head,p,.12,.3,.12,.065,p.pink);}
  else for(let i=0;i<7;i++)flower(head,p,(i-3)*.044,.17+Math.sin(i*.5)*.04,.035,.055,i%2?p.pink:p.orange);
  batchRigid(g);return {group:g,torso,head,skirt,arms,legs,elbows,knees};
}
