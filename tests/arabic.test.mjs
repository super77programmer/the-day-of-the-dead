import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertNoArabic, hasArabic } from '../build.mjs';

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
  for (const sample of ['\u0645\u0631\u062d\u0628\u0627', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629',
    '\u0644\u0627', '\u06FF', '\u0750', '\u08A0', '\uFB50', '\uFE70']) {
    assert.equal(hasArabic(sample), true, `should detect ${JSON.stringify(sample)}`);
  }
  for (const sample of ['Path of Remembrance', 'Día de los Muertos', 'mañana', 'piñata', '¡Hola!',
    'El camino de la memoria', 'y = -0.5(x - 6)² + 4', '']) {
    assert.equal(hasArabic(sample), false, `should allow ${JSON.stringify(sample)}`);
  }
  assert.throws(() => assertNoArabic('const label = "\u0645\u0631\u062d\u0628\u0627";', 'fixture.js'), /Arabic/i);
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
