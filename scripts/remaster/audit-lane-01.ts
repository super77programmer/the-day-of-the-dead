#!/usr/bin/env node
// Node 22+ type-stripping runner. Headless only: this is not browser visual QA.
import {spawnSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const runner=path.join(root,'tests/remaster/lane-01/audit.mjs');
const raw=spawnSync(process.execPath,[runner,'--json'],{cwd:root,encoding:'utf8'});
if(raw.status!==0){process.stderr.write(raw.stderr||'Lane 01 audit failed to run.');process.exit(raw.status??1);}
const rows=JSON.parse(raw.stdout),revision=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim();
const report={schema:'lane-01-remaster-audit/v1',status:rows.every(row=>row.defects.length===0)?'HEADLESS_PASS':'HEADLESS_FAIL',visualStatus:'PENDING_VISUAL_QA',implementationCommit:revision,source:'src/remaster/rooms/01-03',seed:'Room seeds 352, 353, 354; deterministic canvas grain',baseline:{status:'BLOCKED_BY_DEPENDENCY',reason:'The current checkout has no stable mapping from the HUD 01–24 room counter to three independently buildable legacy rooms with authored default camera anchors. The earlier whole-neighborhood proxy audit is not a valid per-room baseline and is deliberately not reused.'},audit:{resolutions:['1366x768','1920x1080'],qualityTiers:['high','low'],foregroundGrid:'40x24 clipped projected AABB grid; foreground depth cutoff 1.5m',focalVisibility:'5x5 ray grid',note:'Projected AABB grid is conservative and does not substitute for renderer ID masks or browser review.'},rooms:rows,knownLimitations:['Rooms are isolated lane modules and are not connected to the live tour until the integrator wires them into the room registry.','Headless checks do not establish visual quality, actual GPU draw calls, FPS, or hardware performance.','Browser screenshots and mouse/tour regression remain PENDING_VISUAL_QA.','The legacy room IDs and academic interaction mapping must be confirmed by the integrator before replacing live rooms.']};
const json=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--write')){const dir=path.join(root,'reports/remaster');await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'lane-01.json'),json);console.log(`Wrote reports/remaster/lane-01.json · ${report.status} · ${revision}`);}else process.stdout.write(json);
