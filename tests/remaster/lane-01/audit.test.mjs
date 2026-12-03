import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {sourceURL} from '../../helpers/source-loader.mjs';import {auditRoom} from './audit.mjs';
const source=new URL('../../../src/remaster/rooms/01-03/kit.ts',import.meta.url).pathname;const {buildLaneRooms,ROOM_SPECS}=await import(await sourceURL(source));
const proxy=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});if(!globalThis.document)globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>proxy})};
const expected=['01-family-room','02-bedroom','03-ofrenda-room'];
test('Lane 01 contains three purpose-built room identities and manually authored metric camera anchors',()=>{
 assert.deepEqual(ROOM_SPECS.map(x=>x.id),expected);
 for(const s of ROOM_SPECS){assert.ok(s.camera.position[1]>=1.55&&s.camera.position[1]<=1.75,`${s.id} camera height`);assert.ok(s.camera.fov>=55&&s.camera.fov<=65);assert.ok(s.camera.near>=.05&&s.camera.near<=.1);assert.ok(s.camera.target.some((v,i)=>v!==s.camera.position[i]),'camera has an explicit focal target');assert.equal(s.quality.high.maxDrawCalls,220);assert.equal(s.quality.low.maxDrawCalls,75);}
});
test('room surfaces are procedurally textured, windows framed and curtained, and lighting is bounded',()=>{
 const rooms=buildLaneRooms();try{for(const room of rooms){let floor=false,wall=false,curtain=false,window=false,lights=0,shadowLights=0;room.root.traverse(o=>{if(o.isLight){lights++;if(o.castShadow)shadowLights++;}if(!o.isMesh)return;const id=o.userData.semanticId,mats=Array.isArray(o.material)?o.material:[o.material],mapped=mats.some(m=>m.map||m.normalMap||m.roughnessMap);if(id==='architectural-floor')floor=mapped;if(id==='architectural-rear-wall')wall=mapped;if(id==='curtain')curtain=mapped;if(id==='window-glazing')window=mapped;});assert.ok(floor&&wall&&curtain&&window,room.spec.id+' has materialized floor, plaster, curtain and window view');assert.ok(lights<=3,room.spec.id+' respects compact light count');assert.ok(shadowLights<=1,room.spec.id+' uses at most one shadow light');}}
 finally{rooms.forEach(r=>r.dispose());}
});
test('featured characters have named face, hair, outfit, hands, feet and age silhouette parts',()=>{
 const rooms=buildLaneRooms();try{for(const room of rooms){const actor=room.root.getObjectByName('shaped face')?.parent;assert.ok(actor,room.spec.id+' includes an inhabited character');for(const name of ['eye white','pupil','eyebrow','nose silhouette','mouth','hair cap','arm sleeve','hand','shoe'])assert.ok(actor.children.some(o=>o.name===name),`${room.spec.id} has ${name}`);}}finally{rooms.forEach(r=>r.dispose());}
});
test('camera coverage and focal visibility pass at both desktop aspect ratios',()=>{
 const rooms=buildLaneRooms();try{const records=rooms.flatMap(room=>[[1366,768],[1920,1080]].map(([w,h])=>auditRoom(room,w,h)));for(const row of records){assert.deepEqual(row.defects,[],`${row.room} @ ${row.resolution}: ${row.defects.join(',')}`);assert.equal(row.nearMeshes.length,0);assert.ok(row.foregroundCoverage<=.15);assert.ok(row.mainSubjectVisibility>=.9);assert.ok(row.triangles<=(row.quality==='high'?250000:60000));assert.ok(row.estimatedDrawCalls<=(row.quality==='high'?220:75),`${row.room} ${row.quality} estimated draw budget`);} }
 finally{rooms.forEach(r=>r.dispose());}
});
test('low quality keeps the same safe camera and room identity while removing shadow-map cost',()=>{
 const rooms=buildLaneRooms('low');try{for(const room of rooms){assert.equal(room.root.userData.quality,'low');let shadowLights=0;room.root.traverse(o=>{if(o.isLight&&o.castShadow)shadowLights++;});assert.equal(shadowLights,0);assert.deepEqual(room.spec.camera.position,ROOM_SPECS.find(s=>s.id===room.spec.id).camera.position);}}finally{rooms.forEach(r=>r.dispose());}
});
