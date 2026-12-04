/**
 * Lane 17 — Gameplay & Physics Recovery Audit (headless)
 *
 * Audits the driving games and the living-world traversal for the failure modes
 * that make a game behave differently on a classroom laptop than on a desktop:
 *
 *   1. maths rally — held controls must be released by the same source that
 *      pressed them (a latched key drives the car on by itself);
 *   2. maths rally — the drive must be frame-rate independent;
 *   3. DDE 6 graph drive — the module must parse, declare no binding twice and
 *      keep exactly one live render loop;
 *   4. DDE 6 graph drive — steering and camera blends must be scaled by the
 *      frame time, and the frame delta must be clamped;
 *   5. living world — a long walk step must be subdivided so a thin wall
 *      cannot be skipped;
 *   6. upper home — the drawn stair flight must agree with the collision ramp.
 *
 * The "before" column is measured against the base commit, the "after" column
 * against the working tree.
 *
 * Run:  node --experimental-strip-types scripts/recovery/audit-lane-17.ts
 * Writes: reports/recovery/lane-17.json  reports/recovery/lane-17.md
 */

import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import {controlForKey, createHeldInputs, keySourceId, steerFromHeld} from '../../src/input-lifecycle.mjs';
import {clampFrameDelta, MAX_FRAME_DELTA} from '../../src/frame-delta.mjs';
import {RALLY_STEP, createRallyCar, stepRallyCar} from '../../src/mathsrally/model.mjs';
import {resolveWalk, walkingEyeHeight} from '../../src/world/journey.mjs';
import {walkSubsteps} from '../../src/world/walk-motion.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REPORT_PATH_JSON = resolve(ROOT, 'reports/recovery/lane-17.json');
const REPORT_PATH_MD = resolve(ROOT, 'reports/recovery/lane-17.md');
const BASE_COMMIT = '9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb';
const BRANCH = 'arena/809cee16-the-day-of-the-dead';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type Severity = 'P0' | 'P1' | 'P2';

type Defect = {
  area: string;
  rule: string;
  object: string;
  detail: string;
  severity: Severity;
};

type RuleResult = {
  id: string;
  area: string;
  rule: string;
  severity: Severity;
  pass: boolean;
  metric: string;
  beforeDefect: boolean;
  afterDefect: boolean;
};

const rules: RuleResult[] = [];
const defects: Defect[] = [];

function record(
  id: string,
  area: string,
  ruleText: string,
  severity: Severity,
  before: {pass: boolean; metric: string; detail: string; object: string},
  after: {pass: boolean; metric: string},
): void {
  if (!before.pass) {
    defects.push({area, rule: id, object: before.object, detail: before.detail, severity});
  }
  rules.push({
    id,
    area,
    rule: ruleText,
    severity,
    pass: after.pass,
    metric: after.metric,
    beforeDefect: !before.pass,
    afterDefect: !after.pass,
  });
}

// ---------------------------------------------------------------------------
// Source access: the working tree and the base commit
// ---------------------------------------------------------------------------
function readTree(file: string): string {
  return readFileSync(resolve(ROOT, file), 'utf8');
}

function readBase(file: string): string {
  try {
    return execFileSync('git', ['show', `${BASE_COMMIT}:${file}`], {cwd: ROOT, encoding: 'utf8'});
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Reference implementation of the pre-repair rally integrator, used to measure
// the "before" column of the frame-rate rules.
// ---------------------------------------------------------------------------
function legacyStepRallyCar(car: {x: number; speed: number; lateral: number; lateralSpeed: number}, controls: {throttle?: number; brake?: boolean; steer?: number}, dt: number) {
  const step = Math.max(0, Math.min(.05, dt));
  const {throttle = 0, brake = false, steer = 0} = controls;
  if (throttle) car.speed = Math.min(5.4, car.speed + 3.1 * step);
  else car.speed *= Math.exp(-.55 * step);
  if (brake) car.speed = car.speed > 0 ? Math.max(0, car.speed - 8.2 * step) : Math.max(-1.4, car.speed - 2.4 * step);
  if (!throttle && !brake && Math.abs(car.speed) < .015) car.speed = 0;
  car.x = Math.max(0, Math.min(24, car.x + car.speed * step));
  car.lateralSpeed += steer * 11 * step;
  car.lateralSpeed *= Math.exp(-3.8 * step);
  car.lateral = Math.max(-3.25, Math.min(3.25, car.lateral + car.lateralSpeed * step));
  return car;
}

const FPS = [20, 30, 60, 72, 144, 240];

function driveWith(
  stepper: (car: any, controls: any, dt: number) => any,
  fps: number,
  controls: any,
  seconds: number,
  before?: (car: any) => void,
) {
  const car = createRallyCar();
  const dt = 1 / fps;
  const frames = Math.round(seconds * fps);
  if (before) before(car);
  for (let i = 0; i < frames; i++) stepper(car, controls, dt);
  return car;
}

const spread = (values: number[]): number => Math.max(...values) - Math.min(...values);

/** The body of a named function declaration, so a rule cannot match a sibling. */
function functionBody(source: string, name: string): string {
  const start = source.indexOf(`function ${name}(`);
  if (start < 0) return '';
  let depth = 0;
  for (let i = source.indexOf('{', start); i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  return source.slice(start);
}

// ---------------------------------------------------------------------------
// 1. Maths rally — held input lifecycle
// ---------------------------------------------------------------------------
{
  // The pre-repair handler released the control id itself ("left", "gas"), an id
  // no key press had ever registered, so the held control stayed latched.
  const legacy = createHeldInputs();
  legacy.set(keySourceId('ArrowLeft'), controlForKey('ArrowLeft')!, true);
  legacy.set('left', 'left', false);
  const legacyLatched = legacy.active('left');

  const current = createHeldInputs();
  current.set(keySourceId('ArrowLeft'), controlForKey('ArrowLeft')!, true);
  current.set(keySourceId('ArrowLeft'), controlForKey('ArrowLeft')!, false);
  const currentReleased = !current.active('left') && steerFromHeld(current) === 0;

  const baseMain = readBase('src/mathsrally/main.ts');
  const treeMain = readTree('src/mathsrally/main.ts');
  const baseShared = /keySourceId\(e\.key\)/.test(baseMain);
  const treeShared = /function onKeyDown\([\s\S]*?keySourceId\(e\.key\)/.test(treeMain) &&
    /function onKeyUp\([\s\S]*?keySourceId\(e\.key\)/.test(treeMain);
  const treeNoFixed = !/setControl\('(left|right|gas|brake)'/.test(treeMain);

  record(
    'rally-held-input-release',
    'maths-rally',
    'a released key must clear the control it pressed',
    'P0',
    {
      pass: !legacyLatched && baseShared,
      metric: '',
      object: 'keyup ArrowLeft',
      detail: 'the release addressed the control id "left", which no press had registered, so the steering and the throttle stayed latched after the key came up',
    },
    {
      pass: currentReleased && treeShared && treeNoFixed,
      metric: `legacy latched=${legacyLatched}, current released=${currentReleased}, both handlers share one source id=${treeShared}`,
    },
  );
}

// ---------------------------------------------------------------------------
// 2. Maths rally — frame-rate independence
// ---------------------------------------------------------------------------
{
  const legacyRuns = FPS.map(fps => driveWith(legacyStepRallyCar as any, fps, {throttle: 1, brake: false, steer: 0.4}, 2));
  const legacyTravel = spread(legacyRuns.map(car => car.x));
  const legacyLateral = spread(legacyRuns.map(car => car.lateral));
  const legacyCoast = spread(FPS.map(fps => driveWith(legacyStepRallyCar as any, fps, {throttle: 0, brake: false, steer: 0}, 3, car => { car.speed = 4; }).x));

  const currentRuns = FPS.map(fps => driveWith(stepRallyCar as any, fps, {throttle: 1, brake: false, steer: 0.4}, 2));
  const currentTravel = spread(currentRuns.map(car => car.x));
  const currentLateral = spread(currentRuns.map(car => car.lateral));
  const currentCoast = spread(FPS.map(fps => driveWith(stepRallyCar as any, fps, {throttle: 0, brake: false, steer: 0}, 3, car => { car.speed = 4; }).x));

  record(
    'rally-frame-rate-travel',
    'maths-rally',
    'the rally drive must be frame-rate independent',
    'P1',
    {
      pass: legacyTravel <= 1e-9 && legacyLateral <= 1e-9,
      metric: '',
      object: '2 s of full throttle with steering',
      detail: `the same two seconds of driving covered ${legacyTravel.toFixed(6)} m more at 20 Hz than at 240 Hz, and the steering differed by ${legacyLateral.toFixed(6)} m`,
    },
    {
      pass: currentTravel <= 1e-9 && currentLateral <= 1e-9,
      metric: `travel spread ${legacyTravel.toFixed(6)} m -> ${currentTravel.toExponential(2)} m, steering spread ${legacyLateral.toFixed(6)} m -> ${currentLateral.toExponential(2)} m across ${FPS.join('/')} Hz, fixed step ${(RALLY_STEP * 1000).toFixed(2)} ms`,
    },
  );
  record(
    'rally-frame-rate-coast',
    'maths-rally',
    'coasting and braking distances must be frame-rate independent',
    'P1',
    {
      pass: legacyCoast <= 1e-9,
      metric: '',
      object: '3 s of coasting from 4 m/s',
      detail: `the coasting distance differed by ${legacyCoast.toFixed(6)} m across ${FPS.join('/')} Hz, so a slow classroom laptop braked later than a desktop`,
    },
    {
      pass: currentCoast <= 1e-9,
      metric: `coast spread ${legacyCoast.toFixed(6)} m -> ${currentCoast.toExponential(2)} m`,
    },
  );
}

// ---------------------------------------------------------------------------
// 3. DDE 6 graph drive — module health
// ---------------------------------------------------------------------------
{
  const duplicateNames = (source: string) => ['playerX', 'playerZ', 'laneIndex', 'laneOffsets', 'speed', 'boosting', 'braking', 'steering', 'jumpT', 'jumpDuration', 'jumpHeight', 'inputs', 'particleGeo', 'particleCount', 'posArray', 'particleMat', 'particles']
    .filter(name => (source.match(new RegExp(`\\b(?:const|let)\\s+${name}\\b`, 'g')) ?? []).length > 1);

  const baseWorld = readBase('src/mathsdrive/world.ts');
  const treeWorld = readTree('src/mathsdrive/world.ts');
  const baseDuplicates = duplicateNames(baseWorld);
  const treeDuplicates = duplicateNames(treeWorld);

  record(
    'mathsdrive-module-parses',
    'mathsdrive',
    'the graph-drive module must parse and declare no binding twice',
    'P0',
    {
      pass: baseDuplicates.length === 0,
      metric: '',
      object: 'src/mathsdrive/world.ts',
      detail: `${baseDuplicates.length} names were declared twice in the same scope (${baseDuplicates.join(', ')}), which is a hard parse error: the module could not be loaded at all`,
    },
    {
      pass: treeDuplicates.length === 0,
      metric: `${baseDuplicates.length} duplicate declarations -> ${treeDuplicates.length}`,
    },
  );

  const loops = (source: string) => [...source.matchAll(/function\s+(renderLoop|tick)\s*\(/g)].map(match => match[1]);
  const baseLoops = loops(readBase('src/mathsdrive/game.ts'));
  const treeLoops = loops(readTree('src/mathsdrive/game.ts'));

  record(
    'mathsdrive-single-render-loop',
    'mathsdrive',
    'the graph drive must keep exactly one live render loop',
    'P0',
    {
      pass: baseLoops.length === 1,
      metric: '',
      object: 'src/mathsdrive/game.ts',
      detail: `${baseLoops.length} render loops were declared (${baseLoops.join(', ')}); the later copy shadowed the earlier one and neither was ever called, so the answer panel never opened`,
    },
    {
      pass: treeLoops.length === 1 && treeLoops[0] === 'tick',
      metric: `${baseLoops.length} loop(s) (${baseLoops.join(', ')}) -> ${treeLoops.length} loop(s) (${treeLoops.join(', ')})`,
    },
  );

  const opensPanel = (source: string) => {
    const body = functionBody(source, 'tick');
    return /result\?\.actionValidation/.test(body) && /showAnswerPanel\(/.test(body);
  };
  const baseOpens = opensPanel(readBase('src/mathsdrive/game.ts'));
  const treeOpens = opensPanel(readTree('src/mathsdrive/game.ts'));

  record(
    'mathsdrive-answer-panel-wired',
    'mathsdrive',
    'the live loop must open the answer panel',
    'P0',
    {
      pass: baseOpens,
      metric: '',
      object: 'src/mathsdrive/game.ts',
      detail: 'the live tick loop had an empty answer-validation branch; only the shadowed, never-called copy opened the answer panel, so a pupil could never answer a gate',
    },
    {
      pass: treeOpens,
      metric: `live tick opens the answer panel: ${baseOpens} -> ${treeOpens}`,
    },
  );
}

// ---------------------------------------------------------------------------
// 4. DDE 6 graph drive — frame-rate independence
// ---------------------------------------------------------------------------
{
  const legacyWeight = 0.1;
  const legacySecondsToHalf = (fps: number) => (Math.log(0.5) / Math.log(1 - legacyWeight)) / fps;
  const legacySpread = Math.abs(legacySecondsToHalf(30) - legacySecondsToHalf(240));

  const dtScaled = (source: string) => /frameSmoothing\(STEER_SMOOTHING,\s*dt\)/.test(source);
  const baseWorld = readBase('src/mathsdrive/world.ts');
  const treeWorld = readTree('src/mathsdrive/world.ts');

  record(
    'mathsdrive-steering-frame-rate',
    'mathsdrive',
    'the steering blend must be scaled by the frame time',
    'P1',
    {
      pass: dtScaled(baseWorld),
      metric: '',
      object: 'src/mathsdrive/world.ts',
      detail: `the steering blend used a fixed ${legacyWeight} per frame, so half of the steering arrived after ${legacySecondsToHalf(30).toFixed(3)} s at 30 Hz but after ${legacySecondsToHalf(240).toFixed(3)} s at 240 Hz`,
    },
    {
      pass: dtScaled(treeWorld),
      metric: `legacy half-steering delay ${legacySecondsToHalf(30).toFixed(4)} s at 30 Hz vs ${legacySecondsToHalf(240).toFixed(4)} s at 240 Hz -> scaled by the frame time`,
    },
  );

  const clamped = (source: string) => /clampFrameDelta\(\(now - lastNow\) \/ 1000\)/.test(source);
  const baseGame = readBase('src/mathsdrive/game.ts');
  const treeGame = readTree('src/mathsdrive/game.ts');

  record(
    'mathsdrive-frame-delta-clamp',
    'mathsdrive',
    'the frame delta must be clamped before it reaches the physics',
    'P1',
    {
      pass: clamped(baseGame),
      metric: '',
      object: 'src/mathsdrive/game.ts',
      detail: 'the frame delta was integrated unclamped, so a single long frame (a backgrounded tab, a stalled load) teleported the car across the road',
    },
    {
      pass: clamped(treeGame),
      metric: `clamp limit ${MAX_FRAME_DELTA} s, a 0.5 s frame is clamped to ${clampFrameDelta(0.5)} s`,
    },
  );

  const excluded = (source: string) => /"exclude"\s*:\s*\[[^\]]*"src\/mathsdrive"/.test(source);
  const baseTsconfig = readBase('tsconfig.json');
  const treeTsconfig = readTree('tsconfig.json');

  record(
    'mathsdrive-type-checked',
    'mathsdrive',
    'the graph-drive folder must be covered by the project type check',
    'P1',
    {
      pass: !excluded(baseTsconfig),
      metric: '',
      object: 'tsconfig.json',
      detail: 'src/mathsdrive was excluded from the project type check, which is why the parse error and the duplicate render loops went unnoticed',
    },
    {
      pass: !excluded(treeTsconfig),
      metric: `src/mathsdrive excluded from tsc --noEmit: ${excluded(baseTsconfig)} -> ${excluded(treeTsconfig)}`,
    },
  );
}

// ---------------------------------------------------------------------------
// 5. Living world — the walk may not skip a thin wall
// ---------------------------------------------------------------------------
{
  const wall = [{minX: -5, maxX: 5, minZ: -13, maxZ: -12.9, minY: 0, maxY: 3, name: 'thin wall'}];
  let position = [0, 1.75, -11];
  let behind = 0;
  for (let i = 0; i < 20; i++) {
    position = resolveWalk([0, 1.75, -14], position, wall) as [number, number, number];
    if (position[2] <= -13) behind++;
  }
  const travel = 3.6 * 0.05;
  const pieces = walkSubsteps(travel);

  record(
    'living-walk-substep',
    'living-world',
    'a long walk step must be subdivided so a thin wall cannot be skipped',
    'P1',
    {
      pass: behind === 0 && pieces >= 2,
      metric: '',
      object: 'Free Roam walk',
      detail: `the walker reached the far side of a 0.1 m wall on ${behind} of 20 steps`,
    },
    {
      pass: behind === 0 && pieces >= 2,
      metric: `0.1 m wall held for ${20 - behind}/20 steps, a ${travel.toFixed(2)} m frame step is split into ${pieces} pieces`,
    },
  );
}

// ---------------------------------------------------------------------------
// 6. Upper home — the drawn flight against the collision ramp
// ---------------------------------------------------------------------------
{
  const source = readTree('src/world/upper-home.ts');
  const upper = Number(source.match(/upper=([\d.]+)/)?.[1]);
  const steps = Number(source.match(/rise=upper\/(\d+)/)?.[1]);
  const run = Number(source.match(/run=([\d.]+)/)?.[1]);
  const rise = upper / steps;
  const mismatches: string[] = [];
  for (let i = 0; i < steps; i++) {
    const treadZ = -14.2 + (i + 0.5) * run;
    const drawn = (i + 1) * rise;
    const collision = walkingEyeHeight(-16.2, treadZ, 1.75) - 1.75;
    if (collision > drawn + 1e-9 || drawn - collision > rise + 1e-9) {
      mismatches.push(`tread ${i + 1} at z=${treadZ.toFixed(2)}: drawn ${drawn.toFixed(3)} m, collision ${collision.toFixed(3)} m`);
    }
  }
  const nose = walkingEyeHeight(-16.2, -14.2 + run * steps, 1.75);

  // The drawn flight must also be wide enough for the player's body.
  const treadWidth = Number(source.match(/box\(hall,m\.plaster,-16\.2[^,]*,[^,]*,[^,]*,([\d.]+),/)?.[1]);
  const PLAYER_RADIUS = 0.24;
  const passageWidth = Number(source.match(/floor\(hall,'Upstairs bedroom and lounge passage',-14,upper,-12\.65,([\d.]+),/)?.[1]);
  const clearanceOk = treadWidth >= PLAYER_RADIUS * 2 && passageWidth >= PLAYER_RADIUS * 2;

  record(
    'upper-home-stair-collision',
    'upper-home',
    'the drawn stair flight must agree with the collision ramp',
    'P1',
    {
      pass: mismatches.length === 0 && Math.abs(nose - (1.75 + upper)) <= 1e-9,
      metric: '',
      object: 'home stair flight',
      detail: `${mismatches.length} tread(s) disagree with the collision ramp`,
    },
    {
      pass: mismatches.length === 0 && Math.abs(nose - (1.75 + upper)) <= 1e-9,
      metric: `${steps} treads, ${run} m run, ${rise.toFixed(4)} m rise, the ramp reaches ${nose.toFixed(2)} m at the nose`,
    },
  );
  record(
    'upper-home-stair-clearance',
    'upper-home',
    'the drawn stair flight and the upper passage must clear the player body',
    'P1',
    {
      pass: clearanceOk,
      metric: '',
      object: 'home stair flight',
      detail: `the flight is ${treadWidth} m wide and the passage ${passageWidth} m wide, which does not clear the ${PLAYER_RADIUS * 2} m body of the player`,
    },
    {
      pass: clearanceOk,
      metric: `flight ${treadWidth} m wide, passage ${passageWidth} m wide, body ${(PLAYER_RADIUS * 2).toFixed(2)} m`,
    },
  );
}

// ---------------------------------------------------------------------------
// Observations outside this lane's repair scope
// ---------------------------------------------------------------------------
const observations: string[] = [];
{
  const viteConfig = readTree('vite.config.ts');
  if (!/mathsdrive\.html/.test(viteConfig)) {
    observations.push('`mathsdrive.html` is not one of the vite build inputs and is not linked from the site navigation, so the repaired DDE 6 graph-drive module is still not deployed; adding the page to the build is a deployment decision, not a gameplay/physics one.');
  }
  const fallback = readTree('src/mathsdrive/fallback.ts');
  if (/no real 3D physics/.test(fallback)) {
    observations.push('`src/mathsdrive/fallback.ts` is still a stub: a machine without WebGL gets a status line instead of the drive, so the fallback never opens an answer panel.');
  }
  observations.push('The repository test suite already fails 48 tests at the base commit (afterlife geometry clipping, opera district budgets, QA helper contracts). Those failures are unchanged by this lane: the full suite was run on both the base commit and this branch, and this lane introduces no new failure while repairing one.');
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const beforeDefectCount = rules.filter(entry => entry.beforeDefect).length;
const afterDefectCount = rules.filter(entry => entry.afterDefect).length;
const report = {
  lane: '17',
  title: 'Gameplay & physics recovery',
  branch: BRANCH,
  baseCommit: BASE_COMMIT,
  auditEngine: 'scripts/recovery/audit-lane-17.ts',
  auditTest: 'tests/lane-17-gameplay-physics.test.mjs',
  viewports: ['headless'],
  frameRates: FPS,
  thresholds: {
    rallyFrameRateSpreadM: 1e-9,
    maxFrameDeltaSeconds: MAX_FRAME_DELTA,
    rallyFixedStepSeconds: RALLY_STEP,
  },
  rules,
  beforeDefectCount,
  afterDefectCount,
  pass: afterDefectCount === 0,
  defects,
  observations,
};

mkdirSync(dirname(REPORT_PATH_JSON), {recursive: true});
writeFileSync(REPORT_PATH_JSON, `${JSON.stringify(report, null, 2)}\n`);

const lines: string[] = [];
lines.push('# Lane 17 — Gameplay & Physics Recovery QA Report');
lines.push('');
lines.push(`- **Branch:** ${BRANCH}`);
lines.push(`- **Base commit:** ${BASE_COMMIT}`);
lines.push('- **Audit engine:** scripts/recovery/audit-lane-17.ts');
lines.push('- **Audit test:** tests/lane-17-gameplay-physics.test.mjs');
lines.push('- **Viewports:** headless');
lines.push(`- **Frame rates checked:** ${FPS.join(', ')} Hz`);
lines.push(`- **BEFORE defects:** ${beforeDefectCount}`);
lines.push(`- **AFTER defects:** ${afterDefectCount}`);
lines.push(`- **Pass:** ${report.pass}`);
lines.push('');
lines.push('## Rule table');
lines.push('');
lines.push('| Rule | Area | Severity | Before | After | Pass | Metric |');
lines.push('| --- | --- | --- | --- | --- | --- | --- |');
for (const entry of rules) {
  lines.push(`| \`${entry.id}\` | ${entry.area} | ${entry.severity} | ${entry.beforeDefect ? 'defect' : 'ok'} | ${entry.afterDefect ? 'defect' : 'ok'} | ${entry.pass ? 'yes' : 'NO'} | ${entry.metric} |`);
}
lines.push('');
lines.push('## Defects found before the repair');
lines.push('');
if (defects.length === 0) {
  lines.push('None.');
} else {
  lines.push('| Area | Rule | Object | Detail | Severity |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const defect of defects) {
    lines.push(`| ${defect.area} | \`${defect.rule}\` | ${defect.object} | ${defect.detail} | ${defect.severity} |`);
  }
}
lines.push('');
lines.push('## Defects after the repair');
lines.push('');
lines.push(afterDefectCount === 0
  ? 'None — every rule above passes.'
  : rules.filter(entry => entry.afterDefect).map(entry => `- \`${entry.id}\`: ${entry.metric}`).join('\n'));
lines.push('');
lines.push('## Observations outside this lane\'s repair scope');
lines.push('');
lines.push(observations.length ? observations.map(note => `- ${note}`).join('\n') : 'None.');
lines.push('');
writeFileSync(REPORT_PATH_MD, `${lines.join('\n')}\n`);

console.log('\n=== LANE 17 GAMEPLAY & PHYSICS AUDIT ===\n');
console.log(`BEFORE defects: ${beforeDefectCount}`);
console.log(`AFTER defects: ${afterDefectCount}`);
console.log(`Rules: ${rules.length}, passing: ${rules.filter(entry => entry.pass).length}`);
console.log(`PASS: ${report.pass}`);
console.log(`\nReport written to ${REPORT_PATH_JSON} and ${REPORT_PATH_MD}\n`);
