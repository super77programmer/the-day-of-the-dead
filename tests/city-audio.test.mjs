import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundSession,cityMusicMix} from '../src/city-audio-model.mjs';
test('music is opt-in, deduplicates loading, and ignores disabled or disposed loads',async()=>{
 let loadCount=0,startCount=0,resolve;const ready=new Promise(r=>resolve=r),s=createSoundSession({load:()=>{loadCount++;return ready;},start:()=>{startCount++;return {stop(){},mix(){}};}});
 assert.equal(loadCount,0);const first=s.enable(),second=s.enable();s.setEnabled(false);resolve({});assert.equal(await first,false);assert.equal(await second,false);assert.equal(loadCount,1);assert.equal(startCount,0);
 assert.equal(await s.enable(),true);assert.equal(startCount,1);s.dispose();assert.equal(await s.enable(),false);
});
test('one sound owner stops its engine and preserves paused/ducked state across load',async()=>{
 const states=[],mixes=[];let stopped=0;const s=createSoundSession({load:async()=>({}),start:()=>({stop(){stopped++;},mix:state=>mixes.push(state)}),onState:state=>states.push(state)});
 s.update({paused:true,ducked:true,position:[-19,1,-31]});await s.enable();assert.equal(mixes.at(-1).paused,true);s.setEnabled(false);assert.equal(stopped,1);assert.equal(states.at(-1),'off');
});
test('music failures retain an explicit fallback and no running engine',async()=>{
 let running=0;const states=[],s=createSoundSession({load:async()=>{throw new Error('offline');},start:()=>{running++;},onState:x=>states.push(x)});assert.equal(await s.enable(),false);assert.equal(running,0);assert.equal(states.at(-1),'unavailable');
});
test('courtyard proximity is bounded, narration ducks music and quiet scenes reduce its bed',()=>{
 const near=cityMusicMix({position:[-19.5,1.75,-31.2]}),far=cityMusicMix({position:[60,1.75,-5]}),duck=cityMusicMix({position:[-19.5,1.75,-31.2],ducked:true});
 assert.ok(near.gain>far.gain);assert.ok(near.gain<=.2&&far.gain>=0);assert.ok(duck.gain<near.gain*.3);assert.equal(cityMusicMix({position:[0,0,0],paused:true}).gain,0);
});
test('spatial audio anchors to all town and afterlife concert stages without swelling at home entrance',()=>{
 const entrance=cityMusicMix({position:[0,1.75,-10]});
 const plazaStage=cityMusicMix({position:[0,1.75,-46.8]});
 const marketStage=cityMusicMix({position:[35,1.75,-55.8]});
 const plazuelaStage=cityMusicMix({position:[-43.8,1.75,-29.2]});
 const afterlifeStage=cityMusicMix({position:[58,149.75,-172]});
 assert.ok(entrance.gain<.04,'entrance stays quiet rather than pulling toward a distant courtyard');
 assert.equal(plazaStage.stage,'plaza');assert.ok(plazaStage.gain>.15);
 assert.equal(marketStage.stage,'market');assert.ok(marketStage.gain>.15);
 assert.equal(plazuelaStage.stage,'plazuela');assert.ok(plazuelaStage.gain>.15);
 assert.equal(afterlifeStage.stage,'afterlife');assert.ok(afterlifeStage.gain>.15);
});
