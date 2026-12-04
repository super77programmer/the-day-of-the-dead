/*
 * Runner3D Level 2 — scene integration test (no browser, no GPU).
 *
 * Loads three r149 from vendor, art.js and scene.js with a minimal DOM
 * shim and a stubbed WebGLRenderer, then drives the real game loop:
 * title -> countdown -> running, lane input, touch swipe, tab-hide pause,
 * the T-mode recording auto-run to the finish, and the crash path.
 *
 * Run: node --test tests/r3d-level2-scene.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);

const THREE = require('../vendor/three.min.js');

/* ------------------------------------------------------------------ */
/* minimal DOM                                                         */
/* ------------------------------------------------------------------ */
function makeCtx2d() {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(_t, p) {
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => gradient;
      if (p === 'measureText') return () => ({ width: 10 });
      if (typeof p === 'symbol') return undefined;
      return () => undefined;
    },
    set() { return true; }
  });
}

function makeTarget() {
  const listeners = new Map();
  return {
    _listeners: listeners,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = listeners.get(type) || [];
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
      return true;
    }
  };
}

function makeElement(tag) {
  const node = {
    tagName: String(tag).toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    parent: null,
    style: {},
    hidden: false,
    width: 0,
    height: 0,
    appendChild(c) { c.parent = node; node.children.push(c); return c; },
    removeChild(c) {
      const i = node.children.indexOf(c);
      if (i >= 0) node.children.splice(i, 1);
    },
    remove() { if (node.parent) node.parent.removeChild(node); },
    setAttribute() {},
    get firstChild() { return node.children[0] || null; },
    ...makeTarget()
  };
  if (tag === 'canvas') node.getContext = () => makeCtx2d();
  return node;
}

function makeDocument() {
  const doc = {
    ...makeTarget(),
    hidden: false,
    createElement: (tag) => makeElement(tag),
    body: makeElement('body'),
    getElementById: () => null
  };
  return doc;
}

/* ------------------------------------------------------------------ */
/* fake clocks                                                         */
/* ------------------------------------------------------------------ */
let fakeNow = 0;
let rafQueue = [];
function requestAnimationFrame(fn) {
  rafQueue.push(fn);
  return rafQueue.length;
}
function cancelAnimationFrame(id) {
  rafQueue[id - 1] = null;
}
function pump(frames, ms = 16.7) {
  for (let i = 0; i < frames; i++) {
    fakeNow += ms;
    const q = rafQueue;
    rafQueue = [];
    for (const fn of q) if (fn) fn(fakeNow);
  }
}
function pumpUntil(predicate, maxFrames) {
  for (let i = 0; i < maxFrames; i++) {
    if (predicate()) return i;
    pump(1);
  }
  return -1;
}

class FakeCustomEvent {
  constructor(type, init) {
    this.type = type;
    this.detail = (init || {}).detail;
  }
}

/* stubbed renderer: everything else in three stays real */
class FakeRenderer {
  constructor(opts) {
    this.domElement = opts && opts.canvas;
    this.info = { render: { calls: 0, triangles: 0 } };
    this.outputEncoding = 0;
  }
  setPixelRatio() {}
  setSize() {}
  setClearColor() {}
  compile() {}
  render() { this.info.render.calls = 37; }
  dispose() {}
}
THREE.WebGLRenderer = FakeRenderer;

/* ------------------------------------------------------------------ */
/* load the game                                                       */
/* ------------------------------------------------------------------ */
const win = makeTarget();
win.THREE = THREE;
win.R3D = {};
win.innerWidth = 1280;
win.innerHeight = 720;
win.devicePixelRatio = 1;

const doc = makeDocument();

const Core = require('../src/core.js');
win.R3D.Core = Core;

const artSrc = readFileSync(join(root, 'src', 'art.js'), 'utf8');
new Function('window', 'document', 'THREE', artSrc)(win, doc, THREE);
assert.ok(win.R3D.Art, 'art module loaded');

const sceneSrc = readFileSync(join(root, 'src', 'scene.js'), 'utf8');
const loadScene = new Function(
  'window', 'document', 'performance', 'requestAnimationFrame',
  'cancelAnimationFrame', 'CustomEvent', 'setTimeout', sceneSrc
);
loadScene(
  win, doc,
  { now: () => fakeNow },
  requestAnimationFrame,
  cancelAnimationFrame,
  FakeCustomEvent,
  setTimeout
);
assert.ok(win.R3D.Scene, 'scene module loaded');

const canvas = makeElement('canvas');
const api = win.R3D.Scene.create(canvas, { hudParent: doc.body });

function key(code) {
  win.dispatchEvent({
    type: 'keydown', code, repeat: false,
    preventDefault() {}
  });
}
function touchSwipe(kind) {
  const start = { changedTouches: [{ clientX: 400, clientY: 300 }] };
  const end = { changedTouches: [{ clientX: 400 + (kind === 'left' ? -80 : kind === 'right' ? 80 : 0),
    clientY: 300 + (kind === 'up' ? -80 : kind === 'down' ? 80 : 0) }] };
  canvas._listeners.get('touchstart').forEach(fn => fn(start));
  canvas._listeners.get('touchend').forEach(fn => fn(end));
}

/* ------------------------------------------------------------------ */
test('scene boots to the title screen with the maths HUD in place', () => {
  assert.equal(api.getPhase(), 'title');
  const host = doc.body.children.find(c => c.className === 'r3d-hud');
  assert.ok(host, 'HUD host appended to body');
  const text = JSON.stringify(host, (k, v) => (k === 'parent' ? undefined : v));
  assert.match(text, /LEVEL 2/);
  assert.match(text, /-0\.5\(x - 6\)|-0\.5\(x-6\)/);
  assert.match(text, /PLAY/);
});

test('Play starts the countdown, then the run advances on fixed 120 Hz steps', () => {
  api.start(false);
  assert.equal(api.getPhase(), 'countdown');
  pump(40);
  assert.equal(api.getPhase(), 'countdown', 'still counting down');
  pump(160);                      /* > 3 s of countdown */
  assert.equal(api.getPhase(), 'running');
  pump(60);                       /* ~1 s of play */
  const s = api.getState();
  assert.equal(s.status, 'running');
  assert.ok(s.t > 0.5 && s.t < 1.5, `time advanced past countdown (t=${s.t})`);
  assert.ok(s.d > 4 && s.d < 12, `covered ground (d=${s.d})`);
  assert.ok(api.getDrawCalls() > 0, 'renderer reported draw calls');
});

test('keyboard lane change and jump reach the core state', () => {
  const before = api.getState().lane;
  key('ArrowLeft');
  pump(40);                       /* > 0.22 s lane change */
  const after = api.getState();
  assert.equal(after.lane, Math.max(0, before - 1), 'moved one lane left');
  assert.ok(Math.abs(Core.latAt(after) - Core.laneX(after.lane)) < 0.02, 'lateral settled');

  key('Space');
  pump(6);
  assert.ok(api.getState().airborne || api.getState().offset > 0, 'jump left the ground');
  pump(100);                      /* land again */
  assert.equal(api.getState().airborne, false, 'landed within ~0.72 s');
});

test('touch swipe changes lane and tap jumps', () => {
  const before = api.getState().lane;
  touchSwipe('right');
  pump(40);
  assert.equal(api.getState().lane, Math.min(2, before + 1), 'swipe right moved a lane');
  touchSwipe('down');
  pump(6);
  assert.ok(api.getState().slideT > 0, 'swipe down started a slide');
  pump(100);                      /* slide ends within 0.70 s */
  assert.equal(api.getState().slideT, 0, 'slide finished');
});

test('tab hide pauses the run and the clock stops', () => {
  if (api.getPhase() !== 'running') { api.toTitle(); api.start(false); pump(210); }
  const t0 = api.getState().t;
  doc.hidden = true;
  doc.dispatchEvent({ type: 'visibilitychange' });
  pump(30);
  assert.equal(api.getState().t, t0, 'clock frozen while hidden/paused');
  doc.hidden = false;
  key('KeyP');                    /* resume */
  pump(30);
  assert.ok(api.getState().t > t0, 'clock runs again after P');
});

test('T-mode: the recording auto-run plays the whole level to the finish', () => {
  api.toTitle();
  api.toggleRecording();          /* starts an invincible plan-driven run */
  assert.equal(api.getPhase(), 'countdown');
  const frames = pumpUntil(() => {
    const p = api.getPhase();
    return p === 'finished' || p === 'crashed';
  }, 6000);
  assert.ok(frames > 0, 'run ended within 6000 frames');
  assert.equal(api.getPhase(), 'finished', `phase=${api.getPhase()}`);
  const s = api.getState();
  assert.equal(s.status, 'finished');
  assert.ok(Math.abs(s.t - 56) < 0.05, `finished at t=${s.t}`);
  assert.ok(Math.abs(s.d - 520.8) < 0.5, `finished at d=${s.d}`);
  assert.equal(s.hits, 0, 'plan avoided every obstacle');
  assert.ok(s.coins > 20, `picked up coins on the way (${s.coins})`);
  assert.ok(s.lives > 1000, 'invincible in recording mode');
});

test('without input the runner crashes and the crash card offers a restart', () => {
  api.toTitle();
  api.start(false);
  pump(210);                      /* countdown */
  assert.equal(api.getPhase(), 'running');
  const frames = pumpUntil(() => api.getPhase() === 'crashed', 8000);
  assert.ok(frames > 0, 'crash happened');
  assert.equal(api.getState().status, 'crashed');
  assert.equal(api.getState().lives, 0);
  /* R restarts a fresh run */
  key('KeyR');
  assert.equal(api.getPhase(), 'countdown');
  pump(210);
  assert.equal(api.getPhase(), 'running');
  assert.equal(api.getState().lives, Core.MAX_LIVES);
  /* Esc returns to the title */
  key('Escape');
  assert.equal(api.getPhase(), 'title');
});

test('art assets: real geometry, finite vertices, contract unit sizes', () => {
  const Art = win.R3D.Art;
  const meta = Core.buildLevel().meta;

  function allGeometries(obj, out = []) {
    if (obj.geometry) out.push(obj.geometry);
    if (obj.children) for (const c of obj.children) allGeometries(c, out);
    if (obj.isInstancedMesh && obj.instanceMatrix) { /* matrix data checked below */ }
    return out;
  }
  function assertFinite(obj, label) {
    for (const g of allGeometries(obj)) {
      const pos = g.getAttribute('position');
      assert.ok(pos, `${label} has positions`);
      const arr = pos.array;
      for (let i = 0; i < arr.length; i++) {
        assert.ok(Number.isFinite(arr[i]), `${label} vertex[${i}] finite (got ${arr[i]})`);
      }
    }
  }
  function bboxOfGeo(g) {
    const b = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position'));
    return b;
  }

  const runner = Art.makeRunner();
  assertFinite(runner, 'runner');
  const rb = new THREE.Box3().setFromObject(runner);
  assert.ok(rb.max.y > 1.7 && rb.max.y < 2.2, `runner height ${rb.max.y.toFixed(2)} m`);

  const cloth = Art.bannerClothGeometry();
  const cb = bboxOfGeo(cloth);
  assert.ok(Math.abs(cb.min.y - 0.95) < 0.002, `banner underside ${cb.min.y.toFixed(3)} m (want 0.95)`);
  assert.ok(Math.abs(cb.max.y - 1.60) < 0.002, `banner top ${cb.max.y.toFixed(3)} m (want 1.60)`);

  const block = Art.blockGeometry();
  const bb = bboxOfGeo(block);
  assert.ok(Math.abs(bb.min.y) < 1e-6, 'block unit base at y=0');
  assert.ok(Math.abs(bb.max.y - 1) < 1e-6, 'block unit top at y=1 (scene scales to block top)');

  const train = Art.trainGeometry();
  const tb = bboxOfGeo(train);
  assert.ok(tb.max.y > 2.6, `train roof ${tb.max.y.toFixed(2)} m > jump apex 1.45`);
  assert.ok(Math.abs((tb.max.z - tb.min.z) - 4.0) < 0.01, 'train is 4.0 m long');

  const coin = Art.coinGeometry();
  const cob = bboxOfGeo(coin);
  assert.ok(cob.max.x - cob.min.x > 0.4 && cob.max.x - cob.min.x < 0.6, 'coin ~0.5 m across');

  assertFinite(Art.makeBarrier(0.9), 'barrier');
  assertFinite(Art.makeBanner(), 'banner');
  assertFinite(Art.makeTrain(), 'train');
  assertFinite(Art.makeCart(), 'cart');
  assertFinite(Art.makeSky(), 'sky');
  assertFinite(Art.makeChunk(), 'chunk');
  assertFinite(Art.makeOfrendaGate(), 'gate');
  assertFinite(Art.makeTitleCard(meta), 'title card');
  assertFinite(Art.makeSign(meta), 'sign');

  const scenery = Art.makeScenery(7);
  assertFinite(scenery, 'scenery');
  const instanced = [];
  scenery.traverse(o => { if (o.isInstancedMesh) instanced.push(o); });
  assert.ok(instanced.length >= 5, `scenery has ${instanced.length} instanced sets`);
  for (const m of instanced) assert.ok(m.count > 0, 'instanced set is populated');

  const rail = Art.makeRail([
    { x: -2.4, y: 1.2, z: 40 }, { x: 0, y: 1.4, z: 46 }, { x: 2.4, y: 1.2, z: 52 }
  ]);
  assertFinite(rail, 'rail');
});
