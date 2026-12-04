// Acceptance: no Arabic anywhere (EN, ES only for the runner; tour allows EN/ES/FR/DE).
// Binding: R3D_CONTRACT.md ("No Arabic text anywhere (EN, ES only)") and
// TOUR_BRIEF.md rev 4 section 2 ("No Arabic anywhere (EN, ES, FR, DE only)").
// Standalone: node --test tests/arabic-scan.test.mjs (no network, no deps).
// NOTE: Arabic samples below use unicode escapes so this file itself stays Arabic-free.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;
export function hasArabic(text) {
  return ARABIC_RE.test(String(text));
}
export function assertNoArabic(text, label) {
  if (hasArabic(text)) throw new Error(`Arabic text found in ${label}`);
}

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const TEXT_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.html', '.htm', '.css', '.md', '.json',
  '.txt', '.svg', '.xml', '.yml', '.yaml'
]);
const SKIP_DIRECTORIES = new Set(['.git', 'node_modules']);

function textFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRECTORIES.has(entry.name)) textFiles(join(dir, entry.name), out);
    } else if (entry.isFile() && TEXT_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

test('Arabic detection covers the Arabic blocks and leaves English/Spanish alone', () => {
  for (const sample of ['\u0645\u0631\u062D\u0628\u0627', '\u0627\u0644\u0639\u0631\u0628\u064A\u0629',
    '\u0644\u0627', '\u06FF', '\u0750', '\u08A0', '\uFB50', '\uFE70']) {
    assert.equal(hasArabic(sample), true, `should detect ${JSON.stringify(sample)}`);
  }
  for (const sample of ['Path of Remembrance', 'Día de los Muertos', 'mañana', 'piñata', '¡Hola!',
    'El camino de la memoria', 'y = -0.5(x - 6)² + 4', '']) {
    assert.equal(hasArabic(sample), false, `should allow ${JSON.stringify(sample)}`);
  }
  assert.throws(() => assertNoArabic('const label = "\u0645\u0631\u062D\u0628\u0627";', 'fixture.js'), /Arabic/i);
});

test('no shipped text file contains Arabic text', () => {
  const offenders = [];
  for (const file of textFiles(repoRoot)) {
    const text = readFileSync(file, 'utf8');
    if (hasArabic(text)) offenders.push(relative(repoRoot, file));
  }
  assert.deepEqual(offenders, [], `Arabic text must not appear in shipped files: ${offenders.join(', ')}`);
});

test('every text file is readable as UTF-8 (no mojibake from a bad encoding)', () => {
  for (const file of textFiles(repoRoot)) {
    const bytes = readFileSync(file);
    assert.equal(statSync(file).size >= 0, true);
    assert.doesNotThrow(() => new TextDecoder('utf-8', { fatal: true }).decode(bytes), relative(repoRoot, file));
  }
});

test('runner contract explicitly requires no Arabic and EN/ES only', () => {
  const contract = readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  assert.ok(/No Arabic text anywhere/i.test(contract), 'R3D_CONTRACT.md must require no Arabic');
  assert.ok(/EN, ES only/i.test(contract), 'R3D_CONTRACT.md must limit the runner to EN/ES');
});
