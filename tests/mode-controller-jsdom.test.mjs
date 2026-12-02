// Cross-site mode transitions, run against the real src/main.ts under jsdom (WebGL is off via ?no3d).
// Covers the chooser, Data / Files open and close, Free Roam, Academic Tour and the rally entry.
// Known defects are kept as `todo` tests: they run and report, but do not fail the suite.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {bootMain, wait, modeState} from './helpers/main-jsdom.mjs';

const root = path.resolve(import.meta.dirname, '..');
const TRANSITION_MS = 450; // the entry cross-fade is 350 ms; leave a margin

const {window, document, close} = await bootMain('?no3d');
after(close);
await wait(500);

const modeButton = id => document.querySelector(`.mode-btn[data-mode="${id}"]`);
const press = (el, key) => el.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));

test('boot: the chooser is the entry screen, with three modes in order and no mode set', () => {
  const state = modeState(document);
  assert.equal(state.chooserHidden, false, 'the chooser is shown first');
  assert.equal(state.dataFilesHidden, true, 'Data / Files starts closed');
  assert.equal(state.mode, '', 'no mode is active before a choice');
  const ids = [...document.querySelectorAll('#mode-chooser .mode-btn')].map(b => b.dataset.mode);
  assert.deepEqual(ids, ['academic-tour', 'free-roam', 'data-files']);
});

test('chooser keyboard: arrows wrap, Home and End jump, and focus stays on the chooser', () => {
  const buttons = [...document.querySelectorAll('#mode-chooser .mode-btn')];
  buttons[0].focus();
  press(buttons[0], 'ArrowDown');
  assert.equal(document.activeElement, buttons[1]);
  press(buttons[1], 'ArrowDown');
  press(buttons[2], 'ArrowDown');
  assert.equal(document.activeElement, buttons[0], 'ArrowDown wraps from the last mode to the first');
  press(buttons[0], 'ArrowUp');
  assert.equal(document.activeElement, buttons[2], 'ArrowUp wraps from the first mode to the last');
  press(buttons[2], 'Home');
  assert.equal(document.activeElement, buttons[0]);
  press(buttons[0], 'End');
  assert.equal(document.activeElement, buttons[2]);
});

test('Data / Files opens from the chooser, hides the site menu, and closes back to the chooser', async () => {
  modeButton('data-files').click();
  await wait(TRANSITION_MS);
  let state = modeState(document);
  assert.equal(state.mode, 'data-files');
  assert.equal(state.dataFilesHidden, false, 'the Data / Files panel is shown');
  assert.equal(state.chooserHidden, true);
  assert.equal(state.menuHidden, true, 'the site menu is hidden while Data / Files is open');

  document.getElementById('dfiles-close').click();
  await wait(TRANSITION_MS);
  state = modeState(document);
  assert.equal(state.mode, '', 'closing clears the mode');
  assert.equal(state.dataFilesHidden, true);
  assert.equal(state.chooserHidden, false, 'closing from the chooser returns to the chooser');
  assert.equal(state.menuHidden, false, 'the site menu is restored');
});

test('Data / Files lists seven subjects, and every Download or Watch link resolves to a file under public/', () => {
  const sections = [...document.querySelectorAll('.dfiles-subject')];
  assert.equal(sections.length, 7, 'one section per subject');
  const links = [...document.querySelectorAll('.dfiles-subject a[href]')];
  assert.ok(links.length >= 15, `expected the project files, found ${links.length}`);
  for (const link of links) {
    const href = link.getAttribute('href');
    assert.ok(href.startsWith('/'), `${href} is a site-relative link`);
    const file = path.join(root, 'public', href.split('?')[0]);
    assert.ok(existsSync(file), `missing Data / Files target ${href}`);
    assert.doesNotMatch(href, /undefined|\$\{/);
  }
});

test('Data / Files: every listed asset is in the list at least once (presentation.pdf is reachable)', { todo: 'Defect in src/main.ts (renderDataFiles): presentation.pdf matches no subject filter, so it is never listed.' }, () => {
  const hrefs = [...document.querySelectorAll('.dfiles-subject a[href]')].map(a => a.getAttribute('href'));
  assert.ok(hrefs.includes('/project/presentation.pdf'));
});

test('Data / Files: no asset is listed under two subjects (story.pdf and teacher-guide.pdf each appear once)', { todo: 'Defect in src/main.ts (renderDataFiles): the keyword filters overlap. story.pdf matches Mathematics (its label contains "Bridge") and English ("story"); teacher-guide.pdf matches English ("guide") and Social Studies ("teacher").' }, () => {
  const hrefs = [...document.querySelectorAll('.dfiles-subject a[href]')].map(a => a.getAttribute('href'));
  const counts = new Map();
  for (const href of hrefs) counts.set(href, (counts.get(href) ?? 0) + 1);
  for (const [href, count] of counts) assert.equal(count, 1, `${href} is listed ${count} times`);
});

test('Free Roam (no 3D): the chooser gives way to the experience and the reading view, with no error banner', async () => {
  modeButton('free-roam').click();
  await wait(TRANSITION_MS);
  const state = modeState(document);
  assert.equal(state.mode, 'free-roam');
  assert.equal(state.chooserHidden, true);
  assert.equal(state.experienceHidden, false, 'the experience shell is shown');
  assert.equal(state.dataFilesHidden, true);
  assert.equal(document.getElementById('reading').hidden, false, 'the reading view is available');
  assert.equal(document.getElementById('world-error').hidden, true, 'no 3D failure is reported when 3D is simply off');
});

test('Academic Tour (no 3D): announces the reading-view fallback instead of a blank world', async () => {
  // The chooser is still in the DOM after Free Roam, so its button is clicked directly, as a student would.
  modeButton('academic-tour').click();
  await wait(TRANSITION_MS);
  const state = modeState(document);
  assert.equal(state.mode, 'academic-tour');
  assert.equal(state.chooserHidden, true);
  assert.match(state.announcement, /^3D unavailable for this visit; every subject is in the reading view\.$/);
});

test('Data / Files opened from the in-world Menu returns to the world and keeps the mode', { todo: 'Defect in src/main.ts (dfClose): closing Data / Files calls setTourMode(null), so the world comes back with no mode and the Academic Tour rally route is lost.' }, async () => {
  // Runs after the Academic Tour test, so the live mode is 'academic-tour'. Menu -> Data / Files -> close.
  const before = modeState(document).mode;
  assert.equal(before, 'academic-tour', 'the Academic Tour is the active mode');
  document.getElementById('menu-button').click();
  await wait(300);
  document.getElementById('menu-data-files').click();
  await wait(TRANSITION_MS);
  assert.equal(modeState(document).mode, 'data-files');
  document.getElementById('dfiles-close').click();
  await wait(TRANSITION_MS);
  const state = modeState(document);
  assert.equal(state.worldHidden, false, 'the world is restored');
  assert.equal(state.mode, before, 'the mode is restored with the world');
});

test('rally entry: the maths rally and its 2D fallback both exist, and the Academic Tour uses the rally modal', () => {
  const main = readFileSync(path.join(root, 'src/main.ts'), 'utf8');
  assert.match(main, /iframe\.src='\/maths-rally\.html\?tour=/, 'the rally iframe loads the maths rally');
  assert.match(main, /iframe\.src='\/math-bridge\.html\?tour=academic'/, 'the 2D bridge is the fallback');
  assert.ok(existsSync(path.join(root, 'maths-rally.html')), 'maths-rally.html is a built entry page');
  assert.ok(existsSync(path.join(root, 'public/math-bridge.html')), 'math-bridge.html ships in public/');
  assert.match(main, /if\(tourMode==='academic-tour'\)\{openAcademicRallyModal\(\);\}else openPs5Game\(\);/, 'the CD insert routes by mode');
});
