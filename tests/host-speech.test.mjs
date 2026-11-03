import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechPlayer,chooseVoice} from '../src/host-speech.mjs';

function setup(voices=[{lang:'en-US',localService:true}]){
 const utterances=[],states=[],timers=new Map();let timer=0,cancelled=0;
 const synth={getVoices:()=>voices,cancel:()=>cancelled++,speak:u=>utterances.push(u)};
 const player=createSpeechPlayer({synth,createUtterance:text=>({text}),onState:s=>states.push(s),schedule:fn=>{timers.set(++timer,fn);return timer;},unschedule:id=>timers.delete(id)});
 return {player,utterances,states,timers,get cancelled(){return cancelled;}};
}
test('speech prefers a matching local voice and the Mexican Spanish variant',()=>{
 const mx={lang:'es-MX',localService:true},es={lang:'es-ES',localService:true},remote={lang:'es-MX',localService:false};
 assert.equal(chooseVoice([es,remote,mx],'es-MX'),mx);
 assert.equal(chooseVoice([es],'es-MX'),es);
 assert.equal(chooseVoice([{lang:'en-US'}],'es-MX'),undefined);
});
test('starting and stopping cancel prior speech and ignore stale callbacks',()=>{
 const t=setup();t.player.play('First memory','en-US');const first=t.utterances[0];first.onstart();
 assert.equal(t.states.at(-1),'speaking');t.player.play('Another memory','en-US');
 first.onend();assert.equal(t.states.at(-1),'loading','old completion cannot finish new story');
 t.utterances[1].onstart();t.player.stop();const count=t.states.length;
 t.utterances[1].onerror();assert.equal(t.states.length,count);assert.ok(t.cancelled>=3);assert.equal(t.timers.size,0);
});
test('missing or mismatched voices retain a readable fallback without pretending to speak',()=>{
 const states=[];const p=createSpeechPlayer({onState:s=>states.push(s)});assert.equal(p.play('Memory','en-US'),false);assert.equal(states.at(-1),'unavailable');
 const t=setup();assert.equal(t.player.play('Recuerdo','es-MX'),false);assert.equal(t.utterances.length,0);assert.equal(t.states.at(-1),'unavailable');
});
test('silent speech startup times out and errors cannot leave a host speaking forever',()=>{
 const t=setup();t.player.play('A memory','en-US');[...t.timers.values()][0]();assert.equal(t.states.at(-1),'unavailable');
 const count=t.states.length;t.utterances[0].onstart();assert.equal(t.states.length,count);
 t.player.play('Another','en-US');t.utterances[1].onstart();t.utterances[1].onerror();assert.equal(t.states.at(-1),'unavailable');
});
