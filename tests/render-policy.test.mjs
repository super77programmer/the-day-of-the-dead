import test from 'node:test';import assert from 'node:assert/strict';import{renderProfile,createFrameBudget}from '../src/render-policy.mjs';
test('large high-DPR displays stay within a physical pixel budget',()=>{for(const [width,height,dpr,coarse]of [[390,844,3,true],[1024,1366,2,true],[1440,900,2,false],[3840,2160,2,false],[7680,4320,1,false]]){const p=renderProfile({width,height,dpr,coarse});assert.ok(width*height*p.ratio**2<=1800001);assert.ok(p.ratio<=dpr);assert.equal(p.fps,coarse?30:60);}});
test('manual light/high settings and automatic downshifts have distinct costs',()=>{const input={width:1200,height:800,dpr:2};const a=renderProfile(input),b=renderProfile({...input,tier:1}),c=renderProfile({...input,tier:2});assert.ok(a.ratio>b.ratio&&b.ratio>c.ratio);assert.equal(c.shadows,false);assert.equal(renderProfile({...input,quality:'low'}).shadows,false);assert.equal(renderProfile({...input,quality:'high'}).bloom,true);});
test('slow startup, idle periods and manual settings do not trigger automatic degradation',()=>{const b=createFrameBudget();for(let i=0;i<200;i++)b.sample(.1,{quality:'high'});assert.equal(b.tier,0);for(let i=0;i<200;i++)b.sample(.1,{active:false});assert.equal(b.tier,0);for(let i=0;i<40;i++)b.sample(.1);assert.equal(b.tier,0);for(let i=0;i<150;i++)b.sample(.1);assert.equal(b.tier,2);b.reset();assert.equal(b.tier,0);});
test('healthy frame samples keep the automatic profile stable',()=>{const b=createFrameBudget();for(let i=0;i<2000;i++)b.sample(1/60);assert.equal(b.tier,0);});

test('automatic quality recovers after sustained healthy capped frames, without flapping',()=>{
 const budget=createFrameBudget();for(let i=0;i<200;i++)budget.sample(.1);assert.equal(budget.tier,2);
 for(let i=0;i<300;i++)budget.sample(1/30);assert.equal(budget.tier,2,'brief recovery cannot immediately raise quality');
 for(let i=0;i<1800;i++)budget.sample(1/30);assert.equal(budget.tier,0,'healthy 30 FPS capped tiers can recover');
 for(let i=0;i<500;i++)budget.sample(1/60);assert.equal(budget.tier,0);
});
