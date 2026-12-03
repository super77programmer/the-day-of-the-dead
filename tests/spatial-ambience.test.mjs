import test from 'node:test';
import assert from 'node:assert/strict';
import {AMBIENT_ZONES,ambientZoneMix,plazaBandDuck} from '../src/city-audio-model.mjs';
import {publishWorldNightMix,worldNightMix} from '../src/world/audio-cycle.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

test('the procedural ambience has distinct spatial zones for all five requested landmarks',()=>{
  assert.deepEqual(AMBIENT_ZONES.map(zone=>zone.id),['market','plaza','church','canal','cemetery']);
  const anchors={market:[35,-55.8],plaza:[0,-46.8],church:[-46,15.5],canal:[21,-51.5],cemetery:[54,-31.8]};
  for(const [id,[x,z]] of Object.entries(anchors)){
    const weights=ambientZoneMix([x,1.75,z]);
    const strongest=weights.reduce((a,b)=>a.weight>b.weight?a:b);
    assert.equal(strongest.id,id,`${id} anchor should lead its local bed`);
    assert.ok(weights.find(zone=>zone.id===id).weight>.5,`${id} should dominate its anchor`);
    assert.ok(weights.every(zone=>zone.weight>=0&&zone.weight<=1));
  }
  assert.ok(ambientZoneMix([350,0,350]).every(zone=>zone.weight===0),'far-away positions remain quiet');
});

test('the band ducks nearby music only while enabled and fades back in with distance',()=>{
  assert.ok(plazaBandDuck([0,1.75,-46.8],true,true)<.6,'the band takes foreground at the plaza');
  assert.equal(plazaBandDuck([0,1.75,-46.8],false,true),1,'no band means no duck');
  assert.equal(plazaBandDuck([0,1.75,-46.8],true,false),1,'mute/zero volume means no duck');
  assert.ok(plazaBandDuck([0,1.75,-46.8],true,true)<plazaBandDuck([0,1.75,-30],true,true));
  assert.equal(plazaBandDuck([200,1.75,200],true,true),1,'outside the band zone the score is unchanged');
});

test('night ambience follows the world dusk-to-night mix and clamps invalid values',()=>{
  publishWorldNightMix(.24);assert.equal(worldNightMix(),.24);
  publishWorldNightMix(1.4);assert.equal(worldNightMix(),1);
  publishWorldNightMix(-.2);assert.equal(worldNightMix(),0);
  publishWorldNightMix(Number.NaN);assert.equal(worldNightMix(),0);
});

test('the world runtime publishes its live dusk-to-night lighting mix to the audio engine',async()=>{
  const source=await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)),'../src/world/runtime.ts'),'utf8');
  assert.match(source,/const nightMix=applyLivingMood\(hemi,sun,scene\.fog as T\.FogExp2,moodProgress,smoothMusicEnergy\);[\s\S]*?publishWorldNightMix\(moodNightMix\);/);
});
