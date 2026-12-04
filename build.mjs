/*
 * build.mjs — inline everything into ONE standalone dist/runner3d.html.
 * Plain Node, no dependencies: node build.mjs
 *
 * Checks (fail the build on any):
 *   - every script source parses (new Function)
 *   - no `</script` inside inlined script bodies
 *   - no Arabic characters anywhere in the output
 *   - no external src/href/@import/url(http...) references
 */
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const outFile = join(dist, 'runner3d.html');

const SCRIPTS = [
  ['vendor/three.min.js', true],
  ['pathmodel.js', true],
  ['src/core.js', false],
  ['src/art.js', false],
  ['src/scene.js', false]
];

const errors = [];

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function check(label, text) {
  if (/<\/script/i.test(text)) {
    errors.push(`${label}: contains "</script" which would break the HTML inline`);
  }
  const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  if (arabic.test(text)) errors.push(`${label}: contains Arabic characters`);
}

function parseCheck(label, text) {
  try {
    // eslint-disable-next-line no-new-func
    new Function(text);
  } catch (e) {
    errors.push(`${label}: does not parse — ${e.message}`);
  }
}

const css = read('src/hud.css');
check('src/hud.css', css);

const scriptBlocks = [];
for (const [rel, minified] of SCRIPTS) {
  const text = read(rel);
  check(rel, text);
  if (!minified) parseCheck(rel, text);
  scriptBlocks.push({ rel, text });
}

const boot = `(function () {
  'use strict';
  var canvas = document.getElementById('r3d-canvas');
  if (!canvas) throw new Error('r3d-canvas missing');
  window.__r3d = window.R3D.Scene.create(canvas, {});
}());`;
parseCheck('boot', boot);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Runner3D — Level 2 · The Parabola Arch</title>
<style>
${css}
</style>
</head>
<body>
<canvas id="r3d-canvas"></canvas>
${scriptBlocks.map(s => `<script>\n${s.text}\n</script>`).join('\n')}
<script>
${boot}
</script>
</body>
</html>
`;

/* whole-output checks (script bodies were already checked above) */
const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
if (arabic.test(html)) errors.push('dist/runner3d.html: contains Arabic characters');
const ext = html.match(/(?:src|href)\s*=\s*["'](?:https?:)?\/\/[^"']*["']/i) ||
            html.match(/@import\s+["']https?:/i) ||
            html.match(/url\(\s*["']?https?:/i);
if (ext) errors.push(`dist/runner3d.html: external reference ${ext[0]}`);

if (errors.length) {
  console.error('BUILD FAILED');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

mkdirSync(dist, { recursive: true });
writeFileSync(outFile, html, 'utf8');

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log('BUILD OK — dist/runner3d.html');
console.log(`  ${kb(statSync(outFile).size)} total`);
for (const [rel] of SCRIPTS) console.log(`  + ${rel} (${kb(statSync(join(root, rel)).size)})`);
console.log('  + src/hud.css');
console.log('  checks: parse OK · no </script> in scripts · no Arabic · no external refs');
