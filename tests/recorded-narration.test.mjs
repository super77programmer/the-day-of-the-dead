import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecordedNarration} from '../src/recorded-narration.mjs';

function setup(){
 const audios=[],states=[],timers=new Map();let next=0;
 const player=createRecordedNarration({createAudio:src=>{const audio={src,paused:0,loaded:0,play:()=>Promise.resolve(),pause(){this.paused++;},removeAttribute(){this.src='';},load(){this.loaded++;}};audios.push(audio);return audio;},onState:state=>states.push(state),schedule:fn=>{timers.set(++next,fn);return next;},unschedule:id=>timers.delete(id)});
 return {player,audios,states,timers};
}
test('recorded narration animates the host only after actual playback begins',()=>{
 const t=setup();t.player.play('/audio/home-en.mp3');assert.equal(t.states.at(-1),'loading');
 t.audios[0].onplaying();assert.equal(t.states.at(-1),'speaking');assert.equal(t.timers.size,0);
 t.audios[0].onended();assert.equal(t.states.at(-1),'ended');
});
test('a new chapter stops and releases the previous audio, with stale events ignored',()=>{
 const t=setup();t.player.play('/audio/home-en.mp3');const first=t.audios[0],stale=first.onended;
 t.player.play('/audio/kitchen-en.mp3');assert.equal(first.paused,1);assert.equal(first.src,'');assert.equal(first.onplaying,null);
 stale();assert.equal(t.states.at(-1),'loading');t.audios[1].onplaying();t.player.stop();assert.equal(t.states.at(-1),'stopped');assert.equal(t.timers.size,0);
});
test('a late rejected play promise cannot interrupt a newer chapter',async()=>{
 const t=setup();let reject;
 t.player.play('/audio/home-en.mp3');t.player.stop();
 const pending=new Promise((_resolve,fail)=>reject=fail);
 t.audios.length=0;
 const states=[],list=[];const p=createRecordedNarration({createAudio:src=>{const a={src,play:()=>src==='first'?pending:Promise.resolve(),pause(){},removeAttribute(){},load(){}};list.push(a);return a;},onState:s=>states.push(s)});
 p.play('first');p.play('second');reject(new Error('cancelled'));await Promise.resolve();assert.equal(states.at(-1),'loading');list[1].onplaying();assert.equal(states.at(-1),'speaking');p.stop();
});
test('play rejection and media errors stop the host and retain the transcript fallback',async()=>{
 const states=[];const p=createRecordedNarration({createAudio:()=>({play:()=>Promise.reject(new Error('blocked')),pause(){},removeAttribute(){},load(){}}),onState:s=>states.push(s)});
 p.play('/audio/home-en.mp3');await Promise.resolve();assert.equal(states.at(-1),'unavailable');p.stop();
 const t=setup();t.player.play('/audio/cemetery-en.mp3');t.audios[0].onplaying();t.audios[0].onerror();assert.equal(t.states.at(-1),'unavailable');assert.equal(t.audios[0].paused,1);
});
test('missing audio and a stalled load are explicit fallback states',()=>{
 const t=setup();assert.equal(t.player.play(''),false);assert.equal(t.states.at(-1),'unavailable');assert.equal(t.audios.length,0);
 t.player.play('/audio/home-en.mp3');[...t.timers.values()][0]();assert.equal(t.states.at(-1),'unavailable');assert.equal(t.audios[0].src,'');assert.equal(t.timers.size,0);
});
