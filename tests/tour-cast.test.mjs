import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stops, journeyPose, chapterAt, adjacentStop} from '../src/world/journey.mjs';
import {
  CAST, CAST_NAMES, TOUR_CAST, MANUAL_STOP_IDS,
  castForStop, isManualStop, nextStopId, firstStopId, lastStopId, canContinue, walkTour,
} from '../src/world/cast.mjs';

const EXPECTED_IDS = [
  'threshold','street','home','music-salon','hearth-parlor','family','playroom','west-study',
  'overlook','celebration','plazuela','plaza','crossing','market','artisan-courtyard','workshop',
  'kitchen','preparation','avenue','cemetery','tomb','tombs','graves','garden',
];

// TOUR_BRIEF.md section 5c manual list: #1, #2, #6, #7, #10, #11, #13, #17, #20, #24.
const EXPECTED_MANUAL = [
  'threshold','street','family','playroom','celebration','plazuela','crossing','kitchen','cemetery','garden',
];

const SURNAMES = ['Ramy','Rami','Wessam','Hazem','Hani','Tamer','Kadry','Mokhless'];
// First names only: surnames must never appear. Mokhless is a first name here,
// so it is allowed as a speaker but must not be treated as a surname.
const FORBIDDEN_SURNAMES = ['Ramy','Rami','Wessam','Hazem','Hani','Tamer','Kadry'];
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

test('tour has 24 stops in journey order and cast covers every stop', () => {
  assert.equal(stops.length, 24);
  assert.deepEqual(stops.map(s => s.id), EXPECTED_IDS);
  assert.equal(TOUR_CAST.length, 24);
  assert.deepEqual(TOUR_CAST.map(c => c.stopId), EXPECTED_IDS);
  assert.deepEqual(TOUR_CAST.map(c => c.stopNumber), Array.from({length: 24}, (_, i) => i + 1));
  for (const stop of stops) {
    assert.ok(castForStop(stop.id), `cast exists for ${stop.id}`);
  }
});

test('every stop has a speaker, a role, the tourist and a short English line', () => {
  for (const entry of TOUR_CAST) {
    assert.ok(entry.speaker && entry.speaker.trim(), `${entry.stopId} has a speaker`);
    assert.ok(entry.speakerRole && entry.speakerRole.trim(), `${entry.stopId} has a speaker role`);
    assert.equal(entry.tourist, 'Ahmad', `${entry.stopId} tourist is Ahmad`);
    assert.ok(entry.line && entry.line.trim().length >= 20, `${entry.stopId} line is present`);
    assert.ok(entry.line.length <= 220, `${entry.stopId} line is short`);
    assert.ok(!ARABIC.test(entry.line), `${entry.stopId} line has no Arabic`);
    assert.ok(!ARABIC.test(entry.speaker), `${entry.stopId} speaker has no Arabic`);
  }
  for (const stop of stops) {
    assert.ok(stop.speaker && stop.speaker.trim(), `journey stop ${stop.id} has speaker`);
    assert.ok(stop.line && stop.line.trim(), `journey stop ${stop.id} has line`);
    assert.equal(stop.tourist, 'Ahmad', `journey stop ${stop.id} tourist is Ahmad`);
  }
});

test('manual flag matches TOUR_BRIEF section 5c list exactly', () => {
  assert.deepEqual([...MANUAL_STOP_IDS].sort(), [...EXPECTED_MANUAL].sort());
  for (const id of EXPECTED_IDS) {
    const expected = EXPECTED_MANUAL.includes(id);
    assert.equal(isManualStop(id), expected, `isManualStop(${id})`);
    assert.equal(castForStop(id).manual, expected, `cast manual for ${id}`);
    const stop = stops.find(s => s.id === id);
    assert.equal(stop.manual, expected, `journey manual for ${id}`);
  }
  // Manual stops use listen-then-Continue; the final stop uses Finish Tour.
  for (const id of EXPECTED_MANUAL) {
    const entry = castForStop(id);
    if (id === 'garden') assert.equal(entry.continueAfter, 'finish-tour');
    else assert.equal(entry.continueAfter, 'listen-or-12s', `${id} continue rule`);
  }
});

test('cast roles match TOUR_BRIEF section 5b', () => {
  assert.equal(castForStop('street').speaker, 'Mokhless', 'Mokhless presents the brochure at stop 2');
  assert.equal(castForStop('plazuela').speaker, 'Sara', 'Sara is the French reporter at stop 11');
  assert.equal(castForStop('market').speaker, 'Sara', 'Sara is the German reporter at stop 14');
  assert.equal(castForStop('family').speaker, 'Maya', 'Maya at the family table ofrenda');
  assert.equal(castForStop('preparation').speaker, 'Maya', 'Maya decorates the home');
  assert.equal(castForStop('tombs').speaker, 'Maya', 'Maya at the side altars');
  assert.equal(castForStop('cemetery').speaker, 'Omar', 'Omar is the skeleton expert at the cemetery');
  assert.equal(castForStop('tomb').speaker, 'Malek', 'Malek guides the world of the dead');
  assert.equal(castForStop('graves').speaker, 'Malek', 'Malek guides among the memories');
  assert.equal(castForStop('west-study').speaker, 'Karim', 'Karim is the maths developer');
  assert.equal(castForStop('west-study').gate, 'maths', 'maths stop is a gate');
  assert.equal(CAST.ahmad.role, 'tourist');
  assert.equal(CAST.mokhless.role, 'tour guide');
  assert.equal(CAST.sara.role, 'reporter (French/German)');
  assert.equal(CAST.maya.role, 'decor, ofrendas and altars');
  assert.equal(CAST.omar.role, 'skeleton and chemistry expert');
  assert.equal(CAST.malek.role, 'guide of the world of the dead');
  assert.equal(CAST.karim.role, 'maths game developer');
  assert.deepEqual([...CAST_NAMES].sort(), ['Ahmad','Karim','Malek','Maya','Mokhless','Omar','Sara']);
});

test('ICT stop has no cast member', () => {
  const ict = castForStop('playroom');
  assert.equal(ict.speaker, 'Kids');
  assert.ok(!CAST_NAMES.includes(ict.speaker), 'ICT speaker is not a cast name');
  assert.ok(!CAST_NAMES.includes(castForStop('garden').speaker), 'English presenter is generic until assigned');
});

test('tour never dead-ends: every stop can continue and the chain reaches the end', () => {
  assert.equal(firstStopId(), 'threshold');
  assert.equal(lastStopId(), 'garden');
  // Chain covers all 24 stops with no cycle and no gap.
  const visited = walkTour();
  assert.ok(visited, 'walkTour completes');
  assert.deepEqual(visited, EXPECTED_IDS);
  // Each stop has at least one allowed way out.
  for (const id of EXPECTED_IDS) {
    const entry = castForStop(id);
    if (entry.finish) {
      assert.ok(canContinue(id, {finishTour: true}), `${id} finish works`);
      assert.ok(canContinue(id, {videoFailed: true}), `${id} finish works if video fails`);
    } else if (entry.gate === 'maths') {
      assert.ok(canContinue(id, {playedToFinish: true}), `${id} play unlocks`);
      assert.ok(canContinue(id, {assist: true}), `${id} assist unlocks`);
      assert.ok(canContinue(id, {loadFailed: true}), `${id} load failure unlocks`);
      assert.ok(!canContinue(id, {}), `${id} is blocked until play or assist`);
    } else if (entry.manual) {
      assert.ok(canContinue(id, {listened: true}), `${id} listen unlocks`);
      assert.ok(canContinue(id, {timedOut: true}), `${id} 12s timeout unlocks`);
      assert.ok(canContinue(id, {audioFailed: true}), `${id} audio failure never blocks`);
      assert.ok(!canContinue(id, {}), `${id} never auto-advances`);
    } else {
      assert.ok(canContinue(id, {}), `${id} continue is immediate`);
    }
  }
  // Next-chain is linear and ends at the final stop.
  for (let i = 0; i < EXPECTED_IDS.length - 1; i++) {
    assert.equal(nextStopId(EXPECTED_IDS[i]), EXPECTED_IDS[i + 1]);
  }
  assert.equal(nextStopId('garden'), null);
  assert.equal(nextStopId('no-such-stop'), null);
  assert.equal(canContinue('no-such-stop', {listened: true}), false);
});

test('no Arabic and no surnames in cast data or journey wiring', async () => {
  const castSrc = await readFile(new URL('../src/world/cast.mjs', import.meta.url), 'utf8');
  const journeySrc = await readFile(new URL('../src/world/journey.mjs', import.meta.url), 'utf8');
  for (const src of [castSrc, journeySrc]) {
    assert.ok(!ARABIC.test(src), 'no Arabic characters');
    for (const surname of FORBIDDEN_SURNAMES) {
      assert.ok(!src.includes(surname), `no surname ${surname}`);
    }
  }
  // Surnames list sanity: the forbidden set is first-name-safe.
  assert.ok(!FORBIDDEN_SURNAMES.includes('Mokhless'));
  assert.ok(SURNAMES.length > 0);
});

test('visual world is unchanged: stop geometry, frames and pose still work', () => {
  // Spot-check original stop geometry from arena-api/coord journey.mjs.
  const byId = new Map(stops.map(s => [s.id, s]));
  assert.equal(byId.get('threshold').progress, 0);
  assert.equal(byId.get('threshold').start, 0);
  assert.equal(byId.get('street').name, 'Calle de las Flores');
  assert.equal(byId.get('garden').progress, 1);
  assert.ok(Math.abs(byId.get('garden').start - 0.9991) < 0.001, 'garden start near 0.9991');
  for (const stop of stops) {
    assert.ok(Number.isFinite(stop.progress), `${stop.id} progress finite`);
    assert.ok(Number.isFinite(stop.start), `${stop.id} start finite`);
  }
  const pose = journeyPose(0);
  assert.deepEqual(pose.position, [0, 2.65, 7.9]);
  assert.equal(pose.fov, 43);
  assert.equal(chapterAt(0).id, 'threshold');
  assert.equal(adjacentStop(0, 1).id, 'street');
});
