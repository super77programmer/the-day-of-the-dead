import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCharacterAssets} from '../tools/character-asset-audit.mjs';

const report=await auditCharacterAssets();

test('crowd faces, tunics, footwear, hands and guitar use economical non-placeholder geometry',()=>{
  const {adultFace,childFace,tunic,guitar,hands,footwear}=report.assets;
  for(const face of [adultFace,childFace])assert.ok(face.swatches>=6&&face.triangles<3200);
  assert.ok(tunic.swatches>=4&&tunic.triangles<700);
  assert.ok(guitar.swatches>=6&&guitar.triangles<700);
  assert.ok(hands.triangles>100&&footwear.triangles>100);
  assert.ok(report.street.batches<=20);
});

test('live poses move and visible props stay in valid slots; walk and dance keep floor contact',()=>{
  assert.ok(report.street.validProps);
  for(const [pose,count] of Object.entries(report.street.trackedPoseCounts))assert.ok(count>=20,`${pose}: ${count} unique samples`);
  assert.ok(report.street.floorClearance>=-.001);
  assert.ok(report.street.stanceLift<=.002);
});

test('the salon pianist has grounded soles and near-key presses without deep bench or cabinet overlap',()=>{
  const {cabinetHits,benchHits,blackKeyHits,floor,keyClearances}=report.piano;
  assert.equal(cabinetHits+benchHits+blackKeyHits,0);
  assert.ok(Math.abs(floor)<.002);
  for(const {min,max} of keyClearances){
    assert.ok(min>=-.002&&min<=.005,`closest approach: ${min} m`);
    assert.ok(max>=.012&&max<.04,`release: ${max} m`);
  }
});

test('all five market interiors animate browsing within the sampled fixture clearances',()=>{
  assert.equal(report.market.length,5);
  for(const room of report.market){
    assert.equal(room.fixtureHits,0,room.id);
    assert.ok(room.shoppingPoses>=20,room.id);
    assert.ok(room.batches<=9,room.id);
  }
});
