import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {classCast, classCastPlacements, classGuideApproach, sampleMalekWalk} from '../class-cast.mjs';
import {addHead, releaseCharacterLife, torsoGeo, neckGeo, pelvisGeo, sleeveGeo, forearmGeo, handGeo, trouserThighGeo, trouserShinGeo, shoeGeo, skirtGeo, shawlGeo, cuffSleeveGeo} from './anatomy';
import {ball,box,cylinder,mesh} from './objects';

type Look=(typeof classCast)[number]['look'];
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
const mats=new Map<string,T.MeshStandardMaterial>();
const ink=(color:string)=>{let m=mats.get(color);if(!m){m=new T.MeshStandardMaterial({color});mats.set(color,m);}return m;};
const style={
 brochure:{coat:'#275b59',trim:'#e1b86c',pants:'#383749',hair:'crop',skin:'#b67c55',height:1.04},
 poster:{coat:'#993f62',trim:'#efb19b',pants:'#503448',hair:'bun',skin:'#c49268',height:1.0},
 controller:{coat:'#d47a31',trim:'#f6ca68',pants:'#354159',hair:'bob',skin:'#bb8057',height:.96},
 skeleton:{coat:'#dad9cd',trim:'#498989',pants:'#383e53',hair:'crop',skin:'#9e6949',height:1.04},
 lantern:{coat:'#514180',trim:'#ecc260',pants:'#353044',hair:'long',skin:'#b97660',height:1.06},
 microphone:{coat:'#4a5e9e',trim:'#dc9e48',pants:'#22334d',hair:'braids',skin:'#c18a63',height:.98},
} as const;

function dressRig(look:Look){
 const a=style[look as keyof typeof style],root=new T.Group(),torso=new T.Group(),head=new T.Group();
 const coat=ink(a.coat),trim=ink(a.trim),pants=ink(a.pants),skin=ink(a.skin),dark=ink('#282429'),hair=ink('#342325'),paper=ink('#f4d9a4');
 root.add(torso,head);head.position.y=1.61;head.rotation.y=look==='poster'?-.1:.06;
 mesh(torso,torsoGeo(1.29,look==='poster'||look==='microphone'),coat,0,0,0,1.12,1,1);
 mesh(torso,neckGeo,skin,0,1.37,0);mesh(torso,pelvisGeo,pants,0,.875,0);
 addHead(head,{skin,hair},{style:a.hair,variant:Object.keys(style).indexOf(look),feminine:look==='poster'||look==='microphone',smile:.45});
 const isDress=look==='poster';
 if(isDress){mesh(torso,skirtGeo(.60,.30),coat,0,.87,0);mesh(torso,shawlGeo(1.25),trim,0,0,0);}
 else for(const side of [-1,1]){
  const lapel=box(torso,trim,side*.061,1.16,.103,.034,.29,.026);lapel.rotation.z=-side*.25;
 }
 if(look==='controller'){
  ball(torso,trim,0,1.34,-.10,.155,.094,.10);
  box(torso,trim,.109,1.06,.106,.04,.31,.018).rotation.z=.16;
 }
 if(look==='skeleton'){
  box(torso,ink('#31505b'),0,1.075,.107,.08,.40,.024);
  box(torso,trim,-.109,1.167,.103,.071,.055,.021);
 }
 if(look==='microphone')box(torso,paper,.104,1.13,.112,.075,.086,.018);
 if(look==='lantern'){
  box(torso,trim,0,1.02,.12,.34,.052,.033);
  cylinder(head,coat,0,.18,0,.105,.068);
  cylinder(head,trim,0,.15,0,.156,.018);
 }
 let prop:T.Group|undefined;
 for(const side of [-1,1]){
  const hip=new T.Group(),knee=new T.Group(),foot=new T.Group();
  hip.userData.castLeg=side;hip.position.set(side*.097,.84,0);knee.position.y=-.41;foot.position.y=-.40;root.add(hip);hip.add(knee);knee.add(foot);
  mesh(hip,trouserThighGeo,pants,0,0,0);mesh(knee,trouserShinGeo,pants,0,0,0);mesh(foot,shoeGeo,dark,0,-.015,0);
  const arm=new T.Group(),elbow=new T.Group();
  arm.position.set(side*.23,1.28,0);elbow.position.y=-.27;torso.add(arm);arm.add(elbow);
  mesh(arm,sleeveGeo,coat,0,0,0);
  mesh(elbow,look==='skeleton'||look==='lantern'?cuffSleeveGeo:forearmGeo,look==='skeleton'||look==='lantern'?coat:skin,0,0,0);
  mesh(elbow,side<0?handGeo.left:handGeo.right,skin,0,-.236,0);
  arm.rotation.z=side*(look==='poster'?.28:.13);
  elbow.rotation.x=side>0?(look==='poster'?-1.82:look==='microphone'?-1.62:-1.20):look==='controller'?-1.12:-.24;
  if(side>0){prop=new T.Group();prop.name=look;prop.position.set(0,-.27,.045);elbow.add(prop);}
 }
 const p=prop!;
 if(look==='brochure'){
  for(const side of [-1,1]){
   const page=box(p,paper,side*.10,0,.025,.199,.23,.026);page.rotation.y=side*.18;
   box(p,trim,side*.10,.069,.052,.12,.029,.012);
   for(let j=0;j<3;j++)box(p,ink('#8c5a45'),side*.10,.026-j*.046,.055,.105,.012,.009);
  }
 }else if(look==='poster'){
  box(p,ink('#573535'),0,0,.02,.30,.43,.024);box(p,paper,0,0,.037,.266,.394,.016);
  ball(p,trim,0,.07,.049,.073,.078,.013);
  box(p,ink('#41675e'),0,-.083,.05,.19,.022,.011);
 }else if(look==='controller'){
  box(p,dark,0,0,.027,.27,.105,.067);
  for(const side of [-1,1])ball(p,dark,side*.106,-.06,.045,.053,.084,.047);
  for(let i=0;i<3;i++)ball(p,i===0?trim:paper,-.065+i*.065,.015,.069,.019,.019,.009);
 }else if(look==='skeleton'){
  box(p,ink('#294c56'),0,0,.023,.24,.36,.027);
  ball(p,paper,0,.095,.052,.037,.051,.009);
  box(p,paper,0,-.015,.053,.015,.132,.009);
  for(let i=0;i<3;i++)box(p,paper,0,.022-i*.026,.056,.092-i*.011,.010,.008);
  for(const side of [-1,1])box(p,paper,side*.023,-.11,.053,.015,.085,.008).rotation.z=side*.11;
 }else if(look==='lantern'){
  box(p,ink('#ffca63'),0,-.035,.06,.16,.185,.14);
  for(const y of [-.132,.061])box(p,ink('#463449'),0,y,.06,.198,.027,.17);
  for(const side of [-1,1])box(p,ink('#463449'),side*.083,-.035,.138,.017,.19,.013);
 }else{
  cylinder(p,dark,0,-.042,.03,.022,.123);
  ball(p,trim,0,.029,.03,.039,.044,.039);
 }
 // A small, physical screening display beside the journalist, not a portrait.
 if(look==='microphone'){
  const stand=new T.Group();stand.name='Courtyard cinema screen';stand.position.set(1.02,0,0);root.add(stand);
  box(stand,dark,0,.92,0,.09,1.81,.12);
  box(stand,trim,0,1.32,.048,.82,.51,.07);
  box(stand,ink('#263249'),0,1.32,.087,.76,.45,.018);
  const triangle=new T.CircleGeometry(.10,3);mesh(stand,triangle,paper,0,1.32,.102);triangle.userData.castTemporary=true;
 }
 root.scale.setScalar(a.height);
 return root;
}

function bake(look:Look){
 const rig=dressRig(look),parts:T.BufferGeometry[]=[];
 rig.updateMatrixWorld(true);
 rig.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.parent?.name==='blink'||Array.isArray(o.material))return;
  const g=new T.BufferGeometry(),original=o.geometry;
  const pos=original.getAttribute('position'),norm=original.getAttribute('normal');
  if(!pos||!norm)return;
  g.setAttribute('position',pos.clone());g.setAttribute('normal',norm.clone());
  if(original.index)g.setIndex(original.index.clone());
  else g.setIndex(Array.from({length:pos.count},(_,i)=>i));
  const color=(o.material as T.MeshStandardMaterial).color??new T.Color(0xffffff),old=original.getAttribute('color');
  const values=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){values[i*3]=color.r*(old?old.getX(i):1);values[i*3+1]=color.g*(old?old.getY(i):1);values[i*3+2]=color.b*(old?old.getZ(i):1);}
  g.setAttribute('color',new T.BufferAttribute(values,3));g.applyMatrix4(o.matrixWorld);
  if(look==='brochure'||look==='lantern'){
   let sign=0;for(let p:T.Object3D|null=o;p;p=p.parent){if(p.userData.castLeg){sign=p.userData.castLeg;break;}}
   const positions=g.getAttribute('position'),weights=new Float32Array(positions.count);
   for(let i=0;i<positions.count;i++)weights[i]=sign*Math.max(0,1-positions.getY(i)/.86);
   g.setAttribute('castStep',new T.BufferAttribute(weights,1));
  }
  parts.push(g);
  if(original.userData.castTemporary)original.dispose();
 });
 const geometry=mergeGeometries(parts);
 parts.forEach(g=>g.dispose());releaseCharacterLife(rig);
 if(!geometry)throw new Error('Could not bake cast rig '+look);
 geometry.deleteAttribute('uv');geometry.computeBoundingSphere();return geometry;
}

/** Each student uses one material and one draw across their authored placements. */
export function createClassCast(parent:T.Object3D,realm:'living'|'dead'){
 const owned:T.BufferGeometry[]=[],group=new T.Group(),dummy=new T.Object3D(),point=new T.Vector3();
 const entries:{mesh:T.InstancedMesh;placements:typeof classCastPlacements;angle:number}[]=[];
 group.name='Class 10E group 2 cast';parent.add(group);
 const guideStride={value:0},guideLift={value:realm==='dead'?.29:0},walkingFinish=finish.clone();
 const initialMalek=realm==='dead'?sampleMalekWalk(0):null;
 walkingFinish.onBeforeCompile=shader=>{
  shader.uniforms.classGuideStride=guideStride;shader.uniforms.classGuideLift=guideLift;
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nattribute float castStep; uniform float classGuideStride; uniform float classGuideLift;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z += castStep * classGuideStride;\ntransformed.y += abs(castStep) * max(0.0, sign(castStep) * classGuideStride) * classGuideLift;');
 };
 for(const actor of classCast){
  const placements=classCastPlacements.filter(s=>s.realm===realm&&s.actor===actor.id&&s.id!=='class-afterlife:promenade');if(!placements.length)continue;
  const geometry=bake(actor.look),model=new T.InstancedMesh(geometry,actor.look==='brochure'||actor.look==='lantern'?walkingFinish:finish,placements.length);
  model.name=actor.name;
  model.userData.role=actor.role;
  model.userData.classCast=actor.id;model.frustumCulled=realm==='dead';
  entries.push({mesh:model,placements,angle:actor.look==='microphone'?0:.012});
  group.add(model);owned.push(geometry);
 }
 function update(time:number,motion:boolean,camera?:T.Vector3,progress?:number,malekPose?:ReturnType<typeof sampleMalekWalk>){
  const guide=typeof progress==='number'?classGuideApproach(progress,motion):null;
  const malek=malekPose??initialMalek;
  guideStride.value=(realm==='dead'?malek?.stride:guide?.stride)??0;
  for(const entry of entries){
   let cursor=0;
   for(const placement of entry.placements){
    const arriving=placement.id==='class-guide:gate'&&guide?guide:null;
    const pose=placement.id==='class-afterlife:terrace'?malek:arriving;
    point.fromArray(pose?.position??placement.position);
    const range=arriving?42:20;
    // The walking actor can leave the frustum naturally instead of vanishing
    // when the visitor crosses a distance threshold.
    if(realm!=='dead'&&camera&&camera.distanceToSquared(point)>range**2)continue;
    dummy.position.copy(point);dummy.rotation.set(0,pose?.yaw??placement.yaw,motion?Math.sin(time*1.9+placement.position[0])*entry.angle:0);
    dummy.updateMatrix();entry.mesh.setMatrixAt(cursor++,dummy.matrix);
   }
   entry.mesh.count=cursor;entry.mesh.visible=cursor>0;entry.mesh.instanceMatrix.needsUpdate=cursor>0;
   if(realm==='dead')entry.mesh.computeBoundingSphere();
  }
 }
 update(0,false);
 return {group,update,dispose(){owned.forEach(g=>g.dispose());walkingFinish.dispose();group.removeFromParent();}};
}
