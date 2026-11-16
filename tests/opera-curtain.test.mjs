import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {
  OPERA_SCORE_TRACK, OPERA_BPM, BEATS_PER_BAR, BEAT_SECONDS, BAR_SECONDS,
  OPERA_CUES, RAISE_BARS, LOWER_BARS, SCORE_BARS, SCORE_SECONDS,
  curtainOpenness, operaScoreAt, scoreCycleSeconds,
} from '../src/world/opera-score.mjs';
import {AFTERLIFE_STATIC_SOLIDS} from './helpers/afterlife-walkable.mjs';

/**
 * The opera's grand drape and the performance timeline that parts it.
 *
 * The auditorium used to have no curtain mechanism at all. `afterlife-theatre.ts` drew a valance, a
 * pair of permanently drawn-back side wings, and a surface named 'Opera closed crimson stage
 * backdrop' - which sounds like a closed curtain but sits at local z=-10.5, a rear wall deep on the
 * stage behind the performers. The proscenium was therefore always open and nothing could ever be
 * revealed, while every performer animated against its own unrelated sine wave on the world clock:
 * the pianist's arms at time*5, the crooner's jaw at time*8.1, the dancers at time*1.65. Three tempos
 * with no common beat, so nothing on stage could agree with music played over it, and none of it could
 * be re-timed for a different song without editing animation code.
 *
 * Both are fixed here: src/world/opera-score.mjs is one declarative cue table in BARS with every
 * second derived from the tempo, and the drape parts on that table.
 *
 * Three traps this file pins, because each one produced a wrong answer while building it:
 *
 *   THE WORLD MERGES STATIC GEOMETRY. `world-of-the-dead.ts` runs a plaza-wide pass that buckets every
 *   mesh by material, merges each bucket into one mesh parented to the plaza, and removes the
 *   originals - unless the node is in `skipStatic`. A curtain built normally is merged into the
 *   static velvet batch and can never move again: the halves were left holding one empty group, and
 *   the drape stayed shut at every moment of the score. The halves must be listed in skipStatic, and
 *   the assertions below check the built world, not a direct build, because a direct build does not
 *   run that pass and looks perfectly healthy.
 *
 *   REDUCED MOTION MUST STILL SHOW THE PERFORMANCE. `update` applies the curtain before its
 *   `if(!motion)return` gate. Driving it only inside the animated branch would leave a visitor who has
 *   turned motion off staring at a closed curtain for the entire visit, with the stage never revealed.
 *   With motion off the drape is held fully open: the show is visible, nothing moves.
 *
 *   `update` RETURNS EARLY WHILE THE WORLD IS INVISIBLE, so a build must be made visible before it is
 *   driven or nothing is applied at all.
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

/** Seconds at which the named cue falls, derived from the table rather than restated. */
const cueSeconds = (act) => {
  const cue = OPERA_CUES.find(c => c.act === act);
  assert.ok(cue, `the score has no '${act}' cue`);
  return cue.bar * BAR_SECONDS;
};
const RAISE_AT = cueSeconds('raise'), OPEN_AT = RAISE_AT + RAISE_BARS * BAR_SECONDS;
const LOWER_AT = cueSeconds('lower'), CLOSED_AT = LOWER_AT + LOWER_BARS * BAR_SECONDS;

test('the performance timeline is written in bars and derived from the tempo, so it can be re-timed', () => {
  // Every duration in the score comes from the tempo and the bar count. Nothing restates a number of
  // seconds, so re-timing the show for a different track means editing the tempo and the cue bars.
  assert.equal(BEAT_SECONDS, 60 / OPERA_BPM);
  assert.equal(BAR_SECONDS, BEAT_SECONDS * BEATS_PER_BAR);
  assert.equal(SCORE_SECONDS, SCORE_BARS * BAR_SECONDS);
  assert.ok(SCORE_SECONDS > 0 && Number.isFinite(SCORE_SECONDS));
  for (let i = 1; i < OPERA_CUES.length; i++) {
    assert.ok(OPERA_CUES[i].bar > OPERA_CUES[i - 1].bar,
      `the '${OPERA_CUES[i].act}' cue at bar ${OPERA_CUES[i].bar} is not after '${OPERA_CUES[i - 1].act}'`);
    assert.ok(typeof OPERA_CUES[i].name === 'string' && OPERA_CUES[i].name.length > 0,
      `the '${OPERA_CUES[i].act}' cue has no caption a tour interface could show`);
  }
  // The performers phrase against musical time, not raw seconds, so a tempo change moves them too.
  const at = operaScoreAt(BAR_SECONDS);
  assert.equal(at.beat, BEATS_PER_BAR, 'one bar must be exactly BEATS_PER_BAR beats');
  assert.equal(at.barBeat, 0, 'the top of a bar is beat zero');
  assert.equal(scoreCycleSeconds(SCORE_SECONDS * 3 + OPEN_AT), OPEN_AT, 'the show loops on its cycle');
  assert.equal(curtainOpenness(-5), curtainOpenness(SCORE_SECONDS - 5), 'negative time wraps like the cycle');
  assert.equal(curtainOpenness(NaN), 0, 'non-finite time must not produce a non-finite curtain');
});

test('no recording is bundled, and the show reads correctly without one', () => {
  // The song may change and no licensed recording has been cleared, so the app must ship none. This
  // fails loudly if a track URL or file is ever wired in without the timing being revisited.
  assert.equal(OPERA_SCORE_TRACK, null,
    'a recording was wired into the score; it must be cleared for use first, and the cue bars re-aligned to it');
  // And the cues are visual and rhythmic, so the performance still reads with the track absent: every
  // moment of the cycle has a well-defined curtain value and a cue, with no audio-only state.
  for (let i = 0; i <= 500; i++) {
    const seconds = (i / 500) * SCORE_SECONDS;
    const at = operaScoreAt(seconds);
    assert.ok(Number.isFinite(at.curtain) && at.curtain >= 0 && at.curtain <= 1, `curtain out of range at t=${seconds}`);
    assert.ok(typeof at.cueName === 'string' && at.cueName.length > 0, `no cue caption at t=${seconds}`);
  }
});

test('the drape is closed for the overture, parts on cue, and closes again at the end', () => {
  assert.equal(curtainOpenness(0), 0, 'the drape must start closed');
  for (let t = 0; t < RAISE_AT; t += 0.25) {
    assert.equal(curtainOpenness(t), 0, `the drape is already parting at t=${t}, before the raise cue`);
  }
  let previous = 0;
  for (let t = RAISE_AT; t <= OPEN_AT; t += 0.05) {
    const open = curtainOpenness(t);
    assert.ok(open >= previous - 1e-12, `the drape jitters shut again at t=${t.toFixed(2)} while it is meant to be rising`);
    previous = open;
  }
  assert.equal(curtainOpenness(OPEN_AT), 1, 'the drape must be fully open once the raise is complete');
  // Strictly below the fall cue: at LOWER_AT itself the drape has begun to drop, so `revealed` is
  // correctly false from that instant and the curtain value starts coming off 1.
  for (let t = OPEN_AT; t < LOWER_AT; t += 0.25) {
    assert.equal(curtainOpenness(t), 1, `the drape drifts shut mid-performance at t=${t}`);
    assert.equal(operaScoreAt(t).revealed, true, `the performance is not reported as revealed at t=${t}`);
  }
  previous = 1;
  for (let t = LOWER_AT; t <= CLOSED_AT; t += 0.05) {
    const open = curtainOpenness(t);
    assert.ok(open <= previous + 1e-12, `the drape re-opens at t=${t.toFixed(2)} while it is meant to be falling`);
    previous = open;
  }
  assert.equal(curtainOpenness(CLOSED_AT), 0, 'the drape must be shut once the fall is complete');
  // The rise must be slow enough to read as a reveal and not a snap. Two bars at 96 bpm is five seconds.
  assert.ok((OPEN_AT - RAISE_AT) >= 2.5,
    `the drape parts in ${(OPEN_AT - RAISE_AT).toFixed(2)} s, too fast to read as a reveal`);
  assert.ok(curtainOpenness(RAISE_AT + (OPEN_AT - RAISE_AT) / 2) > 0.1, 'the reveal is not back-loaded into a snap');
});

test('the built drape survives the world static merge, hides the stage shut and clears it open', async () => {
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const scene = new T.Scene();
  const world = createWorldOfTheDead(scene, createPalette());
  const halves = [];
  scene.traverse(o => {if (/grand drape · (west|east) half/.test(o.name)) halves.push(o);});
  assert.equal(halves.length, 2, 'the opera must hang one drape half on each side of the proscenium');

  // This is the trap: the halves must still hold their own geometry after the plaza-wide static merge.
  // Merged into the static velvet batch they become immovable and the curtain never opens, while a
  // direct build of afterlife-theatre.ts - which does not run that pass - looks perfectly healthy.
  for (const half of halves) {
    let meshes = 0;
    half.traverse(o => {if (o.isMesh) meshes++;});
    assert.ok(meshes >= 1,
      `'${half.name}' holds no mesh in the built world - the plaza-wide static merge has absorbed the `
      + 'drape, so it can never be parted. Add it to skipStatic in world-of-the-dead.ts.');
  }

  world.setVisible(true);   // update() returns early while the world is invisible
  const seat = new T.Vector3(56.2, 83.35, -119.4);
  const boxOf = (list) => {
    const box = new T.Box3();
    list.forEach(o => box.expandByObject(o));
    return box;
  };
  // The eighth argument is escortProgress. These three drives below measure the AMBIENT score, so they
  // pass 0: a visitor still walking in, for whom the drape follows the cycle alone. Passing 1 - which is
  // what this helper used to do - now anchors the reveal to arrival and would floor the drape open
  // regardless of where the cycle is, quietly turning every ambient assertion here into a tautology.
  const drive = (seconds, motion = true, escortProgress = 0) => {
    world.update(seconds, motion, 1, 1, 0, 1, seat.clone(), escortProgress);
    scene.updateMatrixWorld(true);
  };

  // Reduced motion FIRST, against the drape's closed build state. `openCurtain(0)` runs at build, so a
  // visitor who has animation disabled from the start is the case that matters: if the curtain were
  // driven only inside the animated branch of update(), they would stare at a closed drape for the
  // whole visit and never see the performance at all. Checking this after a motion-enabled drive would
  // pass on the state that drive left behind and catch nothing.
  drive(RAISE_AT - 2, false);
  for (const half of halves) {
    assert.ok(half.scale.x < 0.5,
      'with motion disabled the drape is left closed, so a visitor who turned animation off never sees '
      + `the performance at all (scale.x ${half.scale.x.toFixed(2)})`);
  }

  // Shut, during the overture: the two halves must between them cover the whole proscenium opening.
  drive(RAISE_AT - 2);
  const shut = boxOf(halves);
  assert.ok(shut.min.x <= 51.4 && shut.max.x >= 64.6,
    `a shut drape spans world x ${shut.min.x.toFixed(2)}..${shut.max.x.toFixed(2)} and does not cover the `
    + '13.5 m proscenium, so the stage shows through while it is meant to be closed');
  assert.ok(shut.min.y < 83.0 && shut.max.y > 87.5,
    `a shut drape spans y ${shut.min.y.toFixed(2)}..${shut.max.y.toFixed(2)} and does not reach from the `
    + 'stage floor to the valance');
  const shutHalves = halves.map(h => boxOf([h]));
  assert.ok(shutHalves[0].max.x >= 57.9 && shutHalves[1].min.x <= 58.1,
    'the two halves do not meet at the centre of the arch, so the drape is not actually closed');

  // Parted, mid-performance: the gap between the gathered halves must clear the stage.
  drive(OPEN_AT + 1);
  const openHalves = halves.map(h => boxOf([h]));
  const clear = openHalves[1].min.x - openHalves[0].max.x;
  assert.ok(clear >= 12,
    `a parted drape leaves only ${clear.toFixed(2)} m of the proscenium clear; the performers stand `
    + 'across 14 m, so the reveal would be framed by velvet');
  // Gathering must compress the pleats toward the wings, not merely slide a rigid panel sideways.
  for (const half of halves) {
    assert.ok(half.scale.x < 0.5,
      `'${half.name}' is at scale.x ${half.scale.x.toFixed(2)} while open - the pleats are sliding aside `
      + 'as one rigid sheet instead of gathering');
  }
  // It must not become a collider. The drape hangs across the proscenium at world z=-130.42, and
  // registering it with the movement rules would wall the stage off from the performers and from the
  // visitor's carried camera, which both cross that line.
  // AFTERLIFE_STATIC_SOLIDS entries are [x0,x1,z0,z1] in world coordinates, mirroring the runtime's
  // theatre solids. The drape hangs on the proscenium line at world z=-130.42, which is only 0.3 m in
  // front of the stage solid's own forward edge (-136.3..-130.1), so a z-band test alone picks the
  // stage up and reports it as the drape. What separates them is depth: the stage is 6.2 m deep and
  // the drape is a 0.4 m hanging sheet, so a drape collider is a THIN box straddling that line.
  const DRAPE_Z = -130.42;
  const isDrapeCollider = ([x0, x1, z0, z1]) =>
    z0 < DRAPE_Z && z1 > DRAPE_Z && (z1 - z0) < 1.5 && x0 < 57 && x1 > 59;
  // Self-test the predicate first, because a filter that can never match asserts nothing at all: an
  // earlier version of this check read `.z0` off entries that are arrays, matched nothing, and passed.
  assert.ok(isDrapeCollider([51.05, 64.95, -130.62, -130.22]),
    'the drape-collider predicate does not recognise a drape-shaped box, so the check below is vacuous');
  assert.ok(!isDrapeCollider([50.7, 65.3, -136.3, -130.1]),
    'the drape-collider predicate mistakes the pre-existing stage solid for the drape');
  const drapeBand = AFTERLIFE_STATIC_SOLIDS.filter(isDrapeCollider);
  assert.deepEqual(drapeBand, [],
    `the drape was registered as a collider across the proscenium: ${JSON.stringify(drapeBand)}`);

});

test('a guided tour cannot land at the reserved seat facing a closed drape, or watch the cycle loop past it', async () => {
  // Issue #30: "ensure the show cannot loop with the curtain closed when a guided tour arrives".
  //
  // The score is keyed to world time, so a tour that places the visitor in the seat at an arbitrary
  // moment can arrive inside the overture or during the fall, and the reserved-seat view is then a shut
  // or shutting stage. The drape is now floored open from arrival. This drives the BUILT world rather
  // than the pure functions, because the failure it guards against is a wiring failure: the floor can
  // exist in opera-score.mjs and still never part the velvet if update() does not apply it, and the
  // plaza-wide static merge can silently take the halves away again.
  const {createPalette} = await import(await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname));
  const {createWorldOfTheDead} = await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts', import.meta.url).pathname));
  const {arrivalCurtain, SHOW_LEAD_IN, RAISE_BARS, LOWER_BARS, BAR_SECONDS, SCORE_SECONDS, curtainOpenness, OPERA_CUES} =
    await import('../src/world/opera-score.mjs');
  const scene = new T.Scene();
  const world = createWorldOfTheDead(scene, createPalette());
  const halves = [];
  scene.traverse(o => {if (/grand drape · (west|east) half/.test(o.name)) halves.push(o);});
  assert.equal(halves.length, 2, 'the opera must hang one drape half on each side of the proscenium');
  world.setVisible(true);
  const seat = new T.Vector3(56.2, 83.35, -119.4);
  const drive = (seconds, escortProgress, motion = true) => {
    world.update(seconds, motion, 1, 1, 0, 1, seat.clone(), escortProgress);
    scene.updateMatrixWorld(true);
  };
  /** Metres of proscenium clear between the gathered halves, measured on the built geometry. */
  const box = (list) => {const b = new T.Box3(); list.forEach(o => b.expandByObject(o)); return b;};
  const clear = () => {const [w, e] = halves.map(h => box([h])); return e.min.x - w.max.x;};

  // Metres of arch a fully parted drape clears, measured here rather than restated from the build.
  drive(20, 0);
  const OPEN_ARCH = clear();
  assert.ok(OPEN_ARCH > 12, `a parted drape clears only ${OPEN_ARCH.toFixed(2)} m of the 14 m arch`);
  // Gathered clearance is linear in the score's openness, so every check below can be stated as an
  // exact expected width instead of a loose bound. Tolerance is 1 cm of arch.
  const EPS = 0.01;
  const assertOpenness = (seconds, escortProgress, label, expected) => {
    drive(seconds, escortProgress);
    const got = clear();
    assert.ok(Math.abs(got - expected * OPEN_ARCH) <= EPS,
      `${label}: at t=${seconds.toFixed(2)} the built drape clears ${got.toFixed(3)} m where openness `
      + `${expected.toFixed(4)} is ${(expected * OPEN_ARCH).toFixed(3)} m of the ${OPEN_ARCH.toFixed(3)} m arch`);
    return got;
  };

  // Arrive at the two worst moments the ambient cycle offers: just before the raise cue, with the drape
  // shut and the score about to spend five seconds parting it anyway; and mid-fall, with the drape on
  // its way DOWN in front of a visitor being seated.
  const cueAt = (act) => OPERA_CUES.find(c => c.act === act).bar * BAR_SECONDS;
  const raiseAt = cueAt('raise'), lowerAt = cueAt('lower');
  for (const arrival of [raiseAt - 2, lowerAt + BAR_SECONDS]) {
    const where = arrival === raiseAt - 2 ? 'just before the raise' : 'mid-fall';

    // Before arrival the visitor is still walking, so the ambient cycle is what they see: the built
    // drape must still track the score's own openness exactly, unfloored.
    assertOpenness(arrival - 1, 0, `before arrival (${where})`, curtainOpenness(arrival - 1));

    // The tour seats them. For one bar the house settles, then the drape gathers - and it must follow the
    // arrival floor, measured in metres of clear arch, at every step of the way.
    const floorAt = (elapsed) => Math.max(curtainOpenness(arrival + elapsed), arrivalCurtain(arrival + elapsed, arrival));
    for (const elapsed of [0, 0.5, 1, SHOW_LEAD_IN, SHOW_LEAD_IN + 0.5,
      SHOW_LEAD_IN + RAISE_BARS * BAR_SECONDS / 2, SHOW_LEAD_IN + RAISE_BARS * BAR_SECONDS]) {
      assertOpenness(arrival + elapsed, 1, `after arrival (${where}) +${elapsed.toFixed(1)} s`, floorAt(elapsed));
    }
    assert.equal(arrivalCurtain(arrival + SHOW_LEAD_IN + RAISE_BARS * BAR_SECONDS, arrival), 1,
      'the arrival floor does not reach fully open by the end of the raise');

    // And it must hold. Walk the visitor through the ambient fall and across three whole cycles: if the
    // floor were tied to the cycle instead of to arrival, the drape would drop on somebody still
    // watching and the show would loop shut in front of them.
    const partedAt = arrival + SHOW_LEAD_IN + RAISE_BARS * BAR_SECONDS;
    let worst = Infinity, worstAt = 0;
    for (let t = partedAt; t <= arrival + SCORE_SECONDS * 3; t += 0.25) {
      drive(t, 1);
      const c = clear();
      if (c < worst) {worst = c; worstAt = t;}
    }
    assert.ok(worst >= OPEN_ARCH - EPS,
      `the drape drops to ${worst.toFixed(2)} m of the ${OPEN_ARCH.toFixed(2)} m arch `
      + `${((worstAt - arrival) / SCORE_SECONDS).toFixed(2)} cycles after the visitor arrived - the show has `
      + 'looped shut on somebody still watching');
    // The ambient cycle itself is untouched, so a visitor walking the street still sees it close and
    // reopen. Only the arrived visitor's view is floored.
    assert.ok(curtainOpenness(lowerAt + (LOWER_BARS + 1) * BAR_SECONDS) === 0,
      'the ambient score no longer closes the drape after its fall');

    // Leaving releases the anchor: free exploration resumes the ambient cycle rather than a permanently
    // open drape that can never be seen closed again. Drive this one bar after the fall has finished,
    // not mid-fall, where the drape is half open and a released floor would look like a held one.
    assertOpenness(lowerAt + (LOWER_BARS + 1) * BAR_SECONDS, 0, 'after the visitor leaves', 0);
  }

  // A guided tour's clock can jump backwards when it is re-entered. Stranding the anchor in the future
  // would make every elapsed value negative and hold the drape shut for the rest of the visit, so a
  // backwards step must re-anchor instead of freezing.
  //
  // The times matter here. Ambient openness alone is 1.0 for most of the cycle, so a naive backwards
  // jump proves nothing: the drape is open either way and the assertion passes on a defect that is
  // still live. The re-arrival is placed in the cycle's shut tail instead - t=95, where ambient is 0
  // and stays 0 at t=103 (cycle position 3 s) - so the ONLY thing that can open the drape at the end of
  // this block is a floor anchored at 95 rather than at the stranded 500.
  drive(500, 1);                      // establishes an anchor far in the tour's future
  assert.equal(curtainOpenness(95), 0, 't=95 is no longer inside the cycle\'s shut tail');
  assert.equal(curtainOpenness(103), 0, 't=103 is no longer inside the cycle\'s shut tail');
  drive(95, 1);                       // the tour is re-entered and its clock jumps back
  assert.equal(clear(), 0, 'the re-anchored floor opens the drape with no lead-in at all');
  drive(95 + SHOW_LEAD_IN + RAISE_BARS * BAR_SECONDS + 0.5, 1);
  assert.ok(clear() >= OPEN_ARCH - EPS,
    `a backwards jump in the tour clock strands the anchor at t=500, every elapsed value goes negative, `
    + `and the drape is left ${clear().toFixed(2)} m open where ambient is shut and the floor should be full`);

  // Reduced motion still shows the completed reveal to an arrived visitor, as it always did.
  drive(300, 1, false);
  assert.ok(clear() >= OPEN_ARCH - EPS,
    'with motion disabled an arrived visitor does not see the revealed stage');
});
