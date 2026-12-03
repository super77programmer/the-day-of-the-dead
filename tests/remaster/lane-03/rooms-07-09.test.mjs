import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {buildBaselineScene,createAuditReport} from '../../../scripts/remaster/lane-03-audit.mjs';

const ROOT=fileURLToPath(new URL('../../../',import.meta.url));
const read=(rel)=>fs.readFileSync(path.join(ROOT,rel),'utf8');
const ARABIC=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

let built;
const scene=async()=>built??(built=await buildBaselineScene());

test('live upper-home builder calls the Rooms 07-09 factory (no standalone-only wiring)', ()=>{
  const home=read('src/world/upper-home.ts');
  assert.match(home,/import \{applyRooms0709Remaster\} from '\.\.\/remaster\/rooms\/07-09\/index'/);
  assert.match(home,/applyRooms0709Remaster\(\{playroom,westStudy:westWing,bedroom,lounge,living\},p\)/);
});

test('factory-applied features exist in the built live scene', async()=>{
  const {scene:s,rooms}=await scene();
  const names=new Set();s.traverse(o=>names.add(o.name));
  assert.ok(names.has('Room 09 bedroom east window and exterior view'),'window with exterior view');
  assert.ok(names.has('Room 09 original exterior dusk view'),'outside view plane');
  assert.ok(names.has('Room 09 bedroom frosted glass pane'),'glazing');
  assert.ok(names.has('Room 08 original craft still life'),'west study craft still life');
  assert.ok(names.has('Room 09 altar cempasuchil garland'),'ofrenda marigold garland');
  assert.ok(names.has('Room 09 pan de muerto offering'),'ofrenda bread offering');
  assert.ok(names.has('Room 09 embroidered ofrenda backdrop'),'ofrenda textile');
  assert.equal(rooms.bedroom.userData.remasterRoomId,'09');
  assert.equal(rooms.playroom.userData.remasterRoomId,'07');
  assert.equal(rooms.westStudy.userData.remasterRoomId,'08');
});

test('figures in Rooms 07-09 have semantic face anchors', async()=>{
  const {scene:s}=await scene();
  const faces=new Set();s.traverse(o=>{if(o.userData?.remasterSemantic?.includes('face'))faces.add(o.userData.remasterSemantic);});
  for(const id of ['room-07-child-face','room-08-crafter-face','room-08-companion-face','room-09-family-face'])assert.ok(faces.has(id),`missing ${id}`);
});

test('Rooms 07-09 use the shared palette (textured wall/floor/cloth materials)', async()=>{
  const {scene:s}=await scene();
  let textured=0;const seen=new Set();
  s.traverse(o=>{if(o.isMesh&&o.material&&!seen.has(o.material.uuid)){seen.add(o.material.uuid);if(o.material.map)textured++;}});
  assert.ok(textured>=5,`expected several textured materials, got ${textured}`);
});

test('Bedroom camera clears the wardrobe by at least 1.5 m and foreground coverage is at most 15%', async()=>{
  const report=JSON.parse(read('reports/remaster/lane-03-after.json'));
  for(const v of report.views.filter(x=>x.roomId==='09')){
    assert.ok(v.closestFurnitureMetres>=1.5,`clearance ${v.closestFurnitureMetres} < 1.5 (${v.closestFurniture})`);
    assert.ok(v.foregroundCoverage<=0.15,`foreground ${v.foregroundCoverage}`);
  }
});

test('Each Room 07-09 view meets High and Low budgets in the AFTER report', ()=>{
  const report=JSON.parse(read('reports/remaster/lane-03-after.json'));
  assert.equal(report.visualStatus,'PENDING_VISUAL_QA');
  assert.equal(report.qualityTiers.high.maxDrawCalls,220);
  assert.equal(report.qualityTiers.low.maxTriangles,60000);
  for(const v of report.views){
    assert.ok(v.estimatedDrawCalls.high<=220,`high draw ${v.roomId}`);
    assert.ok(v.triangles.high<=250000,`high tris ${v.roomId}`);
    assert.ok(v.estimatedDrawCalls.low<=75,`low draw ${v.roomId} ${v.estimatedDrawCalls.low}`);
    assert.ok(v.triangles.low<=60000,`low tris ${v.roomId} ${v.triangles.low}`);
    assert.ok(Number.isInteger(v.meshCount)&&v.meshCount>0);
  }
});

test('AFTER report is reproducible from the audit and records the defect count', async()=>{
  const fresh=await createAuditReport('AFTER');
  const saved=JSON.parse(read('reports/remaster/lane-03-after.json'));
  assert.equal(saved.defectCount,fresh.views.reduce((n,v)=>n+v.defects.length,0));
  assert.equal(saved.views.length,6);
});

test('No Arabic script in new remaster code or reports', ()=>{
  for(const f of ['src/remaster/rooms/07-09/index.ts','scripts/remaster/lane-03-audit.mjs','reports/remaster/lane-03-after.json','reports/remaster/lane-03-before.json'])
    assert.equal(ARABIC.test(read(f)),false,f);
});

test('Known open defects are reported rather than hidden', ()=>{
  const report=JSON.parse(read('reports/remaster/lane-03-after.json'));
  const west=report.views.filter(v=>v.roomId==='08');
  assert.ok(west.every(v=>v.defects.length>0),'West study is still flagged; do not claim it passed');
});
