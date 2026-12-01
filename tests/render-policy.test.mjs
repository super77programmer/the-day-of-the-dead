import test from 'node:test';import assert from 'node:assert/strict';import{renderProfile,createFrameBudget}from '../src/render-policy.mjs';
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

test('automatic desktop profile stays within budget and uses its higher desktop detail tier',()=>{
 for(const [width,height] of [[1366,768],[1920,1080]]){
  const profile=renderProfile({width,height,dpr:2,coarse:false,cores:8,memory:8});
  const pixels=Math.round(width*height*profile.ratio*profile.ratio);
  assert.ok(pixels<=1200000,`${width}x${height} desktop budget is ${pixels} physical pixels`);
  assert.equal(profile.detail,.84);
  assert.equal(profile.shadows,true);
 }
});
test('manual light/high settings and automatic downshifts have distinct costs',()=>{const input={width:1200,height:800,dpr:2};const a=renderProfile(input),b=renderProfile({...input,tier:1}),c=renderProfile({...input,tier:2});assert.ok(a.ratio>b.ratio&&b.ratio>c.ratio);assert.equal(c.shadows,false);assert.equal(renderProfile({...input,quality:'low'}).shadows,false);assert.equal(renderProfile({...input,quality:'high'}).bloom,true);});
test('slow startup, idle periods and manual settings do not trigger automatic degradation',()=>{const b=createFrameBudget();for(let i=0;i<200;i++)b.sample(.1,{quality:'high'});assert.equal(b.tier,0);for(let i=0;i<200;i++)b.sample(.1,{active:false});assert.equal(b.tier,0);for(let i=0;i<40;i++)b.sample(.1);assert.equal(b.tier,0);for(let i=0;i<150;i++)b.sample(.1);assert.equal(b.tier,2);b.reset();assert.equal(b.tier,0);});
test('healthy frame samples keep the automatic profile stable',()=>{const b=createFrameBudget();for(let i=0;i<2000;i++)b.sample(1/60);assert.equal(b.tier,0);});
test('automatic quality restores one tier after sustained healthy capped frames and backs off after a failed probe',()=>{const b=createFrameBudget();for(let i=0;i<200;i++)b.sample(.1);assert.equal(b.tier,2);for(let i=0;i<600;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,2,'a short good interval cannot raise quality');for(let i=0;i<720;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,1);for(let i=0;i<100;i++)b.sample(.05,{fps:60});assert.equal(b.tier,2,'a failed recovery returns to the stable tier');for(let i=0;i<1800;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,2,'the next probe waits longer instead of oscillating');for(let i=0;i<800;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,1);for(let i=0;i<3000;i++)b.sample(1/60,{fps:60});assert.equal(b.tier,0);});
