import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceURL} from './helpers/source-loader.mjs';
const {createInterviewSpeech}=await import(await sourceURL(new URL('../src/interview-speech.ts',import.meta.url).pathname));
test('device dialogue uses selected language voices, advances turns, pauses and cancels stale callbacks',()=>{
 const lines=[],states=[],engine={cancelled:0,speak:line=>lines.push(line),cancel(){this.cancelled++;},pause(){},resume(){}};
 const reporter={lang:'fr-FR',voiceURI:'fr-a'},tourist={lang:'fr-CA',voiceURI:'fr-b'};
 const controller=createInterviewSpeech({language:'fr-FR',turns:[{role:'reporter',text:'Que voyez-vous ?'},{role:'tourist',text:'Je vois des fleurs.'}],voices:{reporter,tourist},onState:state=>states.push(state)},engine,text=>({text}));
 controller.start();assert.equal(lines[0].voice,reporter);assert.equal(lines[0].lang,'fr-FR');assert.equal(lines[0].rate,1);
 controller.pause();assert.equal(states.at(-1).paused,true);controller.resume();assert.equal(states.at(-1).paused,false);
 lines[0].onend();assert.equal(lines[1].voice,tourist);controller.stop();const length=lines.length;lines[1].onend();assert.equal(lines.length,length);assert.equal(states.at(-1).playing,false);assert.equal(engine.cancelled,1);
});
test('a missing matching voice does not substitute another language',()=>{
 let speaks=0,state;const engine={speak(){speaks++;},cancel(){}};
 const controller=createInterviewSpeech({language:'de-DE',turns:[{role:'reporter',text:'Guten Tag.'}],voices:{reporter:{lang:'en-US'}},onState:next=>state=next},engine,text=>({text}));
 controller.start();assert.equal(speaks,0);assert.equal(state.playing,false);assert.match(state.error,/installed voice/);
});
test('speech completion and errors settle the controls without automatic retries',()=>{
 let line,state,calls=0;const engine={speak:value=>{line=value;calls++;},cancel(){}};
 const options={language:'de-DE',turns:[{role:'tourist',text:'Ich möchte lernen.'}],voices:{tourist:{lang:'de-DE'}},onState:next=>state=next};
 const controller=createInterviewSpeech(options,engine,text=>({text}));controller.start();line.onend();assert.equal(state.playing,false);assert.equal(state.index,1);
 controller.start();line.onerror();assert.equal(calls,2);assert.equal(state.playing,false);assert.match(state.error,/could not continue/);
});
