import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAST,canonicalCastName,refreshCastCopy} from '../src/academics/cast.mjs';
import {groupRoster} from '../src/academics/data.mjs';
import {defaultSpeakerNames,guideSections} from '../src/academics/guide-data.mjs';
test('the school roster, speaker dropdown defaults and guide checkpoints share spellings',()=>{
  assert.equal(CAST.ahmad,'Ahmed Ramy');
  assert.equal(CAST.karimMokhless,'Karim Mokhles');
  assert.equal(CAST.malek,'Malek Wesam');
  assert.equal(CAST.sara,'Sara Kadry');
  assert.deepEqual(groupRoster.map(p=>p.name),defaultSpeakerNames);
  assert.equal(new Set(defaultSpeakerNames).size,7);
  for(const section of guideSections) assert.equal(section.speaker,defaultSpeakerNames[section.slot-1],section.id);
});
test('recognized stored name variants migrate without erasing custom settings or notes',()=>{
  for(const [earlier,now] of [['Ahmad Rami',CAST.ahmad],['Ahmad Ramy',CAST.ahmad],['Ahmed Ramy',CAST.ahmad],['Kareem Mokhless',CAST.karimMokhless],['Karim Mokhless',CAST.karimMokhless],['Karim Mokhles',CAST.karimMokhless],['Malek Wesam',CAST.malek],['Malek Wassam',CAST.malek],['Sara Kadry',CAST.sara],['Sara Khadri',CAST.sara],['Reserved speaker','Reserved speaker'],['','']]) assert.equal(canonicalCastName(earlier),now);
  assert.equal(refreshCastCopy('Invite Sara Khadri after the 30-second cue.'),`Invite ${CAST.sara} after the 30-second cue.`);
});
