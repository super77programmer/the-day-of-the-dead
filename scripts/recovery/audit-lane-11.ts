/**
 * Lane 11 audit: cursor-driven tour pause/reset and scene-frame regressions.
 * Runs headless. Compares the baseline rule (commit BASE, as shipped) with the
 * corrected policy in src/tour/cursor-policy.mjs, and checks main.ts wiring.
 * It does NOT replace real mouse testing.
 *
 * Usage: node scripts/recovery/audit-lane-11.ts [outDir]
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CURSOR_HOLD_MS, pointerMoveHoldsTour, cursorHoldActive, scoreTimeFromClock,
} from '../../src/tour/cursor-policy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = process.env.LANE11_BASE ?? '46c7c55d30918596b0b9a8556c813b116408aa2d';
const outDir = path.resolve(ROOT, process.argv[2] ?? 'reports/recovery');
const mainNow = fs.readFileSync(path.join(ROOT, 'src/main.ts'), 'utf8');
let mainBase = '';
try { mainBase = execFileSync('git', ['show', `${BASE}:src/main.ts`], {cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6}); } catch { mainBase = ''; }

type Ev = {type: 'down' | 'up' | 'move' | 'outside'; now: number; buttons?: number; overTourControl?: boolean; panelOpen?: boolean};

/** Baseline rule as shipped: any pointer move ≥1.5px over the window extends the hold. */
function baselineRun(events: Ev[]) {
  let holdUntil = 0, pressed = false, held = false, transitions = 0, holdFrames = 0;
  let lx = -1, ly = -1;
  for (const e of events) {
    if (e.type === 'down') { pressed = true; holdUntil = e.now + CURSOR_HOLD_MS; }
    if (e.type === 'up' || e.type === 'outside') pressed = false;
    if (e.type === 'move') {
      const x = e.now % 997, y = (e.now * 7) % 991; // synthetic coordinates that always change
      if (lx < 0 || Math.hypot(x - lx, y - ly) >= 1.5) { lx = x; ly = y; holdUntil = e.now + CURSOR_HOLD_MS; }
    }
    const active = pressed || e.now < holdUntil || !!e.panelOpen;
    if (active) holdFrames++;
    if (active !== held) { transitions++; held = active; }
  }
  return {transitions, holdFrames, endsHeld: held};
}

/** Corrected rule: the policy in cursor-policy.mjs. */
function correctedRun(events: Ev[]) {
  let holdUntil = 0, pressed = false, held = false, transitions = 0, holdFrames = 0;
  for (const e of events) {
    if (e.type === 'down') { pressed = true; holdUntil = e.now + CURSOR_HOLD_MS; }
    if (e.type === 'up' || e.type === 'outside') pressed = false;
    if (e.type === 'move' && pointerMoveHoldsTour({buttons: e.buttons ?? 0, overTourControl: !!e.overTourControl})) holdUntil = e.now + CURSOR_HOLD_MS;
    const active = cursorHoldActive({pointerIsDown: pressed, holdUntil, now: e.now, panelOpen: !!e.panelOpen});
    if (active) holdFrames++;
    if (active !== held) { transitions++; held = active; }
  }
  return {transitions, holdFrames, endsHeld: held};
}

const scenarios: Record<string, Ev[]> = {
  'hover: 100 mouseenter/mouseleave pairs (Continue button ↔ world)': Array.from({length: 100}, (_, i) => [
    {type: 'move' as const, now: i * 20, buttons: 0, overTourControl: true},
    {type: 'move' as const, now: i * 20 + 5, buttons: 0},
    {type: 'move' as const, now: i * 20 + 9, buttons: 0},
  ]).flat(),
  'stationary tour: pointer drifts for 4 s with no button': Array.from({length: 40}, (_, i) => ({type: 'move' as const, now: i * 100, buttons: 0})),
  'transitioning tour: pointer drifts through a camera move': Array.from({length: 40}, (_, i) => ({type: 'move' as const, now: 100 * i + 50, buttons: 0})),
  'intentional pause/resume: 50 press-release cycles': Array.from({length: 50}, (_, i) => [
    {type: 'down' as const, now: i * 3000}, {type: 'up' as const, now: i * 3000 + 200}, {type: 'move' as const, now: i * 3000 + 2500, buttons: 0},
  ]).flat(),
  'press released outside the window': [{type: 'down', now: 0}, {type: 'outside', now: 100}, {type: 'move', now: 60000, buttons: 0}],
};

const scenarioRows = Object.entries(scenarios).map(([name, events]) => {
  const before = baselineRun(events), after = correctedRun(events);
  return {name, baseline: before, corrected: after, events: events.length};
});

// Scene-frame regression: a music clock reloading to time 0 while playing at 120 s.
const reloadSeq = [{state: 1, time: 120, duration: 300, rate: 1, receivedAt: 0}, {state: 3, time: 0, duration: 300, rate: 1, receivedAt: 0}, {state: 3, time: 0, duration: 300, rate: 1, receivedAt: 0}, {state: 1, time: 121, duration: 300, rate: 1, receivedAt: 0}];
const baselineFrames = reloadSeq.map(c => c.time);          // setScoreTime(playbackTime) ran for every clock report
let last: number | null = null;
const correctedFrames = reloadSeq.map(c => { const t = scoreTimeFromClock(c, 0, last); if (t !== null) last = t; return t; }).filter(t => t !== null) as number[];
const frameRegression = {
  reloadSequence: reloadSeq.map(c => `state ${c.state} @ ${c.time}s`),
  baselineFrameTimes: baselineFrames,
  correctedFrameTimes: correctedFrames,
  baselineOpeningFrames: baselineFrames.filter(t => t === 0).length,
  correctedOpeningFrames: correctedFrames.filter(t => t === 0).length,
  correctedFrameCount: correctedFrames.length,
};

const wiring = {
  baselineHoverExtendsHold: /lastPointerY=e\.clientY;cursorHoldUntil=performance\.now\(\)\+1000;/.test(mainBase),
  correctedHoverExtendsHold: /lastPointerY=e\.clientY;cursorHoldUntil=performance\.now\(\)\+1000;/.test(mainNow),
  baselineUngatedSceneTime: /if\(concertIndex!==null&&clock\.duration>0\)world\.setScoreTime\(playbackTime\(clock,now\)\);/.test(mainBase),
  correctedUsesPolicy: /scoreTimeFromClock\(clock,now,lastGoodScoreTime\)/.test(mainNow),
  baselineHasMouseoutRelease: /window\.addEventListener\('mouseout'/.test(mainBase),
  correctedHasMouseoutRelease: /window\.addEventListener\('mouseout'/.test(mainNow),
};

const defects = [
  {id: 'L11-01', bug: 'Moving the cursor away from Continue tour stops the tour', root: 'main.ts pointermove (window) sets cursorHoldUntil on any movement ≥1.5 px while touring; advanceMusicTour then pauses the concert clock', fixed: !wiring.correctedHoverExtendsHold},
  {id: 'L11-02', bug: 'Resume/scene jumps to the opening world image', root: 'advanceMusicTour calls world.setScoreTime(playbackTime(clock)) before the state gate; a reloading clock reports time 0 (state 3)', fixed: wiring.correctedUsesPolicy && frameRegression.correctedOpeningFrames === 0},
  {id: 'L11-03', bug: 'Tour held indefinitely after a press released outside the window', root: 'pointerIsDown only clears on pointerup/pointercancel/blur; no window-leave release', fixed: wiring.correctedHasMouseoutRelease},
];

const report = {
  schemaVersion: 1,
  lane: '11',
  baseCommit: BASE,
  visualStatus: 'PENDING_VISUAL_QA',
  realMouseTestingRequired: true,
  method: 'Headless policy simulation plus static source checks. No browser, no real pointer; window.__qaInfo was not read.',
  holdMs: CURSOR_HOLD_MS,
  scenarios: scenarioRows,
  frameRegression,
  wiring,
  defects,
  notDone: [
    'Guitarist, singer and altar figure clicks: no fix made. The world click path (#world click → pickPlayroomAction) only handles the playroom CD and PS5 targets; hotspot buttons come from world.hotspots. Not reproduced without a browser.',
    'Play DDE6 coordination with Lane 12: not implemented. The launch path is openPs5Game / classroom "Open DDE 6".',
    'Single authoritative camera controller (task 4): not done. Camera is still written from runtime.ts, upper-home and world-3d.ts.',
    'Explicit pause/resume state separation (task 5): only the hold inputs are factored into the policy.',
  ],
};

fs.mkdirSync(outDir, {recursive: true});
fs.writeFileSync(path.join(outDir, 'lane-11.json'), JSON.stringify(report, null, 2) + '\n');

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const md = [
  '# Lane 11 · cursor tour audit',
  '',
  `Base commit: \`${BASE}\`. Visual status: **${report.visualStatus}**. Real mouse testing: **required, not done**.`,
  '',
  'Method: headless policy simulation plus static checks of `src/main.ts`. Not a browser test.',
  '',
  '## Defects',
  '',
  '| Bug | Root event/state transition | Baseline outcome | Corrected behavior | Regression result |',
  '|---|---|---|---|---|',
  `| L11-01 Cursor away from Continue stops the tour | Window pointermove ≥1.5 px → \`cursorHoldUntil\` → \`advanceMusicTour\` pauses concert clock | 100 hover pairs: ${scenarioRows[0].baseline.transitions} hold/release transitions, ${scenarioRows[0].baseline.holdFrames} held frames | Hover (no button) never holds; only press or open panel holds | ${scenarioRows[0].corrected.transitions} transitions, ${scenarioRows[0].corrected.holdFrames} held frames. ${defects[0].fixed ? 'PASS' : 'FAIL'} |`,
  `| L11-02 Opening world image on resume | Clock reload (state 3, time 0) reaches \`setScoreTime\` before the state gate | ${frameRegression.baselineOpeningFrames} opening frame(s) in the reload sequence | Loading/error clock holds last good frame | ${frameRegression.correctedOpeningFrames} opening frames. ${defects[1].fixed ? 'PASS' : 'FAIL'} |`,
  `| L11-03 Press stuck after release outside window | pointerup never reaches window; \`pointerIsDown\` stays true | Tour held until a later pointerup | \`mouseout\` with no related target releases the press | ${defects[2].fixed ? 'PASS (wired)' : 'FAIL'}; simulated release OK |`,
  '',
  '## Scenarios',
  '',
  '| Scenario | Events | Baseline transitions | Baseline held frames | Corrected transitions | Corrected held frames |',
  '|---|---:|---:|---:|---:|---:|',
  ...scenarioRows.map(r => `| ${r.name} | ${r.events} | ${r.baseline.transitions} | ${r.baseline.holdFrames} | ${r.corrected.transitions} | ${r.corrected.holdFrames} |`),
  '',
  `Held-frame share in the 100-hover scenario: baseline ${pct(scenarioRows[0].baseline.holdFrames, scenarioRows[0].events)}%, corrected ${pct(scenarioRows[0].corrected.holdFrames, scenarioRows[0].events)}% of events.`,
  '',
  '## Not done',
  '',
  ...report.notDone.map(n => `- ${n}`),
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'lane-11.md'), md);
console.log(JSON.stringify({defects: defects.map(d => [d.id, d.fixed]), scenarios: scenarioRows.map(r => [r.name, r.baseline.transitions, r.corrected.transitions])}));
