import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {remembranceScript, livingScript, afterlifeScript, ACTS, scriptEntry, localiseEntry} from '../src/creative/remembrance-script.mjs';
import {exhibitPlacards, placardFor} from '../src/creative/exhibit-placards.mjs';
import {checkCopy, checkTree, englishLeakage} from '../src/creative/cultural-guardrails.mjs';
import {LANGUAGES, STORY_WINDOW_SECONDS, captionSeconds, spokenSeconds, pacingReport, wordCount} from '../src/creative/narration-pacing.mjs';
import {stops as journeyStops} from '../src/world/journey.mjs';
import {afterlifeStops} from '../src/world/afterlife-layout.mjs';
import {storyParts} from '../src/story-pages.mjs';
import {exhibits} from '../src/world-learning-data.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

function livingDwellMs() {
  const block = read('src/main.ts').match(/const stopDwellMs[^{]*\{([\s\S]*?)\};/);
  assert.ok(block, 'main.ts still declares stopDwellMs');
  return Object.fromEntries([...block[1].matchAll(/'?([a-z-]+)'?\s*:\s*(\d+)/g)].map(([, id, ms]) => [id, Number(ms)]));
}

test('every Living journey stop has narration, in route order', () => {
  const routeOrder = [...journeyStops].sort((a, b) => a.progress - b.progress).map((s) => s.id);
  assert.deepEqual(livingScript.map((e) => e.id), routeOrder);
});

test('every World of the Dead walking stop has narration, in route order', () => {
  assert.deepEqual(afterlifeScript.map((e) => e.id), afterlifeStops.map((s) => s.id));
});

test('every entry is complete in English, French and German', () => {
  for (const entry of remembranceScript) {
    assert.ok(ACTS.some((a) => a.act === entry.act), `${entry.id} has a known act`);
    for (const field of ['title', 'caption', 'narration', 'lookFor']) {
      for (const lang of LANGUAGES) {
        assert.equal(typeof entry[field][lang], 'string', `${entry.world}/${entry.id}.${field}.${lang}`);
        assert.ok(entry[field][lang].trim().length > 0, `${entry.world}/${entry.id}.${field}.${lang} is empty`);
      }
      assert.deepEqual(Object.keys(entry[field]).sort(), [...LANGUAGES].sort(), `${entry.id}.${field} has exactly en/fr/de`);
    }
    assert.ok(entry.sources.length > 0, `${entry.id} cites at least one source`);
  }
});

test('acts never go backwards along the route', () => {
  const acts = remembranceScript.map((e) => e.act);
  for (let i = 1; i < acts.length; i++) assert.ok(acts[i] >= acts[i - 1], `act order at ${remembranceScript[i].id}`);
});

test('the tour retells the group story: valid beats, from the empty frame to the filled frame', () => {
  for (const entry of remembranceScript) {
    if (entry.storyBeat === null) continue;
    assert.ok(Number.isInteger(entry.storyBeat) && storyParts[entry.storyBeat], `${entry.id} storyBeat ${entry.storyBeat}`);
  }
  assert.equal(remembranceScript[0].storyBeat, 0, 'tour opens on the empty frame');
  assert.equal(remembranceScript.at(-1).storyBeat, storyParts.length - 1, 'tour ends on the final page');
  const afterlifeBeats = afterlifeScript.map((e) => e.storyBeat).filter((b) => b !== null);
  for (let i = 1; i < afterlifeBeats.length; i++) assert.ok(afterlifeBeats[i] >= afterlifeBeats[i - 1], 'afterlife beats follow the story order');
  for (const name of ['Lucía', 'Abuela Rosa', 'Elena', 'Marisol', 'Inés', 'Mateo']) {
    assert.ok(remembranceScript.some((e) => e.narration.en.includes(name)), `${name} appears in the narration`);
  }
});

test('captions fit the hold the guided tour gives each stop, in every language', () => {
  const dwell = livingDwellMs();
  const afterlifeDwell = Object.fromEntries(afterlifeStops.map((s) => [s.id, s.dwellMs]));
  for (const row of pacingReport(livingScript, dwell)) assert.ok(row.captionSlack >= 0, `${row.id}: caption ${row.captionSeconds}s > hold ${row.dwellSeconds}s`);
  for (const row of pacingReport(afterlifeScript, afterlifeDwell)) assert.ok(row.captionSlack >= 0, `${row.id}: caption ${row.captionSeconds}s > hold ${row.dwellSeconds}s`);
});

test('narration can be read aloud inside the story drawer window in every language', () => {
  assert.match(read('src/tour-playback.mjs'), new RegExp(`storyMs=${STORY_WINDOW_SECONDS * 1000}`), 'story window still matches tour-playback');
  for (const entry of remembranceScript) {
    for (const lang of LANGUAGES) {
      const seconds = spokenSeconds(entry.narration[lang], lang);
      assert.ok(seconds <= STORY_WINDOW_SECONDS, `${entry.id}.${lang}: ${seconds.toFixed(1)}s > ${STORY_WINDOW_SECONDS}s`);
      assert.ok(wordCount(entry.narration[lang]) >= 20, `${entry.id}.${lang} narration is substantial`);
    }
  }
});

test('script and placards pass every cultural-accuracy guardrail', () => {
  assert.deepEqual(checkTree(remembranceScript, 'script'), []);
  assert.deepEqual(checkTree(exhibitPlacards, 'placards'), []);
});

test('French and German lines are not left in English', () => {
  for (const entry of remembranceScript) {
    for (const field of ['title', 'caption', 'narration', 'lookFor']) {
      for (const lang of ['fr', 'de']) assert.equal(englishLeakage(entry[field][lang]), 0, `${entry.id}.${field}.${lang}`);
    }
  }
  for (const placard of exhibitPlacards) {
    for (const field of ['title', 'hook', 'bridge']) {
      for (const lang of ['fr', 'de']) assert.equal(englishLeakage(placard[field][lang]), 0, `${placard.id}.${field}.${lang}`);
    }
  }
});

test('the imagined World of the Dead and the lantern image are labelled as fiction', () => {
  assert.match(scriptEntry('terrace', 'afterlife').narration.en, /imagined/);
  assert.match(scriptEntry('garden', 'living').narration.en, /not a traditional ritual/);
  assert.match(scriptEntry('waterfalls', 'afterlife').narration.en, /fantasy/);
});

test('every learning exhibit has a trilingual placard at the same stop', () => {
  assert.deepEqual(exhibitPlacards.map((p) => p.id).sort(), exhibits.map((e) => e.id).sort());
  for (const placard of exhibitPlacards) {
    assert.equal(placard.stop, exhibits.find((e) => e.id === placard.id).stop, `${placard.id} stop`);
    for (const field of ['title', 'hook', 'bridge']) {
      for (const lang of LANGUAGES) assert.ok(placard[field][lang]?.trim(), `${placard.id}.${field}.${lang}`);
    }
    for (const lang of LANGUAGES) assert.ok(captionSeconds(placard.hook[lang]) <= 12, `${placard.id}.hook.${lang} stays short`);
  }
  assert.equal(placardFor('story', 'de').title, 'Der Erzählraum');
  assert.equal(placardFor('story', 'xx').title, 'The story room');
});

test('localiseEntry picks one language and falls back to English', () => {
  assert.equal(localiseEntry(scriptEntry('threshold'), 'fr').title, 'Le seuil');
  assert.equal(localiseEntry(scriptEntry('threshold'), 'es').title, 'The threshold');
  assert.equal(scriptEntry('court', 'living'), undefined);
});

test('no Arabic script in any creative module', () => {
  const dir = new URL('src/creative/', root);
  for (const file of readdirSync(dir)) {
    const text = readFileSync(new URL(file, dir), 'utf8').replace(/const ARABIC_SCRIPT = .*\n/, '');
    assert.doesNotMatch(text, /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u, file);
  }
});

test('guardrails catch the mistakes they are written for', () => {
  const ids = (text) => checkCopy(text).map((f) => f.id);
  assert.deepEqual(ids('It is basically a Mexican Halloween.'), ['not-halloween']);
  assert.deepEqual(ids('Families worship the dead.'), ['remembrance-not-worship']);
  assert.deepEqual(ids('Ancient alebrijes guard the gate.'), ['alebrije-age']);
  assert.deepEqual(ids('Alebrijes are spirit guides for every soul.'), ['alebrije-spirit-guide-as-fact']);
  assert.deepEqual(ids('In our imagined world, alebrijes act as spirit guides.'), []);
  assert.deepEqual(ids('Release traditional sky lanterns.'), ['sky-lantern-not-traditional']);
  assert.deepEqual(ids('Des soucis ornent l’ofrande.'), ['french-souci-is-calendula']);
  assert.deepEqual(ids('Ringelblumen schmücken den Altar.'), ['german-ringelblume-is-calendula']);
  assert.deepEqual(ids('A spooky night.'), ['horror-tone']);
  assert.deepEqual(ids('La puerta de los calaveras'), ['spanish-known-typos']);
  assert.ok(ids('\u0645\u0631\u062d\u0628\u0627').includes('arabic-removed'));
  assert.deepEqual(ids('Families welcome loved ones home with marigolds.'), []);
  assert.deepEqual(ids('https://www.gob.mx/inpi/articulos/aliento-de-cempasuchil-celebracion'), [], 'URLs are not copy');
});

test('copy audit tool reads every existing copy source and finds our own modules clean', async () => {
  const {buildReport} = await import('../tools/creative-copy-audit.mjs');
  const {markdown, names} = await buildReport();
  assert.match(markdown, /`src\/tour2\/stops\.ts` — (clean|\d+ finding)/);
  assert.match(markdown, /`src\/creative\/remembrance-script\.mjs` — clean/);
  assert.match(markdown, /`src\/creative\/exhibit-placards\.mjs` — clean/);
  assert.ok(names['Abuela Rosa'].total > 0);
});

test('pacing helpers measure captions and speech', () => {
  assert.equal(wordCount('  one two  three '), 3);
  assert.equal(wordCount(''), 0);
  assert.ok(Math.abs(captionSeconds('x'.repeat(30)) - 2.6) < 1e-9);
  assert.equal(spokenSeconds(Array(150).fill('w').join(' '), 'en'), 60);
  assert.equal(spokenSeconds(Array(130).fill('w').join(' '), 'de'), 60);
});
