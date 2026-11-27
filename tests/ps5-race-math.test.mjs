import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { graphSegments } from '../src/learning-trail.mjs';
import { jumpSamples, measureBridge, raceJump, raceJumpHeight } from '../src/ps5-race-math.mjs';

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
