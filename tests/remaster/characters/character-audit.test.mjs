import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

// --- Headless stub so three.js and scene modules import without GL/renderer ---
const context=new Proxy(
  {createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>{o[k]=v;return true;}},
);
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

import {createCharacter,CharacterBatch} from '../../../src/remaster/characters/character-factory.ts';
import {createAnimator,DEFAULT_CLIPS} from '../../../src/remaster/characters/character-animation.ts';
import {registerCharacter,buildRoomBatch,totalDrawCalls,totalMeshCount,allMetrics} from '../../../src/remaster/characters/character-registry.ts';

test('characters: every visible character has a real face, correct proportions, animation, and <=6 draw calls',()=>{
  // --- 1. Build individual characters and measure metrics ---
  const adult=createCharacter('abuela-elder','adult',{feminine:true,variant:0,paint:true});
  const adultMale=createCharacter('abuelo-elder','adult',{feminine:false,variant:2});
  const child=createCharacter('niña','child',{feminine:true,variant:1});
  const child2=createCharacter('niño','child',{feminine:false,variant:3});

  const chars=[adult,adultMale,child,child2];

  // --- 2. Character count ---
  assert.equal(chars.length,4,'four test characters built');

  // --- 3. Proportions: adults 1.6-1.8 m, children 1.0-1.3 m ---
  for(const c of chars){
    if(c.metrics.role==='adult'){
      assert.ok(c.metrics.height>=1.6&&c.metrics.height<=1.8,`${c.metrics.id} adult height ${c.metrics.height}m out of 1.6-1.8 m`);
    }else{
      assert.ok(c.metrics.height>=1.0&&c.metrics.height<=1.3,`${c.metrics.id} child height ${c.metrics.height}m out of 1.0-1.3 m`);
    }
  }

  // --- 4. Face parts present (eyes, brows, mouth, nose, ears, hair) ---
  for(const c of chars){
    const fp=c.metrics.faceParts;
    assert.ok(fp.eyes,`${c.metrics.id} missing eyes`);
    assert.ok(fp.brows,`${c.metrics.id} missing brows`);
    assert.ok(fp.mouth,`${c.metrics.id} missing mouth`);
    assert.ok(fp.nose,`${c.metrics.id} missing nose`);
    assert.ok(fp.ears,`${c.metrics.id} missing ears`);
    assert.ok(fp.hair,`${c.metrics.id} missing hair`);
  }

  // --- 5. Animation clips present ---
  const required=['idle-breathing','head-turn','gesture'];
  for(const c of chars){
    for(const clip of required){assert.ok(c.metrics.animationClips.includes(clip),`${c.metrics.id} missing animation clip ${clip}`);}
  }

  // --- 6. Triangle budget: hero <= 15000, background <= 4000 (planning ranges) ---
  for(const c of chars){
    assert.ok(c.metrics.triangleCount<=15000,`${c.metrics.id} triangle count ${c.metrics.triangleCount} exceeds hero budget 15000`);
    assert.ok(c.metrics.triangleCount>=100,`${c.metrics.id} triangle count ${c.metrics.triangleCount} too low`);
  }

  // --- 7. Batch: all characters in 4 draw calls regardless of count ---
  const batch=new CharacterBatch();
  batch.initFromTemplates(); // templates already built
  for(const c of chars){batch.add(c,batch.root);}
  assert.equal(batch.drawCalls,4,'batch draw calls must be 4 (heads, faces, bodies, limbs)');
  assert.equal(batch.meshCount,4,'batch mesh count must be 4 InstancedMesh');
  assert.ok(batch.drawCalls<=6,'whole character set must add <= 6 draw calls');

  // --- 8. Animator: CPU pose, no extra draw calls ---
  const animators=chars.map((_,i)=>createAnimator(i));
  const m=new T.Matrix4();
  animators[0].pose(m,0.016);
  assert.ok(m.elements.some(v=>v!==0&&v!==1),'animator produces a non-identity matrix');
  assert.equal(DEFAULT_CLIPS.length,3,'three default animation clips');

  // --- 9. Registry: register characters for rooms, build batches ---
  registerCharacter({room:'bedroom',id:'bedroom-abuela',role:'adult',position:[0,0,0],yaw:0,options:{feminine:true,variant:0,paint:true}});
  registerCharacter({room:'family-house',id:'family-member',role:'adult',position:[1,0,0],yaw:0.3,options:{feminine:false,variant:2}});
  registerCharacter({room:'playroom-equivalent',id:'child-player',role:'child',position:[-1,0,0],yaw:-0.2,options:{feminine:true,variant:1}});
  // Note: 'playroom-equivalent' is not a CharacterRoom type; registry accepts it at runtime via Map.

  const bedroomBatch=buildRoomBatch('bedroom');
  assert.ok(bedroomBatch,'bedroom batch built');
  assert.equal(bedroomBatch.drawCalls,4,'room batch draw calls = 4');
  assert.ok(totalDrawCalls()<=6,'total draw calls added by characters <= 6');

  // --- 10. Metrics export ---
  const metrics=allMetrics();
  assert.ok(metrics.length>0,'metrics exported for at least one character');
  for(const met of metrics){
    assert.ok(met.faceParts.eyes&&met.faceParts.brows&&met.faceParts.mouth&&met.faceParts.nose&&met.faceParts.ears&&met.faceParts.hair,`metric face parts incomplete for ${met.id}`);
    assert.ok(met.animationClips.includes('idle-breathing'),`metric animation clips missing idle-breathing for ${met.id}`);
  }

  // Print audit table for before/after records.
  console.log('Character audit table:');
  console.log('id                    role    height(m)  triangles  drawCalls  eyes brows mouth nose ears hair  clips');
  for(const met of metrics){
    const fp=met.faceParts;
    console.log(`${met.id.padEnd(20)}${met.role.padEnd(7)}${String(met.height).padEnd(9)}${String(met.triangleCount).padEnd(10)}${String(met.drawCalls).padEnd(10)}${String(fp.eyes).padEnd(6)}${String(fp.brows).padEnd(6)}${String(fp.mouth).padEnd(7)}${String(fp.nose).padEnd(6)}${String(fp.ears).padEnd(6)}${fp.hair}  ${met.animationClips.join(',')}`);
  }
  console.log(`Total characters: ${metrics.length}`);
  console.log(`Total draw calls added: ${totalDrawCalls()}`);
  console.log(`Total mesh count: ${totalMeshCount()}`);
});
