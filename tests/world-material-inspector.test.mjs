import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {sourceURL} from './helpers/source-loader.mjs';

test('material-map controls are keyboard-accessible, stateful, and only shown for the material exhibit page', async () => {
  const {window} = new JSDOM('<!doctype html><body><main id="mount"></main></body>');
  const priorDocument = globalThis.document;
  const priorWindow = globalThis.window;
  globalThis.document = window.document;
  globalThis.window = window;
  try {
    const {createWorldStudyUI} = await import(await sourceURL(fileURLToPath(new URL('../src/world-study-ui.ts', import.meta.url))));
    let state = {
      id: 'design', page: 5, pages: 6, title: 'How a town wall gets its surface',
      text: 'Use the town material maps.', visual: 'material', walking: false,
      x: 0, piece: 0, complete: false, quiz: false, feedback: '', bone: 0,
      challenge: null, materialView: 'finished',
    };
    const world = {
      studyState: () => state,
      studyMaterialView: view => { state = {...state, materialView: view}; },
      studyPage() {}, studyQuiz() {}, studyWalk() {}, studyBone() {}, studyJoint() {}, studyAnswer() {},
    };
    const mount = window.document.querySelector('#mount');
    const ui = createWorldStudyUI({mount, world: () => world, open() {}, close() {}, show() {}, announce() {}});
    ui.sync();

    const group = mount.querySelector('#study-material-views');
    assert.equal(group.hidden, false);
    assert.equal(group.getAttribute('aria-label'), 'Town plaster material maps');
    const buttons = [...group.querySelectorAll('button[data-study-material]')];
    assert.deepEqual(buttons.map(button => button.dataset.studyMaterial), ['color', 'normal', 'roughness', 'finished']);
    assert.equal(buttons.find(button => button.dataset.studyMaterial === 'finished').getAttribute('aria-pressed'), 'true');

    const normal = buttons.find(button => button.dataset.studyMaterial === 'normal');
    normal.focus();
    normal.click();
    assert.equal(state.materialView, 'normal');
    assert.equal(normal.getAttribute('aria-pressed'), 'true');
    assert.equal(buttons.find(button => button.dataset.studyMaterial === 'finished').getAttribute('aria-pressed'), 'false');
    assert.match(mount.querySelector('#study-transcript').textContent, /Current material preview: normal map/i);

    state = {...state, visual: 'book', materialView: 'finished'};
    ui.sync();
    assert.equal(group.hidden, true, 'map controls do not appear on other learning pages');
  } finally {
    window.close();
    if (priorDocument === undefined) delete globalThis.document;
    else globalThis.document = priorDocument;
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
  }
});
