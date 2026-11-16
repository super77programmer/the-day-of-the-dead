import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {SCORE_SECONDS, OPERA_CUES, BAR_SECONDS} from '../src/world/opera-score.mjs';

/**
 * The opera company's motion, measured as world-space movement on the BUILT scene.
 *
 * Issue #30: "The dance must read as four distinct performance phrases... Validate actual visible
 * motion - not just periodic numbers". That distinction is the reason this file exists.
 * tests/theatre-performance.test.mjs proves the pose function is periodic, that its four phrases differ
 * and that its footwork rate divides the beat - all of which is arithmetic on numbers. A figure can
 * satisfy every one of those and still not move on screen: a rig absorbed by the plaza-wide static merge
 * keeps animating its positions while its geometry is gone, an amplitude of zero is perfectly periodic,
 * and a phase that advances at the right rate produces no visible step if the limbs it drives are 8 mm
 * long in world space. So everything here is measured in metres, on the built world, after the merge.
 *
 * What that found and fixed: the dancers were driven with `stepLegs(c, pose.step, .14, .7)`. Their legs
 * are 0.43 m long, so a 0.14 radian hip swing - 8 degrees - lifted a foot about 8 mm off the deck. The
 * step RATE was right and the phrasing was right, and none of it was visible: from the reserved seat the
 * company read as four figures sliding. The hip swing is now 0.45 rad, which lifts a foot roughly
 * 0.11 m. Every threshold below is a measured number from that change, not a guess.
 *
 * Two traps this file is written around:
 *
 *   NODE ORIGINS ARE NOT GEOMETRY. A joint's world position does not move when the joint rotates, and a
 *   character's lowest point is its geometry's, not its root's. Measuring origins here reported a foot
 *   lift of 0.039 m and a "floor" at hip height. Everything is measured from transformed vertex bounds.
 *
 *   THE SKIRT IS NOT THE FOOT. The dancers wear a festival dress whose hem hangs 0.148 m above the deck,
 *   so the lowest mesh of the whole figure is not always a foot, and a foot that kicks above the hem is
 *   invisible however high it goes. The feet are identified as the short meshes at the leg ends, the hem
 *   is measured separately, and the footwork must clear the deck AND stay under the hem.
 */

const context = new Proxy(
  {createLinearGradient: () => ({addColorStop() {}}), measureText: value => ({width: String(value).length * 12})},
  {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true)},
);
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({width: 512, height: 512, getContext: () => context}),
    createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(value) {}}),
  };
  T.TextureLoader.prototype.load = function () {return new T.Texture();};
}

/** The named rigs of the on-stage company, as they appear in the built scene. */
const RIGS = [
  'Afterlife opera singer', 'Opera pianist', 'Afterlife lead guitarist',
  'Afterlife mariachi musician', 'Afterlife plaza dancer',
];
const isProxy = (o) => o.userData?.crowdProxy || /Distance proxy/.test(o.name || '');
const worldPos = (o) => new T.Vector3().setFromMatrixPosition(o.matrixWorld);
const boundsOf = (o) => new T.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld);

const ready = (async () => {
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const scene = new T.Scene();
  const world = createWorldOfTheDead(scene, createPalette());
  world.setVisible(true);   // update() returns early while the world is invisible
  const seat = new T.Vector3(56.2, 83.35, -119.4);   // the reserved seat the visitor watches from
  /** Drive the world to a moment in the score. Frustum left undefined so nothing is culled away. */
  const drive = (seconds) => {world.update(seconds, true, 1, 1, 0, 1, seat.clone(), 1); scene.updateMatrixWorld(true);};
  const rigs = [];
  scene.traverse(o => {if (RIGS.includes(o.name) && !isProxy(o)) rigs.push(o);});
  return {scene, world, drive, rigs};
})();

/**
 * The dancers' feet: short meshes at the leg ends, not the dress and not the body.
 *
 * Identified over a window of moments rather than one, because a foot that happens to be mid-lift at the
 * sampled instant is above the height test and would be missed - and a dancer with both feet airborne at
 * that instant would report no feet at all, which is how this looked like a rig with no geometry.
 */
function feetOf(rig, drive) {
  const out = new Set();
  for (const t of [55, 55.31, 55.62, 56.03, 56.47, 56.88]) {
    drive(t);
    const root = worldPos(rig).y;
    rig.traverse(o => {
      if (!o.isMesh || !o.geometry?.attributes?.position || isProxy(o) || out.has(o)) return;
      let n = o, dress = false;
      while (n) {if (/Festival dress/.test(n.name || '')) dress = true; n = n.parent;}
      if (dress) return;
      const b = boundsOf(o);
      if (b.max.y - b.min.y < 0.16 && b.min.y < root + 0.06) out.add(o);
    });
  }
  return [...out];
}

function hemOf(rig, drive) {
  drive(55);
  let hem = Infinity;
  rig.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position || isProxy(o)) return;
    let n = o, dress = false;
    while (n) {if (/Festival dress/.test(n.name || '')) dress = true; n = n.parent;}
    if (dress) hem = Math.min(hem, boundsOf(o).min.y);
  });
  return hem;
}

/** The stage deck the company stands on: the highest surface under them, excluding the company. */
function deckTop(scene, rigs, drive) {
  drive(55);
  let deck = -Infinity;
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position || isProxy(o)) return;
    let n = o; while (n) {if (rigs.includes(n)) return; n = n.parent;}
    const b = boundsOf(o);
    if (b.max.x > 54 && b.min.x < 62 && b.max.z > -131.4 && b.min.z < -130.4
      && b.max.y > deck && b.max.y < 82.9) deck = b.max.y;
  });
  return deck;
}

const cueAt = (act) => OPERA_CUES.find(c => c.act === act).bar * BAR_SECONDS;
const DANCE_START = cueAt('dance'), DANCE_END = cueAt('lower');
const PHRASES = ['entrada', 'aria', 'zapateado', 'finale'];
const PHRASE_SECONDS = (DANCE_END - DANCE_START) / PHRASES.length;

test('every performer on the opera stage moves in world space over one cycle of the score', async () => {
  const {drive, rigs} = await ready;
  // The company the score is written for: a singer, a pianist, a lead guitarist, a mariachi section and
  // four dancers. A census first, because a rig missing from the built scene would otherwise make every
  // measurement below quietly pass over nothing.
  const census = {};
  rigs.forEach(r => {census[r.name] = (census[r.name] ?? 0) + 1;});
  for (const name of RIGS) assert.ok(census[name] >= 1, `the stage is missing its '${name}'`);
  assert.equal(census['Afterlife plaza dancer'], 4, 'the dance must be a company of four, not a solo');
  assert.equal(rigs.length, 11, `expected 11 performers on stage, found ${rigs.length}: ${JSON.stringify(census)}`);

  const parts = new Map(), start = new Map();
  for (const r of rigs) {
    const list = [];
    r.traverse(o => {if (o !== r && !isProxy(o) && (o.isGroup || o.isMesh)) list.push(o);});
    assert.ok(list.length > 3, `'${r.name}' has only ${list.length} parts - it may have been absorbed by the static merge`);
    parts.set(r, list);
  }
  drive(0);
  for (const r of rigs) {start.set(r, worldPos(r).clone()); for (const q of parts.get(r)) start.set(q, worldPos(q).clone());}

  const moved = new Map(rigs.map(r => [r, 0])), travelled = new Map(rigs.map(r => [r, 0])), prev = new Map();
  for (const r of rigs) prev.set(r, worldPos(r).clone());
  const DT = 0.1;
  for (let t = DT; t <= SCORE_SECONDS + 1e-9; t += DT) {
    drive(t);
    for (const r of rigs) {
      const w = worldPos(r);
      travelled.set(r, travelled.get(r) + w.distanceTo(prev.get(r)));
      prev.set(r, w.clone());
      let m = 0;
      for (const q of parts.get(r)) m = Math.max(m, worldPos(q).distanceTo(start.get(q)));
      moved.set(r, Math.max(moved.get(r), m));
    }
  }
  // Amplitudes differ by role: a pianist's hands move a few centimetres, a dancer's whole body travels.
  // 2 cm is below every measured value (the smallest was the pianist at 0.080 m) and far above the noise
  // of a figure that is merely breathing in place.
  for (const r of rigs) {
    assert.ok(moved.get(r) >= 0.02,
      `'${r.name}' moves its parts at most ${moved.get(r).toFixed(4)} m in world space over a whole cycle `
      + '- it is not performing. A rig absorbed by the static merge, or driven with a zero amplitude, reads like this.');
  }
  for (const r of rigs.filter(x => x.name === 'Afterlife plaza dancer')) {
    assert.ok(travelled.get(r) >= 0.2,
      `a dancer's root travels only ${travelled.get(r).toFixed(3)} m over the cycle - the company dances in place `
      + 'instead of moving across the stage');
  }
});

test('the performance is periodic in world space, so the cycle wraps without a jump', async () => {
  // The score's every frequency divides BEATS_PER_CYCLE, which tests/theatre-performance.test.mjs checks
  // arithmetically. This is the same claim measured on the built scene: pose every node at t=0 and again
  // at t=SCORE_SECONDS and they must be in the same place to the nanometre, or the company visibly snaps
  // once per cycle.
  const {drive, rigs} = await ready;
  const parts = new Map();
  for (const r of rigs) {
    const list = [];
    r.traverse(o => {if (o !== r && !isProxy(o) && (o.isGroup || o.isMesh)) list.push(o);});
    parts.set(r, list);
  }
  const at0 = new Map();
  drive(0);
  for (const r of rigs) {at0.set(r, worldPos(r).clone()); for (const q of parts.get(r)) at0.set(q, worldPos(q).clone());}
  drive(SCORE_SECONDS);
  let worst = 0, who = '';
  for (const r of rigs) {
    for (const [node, p0] of [[r, at0.get(r)], ...parts.get(r).map(q => [q, at0.get(q)])]) {
      const d = worldPos(node).distanceTo(p0);
      if (d > worst) {worst = d; who = r.name;}
    }
  }
  assert.ok(worst <= 1e-9,
    `the company does not return to its starting pose after one cycle: '${who}' is ${worst.toExponential(3)} m `
    + 'away from where it began, so the performance jumps when the score loops');
});

test('the dancers step: their feet leave the deck, come back down, and stay visible doing it', async () => {
  const {scene, drive, rigs} = await ready;
  const dancers = rigs.filter(r => r.name === 'Afterlife plaza dancer');
  const deck = deckTop(scene, rigs, drive);
  assert.ok(deck > 82.4 && deck < 82.9, `no stage deck was found under the company (read ${deck.toFixed(3)})`);
  const DT = 0.05, series = [], hems = [];
  for (const d of dancers) {
    const feet = feetOf(d, drive);
    assert.ok(feet.length >= 1, 'a dancer has no foot geometry to measure');
    hems.push(hemOf(d, drive));
    series.push(feet.map(f => ({node: f, ys: []})));
  }
  for (let t = 0; t <= SCORE_SECONDS + 1e-9; t += DT) {
    drive(t);
    for (const feet of series) for (const f of feet) f.ys.push(boundsOf(f.node).min.y);
  }
  series.forEach((feet, i) => feet.forEach((f, j) => {
    const lo = Math.min(...f.ys), hi = Math.max(...f.ys), lift = hi - lo;
    // Visible stepping. Before the hip swing was raised this measured 0.008 m - the rate and the phrasing
    // were correct and nothing could be seen. 0.06 m is the least that reads as a step from the stalls.
    assert.ok(lift >= 0.06,
      `dancer ${i} foot ${j} rises only ${lift.toFixed(4)} m over a whole cycle - that is a shuffle, not `
      + 'footwork, and it will not read from the reserved seat');
    // Grounded: the foot returns to the deck rather than hovering, and never punches through it.
    assert.ok(lo >= deck - 0.005,
      `dancer ${i} foot ${j} reaches ${(deck - lo).toFixed(4)} m INTO the stage deck at ${deck.toFixed(3)}`);
    let contacts = 0, up = false;
    for (const y of f.ys) {if (y >= lo + 0.025) up = true; else if (up) {contacts++; up = false;}}
    assert.ok(contacts >= 40,
      `dancer ${i} foot ${j} returns to the deck only ${contacts} times in a ${SCORE_SECONDS} s cycle, so the `
      + 'footwork is not a repeating step');
    // And the step has to be seen: a foot kicked above the dress hem disappears into the skirt.
    const hem = hems[i];
    assert.ok(hi <= hem - 0.02,
      `dancer ${i} foot ${j} rises to ${hi.toFixed(3)}, which is ${(hi - hem).toFixed(3)} m above the dress hem `
      + `at ${hem.toFixed(3)} - the footwork is hidden inside the skirt`);
  }));
});

test('the four phrases read as different movement on the built figure, not only in the pose numbers', async () => {
  const {drive, rigs} = await ready;
  const dancer = rigs.find(r => r.name === 'Afterlife plaza dancer');
  const feet = feetOf(dancer, drive);
  assert.ok(feet.length >= 1, 'no foot geometry was identified on the dancer, so nothing below is measured');
  const hem = hemOf(dancer, drive);
  const N = 240, tracks = [], rates = [];
  for (let i = 0; i < PHRASES.length; i++) {
    const path = [], ys = [];
    for (let k = 0; k < N; k++) {
      const t = DANCE_START + (i + k / N) * PHRASE_SECONDS;
      drive(t);
      path.push(worldPos(dancer).clone());
      ys.push(Math.min(...feet.map(f => boundsOf(f).min.y)));
    }
    tracks.push(path);
    const lo = Math.min(...ys);
    let contacts = 0, up = false;
    for (const y of ys) {if (y >= lo + 0.025) up = true; else if (up) {contacts++; up = false;}}
    rates.push(contacts / PHRASE_SECONDS);
  }
  // Distinct paths. Compared at matched points of each phrase's own window, in world metres: if two
  // phrases drove the figure the same way this would be near zero for that pair.
  for (let a = 0; a < PHRASES.length; a++) for (let b = a + 1; b < PHRASES.length; b++) {
    let sum = 0;
    for (let k = 0; k < N; k++) sum += tracks[a][k].distanceTo(tracks[b][k]);
    const mean = sum / N;
    assert.ok(mean >= 0.04,
      `the '${PHRASES[a]}' and '${PHRASES[b]}' phrases move the dancer along paths only ${mean.toFixed(4)} m `
      + 'apart on average - they do not read as different movement');
  }
  // Distinct tempo. The phrases are meant to build and settle, so the step rate must vary between them
  // rather than hold one pace throughout.
  const fastest = Math.max(...rates), slowest = Math.min(...rates);
  assert.ok(slowest > 0.2, `the slowest phrase steps only ${slowest.toFixed(2)} times a second - it is standing still`);
  assert.ok(fastest / slowest >= 1.5,
    `the four phrases step at ${rates.map(r => r.toFixed(2)).join(', ')} per second - a spread of only `
    + `${(fastest / slowest).toFixed(2)}x, so they hold one pace and cannot read as four different figures`);
});

test('the dancers stay on the stage they perform on, for the whole cycle', async () => {
  // They translate across the deck, so the travel has to be checked against the stage rather than assumed.
  // The proscenium is 14 m wide with the drape halves at world x 50.5 and 65.5, and the deck's front edge
  // is at z=-130.1; a dancer who drifted past either would be performing in the air or in the pit.
  const {drive, rigs} = await ready;
  const dancers = rigs.filter(r => r.name === 'Afterlife plaza dancer');
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let t = 0; t <= SCORE_SECONDS + 1e-9; t += 0.1) {
    drive(t);
    for (const d of dancers) {
      const w = worldPos(d);
      x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x);
      z0 = Math.min(z0, w.z); z1 = Math.max(z1, w.z);
      y0 = Math.min(y0, w.y); y1 = Math.max(y1, w.y);
    }
  }
  assert.ok(x0 > 51.5 && x1 < 64.5,
    `the dancers travel across x ${x0.toFixed(2)}..${x1.toFixed(2)}, outside the 14 m proscenium (50.5..65.5)`);
  assert.ok(z0 < -130.3 && z1 > -135.5,
    `the dancers travel across z ${z0.toFixed(2)}..${z1.toFixed(2)}, off the stage deck`);
  assert.ok(y1 - y0 < 0.2,
    `the dancers' root rises ${(y1 - y0).toFixed(3)} m over the cycle - they are leaving the deck`);
});
