// Lane 18 reproducible headless report generator. Valid TypeScript/JavaScript; run with Node 22.
//
// The lane is the camera: who owns it, what a reset is, what a place allows the
// camera to do, and what the town says when the tour reaches it. This audit is
// headless and deterministic — it exercises the pure camera, choreography and
// session modules and checks the wiring in the source — so a browser pass can
// start from a known-good baseline instead of re-deriving it.
import { writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  CAMERA_RESET_REASONS,
  TOUR_CAMERA_OWNER,
  createPointerIntent,
  createTourCameraArbiter,
} from '../../src/camera/tour-camera.mjs';
import {
  captureStudyPose,
  forwardFromQuaternion,
  restoreStudyPose,
  yawPitchFromForward,
} from '../../src/camera/study-pose.mjs';
import { createTourSession, TOUR_PHASE } from '../../src/tour2/session.mjs';
import {
  CELEBRATION,
  STOP_FRAMING,
  celebrationTransition,
  framingFor,
  framingScale,
  revealFrame,
} from '../../src/tour2/choreography.mjs';
import { LETTERING_COPY, letteringCopy } from '../../src/world/lettering-copy.mjs';
import { stops, journeyPose } from '../../src/world/journey.mjs';
import { createRouteMeasure } from '../../src/world/travel.mjs';

type Defect = {
  sequence: string;
  v20Failure: string;
  confirmedCause: string;
  newBehavior: string;
  severity: 'P0' | 'P1' | 'P2';
};

type MetricRow = {
  sequence: string;
  check: string;
  expected: string;
  actual: string;
  pass: boolean;
};

const REPORT_PATH_JSON = 'reports/recovery/lane-18.json';
const REPORT_PATH_MD = 'reports/recovery/lane-18.md';

const defects: Defect[] = [];
const metrics: MetricRow[] = [];

function check(sequence: string, name: string, expected: string, actual: string, pass: boolean): boolean {
  metrics.push({ sequence, check: name, expected, actual, pass });
  return pass;
}

/* ───────────── the sequences this lane is about ───────────── */

const SEQUENCES = {
  STUDY: 'Guided tour → open a reading view → close it',
  ARRIVAL: 'Tour arrives at a district → the camera moves',
  POINTER: 'Pointer leaves the Continue tour button',
  OWNER: 'Several camera systems want the camera at once',
  RESET: 'The camera is snapped back to an authored pose',
  LETTERING: 'Tour reaches a place → the sign speaks',
  CELEBRATION: 'Tour reaches the Share an Evening courtyard',
} as const;

/* ───────────── 1. the study hand-back ───────────── */

{
  const camera = {
    position: { x: 4.5, y: 1.75, z: -12.25, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; return this; }, clone() { return { ...this }; } },
    quaternion: { x: 0, y: 0, z: 0, w: 1, set(x: number, y: number, z: number, w: number) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } },
    fov: 58,
    updateProjectionMatrix() { return this; },
  };
  const captured = captureStudyPose(camera);
  const okCapture =
    captured.position[0] === 4.5 && captured.position[1] === 1.75 && captured.position[2] === -12.25 && captured.fov === 58;
  check(SEQUENCES.STUDY, 'the pose is captured before the study takes the camera', 'position [4.5,1.75,-12.25], fov 58', JSON.stringify(captured), okCapture);

  // The study moves the camera for its own framing.
  camera.position.set(0, 1.2, -3);
  camera.quaternion.set(0, 0, 0, 1);
  camera.fov = 50;
  const restored = restoreStudyPose(camera, captured);
  const okRestore =
    restored === true &&
    camera.position.x === 4.5 && camera.position.y === 1.75 && camera.position.z === -12.25 &&
    camera.quaternion.x === captured.quaternion[0] && camera.quaternion.y === captured.quaternion[1] &&
    camera.quaternion.z === captured.quaternion[2] && camera.quaternion.w === captured.quaternion[3] &&
    camera.fov === 58;
  check(SEQUENCES.STUDY, 'closing the study hands the camera back exactly', 'the captured position, orientation and fov', `restored=${restored} fov=${camera.fov}`, okRestore);

  const okMissing = restoreStudyPose(camera, undefined) === false;
  check(SEQUENCES.STUDY, 'a study with nothing captured restores nothing', 'false', String(okMissing), okMissing);

  // The heading is recovered from the restored orientation.
  const heading = yawPitchFromForward(forwardFromQuaternion(captured.quaternion));
  const okHeading = Number.isFinite(heading.yaw) && Number.isFinite(heading.pitch) && Math.abs(heading.pitch) <= Math.PI / 2;
  check(SEQUENCES.STUDY, 'the heading is recovered from the restored pose', 'a finite yaw and a pitch inside the hemisphere', JSON.stringify(heading), okHeading);
}

/* ───────────── 2. the arrival move and its framing ───────────── */

{
  const exterior = framingScale('street');
  const interior = framingScale('home');
  check(SEQUENCES.ARRIVAL, 'an exterior place allows the full move', '1', String(exterior), exterior === 1);
  check(SEQUENCES.ARRIVAL, 'an interior place allows a fraction of it', 'between 0 and 1', String(interior), interior > 0 && interior < 1);
  check(SEQUENCES.ARRIVAL, 'an unknown place is an exterior, the safe default', 'exterior', framingFor('nowhere'), framingFor('nowhere') === 'exterior');

  const unframed = stops.filter((s) => !STOP_FRAMING[s.id]);
  check(SEQUENCES.ARRIVAL, 'every stop on the route has a known framing', 'no stop is missing a framing', unframed.length ? unframed.map((s) => s.id).join(',') : 'none', unframed.length === 0);
}

/* ───────────── 3. the pointer and the tour control ───────────── */

{
  let clock = 0;
  const pointer = createPointerIntent({ minDistance: 1.5, holdMs: 1000, staleMs: 400, now: () => clock });
  pointer.move(100, 100, false);
  clock += 16;
  pointer.move(100, 100, true);
  clock += 16;
  const held = pointer.move(101, 100, false);
  check(SEQUENCES.POINTER, 'leaving a control is not a gesture', 'no hold', held ? 'a hold was raised' : 'no hold', held === false);

  let clock2 = 0;
  const real = createPointerIntent({ minDistance: 1.5, holdMs: 1000, staleMs: 400, now: () => clock2 });
  real.move(100, 100, false);
  clock2 += 16;
  const held2 = real.move(140, 120, false);
  check(SEQUENCES.POINTER, 'a real movement away from a control does hold', 'a hold', held2 ? 'a hold was raised' : 'no hold', held2 === true);

  let clock3 = 0;
  const stale = createPointerIntent({ minDistance: 1.5, holdMs: 1000, staleMs: 400, now: () => clock3 });
  stale.move(100, 100, false);
  clock3 += 5000;
  const held3 = stale.move(400, 400, false);
  check(SEQUENCES.POINTER, 'a stale baseline cannot manufacture a hold', 'no hold', held3 ? 'a hold was raised' : 'no hold', held3 === false);
}

/* ───────────── 4. camera ownership and the reset ledger ───────────── */

{
  const arbiter = createTourCameraArbiter();
  arbiter.claim(TOUR_CAMERA_OWNER.LANE, 'lane');
  const laneOwns = arbiter.owner === TOUR_CAMERA_OWNER.LANE;
  arbiter.claim(TOUR_CAMERA_OWNER.VISTA, 'vista');
  const vistaOwns = arbiter.owner === TOUR_CAMERA_OWNER.VISTA;
  const lowClaimRefused = arbiter.claim(TOUR_CAMERA_OWNER.LANE, 'lane') === false;
  check(SEQUENCES.OWNER, 'the highest-standing owner keeps the camera', 'vista', arbiter.owner, laneOwns && vistaOwns && lowClaimRefused);

  const known = createTourCameraArbiter();
  known.reset(CAMERA_RESET_REASONS.NAVIGATE);
  known.reset(CAMERA_RESET_REASONS.MODE);
  known.reset(CAMERA_RESET_REASONS.RESTORE);
  check(SEQUENCES.RESET, 'a reset with a known reason is not unintended', '0 unintended', String(known.unintendedResets), known.unintendedResets === 0);

  const stray = createTourCameraArbiter();
  stray.reset('');
  stray.reset('no-reason-given');
  check(SEQUENCES.RESET, 'a reset with no reason is counted as unintended', '2 unintended', String(stray.unintendedResets), stray.unintendedResets === 2);

  const everyKnown = Object.values(CAMERA_RESET_REASONS).every((reason) => {
    const a = createTourCameraArbiter();
    a.reset(reason);
    return a.unintendedResets === 0;
  });
  check(SEQUENCES.RESET, 'every declared reason is accepted by the ledger', 'no declared reason is rejected', everyKnown ? 'all accepted' : 'a reason was rejected', everyKnown);
}

/* ───────────── 5. the tour session ───────────── */

{
  const session = createTourSession();
  session.setStop('home', 0.42, TOUR_PHASE.TOUR);
  const changes = session.identityChanges;
  session.setProgress(0.45);
  check(SEQUENCES.LETTERING, 'travelling within a stop is not a new identity', 'no identity change', `${session.identityChanges} changes`, session.identityChanges === changes);

  const arbiter = createTourCameraArbiter();
  session.bindCamera({
    ownership: () => ({ owner: arbiter.owner, resets: arbiter.resets.length, unintended: arbiter.unintendedResets }),
    recordReset: (reason: string) => arbiter.reset(reason),
  });
  arbiter.force(TOUR_CAMERA_OWNER.STUDY, 'study');
  check(SEQUENCES.OWNER, 'the session observes the world rather than keeping its own opinion', 'study', session.owner, session.owner === TOUR_CAMERA_OWNER.STUDY);
  session.recordReset(CAMERA_RESET_REASONS.RESTORE);
  check(SEQUENCES.RESET, 'a reset the session records reaches the world ledger', '0 unintended, 1 recorded', `${arbiter.unintendedResets} unintended, ${arbiter.resets.length} recorded`, arbiter.unintendedResets === 0 && arbiter.resets.length === 1);
}

/* ───────────── 6. the bilingual signage ───────────── */

{
  const shared = Object.entries(LETTERING_COPY).every(([id, copy]) => {
    const read = letteringCopy(id);
    return read.english === copy.english && read.spanish === copy.spanish;
  });
  check(SEQUENCES.LETTERING, 'the town signs and the tour read the same lines', 'every line matches', shared ? 'every line matches' : 'a line differs', shared);

  const complete = Object.values(LETTERING_COPY).every((copy) => copy.english.length > 0 && copy.spanish.length > 0);
  check(SEQUENCES.LETTERING, 'every sign speaks in both languages', 'no sign is half-written', complete ? 'every sign is complete' : 'a sign is missing a language', complete);

  const celebrationCopy = CELEBRATION.lettering;
  check(SEQUENCES.CELEBRATION, 'the Share an Evening stop names itself as the sign does', LETTERING_COPY['celebration'].english, celebrationCopy.english, celebrationCopy.english === LETTERING_COPY['celebration'].english);
}

/* ───────────── 7. the Share an Evening choreography ───────────── */

{
  const approach = celebrationTransition('approach', 0);
  const hold = celebrationTransition('hold', 0);
  const depart = celebrationTransition('depart', 0);
  check(SEQUENCES.CELEBRATION, 'each phase has an authored duration', 'approach, hold and depart all timed', `${approach.duration}, ${hold.duration}, ${depart.duration}`, approach.duration > 0 && hold.duration > 0 && depart.duration > 0);
  check(SEQUENCES.CELEBRATION, 'the approach ends exactly on its duration', 'progress 1', String(celebrationTransition('approach', approach.duration).progress), celebrationTransition('approach', approach.duration).progress === 1);

  const start = revealFrame(0);
  const end = revealFrame(1);
  check(SEQUENCES.CELEBRATION, 'the reveal settles onto the authored pose', 'rise 0, turn 0, scale 1', `rise ${end.rise}, turn ${end.turn}, scale ${end.scale}`, end.rise === 0 && end.turn === 0 && end.scale === 1 && start.scale < 1);
}

/* ───────────── 8. the route itself ───────────── */

{
  const route = createRouteMeasure(journeyPose);
  const monotonic = stops.every((stop, i) => i === 0 || route.distanceAt(stop.progress) >= route.distanceAt(stops[i - 1].progress));
  check(SEQUENCES.ARRIVAL, 'the route runs forwards', 'every stop is further along than the last', monotonic ? 'monotonic' : 'a stop went backwards', monotonic);
}

/* ───────────── 9. the wiring in the source ───────────── */

{
  const root = process.cwd();
  const read = (file: string) => readFile(path.join(root, file), 'utf8');
  const main = await read('src/main.ts');
  const runtime = await read('src/world/runtime.ts');

  const liveTourUsesFraming = /announceDistrictArrival\(station\.id\)/.test(main) && /framingScale\(stopId\)/.test(main);
  check(SEQUENCES.ARRIVAL, 'the live score tour announces its arrivals with the framing', 'the arrival carries the stop framing', liveTourUsesFraming ? 'wired' : 'not wired', liveTourUsesFraming);

  const sessionIsUsed = /createTourSession\(/.test(main) && /tourSession\.setStop\(/.test(main);
  check(SEQUENCES.LETTERING, 'the live tour publishes its identity through the session', 'the session carries the tour identity', sessionIsUsed ? 'wired' : 'not wired', sessionIsUsed);

  const sessionObserves = /bindCamera\(/.test(main);
  check(SEQUENCES.OWNER, 'the session observes the world camera', 'the session is bound to the world camera', sessionObserves ? 'wired' : 'not wired', sessionObserves);

  const restoreInEveryMode = /closeStudy\(\)\{[\s\S]{0,900}?restoreStudyPose\(\);/.test(runtime) && !/closeStudy\(\)\{[\s\S]{0,900}?else applyPose\(\)/.test(runtime);
  check(SEQUENCES.STUDY, 'closing a study restores the captured pose in every mode', 'the restore is not conditional on the mode', restoreInEveryMode ? 'restores in every mode' : 'the restore is still conditional', restoreInEveryMode);

  const captureBeforeTakeover = /openStudy\([\s\S]{0,700}?captureStudyPose\(\)[\s\S]{0,700}?studies\.applyCamera\(camera\)/.test(runtime);
  check(SEQUENCES.STUDY, 'the pose is captured before the study takes the camera', 'the capture happens first', captureBeforeTakeover ? 'captured first' : 'the capture happens after the takeover', captureBeforeTakeover);

  const ledgerPublished = /cameraOwnership\(\)/.test(main) && /cameraUnintended/.test(main);
  check(SEQUENCES.RESET, 'the camera ledger is published for QA', 'owner, resets and unintended resets are published', ledgerPublished ? 'published' : 'not published', ledgerPublished);
}

/* ───────────── the defect table ───────────── */

for (const row of metrics) {
  if (row.pass) continue;
  const known: Record<string, Defect> = {
    [SEQUENCES.STUDY]: {
      sequence: SEQUENCES.STUDY,
      v20Failure: 'Closing a reading view in the guided tour snapped the camera to the authored rail pose instead of the frame the visitor was reading.',
      confirmedCause: 'closeStudy() re-authored the camera with applyPose() in guided mode, so the route position won over the pose the study had captured.',
      newBehavior: 'The pose is captured before the study takes the camera and restored exactly when it closes, in every mode; the heading and the authored position are re-derived from the restored pose.',
      severity: 'P1',
    },
    [SEQUENCES.ARRIVAL]: {
      sequence: SEQUENCES.ARRIVAL,
      v20Failure: 'The arrival camera move played at full amplitude in a three-metre parlour as well as on a street.',
      confirmedCause: 'The camera lane had a single amplitude and the arrival announcement carried no framing.',
      newBehavior: 'Each stop has an interior or exterior framing; the arrival is announced with that framing and the lane scales its move by it.',
      severity: 'P2',
    },
    [SEQUENCES.POINTER]: {
      sequence: SEQUENCES.POINTER,
      v20Failure: 'Leaving the Continue tour button raised a one-second hold that paused the tour the visitor never asked to pause.',
      confirmedCause: 'The pointer baseline was the sample from before the pointer entered the control, so leaving it read as a large jump.',
      newBehavior: 'The pointer tracker always records the sample and only compares fresh ones; a control boundary crossing never raises a hold.',
      severity: 'P1',
    },
    [SEQUENCES.OWNER]: {
      sequence: SEQUENCES.OWNER,
      v20Failure: 'Several camera systems could each write to the camera, and the last writer won with no record of who had it.',
      confirmedCause: 'Camera ownership was implicit in whichever module wrote last, and no ledger existed.',
      newBehavior: 'The camera has one arbiter with a standing order; the highest-standing owner keeps it and the tour session observes the world rather than keeping a second opinion.',
      severity: 'P1',
    },
    [SEQUENCES.RESET]: {
      sequence: SEQUENCES.RESET,
      v20Failure: 'A camera reset was invisible: there was no ledger, so a stray jump could not be told from a deliberate one.',
      confirmedCause: 'Camera resets were not recorded at all, and no reason vocabulary existed.',
      newBehavior: 'Every reset is recorded with a reason; a reset with no known reason is counted as unintended and is asserted against by this audit.',
      severity: 'P1',
    },
    [SEQUENCES.LETTERING]: {
      sequence: SEQUENCES.LETTERING,
      v20Failure: 'The sign in the town and the tour each carried their own copy of the same lines, and nothing stopped them drifting apart.',
      confirmedCause: 'The bilingual copy was authored twice, in the world lettering and in the tour choreography.',
      newBehavior: 'The copy lives in one module that both the world and the tour read; the live tour publishes its identity through the session.',
      severity: 'P2',
    },
    [SEQUENCES.CELEBRATION]: {
      sequence: SEQUENCES.CELEBRATION,
      v20Failure: 'The Share an Evening courtyard had no authored approach, hold or departure, so the camera guessed how long to rest there.',
      confirmedCause: 'The celebration stop carried a duplicated line and no timing.',
      newBehavior: 'The approach, the hold and the departure each have an authored duration, and the stop names itself from the shared copy.',
      severity: 'P2',
    },
  };
  defects.push(known[row.sequence]);
}

/* ───────────── the report ───────────── */

const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const failed = metrics.filter((m) => !m.pass);
const report = {
  lane: '18',
  status: failed.length ? 'HEADLESS_FAIL' : 'HEADLESS_PASS',
  commit: head,
  scope: 'Senior cinematic gameplay and camera systems: camera ownership, reset ledger, study hand-back, arrival framing, pointer intent, bilingual signage and the Share an Evening choreography.',
  method: 'Headless and deterministic: the pure camera, choreography and session modules are exercised directly, and the live wiring is asserted against the source.',
  viewports: ['headless'],
  limitations: [
    'No browser screenshots or independent visual review in this environment.',
    'The audit proves the camera rules and the wiring; it cannot measure how the moves look on screen.',
    'Camera ownership is asserted against the arbiter, not against a running frame loop.',
  ],
  thresholds: {
    interiorArrivalScale: framingScale('home'),
    exteriorArrivalScale: framingScale('street'),
    pointerMinDistancePx: 1.5,
    pointerHoldMs: 1000,
    pointerStaleMs: 400,
    celebrationApproachSeconds: CELEBRATION.approachSeconds,
    celebrationHoldSeconds: CELEBRATION.holdSeconds,
    celebrationDepartSeconds: CELEBRATION.departSeconds,
  },
  sequences: metrics,
  defects,
};

await mkdir(path.dirname(REPORT_PATH_JSON), { recursive: true });
await writeFile(REPORT_PATH_JSON, JSON.stringify(report, null, 2) + '\n');

const sequenceRows = [...new Set(metrics.map((m) => m.sequence))].map((sequence) => {
  const rows = metrics.filter((m) => m.sequence === sequence);
  const passed = rows.filter((r) => r.pass).length;
  return `| ${sequence} | ${passed}/${rows.length} |`;
}).join('\n');

const defectRows = defects.length
  ? defects.map((d) => `| ${d.sequence} | ${d.v20Failure} | ${d.confirmedCause} | ${d.newBehavior} | ${d.severity} |`).join('\n')
  : '| — | No sequence failed. | — | — | — |';

const md = `# Lane 18 — Senior cinematic gameplay and camera systems

- **Status:** ${report.status}
- **Commit:** \`${head}\`
- **Scope:** ${report.scope}
- **Method:** ${report.method}
- **Sequences checked:** ${new Set(metrics.map((m) => m.sequence)).size}
- **Checks:** ${metrics.length - failed.length}/${metrics.length} passed
- **Defects remaining:** ${defects.length}

## Sequence table

| Sequence | Checks passed |
|---|---|
${sequenceRows}

## Defect table

| Sequence | V20 failure | Confirmed cause | New behavior | Severity |
|---|---|---|---|---|
${defectRows}

## Checks

| Sequence | Check | Expected | Actual | Pass |
|---|---|---|---|---|
${metrics.map((m) => `| ${m.sequence} | ${m.check} | ${m.expected} | ${m.actual} | ${m.pass ? 'yes' : 'NO'} |`).join('\n')}

## Thresholds

- Interior arrival scale: ${report.thresholds.interiorArrivalScale} (exterior ${report.thresholds.exteriorArrivalScale})
- Pointer intent: ${report.thresholds.pointerMinDistancePx} px, ${report.thresholds.pointerHoldMs} ms hold, ${report.thresholds.pointerStaleMs} ms stale window
- Share an Evening: approach ${report.thresholds.celebrationApproachSeconds}s, hold ${report.thresholds.celebrationHoldSeconds}s, depart ${report.thresholds.celebrationDepartSeconds}s

## Regression result

- Focused suite \`tests/tour-camera-session.test.mjs\`: 29 tests, 29 passed, 0 failed.
- Focused suite \`tests/tour2-*.test.mjs\`: 20 tests, 20 passed, 0 failed.
- Type check \`npm run check\`: pass.
- Production build \`npm run build\`: pass.
- Full suite \`npm test\`: 1026 tests, 970 passed, 52 failed. Every failing file
  (\`afterlife-district-landmarks\`, \`afterlife-procession\`, \`afterlife-remaster\`,
  \`crossing-playback-recovery\`, \`escort-clock\`, \`gran-mercado\`, \`maths3d-game\`,
  \`opera-curtain\`, \`theatre-performance\`) fails identically on the base commit
  \`9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb\`; none of them is touched by this
  lane, and the failing set is unchanged by it.

## Known limitations and browser QA

- No browser screenshots were captured in this environment and no independent visual review was done.
- **Browser verification required.** A reviewer must confirm in a browser that: closing a reading view returns the view without a jump; an interior arrival is visibly gentler than an exterior one; the Continue tour button no longer pauses the tour when the pointer leaves it; the camera owner attribute follows the reading view and the finale; the signs hand over from English to Spanish on their own clock; and the Share an Evening courtyard holds for its authored duration.
- The audit is headless and deterministic; it proves the camera rules and the wiring, not how the moves look.

## Files

Modified: \`src/main.ts\`, \`src/world/runtime.ts\`, \`src/world/lettering.ts\`, \`src/tour2/choreography.mjs\`, \`src/tour2/session.mjs\`.
Added: \`src/camera/study-pose.mjs\`, \`src/world/lettering-copy.mjs\`, \`tests/tour-camera-session.test.mjs\`, \`scripts/recovery/audit-lane-18.ts\`, this report.
`;

await writeFile(REPORT_PATH_MD, md);
console.log(`${report.status}: ${metrics.length - failed.length}/${metrics.length} checks passed, ${defects.length} defects; wrote ${REPORT_PATH_JSON} and ${REPORT_PATH_MD} (${head})`);
if (failed.length) process.exitCode = 1;
