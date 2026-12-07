import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeActivities,normaliseActivities,activityDone,BEATS} from '../src/afterlife-activities.mjs';
import {afterlifeChapters,createAfterlifeJourney,afterlifeJourneyKey,normaliseAfterlifeJourney} from '../src/afterlife-journey.mjs';
import {normaliseBackup,mergeBackups} from '../src/journey-backup.mjs';
import {underworldRecipientWalk,underworldEscortFrame} from '../src/world/celebration-motion.mjs';
import {operaParterreFloorAt} from '../src/world/opera-layout.mjs';

const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const run=(id,inputs,state=afterlifeActivities[id].initial())=>inputs.reduce((s,input)=>afterlifeActivities[id].reduce(s,input).state,state);

test('Grand Opera Afterlife keeps only terrace and concert activities with nothing forced after entering the opera theater',()=>{
 assert.deepEqual(Object.keys(afterlifeActivities),['terrace','concert']);
 assert.deepEqual(afterlifeChapters.map(c=>c.id),['terrace','concert']);
 for(const id of ['terrace','concert']){
  const a=afterlifeActivities[id],start=a.initial();
  assert.equal(a.done(start),false,id+' starts unfinished');
  assert.ok(a.view(start).prompt.length>40);
  assert.equal(a.reduce(start,'nonsense').state,start);
 }
 assert.equal(run('terrace',['give:']).given,true);
 assert.equal(run('terrace',['give:  <b>Ana María de la Luz Hernández</b> ']).name.length<=24,true);
 assert.doesNotMatch(run('terrace',['give:<img>']).name,/[<>]/);
 assert.equal(run('concert',Array(10).fill('beat')).beats,BEATS);
 assert.equal(activityDone('concert',run('concert',['beat'])),true);
});

test('Grand Opera activity results persist, repair damaged state, and survive backup merges',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage,{rememberDedication:()=>true});
 assert.equal(model.act('concert','beat').ok,false,'concert waits until terrace handoff');
 assert.equal(model.act('terrace','give:Abuela Rosa').done,true);
 assert.equal(model.act('concert','beat').done,true);
 assert.ok(model.finished);
 const again=createAfterlifeJourney(storage,{restoreDedication:true});
 assert.ok(again.finished);
 assert.equal(again.activities.terrace.name,'Abuela Rosa');
 assert.equal(again.activity('concert').done,true);
 const damaged=normaliseActivities({concert:{beats:'x'},extra:{a:1}});
 assert.equal(damaged.concert.beats,0);
 assert.equal('extra' in damaged,false);
 assert.equal(normaliseAfterlifeJourney({version:1,completed:['terrace']}).activities.terrace.given,false);
 const snap=story=>normaliseBackup({application:'dia-de-muertos',version:1,data:{story}}),full=JSON.parse(storage.getItem(afterlifeJourneyKey));
 const merged=mergeBackups(snap(full),snap({version:1,completed:['terrace'],activities:{terrace:{given:true,name:'Tío'}}}));
 assert.equal(merged.data.story.completed.length,2);
 assert.equal(merged.data.story.activities.terrace.name,'Tío');
});

test('remembered loved one walks along the sloped Grand Opera parterre floor without sinking into the aisle',()=>{
 let maxLift=0;
 for(let p=0;p<=1;p+=0.02){
  const walk=underworldRecipientWalk(p);
  const lift=operaParterreFloorAt(walk.x,walk.z);
  maxLift=Math.max(maxLift,lift);
  assert.ok(Math.abs(walk.y-(82.08+lift))<1e-6,`walk y=${walk.y} matches sloped floor lift ${lift} at z=${walk.z}`);
 }
 assert.ok(maxLift>0.5,`aisle rises significantly inside Grand Opera (max lift ${maxLift.toFixed(2)} m)`);
 const seatEscort=underworldEscortFrame(45.5);
 assert.ok(seatEscort.camera[1]>83.5,`seated/arriving escort camera tracks parterre height (y=${seatEscort.camera[1].toFixed(2)})`);
});
