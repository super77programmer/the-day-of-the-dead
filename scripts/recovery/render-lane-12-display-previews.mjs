#!/usr/bin/env node
/**
 * Render first-page thumbnails for PDFs that are mounted on the Academic Tour
 * exhibit boards. The checked-in PDFs remain the source of truth.
 *
 * Run: node scripts/recovery/render-lane-12-display-previews.mjs
 */
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { academicDisplayAssets } from '../../src/world/academic-display-assets.mjs';

const publicRoot = resolve('public');
const visualEvidenceRoot = resolve('reports/recovery/visual-qa/lane-12');
const standardFontRoot = resolve('node_modules/pdfjs-dist/standard_fonts') + sep;
const standardFontDataUrl = pathToFileURL(standardFontRoot).href;
const maxDimension = 1600;
const pdfAssets = [...new Map(
  academicDisplayAssets.filter(asset => asset.kind === 'pdf').map(asset => [asset.preview, asset]),
).values()];
const evidenceByPreview = new Map([
  ['/project/previews/lane-12-route-graph.png', 'lane-12-math-route-graph.png'],
  ['/project/previews/lane-12-science-poster.png', 'lane-12-science-poster.png'],
]);

for (const asset of pdfAssets) {
  const source = resolve(publicRoot, asset.path.slice(1));
  const target = resolve(publicRoot, asset.preview.slice(1));
  const data = new Uint8Array(await readFile(source));
  const document = await getDocument({ data, disableWorker: true, standardFontDataUrl }).promise;
  const page = await document.getPage(1);
  const original = page.getViewport({ scale: 1 });
  const scale = Math.min(maxDimension / original.width, maxDimension / original.height);
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: context, viewport }).promise;
  await mkdir(dirname(target), { recursive: true });
  const png = canvas.toBuffer('image/png');
  await writeFile(target, png);
  const evidenceName = evidenceByPreview.get(asset.preview);
  if (evidenceName) {
    await mkdir(visualEvidenceRoot, { recursive: true });
    await copyFile(target, resolve(visualEvidenceRoot, evidenceName));
  }
  console.log(`${asset.path} → ${asset.preview} (${canvas.width}×${canvas.height}, ${png.byteLength} bytes)`);
  await page.cleanup();
}
const disc = academicDisplayAssets.find(asset => asset.id === 'design');
if (disc) {
  await mkdir(visualEvidenceRoot, { recursive: true });
  await copyFile(resolve(publicRoot, disc.path.slice(1)), resolve(visualEvidenceRoot, 'lane-12-ict-game-disc.png'));
  console.log(`${disc.path} → visual QA evidence (checked-in image copy)`);
}
