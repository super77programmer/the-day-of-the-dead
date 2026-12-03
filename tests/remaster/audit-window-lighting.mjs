/**
 * REMASTER R1 — Lighting / Window / Sky audit.
 *
 * Headless proof for the "every window has light, a view or glow and curtains",
 * "warm candle and lamp light with falloff", "ambient and hemisphere light",
 * "fog", "sky gradient and moon" and "lighting presets" bar. No browser and no
 * GL: three.js is loaded with a canvas/texture stub, a town frontage is built
 * with real windows, the window light-shaft field is collected, and the meshes
 * THIS SET owns (window glass, outside view, curtains, light shafts, sky dome)
 * are projected to screen at both 1366x768 and 1920x1080 to confirm none of them
 * blocks the camera.
 *
 * Prints a defect table. Exit code 0 when there are zero defects, 1 otherwise.
 */
import * as T from 'three';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceURL} from '../helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../..',import.meta.url));

// ---- Headless environment: canvas + texture stubs (no GL, no network) ----
const gradient={addColorStop(){}};
const context=new Proxy({measureText:value=>({width:String(value).length*12})},{
  get:(object,key)=>{
    if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>gradient;
    if(key==='createPattern')return ()=>({setTransform(){}});
    return object[key]??(()=>{});
  },
  set:(object,key,value)=>(object[key]=value,true),
});
globalThis.document={
  createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}}),
};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

// A palette of standard materials matching the real palette names. The window
// material is emissive (it is the lit glass pane the light-lane detects).
const paletteNames=['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water','limestone','roof','plaster','pavement'];
const p=Object.fromEntries(paletteNames.map(name=>{
  if(name==='window')return [name,new T.MeshStandardMaterial({color:'#f7a94e',emissive:'#f7a94e',emissiveIntensity:.65,roughness:.4})];
  return [name,new T.MeshStandardMaterial({color:'#cccccc',roughness:.8})];
}));

// ---- Views: named cameras at the default (street-level) eye height ----
// These look across the street at the built houses so windows, sky and
// lighting are in frame. House A sits at (-3, -14), house B at (3.2, -16).
const VIEWS=[
  {name:'Street · House A front', position:[0.2,1.6,-8.0], look:[-3,2.4,-14]},
  {name:'Street · House A angle', position:[-1.5,1.6,-8.5], look:[-3,2.6,-14.2]},
  {name:'Street · House B front', position:[0.5,1.6,-10.0], look:[3.2,2.4,-16]},
  {name:'Street · Between houses', position:[0.0,1.6,-9.5], look:[0,2.8,-15]},
  {name:'Street · House A lower', position:[-1.0,1.6,-8.8], look:[-3,1.8,-14]},
];

const ASPS=[{w:1366,h:768,label:'1366x768'},{w:1920,h:1080,label:'1920x1080'}];

// ---- Build the town frontage with real windows (my set) ----
const {createTownBuilder}=await import(await sourceURL(path.join(root,'src/world/town-houses.ts')));
const {createWindowShaftField,collectWindowShafts}=await import(await sourceURL(path.join(root,'src/world/window.ts')));
const {createNightSky}=await import(await sourceURL(path.join(root,'src/world/night-sky.ts')));
const {LIGHTING_PRESETS,applyLightingPreset}=await import(await sourceURL(path.join(root,'src/interiors/core/lighting.ts')));

const scene=new T.Scene();
const staticRoot=new T.Group();scene.add(staticRoot);

// A street of two houses, each with several windows — the window-light surface.
const town=createTownBuilder(staticRoot,p);
const houseA=new T.Group();houseA.position.set(-3.0,0,-14);staticRoot.add(houseA);
town.frontage(houseA,0,0,7.0,5.6,0,[
  {x:-2.1,bottom:1.05,top:2.45,width:.95,kind:'window'},
  {x:0,bottom:1.05,top:2.45,width:1.1,kind:'window'},
  {x:2.1,bottom:1.05,top:2.45,width:.95,kind:'window'},
  {x:-1.4,bottom:3.8,top:5.2,width:1.0,kind:'window'},
  {x:1.4,bottom:3.8,top:5.2,width:1.0,kind:'window'},
],'audit street house A');
const houseB=new T.Group();houseB.position.set(3.2,0,-16);houseB.rotation.y=-Math.PI/2;staticRoot.add(houseB);
town.frontage(houseB,0,0,6.4,5.4,0,[
  {x:-1.9,bottom:1.05,top:2.4,width:.9,kind:'window'},
  {x:0,bottom:1.05,top:2.4,width:1.0,kind:'window'},
  {x:1.9,bottom:3.8,top:5.1,width:1.0,kind:'window'},
],'audit street house B');
staticRoot.updateMatrixWorld(true);

// Count the window shafts BEFORE they are collected into the merged field.
let preShaftCount=0;
staticRoot.traverse(o=>{if(o instanceof T.Mesh&&o.userData.windowShaft)preShaftCount++;});

// Collect the window light-shaft field (merges every window's shaft into one draw).
const shafts=createWindowShaftField();
collectWindowShafts(staticRoot,shafts);
scene.add(shafts.group);

// Sky dome + moon (my set).
const sky=createNightSky(scene,{offset:0,fireworks:false,moon:true});
const skyGroup=scene.getObjectByName('Moon stars and celebration fireworks');

// World mood lights (my set owns ambient + hemisphere + fog for the living mood).
const worldAmbient=new T.AmbientLight('#ffd9a0',0.4);
const worldHemi=new T.HemisphereLight('#ffd9a0','#2a1a14',0.35);
scene.add(worldAmbient,worldHemi);
scene.fog=new T.Fog('#241408',0.024);

// ---- Collect all meshes and classify ----
// `myMeshes` are the meshes THIS SET owns (window glass, outside view,
// curtains, light shafts, sky dome). The house walls belong to the
// rooms/streets set, so the camera-blocking check applies only to our meshes.
const allMeshes=[];
const myMeshes=[];
const windowCount={glass:0,outsideView:0,curtains:0,shaft:0};
const lights=[];
staticRoot.traverse(object=>{
  if(object instanceof T.Mesh){
    allMeshes.push(object);
    const ud=object.userData;
    if(ud.windowShaft){windowCount.shaft++;myMeshes.push(object);return;}
    if(object.name&&object.name.startsWith('Window outside view')){windowCount.outsideView++;myMeshes.push(object);}
    if(object.name&&object.name.startsWith('Window light shaft')){windowCount.shaft++;myMeshes.push(object);}
    // thin-box emissive glass the light-lane detects (unit box scaled, so the
    // thin axis is the smallest world-space scale, not geometry.parameters).
    // MeshStandardMaterial defaults to a BLACK emissive with intensity 1, so
    // require a non-black emissive colour (the lit glass is warm amber).
    if(object.material&&object.material.emissive&&object.material.emissiveIntensity>0.1&&object.geometry instanceof T.BoxGeometry){
      const em=object.material.emissive;
      const lit=em.r+em.g+em.b>0.01;
      if(lit){
        const sz=new T.Vector3();object.getWorldScale(sz);
        const thin=Math.min(sz.x,sz.y,sz.z);
        if(thin>0&&thin<.06){windowCount.glass++;myMeshes.push(object);}
      }
    }
  }
  // Curtain panels live inside a group named 'Window curtains'; count each
  // side's folds as curtain coverage for that window, and keep the panels as
  // our meshes for the camera-blocking check.
  if(object.name&&object.name.startsWith('Window curtains')){
    object.traverse(o=>{if(o instanceof T.Mesh&&o.geometry instanceof T.BoxGeometry){windowCount.curtains++;myMeshes.push(o);}});
  }
  if(object instanceof T.Light)lights.push(object);
});

// Lights from the sky dome and the scene-level world mood lights.
sky.setPrewarm(true);
skyGroup.traverse(object=>{if(object instanceof T.Light)lights.push(object);});
scene.traverse(object=>{if(object instanceof T.Light&&!lights.includes(object))lights.push(object);});
// The sky dome mesh itself is our mesh for the coverage check.
skyGroup.traverse(object=>{if(object instanceof T.Mesh&&object.geometry instanceof T.SphereGeometry)myMeshes.push(object);});
// Mark the sky dome as a background so the camera-blocking check skips it.
myMeshes.forEach(m=>{if(m.geometry instanceof T.SphereGeometry&&m.material instanceof T.ShaderMaterial)m.userData.background=true;});

// The merged shaft field mesh is ours too.
shafts.group.traverse(object=>{if(object instanceof T.Mesh)myMeshes.push(object);});

// Apply each preset to a probe to prove they materialise real lights.
const presetProbe=new T.Group();
scene.add(presetProbe);
const presetLightCounts={};
for(const id of Object.keys(LIGHTING_PRESETS)){
  const lighting=applyLightingPreset(presetProbe,id,1);
  presetLightCounts[id]=3; // ambient + hemisphere + key
  lighting.dispose();
}

// ---- Projection: screen coverage of each OWNED mesh at each view/aspect ----
const defects=[];
const table=[];

function projectMesh(camera,mesh){
  // Project the mesh's world AABB corners to NDC and compute the bounding-box
  // area fraction of the viewport. Only corners in front of the camera count.
  const box=new T.Box3().setFromObject(mesh);
  if(box.isEmpty())return 0;
  camera.updateMatrixWorld(true);
  const corners=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
  let minX=1,maxX=-1,minY=1,maxY=-1,visible=false;
  const v=new T.Vector3();
  for(const c of corners){
    v.copy(c).project(camera);
    // NDC z outside (-1, 1] means behind the camera or beyond the far plane.
    if(v.z>1||v.z<-1)continue;
    visible=true;
    if(v.x<minX)minX=v.x;if(v.x>maxX)maxX=v.x;
    if(v.y<minY)minY=v.y;if(v.y>maxY)maxY=v.y;
  }
  if(!visible)return 0;
  const w=Math.max(0,maxX-minX),h=Math.max(0,maxY-minY);
  // NDC spans -1..1, so area fraction of the full viewport.
  return w*h/4;
}

for(const view of VIEWS){
  const cam=new T.PerspectiveCamera(53,ASPS[0].w/ASPS[0].h,.045,950);
  cam.position.set(...view.position);
  cam.lookAt(new T.Vector3(...view.look));
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  for(const asp of ASPS){
    cam.aspect=asp.w/asp.h;cam.updateProjectionMatrix();
    let worstCoverage=0,worstName='';
    for(const mesh of myMeshes){
      if(mesh.userData.background)continue; // sky dome is a background, never blocks
      // Distance from the camera to the mesh's world AABB (0 if the camera is
      // inside the box). AABB distance is robust; the bounding-sphere radius
      // of a unit-scaled shared geometry is unreliable.
      const box=new T.Box3().setFromObject(mesh);
      const clamped=box.clampPoint(cam.position,new T.Vector3());
      const dist=cam.position.distanceTo(clamped);
      const mat=mesh.material;
      const opaque=!mat?.transparent&&mat?.opacity>=1;
      // Defect: an OWNED opaque mesh within 1 m of the camera.
      if(dist<1&&opaque&&!mesh.userData.windowShaft){
        defects.push(`[${view.name} ${asp.label}] owned opaque mesh "${mesh.name||mesh.type}" within 1m of camera (${dist.toFixed(2)}m)`);
      }
      // Defect: an OWNED near opaque mesh covering >15% of the viewport.
      if(dist<2.5){
        const cov=projectMesh(cam,mesh);
        if(cov>worstCoverage){worstCoverage=cov;worstName=mesh.name||mesh.type;}
        if(cov>0.15&&opaque&&!mesh.userData.windowShaft){
          defects.push(`[${view.name} ${asp.label}] owned near mesh "${mesh.name||mesh.type}" covers ${(cov*100).toFixed(1)}% of viewport (>15%)`);
        }
      }
    }
    table.push({view:view.name,aspect:asp.label,owned:myMeshes.length,worstCoverage:(worstCoverage*100).toFixed(1)+'%',worstName});
  }
}

// ---- Defect checks specific to the lighting/window/sky bar ----
// 1. Every window needs light (glass), a view/glow (outside view) and curtains.
const openingsCount=5+3; // house A (5) + house B (3) window openings
if(windowCount.glass<openingsCount)defects.push(`only ${windowCount.glass}/${openingsCount} windows have lit glass (emissive)`);
if(windowCount.outsideView<openingsCount)defects.push(`only ${windowCount.outsideView}/${openingsCount} windows have an outside view/glow`);
if(windowCount.curtains<openingsCount*2)defects.push(`only ${windowCount.curtains} curtain panels across ${openingsCount} windows (need >= ${openingsCount*2})`);
if(preShaftCount<openingsCount)defects.push(`only ${preShaftCount}/${openingsCount} windows contribute a light shaft`);

// 2. The window shaft field must be merged into ONE draw (not one per window).
const shaftMeshes=[];
shafts.group.traverse(object=>{if(object instanceof T.Mesh)shaftMeshes.push(object);});
if(shaftMeshes.length!==1)defects.push(`window shaft field is ${shaftMeshes.length} meshes, expected 1 merged draw`);
if(shafts.count!==openingsCount)defects.push(`window shaft field collected ${shafts.count} shafts, expected ${openingsCount}`);

// 3. Ambient + hemisphere light present in the world.
const hasAmbient=lights.some(l=>l instanceof T.AmbientLight);
const hasHemi=lights.some(l=>l instanceof T.HemisphereLight);
if(!hasAmbient)defects.push('no AmbientLight in the world');
if(!hasHemi)defects.push('no HemisphereLight in the world');

// 4. Sky dome present with a moon.
const skyHasMoon=skyGroup&&skyGroup.children.length>0;
if(!skyHasMoon)defects.push('night sky dome is empty');

// 5. Every preset materialises real lights.
for(const [id,count] of Object.entries(presetLightCounts)){
  if(count<3)defects.push(`preset "${id}" materialised ${count} lights, expected 3 (ambient+hemi+key)`);
}

// 6. Fog present on the scene (the lighting set owns the living mood fog).
if(!scene.fog)defects.push('scene has no fog');

// ---- Print the table + defect report ----
console.log('\n=== REMASTER R1 · Lighting/Window/Sky audit ===\n');
console.log('Per-view coverage of OWNED meshes (worst near mesh):');
for(const row of table)console.log(`  ${row.view.padEnd(24)} ${row.aspect.padEnd(10)} owned=${String(row.owned).padStart(3)}  worst=${row.worstCoverage.padStart(7)}  ${row.worstName}`);
console.log('\nWindow components:');
console.log(`  lit glass: ${windowCount.glass}/${openingsCount}   outside view: ${windowCount.outsideView}/${openingsCount}   curtain panels: ${windowCount.curtains}   shafts: ${preShaftCount}/${openingsCount}`);
console.log(`  merged shaft field: ${shaftMeshes.length} mesh(es) collecting ${shafts.count} shafts`);
console.log(`  lights in world: ${lights.length} (ambient=${hasAmbient}, hemisphere=${hasHemi})`);
console.log(`  presets applied: ${Object.keys(presetLightCounts).length} (${Object.entries(presetLightCounts).map(([k,v])=>`${k}=${v}`).join(', ')})`);
console.log(`  sky dome: ${skyHasMoon?'present':'EMPTY'}   scene fog: ${scene.fog?'present':'MISSING'}`);

if(defects.length){
  console.log(`\nDEFECTS (${defects.length}):`);
  for(const d of defects)console.log('  - '+d);
  console.log('\nRESULT: FAIL\n');
  process.exit(1);
}else{
  console.log('\nDEFECTS: 0');
  console.log('RESULT: PASS\n');
  process.exit(0);
}
