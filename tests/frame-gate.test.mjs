import test from 'node:test';import assert from 'node:assert/strict';import {createFrameGate} from '../src/frame-gate.mjs';import {renderProfile,createFrameBudget} from '../src/render-policy.mjs';
test('constant dirty music updates cannot exceed the selected cap at common refresh rates',()=>{
 for(const hz of [60,90,120,144,240])for(const fps of [30,60]){const gate=createFrameGate();let admitted=0;for(let i=0;i<hz*10;i++)if(gate.due(100+i*1000/hz,fps))admitted++;assert.ok(Math.abs(admitted-fps*10)<=2,`${hz} Hz / ${fps} FPS admitted ${admitted}`);}
});
test('frame cadence keeps the newest sample after long gaps without a catch-up burst',()=>{const gate=createFrameGate();assert.ok(gate.due(100,60));assert.equal(gate.due(101,60),false);assert.ok(gate.due(60000,60));for(let i=1;i<5;i++)assert.equal(gate.due(60000+i,60),false);assert.ok(gate.due(60001,30),'tier change establishes the new cadence');assert.equal(gate.due(NaN,60),false);});
test('automatic desktop avoids bloom and caps physical pixel/shadow work; manual glow stays available',()=>{const auto=renderProfile({width:1920,height:1080,dpr:2}),glow=renderProfile({width:1920,height:1080,dpr:2,quality:'high'});assert.ok(1920*1080*auto.ratio**2<=1200001);assert.equal(auto.shadowSize,1024);assert.equal(auto.bloom,false);assert.equal(auto.fps,60);assert.equal(glow.bloom,true);assert.equal(glow.shadowSize,2048);});

test('automatic budget responds to sustained 40 FPS on a 60 FPS target without degrading a healthy 30 FPS cap',()=>{const desktop=createFrameBudget(),limited=createFrameBudget();for(let i=0;i<600;i++){desktop.sample(1/40,{fps:60});limited.sample(1/30,{fps:30});}assert.ok(desktop.tier>0);assert.equal(limited.tier,0);});

test('small vsync jitter does not discard a 60 Hz frame',()=>{
 const gate=createFrameGate(),jitter=[0,-.8,.35,-.63,.5,-.25];
 const frames=Array.from({length:600},(_,i)=>200+i*1000/60+jitter[i%jitter.length]);
 assert.equal(frames.filter(now=>gate.due(now,60)).length,600);
});

test('Automatic responds to repeated dropped frames even when the average is fast',()=>{
 const adaptive=createFrameBudget();
 for(let i=0;i<600;i++)adaptive.sample(i%6===0?.033:.016);
 assert.ok(adaptive.tier>0);
 const isolated=createFrameBudget();
 for(let i=0;i<600;i++)isolated.sample(i%100===0?.033:.016);
 assert.equal(isolated.tier,0);
});
