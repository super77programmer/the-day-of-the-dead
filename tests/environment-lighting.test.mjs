import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ENVIRONMENT_LIGHTING,validateAllLightingEnvironments} from '../src/world/environment-lighting.mjs';

test('all authored environment lighting configurations are persistent and pre-arrival ready',()=>{
  const results=validateAllLightingEnvironments();
  assert.ok(results.length>=8,'production environments are represented');
  assert.ok(results.every(result=>result.valid),JSON.stringify(results.filter(result=>!result.valid)));
  for(const config of Object.values(ENVIRONMENT_LIGHTING)){
    assert.equal(config.persistent,true);
    assert.equal(config.preArrivalReady,true);
    assert.equal(config.activateOnArrival,false);
  }
});

test('lighting source keeps city visibility spatial rather than arrival-progress gated',async()=>{
  const neighborhood=await readFile(new URL('../src/world/neighborhood.ts',import.meta.url),'utf8');
  const lane=await readFile(new URL('../src/world/light-lane.ts',import.meta.url),'utf8');
  const runtime=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
  assert.match(neighborhood,/e\.o\.visible=!cull\|\|\(\(!inClosedRoom\|\|!e\.isFar\)&&canSee/);
  assert.doesNotMatch(neighborhood,/baseVis=!e\.isCity\|\|progress>=\.157/);
  assert.match(lane,/let started=false,lastTime=0,animTime=0,lightUp=1/);
  assert.match(runtime,/world\.lightLane\.prewarm\(\);world\.hero\.prewarm\(\)/);
  assert.match(runtime,/validateLightingEnvironment\('afterlife-city'\)/);
});

test('persistent light budgets stay within one shadow caster and four bounded practicals',()=>{
  assert.deepEqual(ENVIRONMENT_LIGHTING['living-town'].shadowCasters,{high:1,low:0});
  assert.equal(ENVIRONMENT_LIGHTING['living-town'].practicalPointLightPool,4);
  assert.deepEqual(ENVIRONMENT_LIGHTING['afterlife-city'].shadowCasters,{high:0,low:0});
  assert.equal(ENVIRONMENT_LIGHTING['afterlife-city'].practicalPointLightPool,0);
});
