import test from 'node:test';import assert from 'node:assert/strict';import{renderProfile,createFrameBudget,resolvePreset,gpuTierPreset,normalisePreset,QUALITY_PRESETS}from '../src/render-policy.mjs';
test('large high-DPR displays stay within a physical pixel budget',()=>{for(const [width,height,dpr,coarse]of [[390,844,3,true],[1024,1366,2,true],[1440,900,2,false],[3840,2160,2,false],[7680,4320,1,false]]){const p=renderProfile({width,height,dpr,coarse});assert.ok(width*height*p.ratio**2<=1800001);assert.ok(p.ratio<=dpr);assert.equal(p.fps,coarse?30:60);}});
test('automatic constrained-device profile reduces pixel, shadow and distant-detail work while retaining the 30 FPS cap',()=>{
 for(const [width,height] of [[1366,768],[1920,1080]]){
  const profile=renderProfile({width,height,dpr:2,coarse:false,cores:4,memory:4});
  const pixels=Math.round(width*height*profile.ratio*profile.ratio);
  assert.ok(pixels<=800000,`${width}x${height} budget is ${pixels} physical pixels`);
  assert.equal(profile.detail,.68,'small props and articulated crowd proxy sooner; neither is removed from the world');
  assert.equal(profile.shadows,false,'constrained automatic mode avoids the shadow-map pass');
  assert.equal(profile.shadowSize,1024);
  assert.equal(profile.fps,30);
 }
});

test('automatic desktop profile preserves desktop pixel budget and full-distance detail',()=>{
 for(const [width,height] of [[1366,768],[1920,1080]]){
  const profile=renderProfile({width,height,dpr:2,coarse:false,cores:8,memory:8});
  const pixels=Math.round(width*height*profile.ratio*profile.ratio);
  assert.ok(pixels<=1200000,`${width}x${height} desktop pixel budget is ${pixels}`);
  assert.equal(profile.detail,1);
  assert.equal(profile.shadows,true);
 }
});
test('manual light/high settings and automatic downshifts have distinct costs',()=>{const input={width:1200,height:800,dpr:2};const a=renderProfile(input),b=renderProfile({...input,tier:1}),c=renderProfile({...input,tier:2});assert.ok(a.ratio>b.ratio&&b.ratio>c.ratio);assert.equal(c.shadows,false);assert.equal(renderProfile({...input,quality:'low'}).shadows,false);assert.equal(renderProfile({...input,quality:'high'}).bloom,true);});
test('slow startup, idle periods and manual settings do not trigger automatic degradation',()=>{const b=createFrameBudget();for(let i=0;i<200;i++)b.sample(.1,{quality:'high'});assert.equal(b.tier,0);for(let i=0;i<200;i++)b.sample(.1,{active:false});assert.equal(b.tier,0);for(let i=0;i<40;i++)b.sample(.1);assert.equal(b.tier,0);for(let i=0;i<150;i++)b.sample(.1);assert.equal(b.tier,2);b.reset();assert.equal(b.tier,0);});
test('healthy frame samples keep the automatic profile stable',()=>{const b=createFrameBudget();for(let i=0;i<2000;i++)b.sample(1/60);assert.equal(b.tier,0);});
test('automatic quality restores one tier after sustained healthy capped frames and backs off after a failed probe',()=>{const b=createFrameBudget();for(let i=0;i<200;i++)b.sample(.1);assert.equal(b.tier,2);for(let i=0;i<300;i++)b.sample(1/30,{fps:30});assert.equal(b.tier,2,'a short good interval cannot raise quality');for(let i=0;i<360;i++)b.sample(1/30,{fps:30});assert.equal(b.tier,1);for(let i=0;i<100;i++)b.sample(.05,{fps:60});assert.equal(b.tier,2,'a failed recovery returns to the stable tier');for(let i=0;i<900;i++)b.sample(1/30,{fps:30});assert.equal(b.tier,2,'the next probe waits longer instead of oscillating');for(let i=0;i<400;i++)b.sample(1/30,{fps:30});assert.equal(b.tier,1);for(let i=0;i<3000;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,0);});

test('the adaptive default is untouched by the preset system',()=>{
 for(const [width,height] of [[1366,768],[1920,1080]]){
  const plain=renderProfile({width,height,dpr:2});
  const explicit=renderProfile({width,height,dpr:2,preset:'adaptive'});
  assert.deepEqual(explicit,plain);
  assert.equal(plain.preset,'adaptive');
  assert.deepEqual(plain.density,{crowd:1,particles:1,effects:1},'adaptive density multipliers are exactly 1');
  assert.equal(plain.msaa,2);
  assert.equal(plain.bloomStrength,.28);
 }
// Wave 4 added school/laptop presets; low remains for backward compatibility.
// Neither school nor laptop is reachable without ?quality=, and the default
// profile above is identical.
 assert.deepEqual(QUALITY_PRESETS,['adaptive','high','low','school','laptop']);
});

test('the high preset raises the DPR cap, shadows, detail and density at both desktop sizes',()=>{
 for(const [width,height] of [[1366,768],[1920,1080]]){
  for(const dpr of [1,2]){
   const adaptive=renderProfile({width,height,dpr});
   const high=renderProfile({width,height,dpr,preset:'high'});
   assert.ok(high.ratio>=adaptive.ratio,`${width}x${height}@${dpr} ratio ${high.ratio} >= ${adaptive.ratio}`);
   assert.ok(high.ratio<=2.5);
   assert.ok(width*height*high.ratio**2<=6200001,`${width}x${height}@${dpr} stays inside the high pixel ceiling`);
   assert.equal(high.shadows,true);
   assert.equal(high.shadowSize,2048);
   assert.equal(high.bloom,true);
   assert.ok(high.detail>adaptive.detail,'crowd/prop detail distance grows');
   assert.deepEqual(high.density,{crowd:1.4,particles:1.6,effects:1.25});
   assert.equal(high.msaa,4);
   assert.ok(high.bloomStrength>.28);
   assert.equal(high.fps,60);
  }
 }
 const retina=renderProfile({width:1920,height:1080,dpr:2,preset:'high'});
 assert.ok(retina.ratio>1.7,'a 1080p retina laptop gets a visibly sharper high profile');
});

test('the high preset never lowers an explicit choice and still adapts down when frames are slow',()=>{
 const low=renderProfile({width:1920,height:1080,dpr:2,quality:'low',preset:'high'});
 assert.equal(low.bloom,false);assert.equal(low.shadows,false);assert.equal(low.fps,30);
 const base=renderProfile({width:1920,height:1080,dpr:2,preset:'high'});
 const down=renderProfile({width:1920,height:1080,dpr:2,preset:'high',tier:2});
 assert.ok(down.ratio<base.ratio,'automatic tiers still lower the pixel work inside the high preset');
 assert.ok(down.detail<base.detail,'automatic tiers still shorten the detail distance inside the high preset');
 assert.equal(down.shadows,false,'a sustained slow window still drops the shadow pass');
 const constrained=renderProfile({width:1366,height:768,dpr:2,cores:4,memory:4,preset:'high'});
 assert.ok(constrained.ratio<=2.5&&constrained.detail>0);
});

test('preset resolution: URL wins, detect consults the GPU string, everything else is adaptive',()=>{
 assert.equal(resolvePreset({search:'?quality=high'}),'high');
 assert.equal(resolvePreset({search:'?quality=HIGH&perf=1'}),'high');
 assert.equal(resolvePreset({search:'?quality=adaptive'}),'adaptive');
 assert.equal(resolvePreset({search:'?quality=bogus'}),'adaptive');
 assert.equal(resolvePreset({search:'?perf=1'}),'adaptive');
 assert.equal(resolvePreset({search:''}),'adaptive');
 assert.equal(resolvePreset({search:'?quality=detect',gpu:'ANGLE (NVIDIA GeForce RTX 5050 Laptop GPU)'}),'high');
 assert.equal(resolvePreset({search:'?quality=detect',gpu:'ANGLE (Intel, Intel(R) UHD Graphics 620)'}),'adaptive');
 assert.equal(resolvePreset({search:'?quality=gpu',gpu:'Apple M1 Pro'}),'high');
 assert.equal(normalisePreset(' High '),'high');assert.equal(normalisePreset('ultra'),'adaptive');
});

test('confirmed software gets the School profile without affecting hardware or explicit settings',()=>{
 assert.equal(resolvePreset({backend:'software'}),'school');
 assert.equal(resolvePreset({backend:'software',search:'?quality=detect',gpu:()=>{throw Error('Software must not probe twice');}}),'school');
 for(const preset of QUALITY_PRESETS)assert.equal(resolvePreset({backend:'software',search:'?quality='+preset}),preset);
 for(const backend of ['hardware','unknown'])assert.equal(resolvePreset({backend}),'adaptive');
 const input={width:1366,height:768,dpr:1,quality:'auto'};
 assert.equal(renderProfile(input).shadows,true);
 const fallback=renderProfile({...input,tier:2});
 assert.equal(fallback.shadows,false);
 assert.ok(input.width*input.height*fallback.ratio**2<=700000.001);
});

test('GPU tier detection is cheap, conservative and keeps software rasterisers adaptive',()=>{
 assert.equal(gpuTierPreset('ANGLE (NVIDIA, NVIDIA GeForce RTX 5050 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)'),'high');
 assert.equal(gpuTierPreset('ANGLE (NVIDIA GeForce GTX 1650/PCIe/SSE2)'),'high');
 assert.equal(gpuTierPreset('ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11)'),'high');
 for(const name of ['SwiftShader','llvmpipe (LLVM 15.0.6, 256 bits)','Microsoft Basic Render Driver',''])
  assert.equal(gpuTierPreset(name),'adaptive',name);
 assert.equal(gpuTierPreset(undefined),'adaptive');
 assert.equal(gpuTierPreset('NVIDIA GeForce RTX 5050',{cores:4}),'adaptive','a four-core device stays adaptive');
 assert.equal(gpuTierPreset('NVIDIA GeForce RTX 5050',{memory:4}),'adaptive','low memory stays adaptive');
});

test('the GPU name is only probed when ?quality=detect asks for it',()=>{
 let probes=0;
 const gpu=()=>{probes++;return 'ANGLE (NVIDIA GeForce RTX 5050 Laptop GPU)';};
 assert.equal(resolvePreset({search:'?quality=high',gpu}),'high');
 assert.equal(resolvePreset({search:'',gpu}),'adaptive');
 assert.equal(resolvePreset({search:'?quality=adaptive',gpu}),'adaptive');
 assert.equal(probes,0,'the default and explicit presets never touch the GPU probe');
 assert.equal(resolvePreset({search:'?quality=detect',gpu}),'high');
 assert.equal(probes,1);
 assert.equal(resolvePreset({search:'?quality=detect',gpu:'Intel UHD Graphics 620'}),'adaptive');
});

test('weak integrated GPUs on low-end hardware get the low preset',()=>{
 // Intel UHD with 4 cores or 4 GB memory -> low (fewer lights, lower pixel ratio)
 assert.equal(gpuTierPreset('Intel UHD Graphics 620',{cores:4,memory:8}),'low');
 assert.equal(gpuTierPreset('Intel UHD Graphics 620',{cores:8,memory:4}),'low');
 // Intel UHD with 8 cores and 8 GB stays adaptive (not weak enough)
 assert.equal(gpuTierPreset('Intel UHD Graphics 620',{cores:8,memory:8}),'adaptive');
 // Discrete RTX with 4 cores stays adaptive (not integrated)
 assert.equal(gpuTierPreset('NVIDIA GeForce RTX 5050',{cores:4,memory:8}),'adaptive');
 // Software rasteriser stays adaptive
 assert.equal(gpuTierPreset('llvmpipe (LLVM 15.0.6, 256 bits)',{cores:4,memory:4}),'adaptive');
});

test('the low preset resolves from ?quality=low',()=>{
 assert.equal(resolvePreset({search:'?quality=low'}),'low');
 assert.equal(resolvePreset({search:'?quality=LOW'}),'low');
 assert.equal(normalisePreset(' low '),'low');
});

test('the low preset lowers pixel ratio, density, lights and shadows',()=>{
 const p=renderProfile({width:1366,height:768,dpr:1,cores:4,memory:4,preset:'low'});
 assert.ok(p.ratio<=1,'low preset caps pixel ratio at 1');
 assert.ok(p.ratio>0,'low preset still renders');
 assert.equal(p.shadows,false,'low preset disables shadows');
 assert.equal(p.fps,30,'low preset targets 30 fps');
 assert.deepEqual(p.density,{crowd:0.7,particles:0.6,effects:0.5},'low preset reduces density');
 assert.equal(p.msaa,2,'low preset uses 2x MSAA');
 assert.equal(p.preset,'low','profile reports low preset');
});
