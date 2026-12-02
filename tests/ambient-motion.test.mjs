import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');

test('city ambient motion is bounded, shader-driven and connected to the motion pause',async()=>{
 const source=await read('../src/world/ambient-motion.ts');
 assert.match(source,/\['plaza'.*80/);assert.match(source,/\['market'.*88/);assert.match(source,/\['artisan-quarter'.*72/);
 assert.match(source,/ShaderMaterial/);assert.match(source,/Cemetery ofrenda incense smoke/);
 const neighborhood=await read('../src/world/neighborhood.ts');
 assert.match(neighborhood,/createAmbientMotion\(dynamic\)/);assert.match(neighborhood,/if\(motion\).*ambientMotion\.update\(time,true\)/);
 assert.match(neighborhood,/uPaperTime/);assert.match(neighborhood,/transformed\.x \+= sin/);
});

test('cathedral fireworks require an explicit rally-completion trigger and are replayable',async()=>{
 const fx=await read('../src/world/rally-fireworks.ts');
 assert.match(fx,/trigger\(now:number\)/);assert.match(fx,/elapsed>=20/);assert.match(fx,/InstancedMesh/);assert.match(fx,/firework trails/);
 const rally=await read('../src/mathsrally/main.ts');assert.match(rally,/math-bridge-complete/);
 const main=await read('../src/main.ts');assert.match(main,/world\?\.triggerRallyFireworks\(\)/);
});
