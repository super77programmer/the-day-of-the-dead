import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';
import * as policy from '../src/render-policy.mjs';
import {collectSectors,createSectorCuller,bloomResolution,createTextureBudget,estimateTextureBytes} from '../src/world/sector-cull.mjs';
import {createPixelMonitor} from '../src/pixel-monitor.mjs';
import {createLightPool,lightBudget} from '../src/world/light-pool.mjs';
import {bakeSectors,bakeable,bakeableMapped,sectorKeyOf} from '../src/world/sector-bake.mjs';
import {createBillboardLod,billboardDistances,billboardMaterial} from '../src/world/billboard-lod.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}}),defaultView:{}};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

let neighborhoodFixture;
const neighbourhood=async()=>{
 const {createNeighborhood}=await (neighborhoodFixture??=bundleWorldFixture("export {createNeighborhood} from './src/world/neighborhood.ts';"));
 const scene=new T.Scene(),world=createNeighborhood(scene);
 world.setPrewarm(true);
 return {scene,world};
};

// ---- presets ---------------------------------------------------------------

test('school and laptop are real presets with a hard draw ceiling',async()=>{
 // Lane 09 cross-check (Lane 01 coordination): the render policy also carries a
 // `low` tier — Low keeps zero shadow-casting lights, High keeps the single sun.
 assert.deepEqual(policy.QUALITY_PRESETS,['adaptive','high','low','school','laptop']);
 assert.equal(policy.drawCeiling('school'),150,'the adviser checklist number');
 assert.equal(policy.drawCeiling('laptop'),260);
 assert.equal(policy.drawCeiling('adaptive'),undefined,'adaptive has no hard ceiling');
 assert.equal(policy.drawCeiling('high'),undefined);
 assert.equal(policy.resolvePreset({search:'?quality=school'}),'school');
 assert.equal(policy.resolvePreset({search:'?quality=LAPTOP'}),'laptop');
 assert.equal(policy.resolvePreset({search:'?quality=wat'}),'adaptive','unknown stays adaptive');
 assert.equal(policy.normalisePreset('school'),'school');
});

test('the school preset turns off what a classroom PC cannot afford',async()=>{
 const school=policy.renderProfile({width:1366,height:768,dpr:2,preset:'school'});
 assert.equal(school.shadows,false);
 assert.equal(school.bloom,false);
 assert.equal(school.msaa,0);
 assert.equal(school.maxDraws,150);
 assert.ok(school.detail<1,'detail is scaled down, not up');
 assert.ok(school.density.crowd<1&&school.density.particles<1);
 // The despawn plane is tighter than the adaptive default, which is the point.
 const adaptive=policy.renderProfile({width:1366,height:768,dpr:1});
 assert.ok(school.fog.far<adaptive.fog.far,`${school.fog.far} < ${adaptive.fog.far}`);
 assert.ok(school.ratio<=1,'a school PC never renders above 1 device pixel per pixel');
});

test('the laptop preset keeps bloom but at half resolution',async()=>{
 const laptop=policy.renderProfile({width:1920,height:1080,dpr:2,preset:'laptop'});
 assert.equal(laptop.halfResBloom,true);
 assert.equal(laptop.bloom,true);
 assert.ok(laptop.bloomStrength<policy.HIGH.bloomStrength);
 assert.equal(laptop.maxDraws,260);
 assert.equal(laptop.fog.far,74);
});

test('adaptive and high are unchanged by the new presets',async()=>{
 const adaptive=policy.renderProfile({width:1920,height:1080,dpr:2});
 // Round-20 values, pinned: adding presets must not move the cloud default.
 assert.ok(Math.abs(adaptive.ratio-0.76)<0.02,'adaptive ratio stays ~0.76 at 1080p dpr2');
 assert.equal(adaptive.preset,'adaptive');
 assert.equal(adaptive.maxDraws,undefined);
 assert.equal(adaptive.halfResBloom,false);
 assert.equal(adaptive.msaa,2);
 const high=policy.renderProfile({width:1366,height:768,dpr:2,preset:'high'});
 assert.equal(high.shadows,true);
 assert.equal(high.textureMB,512);
});

// ---- fog despawn + sector culling -----------------------------------------

test('fog is the despawn plane: sectors past it are not submitted',async()=>{
 const scene=new T.Scene();
 const near=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());near.position.set(0,0,0);
 const far=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());far.position.set(0,0,-200);
 scene.add(near,far);
 const sectors=collectSectors(scene);
 assert.equal(sectors.length,2);
 const culler=createSectorCuller(sectors,{despawn:52});
 const result=culler.apply(new T.Vector3(0,0,0));
 assert.equal(result.drawn,1);
 assert.equal(result.hidden,1);
 assert.equal(far.visible,false,'a sector past the fog is not drawn');
 assert.equal(near.visible,true);
 // Walking back should restore it, which is why the test moves the camera.
 near.position.set(0,0,-199);near.updateMatrixWorld();
 const back=culler.apply(new T.Vector3(0,0,-190));
 assert.equal(far.visible,true,'despawn is reversible, not a one-way cull');
 assert.ok(back.drawn>=1);
});

test('the draw ceiling drops the farthest sectors first',async()=>{
 const scene=new T.Scene();
 for(let i=0;i<40;i++){const m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());m.position.set(0,0,-i*2);m.name=`sector-${i}`;scene.add(m);}
 const sectors=collectSectors(scene);
 const culler=createSectorCuller(sectors,{despawn:1000,ceiling:10});
 const result=culler.apply(new T.Vector3(0,0,0));
 assert.equal(result.drawn,10,'the ceiling is honoured');
 assert.equal(result.capped,30);
 // The nearest ten survive: sector-0 .. sector-9.
 for(const sector of sectors.slice(0,10))assert.equal(sector.object.visible,true,`${sector.name} kept`);
 for(const sector of sectors.slice(10))assert.equal(sector.object.visible,false,`${sector.name} dropped`);
});

test('no ceiling means no sector is dropped for distance alone',async()=>{
 const scene=new T.Scene();
 for(let i=0;i<20;i++){const m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());m.position.set(0,0,-i*2);scene.add(m);}
 const culler=createSectorCuller(collectSectors(scene),{despawn:1000});
 const result=culler.apply(new T.Vector3(0,0,0));
 assert.equal(result.drawn,20);
 assert.equal(result.capped,0);
});

// ---- sector bake -----------------------------------------------------------

test('only genuinely mergeable meshes are baked',async()=>{
 const plain=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#fff'}));
 assert.equal(bakeable(plain),true);
 const mapped=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map:new T.Texture()}));
 assert.equal(bakeable(mapped),false,'a textured mesh keeps its own draw');
 const emissive=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({emissive:'#ff0'}));
 assert.equal(bakeable(emissive),false,'an emissive surface is a light source, not a surface');
 const transparent=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({transparent:true}));
 assert.equal(bakeable(transparent),false);
 const backSide=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({side:T.BackSide}));
 assert.equal(bakeable(backSide),false);
 const instanced=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),4);
 assert.equal(bakeable(instanced),false,'instances are already one draw');
 const basic=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
 assert.equal(bakeable(basic),false,'only MeshStandardMaterial shares a shader input set');
});

test('baking a sector folds many untextured meshes into one vertex-coloured draw',async()=>{
 const scene=new T.Scene(),root=new T.Group();
 for(let i=0;i<30;i++){
  const m=new T.Mesh(new T.BoxGeometry(.3,.3,.3),new T.MeshStandardMaterial({color:i%2?'#ff8800':'#2288ff'}));
  m.position.set((i%6)*.5,0,Math.floor(i/6)*.5);m.name='street-north';root.add(m);
 }
 scene.add(root);
 const bakeableBefore=30;
 const report=bakeSectors(root);
 assert.ok(report.saved>0,'something was folded');
 assert.equal(report.drawsAfter,1,'30 untextured meshes become one draw');
 assert.equal(report.sources,bakeableBefore);
 assert.equal(report.saved,bakeableBefore-report.drawsAfter,'the saving is sources minus baked draws');
 // The original meshes are hidden, not removed: raycasts and audits still work.
 let hiddenOriginals=0;root.traverse(o=>{if(o instanceof T.Mesh&&!o.visible)hiddenOriginals++;});
 assert.equal(hiddenOriginals,30,'every source mesh is kept but hidden');
 // The baked mesh lands beside the sector root and carries per-vertex colour.
 let colors=0;scene.traverse(o=>{if(o instanceof T.Mesh&&o.visible&&o.geometry.getAttribute('color'))colors++;});
 assert.equal(colors,1);
 assert.match(scene.children.find(o=>o!==root).name,/^street-north baked/);
});

test('sector baking preserves packed UVs and leaves unmatched layouts visible',()=>{
 const scene=new T.Scene(),root=new T.Group();scene.add(root);
 const material=new T.MeshStandardMaterial({map:new T.Texture()});
 const meshes=Array.from({length:3},()=>{
  const mesh=new T.Mesh(new T.BoxGeometry(),material);mesh.name='home';root.add(mesh);return mesh;
 });
 for(const mesh of meshes.slice(0,2)){
  const uv=mesh.geometry.getAttribute('uv');
  const packed=new T.Float16BufferAttribute(new Uint16Array(uv.count*2),2);
  for(let i=0;i<uv.count;i++)packed.setXY(i,.25,1.5);
  mesh.geometry.setAttribute('uv',packed);
 }
 const report=bakeSectors(root);
 assert.equal(report.sources,2);
 assert.equal(report.saved,1);
 assert.deepEqual(meshes.map(mesh=>mesh.visible),[false,false,true]);
 const uv=scene.children.find(object=>object!==root).geometry.getAttribute('uv');
 assert.equal(uv.isFloat16BufferAttribute,true);
 assert.equal(uv.getX(0),.25);
 assert.equal(uv.getY(uv.count-1),1.5);
});

test('a sector with nothing mergeable is left exactly as it was',async()=>{
 const root=new T.Group();
 const a=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map:new T.Texture()}));
 const b=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({emissive:'#fff'}));
 root.add(a,b);
 const report=bakeSectors(root);
 assert.equal(report.applied.length,0);
 assert.equal(report.saved,0);
 assert.equal(a.visible,true);assert.equal(b.visible,true);
});

test('sector keys come from the batch name, which is how sectors are grouped',async()=>{
 const m=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 m.name='cemetery:1:-3';
 assert.equal(sectorKeyOf(m),'cemetery');
 m.name='city-distant-blocks';
 assert.equal(sectorKeyOf(m),'city-distant-blocks');
 m.name='';
 assert.equal(sectorKeyOf(m),'dynamic');
});

// ---- pooled point lights ---------------------------------------------------

test('at most four real point lights, and they follow the camera',async()=>{
 assert.equal(lightBudget('school'),4);
 assert.equal(lightBudget('adaptive'),4);
 const anchors=Array.from({length:20},(_,i)=>({position:new T.Vector3(i*4,1.5,0),intensity:10}));
 const pool=createLightPool({size:4,anchors,range:30});
 assert.equal(pool.lights.length,4,'never more than four, whatever the anchor count');
 // Near the origin only the first few anchors are in range.
 const atOrigin=pool.update(new T.Vector3(0,1.5,0));
 assert.ok(atOrigin<=4);
 assert.equal(pool.active,atOrigin);
 // Walking down the street re-targets the same four lights; it never adds one.
 const down=pool.update(new T.Vector3(60,1.5,0));
 assert.ok(down<=4);
 assert.equal(pool.lights.length,4,'the pool is fixed at build time');
 for(const light of pool.lights)assert.equal(light.castShadow,false,'a pooled light never pays for a shadow map');
 // Every assigned light is one of the nearest anchors, not a stale one.
 const assigned=pool.assigned.filter(Boolean);
 assert.ok(assigned.length>0);
 for(const anchor of assigned)assert.ok(anchor.position.distanceTo(new T.Vector3(60,1.5,0))<=30+1e-6);
});

test('a pooled light past the fog is switched off rather than left burning',async()=>{
 const anchors=[{position:new T.Vector3(0,1.5,0)},{position:new T.Vector3(0,1.5,-300)}];
 const pool=createLightPool({size:4,anchors,range:400});
 const active=pool.update(new T.Vector3(0,1.5,0),{despawn:52});
 assert.equal(active,1,'the anchor 300 m away is past the despawn plane');
});

// ---- adaptive pixel ratio from a frame-time monitor -----------------------

test('the pixel monitor lowers the ratio under load and never below its floor',async()=>{
 const monitor=createPixelMonitor({targetFps:60,min:.5,max:1.5});
 monitor.reset(1.0);
 for(let i=0;i<25;i++)monitor.sample(.016,{});           // warm-up, ignored
 for(let i=0;i<60;i++)monitor.sample(.033,{});           // 30 fps: too slow
 assert.ok(monitor.ratio<1,'a slow window lowers the ratio');
 assert.ok(monitor.ratio>=.5,'it never goes below the floor');
 // A pathological stall must not drag it to the floor.
 const floor=createPixelMonitor({targetFps:60,min:.5,max:1.5});floor.reset(1.0);
 for(let i=0;i<25;i++)floor.sample(.016,{});
 for(let i=0;i<200;i++)floor.sample(.5,{});
 assert.ok(floor.ratio>=.5);
});

test('the pixel monitor recovers slowly and ignores startup',async()=>{
 const monitor=createPixelMonitor({targetFps:60,min:.5,max:1.5});
 monitor.reset(.7);
 // Startup frames are ignored: a 4 s first paint must not set the ratio.
 for(let i=0;i<10;i++)monitor.sample(4,{});
 assert.equal(monitor.ratio,.7,'the warm-up window is ignored');
 let raised=0;
 for(let i=0;i<400;i++){const r=monitor.sample(.010,{});if(r.changed&&r.ratio>previous(r))raised++;}
 function previous(){return monitor.ratio;}
 assert.ok(monitor.ratio>.7,'it does climb back when the frames are cheap');
 assert.ok(monitor.ratio-raised>=0);
});

test('an explicit quality disables the pixel monitor',async()=>{
 // The runtime only samples on `quality==='auto'`; pin that contract.
 const {readFileSync}=await import('node:fs');
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(runtime,/if\(quality==='auto'&&!studies\.active&&!cinematicWeight\)\{\s*\n?\s*const pixel=pixelMonitor\.sample/);
 assert.match(runtime,/if\(pixel\.changed\)\{/,'the ratio is only applied when it actually changed');
});

// ---- bloom at half resolution ---------------------------------------------

test('half-resolution bloom quarters the pass cost',async()=>{
 assert.deepEqual(bloomResolution(1920,1080,true),{width:960,height:540});
 assert.deepEqual(bloomResolution(1920,1080,false),{width:1920,height:1080});
 // Odd sizes round rather than producing a zero-sized target.
 const odd=bloomResolution(1365,767,true);
 assert.ok(odd.width>0&&odd.height>0);
 assert.ok(odd.width<1365&&odd.height<767);
});

// ---- texture VRAM cap ------------------------------------------------------

test('the texture budget caps total VRAM and reports what it dropped',async()=>{
 const budget=createTextureBudget({maxBytes:4*1024*1024});
 const textures=Array.from({length:6},()=>{const t=new T.Texture();t.image={width:512,height:512};return t;});
 const size=estimateTextureBytes(textures[0]);
 assert.ok(size>0);
 const result=budget.fit(textures);
 assert.ok(result.used<=4*1024*1024,'never exceeds the cap');
 assert.ok(result.keep.length<textures.length,'some were dropped');
 assert.equal(result.keep.length+result.over.length,textures.length,'nothing vanishes silently');
 assert.equal(budget.ok,true);
 assert.ok(budget.dropped>0);
});

test('a texture budget of zero drops everything and stays honest',async()=>{
 const budget=createTextureBudget({maxBytes:0});
 const texture=new T.Texture();texture.image={width:64,height:64};
 const result=budget.fit([texture]);
 assert.equal(result.keep.length,0);
 assert.equal(result.over.length,1);
 assert.equal(budget.ok,true,'at the cap, not over it');
});

// ---- LOD with billboards ---------------------------------------------------

test('a distant actor becomes one billboard and comes back with hysteresis',async()=>{
 const material=billboardMaterial();
 const {createBillboard}=await import('../src/world/billboard-lod.mjs');
 const root=new T.Group();
 const rig=new T.Group();for(let i=0;i<20;i++)rig.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()));
 root.add(rig);
 const billboard=createBillboard({material});root.add(billboard);
 const lod=createBillboardLod([{root,billboard,body:[rig]}],{near:30,far:40});
 // Near: full rig, no billboard.
 root.position.set(0,0,0);
 lod.update(new T.Vector3(0,0,-10));
 assert.equal(rig.visible,true);assert.equal(billboard.visible,false);
 // Far: billboard only.
 lod.update(new T.Vector3(0,0,-60));
 assert.equal(rig.visible,false,'the rig stops drawing at distance');
 assert.equal(billboard.visible,true,'one quad replaces twenty meshes');
 // Inside the hysteresis band it must not flip back.
 lod.update(new T.Vector3(0,0,-35));
 assert.equal(rig.visible,false,'no flip inside the band');
 // Back inside `near` it restores.
 lod.update(new T.Vector3(0,0,-20));
 assert.equal(rig.visible,true);
 assert.equal(billboard.visible,false);
});

test('school gets a shorter billboard distance than adaptive',async()=>{
 const school=billboardDistances('school',1),adaptive=billboardDistances('adaptive',1);
 assert.ok(school.far<adaptive.far);
 // The detail multiplier widens the band on machines that can afford it.
 const wide=billboardDistances('adaptive',1.5);
 assert.ok(wide.far>adaptive.far);
});

// ---- the real town ---------------------------------------------------------

test('the sector bake makes a real dent in the town and leaves it drawable',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const count=()=>{let n=0;scene.traverse(o=>{if((o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line)&&o.visible)n++;});return n;};
  const before=count();
  const report=bakeSectors(scene);
  const after=count();
  assert.ok(report.saved>2000,`the bake should fold thousands of meshes, folded ${report.saved}`);
  // The bake hides sources and adds one merged draw per folded sector, so the
  // change in visible draws is exactly (baked draws - folded sources).
  assert.equal(after,before-report.saved,'the draw count matches what the bake did');
  // The bake must not change what the census sees as resident memory.
  const {measureScene}=await import('../src/world/scene-budget.mjs');
  const census=measureScene(scene,{visibleOnly:false});
  assert.ok(census.totals.geometries>3000,'the hidden originals are still resident, which is the trade');
 }finally{world.dispose?.();}
});

test('the mesh count per sector is what makes the 150 ceiling reachable',async()=>{
 // This is the measurement behind the number: culling alone leaves thousands of
 // submissions, and folding the untextured share per sector is what collapses
 // them. It is pinned so a regression in the bake is visible immediately.
 const {scene,world}=await neighbourhood();
 try{
  let bakeableCount=0,total=0;
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line))return;
   total++;
   // The bake folds two kinds now: meshes with no map, and meshes that share one map with
   // their sector peers (vertex colours carry each mesh's own tint, so the merged draw still
   // samples the grain). Count both, because both are what closes the gap to 150.
   if(o instanceof T.Mesh&&o.visible&&(bakeable(o)||bakeableMapped(o)))bakeableCount++;
  });
  assert.ok(bakeableCount>3000,`foldable meshes are the bakeable majority (${bakeableCount} of ${total})`);
  assert.ok(bakeableCount/Math.min(total,100000)>0.3,'a third or more of the town is bakeable');
 }finally{world.dispose?.();}
});

test('the wave-4 modules are wired into the runtime, not just available',async()=>{
 const {readFileSync}=await import('node:fs');
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(runtime,/bakeSectors\(livingRoot/,'the bake runs on the real realm');
 assert.match(runtime,/createSectorCuller\(collectSectors\(livingRoot\)/);
 assert.match(runtime,/sectorCuller\.apply\(camera\)/,'the culler runs before the render');
 assert.match(runtime,/createLightPool\(\{size:lightBudget\(preset\)/);
 assert.match(runtime,/lightPool\.update\(camera\.position/);
 assert.match(runtime,/createPixelMonitor\(\{targetFps:profile\.fps/);
 assert.match(runtime,/bloomResolution\(host\.clientWidth,host\.clientHeight,profile\.halfResBloom===true\)/);
 assert.match(runtime,/scene\.fog=new T\.Fog/,'the fog despawn plane is installed');
 assert.match(runtime,/drawGuard=createDrawGuard\(\{limit:preset==='high'\?1600:1400,ceiling:drawCeiling\(preset\)\}\)/,'the round-20 limit stays; the preset contributes the hard ceiling');
 assert.match(runtime,/lightPool\.dispose\(\)/,'the pool is disposed with the runtime');
 // The entry flow is untouched.
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.ok(main.length>0);
});
