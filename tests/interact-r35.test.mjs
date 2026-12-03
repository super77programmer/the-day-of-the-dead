import test from 'node:test';
import assert from 'node:assert/strict';
import {DISTRICTS} from '../src/interact/catalog.mjs';
import {createDriveModel,createInteractionInput,createInteractionSystem} from '../src/interact/system.mjs';

test('each named district NPC opens a short branching tree and marks its goal progress',()=>{
  const system=createInteractionSystem();
  for(const [id,district] of Object.entries(DISTRICTS)){
    const opening=system.talk(id);assert.equal(opening.name,district.npc.name);assert.ok(opening.choices.length>=2&&opening.choices.length<=3);
    assert.ok(system.talk(id,0).finished);
  }
  assert.ok(system.goal('artisans'));
  assert.equal(system.goal('artisans').missing.includes('mask-viewed'),false);
  assert.equal(system.goal('workshops').missing.includes('wings-story'),false);
});

test('E input invokes only a nearby actionable target and ignores repeats until release',()=>{
  const system=createInteractionSystem(),seen=[];const input=createInteractionInput({system,getTarget:()=>({kind:'object',id:'gate-candle',position:{x:0,z:0},playerPosition:{x:1,z:0}}),onResult:x=>seen.push(x)});
  assert.equal(input.keydown({code:'KeyE',repeat:false}),true);assert.equal(input.keydown({code:'KeyE',repeat:true}),false);assert.equal(seen[0].type,'light-candle');
  input.keyup({code:'KeyE'});assert.equal(input.keydown({code:'KeyE',repeat:false}),true);assert.equal(seen[1].type,'already-used');
});

test('pickups, lantern purchase, usable props and district goals are stateful and proximity-checked',()=>{
  const system=createInteractionSystem();
  assert.equal(system.interact({id:'market-lantern',position:{x:0,z:0},playerPosition:{x:8,z:0}}),null);
  assert.equal(system.interact({id:'market-lantern',position:{x:0,z:0},playerPosition:{x:0,z:0}}).type,'unavailable');
  system.interact({id:'market-token',position:{},playerPosition:{}});
  assert.equal(system.interact({id:'market-lantern',position:{},playerPosition:{}}).type,'buy-lantern');
  assert.equal(system.inventory()['market-token'],0);
  system.interact({id:'gate-candle',position:{},playerPosition:{}});
  assert.equal(system.goal('cemetery').complete,true);
  system.interact({id:'bread-basket',position:{},playerPosition:{}});system.talk('barrio');system.talk('barrio',1);
  assert.equal(system.goal('barrio').complete,true);
});

test('arcade car accelerates, steers, brakes, and stays finite under frame spikes',()=>{
  const car=createDriveModel();for(let i=0;i<120;i++)car.step({throttle:1,steer:.6},1/60);
  assert.ok(car.state.speed>0&&car.state.speed<=13);assert.notEqual(car.state.yaw,0);assert.ok(Number.isFinite(car.state.x));
  car.step({throttle:0,steer:0},1);assert.ok(car.state.speed<13);car.stop();assert.equal(car.state.speed,0);
});
