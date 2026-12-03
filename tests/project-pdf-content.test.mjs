import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = process.cwd();
const pdfs = [
  ['brochure.pdf', [/ofrendas/i, /1972/, /EFFECTS|CAUSES/i]],
  ['car-road-math.pdf', [/Car and road measurements/i, /Domain/i, /five joins|five join|\(4,\s*2\)/i]],
  ['cd-proof.pdf', [/120\s*×\s*120|120 x 120/i, /300 ppi/i, /barcode/i, /sponsors/i]],
  ['french-interview.pdf', [/Reportage/i, /journaliste/i, /touriste/i, /Mexique/i, /Vocabulaire/i]],
  ['german-interview.pdf', [/Eine Zitrone für Oma/i, /8.panel comic/i, /Task Sheet 1/i, /English Translation/i]],
  ['group-recording-pack.pdf', [/group recording/i, /Before recording/i, /seven|7 speakers/i, /Classroom/i]],
  ['math.pdf', [/six.function path/i, /domain/i, /Calculations/i, /join/i]],
  ['presentation.pdf', [/Paths of Remembrance/i, /question that guided us/i, /Class 10E/i]],
  ['reflection.pdf', [/reflection worksheet/i, /personalise/i, /own learning|your learning|reflection/i]],
  ['requirements.pdf', [/School hand.in checklist/i, /Google Classroom/i, /Step 10/i, /Step 1/i]],
  ['research.pdf', [/Background research/i, /Source URLs|Sources/i, /verify|verification/i]],
  ['route-graph.pdf', [/f1/i, /f6/i, /vertex/i, /\(24,\s*2\)/i]],
  ['science-poster.pdf', [/18 labelled skeletal parts/i, /Biceps/i, /Triceps/i, /preservation/i]],
  ['sources.pdf', [/Sources, credits and verification limits/i, /UNESCO/i, /Self Help Graphics/i]],
  ['story.pdf', [/The Lantern on the Marigold Bridge/i, /THE EMPTY FRAME/i, /THE BRIDGE/i]],
  ['teacher-guide.pdf', [/Teacher preview/i, /Begin the adventure/i, /Review the evidence/i]],
  ['team-guide.pdf', [/Team guide/i, /12 checkpoints/i, /Speaker/i]],
  ['video-script.pdf', [/group recording/i, /Before recording/i, /French track/i, /German track/i]],
];

async function pdfText(filename) {
  const bytes = new Uint8Array(await readFile(path.join(root, 'public/project', filename)));
  const loadingTask = getDocument({ data: bytes, useSystemFonts: true });
  const doc = await loadingTask.promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    pages.push(content.items.map(item => item.str).join(' '));
  }
  await loadingTask.destroy();
  return pages.join('\n');
}

const contentByFile = new Map();
for (const [filename] of pdfs) {
  test(`${filename} retains its required content sections`, async () => {
    const text = await pdfText(filename);
    contentByFile.set(filename, text);
    assert.ok(text.trim().length > 80, `${filename} has no usable selectable text`);
    for (const marker of pdfs.find(([name]) => name === filename)[1]) {
      assert.match(text, marker, `Missing ${marker} in public/project/${filename}`);
    }
  });
}

test('none of the 18 project PDFs contains Arabic Unicode text', async () => {
  for (const [filename] of pdfs) {
    const text = contentByFile.get(filename) ?? await pdfText(filename);
    assert.doesNotMatch(text, /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u,
      `Arabic Unicode text found in public/project/${filename}`);
  }
});
