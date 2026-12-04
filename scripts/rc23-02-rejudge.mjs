/** Re-apply the RC23-02 judging rules to an existing stop-manifest.json (no browser needed). */
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {judge, STOP_IDS} from './rc23-02-review.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path.join(root, 'reports/rc23-02/stop-manifest.json');
const manifest = JSON.parse(await readFile(file, 'utf8'));
const stops = STOP_IDS.map(id => manifest.stops.find(e => e.stopId === id)).map(e => ({...e, ...judge(e)}));
const operaLandmarks = manifest.operaLandmarks.map(e => ({...e, ...judge(e)}));
const passCount = stops.filter(e => e.result === 'PASS').length;
const updated = {...manifest, generatedAt: new Date().toISOString(), stopCount: stops.length, passCount, failCount: stops.length - passCount, stops, operaLandmarks};
await writeFile(file, JSON.stringify(updated, null, 2));
console.log(`re-judged: ${passCount}/${stops.length} stops PASS, opera ${operaLandmarks.map(e => `${e.landmark}=${e.result}`).join(' ')}`);
for (const e of [...stops, ...operaLandmarks]) {
  if (e.result !== 'PASS') console.log(`  FAIL ${e.stopId ?? e.landmark}: ${e.resultReasons.join('; ')}`);
  if (e.compositionReview) console.log(`  REVIEW ${e.stopId ?? e.landmark}: ${e.visualReview?.note ?? ''}`);
}
