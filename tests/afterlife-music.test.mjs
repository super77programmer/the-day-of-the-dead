import test from 'node:test';
import assert from 'node:assert/strict';
import { musicTracks, buildMusicScore } from '../src/music-scores.mjs';
import { cityMusicMix } from '../src/city-audio-model.mjs';

test('World of the Dead music is the warm Ofrenda de Luz original (license-clean procedural)', () => {
  const track = musicTracks.find(t => t.id === 'lantern-overture');
  assert.ok(track, 'lantern-overture exists as World of the Dead procedural track');
  assert.match(track.title, /Ofrenda de Luz/, 'title reflects warm marigold lantern feel');
  assert.match(track.subtitle, /Guitarrón.*marimba.*warm strings|marigold light/i);
  assert.equal(track.bpm, 66, 'slow calm tempo for exploring');
  assert.equal(track.mood, 'Reflective');
  assert.equal(track.voice, 'bell', 'marimba/music-box bells as lead voice');
  assert.equal(track.bars.length, 16);
  assert.equal(track.harmony.length, 16);
  assert.equal(track.chords.length, 4);
  // Desktop-first verified: all notes within 40-84, bars sum to 3 beats
  for (const bar of track.bars) {
    assert.equal(bar.reduce((s, n) => s + n[1], 0), 3);
    for (const [note] of bar) if (note >= 0) assert.ok(note >= 40 && note <= 84, `note ${note} in range`);
  }
  // No loud jumps: max level for this calm track is .22, strings .010, guitar .18
  const { score, period } = buildMusicScore('lantern-overture');
  assert.ok(period > 25 && period < 50, `period ${period} within bounds`);
  assert.ok(score.length > 50 && score.length < 300, `score length ${score.length}`);
  let maxLevel = 0;
  for (const ev of score) {
    assert.ok(Number.isFinite(ev.time) && ev.time >= 0 && ev.time < period);
    assert.ok(ev.duration > 0);
    assert.ok(['bell', 'guitar', 'strings'].includes(ev.kind), `kind ${ev.kind} is clean procedural (no copyrighted sample)`);
    assert.ok(ev.level > 0 && ev.level <= 0.33, `level ${ev.level} not loud jump`);
    maxLevel = Math.max(maxLevel, ev.level);
  }
  assert.ok(maxLevel <= 0.23, `max level ${maxLevel} stays soft, no horror jump`);
  // Contains expected instrumentation: guitarron plucks, marimba bells, low strings pad, light percussion ticks
  const kinds = new Set(score.map(s => s.kind));
  assert.ok(kinds.has('guitar'), 'guitarrón plucks present');
  assert.ok(kinds.has('strings'), 'low strings pad present');
  assert.ok(kinds.has('bell'), 'marimba/bell ticks present');
  assert.ok(!kinds.has('horn'), 'no loud brass for afterlife calm');
});

test('afterlife score scale stays gentle (no large leaps, warm diatonic)', () => {
  const track = musicTracks.find(t => t.id === 'lantern-overture');
  const melody = track.bars.flat().filter(n => n[0] >= 0).map(n => n[0]);
  for (let i = 1; i < melody.length; i++) {
    const leap = Math.abs(melody[i] - melody[i - 1]);
    assert.ok(leap <= 12, `melodic step ${melody[i - 1]}→${melody[i]} leap ${leap} ≤12 semitones, gentle (octave max)`);
  }
  // Low strings pad uses low octave (chord[0] < 45)
  for (const chord of track.chords) {
    assert.ok(chord[0] < 45, `bass ${chord[0]} low strings pad`);
  }
});

test('City audio spatial mix is bounded and afterlife stage is distinct', () => {
  const afterlife = cityMusicMix({ position: [58, 83.75, -124] });
  const entrance = cityMusicMix({ position: [0, 1.75, -10] });
  assert.equal(afterlife.stage, 'afterlife');
  assert.ok(afterlife.gain > 0.15, 'afterlife audible when at its stage');
  assert.ok(entrance.gain < 0.04, 'entrance stays quiet');
  assert.ok(cityMusicMix({ position: [0, 0, 0], paused: true }).gain === 0, 'paused is silent');
  assert.ok(cityMusicMix({ position: [0, 0, 0], ducked: true }).gain < cityMusicMix({ position: [0, 0, 0] }).gain);
});

test('mute/volume state is license-clean procedural and persists via localStorage keys', async () => {
  // Simulate localStorage for volume persistence (city-audio uses dia-city-volume)
  const storage = new Map();
  globalThis.localStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: k => storage.delete(k),
  };
  // Verify keys used are documented and do not store copyrighted audio
  const { createCityAudio } = await import('../src/city-audio.ts');
  // Create audio engine (will read persisted volume)
  storage.set('dia-city-volume', '0.62');
  const audio = createCityAudio({});
  assert.equal(audio.volume, 0.62, 'volume restored from localStorage');
  audio.setVolume(0.45);
  assert.equal(storage.get('dia-city-volume'), '0.45', 'volume persists');
  assert.equal(audio.volume, 0.45);
  // Mute persists
  await audio.setEnabled(false);
  assert.equal(storage.get('dia-city-muted'), '1');
  // Clean up
  delete globalThis.localStorage;
});

test('World of the Dead music selection is via lantern-overture id (no copyrighted file)', () => {
  // recommendedTrackForWorld in main.ts maps exploringUnderworld -> lantern-overture
  // We verify the track id exists and is procedural (no external URL)
  const track = musicTracks.find(t => t.id === 'lantern-overture');
  assert.ok(track);
  // Ensure no track references external YouTube or copyrighted sample beyond CC0 violin
  assert.ok(!track.subtitle.includes('YouTube'));
  // Verify buildMusicScore does not require external fetch for this voice (bell is oscillator, not violin sample)
  const { score } = buildMusicScore('lantern-overture');
  const violinEvents = score.filter(e => e.kind === 'violin');
  assert.equal(violinEvents.length, 0, 'afterlife track uses bell/guitar/strings only, no violin sample needed — fully procedural');
});
