import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');

// ── Round 35 disc chip fix ──────────────────────────────────────────────

test('syncContextAction accepts a force flag that bypasses the 150 ms throttle', () => {
  assert.match(mainTs, /function syncContextAction\(force=false\)/, 'syncContextAction declares force parameter');
  assert.ok(mainTs.includes('if(!force&&now-contextActionAt<150)return;'), 'force flag bypasses the 150 ms throttle');
});

test('beginAcademicTour calls syncContextAction(true) after setExplore(true)', () => {
  assert.ok(mainTs.includes('setExplore(true);syncContextAction(true);'), 'syncContextAction(true) called right after setExplore(true) in academic tour');
});

test('updateWalkedPlace keeps currentChapter as playroom while awaiting the disc', () => {
  assert.ok(mainTs.includes("if(best&&currentChapter!=='playroom'&&(best!==currentChapter||leftDirect)){currentChapter=best;"), 'updateWalkedPlace skips chapter change when currentChapter is playroom');
});

test('playroom cd chip visibility checks currentChapter playroom', () => {
  assert.ok(mainTs.includes("const showCd=!hide&&(act?.kind==='ps5'||currentChapter==='playroom');"), 'CD chip show logic includes currentChapter playroom check');
});
