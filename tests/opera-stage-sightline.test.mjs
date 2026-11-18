import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {concertPosition, concertLook} from '../src/world/afterlife-concert.mjs';
import {SCORE_REVEAL_SECONDS} from '../src/world/opera-score.mjs';

/**
 * The stage must stay readable from the visitor's reserved seat in the stalls.
 *
 * The brief for the World of the Dead remaster asks that performers be "readable and expressive from
 * the visitor's seat". Nothing tested that. `concert-sightline.test.mjs` pins where the parade walks
 * (its distance from the stage edge and its confinement to the outdoor procession court), and
 * `theatre-view.mjs` projects the performer envelope so labels can keep off it, but neither asks the
 * only question a seated visitor cares about: from `concertPosition`, looking at `concertLook`, which
 * performers can actually be seen? This does, by casting rays at each performer's head and chest and
 * asking what opaque geometry gets in the way.
 *
 * Measured worst case across sampled moments of the open-curtain part of the performance cycle: 9 of
 * 11 heads and 7 of 11 chests clear, every performer within 20.9 degrees of the look axis. A crimson
 * grand drape now parts across the proscenium on the score timeline; it hides the whole company while
 * closed (measured 0 of 11 heads at t=2s) and is fully open for every moment sampled below. Those are the numbers pinned
 * below, so raising the audience, lowering the stage, heightening the seat backs or adding a column
 * fails here with the offender named instead of quietly degrading the show.
 *
 * KNOWN LIMITATION, deliberately not asserted as acceptable: knees clear for only 2 of 11 performers
 * and feet for 3 of 11, because the stalls are a FLAT floor with no rake. Ten rows of seated audience
 * have skulls reaching local y=1.37 while the stage surface is only y=0.82, so from row 8 the lower
 * half of the stage is behind the rows in front. Measured remedies, both cross-cutting and needing AI
 * 3 / AI 5 coordination rather than a unilateral geometry edit:
 *   rake the stalls - the sightline from a seated eye at local y=1.35 to a dancer's feet at y=0.87
 *     clears the head of the row immediately in front once the rise per row exceeds 0.065 m; 0.12 m
 *     per row clears every row (total 1.08 m over the 9.72 m depth). This changes the auditorium
 *     floor height, so it moves `concertPosition` (row 8 would rise 0.96 m), the recipient's walking
 *     height, the walkable model's flat-floor assumption and the +/-0.25 m floor band asserted by
 *     tests/afterlife-floor-continuity.test.mjs;
 *   or raise the stage surface from local y=0.82 to >=1.38, which needs no floor change but makes the
 *     stage edge eye-level for row 0.
 * Lowering the seat backs was measured and does NOT help: dropping them from local 1.23 to 0.95 left
 * every tally unchanged (head 10, chest 8, knees 2, feet 3) and only moved the blocker from velvet to
 * audience skulls and costumes. The audience itself is the obstruction, not the furniture.
 *
 * Three exclusions below are each a trap that produced a wrong answer when omitted:
 *   crowd LOD proxies - `crowd-lod.ts` creates them with visible=false and shows them only for
 *     distant crowd members. A scan that force-shows every node (necessary for building culling, and
 *     what tools/afterlife-geometry-audit.mjs does) switches on 67 proxies the live app would never
 *     draw at this range, and they then "block" the stage. Force visibility on everything else only.
 *   additive beams and veils - the stage spotlight beams are transparent, depthWrite=false and
 *     AdditiveBlending. They are light, not matter; counting them blocked 2 of 11 heads.
 *   alpha-tested cut paper - the papel picado flags use alphaTest .45, so they are pierced banners.
 *     One ray hitting a flag says nothing about whether a human sees through the gaps; counting them
 *     reported the whole opera roofline as invisible from the entire approach.
 * Rays also exclude the performer's own meshes, or a ray aimed 6 cm short of a head reports that head
 * as blocked by its owner's own face - which reads as "the pianist is blocking the pianist".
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

const CAST = /opera singer|lead guitarist|pianist|mariachi musician|plaza dancer/i;
// Sampled inside the performance's OPEN-CURTAIN window, including its two worst moments. The show now
// runs on the replaceable timeline in src/world/opera-score.mjs, which holds the grand drape closed for
// the overture (t 0..10 of each 100 s cycle), parts it over t 10..15, keeps it open t 15..85 and drops
// it again t 85..90. Sampling the closed window would measure the back of a curtain and report that no
// performer is visible, which is true but not the question this test asks - the seated visitor watches
// the performance, not the overture. Measured tallies across t=15..84 are 9-10 of 11 heads and 7-10 of
// 11 chests, so the thresholds below are unchanged by the curtain: worst head 9 at t=15 and worst chest
// 7 at t=15 and t=18 are both sampled here.
const TIMES = [15, 18, 24, 36, 60, 84];
const MIN_HEADS = 9;
const MIN_CHESTS = 7;
const MAX_OFF_AXIS = 25;              // measured worst 20.9 degrees

function isSeeThrough(material) {
  if (!material) return true;
  if (material.alphaTest > 0) return true;                                    // pierced cut paper
  return material.transparent === true
    && (material.blending === T.AdditiveBlending || material.depthWrite === false); // beams and veils
}

test('the stage stays readable from the reserved seat in the stalls', async () => {
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const scene = new T.Scene();
  const world = createWorldOfTheDead(scene, createPalette());
  const halves = [];
  scene.traverse(o => {if (/grand drape · (west|east) half/.test(o.name)) halves.push(o);});
  assert.equal(halves.length, 2, 'the built theatre hangs both halves of its grand drape');
  const eye = new T.Vector3(...concertPosition);
  const look = new T.Vector3(...concertLook);
  const forward = look.clone().sub(eye).normalize();
  const ray = new T.Raycaster();
  const bounds = new T.Box3();
  const name = object => {
    const chain = [];
    for (let node = object; node && node !== scene; node = node.parent) if (node.name) chain.push(node.name);
    return chain.reverse().join(' / ') || '(root)';
  };

  let worst = {head: Infinity, chest: Infinity, cast: 0, offAxis: 0, at: null};
  const offenders = [];
  // The realm must be made visible BEFORE the first update. `update` returns immediately while
  // root.visible is false, and this test's force-visible traverse below only turns root on as a side
  // effect - so without this call the first sampled moment was measured against undriven build-time
  // state while every later one was driven. That was invisible while the stage was permanently lit and
  // open, and became obvious the moment a curtain had a closed build state: t=15 reported 0 of 11
  // performers visible purely because it was sampled first.
  world.setVisible(true);
  for (const time of TIMES) {
    // Drive the realm to a playing performance with the visitor at the reserved seat and the escort
    // complete, so the cast is mid-dance and the recipient is seated where the story leaves her.
    // The drape is anchored to the visit rather than to the score cycle (a visitor seated during the
    // fall cue would otherwise miss the reveal entirely), so it parts over SCORE_REVEAL_SECONDS of
    // resident time after the visitor takes their seat. Drive that reveal to completion here, in the
    // world's own resident clock, and then sample: this test is about what the auditorium does to a
    // sightline, so it must judge an open house rather than the back of a drape.
    world.update(time, true, 1, 1, 0, 1, eye.clone(), 1);
    world.update(time + SCORE_REVEAL_SECONDS + 0.5, true, 1, 1, 0, 1, eye.clone(), 1);
    // Guard the measurement itself: if the drape is somehow not fully open, say so instead of reporting
    // the performers as hidden by the auditorium.
    assert.ok(halves.every(half => half.scale.x < 0.5),
      `the drape is not open at t=${time}s (scale.x ${halves.map(h => h.scale.x.toFixed(2)).join(', ')}), `
      + 'so this sample would measure the back of the drape rather than the stage');
    scene.traverse(object => {
      if (!object.visible && !object.userData.crowdProxy) object.visible = true;
    });
    scene.updateMatrixWorld(true);

    const occluders = [];
    scene.traverse(object => {
      if (!(object instanceof T.Mesh)) return;
      if (object.userData.crowdProxy || object.name === 'Distance proxy') return;
      if (isSeeThrough(object.material)) return;
      occluders.push(object);
    });

    const cast = [];
    scene.traverse(object => {
      if (!object.name || !CAST.test(object.name)) return;
      bounds.setFromObject(object);
      if (bounds.isEmpty() || bounds.min.y <= 82 || bounds.max.y >= 86 || bounds.min.z >= -129) return;
      const centreX = (bounds.min.x + bounds.max.x) / 2;
      const centreZ = (bounds.min.z + bounds.max.z) / 2;
      const height = bounds.max.y - bounds.min.y;
      cast.push({
        name: object.name,
        self: object,
        head: new T.Vector3(centreX, bounds.max.y - 0.04, centreZ),
        chest: new T.Vector3(centreX, bounds.min.y + height * 0.62, centreZ),
      });
    });
    assert.ok(cast.length >= 11, `only ${cast.length} performers found on stage at t=${time}s; the scan would be vacuous`);

    // A hit counts only if it belongs to somebody else: walk the ancestor chain to skip self-hits.
    const blocked = (target, self) => {
      const direction = target.clone().sub(eye);
      const distance = direction.length();
      direction.normalize();
      ray.set(eye, direction);
      ray.far = distance - 0.06;
      const hit = ray.intersectObjects(occluders, false).find(candidate => {
        for (let node = candidate.object; node; node = node.parent) if (node === self) return false;
        return true;
      });
      return hit ? name(hit.object).split(' / ').slice(-1)[0] : null;
    };

    const clear = {head: 0, chest: 0};
    let offAxis = 0;
    for (const performer of cast) {
      offAxis = Math.max(offAxis,
        Math.acos(Math.max(-1, Math.min(1, forward.dot(performer.head.clone().sub(eye).normalize())))) * 180 / Math.PI);
      for (const part of ['head', 'chest']) {
        const by = blocked(performer[part], performer.self);
        if (by) offenders.push(`t=${time}s ${performer.name} ${part} hidden by ${by}`);
        else clear[part]++;
      }
    }
    if (clear.head < worst.head || clear.chest < worst.chest) worst.at = time;
    worst.head = Math.min(worst.head, clear.head);
    worst.chest = Math.min(worst.chest, clear.chest);
    worst.offAxis = Math.max(worst.offAxis, offAxis);
    worst.cast = cast.length;
  }

  assert.ok(worst.offAxis <= MAX_OFF_AXIS,
    `a performer stands ${worst.offAxis.toFixed(1)} degrees off the reserved seat's look axis, beyond the ${MAX_OFF_AXIS} degree frame`);
  assert.ok(worst.head >= MIN_HEADS,
    `only ${worst.head} of ${worst.cast} performer heads are visible from the reserved seat (worst at t=${worst.at}s, need ${MIN_HEADS}). `
    + `Offenders: ${offenders.filter(o => o.includes(' head ')).slice(0, 8).join('; ')}`);
  assert.ok(worst.chest >= MIN_CHESTS,
    `only ${worst.chest} of ${worst.cast} performer chests are visible from the reserved seat (worst at t=${worst.at}s, need ${MIN_CHESTS}). `
    + `Offenders: ${offenders.filter(o => o.includes(' chest ')).slice(0, 8).join('; ')}`);
});
