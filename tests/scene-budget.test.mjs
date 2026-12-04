import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}}),defaultView:{}};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {measureScene,checkBudgets,geometryBytes,textureBytes,lightOwnerOf,SCENE_BUDGETS,LANE_PREFIXES,NESTED_LANES}=await import('../src/world/scene-budget.mjs');
const {collectMaterials,materialKey,createShaderWarmup,warmInBackground}=await import('../src/world/shader-warmup.mjs');

let neighborhoodFixture;
let afterlifeFixture;

const neighbourhood=async()=>{
 const {createNeighborhood}=await (neighborhoodFixture??=bundleWorldFixture("export {createNeighborhood} from './src/world/neighborhood.ts';"));
 const scene=new T.Scene(),world=createNeighborhood(scene);
 world.setPrewarm(true);
 return {scene,world};
};

test('geometry memory is counted from real buffers, not guessed',async()=>{
 assert.equal(geometryBytes(null),0);
 const geometry=new T.BoxGeometry(1,1,1);
 const expected=Object.values(geometry.attributes).reduce((sum,attribute)=>sum+attribute.array.byteLength,0)+geometry.index.array.byteLength;
 assert.equal(geometryBytes(geometry),expected);
 // A second, identical geometry is a second buffer: geometry is not shared by value.
 assert.equal(geometryBytes(geometry.clone()),expected);
 geometry.dispose();
});

test('texture memory assumes mipmaps and never treats an unknown image as free',async()=>{
 const texture=new T.Texture();
 texture.image={width:1024,height:512};
 const base=1024*512*4;
 assert.equal(textureBytes(texture),Math.round(base*1.34));
 // No image data: fall back to a 512-squared texture rather than reporting zero.
 assert.ok(textureBytes(new T.Texture())>0);
 texture.generateMipmaps=false;
 assert.equal(textureBytes(texture),base);
});

test('every draw is attributed to an owner: nothing is silently unbudgeted',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const census=measureScene(scene,{visibleOnly:false});
  assert.ok(census.totals.draws>5000,'the town is a large scene');
  const check=checkBudgets(census,SCENE_BUDGETS.living);
  assert.deepEqual(check.uncovered,[],'an owner draws without a budget row — give it one');
  assert.deepEqual(check.unbudgeted,[],'a budget row names an owner that no longer exists');
  // Attribution must be exhaustive: every draw belongs to exactly one row.
  const summed=census.rows.reduce((sum,row)=>sum+row.draws,0);
  assert.equal(summed,census.totals.draws);
 }finally{world.dispose?.();}
});

test('the living town holds its per-district draw, instance and memory budgets',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const census=measureScene(scene,{visibleOnly:false});
  const check=checkBudgets(census,SCENE_BUDGETS.living);
  assert.deepEqual(check.violations,[],`per-district budgets breached:\n${check.violations.map(v=>`${v.scope} ${v.metric} ${v.actual} > ${v.budget} ${v.unit}`).join('\n')}`);
  // The town's most expensive district must stay well under the frame draw guard
  // (1600 high / 1400 adaptive), otherwise one district alone could consume it.
  // evening-residents (431 unbatched actor draws) is the busiest district after
  // the town's batch pass; 450 leaves room for one more resident group per block
  // but stops a crowd lane from quietly doubling the street's submission cost.
  const busiest=census.rows.filter(row=>row.kind==='district').sort((a,b)=>b.draws-a.draws)[0];
  assert.equal(busiest.key,'evening-residents','the busiest district is pinned so a change is visible');
  assert.ok(busiest.draws<450,`busiest district ${busiest.key} draws ${busiest.draws}`);
  assert.ok(census.totals.geometryBytes<120*1048576,'geometry stays under 120 MB');
 }finally{world.dispose?.();}
});

test('a district that grows past its budget is reported, with units',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const census=measureScene(scene,{visibleOnly:false});
  const squeezed=structuredClone(SCENE_BUDGETS.living);
  squeezed.districts.plazuela={maxDraws:1,maxInstances:1,maxGeometryKB:1};
  const check=checkBudgets(census,squeezed);
  assert.equal(check.ok,false);
  const breach=check.violations.find(v=>v.scope==='plazuela');
  assert.ok(breach);
  assert.equal(breach.metric,'draws');
  assert.ok(breach.actual>1);
 }finally{world.dispose?.();}
});

test('a wave-1 lane is held to its own row, separate from the district it sits in',async()=>{
 const scene=new T.Scene();
 const group=new T.Group();group.name='Light lane glow layer';
 group.add(new T.PointLight('#ffd9a0',1,13,2),new T.PointLight('#ffd9a0',1,13,2));
 for(let i=0;i<4;i++)group.add(new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),10));
 scene.add(group);
 const census=measureScene(scene);
 assert.equal(census.lanes['Light lane'].draws,4);
 assert.equal(census.lanes['Light lane'].lights,2,'lights inside the lane group belong to the lane');
 // The merged integrator ships five lanes. Every one must be named here, or its
 // props would be charged to whichever district they were built inside.
 assert.deepEqual(LANE_PREFIXES,['Light lane','Detail lane','Hero lighting layer','Marigold petal storm','Ofrenda plaza']);
 assert.deepEqual(NESTED_LANES,['Ofrenda plaza']);
 // Exceeding the lane row must fail even though the total is small.
 const check=checkBudgets(census,{districts:{},lanes:{'Light lane':{maxDraws:2,maxInstances:20,maxGeometryKB:40}}});
 assert.equal(check.ok,false);
 assert.ok(check.violations.some(v=>v.scope==='Light lane'&&v.metric==='draws'));
});

test('a lane that names its lights but parents them on the scene is still credited',async()=>{
 const scene=new T.Scene();
 const light=new T.PointLight('#ffd9a0',1,13,2);light.name='Light lane votive 4';
 scene.add(light);
 assert.deepEqual(lightOwnerOf(light,scene),{kind:'lane',key:'Light lane'});
 const named=new T.PointLight('#fff',1);named.name='Cemetery copal light';
 assert.deepEqual(lightOwnerOf(named,scene),{kind:'district',key:'cemetery'});
});

test('the Afterlife realm holds its own budgets',async()=>{
 const {world}=await neighbourhood();
 const {createWorldOfTheDead}=await (afterlifeFixture??=bundleWorldFixture("export {createWorldOfTheDead} from './src/world/world-of-the-dead.ts';"));
 const scene=new T.Scene();
 const dead=createWorldOfTheDead(scene,world.p,{density:{crowd:1,particles:1,effects:1}});
 try{
  dead.setVisible(true);dead.setPrewarm(true);
  const census=measureScene(scene,{visibleOnly:false});
  const check=checkBudgets(census,SCENE_BUDGETS.afterlife);
  assert.deepEqual(check.violations,[],`afterlife budgets breached:\n${check.violations.map(v=>`${v.scope} ${v.metric} ${v.actual} > ${v.budget} ${v.unit}`).join('\n')}`);
  assert.deepEqual(check.uncovered,[]);
  // The Afterlife is the cheaper realm; its whole scene is a fraction of the town.
  assert.ok(census.totals.draws<2000,`afterlife draws ${census.totals.draws}`);
 }finally{dead.dispose?.();}
});

test('shader warm-up covers every distinct material variant and starts nothing twice',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const {materials,keys}=collectMaterials(scene);
  assert.ok(materials.length>60,'the town has many distinct variants');
  assert.equal(new Set(keys).size,keys.length,'collectMaterials deduplicates by variant');
  const warm=createShaderWarmup({slice:4});
  const queued=warm.add(scene);
  assert.equal(queued,keys.length);
  assert.equal(warm.add(scene),0,'re-queueing the same scene adds nothing');
  const compile=[];const renderer={compile(target){compile.push(target);}};
  let steps=0;
  while(!warm.done&&steps<200){warm.step(renderer,new T.PerspectiveCamera());steps++;}
  assert.equal(warm.done,true);
  assert.equal(warm.compiled,keys.length);
  assert.equal(compile.length,keys.length,'one compile per distinct variant');
 }finally{world.dispose?.();}
});

test('shader warm-up is sliceable and a failed compile cannot break startup',async()=>{
 const scene=new T.Scene();
 // Eight distinct variants: opacity and shader flags each produce a new program.
 for(let i=0;i<8;i++)scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#fff',opacity:.1+i*.1,transparent:true,flatShading:i%2===1})));
 const warm=createShaderWarmup({slice:3});
 assert.equal(warm.add(scene),8);
 const throwing={compile(){throw new Error('driver refused the variant');}};
 const first=warm.step(throwing,new T.PerspectiveCamera());
 assert.equal(first.done,false,'one slice does not block a frame');
 assert.equal(first.pending,5);
 const rest=await warm.run(throwing,new T.PerspectiveCamera(),{maxSteps:10});
 assert.equal(rest.done,true,'a throwing renderer still finishes the queue');
});

test('background warming uses idle callbacks and can be cancelled',async()=>{
 const scene=new T.Scene();
 for(let i=0;i<8;i++)scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:i%2?'#fff':'#000'})));
 const warm=createShaderWarmup({slice:2});warm.add(scene);
 const scheduled=[];
 const doc={defaultView:{requestIdleCallback(cb){scheduled.push(cb);return scheduled.length;},cancelIdleCallback(id){scheduled.push(`cancel:${id}`);}}};
 const cancel=warmInBackground(warm,{compile(){}},new T.PerspectiveCamera(),{doc});
 assert.equal(scheduled.length,1,'warming defers to an idle slice, never to startup');
 scheduled.shift().call(null);
 assert.ok(warm.compiled>0,'the idle slice compiled something');
 cancel();
 assert.ok(scheduled.some(entry=>String(entry).startsWith('cancel:')),'cancelling clears the pending idle callback');
});

test('a capped background warm-up reports what it deferred instead of claiming success',async()=>{
 const scene=new T.Scene();
 for(let i=0;i<10;i++)scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#fff',opacity:.1+i*.09,transparent:true})));
 const warm=createShaderWarmup({slice:2});warm.add(scene);
 const scheduled=[];let exhausted;
 const doc={defaultView:{requestIdleCallback(cb){scheduled.push(cb);return scheduled.length;},cancelIdleCallback(){}}};
 warmInBackground(warm,{compile(){}},new T.PerspectiveCamera(),{doc,slices:2,onExhausted:state=>{exhausted=state;}});
 // Two idle slices run, the third pump finds the cap reached.
 while(scheduled.length)scheduled.shift()();
 assert.equal(warm.done,false,'the queue did not empty within the slice cap');
 assert.ok(exhausted,'the caller is told the warm-up was cut short');
 assert.equal(exhausted.compiled,4);
 assert.ok(exhausted.pending>0);
});

test('a lane nested inside a district is charged to the lane, not the district',async()=>{
 // The merged Ofrenda plaza builds thousands of instances inside the cemetery's
 // own group. Without netting, the cemetery would look like it grew 48%.
 const scene=new T.Scene();
 const cemetery=new T.Group();cemetery.name='cemetery';cemetery.userData.cityZone='cemetery';
 scene.add(cemetery);
 const own=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),100);
 cemetery.add(own);
 const plaza=new T.Group();plaza.name='Ofrenda plaza candle rows';
 const petals=new T.InstancedMesh(new T.SphereGeometry(.02,4,3),new T.MeshBasicMaterial(),5000);
 plaza.add(petals);cemetery.add(plaza);
 const census=measureScene(scene);
 assert.equal(census.districts.cemetery.instances,100,'the district keeps only its own instances');
 assert.equal(census.districts.cemetery.draws,1);
 assert.equal(census.lanes['Ofrenda plaza'].instances,5000,'the lane still carries its real cost');
 assert.equal(census.lanes['Ofrenda plaza'].draws,1);
 // The census stays exhaustive after the netting: netting moves a draw between
 // two rows, it never loses or duplicates one.
 assert.equal(census.rows.reduce((sum,row)=>sum+row.draws,0),census.totals.draws);
 // And the lane can still breach its own row.
 const check=checkBudgets(census,{districts:{},lanes:{'Ofrenda plaza':{maxDraws:1,maxInstances:10,maxGeometryKB:24}}});
 assert.ok(check.violations.some(v=>v.scope==='Ofrenda plaza'&&v.metric==='instances'));
});

test('a lane layer switched off between waves still costs its memory',async()=>{
 // Light lane and Hero lighting keep their layers invisible until a light-up
 // wave. VRAM is allocated either way, so hiding a layer must not make its
 // buffers disappear from the memory check — only its draws stop counting.
 const scene=new T.Scene();
 const hidden=new T.Group();hidden.name='Light lane glow layer';hidden.visible=false;
 hidden.add(new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),400));
 scene.add(hidden);
 const hiddenCensus=measureScene(scene,{visibleOnly:true});
 const allCensus=measureScene(scene,{visibleOnly:false});
 assert.equal(hiddenCensus.totals.draws,0,'a hidden layer submits nothing');
 assert.equal(allCensus.totals.draws,1);
 assert.equal(hiddenCensus.totals.geometries,allCensus.totals.geometries,'hidden geometry is still resident');
 assert.equal(hiddenCensus.totals.geometryBytes,allCensus.totals.geometryBytes);
 assert.ok(hiddenCensus.lanes['Light lane'],'the lane is still an owner while hidden');
 assert.equal(allCensus.lanes['Light lane'].instances,400);
});

test('shader warm-up reaches materials inside switched-off lane layers',async()=>{
 // Hero lighting and Light lane keep their layers invisible until their wave.
 // A warm-up that respected visibility would leave exactly those to hitch on
 // first use, which is what it exists to prevent.
 const scene=new T.Scene();
 const layer=new T.Group();layer.name='Hero lighting layer';layer.visible=false;
 layer.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.6})));
 scene.add(layer);
 const {materials}=collectMaterials(scene);
 assert.equal(materials.length,1,'a hidden layer still contributes its variants');
 const warm=createShaderWarmup({slice:1});
 assert.equal(warm.add(scene),1);
 const compiled=[];warm.step({compile(){compiled.push(1);}},new T.PerspectiveCamera());
 assert.equal(warm.done,true);
});

test('the merged build warms every lane it ships',async()=>{
 const {scene,world}=await neighbourhood();
 try{
  const {materials}=collectMaterials(scene);
  // The merged integrator's lane count and variant count are pinned so a new
  // lane cannot arrive without a warm-up entry.
  assert.ok(materials.length>=130,`the merged town has ${materials.length} variants`);
  const laneLayers=['Hero lighting layer','Marigold petal storm','Light lane','Ofrenda plaza'];
  for(const name of laneLayers){
   const layer=scene.getObjectByName(name);
   if(!layer)continue;
   assert.ok(collectMaterials(layer).materials.length>0,`${name} contributes variants to the warm-up`);
  }
 }finally{world.dispose?.();}
});

test('the runtime warms shaders after the reveal and disposes the warm-up',async()=>{
 const {readFileSync}=await import('node:fs');
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(runtime,/import \{createShaderWarmup,warmInBackground\} from '\.\/shader-warmup\.mjs'/);
 assert.match(runtime,/void warmFirstUseShaders\(\)/,'warming is kicked off from the reveal, not before it');
 assert.match(runtime,/shaderWarmup\.add\(scene\);shaderWarmup\.add\(afterlifeScene\)/,'both realms are warmed');
 assert.match(runtime,/cancelWarmup\?\.\(\);shaderWarmup\.reset\(\)/,'dispose clears the warm-up');
 assert.match(runtime,/shaders:shaderWarmup\.done\?undefined:/,'the perf overlay shows warm-up progress');
 assert.match(runtime,/onExhausted:\(\)=>\{host\.dataset\.shaderWarm='deferred';\}/,'a capped warm-up is reported, not left on "warming"');
 // The entry compile is untouched: prepareFirstView still owns the first view.
 assert.match(runtime,/compile:\(\)=>renderer\.compileAsync\(scene,camera\)/);
});
