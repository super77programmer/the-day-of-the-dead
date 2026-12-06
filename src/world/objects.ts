import * as T from 'three';
import {addHead,torsoGeo,neckGeo,sleeveGeo,cuffSleeveGeo,forearmGeo,handGeo,thighGeo,shinGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,sombreroGeo,hatBandGeo,pelvisGeo} from './anatomy';
import type {Palette} from './materials';
import {pomGeo} from './flora';
import {labelTexture,random} from './materials';
import {shopSignGlow} from './lighting';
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
// Candle bodies, dishes and collars are a few centimetres across: eight sides are
// indistinguishable from twelve at any distance a visitor can stand, and there are
// hundreds of them, so they get their own lighter cylinder.
const candleCylGeo=new T.CylinderGeometry(1,1,1,8);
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
  mesh(parent,candleCylGeo,p.terra,x,y+.016,z,.135,.032);
  mesh(parent,candleCylGeo,p.gold,x,y+.038,z,.105,.032);
  mesh(parent,candleCylGeo,p.wax,x,y+h/2+.045,z,.072,h);
  mesh(parent,candleCylGeo,p.cream,x,y+h+.04,z,.078,.024);
  const flame=mesh(parent,flameGeo,p.flame,x,y+h+.125,z,.038,.088,.038);return flame;
}
export function sign(parent:T.Object3D,text:string,x:number,y:number,z:number,w=2,h=.7,rotation=0,textureOptions:{background?:string;color?:string;width?:number;height?:number;size?:number}={}) {
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);
  const shopGlow=shopSignGlow(text),tex=labelTexture(text,shopGlow?{...textureOptions,color:textureOptions.color??shopGlow.color}:textureOptions);
  // Shop lettering carries a restrained cempasúchil-neon self-glow; no extra lamp or draw call.
  const face=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:shopGlow?.color??'#ffd9a0',emissiveIntensity:shopGlow?.intensity??.22,roughness:.78});
  box(g,face,0,0,0,w,h,.075);return g;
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
const calaveraTemplateCache=new Map<string,{role:CalaveraRole;geo:T.BufferGeometry;placement?:T.Matrix4}[]>();
function calaveraTemplate(miniature:boolean,repeatMotifs=false){
  const variant=miniature?(repeatMotifs?'repeat-miniature':'miniature'):'large';
  let cached=calaveraTemplateCache.get(variant);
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
  // The small crossing ornament uses the same petals, but shares one template
  // per individual flower instead of expanding every crown/cheek flower.
  const reusable=new Set<T.Object3D>();
  let sharedPetals:T.BufferGeometry|undefined,sharedSocket:T.BufferGeometry|undefined;
  const ornamentFlower=(x:number,y:number,z:number,r:number,material:T.Material)=>{
    if(!repeatMotifs){flower(g,dummy,x,y,z,r,material,!miniature);return;}
    if(!sharedPetals){
      const pieces:T.BufferGeometry[]=[];
      for(let l=0;l<2;l++)for(let i=0;i<8;i++){
        const angle=i*Math.PI/4+l*.35;
        pieces.push(cloneGeometry(petalGeo).scale(.44,.27,.3).rotateZ(angle)
          .translate(Math.cos(angle)*.48,Math.sin(angle)*.48,l*.13));
      }
      sharedPetals=mergeGeometries(pieces,false)!;
      pieces.forEach(piece=>piece.dispose());
    }
    reusable.add(mesh(g,sharedPetals,material,x,y,z,r));
    mesh(g,floralGeo,dummy.yellow,x,y,z+r*.2,r*.27,r*.27,r*.2);
  };
  const ringSteps=miniature?24:48;
  for(const x of [-.58,.58]) {
    const pts=Array.from({length:ringSteps+1},(_,i)=>{const a=i/ringSteps*Math.PI*2;return new T.Vector3(x+Math.cos(a)*.48,.48+Math.sin(a)*.55,.42);});
    if(repeatMotifs){
      if(!sharedSocket){
        const local=pts.map(pt=>pt.clone().sub(new T.Vector3(x,0,0)));
        sharedSocket=new T.TubeGeometry(new T.CatmullRomCurve3(local),Math.max(8,local.length*4),.025,5,false);
      }
      reusable.add(mesh(g,sharedSocket,dummy.gold,x,0,0));
    }else line(g,dummy.gold,pts,.025);
    for(let i=0;i<18;i++){const a=i/18*Math.PI*2;ball(g,i%2?dummy.pink:dummy.paperTeal,x+Math.cos(a)*.46,.48+Math.sin(a)*.53,.45,.045,.065,.04);}
    line(g,dummy.pink,[new T.Vector3(x-.32,1.12,.38),new T.Vector3(x,1.3,.38),new T.Vector3(x+.32,1.12,.38)],.038);
  }
  ornamentFlower(0,1.19,.4,.25,dummy.pink);ornamentFlower(0,.78,.45,.12,dummy.paperTeal);
  for(const side of [-1,1]) {
    ornamentFlower(side*.9,-.25,.4,.2,dummy.pink);
    line(g,dummy.paperTeal,[new T.Vector3(side*.85,-.5,.4),new T.Vector3(side*.5,-.65,.4),new T.Vector3(side*.3,-.48,.45)],.025);
    for(let i=0;i<5;i++)ball(g,dummy.gold,side*(.85+i*.035),.95-i*.22,.39,.025);
  }
  for(let i=0;i<9;i++){const x=(i-4)*.126;const tooth=box(g,dummy.white,x,-.96+Math.abs(i-4)*.014,.48,.11,.28,.13);tooth.rotation.z=(i-4)*.025;}
  line(g,dummy.wood,[new T.Vector3(-.57,-.88,.5),new T.Vector3(0,-.93,.57),new T.Vector3(.57,-.88,.5)],.014);
  for(let i=0;i<9;i++){const a=Math.PI*.06+i/8*Math.PI*.88;ornamentFlower(Math.cos(a)*1.02,1.27+Math.sin(a)*.48,.2,.27,i%3===0?dummy.pink:dummy.orange);}
  for(const child of g.children.slice(1))child.position.z+=.23;
  batchRigid(g,reusable);
  cached=[];
  for(const child of g.children){
    if(child instanceof T.Mesh&&!Array.isArray(child.material)){
      const role=slots.get(child.material);
      if(role){
        child.updateMatrix();
        if(reusable.has(child))cached.push({role,geo:child.geometry,placement:child.matrix.clone()});
        else cached.push({role,geo:cloneGeometry(child.geometry).applyMatrix4(child.matrix)});
      }
    }
  }
  for(const mat of slots.keys())mat.dispose();
  calaveraTemplateCache.set(variant,cached);
  return cached;
}
export function calavera(p:Palette,miniature=false,repeatMotifs=false) {
  const g=new T.Group();g.name='CalaveraThreshold';
  for(const {role,geo,placement} of calaveraTemplate(miniature,miniature&&repeatMotifs)){
    const m=new T.Mesh(geo,p[role]);m.castShadow=!miniature;
    // Avoid shadow-map acne on the close-up bevel while preserving its cast shadow.
    m.receiveShadow=miniature;g.add(m);
    if(placement){
      placement.decompose(m.position,m.quaternion,m.scale);
      m.userData.reuseDenseStatic=true;
    }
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

// ---------------------------------------------------------------------------
// Shared festival props. Each template is baked once into a single
// vertex-coloured geometry, so a whole display draws as one instanced mesh and
// no prop needs a material (or a texture) of its own.
// ---------------------------------------------------------------------------
const propMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide});
propMaterial.name='Festival prop vertex colours';
const templateCache=new Map<string,T.BufferGeometry>();
const materialColor=(material:T.Material)=>{const c=(material as T.MeshStandardMaterial).color;return c?new T.Color(c):new T.Color('#ffffff');};
function tint(geo:T.BufferGeometry,color:T.ColorRepresentation){
  const c=new T.Color(color),n=geo.attributes.position.count,arr=new Float32Array(n*3);
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}
  geo.setAttribute('color',new T.BufferAttribute(arr,3));return geo;
}
function piece(geo:T.BufferGeometry,color:T.ColorRepresentation,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
  const g=ensureIndexed(cloneGeometry(geo));
  if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);
  g.scale(sx,sy,sz);g.translate(x,y,z);
  return tint(g,color);
}
function bakeTemplate(key:string,build:()=>T.BufferGeometry[]){
  let geo=templateCache.get(key);
  if(!geo){
    // Templates are untextured, so every part is reduced to indexed position + normal + colour.
    const parts=build().map(part=>{ensureIndexed(part);part.deleteAttribute('uv');return part;}),merged=mergeGeometries(parts,false);
    parts.forEach(g=>g.dispose());
    if(!merged)throw new Error(`prop template ${key} did not merge`);
    geo=merged;templateCache.set(key,geo);
  }
  return geo;
}
/** Collapse a small built prop into one vertex-coloured mesh: its materials become vertex colours. */
export function bakeColored(group:T.Object3D){
  group.updateMatrixWorld(true);
  const inverse=new T.Matrix4().copy(group.matrixWorld).invert(),parts:T.BufferGeometry[]=[],meshes:T.Mesh[]=[];
  group.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&!Array.isArray(o.material))meshes.push(o);});
  for(const m of meshes){
    const g=ensureIndexed(cloneGeometry(m.geometry));
    for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal'&&name!=='uv')g.deleteAttribute(name);
    m.updateWorldMatrix(true,false);
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    parts.push(tint(g,materialColor(m.material as T.Material)));
  }
  for(const m of meshes)m.parent?.remove(m);
  const merged=mergeGeometries(parts,false);
  parts.forEach(g=>g.dispose());
  if(!merged)return null;
  const result=new T.Mesh(merged,propMaterial);result.castShadow=false;result.receiveShadow=true;group.add(result);
  return result;
}
type PropSpot={x:number;y:number;z:number;s?:number;ry?:number};
// `spots` are in the local space of `parent`; `root` is the builder's own group, which sits at
// the origin, and is where the batch is attached. The neighborhood builder re-parents every
// static InstancedMesh to its own root, so the batch keeps an identity transform and the
// parent's transform is baked into the instances. Always pass the builder's group as `root`.
function toRootMatrix(parent:T.Object3D,root:T.Object3D){
  parent.updateWorldMatrix(true,false);
  if(root===parent)return new T.Matrix4();
  root.updateWorldMatrix(true,false);
  return new T.Matrix4().copy(root.matrixWorld).invert().multiply(parent.matrixWorld);
}
function placeInstanced(parent:T.Object3D,geometry:T.BufferGeometry,spots:PropSpot[],name:string,root:T.Object3D){
  const im=new T.InstancedMesh(geometry,propMaterial,Math.max(1,spots.length)),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),toRoot=toRootMatrix(parent,root);
  spots.forEach((spot,i)=>{e.set(0,spot.ry??0,0);q.setFromEuler(e);p.set(spot.x,spot.y,spot.z);const k=spot.s??1;s.set(k,k,k);m.compose(p,q,s).premultiply(toRoot);im.setMatrixAt(i,m);});
  im.count=spots.length;im.name=name;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.computeBoundingBox();root.add(im);
  return im;
}
const SKULL_COLORS={icing:'#fbf2e2',socket:'#2a1b24',pink:'#e83c78',teal:'#46b5a4'};
/** A calavera de azúcar: iced skull, dark sockets and nose, piped flower and cheek dots. 116 triangles. */
export function sugarSkullGeometry(variant=0){
  return bakeTemplate('sugar-skull-'+variant,()=>{
    const flower=variant%2?SKULL_COLORS.teal:SKULL_COLORS.pink,cheek=variant%2?SKULL_COLORS.pink:SKULL_COLORS.teal;
    return [
      piece(new T.SphereGeometry(1,6,4),SKULL_COLORS.icing,0,.73,0,.50,.46,.54),
      piece(new T.SphereGeometry(1,5,3),SKULL_COLORS.icing,0,.27,.12,.33,.27,.36),
      piece(new T.OctahedronGeometry(1,0),SKULL_COLORS.socket,-.20,.69,.46,.15,.17,.10),
      piece(new T.OctahedronGeometry(1,0),SKULL_COLORS.socket,.20,.69,.46,.15,.17,.10),
      piece(new T.OctahedronGeometry(1,0),SKULL_COLORS.socket,0,.50,.53,.06,.09,.05),
      piece(new T.BoxGeometry(1,1,1),SKULL_COLORS.socket,0,.21,.45,.30,.035,.05),
      piece(new T.OctahedronGeometry(1,0),flower,0,.97,.43,.11,.11,.05),
      piece(new T.OctahedronGeometry(1,0),cheek,-.33,.49,.35,.055,.055,.04),
      piece(new T.OctahedronGeometry(1,0),cheek,.33,.49,.35,.055,.055,.04),
    ];
  });
}
export function sugarSkulls(parent:T.Object3D,spots:PropSpot[],variant=0,name:string,root:T.Object3D){return placeInstanced(parent,sugarSkullGeometry(variant),spots,name,root);}
/** Pan de muerto: a domed loaf, a top knob and the crossed bones that give it its name. 100 triangles. */
export function panDeMuertoGeometry(){
  return bakeTemplate('pan-de-muerto',()=>[
    piece(new T.SphereGeometry(1,8,4,0,Math.PI*2,0,Math.PI/2),'#b66c31',0,0,0,1,.62,1),
    piece(new T.SphereGeometry(1,5,3),'#b66c31',0,.66,0,.24,.20,.24),
    piece(new T.BoxGeometry(1,1,1),'#fae7c3',0,.40,0,1.52,.12,.20),
    piece(new T.BoxGeometry(1,1,1),'#fae7c3',0,.40,0,.20,.12,1.52),
  ]);
}
export function panDeMuertoBatch(parent:T.Object3D,spots:PropSpot[],name:string,root:T.Object3D){return placeInstanced(parent,panDeMuertoGeometry(),spots,name,root);}
/** A ruffled cempasúchil bloom at 36 triangles, for garlands and swags that would cost 216 each with bloom(). */
export const pomLiteGeometry=(()=>{
  const g=new T.SphereGeometry(1,6,4),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x),r=1+.14*Math.sin(a*5+y*6);pos.setXYZ(i,x*r,Math.max(-.3,y)*.7,z*r);}
  g.computeVertexNormals();return g;
})();
/** Instanced blooms at [x,y,z,radius] spots, alternating between the given materials: one draw per material. */
export function marigolds(parent:T.Object3D,materials:T.Material[],spots:[number,number,number,number][],name:string,seed:number,root:T.Object3D){
  const rng=random(seed),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),toRoot=toRootMatrix(parent,root);
  return materials.map((material,slot)=>{
    const mine=spots.filter((_,i)=>i%materials.length===slot),im=new T.InstancedMesh(pomLiteGeometry,material,Math.max(1,mine.length));
    mine.forEach(([x,y,z,r],i)=>{e.set((rng()-.5)*.6,rng()*6.283,(rng()-.5)*.6);q.setFromEuler(e);p.set(x,y,z);s.set(r,r,r);m.compose(p,q,s).premultiply(toRoot);im.setMatrixAt(i,m);});
    im.count=mine.length;im.name=name;im.castShadow=false;im.receiveShadow=false;im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.computeBoundingBox();root.add(im);
    return im;
  });
}
/** A four-blade papel picado pinwheel (remolino) that spins about its own z axis. */
export function pinwheel(parent:T.Object3D,x:number,y:number,z:number,s=1){
  const geo=bakeTemplate('pinwheel',()=>{
    const blade=new T.Shape();blade.moveTo(0,0);blade.lineTo(.52,.05);blade.lineTo(.30,.44);blade.closePath();
    const bladeGeo=new T.ShapeGeometry(blade);
    return ['#e83c78','#46b5a4','#f29821','#813f8b'].map((color,i)=>piece(bladeGeo,color,0,0,0,1,1,1,0,0,i*Math.PI/2))
      .concat([piece(new T.CircleGeometry(.075,6),'#fff0cc',0,0,.012)]);
  });
  const m=new T.Mesh(geo,propMaterial);m.position.set(x,y,z);m.scale.setScalar(s);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;
}
/** Monarch butterflies circling the given anchors: one instanced draw, wings folded by scaling each instance. */
export function butterflies(parent:T.Object3D,name:string,count:number,anchors:{x:number;y:number;z:number;r:number;h:number}[],size=.1){
  const geo=bakeTemplate('butterfly',()=>{
    const pos:number[]=[],col:number[]=[],orange=new T.Color('#f28c1e'),dark=new T.Color('#2a1b24');
    const v=(x:number,y:number,z:number,c:T.Color)=>{pos.push(x,y,z);col.push(c.r,c.g,c.b);};
    // Wing triangles are wound so their front face looks up; the material is double sided.
    for(const side of [-1,1]){
      const fore:[number,number,T.Color][]=[[0,.32,orange],[side*.78,-.04,orange],[side,.52,dark]];
      const hind:[number,number,T.Color][]=[[0,.08,orange],[side*.42,-.62,dark],[side*.78,-.04,orange]];
      for(const [x,z,c] of side<0?fore:fore.slice().reverse())v(x,0,z,c);
      for(const [x,z,c] of side<0?hind:hind.slice().reverse())v(x,0,z,c);
    }
    v(-.06,.42,0,dark);v(.06,.42,0,dark);v(0,-.5,0,dark);
    const g=new T.BufferGeometry(),normal=new Float32Array(pos.length);
    for(let i=1;i<normal.length;i+=3)normal[i]=1;
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return [g];
  });
  const im=new T.InstancedMesh(geo,propMaterial,count),center=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),s=new T.Vector3(),at=new T.Vector3();
  im.name=name;im.castShadow=false;im.receiveShadow=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);
  anchors.forEach(a=>center.add(at.set(a.x,a.y,a.z)));center.multiplyScalar(1/Math.max(1,anchors.length));
  let radius=0;anchors.forEach(a=>{radius=Math.max(radius,center.distanceTo(at.set(a.x,a.y,a.z))+a.r+a.h);});
  im.boundingSphere=new T.Sphere(center,radius+size*2);
  parent.add(im);
  const pose=(time:number)=>{
    for(let i=0;i<count;i++){
      const a=anchors[i%anchors.length],ph=i*2.399,ang=time*(.55+(i%4)*.13)+ph,rad=a.r*(.55+.45*Math.sin(time*.31+ph));
      const flap=Math.abs(Math.sin(time*(9+(i%3)*2.3)+ph));
      e.set(Math.sin(time*1.7+ph)*.25,Math.atan2(-Math.sin(ang)*rad,Math.cos(ang)*rad),0);q.setFromEuler(e);
      p.set(a.x+Math.cos(ang)*rad,a.y+Math.sin(time*1.1+ph*1.7)*a.h,a.z+Math.sin(ang)*rad);
      s.set(size*(.18+.82*flap),size,size);
      m.compose(p,q,s);im.setMatrixAt(i,m);
    }
    im.instanceMatrix.needsUpdate=true;
  };
  pose(0);
  return {mesh:im,pose};
}
/** Thin rising steam or incense smoke: one Points draw, posed from the caller's update. */
export function risingSteam(parent:T.Object3D,name:string,x:number,y:number,z:number,count=14,color='#ffe2b0',rise=1.25,spread=.14){
  const pos=new Float32Array(count*3),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  const points=new T.Points(geo,new T.PointsMaterial({color,size:.11,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));
  points.name=name;points.frustumCulled=false;parent.add(points);
  const pose=(time:number)=>{
    for(let i=0;i<count;i++){
      const ph=((i/count)+time*.24)%1;
      pos[i*3]=x+Math.sin(time*2.1+i*1.7)*spread*ph;pos[i*3+1]=y+ph*rise;pos[i*3+2]=z+Math.cos(time*1.8+i*1.3)*spread*ph;
    }
    geo.attributes.position.needsUpdate=true;
  };
  pose(0);
  return {points,pose};
}
/**
 * A timber market stall: four posts, a serving counter with a cloth, a striped
 * awning, two back shelves and a hanging sign. Local +z is the customer side;
 * the vendor stands at local z≈-0.12. Callers dress the counter and shelves.
 */
export function marketStall(parent:T.Object3D,o:{name:string;title:string;x:number;z:number;angle:number;width?:number;awning:T.Material[];wood:T.Material;woodLight:T.Material;cloth:T.Material}){
  const W=o.width??2.6,stall=new T.Group();stall.name=o.name;stall.position.set(o.x,0,o.z);stall.rotation.y=o.angle;parent.add(stall);
  const solid=(object:T.Object3D,label:string)=>{object.userData.solid=label;return object;};
  for(const sx of [-(W/2-.05),W/2-.05])for(const sz of [-.65,.60])solid(box(stall,o.wood,sx,1.2,sz,.09,2.4,.09),`${o.name} post`);
  solid(box(stall,o.wood,0,.48,.42,W-.10,.96,.50),`${o.name} counter`);
  box(stall,o.woodLight,0,.99,.42,W+.10,.07,.60);
  box(stall,o.cloth,0,.74,.685,W-.10,.46,.02);
  const slats=Math.max(4,Math.round(W/.44));
  for(let i=0;i<slats;i++){const slat=box(stall,o.awning[i%o.awning.length],-W/2+(i+.5)*W/slats,2.47,-.02,W/slats,.05,1.56);slat.rotation.x=.16;}
  box(stall,o.wood,0,2.34,.76,W,.07,.07);
  for(const y of [1.25,1.70])box(stall,o.wood,0,y,-.65,W-.30,.05,.30);
  sign(stall,o.title,0,2.14,.78,W-.24,.34,0,{width:512,height:128,size:40});
  return stall;
}

// A leaf with eight triangles that still shades like the builder's 80-triangle blob.
const leafLiteGeometry=(()=>{
  const g=new T.OctahedronGeometry(1,0),pos=g.attributes.position,norm=g.attributes.normal,v=new T.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();norm.setXYZ(i,v.x,v.y,v.z);}
  return g;
})();
/**
 * Trades the town builder's per-flower meshes for instanced low-poly ones: a five-petal
 * bloom (216 triangles in six meshes) becomes one ruffled bloom plus a yellow eye (44
 * triangles, no meshes), an 80-triangle leaf blob becomes an 8-triangle leaf, and an
 * 80-triangle stem tube becomes a 12-triangle bar. Colours, sizes and positions are kept,
 * so the static flower layer drops to about a quarter of its triangles and loses thousands
 * of meshes before the neighborhood builder batches anything.
 */
export function slimFlowers(root:T.Object3D,p:Palette,leafMaterials:T.Material[],stemMaterials:T.Material[]=leafMaterials,maxLeafSize=.32){
  root.updateMatrixWorld(true);
  const toRoot=new T.Matrix4().copy(root.matrixWorld).invert(),at=new T.Vector3(),quat=new T.Quaternion(),scl=new T.Vector3(),up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3();
  const isPetalSphere=(g:T.BufferGeometry)=>{const prm=(g as T.SphereGeometry).parameters;return !!prm&&prm.widthSegments===6&&prm.heightSegments===4&&prm.radius===1;};
  type Part={mesh:T.Mesh;at:T.Vector3};type Baked={mesh:T.Mesh;matrix:T.Matrix4;material:T.Material};
  const parts:Part[]=[],leaves:Baked[]=[],stems:Baked[]=[],leafSet=new Set(leafMaterials),stemSet=new Set(stemMaterials);
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||Array.isArray(o.material))return;
    const g=o.geometry,mat=o.material as T.Material;
    if(isPetalSphere(g)){
      // Flames share the petal sphere's segments; only painted petals take part.
      if(mat!==p.flame&&!(mat instanceof T.MeshBasicMaterial)){o.matrixWorld.decompose(at,quat,scl);parts.push({mesh:o,at:at.clone()});}
      return;
    }
    if(!leafSet.has(mat)&&!stemSet.has(mat))return;
    const prm=(g as T.IcosahedronGeometry).parameters;
    if(g.type==='IcosahedronGeometry'&&prm&&prm.detail===1&&prm.radius===1&&leafSet.has(mat)){
      o.matrixWorld.decompose(at,quat,scl);
      if(Math.max(scl.x,scl.y,scl.z)<maxLeafSize)leaves.push({mesh:o,matrix:o.matrixWorld.clone(),material:mat});
    }else if(g.type==='TubeGeometry'&&stemSet.has(mat)){
      const tube=g as T.TubeGeometry,path=tube.parameters.path as T.CatmullRomCurve3;
      if(tube.parameters.radius<=.012&&path.points?.length===2){
        a.copy(path.points[0]).applyMatrix4(o.matrixWorld);b.copy(path.points[1]).applyMatrix4(o.matrixWorld);
        const r=tube.parameters.radius;
        quat.setFromUnitVectors(up,b.clone().sub(a).normalize());
        stems.push({mesh:o,matrix:new T.Matrix4().compose(a.add(b).multiplyScalar(.5),quat,new T.Vector3(r*2,a.distanceTo(b),r*2)),material:mat});
      }
    }
  });
  const cell=.5,grid=new Map<string,Part[]>(),yellowGrid=new Map<string,{part:Part;r:number;scale:number}[]>(),used=new Set<T.Mesh>();
  const cellKey=(at:T.Vector3)=>`${Math.floor(at.x/cell)},${Math.floor(at.y/cell)},${Math.floor(at.z/cell)}`;
  for(const part of parts){const key=cellKey(part.at);let bucket=grid.get(key);if(!bucket){bucket=[];grid.set(key,bucket);}bucket.push(part);}
  // A bloom's eye is the smallest yellow sphere in its cluster; the yellow petals of a yellow
  // bloom are larger, so they are never mistaken for eyes.
  for(const part of parts){
    if(part.mesh.material!==p.yellow)continue;
    part.mesh.matrixWorld.decompose(at,quat,scl);
    const scale=Math.max(scl.x,scl.z),r=scale/.32;let eye=true;
    for(let dx=-1;dx<=1&&eye;dx++)for(let dy=-1;dy<=1&&eye;dy++)for(let dz=-1;dz<=1&&eye;dz++)
      for(const other of grid.get(`${Math.floor(part.at.x/cell)+dx},${Math.floor(part.at.y/cell)+dy},${Math.floor(part.at.z/cell)+dz}`)??[]){
        if(other===part||other.mesh.material!==p.yellow)continue;
        other.mesh.matrixWorld.decompose(at,quat,scl);
        if(Math.max(scl.x,scl.z)<scale*.95&&other.at.distanceToSquared(part.at)<r*r*.25){eye=false;break;}
      }
    if(eye){const key=cellKey(part.at);let bucket=yellowGrid.get(key);if(!bucket){bucket=[];yellowGrid.set(key,bucket);}bucket.push({part,r,scale});}
  }
  // Every petal joins its nearest eye, so overlapping blooms in a full pot each keep their own ring.
  const rings=new Map<Part,Part[]>();
  for(const petal of parts){
    if(used.has(petal.mesh))continue;
    let best:{part:Part;r:number}|null=null,bestDistance=Infinity;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)
      for(const eye of yellowGrid.get(`${Math.floor(petal.at.x/cell)+dx},${Math.floor(petal.at.y/cell)+dy},${Math.floor(petal.at.z/cell)+dz}`)??[]){
        const distance=petal.at.distanceToSquared(eye.part.at);
        if(distance<=eye.r*eye.r*.81&&distance<bestDistance){best=eye;bestDistance=distance;}
      }
    if(best&&best.part!==petal){const ring=rings.get(best.part)??[];ring.push(petal);rings.set(best.part,ring);}
  }
  const blooms=new Map<T.Material,T.Matrix4[]>(),eyes:T.Matrix4[]=[],rng=random(7);
  for(const [center,near] of rings){
    // A bloom is one eye with its ring of five petals; anything else is left alone.
    if(near.length<4||near.length>6)continue;
    const tally=new Map<T.Material,number>();for(const part of near)tally.set(part.mesh.material as T.Material,(tally.get(part.mesh.material as T.Material)??0)+1);
    const material=[...tally.entries()].sort((x,y)=>y[1]-x[1])[0][0];
    center.mesh.matrixWorld.decompose(at,quat,scl);
    const r=Math.max(scl.x,scl.z)/.32;
    used.add(center.mesh);near.forEach(part=>used.add(part.mesh));
    quat.setFromAxisAngle(up,rng()*6.283);
    const list=blooms.get(material)??[];list.push(new T.Matrix4().compose(center.at,quat,new T.Vector3(r*.92,r*.80,r*.92)));blooms.set(material,list);
    if(material!==p.yellow)eyes.push(new T.Matrix4().compose(new T.Vector3(center.at.x,center.at.y+r*.40,center.at.z),quat,new T.Vector3(r*.30,r*.26,r*.30)));
  }
  for(const part of parts)if(used.has(part.mesh))part.mesh.parent?.remove(part.mesh);
  for(const leaf of leaves)leaf.mesh.parent?.remove(leaf.mesh);
  for(const stem of stems)stem.mesh.parent?.remove(stem.mesh);
  const add=(geometry:T.BufferGeometry,material:T.Material,matrices:T.Matrix4[],name:string)=>{
    if(!matrices.length)return;
    const im=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>im.setMatrixAt(i,toRoot.clone().multiply(matrix)));
    im.name=name;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();root.add(im);
  };
  for(const [material,matrices] of blooms)add(pomLiteGeometry,material,matrices,'Slim marigold blooms');
  add(leafLiteGeometry,p.yellow,eyes,'Slim bloom eyes');
  const byMaterial=(list:Baked[])=>{const map=new Map<T.Material,Baked[]>();for(const item of list){const bucket=map.get(item.material)??[];bucket.push(item);map.set(item.material,bucket);}return map;};
  for(const [material,list] of byMaterial(leaves))add(leafLiteGeometry,material,list.map(item=>item.matrix),'Slim flower leaves');
  for(const [material,list] of byMaterial(stems))add(boxGeo,material,list.map(item=>item.matrix),'Slim flower stems');
}

/** A seven-point piñata star with a different colour on every cone. 120 triangles. */
export function pinataGeometry(){
  return bakeTemplate('pinata',()=>{
    const up=new T.Vector3(0,1,0),d=new T.Vector3(),q=new T.Quaternion();
    const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.58,.58,.58]],colors=['#e83c78','#46b5a4','#f29821','#813f8b','#ffc852','#f29821','#e83c78'];
    return [piece(new T.SphereGeometry(1,6,4),'#fff0cc',0,0,0,.56,.56,.56)].concat(dirs.map((dir,i)=>{
      const cone=ensureIndexed(new T.ConeGeometry(.40,1,6));
      d.set(dir[0],dir[1],dir[2]).normalize();cone.applyQuaternion(q.setFromUnitVectors(up,d));cone.translate(d.x*.72,d.y*.72,d.z*.72);
      return tint(cone,colors[i]);
    }));
  });
}
/** Hanging piñatas that turn and sway on their strings: one instanced draw, posed by the caller. */
export function pinataBatch(parent:T.Object3D,name:string,hangs:{x:number;y:number;z:number;drop:number;s?:number;phase?:number}[]){
  const im=new T.InstancedMesh(pinataGeometry(),propMaterial,hangs.length),dummy=new T.Object3D(),m=new T.Matrix4(),offset=new T.Matrix4();
  im.name=name;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(im);
  const pose=(time:number)=>{
    hangs.forEach((h,i)=>{
      dummy.position.set(h.x,h.y,h.z);dummy.rotation.set(Math.sin(time*1.1+(h.phase??0))*.09,time*.4+(h.phase??0),Math.sin(time*.9+(h.phase??0)*1.7)*.09);dummy.scale.setScalar(1);dummy.updateMatrix();
      const k=h.s??.3;offset.makeTranslation(0,-h.drop,0).scale(new T.Vector3(k,k,k));
      im.setMatrixAt(i,m.multiplyMatrices(dummy.matrix,offset));
    });
    im.instanceMatrix.needsUpdate=true;
  };
  pose(0);im.computeBoundingSphere();if(im.boundingSphere)im.boundingSphere.radius+=.3;
  return {mesh:im,pose};
}
/**
 * Pigeons that potter around their roosts and lift off when the camera walks up to them.
 * Two instanced draws (bodies and wings); the pose is a pure function of time and camera,
 * so a paused world simply holds them where they are.
 */
export function pigeons(parent:T.Object3D,name:string,roosts:{x:number;z:number;r:number}[],size=.14){
  const body=bakeTemplate('pigeon-body',()=>[
    piece(new T.SphereGeometry(1,6,4),'#8d93a0',0,0,0,.52,.46,.86),
    piece(new T.SphereGeometry(1,5,3),'#6f7684',0,.34,.62,.30,.30,.30),
    piece(new T.ConeGeometry(1,1,4),'#f29821',0,.32,.98,.09,.24,.09,Math.PI/2),
    piece(new T.BoxGeometry(1,1,1),'#5b6170',0,.02,-.98,.42,.08,.50),
  ]);
  const wings=bakeTemplate('pigeon-wings',()=>{
    const pos:number[]=[],col:number[]=[],light=new T.Color('#b4bac6'),dark=new T.Color('#6f7684');
    const tri=(a:number[],b:number[],c:number[],color:T.Color)=>{for(const v of [a,b,c]){pos.push(v[0],v[1],v[2]);col.push(color.r,color.g,color.b);}};
    for(const side of [-1,1]){
      const rootFront=[side*.30,.32,.34],rootBack=[side*.30,.30,-.30],tip=[side*1.6,.36,-.05],trail=[side*.95,.32,-.72];
      tri(rootFront,rootBack,tip,light);tri(rootBack,trail,tip,dark);
    }
    const g=new T.BufferGeometry(),normal=new Float32Array(pos.length);
    for(let i=1;i<normal.length;i+=3)normal[i]=1;
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return [g];
  });
  const count=roosts.length,bodies=new T.InstancedMesh(body,propMaterial,count),feathers=new T.InstancedMesh(wings,propMaterial,count),dummy=new T.Object3D();
  dummy.rotation.order='YXZ';
  for(const im of [bodies,feathers]){im.name=name;im.castShadow=false;im.receiveShadow=false;im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(im);}
  const pose=(time:number,camera:T.Vector3)=>{
    for(let i=0;i<count;i++){
      const roost=roosts[i],ph=i*2.399,wa=time*.19+ph,wb=time*.23+ph*1.3;
      const gx=roost.x+Math.cos(wa)*roost.r,gz=roost.z+Math.sin(wb)*roost.r;
      // 0 on the paving beyond 7.5 m, 1 in the air inside 4.5 m.
      const near=T.MathUtils.smoothstep(7.5-Math.hypot(camera.x-gx,camera.z-gz),0,3),lift=near*near*(3-2*near);
      const ang=time*(1.25+(i%3)*.22)+ph,rad=lift*(roost.r+1.4);
      const groundYaw=Math.atan2(-Math.sin(wa),Math.cos(wb)),airYaw=Math.atan2(-Math.sin(ang),Math.cos(ang));
      let turn=airYaw-groundYaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));
      const yaw=groundYaw+turn*lift,peck=(1-lift)*Math.max(0,Math.sin(time*2.4+ph*3))*.55;
      dummy.position.set(gx+Math.cos(ang)*rad,size*.5+lift*(2.3+Math.sin(time*1.3+ph)*.5),gz+Math.sin(ang)*rad);
      dummy.rotation.set(peck,yaw,0);dummy.scale.setScalar(size);dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);
      // Wings stay tucked on the ground and beat in the air.
      dummy.scale.set(size*(lift>.02?.3+.7*Math.abs(Math.sin(time*15+ph)):.12),size,size);dummy.updateMatrix();feathers.setMatrixAt(i,dummy.matrix);
    }
    bodies.instanceMatrix.needsUpdate=true;feathers.instanceMatrix.needsUpdate=true;
  };
  return {bodies,feathers,pose};
}
