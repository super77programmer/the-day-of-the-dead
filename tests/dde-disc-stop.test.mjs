import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const source = await readFile(new URL('../src/dde-disc-stop.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
// URLs stand in for Vite's build-time asset imports.
const moduleSource = js.replace(/^import .*;$/gm, '') +
  '\nconst ddeDiscArtwork = "/supplied-artwork.png"; const ddeDiscProject = "/editable-project.xcf";';
const { mountDdeDiscStop } = await import('data:text/javascript;base64,' + Buffer.from(moduleSource).toString('base64'));

function setup(t, reducedMotion = false) {
  const { window } = new JSDOM('<main></main>');
  globalThis.document = window.document;
  t.after(() => { window.close(); delete globalThis.document; });
  const mount = document.querySelector('main');
  const destinations = [];
  const session = mountDdeDiscStop(mount, {
    reducedMotion, play: () => destinations.push('math'), walk: () => destinations.push('walking'),
  });
  return {
    destinations, session, mount, scene: mount.querySelector('.dde-disc-scene'),
    disc: mount.querySelector('.dde-disc'), action: mount.querySelector('[data-disc-action]'),
  };
}

test('the DDE stop focuses pickup and opens math only when insertion finishes', async t => {
  const { destinations, session, mount, scene, disc, action } = setup(t);
  session.focus();
  assert.equal(document.activeElement, action);
  assert.equal(mount.querySelector('.dde-disc-face').style.getPropertyValue('--disc-art'), 'url("/supplied-artwork.png")');
  assert.equal(mount.querySelector('a').getAttribute('download'), 'PS5_Disc_The_Day_of_the_Dead.xcf');
  assert.equal(mount.querySelector('a').getAttribute('href'), '/editable-project.xcf');
  let complete;
  disc.getAnimations = () => [{ finished: new Promise(resolve => { complete = resolve; }) }];
  action.click();
  assert.equal(action.textContent, 'Insert disc');
  assert.equal(scene.dataset.discState, 'held');
  const inserting = action.onclick();
  assert.equal(scene.dataset.discState, 'inserting');
  assert.deepEqual(destinations, []);
  complete();
  await inserting;
  assert.deepEqual(destinations, ['math']);
});

test('reduced motion, skipping, and returning to walking each take a single exit', t => {
  const { destinations, mount, scene, action } = setup(t, true);
  mount.querySelector('[data-disc-skip]').click();
  mount.querySelector('[data-disc-walk]').click();
  assert.deepEqual(destinations, ['math']);

  const panel = document.createElement('main');
  mountDdeDiscStop(panel, { reducedMotion: true, play: () => destinations.push('math'), walk: () => destinations.push('walking') });
  panel.querySelector('[data-disc-walk]').click();
  assert.deepEqual(destinations, ['math', 'walking']);

  assert.ok(scene.classList.contains('dde-reduced-motion'));
  mountDdeDiscStop(mount, { reducedMotion: true, play: () => destinations.push('math'), walk: () => destinations.push('walking') });
  const currentAction = mount.querySelector('[data-disc-action]');
  assert.notEqual(currentAction, action);
  currentAction.click();
  currentAction.click();
  assert.deepEqual(destinations, ['math', 'walking', 'math']);
});

test('closing the disc stop during insertion discards the pending game launch', async t => {
  const { destinations, session, disc, action } = setup(t);
  let complete;
  disc.getAnimations = () => [{ finished: new Promise(resolve => { complete = resolve; }) }];
  action.click();
  const inserting = action.onclick();
  session.dispose();
  complete();
  await inserting;
  assert.deepEqual(destinations, []);
});
