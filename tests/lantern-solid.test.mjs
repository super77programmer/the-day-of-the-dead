import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const load=async f=>import(await sourceURL(new URL(`../src/world/${f}`,import.meta.url).pathname));
const {createPalette}=await load('materials.ts'),{createLantern}=await load('lantern.ts'),{createWorldOfTheDead}=await load('world-of-the-dead.ts');
const {escortFollowPose}=await import('../src/world/afterlife-layout.mjs');
const {underworldRecipientWalk}=await import('../src/world/celebration-motion.mjs');
const {operaParterreFloorAt}=await import('../src/world/opera-layout.mjs');

/** The body is the largest mesh of the lantern: it must be a solid, depth-writing surface. */
function body(group){let best,size=0;group.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius*o.scale.x;if(o.material.isMeshStandardMaterial&&r>size){size=r;best=o;}});return best;}
function solid(material,what){
 assert.equal(material.transparent,false,`${what} is not transparent`);assert.equal(material.opacity,1,`${what} is fully opaque`);
 assert.notEqual(material.depthWrite,false,`${what} writes depth`);assert.notEqual(material.blending,T.AdditiveBlending);
 // Emissive must tint the paper, not wash it out to white.
 assert.ok(material.emissiveIntensity<=.6,`${what} keeps its own colour under the glow`);
}
const glowCores=group=>{const found=[];group.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial&&!o.material.map&&o.material.toneMapped===false)found.push(o);});return found;};

test('the released lantern has an opaque paper body and a separate glowing core',()=>{
 for(const finale of [false,true]){
  const lantern=createLantern(new T.Scene(),createPalette(),'Abuela Rosa',finale,32);lantern.timeline.pause();
  for(const seconds of [0,1,8,15])
  {lantern.timeline.seek(seconds,false);solid(body(lantern.group).material,`lantern body at ${seconds}s (finale ${finale})`);}
  assert.equal(body(lantern.group).material,lantern.paper);
  assert.ok(glowCores(lantern.group).length>=2,'flame and crown glow are separate meshes from the paper');
  assert.ok(glowCores(lantern.group).every(o=>o.material!==lantern.paper));
  // It may only turn transparent while it fades out at the very end, and it comes back solid when replayed.
  lantern.timeline.seek(finale?28:20.5,false);assert.equal(lantern.paper.transparent,true);assert.ok(lantern.paper.opacity<1);
  lantern.timeline.seek(2,false);solid(lantern.paper,'replayed lantern');
  lantern.dispose();
 }
});

test('the lantern in the recipient\'s hands stays solid through the handoff, the walk and the seat',()=>{
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
 const carried=scene.getObjectByName('Carried remembered lantern');assert.ok(carried);
 world.setLanternName('Abuela Rosa');world.setActivities({terrace:{given:true,name:'Abuela Rosa'}});
 const cam=new T.Vector3(58,83.75,-100);
 for(const progress of [0,.3,.7,1]){
  world.setEscortProgress(progress);for(let i=0;i<4;i++)world.update(10+i*.5,false,1,1,0,1,cam);
  assert.equal(carried.visible,true,`lantern shown at progress ${progress}`);assert.ok(carried.scale.x>.5,'at readable size');
  const paper=body(carried);solid(paper.material,`carried lantern at progress ${progress}`);
  assert.ok(glowCores(carried).length>=1,'separate glow core');
  // Closed, readable silhouette: the body is at least 0.3 m tall in the world.
  const box=new T.Box3().setFromObject(paper);assert.ok(box.max.y-box.min.y>.3,`lantern body ${(box.max.y-box.min.y).toFixed(2)} m tall`);
 }
});

test('the carried lantern is visible from the camera that follows her, not hidden behind her back',()=>{
 // The lantern was drawn at the centre of her spine. It was solid, correctly lit and always present, and
 // from the follow camera it was completely behind her body for the whole walk: measured at eight
 // points from progress 0.08 to 0.92, the sight line from the camera to the lantern hit her torso every
 // time. A lantern nobody can see is not the lantern the story is about, so it is carried out to her
 // left. This pins it: the sight line must reach the lantern without crossing the recipient's own body.
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
 world.setLanternName('Abuela Rosa');world.setActivities({terrace:{given:true,name:'Abuela Rosa'}});
 const lantern=scene.getObjectByName('Carried remembered lantern');assert.ok(lantern);
 const companion=scene.getObjectByName('Remembered loved one receiving the lantern');assert.ok(companion);
 const body=[];
 companion.traverse(o=>{let insideLantern=false;for(let q=o;q;q=q.parent)if(q===lantern)insideLantern=true;if(o.isMesh&&!insideLantern)body.push(o);});
 assert.ok(body.length>10,'the recipient is drawn as a set of meshes');
 const ray=new T.Raycaster();
 for(const progress of [.08,.2,.32,.44,.56,.68,.8,.92]){
  world.setEscortProgress(progress);
  world.update(10,true,1,1,0,1,new T.Vector3(...escortFollowPose(progress).position),progress);
  scene.updateMatrixWorld(true);
  const eye=new T.Vector3(...escortFollowPose(progress).position);
  const centre=new T.Box3().setFromObject(lantern).getCenter(new T.Vector3());
  const direction=centre.clone().sub(eye);
  ray.set(eye,direction.clone().normalize());ray.near=0;ray.far=direction.length()-.02;
  const hit=ray.intersectObjects(body,false)[0];
  assert.ok(!hit,`the lantern is hidden behind her ${hit?hit.object.geometry.type:''} at progress ${progress}; `
   +'carry it clear of her silhouette from the follow camera');
  const walk=underworldRecipientWalk(progress);
  const lift=operaParterreFloorAt(walk.x,walk.z);
  assert.ok(centre.y>82.3+lift&&centre.y<83.7+lift,'the lantern is carried at a readable chest height above the sloped floor');
 }
});
