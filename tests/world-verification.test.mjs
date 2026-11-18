import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('..',import.meta.url));
function run(tool,args=[]){
 const result=spawnSync(process.execPath,[tool,...args],{cwd:ROOT,encoding:'utf8',timeout:600_000});
 assert.equal(result.error,undefined,`${tool} could not be spawned: ${result.error?.message}`);
 return {status:result.status,stdout:result.stdout??'',stderr:result.stderr??''};
}
function passed(tool,args,expected){
 const {status,stdout,stderr}=run(tool,args);
 assert.equal(status,0,`${tool} ${args.join(' ')} exited ${status}\n${stdout.slice(-3000)}\n${stderr.slice(-1500)}`);
 for(const fragment of expected)
  assert.ok(stdout.includes(fragment),`${tool} did not report "${fragment}"\n${stdout.slice(-3000)}`);
 return stdout;
}

test('every Afterlife destination is standable and reachable, and no walkable area is sealed off',()=>{
 const stdout=passed('tools/afterlife-world-audit.mjs',[],['AUDIT PASS','0 destination failures']);
 const share=Number(/reachable from the Arrival Terrace: \d+ \(([\d.]+)%/.exec(stdout)?.[1]);
 assert.ok(share>=99,`only ${share}% of walkable ground is reachable from the Arrival Terrace`);
});

test('no drawn prop stands on walkable ground without a collider, floats, or has a NaN transform',()=>{
 const stdout=passed('tools/afterlife-geometry-audit.mjs',[],[
  'CLIPPING — prop geometry standing on walkable ground no collider covers (0 groups)',
  'FLOATING — props above the floor with nothing drawn beneath (0 groups)',
  'DEGENERATE — 0 empty or non-finite bounds',
 ]);
 assert.ok(!stdout.includes('issue group(s) to review'),'the geometry audit reported issues');
});
