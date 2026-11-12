import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeActivities,afterlifeActivityIds,normaliseActivities,activityDone,BEATS} from '../src/afterlife-activities.mjs';
import {afterlifeChapters,createAfterlifeJourney,afterlifeJourneyKey,normaliseAfterlifeJourney} from '../src/afterlife-journey.mjs';
import {normaliseBackup,mergeBackups} from '../src/journey-backup.mjs';
import {walkthrough} from './helpers/afterlife-walkthrough.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const run=(id,inputs,state=afterlifeActivities[id].initial())=>inputs.reduce((s,input)=>afterlifeActivities[id].reduce(s,input).state,state);

test('every Afterlife stop has its own activity with a different kind of interaction',()=>{
 assert.deepEqual([...afterlifeActivityIds].sort(),afterlifeChapters.map(c=>c.id).sort());
const titles=new Set(afterlifeActivityIds.map(id=>afterlifeActivities[id].title));assert.equal(titles.size,15);
const verbs=new Set(afterlifeActivityIds.map(id=>walkthrough[id][0].split(':')[0]));assert.equal(verbs.size,15,'fifteen different first actions');
 for(const id of afterlifeActivityIds){const a=afterlifeActivities[id],start=a.initial();assert.equal(a.done(start),false,id+' starts unfinished');assert.ok(a.view(start).prompt.length>50);assert.equal(a.reduce(start,'nonsense').state,start);assert.ok(a.done(run(id,walkthrough[id])),id+' finishes');assert.deepEqual(a.normalise(run(id,walkthrough[id])),run(id,walkthrough[id]));}
 assert.ok(afterlifeActivityIds.filter(id=>/candle/i.test(afterlifeActivities[id].title)).length===0);
});

test('activities teach through their rules: order, sorting, limits and optional privacy',()=>{
 const bake=afterlifeActivities.bakery;let r=bake.reduce(bake.initial(),'bake:sugar');assert.equal(r.state.step,0);assert.match(r.message,/First: knead/);
 r=bake.reduce(run('bakery',['bake:knead']),'bake:knead');assert.match(r.message,/already/);
 const sort=afterlifeActivities.waterfalls;r=sort.reduce(sort.initial(),'sort:vigil:story');assert.equal(r.state.sorted.length,0);assert.match(r.message,/Not quite.*really do/);
 const bouquet=afterlifeActivities['flower-shop'];let s=run('flower-shop',['stem:cempasuchil','stem:nube','stem:alheli','stem:gladiola']);assert.equal(s.stems.length,3);assert.equal(bouquet.reduce(run('flower-shop',['stem:nube']),'lay').state.laid,false);
 s=run('flower-shop',['stem:nube'],s);assert.deepEqual(s.stems,['cempasuchil','alheli']);
 assert.equal(run('terrace',['give:']).given,true);assert.equal(run('terrace',['give:  <b>Ana María de la Luz Hernández</b> ']).name.length<=24,true);assert.doesNotMatch(run('terrace',['give:<img>']).name,/[<>]/);
 assert.equal(run('concert',Array(20).fill('beat')).beats,BEATS);
 assert.equal(run('cafe',['promise:story']).promise,'');const keep=run('customs',['keep:toy','keep:guitar']);assert.equal(keep.keepsake,'guitar');
 const papel=run('spirit-street',['design:sun']);assert.equal(activityDone('spirit-street',papel),false);assert.equal(activityDone('spirit-street',run('spirit-street',['paper:morado'],papel)),true);
});

test('activity results are saved, repaired when damaged, and survive backup merges',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);assert.equal(model.act('overlook','find:photo').ok,false,'later stops stay locked');
 for(const chapter of afterlifeChapters){let last;for(const input of walkthrough[chapter.id])last=model.act(chapter.id,input);assert.equal(last.done,true);assert.ok(model.completed.includes(chapter.id));}
 const again=createAfterlifeJourney(storage);assert.ok(again.finished);assert.equal(again.activities.terrace.name,'Abuela Rosa');assert.equal(again.activities['alebrije-gallery'].feature,'wings');assert.equal(again.activity('bakery').done,true);
 const damaged=normaliseActivities({bakery:{step:99},concert:{beats:'x'},customs:{keepsake:'crown'},'flower-shop':{stems:['nube'],laid:true},cafe:null,extra:{a:1}});
 assert.equal(damaged.bakery.step,5);assert.equal(damaged.concert.beats,0);assert.equal(damaged.customs.keepsake,'');assert.equal(damaged['flower-shop'].laid,false);assert.equal(damaged.cafe.drink,'');assert.equal('extra' in damaged,false);
 assert.equal(normaliseAfterlifeJourney({version:1,completed:['terrace']}).activities.terrace.given,false,'older saves load');
 const snap=story=>normaliseBackup({application:'dia-de-muertos',version:1,data:{story}}),full=JSON.parse(storage.getItem(afterlifeJourneyKey));
 const merged=mergeBackups(snap(full),snap({version:1,completed:['terrace'],activities:{terrace:{given:true,name:'Tío'}}}));assert.equal(merged.data.story.completed.length,15);assert.equal(merged.data.story.activities.bakery.step,5);assert.equal(merged.data.story.activities.terrace.name,'Tío');
});

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
test('the realm shows each activity result at its stop and removes nothing a visitor made',async()=>{
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
 const {createAfterlifeActivityProps,fallsLanterns}=await import(await sourceURL(new URL('../src/world/afterlife-activity-props.ts',import.meta.url).pathname));
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const root=new T.Group(),props=createAfterlifeActivityProps(root,createPalette());const named=name=>{let hit;root.traverse(o=>{if(o.name===name)hit=o;});assert.ok(hit,name);return hit;};
 props.apply(normaliseActivities(null),true);assert.equal(props.shown(),0);
 for(const name of ['Found photograph','Keepsake · handwritten recipe book','Visitor papel picado strand','Crossed dough bones','Alebrije wings','Visitor cup','Visitor promise note','Sorted-answer sky lantern 1'])assert.equal(named(name).visible,false,name+' hidden before the activity');
 const states=normaliseActivities(null);let previous=0;
 for(const chapter of afterlifeChapters){states[chapter.id]=walkthrough[chapter.id].reduce((s,input)=>afterlifeActivities[chapter.id].reduce(s,input).state,states[chapter.id]);props.apply(states,true);if(chapter.id!=='terrace'){assert.ok(props.shown()>previous,chapter.id+' changes the realm');previous=props.shown();}}
 for(const name of ['Found photograph','Found candles','Found decorated grave','Keepsake · handwritten recipe book','Visitor papel picado strand','Crossed dough bones','Sugar dusting','Bouquet stem · nube','Alebrije wings','Visitor cup','Visitor promise note','Sorted-answer sky lantern 4'])assert.equal(named(name).visible,true,name);
 for(const name of ['Keepsake · small guitar','Alebrije antlers','Bouquet stem · gladiola'])assert.equal(named(name).visible,false,name);
 assert.equal(named('Petal path · nube').visible,true);assert.equal(named('Petal path · gladiola').visible,false);assert.ok(named('Clap lantern 8').children[0].material.emissiveIntensity>.5);
 const carving=named('Visitor alebrije carving');const colours=new Set();carving.traverse(o=>{if(o.isMesh&&o.visible)colours.add(o.material.color.getHexString());});assert.ok(colours.size>=4,'body and pattern colours differ');
 props.update(1,true);props.update(1.05,true);assert.ok(Math.abs(named('Sorted-answer sky lantern 2').position.y-fallsLanterns[1][1])<.3);
 states.customs={keepsake:'guitar'};props.apply(states,true);assert.equal(named('Keepsake · small guitar').visible,true);assert.equal(named('Keepsake · handwritten recipe book').visible,false);props.dispose();
});
