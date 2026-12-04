import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import ts from 'typescript';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFile(path.join(root, f), 'utf8');

// ── helpers ──────────────────────────────────────────────────────────────────

async function listTextFiles(dir, acc = []) {
  const entries = await readdir(dir, {withFileTypes: true});
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.git', '.cache', 'dist', 'build'].includes(e.name)) continue;
      await listTextFiles(full, acc);
    } else if (/\.(ts|mjs|js|css|html|json|md|txt|csv|vtt|svg)$/.test(e.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const ARABIC = cp =>
  (0x600 <= cp && cp <= 0x6FF) || (0x750 <= cp && cp <= 0x77F) ||
  (0x8A0 <= cp && cp <= 0x8FF) || (0xFB50 <= cp && cp <= 0xFDFF) ||
  (0xFE70 <= cp && cp <= 0xFEFF);

function hasArabic(text) {
  for (const ch of text) if (ARABIC(ch.codePointAt(0))) return true;
  return false;
}

/** Decode a JS string literal body (text between the quotes) per JS semantics. */
function decodeLiteral(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '\\') {
      const n = raw[++i];
      if (n === 'n') out += '\n';
      else if (n === 't') out += '\t';
      else if (n === 'r') out += '\r';
      else if (n === '\\') out += '\\';
      else if (n === "'") out += "'";
      else if (n === '"') out += '"';
      else if (n === '`') out += '`';
      else if (n === '0') out += '\0';
      else out += n;
    } else out += c;
  }
  return out;
}

/** Extract the real crossFade function (and ENTRY_FADE_MS) from src/main.ts. */
async function loadCrossFade() {
  const mainTs = await read('src/main.ts');
  const entry = mainTs.match(/const ENTRY_FADE_MS=[^;]+;/);
  const fn = mainTs.match(/function crossFade\([\s\S]*?\n\}/);
  assert.ok(entry && fn, 'crossFade and ENTRY_FADE_MS must exist in src/main.ts');
  const code = ts.transpileModule(entry[0] + '\n' + fn[0], {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext},
  }).outputText;
  return new Function(code + '\nreturn crossFade;')();
}

// ── 1. chooser opens first ──────────────────────────────────────────────────

test('entry contract: chooser opens first on a normal boot', async () => {
  const mainTs = await read('src/main.ts');
  // Default boot path (no mode in the URL) unhides the chooser and starts no mode.
  assert.match(
    mainTs,
    /else\{chooserEl\.hidden=false;setTourMode\(null\);/,
    'default boot unhides the chooser and sets no tour mode'
  );
  // The mode deep-links only run when the URL carries a mode.
  assert.match(mainTs, /location\.search\.includes\('mode=data-files'\)/, 'data-files mode is URL-gated');
  assert.match(mainTs, /location\.search\.includes\('mode=free-roam'\)/, 'free-roam mode is URL-gated');
  assert.match(mainTs, /location\.search\.includes\('mode=academic-tour'\)/, 'academic-tour mode is URL-gated');
  // Entering a mode fades the chooser OUT (it was the first thing shown).
  assert.match(mainTs, /crossFade\(\[chooserEl\],\[worldEl,experienceEl\]\)/, 'world entry fades the chooser out');
  assert.match(mainTs, /crossFade\(\[worldEl,experienceEl,chooserEl\],\[dataFilesEl\]\)/, 'Data/Files entry fades the chooser out');
});

// ── 2. Data/Files open then Close restores the chooser visibly at opacity 1 ─

test('entry contract: Data/Files close restores the chooser, visible at opacity 1', async () => {
  const mainTs = await read('src/main.ts');
  // Close routes back to the chooser when Data/Files was opened from the chooser.
  assert.match(
    mainTs,
    /if\(fromWorld\)\{[\s\S]*?crossFade\(\[dataFilesEl\],\[worldEl,experienceEl\]\);\s*\}else\{[\s\S]*?crossFade\(\[dataFilesEl\],\[chooserEl\]\);/,
    'Data/Files close cross-fades back to the chooser (or world)'
  );
  assert.match(mainTs, /returnMode=fromWorld\?dataFilesReturnMode:null;[\s\S]*?setTourMode\(returnMode\);/, 'Data / Files restores its exact originating mode');
  // crossFade unhides inEls before fading opacity in (no stuck-hidden blank screen).
  assert.match(
    mainTs,
    /for\(const el of inEls\)\{el\.hidden=false;el\.classList\.add\('entry-fade-out'\);\}/,
    'crossFade unhides inEls before the fade-in'
  );

  // CSS contract: entry-fade-out is the only thing that forces opacity 0, and the
  // chooser's base opacity is 1, so removing the class restores opacity 1.
  const css = await read('src/immersive-controls.css');
  assert.match(css, /\.entry-fade-out\{opacity:0!important\}/, 'entry-fade-out forces opacity 0');
  assert.match(css, /#mode-chooser,#data-files,#world,#experience\{transition:opacity 0\.35s ease\}/, 'entry screens cross-fade opacity');
  const chooserBase = css.match(/#mode-chooser\{[^}]*\}/);
  assert.ok(chooserBase, '#mode-chooser base rule exists');
  assert.doesNotMatch(chooserBase[0], /opacity:\s*0/, '#mode-chooser base opacity is not 0 (defaults to 1)');

  // Behavioural: drive the REAL crossFade extracted from main.ts in jsdom.
  const crossFade = await loadCrossFade();
  const dom = new JSDOM('<!doctype html><body></body>', {pretendToBeVisual: true});
  const {document} = dom.window;
  globalThis.window = dom.window;
  globalThis.document = document;
  try {
    const chooser = document.createElement('div');
    chooser.id = 'mode-chooser';
    chooser.hidden = true;
    const dataFiles = document.createElement('div');
    dataFiles.id = 'data-files';
    document.body.append(chooser, dataFiles);

    // Data/Files open: chooser fades out, data-files fades in.
    crossFade([chooser], [dataFiles]);
    assert.equal(dataFiles.hidden, false, 'crossFade unhides the incoming panel immediately');
    await new Promise(r => setTimeout(r, 450));
    assert.equal(chooser.hidden, true, 'outgoing chooser is hidden after the fade');
    assert.equal(dataFiles.classList.contains('entry-fade-out'), false, 'incoming panel fade class cleared');

    // Close: data-files fades out, chooser fades back in.
    crossFade([dataFiles], [chooser]);
    assert.equal(chooser.hidden, false, 'crossFade unhides the chooser before fading it back in');
    await new Promise(r => setTimeout(r, 450));
    assert.equal(chooser.hidden, false, 'chooser stays visible after close');
    assert.equal(chooser.classList.contains('entry-fade-out'), false, 'chooser fade class cleared -> opacity returns to 1');
    assert.equal(dataFiles.hidden, true, 'data-files hidden after close');
  } finally {
    dom.window.close();
  }
});

// ── 3. no shader string contains a literal backslash-n ─────────────────────

test('entry contract: no shader string contains a literal backslash-n', async () => {
  const files = await listTextFiles(path.join(root, 'src'));
  const shaderFiles = files.filter(f => /\.(ts|mjs)$/.test(f));
  const problems = [];

  for (const file of shaderFiles) {
    const content = await readFile(file, 'utf8');

    // (a) fragmentShader / vertexShader string literals.
    const literalRe = /(fragmentShader|vertexShader)\s*[:=]\s*(['"`])([\s\S]*?)\2/g;
    for (const m of content.matchAll(literalRe)) {
      const decoded = decodeLiteral(m[3]);
      if (decoded.includes('\\n')) {
        problems.push(`${path.relative(root, file)}: ${m[1]} literal contains literal backslash-n`);
      }
    }

    // (b) .replace() strings injected into shaders (e.g. onBeforeCompile).
    const injectRe = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\.(?:vertexShader|fragmentShader))\s*\.\s*replace\(\s*(['"`])([\s\S]*?)\2\s*,\s*(['"`])([\s\S]*?)\4/g;
    for (const m of content.matchAll(injectRe)) {
      const decoded = decodeLiteral(m[5]);
      if (decoded.includes('\\n')) {
        problems.push(`${path.relative(root, file)}: shader replacement contains literal backslash-n`);
      }
    }
  }

  assert.deepEqual(problems, [], 'no shader string may contain a literal backslash-n');
});

// ── 4. no Arabic text in any page or PDF source ───────────────────────────

test('entry contract: no Arabic text in any page or PDF source', async () => {
  const problems = [];

  // (a) every text source in the repo (pages, src, docs, tests, data).
  const textFiles = await listTextFiles(root);
  for (const file of textFiles) {
    const text = await readFile(file, 'utf8');
    if (hasArabic(text)) problems.push(`text source: ${path.relative(root, file)}`);
  }

  // (b) PDF sources: extract the actual text strings (inflate streams, read the
  // Tj/TJ operators) and check for Arabic. Raw byte scans false-positive on
  // embedded font/image binary, so only decoded text counts.
  const pdfDir = path.join(root, 'public');

  function inflateAll(buf) {
    let out = Buffer.alloc(0), idx = 0;
    while (true) {
      const s = buf.indexOf('stream', idx);
      if (s < 0) break;
      let st = s + 6;
      if (buf[st] === 13) st++;
      if (buf[st] === 10) st++;
      const e = buf.indexOf('endstream', st);
      if (e < 0) break;
      try { out = Buffer.concat([out, zlib.inflateSync(buf.slice(st, e))]); } catch { /* not flate */ }
      idx = e + 9;
    }
    return out;
  }

  function decodePdfString(body) {
    let out = '';
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '\\') {
        const n = body[++i];
        if (n === 'n') out += '\n';
        else if (n === 'r') out += '\r';
        else if (n === 't') out += '\t';
        else if (n === 'b') out += '\b';
        else if (n === 'f') out += '\f';
        else if (n === '(') out += '(';
        else if (n === ')') out += ')';
        else if (n === '\\') out += '\\';
        else if (n >= '0' && n <= '7') {
          let o = n;
          while (o.length < 3 && body[i + 1] >= '0' && body[i + 1] <= '7') { i++; o += body[i]; }
          out += String.fromCharCode(parseInt(o, 8) & 255);
        } else out += n;
      } else out += c;
    }
    return out;
  }

  function extractPdfText(buf) {
    const data = inflateAll(buf);
    const text = data.toString('latin1');
    let found = '';
    const re = /\((?:\\.|[^\\()])*\)\s*(?:Tj|'|")|<([0-9A-Fa-f\s]+)>\s*Tj|\[((?:\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|\s|[-+0-9.])*)\]\s*TJ/g;
    let m;
    while ((m = re.exec(text))) {
      if (m[0].startsWith('(')) found += decodePdfString(m[0].slice(1, m[0].lastIndexOf(')')));
      else if (m[1]) found += Buffer.from(m[1].replace(/\s/g, ''), 'hex').toString('latin1');
      else if (m[2]) {
        const sre = /\((?:\\.|[^\\()])*\)/g;
        let s;
        while ((s = sre.exec(m[2]))) found += decodePdfString(s[0].slice(1, s[0].lastIndexOf(')')));
      }
    }
    return found;
  }

  async function scanDir(dir) {
    const entries = await readdir(dir, {withFileTypes: true});
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await scanDir(full);
      else if (e.name.toLowerCase().endsWith('.pdf')) {
        const buf = await readFile(full);
        const text = extractPdfText(buf);
        if (hasArabic(text)) problems.push(`pdf: ${path.relative(root, full)}`);
      }
    }
  }
  await scanDir(pdfDir);

  assert.deepEqual(problems, [], 'no Arabic text in any page or PDF source');
});

// ── 5. zero console.error calls on boot (static) ──────────────────────────

test('entry contract: zero console.error calls on boot (static)', async () => {
  const files = await listTextFiles(path.join(root, 'src'));
  const problems = [];

  for (const file of files) {
    const content = await readFile(file, 'utf8');
    // Pre-compute every catch-block body range [openBrace, closeBrace).
    const catchRanges = [];
    for (const cm of content.matchAll(/\bcatch\b/g)) {
      const after = content.slice(cm.index + cm[0].length);
      const brace = after.indexOf('{');
      if (brace < 0) continue;
      const open = cm.index + cm[0].length + brace;
      let depth = 0;
      let close = -1;
      for (let i = open; i < content.length; i++) {
        if (content[i] === '{') depth++;
        else if (content[i] === '}') { depth--; if (depth === 0) { close = i; break; } }
      }
      if (close > open) catchRanges.push([open, close]);
    }
    for (const m of content.matchAll(/console\.error\s*\(/g)) {
      const idx = m.index;
      const inCatch = catchRanges.some(([open, close]) => idx > open && idx < close);
      if (!inCatch) {
        problems.push(`${path.relative(root, file)}: console.error at offset ${idx} is not inside a catch block`);
      }
    }
  }

  assert.deepEqual(problems, [], 'console.error may only appear inside catch (error) blocks, never on the boot path');
});
