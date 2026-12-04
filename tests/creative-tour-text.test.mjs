import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {castScenes, stopCast, allCastLines, cast, CAPTION_MAX_CHARS} from '../src/academics/tour/cast-script.mjs';
import {stops as journeyStops} from '../src/world/journey.mjs';

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const tourDir = new URL('../src/academics/tour/', import.meta.url);

test('every cast line has non-empty EN within the 12 s caption limit', () => {
  const lines = allCastLines();
  assert.ok(lines.length > 40);
  for (const {scene, line} of lines) {
    assert.equal(typeof line.en, 'string', scene.id);
    assert.ok(line.en.trim().length > 0, scene.id);
    assert.ok(line.en.length <= CAPTION_MAX_CHARS, `${scene.id}: ${line.en}`);
  }
});

test('French at #11 and German at #14 exist for every line and fit the limit', () => {
  const required = {plazuela: 'fr', market: 'de'};
  for (const [stop, lang] of Object.entries(required)) {
    const scenes = castScenes.filter(s => s.stop === stop);
    assert.ok(scenes.length > 0, stop);
    for (const s of scenes) for (const l of s.lines) {
      assert.ok(typeof l[lang] === 'string' && l[lang].trim(), `${stop} missing ${lang}: ${l.en}`);
      assert.ok(l[lang].length <= CAPTION_MAX_CHARS, l[lang]);
    }
  }
  const fr = castScenes.find(s => s.id === 'french-interview');
  assert.ok(fr.lines.length >= 8 && fr.lines.length <= 10);
});

test('speakers are section 5b cast only, ICT has no cast member', () => {
  const names = new Set(Object.keys(cast));
  for (const {scene, line} of allCastLines()) {
    if (scene.id === 'ict-case') assert.equal(line.speaker, null);
    else assert.ok(names.has(line.speaker), `${scene.id}: ${line.speaker}`);
  }
  const ict = castScenes.find(s => s.id === 'ict-case');
  assert.equal(ict.presenter, null);
});

test('required presenters sit at their brief stops', () => {
  const at = (n, who) => assert.ok(castScenes.some(s => s.stopNumber === n && s.lines.some(l => l.speaker === who)), `${who} #${n}`);
  at(2, 'Mokhless'); at(11, 'Sara'); at(14, 'Sara'); at(6, 'Maya'); at(18, 'Maya'); at(22, 'Maya');
  at(20, 'Omar'); at(21, 'Malek'); at(22, 'Malek'); at(23, 'Malek'); at(7, 'Karim');
  const brochure = castScenes.find(s => s.id === 'brochure');
  assert.deepEqual(brochure.pages.map(p => p.id), ['timeline', 'cause-effect']);
  const omar = castScenes.find(s => s.id === 'skeleton');
  assert.deepEqual(omar.tabs.map(t => t.id), ['bones', 'joints', 'collagen', 'composition', 'newborn-adult', 'embalming']);
  const joints = omar.tabs.find(t => t.id === 'joints').lines.map(l => l.en).join(' ');
  for (const j of ['Hinge', 'Ball-and-socket', 'Pivot']) assert.match(joints, new RegExp(j));
});

test('stop ids match the 24 journey stops in order', () => {
  assert.equal(stopCast.length, 24);
  assert.deepEqual(stopCast.map(s => s.stop), journeyStops.slice(0, 24).map(s => s.id));
  for (const s of castScenes) assert.equal(stopCast[s.stopNumber - 1].stop, s.stop, s.id);
});

test('no Arabic in any tour text data file', () => {
  for (const f of readdirSync(tourDir)) {
    const text = readFileSync(new URL(f, tourDir), 'utf8');
    assert.ok(!ARABIC.test(text), f);
  }
});
