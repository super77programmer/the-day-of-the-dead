import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
import {pausedScoreOffset,resumedScoreOrigin,cityMusicMix} from '../src/city-audio-model.mjs';
import {buildMusicScore,scheduleScoreWindow} from '../src/music-scores.mjs';
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const syntax=ts.createSourceFile('main.ts',source,ts.ScriptTarget.ESNext,true);
const fn=name=>syntax.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(syntax);
function run(names,state){
 const ctx=vm.createContext(state);
 vm.runInContext(ts.transpileModule(names.map(fn).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return ctx;
}
test('Academic Living stops preserve the existing opening score; other modes still pick location music',()=>{
 const c=run(['recommendedTrackForWorld'],{world:{},tourMode:'academic-tour',academicStarting:false,academicActive:false,currentChapter:'threshold'});
 for(const stop of ['threshold','home','playroom','market','plaza','tomb']){
   c.currentChapter=stop;assert.equal(c.recommendedTrackForWorld(),'courtyard');
 }
 c.world.exploringUnderworld=true;assert.equal(c.recommendedTrackForWorld(),'lantern-overture');
 c.world.exploringUnderworld=false;c.tourMode='free-roam';c.currentChapter='market';
 assert.equal(c.recommendedTrackForWorld(),'marigold');
});
test('the reading entry gets consent before async work without overriding explicit mute',()=>{
 let starts=0;
 const c=run(['startGuidedMusic'],{readingMode:true,readingMusicConsent:false,sound:false,storedMusicMuted:()=>true,toggleSound(){starts++;}});
 c.startGuidedMusic();
 assert.equal(starts,0);assert.equal(c.readingMusicConsent,false);
 c.storedMusicMuted=()=>false;c.startGuidedMusic();
 assert.equal(starts,1);assert.equal(c.readingMusicConsent,true);
 assert.ok(fn('startAcademicJourney').indexOf('startGuidedMusic()')<fn('startAcademicJourney').indexOf('await loadClassroom()'));
 assert.match(fn('showWorldShell'),/crossFade\([^\n]+refreshCityAudio\(true\)/);
});
test('temporarily switching music sources does not save a mute or suppress narration by changing user settings',()=>{
 let args=[];
 const c=run(['suspendOriginalMusic'],{sound:true,manualTrackSelected:true,updateSoundButtons(){},cityAudio:{setEnabled(...input){args=input;}}});
 c.suspendOriginalMusic();
 assert.equal(c.sound,false);
 assert.equal(args[0],false);assert.equal(args[1].remember,false);
 assert.match(fn('playConcertMusic'),/if\(sound\)suspendOriginalMusic\(\)/);
 assert.match(fn('refreshCityAudio'),/ducked:hostUI\.open\|\|!!classroomLessons\?\.open/);
 const full=cityMusicMix({position:[-19.5,1.75,-31.2]});
 const narration=cityMusicMix({position:[-19.5,1.75,-31.2],ducked:true});
 assert.ok(narration.gain>0&&narration.gain<full.gain);
});
test('a pause resumes the actual Courtyard score at its saved offset, not its opening notes',()=>{
 const {score,period}=buildMusicScore('courtyard');
 const offset=pausedScoreOffset(17.8,10);
 assert.ok(offset>7&&offset<8);
 const origin=resumedScoreOrigin(120,offset),window=[];
 scheduleScoreWindow({score,period,index:0,cycle:0,start:origin,now:120.08},(e,at)=>window.push([e.time,at]));
 assert.ok(window.length>0);
 assert.ok(window.every(([time,at])=>time>=7.7&&at>=120.08));
 assert.equal(pausedScoreOffset(2,3),0);
 const engine=readFileSync(new URL('../src/city-audio.ts',import.meta.url),'utf8');
 assert.match(engine,/transport!==transportRevision/);
 assert.match(engine,/start=resumedScoreOrigin\(ctx.currentTime,pausedOffset\)/);
});

test('direct tour entry unlocks the original soundtrack on a trusted interaction, not on mute or playback controls',()=>{
 class FakeKey {
  constructor(details={}){Object.assign(this,{isTrusted:true,key:'w'},details);}
 }
 class FakeElement {
  constructor(audio){this.audio=audio;}
  closest(){return this.audio;}
 }
 for(const [label,args,event,expected] of [
  ['trusted keyboard after direct entry',{},new FakeKey(),1],
  ['legacy browser without userActivation',{navigator:{}},{isTrusted:true},1],
  ['browser not activated',{navigator:{userActivation:{isActive:false}}},new FakeKey(),0],
  ['scripted gesture',{},new FakeKey({isTrusted:false}),0],
  ['explicit mute',{storedMusicMuted:()=>true},new FakeKey(),0],
  ['unrelated scene',{tourMode:'free-roam'},new FakeKey(),0],
  ['explicit controls',{},new FakeKey({target:new FakeElement(true)}),0],
  ['already playing',{sound:true},new FakeKey(),0],
  ['external soundtrack',{concertIndex:0},new FakeKey(),0],
  ['escape',{},new FakeKey({key:'Escape'}),0],
 ]){
  let plays=0;
  const context=run(['recoverGuidedMusic'],{navigator:{userActivation:{isActive:true}},sound:false,storedMusicMuted:()=>false,concertIndex:null,$:()=>({hidden:true}),tourMode:'academic-tour',academicStarting:false,academicActive:false,KeyboardEvent:FakeKey,Element:FakeElement,startGuidedMusic(){plays++;},...args});
  context.recoverGuidedMusic(event);
  assert.equal(plays,expected,label);
 }
 assert.match(source,/document\.addEventListener\('click',recoverGuidedMusic\)/);
 assert.match(source,/document\.addEventListener\('keydown',recoverGuidedMusic\)/);
});
