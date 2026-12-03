// A shared link to ?mode=data-files opens Data / Files straight away, without the chooser.
// It is its own file so the app boots once with that query string.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {bootMain, wait, modeState} from './helpers/main-jsdom.mjs';

const {document, close} = await bootMain('?mode=data-files&no3d');
after(close);

test('deep link ?mode=data-files opens Data / Files directly, with the chooser and the site menu out of the way', async () => {
  await wait(500);
  const state = modeState(document);
  assert.equal(state.mode, 'data-files');
  assert.equal(state.dataFilesHidden, false, 'Data / Files is shown');
  assert.equal(state.chooserHidden, true, 'the chooser is not shown');
  assert.equal(state.menuHidden, true, 'the site menu is hidden while Data / Files is open');
  assert.ok(document.querySelectorAll('.dfiles-subject').length === 7, 'the subject list is rendered');
});
