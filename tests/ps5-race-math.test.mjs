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

async function withGame(run, fallback=false) {
  const { JSDOM } = await import('jsdom');
  const { sourceURL } = await import('./helpers/source-loader.mjs');
  const { fileURLToPath } = await import('node:url');
  const { window } = new JSDOM('<main></main>', { url: 'https://school.test', pretendToBeVisual: true });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const frames = new Map();
  let now=0, frameId=0;
  const globals={
    window, document: window.document, localStorage: window.localStorage, performance:{now:()=>now},
    BroadcastChannel: undefined,
    requestAnimationFrame: callback => { frames.set(++frameId,callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  for (const [key,value] of Object.entries(globals)) Object.defineProperty(globalThis,key,{configurable:true,value});

  try {
    const three = import.meta.resolve('three');
    const stub = `export * from '${three}';
     export class WebGLRenderer {
      domElement = document.createElement('canvas');
      constructor() { if (${fallback}) throw new Error('WebGL unavailable'); }
      setPixelRatio() {}
      setSize() {}
      render(scene) {
        const cars=scene.children.filter(obj => obj.isGroup && obj.children.length > 0);
        this.domElement.dataset.car=JSON.stringify((cars.find(obj=>obj.position.z===1.4)||cars[0])?.position.toArray());
      }
      dispose() {}
     }`;
    const stubURL = 'data:text/javascript;base64,' + Buffer.from(stub).toString('base64');
    const url = await sourceURL(fileURLToPath(new URL('../src/ps5-racing-game.ts', import.meta.url)));
    const source = Buffer.from(url.split(',')[1], 'base64').toString().replace(three, stubURL);
    const { mountPs5RacingGame } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const container = document.querySelector('main');
    const select = selector => container.querySelector(selector);
    const mount = (...args) => mountPs5RacingGame(container,...args);
    const advance = (count=1,ms=100) => {
      for (let i=0;i<count;i++) {
        assert.equal(frames.size,1,'exactly one animation frame is pending');
        const [id,callback]=frames.entries().next().value;
        frames.delete(id);
        callback(now+=ms);
      }
    };
    const key=(type,value,options={},target=window)=>target.dispatchEvent(new window.KeyboardEvent(type,{key:value,bubbles:true,cancelable:true,...options}));
    await run({select,mount,advance,key,window,frames});
  } finally {
    window.close();
    for (const key of Object.keys(globals)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
  }
}

test('Play DDE 6 keeps the standalone measurement view and one loop across mode changes and remounts', () => withGame(({select,mount,advance,frames,window}) => {
  const first=mount();
  const canvas=select('canvas');
  select('#ps5-mode-teacher').click();
  const distance=select('#ps5-t-slider');
  distance.value='6';
  distance.dispatchEvent(new window.Event('input'));
  assert.equal(select('#ps5-t-out').textContent,'x = 6.0 m · height = 4.00 m · piece 2');
  advance();
  assert.equal(select('.ps5-bridge-view canvas'),canvas);
  assert.equal(canvas.dataset.car,'[6,4,0]');
  select('#ps5-back-play').click();
  assert.equal(select('.ps5-teacher-pane').hidden,true);
  assert.equal(select('.ps5-stage > canvas'),canvas);
  let closed=0;
  const second=mount(()=>closed++);
  first.dispose();
  advance();
  const exit=select('#ps5-exit');
  exit.click();
  exit.click();
  assert.equal(closed,1);
  assert.equal(frames.size,0);
  second.dispose();
}));

for (const fallback of [false,true]) {
  test(`Academic CD requires a full bridge drive and three correct answers (${fallback?'SVG':'WebGL'})`, () => withGame(({select,mount,advance,key,window,frames}) => {
    let completed=0, closed=0;
    const options={startMath:true,completeAcademic:()=>completed++};
    mount(()=>closed++,options);
    assert.equal(select('.ps5-teacher-pane').hidden,false);
    assert.ok(select('#ps5-mode-play').disabled);
    assert.equal(key('keydown','Escape'),true,'Escape remains available for the host dialog');
    const end=select('#ps5-continue-academic');
    const slider=select('#ps5-t-slider');
    const trace=select('#ps5-trace');
    const form=select('#ps5-question');
    const answer=select('#ps5-answer');
    const status=select('#ps5-academic-status');
    assert.equal(status.getAttribute('role'),'status');
    assert.match(status.textContent,/Drive the six-function bridge and answer three maths questions/);
    const submit=value=>{answer.value=value;form.requestSubmit();};
    slider.value='24';
    slider.dispatchEvent(new window.Event('input'));
    assert.ok(end.hidden&&form.hidden);
    end.click();
    assert.equal(completed,0);
    trace.click();
    assert.equal(slider.value,'0');
    advance(5);
    trace.click();
    const paused=slider.value;
    advance(5);
    assert.equal(slider.value,paused);
    trace.click();
    window.dispatchEvent(new window.Event('blur'));
    advance(5);
    assert.equal(slider.value,paused);
    trace.click();
    advance(50);
    assert.equal(slider.value,'4');
    assert.ok(!form.hidden&&end.hidden);
    assert.match(form.querySelector('label').textContent,/Checkpoint 1 of 3/);
    assert.equal(document.activeElement,answer);
    submit('');
    submit('8');
    assert.match(form.querySelector('[role=status]').textContent,/try again/);
    assert.match(status.textContent,/^0 \/ 3/);
    submit('1');
    assert.match(status.textContent,/^1 \/ 3/);
    assert.ok(form.hidden&&end.hidden);
    select('#ps5-bridge-restart').click();
    assert.equal(slider.value,'0');
    assert.match(status.textContent,/Drive the six-function bridge/);
    trace.click();
    advance(50);
    assert.equal(answer.value,'');
    assert.match(form.querySelector('label').textContent,/Checkpoint 1 of 3/);
    submit('1');
    trace.click();
    advance(50);
    assert.equal(slider.value,'12');
    assert.match(form.querySelector('label').textContent,/Checkpoint 2 of 3/);
    submit('1.5');
    trace.click();
    advance(60);
    assert.equal(slider.value,'24');
    assert.ok(end.hidden,'reaching 24 m does not bypass the last question');
    submit('4');
    assert.equal(end.hidden,false);
    assert.equal(document.activeElement,end);
    assert.match(status.textContent,/3 \/ 3 correct.*6 \/ 6 functions driven.*24\.0 m/);
    select('#ps5-exit').click();
    end.click();
    assert.equal(closed,1);
    assert.equal(completed,0,'closing a finished drive does not advance the tour');
    assert.equal(frames.size,0);

    const reopened=mount(()=>closed++,options);
    assert.equal(select('#ps5-t-slider').value,'0');
    assert.ok(select('#ps5-continue-academic').hidden);
    const reopenedTrace=select('#ps5-trace');
    for (const [value,frames] of [['1',20],['1.5',40],['4',60]]) {
      reopenedTrace.click();
      advance(frames);
      select('#ps5-answer').value=value;
      select('#ps5-question').requestSubmit();
    }
    const next=select('#ps5-continue-academic');
    next.click();
    next.click();
    assert.equal(completed,1);
    assert.ok(next.disabled);
    reopened.dispose();
    assert.equal(frames.size,0);
  },fallback));
}

test('arcade input releases by physical key and on blur, while pause and WebGL recovery keep one frame loop', () => withGame(({select,mount,advance,key,window,frames}) => {
  const session=mount();
  const speed=()=>Number(select('#ps5-speed').textContent);
  const score=()=>Number(select('#ps5-score').textContent);
  const canvas=select('canvas');
  key('keydown','w',{code:'KeyW'});
  key('keydown','ArrowUp',{code:'ArrowUp'});
  advance(1,16);
  assert.ok(speed()>150);
  key('keyup','W',{code:'KeyW'});
  advance(1,16);
  assert.ok(speed()>150,'releasing W leaves ArrowUp held');
  window.dispatchEvent(new window.Event('blur'));
  key('keydown','ArrowUp',{code:'ArrowUp',repeat:true});
  advance(1,16);
  assert.ok(speed()<110);
  key('keydown','P');
  key('keydown','P',{repeat:true});
  const paused=score();
  advance(5,16);
  assert.equal(score(),paused);
  assert.equal(document.activeElement,select('#ps5-resume'));
  select('#ps5-resume').click();
  advance(5,16);
  assert.ok(score()>paused);
  canvas.dispatchEvent(new window.Event('webglcontextlost',{cancelable:true}));
  assert.equal(frames.size,0);
  canvas.dispatchEvent(new window.Event('webglcontextrestored'));
  canvas.dispatchEvent(new window.Event('webglcontextrestored'));
  advance(1,16);
  assert.equal(select('.ps5-overlay').hidden,false);
  select('#ps5-restart').click();
  assert.equal(score(),0);
  assert.ok(Number(localStorage.getItem('dotd-ps5-sunset-drive-best'))>0);
  session.dispose();
  assert.equal(frames.size,0);
}));

test('lane movement is time-based and the arcade can finish and play again', () => withGame(({select,mount,advance,key}) => {
  const laneAt = hz => {
    const session=mount();
    key('keydown','ArrowRight');
    advance(hz/2,1000/hz);
    const [x]=JSON.parse(select('canvas').dataset.car);
    session.dispose();
    return x;
  };
  assert.ok(Math.abs(laneAt(30)-laneAt(120))<1e-8);
  const random=Math.random;
  Math.random=()=>.5;
  const session=mount();
  try {
    for (let i=0;i<3000&&select('.ps5-overlay').hidden;i++) advance(1,33);
    assert.equal(select('#ps5-over-title').textContent,'Run Finished!');
    assert.match(select('#ps5-over-stats').textContent,/Score: [1-9]/);
    assert.ok(select('#ps5-resume').hidden);
    select('#ps5-restart').click();
    assert.ok(select('.ps5-overlay').hidden);
    assert.equal(select('#ps5-score').textContent,'0');
  } finally {
    Math.random=random;
    session.dispose();
  }
}));
