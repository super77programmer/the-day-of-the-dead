// Cross-site link and language gate for the public/ documents.
// 1. Every literal /project/ and /academics/ asset in src/ resolves to a file under public/.
// 2. Every asset path that the Documents and Subject data build at run time resolves too.
// 3. No Arabic script in any text source or in the text layer of the PDFs and OOXML packages.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {sourceURL} from './helpers/source-loader.mjs';
import {restoreGermanBonus} from '../tools/restore-german-bonus.mjs';

const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'public');
restoreGermanBonus(root);
const ASSET = /\.(pdf|mp4|vtt|png|jpe?g|webp|gif|svg|ico|m4a|mp3|wav|docx|pptx|csv|html|ora)$/i;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function walk(dir, keep, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, keep, out);
    else if (keep(full)) out.push(full);
  }
  return out;
}

const isAssetPath = value => typeof value === 'string' && /^\/(project|academics)\//.test(value) && ASSET.test(value.split('?')[0]);
const publicFile = urlPath => path.join(publicDir, urlPath.split('?')[0].replace(/^\//, ''));

test('every literal /project/ and /academics/ asset in src/ exists under public/', () => {
  const sources = walk(path.join(root, 'src'), f => /\.(ts|tsx|mjs|js|css)$/.test(f));
  const missing = [];
  let checked = 0;
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    for (const [, ref] of text.matchAll(/['"`](\/(?:project|academics)\/[^'"`\s]+)['"`]/g)) {
      if (ref.includes('${') || !isAssetPath(ref)) continue;
      checked++;
      if (!existsSync(publicFile(ref))) missing.push(`${path.relative(root, file)} -> ${ref}`);
    }
  }
  assert.ok(checked > 20, `expected many literal asset references, found ${checked}`);
  assert.deepEqual(missing, []);
});

test('every asset that the Documents and Subject data build at run time exists under public/', async () => {
  const {documents} = await import(await sourceURL(path.join(root, 'src/academics/documents.ts')));
  const {subjects} = await import(await sourceURL(path.join(root, 'src/academics/subject-pages.ts')));
  const missing = [];
  const seen = new Set();
  const visit = (value, where) => {
    if (typeof value === 'string') {
      if (!/^\/(project|academics)\//.test(value) || !isAssetPath(value)) return;
      seen.add(value);
      if (!existsSync(publicFile(value))) missing.push(`${where} -> ${value}`);
    } else if (Array.isArray(value)) value.forEach((v, i) => visit(v, `${where}[${i}]`));
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) visit(v, `${where}.${k}`);
  };
  // Documents hold bare file names; the page joins them under /project/ or /academics/.
  for (const doc of documents) for (const [label, file] of doc.files ?? []) {
    const url = `/project/${file}`;
    seen.add(url);
    if (!existsSync(publicFile(url))) missing.push(`documents:${doc.id} "${label}" -> ${url}`);
  }
  for (const subject of subjects) visit(subject.downloads, `subjects:${subject.id}.downloads`);
  assert.ok(seen.size > 10, `expected many documented assets, found ${seen.size}`);
  assert.deepEqual(missing, []);
});

test('no Arabic script in any text source, Markdown, HTML or data file under the site', () => {
  const dirs = ['src', 'public', 'docs', 'tools', 'scripts', 'tests', 'specialist-notes'].map(d => path.join(root, d));
  const roots = [...dirs.filter(existsSync), ...['index.html', 'music.html', 'game.html', 'documents.html', 'maths-rally.html', 'maths-3d.html', 'math-bridge.html'].map(f => path.join(root, f)).filter(existsSync)];
  const isText = f => /\.(ts|tsx|mjs|cjs|js|json|md|css|html|csv|vtt|txt|py|sh|ps1|bat|xml|svg)$/i.test(f);
  const hits = [];
  for (const r of roots) {
    const files = statSync(r).isDirectory() ? walk(r, isText) : [r];
    for (const file of files) {
      if (file.includes(`${path.sep}.tmp${path.sep}`)) continue;
      if (ARABIC.test(readFileSync(file, 'utf8'))) hits.push(path.relative(root, file));
    }
  }
  assert.deepEqual(hits, []);
});

test('no Arabic script in the PDF text layer or OOXML packages (tools/audit-public-documents.py)', t => {
  const probe = spawnSync('python3', ['-c', 'import pypdf'], {encoding: 'utf8'});
  if (probe.status !== 0) {
    t.skip('pypdf is not installed here; run `pip install pypdf` and then `python3 tools/audit-public-documents.py` for the PDF check');
    return;
  }
  const run = spawnSync('python3', [path.join(root, 'tools/audit-public-documents.py'), '--json'], {encoding: 'utf8', maxBuffer: 64 << 20});
  assert.equal(run.status, 0, run.stderr || run.stdout.slice(0, 500));
  const report = JSON.parse(run.stdout);
  assert.ok(report.summary.pdf_files >= 18, `expected the PDF set, found ${report.summary.pdf_files}`);
  assert.equal(report.summary.pdf_arabic_pages, 0, 'Arabic in a PDF page');
  assert.equal(report.summary.ooxml_arabic_parts, 0, 'Arabic in an OOXML part');
  assert.equal(report.summary.pdf_bad_external_links, 0, 'malformed external PDF link');
  assert.equal(report.summary.ooxml_broken_internal_links, 0, 'broken internal OOXML relationship');
  assert.equal(report.summary.missing_local_references, 0, 'literal asset reference without a file');
});
