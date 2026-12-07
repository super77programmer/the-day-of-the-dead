import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { graphSegments } from '../src/learning-trail.mjs';
import { createBridgeRun, jumpSamples, measureBridge, raceJump, raceJumpHeight } from '../src/ps5-race-math.mjs';

test('the race jump measures the actual launch, apex, and landing at the correct times', () => {
  assert.equal(raceJumpHeight(0), 0);
  assert.equal(raceJumpHeight(raceJump.duration / 2), 2.8);
  assert.equal(raceJumpHeight(raceJump.duration), 0);
  assert.deepEqual(jumpSamples.map(s => +s.height.toFixed(2)), [0, 2.1, 2.8, 2.1, 0]);
});

test('the car follows the course formulas and every road join has a single height', () => {
  for (const [i, piece] of graphSegments.entries()) {
    const midpoint = (piece.lo + piece.hi) / 2;
    assert.equal(measureBridge(midpoint).piece.id, piece.id);
    assert.equal(measureBridge(midpoint).height, piece.at(midpoint));
    if (i > 0) assert.equal(graphSegments[i - 1].at(piece.lo), piece.at(piece.lo));
  }
  assert.equal(measureBridge(24).height, 2);
  const csv = readFileSync(new URL('../public/project/car-road-measurements.csv', import.meta.url), 'utf8');
  for (const row of csv.trim().split(/\r?\n/).slice(1)) {
    const [model, x, t, h] = row.split(',');
    const height = model === 'bridge' ? measureBridge(+x).height : raceJumpHeight(+t);
    assert.ok(Math.abs(+h - height) < .005);
  }
});

test('Teacher Mode measures the bridge, and the academic route requires a full DDE 6 drive', async () => {
  const { JSDOM } = await import('jsdom');
  const { sourceURL } = await import('./helpers/source-loader.mjs');
  const { fileURLToPath } = await import('node:url');
  const { window } = new JSDOM('<main></main>', { url: 'https://school.test', pretendToBeVisual: true });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const frames = [];
  for (const [key, value] of Object.entries({
    window, document: window.document, localStorage: window.localStorage,
    requestAnimationFrame: callback => frames.push(callback), cancelAnimationFrame: () => {},
  })) Object.defineProperty(globalThis, key, { configurable: true, value });

  try {
    const three = import.meta.resolve('three');
    const stub = `export * from '${three}';
     export class WebGLRenderer {
      domElement = document.createElement('canvas');
      setPixelRatio() {}
      setSize() {}
      render(scene) { this.domElement.dataset.car = JSON.stringify(scene.children.find(obj => obj.isGroup && obj.children.length > 0)?.position.toArray()); }
      dispose() {}
     }`;
    const stubURL = 'data:text/javascript;base64,' + Buffer.from(stub).toString('base64');
    const url = await sourceURL(fileURLToPath(new URL('../src/ps5-racing-game.ts', import.meta.url)));
    const source = Buffer.from(url.split(',')[1], 'base64').toString().replace(three, stubURL);
    const { mountPs5RacingGame } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const container = document.querySelector('main');
    const session = mountPs5RacingGame(container);
    container.querySelector('#ps5-mode-teacher').click();
    const distance = container.querySelector('#ps5-t-slider');
    distance.value = '6';
    distance.dispatchEvent(new window.Event('input'));
    assert.equal(container.querySelector('#ps5-t-out').textContent, 'x = 6.0 m · height = 4.00 m · piece 2');
    frames.shift()(performance.now());
    assert.equal(container.querySelector('.ps5-bridge-view canvas').dataset.car, '[6,4,0]');
    container.querySelector('#ps5-back-play').click();
    assert.equal(container.querySelector('.ps5-teacher-pane').hidden, true);
    assert.equal(container.querySelector('.ps5-stage > canvas').tagName, 'CANVAS');
    session.dispose();
    frames.length=0;
    let completed=0;
    const academic=mountPs5RacingGame(container,undefined,{startMath:true,completeAcademic:()=>completed++});
    assert.equal(container.querySelector('.ps5-teacher-pane').hidden,false);
    const end=container.querySelector('#ps5-continue-academic');
    const slider=container.querySelector('#ps5-t-slider');
    slider.value='24';
    slider.dispatchEvent(new window.Event('input'));
    assert.ok(end.hidden,'moving the measurement slider does not complete the academic activity');
    container.querySelector('#ps5-trace').click();
    assert.equal(slider.value,'0');
    let now=performance.now();
    for(let i=0;i<46;i++) frames.shift()(now+=100);
    assert.ok(end.hidden);
    container.querySelector('#ps5-trace').click();
    const paused=slider.value;
    frames.shift()(now+=100);
    assert.equal(slider.value,paused);
    container.querySelector('#ps5-trace').click();
    for(let i=0;i<74;i++) frames.shift()(now+=100);
    assert.equal(slider.value,'24');
    assert.equal(end.hidden,false);
    assert.equal(document.activeElement,end);
    end.click();
    assert.equal(completed,1);
    academic.dispose();
  } finally {
    window.close();
    for (const key of ['window', 'document', 'localStorage', 'requestAnimationFrame', 'cancelAnimationFrame']) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
  }
});

test('the Playroom disc boots the same six-function bridge on its TV without removing direct DDE access',async()=>{
 const {readFile}=await import('node:fs/promises');
 const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 const home=await readFile(new URL('../src/world/upper-home.ts',import.meta.url),'utf8');
 const styles=await readFile(new URL('../src/playroom-tv.css',import.meta.url),'utf8');
 for(const id of ['playroom-tv-game','playroom-tv-graph','playroom-tv-distance','playroom-tv-back','playroom-tv-play','playroom-tv-forward','playroom-tv-restart','playroom-tv-return','playroom-tv-collect','cd-pick-disc','cd-insert-disc'])assert.ok(main.includes(`id="${id}"`)||main.includes(`#${id}`),id);
 assert.match(main,/href="\/project\/PS5_Disc_The_Day_of_the_Dead\.xcf" download/);
 assert.match(main,/\/project\/game-disc\.png/);
 assert.match(main,/setPlayroomTVGameState\(mode,tvDistance,\[\.\.\.tvMemoryLights\]\)/);
 assert.match(main,/routeGraphSVG\(\{label:'DDE 6 official six-function route/);
 assert.match(main,/measureBridge\(tvDistance\)/);
 assert.match(main,/world\?\.setPlayroomDiscState\('inserting'\)/);
 assert.match(main,/id="cd-insert-disc" hidden/,'the insert control appears only after the disc has been picked up');
 assert.match(main,/insert\.hidden=false/,'picking the artwork reveals the alignment action');
 assert.match(main,/syncPlayroomTV\(tvDistance,'paused'\)/,'after the boot screen, the visitor receives an interactive ready-to-drive state');
 assert.match(main,/function launchAcademicGame\(\)[\s\S]*?tvRun.reset\(academicDdeDistance\);tvDistance=tvRun.distance;tvGameStarted=true;academicDdeRun=true;\s*openCdModal\(/,'the required Academic Maths stop starts at the physical disc and in-room TV');
 assert.match(main,/DDE 6 restarted at the bridge start\. Your collected memory lights remain saved/,'restart resets the scored route without losing optional finds');
 assert.match(main,/if\(academicDdeRun\)[\s\S]*?if\(tvRun.complete\)\{finishAcademicStation\('math'\)/,'finishing the official route resumes the required tour; early return preserves the current distance');
 assert.match(main,/function collectPlayroomMemoryLight\(\)[\s\S]*?Optional memory light collected[\s\S]*?official DDE 6 route is unchanged/,'memory lights are optional collectibles outside the graded function path');
 assert.doesNotMatch(main,/for\(const checkpoint of \[6,14,22\]\)if\(tvDistance>=checkpoint\)tvMemoryLights\.add/,'passing a checkpoint does not auto-award its memory light');
 assert.match(main,/function contextAction\([^)]*\):RoomAction\|null\{\s*if\(!playroomTvPanel\.hidden\|\|/,'the in-room game hides the unrelated world interaction chip while driving');
 assert.match(main,/e\.key==='ArrowLeft'\|\|e\.key==='ArrowRight'/,'the in-TV route can be stepped by keyboard');
 assert.match(home,/TextureLoader\(new T\.LoadingManager\(\)\)\.load\('\/project\/game-disc\.png'/,'high-resolution disc art loads after reaching the home');
 assert.match(home,/graphSegments/);assert.match(home,/routeFunctions\[active\.id-1\]/);
 assert.match(home,/tvCollectedLights\.has\(mark\)/,'the same TV indicates which optional lights were collected');
 assert.doesNotMatch(home,/PS5_Disc_The_Day_of_the_Dead\.xcf/,'the editable XCF stays out of tour assets');
 assert.match(main,/else if\(b\.id==='menu-ps5-game'\)\{openPs5Game\(\);\}/,'the existing direct math activity remains available');
 assert.match(styles,/min-height: 44px/,'buttons preserve touch-sized controls');
 assert.match(styles,/max-height: min\(56dvh, 460px\)/,'the phone game card leaves enough room for its graph and controls');
 assert.match(styles,/#playroom-cd-chip \{ bottom: calc\(150px/,'the phone disc action sits above the dock hit area');
 assert.match(styles,/#experience\[data-tv-game="true"\] #bottom-dock-shell \{ visibility: hidden; pointer-events: none; \}/,'the in-room TV controls temporarily own the touch area');
 assert.match(styles,/prefers-reduced-motion: reduce/);
});

test('inspecting the graph endpoint cannot award a lantern delivery',()=>{
 const run=createBridgeRun();
 assert.deepEqual([measureBridge(24).x,measureBridge(24).height],[24,2]);
 assert.equal(run.distance,0);
 assert.equal(run.complete,false);
 assert.equal(run.tick(5),.12,'a delayed frame cannot teleport the car');
 const seen=new Set();
 for(let i=0;i<=1000&&!run.complete;i++)seen.add(measureBridge(run.tick(1/60)).piece.id);
 assert.deepEqual([...seen],[1,2,3,4,5,6]);
 assert.equal(run.complete,true);
 run.reset();
 assert.equal(run.complete,false);
});
