import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildHtml, checkHtml, hasArabic, REQUIRED_SOURCES, writeBuild } from '../build.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const tempBase = existsSync('/tmp/opencode') ? '/tmp/opencode' : tmpdir();

function fixture(overrides = {}) {
  const dir = mkdtempSync(join(tempBase, 'r3d-build-'));
  const files = {
    'vendor/three.min.js': '(function(){ globalThis.THREE = { REVISION: "149" }; }());\n',
    'pathmodel.js': '(function(){ const api = { end: 24, f: x => x };\n' +
      'if (typeof module !== "undefined" && module.exports) module.exports = api; else window.PathModel = api; }());\n',
    'src/levels/engine.js': 'window.R3D = window.R3D || {}; window.R3D.Levels = { ORDER: "engine" };\n',
    'src/levels/level1.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 1: { ORDER: "level1" } };\n',
    'src/levels/level2.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 2: { ORDER: "level2" } };\n',
    'src/levels/level3.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 3: { ORDER: "level3" } };\n',
    'src/levels/level4.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 4: { ORDER: "level4" } };\n',
    'src/levels/level5.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 5: { ORDER: "level5" } };\n',
    'src/levels/level6.js': 'window.R3D = window.R3D || {}; window.R3D.LevelData = { 6: { ORDER: "level6" } };\n',
    'src/core.js': 'window.R3D = window.R3D || {}; window.R3D.Core = { ORDER: "core" };\n',
    'src/art.js': 'window.R3D = window.R3D || {}; window.R3D.Art = { ORDER: "art" };\n',
    'src/scene.js': 'window.R3D = window.R3D || {}; window.R3D.Scene = { ORDER: "scene" };\n',
    'src/hud.css': 'body { margin: 0; color: #f4b942; }\n',
    ...overrides
  };
  for (const [name, body] of Object.entries(files)) {
    if (body === null) continue;
    const full = join(dir, name);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, body, 'utf8');
  }
  return dir;
}

function scriptBodies(html) {
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
}

function withFixture(overrides, fn) {
  const dir = fixture(overrides);
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('build inlines three.js, pathmodel, core, art, scene and css with scripts last in the body', () => {
  withFixture({}, dir => {
    const html = buildHtml({ root: dir });
    assert.equal(checkHtml(html), true);
    assert.ok(html.includes('<style>'), 'css is inlined');
    assert.ok(html.includes('color: #f4b942'));
    assert.ok(html.includes('REVISION: "149"'));
    assert.ok(html.includes('PathModel'));
    assert.ok(html.includes('ORDER: "core"'));
    assert.ok(html.includes('ORDER: "art"'));
    assert.ok(html.includes('ORDER: "scene"'));

    const order = ['REVISION: "149"', 'PathModel', 'ORDER: "engine"', 'ORDER: "level1"', 'ORDER: "level2"', 'ORDER: "level3"', 'ORDER: "level4"', 'ORDER: "level5"', 'ORDER: "level6"', 'ORDER: "core"', 'ORDER: "art"', 'ORDER: "scene"']
      .map(marker => html.indexOf(marker));
    for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], 'sources are inlined in contract order');

    const bodyEnd = html.lastIndexOf('</body>');
    const lastScript = html.lastIndexOf('</script>');
    assert.ok(lastScript < bodyEnd);
    assert.equal(html.slice(lastScript + '</script>'.length, bodyEnd).trim(), '', 'nothing follows the scripts');
    assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html), 'no external script src');
    assert.ok(!/<link\b[^>]*\bhref\s*=/i.test(html), 'no external link href');
  });
});

test('every inlined script parses with vm.Script', () => {
  withFixture({}, dir => {
    const html = buildHtml({ root: dir });
    const bodies = scriptBodies(html);
    assert.equal(bodies.length, REQUIRED_SOURCES.length);
    bodies.forEach((body, index) => {
      assert.doesNotThrow(() => new vm.Script(body, { filename: `inlined-${index}.js` }));
    });
  });
});

test('a literal </script inside a source is escaped, stays parseable and cannot close the tag', () => {
  const source = 'const closing = "</script>";\nwindow.R3D = { Core: { closing } };\n';
  withFixture({ 'src/core.js': source }, dir => {
    const html = buildHtml({ root: dir });
    const bodies = scriptBodies(html);
    assert.equal(bodies.length, REQUIRED_SOURCES.length);
    for (const body of bodies) assert.ok(!/<\/script/i.test(body));
    const core = bodies[REQUIRED_SOURCES.findIndex(item => item.file === 'src/core.js')];
    assert.ok(core.includes('<\\/script>'), 'the closing sequence is escaped');
    assert.doesNotThrow(() => new vm.Script(core));
  });
});

test('checkHtml rejects external src/href and the build rejects Arabic text', () => {
  assert.throws(
    () => checkHtml('<html><body><script src="https://cdn.example/three.js"></script></body></html>'),
    /external|script src/i
  );
  assert.throws(
    () => checkHtml('<html><body><link href="style.css"><script>1</script></body></html>'),
    /external|link href/i
  );
  assert.throws(
    () => checkHtml('<html><body><img src="pic.png"><script>1</script></body></html>'),
    /external/i
  );
  assert.equal(hasArabic('English and Español only'), false);
  assert.equal(hasArabic('\u0645\u0631\u062d\u0628\u0627'), true);
  withFixture({ 'src/art.js': 'const bad = "\u0645\u0631\u062d\u0628\u0627";\n' }, dir => {
    assert.throws(() => buildHtml({ root: dir }), /Arabic/i);
  });
});

test('writeBuild creates dist/runner3d.html and reports the path', () => {
  withFixture({}, dir => {
    const result = writeBuild({ root: dir });
    assert.equal(result.out, join(dir, 'dist/runner3d.html'));
    assert.equal(readFileSync(result.out, 'utf8'), result.html);
    assert.equal(checkHtml(result.html), true);
  });
});

const realSourcesPresent = REQUIRED_SOURCES.every(({ file }) => existsSync(join(repoRoot, file)));
test('the real src/ tree builds and its scripts parse', { skip: realSourcesPresent ? false : 'src/core.js, src/art.js or src/scene.js not pushed yet' }, () => {
  const html = buildHtml({ root: repoRoot });
  assert.equal(checkHtml(html), true);
  const bodies = scriptBodies(html);
  assert.equal(bodies.length, REQUIRED_SOURCES.length);
  bodies.forEach((body, index) => {
    assert.doesNotThrow(() => new vm.Script(body, { filename: `real-inlined-${index}.js` }));
  });
  assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html));
  assert.ok(!/<link\b[^>]*\bhref\s*=/i.test(html));
  assert.ok(!hasArabic(html));
});

