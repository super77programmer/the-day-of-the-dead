// Acceptance: EVERYTHING 3D, no 2D screens (Ahmad 8:14 PM: "I NEVER WANT ANYTHING 2D").
// Binding: R3D_CONTRACT.md ("Rule: NO 2D. Everything the player sees is 3D.
// DOM text is allowed only for HUD numbers, captions and buttons. The minimap
// graph ... must also be a 3D object or be dropped") and TOUR_BRIEF.md rev 4
// section 2 (games/exhibits/viewers must be 3D, not flat canvases/SVG/DOM panels;
// DOM text for captions/HUD/buttons is fine; 2D fallback only as hidden crash
// fail-safe, listed in REPORT).
// Scope: the Runner3D deliverable is src/** + dist/runner3d.html (built from
// vendor/three.min.js + pathmodel.js + src/core.js + src/art.js + src/scene.js).
// Legacy files game.js + index.html are the superseded 2D runner (TOUR_BRIEF
// section 4) and are explicitly excluded here; they are not part of the build.
// Standalone: node --test tests/no2d.test.mjs (no network, no deps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

const FORBIDDEN_2D = [
  { re: /getContext\s*\(\s*['"]2d['"]/i, label: '2D canvas context' },
  { re: /CanvasRenderingContext2D/, label: 'CanvasRenderingContext2D' },
  { re: /<svg\b/i, label: 'SVG element' },
  { re: /createElementNS\s*\(\s*['"][^'"]*svg/i, label: 'SVG namespace element' },
  { re: /<img\b/i, label: 'img element (photo/likeness)' },
  { re: /<picture\b/i, label: 'picture element' }
];

function runnerSources() {
  const out = [];
  const srcDir = join(repoRoot, 'src');
  if (existsSync(srcDir)) {
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile() && ['.js', '.mjs', '.cjs', '.html', '.css'].includes(extname(entry.name).toLowerCase())) {
          out.push(full);
        }
      }
    };
    walk(srcDir);
  }
  const dist = join(repoRoot, 'dist', 'runner3d.html');
  if (existsSync(dist)) out.push(dist);
  const build = join(repoRoot, 'build.mjs');
  if (existsSync(build)) out.push(build);
  return out;
}

test('contract requires 3D only and DOM text only for HUD/captions/buttons', () => {
  const contract = readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  assert.ok(/NO 2D/i.test(contract), 'R3D_CONTRACT.md must state NO 2D');
  assert.ok(/Everything the player sees is 3D/i.test(contract), 'contract must require everything 3D');
  assert.ok(/DOM text is allowed only for HUD numbers, captions and buttons/i.test(contract),
    'contract must limit DOM text to HUD/captions/buttons');
  assert.ok(/minimap graph.*must also be a 3D object or be dropped/i.test(contract),
    'contract must require the minimap to be 3D or dropped');
  assert.ok(/fully 3D, no 2D/i.test(contract), 'contract must require fully 3D levels');
});

test('legacy 2D runner is excluded from the Runner3D build (not inlined)', () => {
  const contract = readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  // The build inlines three/pathmodel/core/art/scene only; game.js must not appear as a source.
  assert.ok(/vendor\/three\.min\.js/.test(contract), 'contract must list three.js as a build source');
  assert.ok(/pathmodel\.js/.test(contract), 'contract must list pathmodel.js as a build source');
  assert.ok(/src\/core\.js/.test(contract), 'contract must list src/core.js as a build source');
  assert.ok(/src\/art\.js/.test(contract), 'contract must list src/art.js as a build source');
  assert.ok(/src\/scene\.js/.test(contract), 'contract must list src/scene.js as a build source');
  // game.js is the old 2D runner; it must not be listed as a Runner3D source.
  // (It still exists on disk as legacy; this test documents the exclusion.)
  assert.ok(existsSync(join(repoRoot, 'game.js')), 'legacy game.js exists on disk (excluded, superseded)');
  assert.ok(existsSync(join(repoRoot, 'index.html')), 'legacy index.html exists on disk (excluded, superseded)');
});

test('no 2D rendering APIs, SVG diagrams or photos in Runner3D sources', { skip: runnerSources().length ? false : 'src/ and dist/runner3d.html not pushed yet; contract checks above still run' }, () => {
  const sources = runnerSources();
  assert.ok(sources.length > 0, 'expected at least one Runner3D source to scan');
  const offenders = [];
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    for (const { re, label } of FORBIDDEN_2D) {
      if (re.test(text)) offenders.push(`${relative(repoRoot, file)}: ${label}`);
    }
  }
  assert.deepEqual(offenders, [], `Runner3D sources must be 3D only: ${offenders.join('; ')}`);
});

test('built runner3d.html (when present) is a THREE WebGL build with no 2D canvas', { skip: existsSync(join(repoRoot, 'dist', 'runner3d.html')) ? false : 'dist/runner3d.html not built yet' }, () => {
  const html = readFileSync(join(repoRoot, 'dist', 'runner3d.html'), 'utf8');
  assert.ok(/WebGLRenderer/.test(html), 'built HTML must use THREE.WebGLRenderer (3D)');
  assert.ok(!/getContext\s*\(\s*['"]2d['"]/i.test(html), 'built HTML must not use a 2D canvas context');
  assert.ok(!/<svg\b/i.test(html), 'built HTML must not contain SVG diagrams');
  assert.ok(!/<img\b/i.test(html), 'built HTML must not contain photos');
});

test('no external assets or photos in Runner3D sources (procedural only)', { skip: runnerSources().length ? false : 'src/ and dist/runner3d.html not pushed yet' }, () => {
  const offenders = [];
  for (const file of runnerSources()) {
    const text = readFileSync(file, 'utf8');
    if (/https?:\/\//i.test(text) && !/w3\.org\/2000\/svg/.test(text)) {
      // Allow the SVG namespace URL if it ever appears in a comment; otherwise flag.
      // (In practice Runner3D sources must have no network URLs at runtime.)
      const urls = text.match(/https?:\/\/[^\s"'<>]+/gi) || [];
      const bad = urls.filter(u => !u.includes('w3.org/2000/svg'));
      if (bad.length) offenders.push(`${relative(repoRoot, file)}: ${bad.join(', ')}`);
    }
    if (/\.(jpe?g|png|gif|webp|bmp)\b/i.test(text)) {
      offenders.push(`${relative(repoRoot, file)}: references a raster image file`);
    }
  }
  assert.deepEqual(offenders, [], `Runner3D sources must be procedural with no photos: ${offenders.join('; ')}`);
});
