import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrollIntent, TRAVEL } from '../src/world/travel.mjs';
import { boundWalk } from '../src/world/journey.mjs';
import { storyPages } from '../src/story-pages.mjs';
import { musicTracks, buildMusicScore } from '../src/music-scores.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('scrollIntent accumulates queued distance in the same direction up to maxPending and cancels on reversal', () => {
  const step1 = scrollIntent(10, 10, 120);
  const step2 = scrollIntent(10, step1, 120);
  assert.ok(step2 > step1, 'repeated forward wheel gestures accumulate target distance');
  assert.ok(step2 <= 10 + TRAVEL.maxPending + 1e-9);
  const reversed = scrollIntent(10, step2, -120);
  assert.ok(reversed < 10, 'reversing direction resets base to current position immediately');
});

test('boundWalk prefers the room strictly occupied by previous over adjacent ±0.2m margins at doorways', () => {
  // At x = -3.15, z = -19.2, the walker is strictly inside the home doorway [-4.1, -3.1, -23.1, -18.9]
  // while still within 0.2m of the street box [-3.1, 3.1, -47, 0]. Pushing against z = -18.8 should stay at x = -3.6 instead of snapping out to -3.1.
  const clamped = boundWalk([-3.6, 1.75, -18.8], [-3.15, 1.75, -19.2]);
  assert.deepEqual(clamped, [-3.6, 1.75, -18.9]);
});

test('storyPages breaks at clean sentence boundaries without mid-sentence orphan fragments', () => {
  assert.ok(storyPages.length > 10);
  for (const page of storyPages) {
    const words = page.text.trim().split(/\s+/);
    assert.ok(words.length >= 12 && words.length < 60, `Page "${page.title}" has clean readable length (${words.length} words)`);
    assert.match(page.text.trim(), /^[A-Z“]/, `Page "${page.title}" starts at a sentence boundary`);
    assert.match(page.text.trim(), /[.?!]”*$/, `Page "${page.title}" ends cleanly at punctuation`);
  }
  assert.ok(storyPages.some((p) => p.text.includes('bicycle belonged to his brother')));
});

test('all six musicTracks expose consistent mood/voice metadata and valid scheduled scores', () => {
  assert.equal(musicTracks.length, 6);
  for (const track of musicTracks) {
    assert.ok(['Festive', 'Reflective', 'Eerie', 'Orchestral'].includes(track.mood));
    assert.ok(['violin', 'bell', 'choir'].includes(track.voice));
    const { score, period } = buildMusicScore(track.id);
    assert.ok(period > 0 && score.length > 0);
  }
});

test('unused bloated assets and orphaned portal modules are absent and all referenced public assets exist', () => {
  assert.equal(fs.existsSync(path.join(root, 'public/assets/traditions-triptych.png')), false);
  for (const dead of ['src/motion.ts', 'src/motion.css', 'src/skull.ts', 'src/scenes.ts']) {
    assert.equal(fs.existsSync(path.join(root, dead)), false, `${dead} should remain removed`);
  }
  const sources = fs
    .readdirSync(path.join(root, 'src'), { recursive: true })
    .filter((f) => /\.(ts|mjs|css|json)$/.test(String(f)))
    .map((f) => fs.readFileSync(path.join(root, 'src', String(f)), 'utf8'))
    .join('\n');
  for (const match of sources.matchAll(/['"`](\/(?:assets|textures|audio|project)\/[^'"`]+)['"`]/g)) {
    const rel = match[1];
    if (rel.endsWith('-') || rel.includes('${')) continue;
    assert.ok(fs.existsSync(path.join(root, 'public', rel)), `Missing referenced public asset: ${rel}`);
  }
});
