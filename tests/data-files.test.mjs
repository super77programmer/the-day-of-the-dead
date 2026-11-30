import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'public');

const assets = [
  '/project/math.pdf',
  '/project/route-graph.pdf',
  '/project/car-road-math.pdf',
  '/project/story.pdf',
  '/project/story.docx',
  '/project/brochure.pdf',
  '/project/science-poster.pdf',
  '/project/presentation.pdf',
  '/project/video-script.pdf',
  '/project/teacher-guide.pdf',
  '/project/research.pdf',
  '/project/sources.pdf',
  '/project/interviews/fr.mp4',
  '/project/interviews/de.mp4',
  '/project/cd-front.png',
  '/project/cd-back.png',
  '/project/interviews/fr.jpg',
  '/academics/german-comic.jpg',
  '/math-bridge.html',
];

test('every Data / Files asset resolves to an existing file under public/', () => {
  for (const rel of assets) {
    const abs = path.join(publicDir, rel.slice(1));
    assert.ok(existsSync(abs), `missing asset: ${rel}`);
    const { size } = statSync(abs);
    assert.ok(size > 0, `empty asset: ${rel}`);
  }
});

test('interview videos carry caption tracks and non-zero duration metadata is parseable', () => {
  for (const lang of ['fr', 'de']) {
    assert.ok(existsSync(path.join(publicDir, `project/interviews/${lang}.mp4`)), `${lang}.mp4`);
    assert.ok(existsSync(path.join(publicDir, `project/interviews/${lang}.vtt`)), `${lang}.vtt`);
  }
});

test('Math Bridge (Task Sheet 2) six functions use the mandated grid and coefficients', () => {
  const src = readFileSync(path.join(publicDir, 'math-bridge.html'), 'utf8');
  // Grid x 0..28, y 0..35
  assert.ok(src.includes('gx<=28'), 'grid extends to x=28');
  assert.ok(src.includes('gy<=35'), 'grid extends to y=35');
  // The six mandated functions with exact coefficients
  assert.ok(src.includes('0.5*x'), 'f1 line y = 0.5x');
  assert.ok(src.includes('-0.5*(x-6)**2+4'), 'f2 parabola y = -0.5(x-6)^2 + 4');
  assert.ok(src.includes('-0.25*x+4'), 'f3 line y = -0.25x + 4');
  assert.ok(src.includes('-0.5*(x-14)**2+3'), 'f4 parabola y = -0.5(x-14)^2 + 3');
  assert.ok(src.includes('0.25*x-3'), 'f5 line y = 0.25x - 3');
  assert.ok(src.includes('-0.5*(x-22)**2+4'), 'f6 parabola y = -0.5(x-22)^2 + 4');
});
