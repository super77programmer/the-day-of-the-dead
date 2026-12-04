import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAcademicTourFlow,ACADEMIC_TOUR_ORDER} from '../src/academic-tour-flow.mjs';

test('the required order is rally, film room, video', () => {
  assert.deepEqual([...ACADEMIC_TOUR_ORDER],['rally','theater','video']);
});

test('the finale is never reached before the final required stop', () => {
  let rally = false;
  const flow = createAcademicTourFlow({rallyDone:()=>rally});
  assert.equal(flow.begin(),'rally');
  assert.deepEqual(flow.advance(),{next:null,reason:'rally-required'},'rally cannot be skipped');
  rally = true;
  assert.deepEqual(flow.advance(),{next:'theater'});
  assert.equal(flow.stage,'theater');
  assert.deepEqual(flow.advance(),{next:'video'});
  assert.equal(flow.completions,0,'no completion while the video stop is still open');
  assert.equal(flow.stage,'video');
  assert.deepEqual(flow.advance(),{next:'finale'});
  assert.equal(flow.stage,'finale');
  assert.equal(flow.completions,1);
});

test('advancing past the finale does nothing and does not count twice', () => {
  const flow = createAcademicTourFlow({rallyDone:()=>true});
  flow.begin(); flow.advance(); flow.advance(); flow.advance();
  assert.deepEqual(flow.advance(),{next:null,reason:'not-in-tour'});
  assert.equal(flow.completions,1);
});

test('repeated entry restarts at the rally with no stale stage from the previous run', () => {
  let rally = true;
  const flow = createAcademicTourFlow({rallyDone:()=>rally});
  flow.begin(); flow.advance(); flow.advance(); flow.advance();
  assert.equal(flow.stage,'finale');
  flow.begin();
  assert.equal(flow.stage,'rally','second entry starts at the rally, not at the finale');
  assert.equal(flow.runs,2);
  assert.deepEqual(flow.advance(),{next:'theater'},'rally still done so the second run proceeds');
  flow.exit();
  assert.equal(flow.stage,'idle');
  assert.deepEqual(flow.advance(),{next:null,reason:'not-in-tour'},'an exited tour cannot advance');
});

test('a rally that was not completed in this run blocks the second run too', () => {
  let rally = false;
  const flow = createAcademicTourFlow({rallyDone:()=>rally});
  flow.begin();
  assert.equal(flow.advance().next,null);
  flow.begin();
  assert.equal(flow.advance().next,null,'the rally must be completed in each run');
});

test('the flow owns no DOM and reads the rally only through its predicate', async () => {
  const source = await readFile(new URL('../src/academic-tour-flow.mjs',import.meta.url),'utf8');
  assert.ok(!/document\.|window\.|addEventListener/.test(source),'no DOM access');
  assert.ok(!/maths-rally|math-bridge|ps5|cdModal/.test(source),'no game launch code is duplicated');
});

test('main.ts routes the Academic Tour through the flow and opens the finale only after the video', async () => {
  const main = await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.ok(main.includes("from './academic-tour-flow.mjs'"),'imports the flow');
  assert.ok(!main.includes('let academicTourStage'),'no stale global stage variable');
  const advance = main.slice(main.indexOf('function advanceAcademicTour'), main.indexOf('async function showAcademicTourFinale'));
  assert.ok(advance.includes("step.next==='finale'"),'finale only from the flow result');
  const begin = main.slice(main.indexOf('async function beginAcademicTour'), main.indexOf('const chooserBtns'));
  assert.ok(begin.includes('academicTour.begin()'),'repeated entry resets the flow');
  assert.ok(begin.includes('academicBridgeDone=false'),'repeated entry requires the rally again');
  const finale = main.slice(main.indexOf('async function showAcademicTourFinale'), main.indexOf('async function showAcademicTourFinale')+1400);
  for (const action of ['restart:','presentation:','leave:','exit:']) assert.ok(finale.includes(action),`finale offers ${action}`);
  assert.ok(finale.includes('hideWorldShell()'),'exit returns to the main menu');
  assert.ok(finale.includes("intro:'You finished the Academic Tour"),'finale copy is for the chooser tour');
});

test('Academic CD requires a completed Teacher Mode drive before handing off to the finale', async () => {
  const main = await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const build = await readFile(new URL('../vite.config.ts',import.meta.url),'utf8');
  assert.match(main, /if\(tourMode==='academic-tour'\)\{openAcademicTourDde6\(/, 'Academic insert selects the graded drive');
  assert.match(main, /openPs5Game\(opener,true,\{/, 'the graded drive opens Teacher Mode');
  assert.match(main, /academicBridgeDone=true;world\?\.triggerRallyFireworks\(\);closePs5Game\(\)/, 'a finished drive records completion before close');
  assert.match(main, /if\(!completed\)\{[^\n]+return;\}/, 'closing an incomplete drive cannot advance');
  assert.match(build, /mathsrally:resolve\(__dirname,'maths-rally\.html'\)/, 'standalone Rally stays in the production build');
});

test('the Academic film hands off directly to the Playroom without reviving the entrance camera', async () => {
  const main = await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const runtime = await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
  assert.match(main, /jumpTo\('playroom',false,\(\)=>\{setExplore\(true,\{glide:false\}\);syncContextAction\(true\)/);
  assert.match(main, /world\?\.setMode\(value\?'explore':'guided',\{glide\}\)/);
  assert.match(runtime, /const glideStart=glide\?currentPose\(\):undefined/);
  assert.match(runtime, /if\(glideMove&&glideStart&&glideToAuthoredPose\(glideStart,glideMove\)\)/);
});
