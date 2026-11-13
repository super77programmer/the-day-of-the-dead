import test from 'node:test';import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';

/**
 * The deterministic world audits must not be a step someone has to remember to run.
 *
 * CI on this repository currently creates zero jobs (every run finishes as a `startup_failure`, so
 * nothing in `.github/workflows/ci.yml` has ever executed), and `npm run verify` stops at the ffprobe
 * test on any machine without ffmpeg. `npm test` is the one command that reliably runs everywhere, so
 * the audits are driven from here: each tool is spawned for real and has to exit 0. A geometry change
 * that invalidates the baked petals, seals a doorway, strands a pedestrian or leaves a prop with no
 * collider therefore fails the suite rather than waiting for a manual audit.
 */

const ROOT=fileURLToPath(new URL('..',import.meta.url));
function run(tool,args=[]){
 const result=spawnSync(process.execPath,[tool,...args],{cwd:ROOT,encoding:'utf8',timeout:600_000});
 assert.equal(result.error,undefined,`${tool} could not be spawned: ${result.error?.message}`);
 return {status:result.status,stdout:result.stdout??'',stderr:result.stderr??''};
}
/** Assert a tool passed, and surface its own output so a failure says what drifted. */
function passed(tool,args,expected){
 const {status,stdout,stderr}=run(tool,args);
 assert.equal(status,0,`${tool} ${args.join(' ')} exited ${status}\n${stdout.slice(-3000)}\n${stderr.slice(-1500)}`);
 for(const fragment of expected)
  assert.ok(stdout.includes(fragment),`${tool} did not report "${fragment}"\n${stdout.slice(-3000)}`);
 return stdout;
}

test('the 1,200 baked petals are still what the current geometry would plan',()=>{
 // The routes are committed data planned against a raster of the real drawn geometry. If a wall,
 // bench, planter or column moves, the bake goes stale silently: the petals still render, they just
 // no longer describe a walkable route. --check replans in memory and diffs, exiting 1 on drift.
 const stdout=passed('tools/afterlife-trail-plan.mjs',['--check'],
  ['committed routes are reproducible from the current geometry']);
 assert.ok(!stdout.includes('DRIFT'),'the planner reports drift against the committed bake');
});

test('every baked petal is clear of drawn geometry and of the visitor collision margin',()=>{
 const stdout=passed('tools/afterlife-trail-audit.mjs',[],['AUDIT PASS','petals: 1200 baked']);
 assert.match(stdout,/0 blocked, 0 inside drawn geometry/,
  'a baked petal is now inside geometry or inside the margin the app blocks for a visitor');
 // The tightest centreline clearance must stay at the comfortable floor the row pitch now allows.
 const tightest=Number(/tightest centreline clearance on the street: ([\d.]+)/.exec(stdout)?.[1]);
 assert.ok(Number.isFinite(tightest),`could not read the tightest clearance from:\n${stdout.slice(-1200)}`);
 assert.ok(tightest>=0.25,`the tightest branch clearance fell to ${tightest} m, below the 0.25 m floor`);
});

test('every Afterlife destination is standable and reachable, and no walkable area is sealed off',()=>{
 const stdout=passed('tools/afterlife-world-audit.mjs',[],['AUDIT PASS','0 destination failures']);
 // The flood fill must reach essentially all walkable ground from the Arrival Terrace.
 const share=Number(/reachable from the Arrival Terrace: \d+ \(([\d.]+)%/.exec(stdout)?.[1]);
 assert.ok(share>=99,`only ${share}% of walkable ground is reachable from the Arrival Terrace`);
 // Sealed pockets are reported; the only tolerated one is the sliver behind the concert stage.
 for(const line of stdout.split('\n').filter(l=>l.includes('sealed pocket')))
  assert.ok(/centre \(58\.0,-136\.3\)/.test(line),
   `a new sealed pocket appeared: ${line.trim()}`);
});

test('the pedestrian loop and every shopkeeper stay consistent with the collision model',()=>{
 passed('tools/afterlife-npc-audit.mjs',[],[
  'AUDIT PASS',
  '0 off walkable ground',
  '0 ground/overlap violations',
  '0 stuck agents',
  '0 cross-shop standable samples',
 ]);
});

test('no drawn prop stands on walkable ground without a collider, floats, or has a NaN transform',()=>{
 const stdout=passed('tools/afterlife-geometry-audit.mjs',[],[
  'CLIPPING — prop geometry standing on walkable ground no collider covers (0 groups)',
  'FLOATING — props above the floor with nothing drawn beneath (0 groups)',
  'DEGENERATE — 0 empty or non-finite bounds',
 ]);
 assert.ok(!stdout.includes('issue group(s) to review'),'the geometry audit reported issues');
 // The audit must actually have forced past v38's building culling, or it examined only part of the
 // street and a clean result would mean nothing.
 assert.match(stdout,/forced visible: [1-9]\d* node/,
  'the geometry audit saw no culled nodes, so it did not examine the whole street');
});
