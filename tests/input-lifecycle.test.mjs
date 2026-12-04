import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  controlForKey,
  createHeldInputs,
  isActivatableTarget,
  shouldAutoPauseOnHide,
  shouldPreventGameKey,
  steerFromHeld,
} from '../src/input-lifecycle.mjs';
import { attachContextRecovery } from '../src/webgl-recovery.mjs';
import { renderProfile } from '../src/render-policy.mjs';

const root = path.resolve(import.meta.dirname, '..');
const el = (tagName, extra = {}) => ({ tagName, ...extra });

test('Space drives the game unless a dialog is open and a dialog button has focus', () => {
  assert.equal(shouldPreventGameKey(' ', el('DIV')), true, 'Space on the page jumps and blocks scroll');
  assert.equal(shouldPreventGameKey(' ', el('BUTTON')), true, 'a HUD button kept focus after a click must not swallow Space');
  assert.equal(shouldPreventGameKey(' ', el('BUTTON'), { dialogOpen: true }), false, 'Space activates a dialog button');
  assert.equal(shouldPreventGameKey(' ', el('A'), { dialogOpen: true }), false);
  assert.equal(shouldPreventGameKey(' ', el('DIV'), { dialogOpen: true }), true, 'no focused control inside the dialog: Space is still a game key');
  assert.equal(shouldPreventGameKey('ArrowUp', el('BUTTON')), true, 'arrows on a button do not need native handling');
  assert.equal(shouldPreventGameKey('w', el('DIV')), false, 'non-arrow letter keys are never prevented');
});

test('arrow keys stay native inside text fields and selects, and text fields are not activatable', () => {
  assert.equal(shouldPreventGameKey('ArrowLeft', el('INPUT', { type: 'text' })), false);
  assert.equal(shouldPreventGameKey('ArrowDown', el('SELECT')), false);
  assert.equal(shouldPreventGameKey('ArrowDown', el('TEXTAREA')), false);
  assert.equal(shouldPreventGameKey('ArrowDown', { tagName: 'DIV', isContentEditable: true }), false);
  assert.equal(shouldPreventGameKey(' ', el('INPUT', { type: 'text' })), false, 'Space typed into a text field is never swallowed');
  assert.equal(shouldPreventGameKey(' ', el('INPUT', { type: 'checkbox' }), { dialogOpen: true }), false);
  assert.equal(isActivatableTarget(el('INPUT', { type: 'text' })), false);
  assert.equal(isActivatableTarget(el('SUMMARY')), true);
});

test('controlForKey maps arrows, WASD and ignores everything else', () => {
  assert.equal(controlForKey('ArrowLeft'), 'left');
  assert.equal(controlForKey('D'), 'right');
  assert.equal(controlForKey('w'), 'gas');
  assert.equal(controlForKey('ArrowDown'), 'brake');
  assert.equal(controlForKey('p'), null);
  assert.equal(controlForKey(' '), null);
});

test('steering keeps the other side held: releasing right while left is still down steers left, not centre', () => {
  const held = createHeldInputs();
  held.set('key:a', 'left', true);
  held.set('key:d', 'right', true);
  assert.equal(steerFromHeld(held), 0, 'both held cancels out');
  held.set('key:d', 'right', false);
  assert.equal(steerFromHeld(held), -1, 'left is still held, so the car keeps steering left');
  held.set('key:a', 'left', false);
  assert.equal(steerFromHeld(held), 0);
});

test('two sources for one control (arrow and letter) release independently', () => {
  const held = createHeldInputs();
  held.set('key:arrowup', 'gas', true);
  held.set('pad:gas:1', 'gas', true);
  held.set('key:arrowup', 'gas', false);
  assert.equal(held.active('gas'), true, 'the on-screen pad still holds gas');
  held.set('pad:gas:1', 'gas', false);
  assert.equal(held.active('gas'), false);
});

test('releaseAll clears every held control, so blur or a hidden tab cannot leave the throttle stuck', () => {
  const held = createHeldInputs();
  held.set('key:w', 'gas', true);
  held.set('key:s', 'brake', true);
  held.set('key:a', 'left', true);
  held.releaseAll();
  assert.equal(held.size, 0);
  assert.equal(held.active('gas'), false);
  assert.equal(held.active('brake'), false);
  assert.equal(steerFromHeld(held), 0);
});

test('a hidden tab auto-pauses only a live, unpaused drive with no dialog open', () => {
  assert.equal(shouldAutoPauseOnHide({ started: true, paused: false, dialogOpen: false }), true);
  assert.equal(shouldAutoPauseOnHide({ started: true, paused: true, dialogOpen: true }), false, 'a deliberate pause is left alone');
  assert.equal(shouldAutoPauseOnHide({ started: true, paused: false, dialogOpen: true }), false, 'a question dialog is not a drive');
  assert.equal(shouldAutoPauseOnHide({ started: false, paused: false, dialogOpen: true }), false, 'the intro card is not a drive');
});

test('WebGL context loss prevents default, reports loss, and restore re-enters the loop', () => {
  const canvas = new EventTarget();
  const calls = [];
  const detach = attachContextRecovery(canvas, {
    onLost: () => calls.push('lost'),
    onRestored: () => calls.push('restored'),
  });
  const lost = new Event('webglcontextlost', { cancelable: true });
  canvas.dispatchEvent(lost);
  assert.equal(lost.defaultPrevented, true, 'preventDefault lets the browser offer a restore');
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.deepEqual(calls, ['lost', 'restored']);
  detach();
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  assert.deepEqual(calls, ['lost', 'restored'], 'detach removes both listeners');
});

test('attachContextRecovery tolerates a missing canvas (WebGL unavailable)', () => {
  const detach = attachContextRecovery(null, { onLost() { throw new Error('should not run'); } });
  assert.equal(typeof detach, 'function');
  detach();
});

test('resizing the rally re-derives the adaptive pixel ratio, lower for larger screens', () => {
  const at1366 = renderProfile({ width: 1366, height: 768, dpr: 2, quality: 'auto' }).ratio;
  const at1920 = renderProfile({ width: 1920, height: 1080, dpr: 2, quality: 'auto' }).ratio;
  assert.ok(at1920 < at1366, `1920x1080 (${at1920}) should render fewer pixels per CSS px than 1366x768 (${at1366})`);
  assert.ok(at1366 <= 1.25 && at1920 <= 1.25, 'desktop auto cap of 1.25 is respected');
  assert.ok(at1920 > 0.1);
});

test('round-20 perf guards remain wired in the rally and 3D modes', async () => {
  const rally = await readFile(path.join(root, 'src/mathsrally/main.ts'), 'utf8');
  const scene = await readFile(path.join(root, 'src/maths3d/scene.ts'), 'utf8');
  const racing = await readFile(path.join(root, 'src/ps5-racing-game.ts'), 'utf8');
  assert.ok(rally.includes('document.hidden'), 'rally visibility pause');
  const renderPolicy = /profile=renderProfile\(\{width:w,height:h,dpr:devicePixelRatio\|\|1,quality:'auto',preset\}\)/;
  const build = rally.slice(rally.indexOf('function buildScene('), rally.indexOf('function addGate('));
  const resize = rally.slice(rally.indexOf('const onResize='), rally.indexOf('const rallyHelp='));
  assert.match(build, renderPolicy, 'rally uses render-policy at build');
  assert.match(resize, renderPolicy, 'rally re-derives DPR on resize');
  assert.match(resize, /renderer\.setPixelRatio\(profile\.ratio\)/, 'live resize applies the newly calculated ratio');
  assert.ok(rally.includes('function disposeRally()') && rally.includes('closeSharedAudio()'), 'rally disposeRally + shared audio close');
  assert.ok(rally.includes("from '../audio-manager'") && rally.includes('getSharedAudioContext'), 'rally uses the shared audio manager');
  assert.ok(scene.includes('document.hidden') && scene.includes('renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))'), 'maths-3d visibility + DPR guard');
  assert.ok(racing.includes("from './audio-manager'") && racing.includes('resumeSharedAudio()'), 'racing uses the shared audio manager and unlocks it on gestures');
});
