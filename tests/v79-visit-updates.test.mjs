import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
import {findVisitCast,visitCast,visitorName} from '../src/visit-cast.mjs';
import {captionedInterview,classroomInterviewSources,germanComicFilmPoster,germanComicFilmSources} from '../src/language-films.mjs';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');

test('the six named classmates have different posts and Ahmed remains the visitor',()=>{
 assert.equal(visitorName,'Ahmed Ramy');
 assert.equal(visitCast.length,6);
 assert.equal(new Set(visitCast.map(actor=>actor.name)).size,6);
 assert.equal(visitCast.some(actor=>actor.name===visitorName),false);
 assert.ok(visitCast.every(actor=>actor.floor.every(Number.isFinite)&&actor.lines.length===2));
 assert.equal(findVisitCast('visit-cast:hazem')?.variant%2,1);
 assert.equal(findVisitCast('visit-cast:malek')?.chapter,'underworld');
});
test('the updated German comic film does not attach captions from the old cut',()=>{
 assert.match(germanComicFilmSources(),/german-bonus-final-d8aad342\.mp4/);
 assert.doesNotMatch(germanComicFilmSources(),/<track/);
 assert.match(classroomInterviewSources('de'),/de\.mp4[\s\S]*de\.vtt/);
 assert.match(classroomInterviewSources('fr'),/fr\.mp4[\s\S]*fr\.vtt/);
 assert.equal(readFileSync(new URL('../public/project/interviews/german-bonus-final-d8aad342.mp4',import.meta.url)).length,13431219);
});
test('the German interview and comic film use their own shipped poster frames',()=>{
 assert.match(captionedInterview('de'),/<video[^>]*poster="\/project\/interviews\/de\.jpg"/);
 assert.match(captionedInterview('fr'),/<video[^>]*poster="\/project\/interviews\/fr\.jpg"/);
 assert.equal(germanComicFilmPoster,'/project/interviews/de-comic.jpg');
 for(const file of ['de.jpg','de-comic.jpg']){
  const bytes=readFileSync(new URL('../public/project/interviews/'+file,import.meta.url));
  assert.equal(bytes.readUInt16BE(0),0xffd8);
 }
});
test('the tour choice may start music but never overrides Music Off',()=>{
 const start=main.indexOf('function startTourSoundOnChoice(');
 const declaration=ts.transpileModule(main.slice(start,main.indexOf('\n}',start)+2),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [trusted,stopped,sound,concert,expected] of [[true,false,false,null,1],[true,true,false,null,0],[false,false,false,null,0],[true,false,true,null,0],[true,false,false,1,0]]){
  let calls=0;
  runInNewContext(declaration+'\nstartTourSoundOnChoice({isTrusted:trusted});',{trusted,userStoppedSoundtrack:stopped,sound,concertIndex:concert,$:()=>({hidden:true}),awaitingTourSoundView:false,tourSoundViewRevision:0,enableCityMusic:()=>calls++});
  assert.equal(calls,expected);
 }
});

test('the academic finale reports completed stops without claiming a skipped race or video was completed',()=>{
 const lessons=readFileSync(new URL('../src/academics/classroom.lessons.ts',import.meta.url),'utf8');
 const summary=lessons.slice(lessons.indexOf('function summary('));
 assert.match(summary,/You finished all \$\{total\} Academic Tour stops/);
 assert.doesNotMatch(summary,/including the full DDE 6|both language interviews/);
 assert.doesNotMatch(lessons,/pdf\('presentation\.pdf','Class presentation'\)/);
});
