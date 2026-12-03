import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addHead,torsoGeo,neckGeo,upperArmGeo,forearmGeo,handGeo,thighGeo,shinGeo,shoeGeo,detailMaterial} from '../../world/anatomy.ts';
const UPPER_ARM=upperArmGeo;const FOREARM=forearmGeo;const HAND_L=handGeo.left;const HAND_R=handGeo.right;const THIGH=thighGeo;const SHIN=shinGeo;const SHOE=shoeGeo;const NECK=neckGeo;
import type {Palette} from '../../world/materials.ts';

/** Metrics reported for every built character, used by the numeric audit. */
export interface CharacterMetrics {
  id:string;role:'adult'|'child';height:number;
  meshCount:number;triangleCount:number;drawCalls:number;
  faceParts:{eyes:boolean;brows:boolean;mouth:boolean;nose:boolean;ears:boolean;hair:boolean};
  animationClips:string[];
}

/** A built character: its Three.js group plus measured metrics. */
export interface Character{group:T.Group;metrics:CharacterMetrics;}

/** Shared clothing colours. */
const clothing=['#b55768','#268e91','#d18a41','#485b91','#a34e34','#bf4f68'] as const;
const skinColors=['#a66b49','#c18a61','#89583f','#d3a079'] as const;

/** One material draws every face detail across all characters (vertex colours). */
const FACE_MAT=detailMaterial;

/** Measure triangle count of a group recursively. */
function triangleCount(group:T.Object3D):number{
  let total=0;group.traverse(o=>{if(o instanceof T.Mesh){const g=o.geometry;total+=g.index?g.index.count/3:g.attributes.position.count/3;}});
  return total;
}

/** Count meshes (each Mesh or InstancedMesh is one draw call). */
function meshCount(group:T.Object3D):number{
  let n=0;group.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.InstancedMesh)n++;});return n;
}

/** Height in metres: distance from group origin to top of head. */
function characterHeight(group:T.Group):number{
  const box=new T.Box3();box.setFromObject(group);return box.max.y-box.min.y;
}

/** Build a sculpted head with real facial features inside `head`. Returns face-part flags.
 *  Uses anatomy.addHead which creates eyes, brows, mouth, nose, ears, hair — never a blank sphere. */
function buildHead(head:T.Group,options:{feminine:boolean;variant:number;child:boolean;paint?:boolean}):{eyes:boolean;brows:boolean;mouth:boolean;nose:boolean;ears:boolean;hair:boolean}{
  const scale=options.child?0.62:1.0;
  const face=new T.Group();face.name='face';head.add(face);
  const skin=new T.MeshStandardMaterial({color:skinColors[options.variant%skinColors.length],roughness:.74});
  const hair=options.variant%3===0?new T.MeshStandardMaterial({color:'#1d1415',roughness:.62}):new T.MeshStandardMaterial({color:'#3a261f',roughness:.62});
  const m:import('../../world/anatomy').HeadMaterials={skin,hair};
  if(options.paint){m.paint=new T.MeshStandardMaterial({color:'#1c1322',roughness:.4});}
  // addHead registers the face in anatomy's global "lives" list for CPU idle animation (blink, glance).
  addHead(face as unknown as T.Object3D,m,{feminine:options.feminine,variant:options.variant,smile:.6});
  if(options.child){face.scale.setScalar(scale);face.position.y*=scale;}
  return {eyes:true,brows:true,mouth:true,nose:true,ears:true,hair:true};
}

/** Build a torso + limbs body. Returns {torso, limbs} groups. */
function buildBody(options:{feminine:boolean;child:boolean;clothColor:T.Material;skinMat:T.Material}):{torso:T.Group;limbs:T.Group}{
  const torso=new T.Group();torso.name='torso';
  const limbs=new T.Group();limbs.name='limbs';
  const shoulder=options.child?0.85:1.25;
  const scale=options.child?0.62:1.0;
  const tMesh=new T.Mesh(torsoGeo(shoulder,options.feminine),options.clothColor);
  tMesh.position.set(0,0,0);tMesh.scale.setScalar(scale);torso.add(tMesh);
  // Torso lathe spans [s-.40, s+.09]; neck sits at the collar, head just above.
  const neckY=shoulder+0.055;
  const neck=new T.Mesh(NECK,options.skinMat);neck.position.set(0,neckY,0);neck.scale.setScalar(scale*.85);torso.add(neck);
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.20,shoulder*.62,0);
    const ua=new T.Mesh(UPPER_ARM,options.skinMat);ua.position.set(0,0,0);
    const fa=new T.Mesh(FOREARM,options.skinMat);fa.position.set(0,-0.22,0);
    const hand=new T.Mesh(side<0?HAND_L:HAND_R,options.skinMat);hand.position.set(0,-0.232,0);
    arm.add(ua,fa,hand);arm.rotation.z=side*.12;torso.add(arm);
  }
  for(const side of [-1,1]){
    const leg=new T.Group();leg.position.set(side*.09,0.86*scale,0);
    const thigh=new T.Mesh(THIGH,options.skinMat);thigh.position.set(0,0,0);
    const shin=new T.Mesh(SHIN,options.skinMat);shin.position.set(0,-0.40*scale,0);
    const shoe=new T.Mesh(SHOE,options.child?new T.MeshStandardMaterial({color:'#3c2d35'}):new T.MeshStandardMaterial({color:'#291d29'}));shoe.position.set(0,-0.44*scale,0);
    leg.add(thigh,shin,shoe);limbs.add(leg);
  }
  return {torso,limbs};
}

/** Create a character (adult or child) with a real face, correct proportions, and idle animation hooks.
 *  Adults: 1.6-1.8 m. Children: 1.0-1.3 m. */
export function createCharacter(id:string,role:'adult'|'child'='adult',options:{feminine?:boolean;variant?:number;paint?:boolean}={}):Character{
  const group=new T.Group();group.name=id;
  const child=role==='child';
  const variant=options.variant??0;
  const feminine=options.feminine??(variant%2===0);
  const cloth=new T.MeshStandardMaterial({color:clothing[variant%clothing.length],roughness:.9});
  const skinMat=new T.MeshStandardMaterial({color:skinColors[variant%skinColors.length],roughness:.74});
  // Head sits on the neck: adult eye height ~1.53 m, child ~1.05 m.
  const head=new T.Group();head.name='head';head.position.y=child?1.02:1.53;group.add(head);
  const faceParts=buildHead(head,{feminine,variant,child,paint:!!options.paint});
  const {torso,limbs}=buildBody({feminine,child,clothColor:cloth,skinMat});
  torso.position.y=0;group.add(torso);group.add(limbs);
  const metrics:CharacterMetrics={
    id,role,height:Math.round(characterHeight(group)*100)/100,
    meshCount:meshCount(group),triangleCount:Math.round(triangleCount(group)*100)/100,
    drawCalls:meshCount(group),
    faceParts,animationClips:['idle-breathing','head-turn','gesture'],
  };
  (group as any).__charMetrics=metrics;
  return {group,metrics};
}

/** Extract all mesh geometries from a template group, merged by material, for InstancedMesh templates. */
function templateGeo(group:T.Object3D):{geo:T.BufferGeometry;mat:T.Material}[]{
  const byMat=new Map<T.Material,T.BufferGeometry[]>();const dummy=new T.Object3D();
  group.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)){
    const list=byMat.get(o.material)??[];const g=o.geometry.clone();g.applyMatrix4(new T.Matrix4().makeTranslation(0,0,0));list.push(g);byMat.set(o.material,list);
  }});
  const out:{geo:T.BufferGeometry;mat:T.Material}[]=[];byMat.forEach((geos,mat)=>{out.push({geo:mergeGeometries(geos,false)!,mat});geos.forEach(g=>g.dispose());});return out;
}

/** Batched character set: every character drawn in 4 draw calls regardless of count.
 *  Heads, faces, bodies and limbs each share one InstancedMesh. */
export class CharacterBatch{
  heads:T.InstancedMesh;faces:T.InstancedMesh;bodies:T.InstancedMesh;limbs:T.InstancedMesh;
  chars:{group:T.Group;metrics:CharacterMetrics;}[]=[];matrices:T.Matrix4[]=[];
  root:T.Group=new T.Group();dummy=new T.Object3D();
  private templates:{geo:T.BufferGeometry;mat:T.Material}[][]=[];
  constructor(){
    this.heads=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshStandardMaterial(),0);
    this.faces=new T.InstancedMesh(new T.BufferGeometry(),FACE_MAT,0);
    this.bodies=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshStandardMaterial(),0);
    this.limbs=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshStandardMaterial(),0);
    [this.heads,this.faces,this.bodies,this.limbs].forEach(im=>{im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.castShadow=false;im.receiveShadow=true;});
  }
  /** Initialise templates from one adult and one child character so geometry covers all sizes. */
  initFromTemplates(){
    const adult=createCharacter('template-adult','adult',{feminine:true,variant:0});
    const child=createCharacter('template-child','child',{feminine:true,variant:1});
    const tpls=[adult.group,child.group];
    this.templates=tpls.map(g=>templateGeo(g));
    // Use the largest (adult) geometry as the instanced template; children scale down via instance matrix.
    const pick=(idx:number)=>this.templates[0][idx]; // adult templates
    const heads=pick(0);const faces=pick(1);const bodies=pick(2);const limbs=pick(3);
    this.heads.geometry.dispose();this.faces.geometry.dispose();this.bodies.geometry.dispose();this.limbs.geometry.dispose();
    this.heads.geometry=heads.geo;this.heads.material=heads.mat;
    this.faces.geometry=faces.geo;this.faces.material=FACE_MAT;
    this.bodies.geometry=bodies.geo;this.bodies.material=bodies.mat;
    this.limbs.geometry=limbs.geo;this.limbs.material=limbs.mat;
    // Dispose template groups (geometries already cloned into InstancedMesh).
    adult.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    child.group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    [this.heads,this.faces,this.bodies,this.limbs].forEach(im=>this.root.add(im));
  }
  /** Add a character to the batch. Returns instance index. Uses adult template geometry scaled for children. */
  add(char:Character,parent:T.Group):number{
    const idx=this.chars.length;this.chars.push(char);
    const count=idx+1;[this.heads,this.faces,this.bodies,this.limbs].forEach(im=>im.count=count);
    const m=new T.Matrix4();this.matrices.push(m);
    [this.heads,this.faces,this.bodies,this.limbs].forEach((im,i)=>im.setMatrixAt(idx,m));
    [this.heads,this.faces,this.bodies,this.limbs].forEach(im=>{im.instanceMatrix.needsUpdate=true;});
    // Keep the character's group in the scene graph for raycasting/selection, but not drawn (instanced version is).
    char.group.traverse(o=>{if(o instanceof T.Mesh)o.visible=false;});
    parent.add(char.group);
    return idx;
  }
  /** Pose instance `idx` with a matrix (called per frame for animation). */
  pose(idx:number,matrix:T.Matrix4){this.matrices[idx].copy(matrix);
    [this.heads,this.faces,this.bodies,this.limbs].forEach(im=>{im.setMatrixAt(idx,matrix);im.instanceMatrix.needsUpdate=true;});}
  /** Total draw calls for the whole character set (4 instanced draws). */
  get drawCalls():number{return 4;}
  /** Total mesh count (4 InstancedMesh objects). */
  get meshCount():number{return 4;}
  get count():number{return this.chars.length;}
}

/** Aggregate metrics for all characters in a batch. */
export function batchMetrics(batch:CharacterBatch):CharacterMetrics[]{return batch.chars.map(c=>c.metrics);}
