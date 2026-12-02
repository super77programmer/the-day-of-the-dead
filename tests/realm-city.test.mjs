import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {createDeferredRealm} from '../src/world/deferred-realm.mjs';
import {afterlifeStopOrder} from '../src/afterlife-journey.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {underworldArrivalFrame} from '../src/world/celebration-motion.mjs';
import {afterlifeTourFrames,afterlifeTourPose} from '../src/world/afterlife-layout.mjs';

test('dormant realm does no geometry work; first entry replays latest remembrance state exactly once',()=>{
 let built=0,updates=0,disposed=0;const received=[];
 const r=createDeferredRealm(()=>{
  built++;
  return {setVisible:v=>received.push(['visible',v]),setConnection:v=>received.push(['memory',v]),setLanternName:v=>received.push(['name',v]),update:()=>updates++,dispose:()=>disposed++};
 },{places:afterlifePlaces});
 assert.equal(r.places.length,afterlifePlaces.length);
 r.setVisible(false);r.update(1);r.setConnection(.2);r.setConnection(.9);r.setLanternName('Abuela');
 assert.equal(built,0);assert.equal(updates,0);
 r.setVisible(true);r.setVisible(false);r.setVisible(true);r.update(2);
 assert.equal(built,1);assert.equal(updates,1);
 assert.deepEqual(received.slice(0,2),[['memory',.9],['name','Abuela']]);
 r.dispose();assert.equal(disposed,1);assert.equal(r.loaded,false);
});

test('cinematic and skipped arrival share the first named safe checkpoint and Grand Opera scope',()=>{
 assert.deepEqual(afterlifeStopOrder,['terrace','concert']);
 assert.deepEqual(afterlifePlaces.map(p=>p.id),['terrace','sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','lantern-court','panteon-hill','foyer','court','waterfalls','concert','upper-galleries','sky-crown']);
 const end=underworldArrivalFrame(32),stop=afterlifePlaces[0];
 assert.equal(end.done,true);assert.equal(end.stage,'arrival');
 assert.deepEqual(end.camera,stop.position);assert.deepEqual(end.look,stop.look);assert.equal(end.escort,0);
 let last=underworldArrivalFrame(28);
 for(let n=1;n<=400;n++){
  const next=underworldArrivalFrame(28+n/100);
  assert.ok(Math.hypot(...next.camera.map((v,i)=>v-last.camera[i]))<.1);
  last=next;
 }
});

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));

test('World of the Dead integrates the Grand Opera, multi-level galleries, Spirit Street, and Día de Muertos theme',()=>{
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());
 for(const name of ['World of the Dead Arrival Terrace','Grand Afterlife Plaza','Teatro de los Recuerdos · indoor opera house','Afterlife marigold waterfalls','Gran Alebrije Guardián','Remembered loved one receiving the lantern','El Mirador · Sky Overlook','Mirador de las Cascadas','Calle de los Espíritus','Colonial shop bakery','Spirit Street citizen 1','Opera Sky Crown Belvedere']){
  assert.ok(scene.getObjectByName(name),name);
 }
 const elder=scene.getObjectByName('Remembered loved one receiving the lantern');
 assert.match(elder.userData.character,/silver braids/);
 world.setVisible(true);
 world.update(1,true,1,1,0,1,new T.Vector3(58,83.75,-120),0);
 assert.ok(world.npcSpaces().length>=17);
 assert.ok(afterlifeTourFrames.length>=18);
 const startPose=afterlifeTourPose(0),endPose=afterlifeTourPose(1);
 assert.deepEqual(endPose.position,afterlifePlaces.find(p=>p.id==='concert').position);
 assert.ok(startPose.position.every(Number.isFinite));
 world.dispose();
 assert.equal(scene.children.length,0);
});

test('realm switch is completely covered, reversible, and skipped crossings reveal only the destination',async()=>{
 const {realmFrame}=await import('../src/world/realm-state.mjs');
 assert.deepEqual(realmFrame(false,false),{afterlife:false,veil:0});
 assert.equal(realmFrame(false,true,9.49).afterlife,false);
 assert.deepEqual(realmFrame(false,true,9.5),{afterlife:true,veil:1});
 assert.equal(realmFrame(false,true,9.51).afterlife,true);
 assert.deepEqual(realmFrame(true,false,32),{afterlife:true,veil:0});
 assert.deepEqual(realmFrame(true,true,9.5),{afterlife:true,veil:0},'a direct checkpoint interruption clears the crossing veil');
 assert.deepEqual(realmFrame(false,false,32),{afterlife:false,veil:0});
 for(const time of [0,9,9.5,10,32]){const {veil}=realmFrame(false,true,time);assert.ok(veil>=0&&veil<=1);}
});
