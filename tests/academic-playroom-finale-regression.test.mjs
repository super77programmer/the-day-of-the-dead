import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const source=ts.createSourceFile('main.ts',main,ts.ScriptTarget.ESNext,true);
function declaration(name){
  const found=source.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
  assert.ok(found,name);
  return found.getText(source);
}
function setup(names, env){
  const context=vm.createContext(env);
  vm.runInContext(ts.transpileModule(names.map(declaration).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
  return context;
}
test('closing an unfinished Playroom never records it visited; completing opens the next stage',()=>{
  const state={tourMode:'academic-tour',world:{},experience:{dataset:{}},guidedStopsSeen:new Set(),academicTour:{stage:'rally'},
    openCdModal(){opened++;}, resumeGuidedAcademic(){resumed++;}, $:()=>null};
  let opened=0,resumed=0;
  state.academicTour.advance=()=>{state.academicTour.stage='theater';return {next:'theater'};};
  const ctx=setup(['academicPlayroomPending','presentGuidedStop','finishGuidedPlayroom'],state);
  assert.equal(ctx.presentGuidedStop('playroom'),true);
  assert.equal(ctx.presentGuidedStop('playroom'),true);
  assert.deepEqual([opened,resumed,state.guidedStopsSeen.has('playroom')],[2,0,false]);
  ctx.finishGuidedPlayroom();
  assert.equal(ctx.presentGuidedStop('playroom'),false);
  assert.deepEqual([opened,resumed,state.guidedStopsSeen.has('playroom')],[2,1,true]);
});
test('manual checkpoint buttons cannot jump past Playroom while maths is pending',()=>{
  const locations=[];
  const state={tourMode:'academic-tour',world:{},academicTour:{stage:'rally'},
    experience:{getAttribute:()=>null},stops:[{id:'home',progress:.2},{id:'playroom',progress:.3},{id:'tomb',progress:.8}],
    scoreTourEnabled:false,tourPlaying:false,cursorPausedTour:false,userPausedTour:false,
    pauseTour(){},heldTravel:new Set(),manualUntil:0,cancelHostStory(){},ending:false,
    exploring:false,stopTravel(){},reduced:{matches:true},
    placeAt(x){locations.push(x);},openCdModal(){locations.push('case');},$:()=>null,
  };
  const ctx=setup(['academicPlayroomPending','jumpTo'],state);
  ctx.jumpTo('tomb',false);
  assert.deepEqual(locations,[.3,'case']);
  ctx.academicTour.stage='theater';
  ctx.jumpTo('tomb',false);
  ctx.academicTour.stage='rally'; ctx.tourMode='free-roam';
  ctx.jumpTo('tomb',false);
  assert.deepEqual(locations,[.3,'case',.8,.8]);
});
test('ordinary PS5 controls cannot start an untracked game during the required Playroom stop',async()=>{
  let opens=0;
  const ctx=setup(['academicPlayroomPending','openPs5Game'],{
    tourMode:'academic-tour',academicTour:{stage:'rally'},ps5Modal:{open:false},openCdModal(){opens++;},
  });
  await ctx.openPs5Game(null);
  assert.equal(opens,1);
});
test('finishing Afterlife opens group film before advancing to the thank-you',()=>{
  const visits=[];
  const ctx=setup(['advanceJourney'],{
    world:{exploringUnderworld:true,studying:false},academicActive:false,afterlifeAutoTour:true,ending:false,readingMode:false,
    dialog:{open:false},checkpoint:{open:false},ps5Modal:{open:false},cdModal:{open:false},document:{hidden:false},
    pointerIsDown:false,cursorHoldUntil:0,lastCursorHold:"false",$:()=>({open:false,hidden:true}),presenterOpen:false,performance:{now:()=>1},
    afterlifeTravel:{distance:1},hostUI:{open:false},afterlifeAutoPlayback:{update:()=>({done:true})},
    stopAfterlifeAutoTour(){visits.push('stop');},openGroupVideoPlaceholder(){visits.push('film');},
    tourMode:'academic-tour',academicTour:{stage:'video',advance(){visits.push('advanced');}},
    showAcademicTourFinale(){visits.push('finale');},
  });
  ctx.advanceJourney(1,16);
  assert.deepEqual(visits,['stop','film']);
  assert.match(declaration('openGroupVideoPlaceholder'),/else advanceAcademicTour\(\)/);
});
test('leaving for Free Roam is not reported as maths completion',()=>{
  assert.match(declaration('openCdModal'),/setTourMode\('free-roam'\)/);
  assert.doesNotMatch(declaration('openCdModal'),/finishGuidedPlayroom\(/);
  assert.doesNotMatch(main,/academicBridgeSkipped|Continue tour without driving/);
});
test('Escape cannot count the cinema or group video as completed in Academic Tour',()=>{
  for(const name of ['openTheaterModal','openGroupVideoPlaceholder']){
    assert.match(declaration(name),/m\.oncancel=event=>\{event\.preventDefault\(\);if\(tourMode!=='academic-tour'\)finish\(\);\}/);
  }
});
test('an Academic disc insertion suppresses route-driven reopening until the game owns the modal',()=>{
  const setupState={tourMode:'academic-tour',academicTour:{stage:'rally',runs:4},cdModal:{open:false},ps5Modal:{open:false},pendingDiscInsertion:{tourRun:4}};
  const ctx=setup(['openCdModal'],setupState);
  assert.doesNotThrow(()=>ctx.openCdModal());
  const open=declaration('openCdModal');
  assert.ok(open.indexOf('pendingDiscInsertion=ticket;')<open.indexOf('cdModal.close();\n  const start='));
  assert.match(open,/if\(pendingDiscInsertion!==ticket\)return;\s*pendingDiscInsertion=undefined/);
  assert.match(declaration('advanceJourney'),/if\(pendingDiscInsertion\?\.tourRun===academicTour\.runs\)return/);
  assert.match(declaration('openPs5Game'),/if\(cdModal.open\)cdModal.close\(\)/);
});
