import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeDistricts,inAfterlifeDistrict,districtBlocked} from '../src/world/afterlife-layout.mjs';
import {createProjectAdventure,projectGames} from '../src/project-games.mjs';
import {keepAfterlifeAnswer,readAfterlifeProgress,afterlifeQuests} from '../src/afterlife-quests.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';
const memory=()=>{const data=new Map();return{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
test('a student can discover any subject first and resume each place independently',()=>{const storage=memory(),a=createProjectAdventure(storage);a.start();for(const id of ['anatomy','culture','story']){const step=a.step(id);assert.equal(a.unlocked(id),true);assert.equal(a.choose(id,step.kind==='bone'?step.bone:step.correct),'correct');assert.ok(a.nextStep(id));}const b=createProjectAdventure(storage);for(const id of ['anatomy','culture','story'])assert.equal(b.round(id),1);assert.equal(b.round('math'),0);assert.equal(projectGames.length,9);});

test('each new shop has an open doorway, a reachable interior and solid side walls',()=>{for(const d of afterlifeDistricts){for(let z=d.z+3.8;z>=d.z;z-=.1){assert.equal(inAfterlifeDistrict(d.x,z),true);assert.equal(districtBlocked(d.x,z),false);}assert.equal(districtBlocked(d.x-4,d.z),true);assert.equal(districtBlocked(d.x,d.z-4),true);}});
test('Afterlife discoveries reject wrong answers, persist and survive merged backups',()=>{const s=memory();assert.equal(keepAfterlifeAnswer(s,'bakery',0),false);assert.equal(keepAfterlifeAnswer(s,'bakery',afterlifeQuests.bakery.correct),true);assert.deepEqual(readAfterlifeProgress(s),['bakery']);const a=normaliseBackup({application:'dia-de-muertos',version:1,data:{afterlife:['bakery']}}),b=normaliseBackup({application:'dia-de-muertos',version:1,data:{afterlife:['cafe','fake']}});storeBackup(s,mergeBackups(a,b));assert.deepEqual(readAfterlifeProgress(s),['bakery','cafe']);});
