import test from 'node:test';import assert from 'node:assert/strict';
import {normaliseVisit,readVisit,writeVisit,checkpointForPosition,visitKey} from '../src/visit-checkpoint.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('restore accepts only named checkpoints and discards coordinates, flights and playback',()=>{
 const a=normaliseVisit({version:1,world:'afterlife',checkpoint:'portal',position:[NaN,38,-28],playing:true,settings:{quality:'invalid'},discovered:['afterlife:bakery','unknown','afterlife:bakery']});
 assert.equal(a.checkpoint,'terrace');assert.equal(a.settings.quality,'auto');assert.deepEqual(a.discovered,['afterlife:bakery']);assert.equal('position' in a,false);assert.equal('playing' in a,false);
 assert.equal(normaliseVisit({version:2}),null);assert.equal(normaliseVisit({version:1,checkpoint:'locked-room'}).checkpoint,'street');
});
test('checkpoint capture requires nearby position on the same floor',()=>{
 const p=[{id:'study',position:[0,5,0]}];assert.equal(checkpointForPosition({x:0,y:1.75,z:0},p),null);assert.equal(checkpointForPosition({x:0,y:5,z:0},p),'study');assert.equal(checkpointForPosition({x:20,y:5,z:0},p),null);
});
test('visit round trips and backups preserve existing activities and discoveries',()=>{
 const storage=memory(),visit={version:1,world:'living',checkpoint:'west-study',settings:{quality:'low',motion:false,challenges:true},discovered:['living:west-study']};
 assert.ok(writeVisit(storage,visit));assert.deepEqual(readVisit(storage),normaliseVisit(visit));
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 const combined=mergeBackups(snap({visit,found:['story']}),snap({visit:{...visit,discovered:['afterlife:cafe']},project:{completed:['math']},found:['math']}));storeBackup(storage,combined);
 assert.equal(readVisit(storage).checkpoint,'west-study');assert.deepEqual(readVisit(storage).discovered,['living:west-study','afterlife:cafe']);assert.deepEqual(combined.data.found,['story','math']);assert.ok(combined.data.project.completed.includes('math'));
 storeBackup(storage,snap({found:['story']}));assert.equal(readVisit(storage).checkpoint,'west-study','legacy backup cannot erase safe visit');
 storage.setItem(visitKey,'broken');assert.equal(readVisit(storage),null);assert.equal(writeVisit({setItem(){throw Error();}},visit),false);
});

test('retired workshop checkpoints resume at the artisan courtyard without losing the visit',()=>{
 for(const id of ['pottery-studio','alebrije-workshop','luthier-home']){const v=normaliseVisit({version:1,world:'living',checkpoint:id,discovered:['living:'+id]});assert.equal(v.checkpoint,'artisan-courtyard');assert.deepEqual(v.discovered,['living:artisan-courtyard']);}
});
