import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from './helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFile(path.join(root, rel), 'utf8');

const runtimeTs = await read('src/world/runtime.ts');
const mainTs = await read('src/main.ts');
const padTs = await read('src/pad.ts');
const padCss = await read('src/pad.css');
const rallyTs = await read('src/mathsrally/main.ts');
const rallyHtml = await read('maths-rally.html');
const immersiveCss = await read('src/immersive-controls.css');

// ── Feature A: recoverable render-error panel ──────────────────────────

test('render loop tracks consecutive errors and stops after MAX_CONSECUTIVE_RENDER_ERRORS', () => {
  assert.ok(runtimeTs.includes('MAX_CONSECUTIVE_RENDER_ERRORS'), 'defines max consecutive render errors');
  assert.ok(runtimeTs.includes('renderErrorStreak'), 'tracks consecutive render error streak');
  assert.ok(runtimeTs.includes('renderErrorStreak++'), 'increments streak on render frame error');
  assert.ok(runtimeTs.includes('renderErrorStreak>=MAX_CONSECUTIVE_RENDER_ERRORS'), 'stops render loop after threshold');
  assert.ok(runtimeTs.includes('cancelTick()'), 'cancels the render tick when failed');
  assert.ok(runtimeTs.includes('host.dataset.renderError=\'true\''), 'sets render-error data attribute on host');
});

test('recoverRender resets streak and restarts the render loop', () => {
  assert.ok(runtimeTs.includes('function recoverRender()'), 'exports recoverRender function');
  assert.ok(runtimeTs.includes('renderErrorStreak=0'), 'resets error streak on recovery');
  assert.ok(runtimeTs.includes('renderFailed=false'), 'clears renderFailed flag on recovery');
  assert.ok(runtimeTs.includes('host.dataset.renderError=\'false\''), 'clears render-error data attribute on recovery');
  assert.ok(runtimeTs.includes('scheduleTick()'), 'reschedules the render tick on recovery');
});

test('renderFailed getter exposed on world API', () => {
  assert.ok(runtimeTs.includes('get renderFailed(){return renderFailed;}'), 'exposes renderFailed getter');
});

test('onRenderError callback passed as 4th arg to createWorld', () => {
  assert.ok(runtimeTs.includes('onRenderError?:(message:string)=>void'), 'createWorld declares onRenderError 4th parameter');
  assert.ok(mainTs.includes('worldError,message=>{quality='), 'createWorld called with onRenderError as 4th argument');
  assert.ok(mainTs.includes('render-error-retry'), 'render-error retry button wired in main.ts');
  assert.ok(mainTs.includes('render-error-files'), 'render-error files button wired in main.ts');
  assert.ok(mainTs.includes('render-error-read'), 'render-error read button wired in main.ts');
});

test('render-error panel HTML present with Retry 3D and Open Data/Files buttons', () => {
  assert.ok(mainTs.includes('id="render-error"'), 'render-error panel exists in markup');
  assert.ok(mainTs.includes('id="render-error-retry"'), 'Retry 3D button present');
  assert.ok(mainTs.includes('id="render-error-files"'), 'Open Data/Files button present');
  assert.ok(mainTs.includes('id="render-error-read"'), 'Continue in reading view button present');
  assert.ok(mainTs.includes('Retry 3D'), 'Retry 3D button label present');
  assert.ok(mainTs.includes('Open Data / Files'), 'Open Data/Files button label present');
});

// ── Feature B: camera ground clamp + Reset camera ──────────────────────

test('camera clamped above ground in living realm (y >= 0.15)', () => {
  assert.ok(runtimeTs.includes('camera.position.y<0.15'), 'clamps camera y to 0.15 minimum');
  assert.ok(runtimeTs.includes('camera.position.y=0.15'), 'sets camera y to 0.15 floor');
  assert.ok(runtimeTs.includes('!underworldExplore&&!skyFlight&&!vistaFlight&&!customCameraDriver'), 'clamp excludes non-living realms');
});

test('resetCamera method exposed on world API', () => {
  assert.ok(runtimeTs.includes('resetCamera(){applyPose();authoredPosition.copy(camera.position);'), 'resetCamera applies authored pose');
  assert.ok(runtimeTs.includes('worldMoved=true;dirty=true;scheduleTick();'), 'resetCamera marks world moved and reschedules tick');
});

// ── Feature C: rally exit trap ─────────────────────────────────────────

test('rally tracks last gate x position for reset-to-last-gate', () => {
  assert.ok(rallyTs.includes('let lastGateX=0'), 'declares lastGateX state variable');
  assert.ok(rallyTs.includes('lastGateX=event.task.x'), 'records last gate x on gate crossing');
});

test('rally shows braking cue and stop zone before x=2 gate', () => {
  assert.ok(rallyTs.includes('brakingCue'), 'declares brakingCue state');
  assert.ok(rallyTs.includes('showStopZone'), 'declares showStopZone state');
  assert.ok(rallyTs.includes('progress>1.3&&progress<2.0'), 'detects approach to first station before x=2');
  assert.ok(rallyTs.includes('cue.hidden=false'), 'shows braking cue when approaching');
  assert.ok(rallyTs.includes('cue.hidden=true'), 'hides braking cue after passing stop zone');
  assert.ok(rallyHtml.includes('id="mr-braking-cue"'), 'braking cue element present in rally HTML');
  assert.ok(rallyHtml.includes('Stop zone ahead'), 'braking cue text warns of stop zone');
});

test('rally offers Return to town and Reset to last gate from pause menu', () => {
  assert.ok(rallyTs.includes('Return to town (keep progress)'), 'Return to town button present in pause overlay');
  assert.ok(rallyTs.includes('Reset to last gate'), 'Reset to last gate button present in pause overlay');
  assert.ok(rallyTs.includes('location.href=\'/\''), 'Return to town navigates to home/town');
  assert.ok(rallyTs.includes('progress=lastGateX'), 'Reset to last gate restores progress to last gate x');
});

// ── Feature D: phone pad collapsed by default ──────────────────────────

test('phone pad starts collapsed with data-collapsed="true"', () => {
  assert.ok(padTs.includes("root.dataset.collapsed = 'true'"), 'pad host starts collapsed');
  assert.ok(padTs.includes('aria-expanded="false"'), 'toggle button starts with aria-expanded=false');
  assert.ok(padTs.includes('aria-label="Expand phone pad panel"'), 'toggle button labelled as expand');
  assert.ok(padTs.includes("toggleBtn.textContent = expand ? '-' : '+'"), 'toggle button shows plus when collapsed');
});

test('phone pad has "Use phone as controller" button visible when collapsed', () => {
  assert.ok(padTs.includes('pad-host-use'), 'pad-host-use button class exists');
  assert.ok(padTs.includes('Use phone as controller'), 'Use phone as controller button label present');
  assert.ok(padTs.includes('useBtn.addEventListener'), 'use button wired to expand the pad');
});

test('phone pad QR panel hidden when collapsed, shown on expand', () => {
  assert.ok(padTs.includes('bodyEl.hidden = !expand'), 'pad body hidden state toggled on expand/collapse');
  assert.ok(padTs.includes('useBtn.hidden = expand'), 'use button hidden when expanded');
  assert.ok(padCss.includes('.pad-host[data-collapsed="true"] .pad-host-body{display:none}'), 'CSS hides pad body when collapsed');
  assert.ok(padCss.includes('.pad-host-use{'), 'CSS styles for Use phone as controller button');
});

// ── Feature E: Data/Files ──────────────────────────────────────────────

test('search field marked coming soon removed from Data/Files', () => {
  assert.ok(!mainTs.includes('Search files (coming soon)'), 'coming-soon search field removed from markup');
  assert.ok(!immersiveCss.includes('.dfiles-search'), 'dfiles-search CSS removed');
});

test('subject jump list present in Data/Files', () => {
  assert.ok(mainTs.includes('dfiles-jump'), 'dfiles-jump div present in markup');
  assert.ok(mainTs.includes('href="#df-math"'), 'Maths jump link present');
  assert.ok(mainTs.includes('href="#df-english"'), 'English jump link present');
  assert.ok(mainTs.includes('href="#df-social"'), 'Social Studies jump link present');
  assert.ok(mainTs.includes('href="#df-french"'), 'French jump link present');
  assert.ok(mainTs.includes('href="#df-german"'), 'German jump link present');
  assert.ok(mainTs.includes('href="#df-ict"'), 'ICT jump link present');
  assert.ok(mainTs.includes('href="#df-bio-chem"'), 'Biology & Chemistry jump link present');
});

test('English card: pending deliverables precede verified background without dead links', () => {
  assert.ok(mainTs.includes('Group presentation PDF'), 'the presentation PDF is catalogued');
  assert.ok(mainTs.includes('Group video script'), 'the video script is catalogued');
  assert.ok(mainTs.includes("subject:'english'"), 'English files are assigned explicitly rather than by overlapping keyword filters');
  assert.doesNotMatch(mainTs, /\/project\/(?:class-video\.mp4|english-chapters\.pdf)/, 'unavailable English media files are not linked');
  assert.ok(mainTs.includes('English class video'), 'English class video asset listed');
  assert.ok(mainTs.includes('English chapter index'), 'English chapter index asset listed');
  assert.ok(mainTs.includes("pending:'class-video.mp4',type:'video',missing:true"), 'class video is shown as not yet supplied (no dead href)');
  assert.ok(mainTs.includes("pending:'english-chapters.pdf',type:'pdf',missing:true"), 'chapter index is shown as not yet supplied (no dead href)');
  assert.ok(mainTs.indexOf("label:'English class video'") < mainTs.indexOf("label:'Short story: The Lantern"), 'pending video is listed before optional story');
  assert.ok(mainTs.indexOf("label:'English chapter index'") < mainTs.indexOf("label:'Short story: The Lantern"), 'pending index is listed before optional story');
  assert.ok(mainTs.includes('a.missing?'), 'pending entries take the non-link rendering path');
  assert.ok(mainTs.includes('Short story: The Lantern on the Marigold Bridge'), 'Lantern story still listed');
  assert.ok(mainTs.includes('· optional background'), 'Lantern story labeled optional background');
  assert.ok(mainTs.includes('(optional background)'), 'English subject header marked optional background');
});
