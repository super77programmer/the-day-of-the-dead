import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const REQUIRED_SOURCES = Object.freeze([
  { file: 'vendor/three.min.js', label: 'three.js r149 UMD' },
  { file: 'pathmodel.js', label: 'pathmodel' },
  { file: 'src/levels/engine.js', label: 'Level engine (R3D.Levels)' },
  { file: 'src/levels/level1.js', label: 'Level 1 binding numbers' },
  { file: 'src/levels/level2.js', label: 'Level 2 binding numbers' },
  { file: 'src/levels/level3.js', label: 'Level 3 binding numbers' },
  { file: 'src/levels/level4.js', label: 'Level 4 binding numbers' },
  { file: 'src/levels/level5.js', label: 'Level 5 binding numbers' },
  { file: 'src/levels/level6.js', label: 'Level 6 binding numbers' },
  { file: 'src/core.js', label: 'Runner Core logic' },
  { file: 'src/art.js', label: 'Runner Art' },
  { file: 'src/scene.js', label: 'Runner Scene' }
]);

export const OPTIONAL_CSS = Object.freeze(['src/hud.css', 'src/style.css']);
export const OPTIONAL_HUD = 'src/hud.html';

export const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;

export function hasArabic(text) {
  return ARABIC_RE.test(String(text));
}

export function assertNoArabic(text, label) {
  if (hasArabic(text)) throw new Error(`Arabic text found in ${label}`);
}

export function escapeScriptClose(text) {
  return String(text).replace(/<\/script/gi, '<\\/script');
}

export function escapeStyleClose(text) {
  return String(text).replace(/<\/style/gi, '<\\/style');
}

function readOptional(root, file) {
  const full = resolve(root, file);
  return existsSync(full) ? readFileSync(full, 'utf8') : null;
}

export function checkHtml(html) {
  assertNoArabic(html, 'built HTML');

  if (/<script\b[^>]*\bsrc\s*=/i.test(html)) {
    throw new Error('built HTML must not contain an external <script src=...>');
  }
  if (/<link\b[^>]*\bhref\s*=/i.test(html)) {
    throw new Error('built HTML must not contain an external <link href=...>');
  }

  const tagRe = /<(?:script|link|img|iframe|audio|video|source|a)\b[^>]*>/gi;
  for (const tag of html.match(tagRe) || []) {
    const attr = /\b(?:src|href)\s*=\s*["']([^"']*)["']/i.exec(tag);
    if (!attr) continue;
    const value = attr[1].trim();
    if (!value.startsWith('#') && !/^data:/i.test(value)) {
      throw new Error(`external src/href is not allowed: ${value}`);
    }
  }

  const bodyEnd = html.toLowerCase().lastIndexOf('</body>');
  if (bodyEnd === -1) throw new Error('built HTML is missing </body>');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!scripts.length) throw new Error('built HTML has no inlined scripts');
  for (const script of scripts) {
    if (/<\/script/i.test(script[1])) throw new Error('a </script sequence remained inside an inlined script');
    const start = script.index;
    const end = start + script[0].length;
    if (start > bodyEnd || end > bodyEnd) throw new Error('all scripts must be inside the body');
  }
  const last = scripts[scripts.length - 1];
  const tail = html.slice(last.index + last[0].length, bodyEnd);
  if (tail.trim() !== '') throw new Error('scripts must be the last thing in the body');
  return true;
}

export function renderHtml({ css = '', hud = '', scripts = [] }) {
  const scriptTags = scripts.map(source => `<script>\n${escapedScriptForTag(source)}\n</script>`).join('\n');
  const style = css.trim() ? `<style>\n${css}\n</style>\n` : '';
  const hudBlock = hud.trim() ? `${hud}\n` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Path of Remembrance - 3D Runner</title>
${style}</head>
<body>
<div id="app"></div>
${hudBlock}${scriptTags}
</body>
</html>
`;
}

function escapedScriptForTag(source) {
  return escapeScriptClose(source);
}

export function buildHtml({ root = process.cwd(), sources = REQUIRED_SOURCES } = {}) {
  const scripts = [];
  for (const { file } of sources) {
    const full = resolve(root, file);
    if (!existsSync(full)) throw new Error(`missing required source: ${file}`);
    const source = readFileSync(full, 'utf8');
    assertNoArabic(source, file);
    scripts.push(source);
  }

  let css = '';
  for (const file of OPTIONAL_CSS) {
    const source = readOptional(root, file);
    if (source === null) continue;
    assertNoArabic(source, file);
    if (/<\/style/i.test(source)) throw new Error(`a </style sequence is not allowed inside ${file}`);
    css += escapeStyleClose(source) + '\n';
  }

  const hud = readOptional(root, OPTIONAL_HUD);
  if (hud !== null) {
    assertNoArabic(hud, OPTIONAL_HUD);
    if (/<\/script/i.test(hud)) throw new Error(`a </script sequence is not allowed inside ${OPTIONAL_HUD}`);
  }

  const html = renderHtml({ css, hud: hud || '', scripts });
  checkHtml(html);
  return html;
}

export function writeBuild({ root = process.cwd(), out = 'dist/runner3d.html' } = {}) {
  const html = buildHtml({ root });
  const target = resolve(root, out);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html, 'utf8');
  return { html, out: target };
}

function main() {
  const { out } = writeBuild({ root: process.cwd(), out: 'dist/runner3d.html' });
  process.stdout.write(`built ${out} (${statSync(out).size} bytes)\n`);
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`build failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

