import test from 'node:test';import assert from 'node:assert/strict';
import {normaliseVisit,readVisit,writeVisit,checkpointForPosition,directPlaceForCheckpoint,visitKey} from '../src/visit-checkpoint.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};

test('restore accepts only named checkpoints and discards coordinates, flights and playback',()=>{
 const a=normaliseVisit({version:1,world:'afterlife',checkpoint:'portal',position:[NaN,38,-28],playing:true,settings:{quality:'invalid'},discovered:['afterlife:concert','unknown','afterlife:concert']});
 assert.equal(a.checkpoint,'terrace');assert.equal(a.settings.quality,'auto');assert.deepEqual(a.discovered,['afterlife:concert']);assert.equal('position' in a,false);assert.equal('playing' in a,false);
 assert.equal(normaliseVisit({version:2}),null);assert.equal(normaliseVisit({version:1,checkpoint:'locked-room'}).checkpoint,'street');
});

test('checkpoint capture requires nearby position on the same floor',()=>{
 const p=[{id:'study',position:[0,5,0]}];assert.equal(checkpointForPosition({x:0,y:1.75,z:0},p),null);assert.equal(checkpointForPosition({x:0,y:5,z:0},p),'study');assert.equal(checkpointForPosition({x:20,y:5,z:0},p),null);
});

test('visit round trips and backups preserve existing activities and discoveries',()=>{
 const storage=memory(),visit={version:1,world:'living',checkpoint:'west-study',settings:{quality:'low',motion:false,challenges:true},discovered:['living:west-study']};
 assert.ok(writeVisit(storage,visit));assert.deepEqual(readVisit(storage),normaliseVisit(visit));
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 const combined=mergeBackups(snap({visit,found:['story']}),snap({visit:{...visit,discovered:['afterlife:concert']},project:{completed:['math']},found:['math']}));storeBackup(storage,combined);
 assert.equal(readVisit(storage).checkpoint,'west-study');assert.deepEqual(readVisit(storage).discovered,['living:west-study','afterlife:concert']);assert.deepEqual(combined.data.found,['story','math']);assert.ok(combined.data.project.completed.includes('math'));
 storeBackup(storage,snap({found:['story']}));assert.equal(readVisit(storage).checkpoint,'west-study','legacy backup cannot erase safe visit');
 storage.setItem(visitKey,'broken');assert.equal(readVisit(storage),null);assert.equal(writeVisit({setItem(){throw Error();}},visit),false);
});

test('retired workshop and removed Afterlife checkpoints resume cleanly without crashing',()=>{
 for(const id of ['pottery-studio','alebrije-workshop','luthier-home']){const v=normaliseVisit({version:1,world:'living',checkpoint:id,discovered:['living:'+id]});assert.equal(v.checkpoint,'artisan-courtyard');assert.deepEqual(v.discovered,['living:artisan-courtyard']);}
 for(const id of ['overlook','missing-portal','old-plaza']){const v=normaliseVisit({version:1,world:'afterlife',checkpoint:id,discovered:['afterlife:'+id]});assert.equal(v.checkpoint,'terrace');assert.deepEqual(v.discovered,[]);}
 for(const id of ['sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','waterfalls','upper-galleries','sky-crown']){const v=normaliseVisit({version:1,world:'afterlife',checkpoint:id,discovered:['afterlife:'+id]});assert.equal(v.checkpoint,id);assert.deepEqual(v.discovered,['afterlife:'+id]);}
});

test('direct interior destinations are optional, validated and distinct from guided checkpoints',()=>{
 const legacy={version:1,world:'living',checkpoint:'artisan-courtyard',discovered:['living:artisan-courtyard']};
 const market=normaliseVisit({...legacy,directPlace:'memorial-market',discovered:['living:memorial-market','living:missing-room']});
 assert.equal(market.checkpoint,'artisan-courtyard','the guided return checkpoint stays available');
 assert.equal(market.directPlace,'memorial-market');
 assert.deepEqual(market.discovered,['living:memorial-market']);
 assert.equal('directPlace' in normaliseVisit(legacy),false,'legacy saves do not acquire a new destination');
 for(const directPlace of ['missing-room','__proto__',{id:'memorial-market'},null]){
  assert.equal('directPlace' in normaliseVisit({...legacy,directPlace}),false);
 }
 const afterlife=normaliseVisit({...legacy,world:'afterlife',checkpoint:'foyer',directPlace:'memorial-market'});
 assert.equal(afterlife.checkpoint,'foyer');assert.equal('directPlace' in afterlife,false);
 const guidedTomb=normaliseVisit({...legacy,checkpoint:'tomb'});
 const directTomb=normaliseVisit({...legacy,checkpoint:'tomb',directPlace:'tomb'});
 assert.equal(guidedTomb.checkpoint,'tomb');assert.equal('directPlace' in guidedTomb,false);
 assert.equal(directTomb.directPlace,'tomb','the optional field disambiguates direct and guided tomb visits');
});

test('direct interior saves survive storage and backup merging without replacing the guided fallback',()=>{
 const storage=memory(),visit={version:1,world:'living',checkpoint:'artisan-courtyard',directPlace:'memorial-market',discovered:['living:memorial-market']};
 assert.equal(writeVisit(storage,visit),true);
 assert.equal(readVisit(storage).directPlace,'memorial-market');
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 const restored=mergeBackups(snap({}),snap({visit,found:['story']}));
 storeBackup(storage,restored);
 assert.equal(readVisit(storage).directPlace,'memorial-market');
 assert.equal(readVisit(storage).checkpoint,'artisan-courtyard');
 assert.equal(writeVisit(storage,{...readVisit(storage),directPlace:undefined}),true);
 assert.equal('directPlace' in readVisit(storage),false,'returning to the guided route clears the direct destination');
 const combined=mergeBackups(snap({visit}),snap({visit:{version:1,world:'afterlife',checkpoint:'concert',discovered:['afterlife:concert']}}));
 assert.equal(combined.data.visit.directPlace,'memorial-market','merging discoveries preserves the current visit');
 assert.deepEqual(combined.data.visit.discovered,['living:memorial-market','afterlife:concert']);
});

test('direct visits yield to a different nearby route checkpoint but retain their interior destination',()=>{
 assert.equal(directPlaceForCheckpoint('memorial-market',null),'memorial-market','the far interior stays resumable');
 assert.equal(directPlaceForCheckpoint('memorial-market','artisan-courtyard'),undefined,'walking out to a guided stop replaces the market');
 assert.equal(directPlaceForCheckpoint('tomb','tomb'),'tomb','overlapping tomb IDs do not erase the explicit direct visit');
 assert.equal(directPlaceForCheckpoint('missing-room',null),undefined);
});
