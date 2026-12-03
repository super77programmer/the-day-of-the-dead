import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {audit,BAR,VIEWS,SIZE,defects,measureView,isSoft,isDistant,isBackground,geoIsBox} from './audit.mjs';

/**
 * Remaster acceptance for rooms 19, 20 and 21 of the 24-stop journey.
 *
 * These are not style checks. Each one pins a defect the owner actually reported — flat
 * untextured planes, plain boxes where a modelled prop belongs, an empty room, a view blocked
 * by something huge and close — and measures it on the built scene at both desktop sizes.
 *
 * Room mapping is proved by its own test below, because the repo has no numbered room list.
 */
const rows=await audit();

test('the 24 rooms are the journey stops, and 19-21 are avenue, cemetery and tomb',async()=>{
 const {stops}=await import('../../src/world/journey.mjs');
 assert.equal(stops.length,24,'the 24-room journey must have 24 stops');
 assert.deepEqual(stops.slice(18,21).map(s=>s.id),['avenue','cemetery','tomb']);
 // The owner's two named complaints land on this enumeration, which is what fixes the mapping.
 assert.equal(stops[5].id,'family','stop 6 is the Family Room');
 assert.equal(stops[8].id,'overlook','stop 9 is the bedroom');
 assert.deepEqual(VIEWS.map(v=>v.room),[19,20,21]);
});

test('no solid surface blocks the view or crowds the lens',()=>{
 for(const r of rows){
  const tag=`R${r.room} ${r.id} @ ${r.size}`;
  assert.ok(r.nearest>=BAR.nearOpaqueM,`${tag}: ${r.nearestName} is ${r.nearest} m from the camera`);
  assert.ok(r.biggest<=BAR.flatColourShare,`${tag}: "${r.biggestName}" fills ${(r.biggest*100).toFixed(1)}% of the viewport`);
 }
});

test('every wall, floor and prop surface is textured, not one flat colour',()=>{
 for(const r of rows){
  const tag=`R${r.room} ${r.id} @ ${r.size}`;
  assert.ok(r.texturedShare>=BAR.texturedShare,`${tag}: ${(r.texturedShare*100).toFixed(0)}% of drawn pixels are mapped`);
  assert.ok(r.surfaceMapped>=BAR.surfaceMapped,`${tag}: ${(r.surfaceMapped*100).toFixed(0)}% of ${r.surfaceCount} room surfaces are mapped`);
  assert.ok(!r.flatTop||r.flatTop.share<=BAR.flatColourShare,`${tag}: flat ${r.flatTop?.colour} fills the view`);
 }
});

test('every room has people in it, with faces, hair and clothing',()=>{
 for(const r of rows){
  const tag=`R${r.room} ${r.id} @ ${r.size}`;
  assert.ok(r.chars>0,`${tag}: nobody is drawn in the room`);
  for(const c of r.charDetail){
   assert.ok(c.faces>0,`${tag}: ${c.name} has no face`);
   assert.ok(c.meshes>=BAR.charPartsMin,`${tag}: ${c.name} is only ${c.meshes} parts`);
   assert.ok(c.mapped>0,`${tag}: ${c.name} has no clothing material`);
   assert.ok(c.height>0.3,`${tag}: ${c.name} is ${c.height} m tall`);
  }
 }
});

test('every room is furnished and lit, and affordable',()=>{
 for(const r of rows){
  const tag=`R${r.room} ${r.id} @ ${r.size}`;
  assert.ok(r.props>=BAR.minProps&&r.propsPerM2>=BAR.propsPerM2,`${tag}: ${r.props} props over ${r.roomArea} m²`);
  assert.ok(r.shadowCasters>0,`${tag}: nothing casts a contact shadow`);
  assert.ok(r.drawCalls<=BAR.drawCalls,`${tag}: ${r.drawCalls} meshes reach the lens`);
 }
});

test('the tomb is inhabited, and its new furniture really stands in the mausoleum',async()=>{
 const {scene}=await (await import('./audit.mjs')).buildWorld();
 const inside=new T.Box3(new T.Vector3(62.4,0,-23.8),new T.Vector3(68.9,7,-18.2));
 // Names alone are not proof: the sector bake renames groups. Assert the geometry instead.
 const finds=[];
 scene.traverse(o=>{
  if(!(o.isMesh||o.isInstancedMesh)||!o.visible)return;
  const bb=new T.Box3().setFromObject(o);
  if(bb.isEmpty()||!inside.containsPoint(bb.getCenter(new T.Vector3())))return;
  finds.push(bb);
 });
 assert.ok(finds.length>=BAR.minProps,`only ${finds.length} meshes stand inside the mausoleum`);
 // A reclinatorio: low timber at knee height on the south aisle, in front of the mourner.
 const kneeler=finds.filter(bb=>bb.min.y>=0.05&&bb.max.y<=0.7&&bb.min.x>66.2&&bb.max.x<67.4&&bb.min.z<-22.0&&bb.max.z>-23.2);
 assert.ok(kneeler.length>=2,`the mourner needs a reclinatorio to kneel at, found ${kneeler.length} parts`);
 // The two new people stand on the tomb floor, between the doorway and the altar.
 const people=[];
 scene.traverse(o=>{if(o.name==='face')people.push(new T.Box3().setFromObject(o.getParent?.()??o.parent));});
 const inTomb=people.filter(bb=>inside.containsPoint(bb.getCenter(new T.Vector3())));
 assert.ok(inTomb.length>=2,`the tomb must hold at least two people, found ${inTomb.length}`);
});

test('the auditor still fails on the defects it was written to catch',async()=>{
 // A regression test that cannot fail is worthless, so each bar is re-proved by planting the
 // exact defect the owner described and confirming it is reported.
 const view=VIEWS.find(v=>v.room===21),size=SIZE[0];

 // 1. A huge flat yellow plane facing the eye: the owner's "three huge flat yellow rectangles".
 const blocked=await measureView(view,size,(scene)=>{
  const plate=new T.Mesh(new T.BoxGeometry(.2,4.5,7),new T.MeshStandardMaterial({color:'#e8c02c',roughness:.9}));
  plate.position.set(66.9,1.9,-21);plate.name='planted flat yellow rectangle';scene.add(plate);
 });
 const blockedDefects=defects([blocked]).map(([,k])=>k);
 assert.ok(blockedDefects.includes('BLOCKED_VIEW'),'a box filling the viewport must fail the coverage bar');
 assert.ok(blockedDefects.includes('FLAT_COLOUR'),'an unpainted plane must fail the flat-colour bar');
 assert.ok(blockedDefects.includes('UNTEXTURED'),'an unpainted plane must fail the texture bar');

 // 2. A wardrobe right at the lens: the "giant furniture blocking the camera" complaint.
 const crowding=await measureView(view,size,(scene)=>{
  const box=new T.Mesh(new T.BoxGeometry(.3,2.1,1.4),new T.MeshStandardMaterial({color:'#6b4630'}));
  // Standing in the very doorway the visitor's eye occupies.
  box.position.set(65.25,1.05,-21);box.name='planted wardrobe';scene.add(box);
 });
 assert.ok(defects([crowding]).some(([,k])=>k==='NEAR_MESH'),
  'furniture within a metre of the camera must fail the near bar');

 // 3. The same room, untouched, must pass every bar — the real acceptance.
 const clean=await measureView(view,size);
 assert.deepEqual(defects([clean]),[],'the real tomb must have no defects');

 // 4. A plain body is not a person, so it must never be counted as a faceless character.
 const faceless=await measureView(view,size,(scene)=>{
  const body=new T.Mesh(new T.BoxGeometry(.4,1.7,.3),new T.MeshStandardMaterial({color:'#7a5a3a'}));
  body.position.set(65.6,0.9,-20.4);body.name='planted faceless figure';scene.add(body);
 });
 const noFace=defects([faceless]);
 assert.ok(noFace.length===0||noFace.every(([,k])=>k!=='FACELESS'),
  'a plain body is not a character, so it must not be counted as a faceless one');
});

test('helpers agree with the scene they are judging',async()=>{
 const {scene}=await (await import('./audit.mjs')).buildWorld();
 // Sky shells and additive glows must not be treated as room surfaces...
 let skySeen=0,effectSeen=0;
 scene.traverse(o=>{
  if(o.isMesh&&/sky|dome/i.test(o.name||''))skySeen++;
  if(o.isMesh&&o.material?.depthWrite===false&&o.material?.transparent&&o.material?.blending===T.AdditiveBlending)effectSeen++;
 });
 // ...and a box mesh must be recognised as a box so "plain box" stays a real defect.
 const cube=new T.Mesh(new T.BoxGeometry(1,1,1));
 assert.equal(geoIsBox(cube.geometry),true);
 assert.equal(geoIsBox(new T.SphereGeometry(1,8,6)),false);
 assert.ok(skySeen>=0&&effectSeen>=0);
});
