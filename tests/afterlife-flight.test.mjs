import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeFlightDuration,afterlifeFlightPose} from '../src/world/afterlife-flight.mjs';
import {createCrossingClock} from '../src/crossing-clock.mjs';
import {skyCrownFinale} from '../src/world/afterlife-concert.mjs';
import {readFileSync} from 'node:fs';

test('the flight opens wide and holds exactly that exterior composition at both widths',()=>{
 for(const aspect of [1440/900,390/844]){
  const start=afterlifeFlightPose(0,aspect);
  assert.deepEqual(start.position,skyCrownFinale.position);
  assert.deepEqual(start.look,skyCrownFinale.target);
  assert.ok(start.look[1]>100&&start.position[2]>0,'stand outside the opera, without looking down at its roof');
  for(let i=0;i<=700;i++){
   const pose=afterlifeFlightPose(i/10,aspect);
   assert.ok(pose.position.every(Number.isFinite)&&pose.look.every(Number.isFinite));
   assert.deepEqual(pose.position,start.position);
   assert.deepEqual(pose.look,start.look);
   assert.equal(pose.fov,start.fov);
  }
 }
 assert.equal(afterlifeFlightPose(-1).progress,0);
 assert.equal(afterlifeFlightPose(999).progress,1);
});

test('starting the flight sets the wide pose before the first scheduled render',()=>{
 const source=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 const start=source.slice(source.indexOf('    startSkyFlight(){'),source.indexOf('    pauseSkyFlight('));
 assert.match(start,/afterlifeFlightPose\(0,camera\.aspect\)[\s\S]*camera\.position\.fromArray\(pose\.position\)[\s\S]*camera\.lookAt\(target\)[\s\S]*scheduleTick\(\)/);
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(main,/function advanceJourney[^\n]+\n if\(!world\|\|world\.skyFlightActive\|\|/, 'other tours cannot replace the still pose');
});

test('flight timing can pause and resume without advancing in the background',()=>{
 const clock=createCrossingClock(afterlifeFlightDuration,0,true);assert.equal(clock.sample(5000),5);
 clock.setRunning(false,5000);assert.equal(clock.sample(25000),5);
 clock.setRunning(true,25000);assert.equal(clock.sample(30000),10);
});
