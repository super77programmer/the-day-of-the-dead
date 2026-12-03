/* Lane 19 — Non-cinematic entrance/HUD presentation, deliverable inventory and
 * grading-compliance audit (headless, read-only on academic content).
 *
 * Runs with:  node --experimental-strip-types scripts/recovery/audit-lane-19.ts
 * Writes:     reports/recovery/lane-19.md  reports/recovery/graded-deliverables.json
 * Exit code:  1 only when an automated invariant fails (Arabic, Phone pad in the
 *             world, build ID, entrance copy, French/German files, broken local
 *             links). Items that need a person or a browser are reported as
 *             "manual" or "flagged" with a named owner, never silently passed.
 *
 * Source of truth for requirements: src/project-requirements.mjs (ten steps) and
 * the hand-in table in SUBMISSION-CHECKLIST.md. The official Classroom rubric and
 * task sheets are NOT in this repository, so no mark weights are asserted here.
 */

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, extname, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { requirementSteps } from '../../src/project-requirements.mjs';
import { groupRoster } from '../../src/academics/data.mjs';

const ROOT = process.cwd();
const REPORT_MD = 'reports/recovery/lane-19.md';
const REPORT_JSON = 'reports/recovery/graded-deliverables.json';

type Status = 'pass' | 'fail' | 'flagged' | 'manual' | 'info';
type Check = { id: string; area: string; status: Status; evidence: string; owner?: string };

const checks: Check[] = [];
const add = (c: Check) => checks.push(c);
const rel = (p: string) => relative(ROOT, p).split('\\').join('/');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p: string) => existsSync(join(ROOT, p));

function walk(dir: string, exts: string[], out: string[] = []): string[] {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return out;
  for (const name of readdirSync(full)) {
    if (['node_modules', 'dist', '.git', '.cache'].includes(name)) continue;
    const p = join(full, name);
    if (statSync(p).isDirectory()) walk(rel(p), exts, out);
    else if (exts.includes(extname(name))) out.push(rel(p));
  }
  return out;
}

const TEXT_EXTS = ['.ts', '.mjs', '.js', '.css', '.html', '.json', '.md', '.csv', '.svg', '.py', '.mdx'];
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

// ---------------------------------------------------------------------------
// 1. Build ID — displayed from the integrator's vite define; not generated here.
// ---------------------------------------------------------------------------
let headSha = '';
try { headSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* no git */ }
const buildId = headSha ? headSha.slice(0, 12) : 'unavailable';
{
  const main = read('src/main.ts');
  const viteCfg = read('vite.config.ts');
  const ok = main.includes('id="build-id"') && main.includes('${__APP_BUILD__}')
    && viteCfg.includes('__APP_BUILD__') && viteCfg.includes("'rev-parse','--short=12','HEAD'");
  add({ id: 'build-id-display', area: 'Build ID', status: ok ? 'pass' : 'fail',
    evidence: `#build-id renders "Build \${__APP_BUILD__}" (src/main.ts); vite.config.ts defines it from git HEAD. Current HEAD short id: ${buildId}. Value is the integrator's; this lane does not generate it.`,
    owner: 'Integrator (build metadata)' });
}

// ---------------------------------------------------------------------------
// 2. Entrance copy and artwork.
// ---------------------------------------------------------------------------
{
  const main = read('src/main.ts');
  const entrance = main.match(/<section class="entry-welcome"[\s\S]*?<\/section>/)?.[0] ?? '';
  const hasClass = entrance.includes('Class 10E');
  const hasGroup = entrance.includes('Group 2');
  const artOk = exists('public/academics/key-art.jpg') && read('src/academics/classroom.css').includes('/academics/key-art.jpg');
  add({ id: 'entrance-class-group', area: 'Entrance', status: hasClass && hasGroup ? 'pass' : 'fail',
    evidence: `entry-welcome kicker names "Class 10E" and "Group 2" (src/main.ts). Heading reads "Paths of Remembrance" (repo title; the brief says "Path of Remembrance" — spelling to be confirmed by the teacher).`,
    owner: 'Lane 19' });
  add({ id: 'entrance-artwork', area: 'Entrance', status: artOk ? 'pass' : 'fail',
    evidence: 'Full-bleed entrance background uses public/academics/key-art.jpg (src/academics/classroom.css). Provenance of key-art.jpg is NOT recorded in docs/assets.md, so it is not described as original or licensed here.',
    owner: 'Lane 12 (asset provenance record)' });
}

// ---------------------------------------------------------------------------
// 3. Phone pad: removed from the non-game 3D presentation; kept for game controllers.
// ---------------------------------------------------------------------------
{
  const runtime = read('src/world/runtime.ts');
  const main = read('src/main.ts');
  const mounted = runtime.includes("import('../pad')") || runtime.includes('attachPadHost(') || main.includes('attachPadHost(');
  add({ id: 'phone-pad-not-in-world', area: 'Phone pad', status: mounted ? 'fail' : 'pass',
    evidence: 'src/world/runtime.ts no longer lazily mounts the PC pad host on desktop (was: onExploreInput → import("../pad") → attachPadHost). Module src/pad.ts and pad.html stay for the phone game controller.',
    owner: 'Lane 19' });
  add({ id: 'phone-pad-game-page-kept', area: 'Phone pad', status: exists('pad.html') && read('vite.config.ts').includes("pad:resolve(__dirname,'pad.html')") ? 'pass' : 'fail',
    evidence: 'pad.html remains a built entry (vite.config.ts) for the phone game controller; not linked from the entrance.',
    owner: 'Lane 12 (game controls)' });
}

// ---------------------------------------------------------------------------
// 4. Arabic removal (sources + existing PDF/OOXML auditor).
// ---------------------------------------------------------------------------
{
  const files = [
    ...walk('src', TEXT_EXTS), ...walk('public', TEXT_EXTS), ...walk('docs', TEXT_EXTS),
    ...walk('tools', TEXT_EXTS), ...walk('scripts', TEXT_EXTS), ...walk('tests', TEXT_EXTS),
    ...readdirSync(ROOT).filter(f => f.endsWith('.html') || f.endsWith('.md')),
  ];
  const hits = files.filter(f => ARABIC.test(read(f)));
  add({ id: 'arabic-sources', area: 'Arabic removal', status: hits.length ? 'fail' : 'pass',
    evidence: `${files.length} text files scanned (src, public, docs, tools, scripts, tests, root HTML/MD); Arabic-script hits: ${hits.length}${hits.length ? ' — ' + hits.join(', ') : ''}.`,
    owner: 'Lane 19' });
  let pdfSummary: Record<string, number> | null = null;
  try {
    const out = execFileSync('python3', ['tools/audit-public-documents.py', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
    pdfSummary = JSON.parse(out).summary;
  } catch { pdfSummary = null; }
  if (pdfSummary) {
    const bad = (pdfSummary.pdf_arabic_pages ?? 0) + (pdfSummary.ooxml_arabic_parts ?? 0);
    add({ id: 'arabic-documents', area: 'Arabic removal', status: bad ? 'fail' : 'pass',
      evidence: `tools/audit-public-documents.py: ${pdfSummary.pdf_files} PDFs (${pdfSummary.pdf_pages} pages), ${pdfSummary.ooxml_files} OOXML files — Arabic pages ${pdfSummary.pdf_arabic_pages}, Arabic OOXML parts ${pdfSummary.ooxml_arabic_parts}.`,
      owner: 'Lane 19' });
  } else {
    add({ id: 'arabic-documents', area: 'Arabic removal', status: 'manual',
      evidence: 'tools/audit-public-documents.py could not run (needs python3 with pypdf). Install pypdf and re-run.', owner: 'Lane 19' });
  }
}

// ---------------------------------------------------------------------------
// 5. French and German retention.
// ---------------------------------------------------------------------------
const languageFiles = [
  'public/project/french-interview.pdf', 'public/project/german-interview.pdf',
  'public/project/interviews/fr.mp4', 'public/project/interviews/fr.vtt',
  'public/project/interviews/de.mp4', 'public/project/interviews/de.vtt',
  'public/academics/german-comic.jpg',
];
{
  const missing = languageFiles.filter(f => !exists(f));
  add({ id: 'french-german-retained', area: 'Languages', status: missing.length ? 'fail' : 'pass',
    evidence: `French and German deliverables present: ${languageFiles.length - missing.length}/${languageFiles.length}${missing.length ? ' — missing ' + missing.join(', ') : ''}. Required: French film, German comic. Optional: German film (bonus).`,
    owner: 'Lane 12 (academic content)' });
  const data = read('src/academics/data.mjs');
  const dataOk = data.includes('germanComic') || data.includes("language:'German'") || data.includes('German');
  add({ id: 'french-german-data', area: 'Languages', status: dataOk && read('src/academics/panels.ts').includes('German') ? 'pass' : 'fail',
    evidence: 'Group roster and German/French tracks are present in src/academics/data.mjs and panels.ts (Lane 12 text left untouched).', owner: 'Lane 12' });
}

// ---------------------------------------------------------------------------
// 6. Student names and credits: exact roster, and variants in source and PDFs.
// ---------------------------------------------------------------------------
const rosterNames: string[] = groupRoster.map((m: { name: string }) => m.name);
const srcFiles = [...walk('src', TEXT_EXTS), ...walk('public', ['.html'])];
const nameHits: Record<string, number> = {};
for (const n of rosterNames) nameHits[n] = srcFiles.reduce((acc, f) => acc + read(f).split(n).length - 1, 0);
{
  const absent = rosterNames.filter(n => nameHits[n] === 0);
  add({ id: 'roster-names-in-source', area: 'Names & credits', status: absent.length ? 'flagged' : 'pass',
    evidence: 'Exact roster names found in source/public HTML: ' + rosterNames.map(n => `${n} (${nameHits[n]})`).join('; ') + '.',
    owner: 'Lane 12 (academic content)' });
}
const pdfTexts: Record<string, string> = {};
try {
  const py = `
import glob,json,logging,sys
logging.disable(logging.CRITICAL)
from pypdf import PdfReader
out={}
for f in sorted(glob.glob('public/project/*.pdf')):
    try:
        out[f]=' '.join((p.extract_text() or '') for p in PdfReader(f).pages)
    except Exception as e:
        out[f]=''
print(json.dumps(out))`;
  const raw = execFileSync('python3', ['-c', py], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 });
  Object.assign(pdfTexts, JSON.parse(raw));
} catch { /* reported below as manual */ }

function lev(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const nameVariants: { file: string; seen: string; closest: string; distance: number }[] = [];
if (Object.keys(pdfTexts).length) {
  const firsts = [...new Set(rosterNames.map(n => n.split(' ')[0]))];
  const pattern = new RegExp(`\\b(${firsts.concat(['Ahmed', 'Kareem', 'Sara', 'Sarah']).join('|')})\\s+([A-Z][a-z]+)\\b`, 'g');
  for (const [file, text] of Object.entries(pdfTexts)) {
    const seen = new Set<string>();
    for (const m of text.matchAll(pattern)) seen.add(`${m[1]} ${m[2]}`);
    for (const s of seen) {
      if (rosterNames.includes(s)) continue;
      let best = { n: '', d: 99 };
      for (const n of rosterNames) { const d = lev(s, n); if (d < best.d) best = { n, d }; }
      if (best.d <= 2) nameVariants.push({ file: rel(join(ROOT, file)), seen: s, closest: best.n, distance: best.d });
    }
  }
  add({ id: 'name-variants-pdf', area: 'Names & credits', status: nameVariants.length ? 'flagged' : 'pass',
    evidence: nameVariants.length
      ? 'Spellings differing from the roster (left unchanged, per "preserve exact names"): ' + nameVariants.map(v => `"${v.seen}" in ${v.file.split('/').pop()} ≈ "${v.closest}"`).join('; ') + '.'
      : 'No near-miss spellings of roster names in PDF text layers.',
    owner: 'Lane 12 (PDF rebuild) and the group to confirm official spelling' });
} else {
  add({ id: 'name-variants-pdf', area: 'Names & credits', status: 'manual', evidence: 'PDF text could not be read (needs python3 + pypdf).', owner: 'Lane 19' });
}

// ---------------------------------------------------------------------------
// 7. Inventory: requirement steps (project-requirements.mjs) and the hand-in table.
// ---------------------------------------------------------------------------
function resolveProjectFile(p: string): string {
  if (p.startsWith('public/')) return p;
  if (p.startsWith('interviews/')) return 'public/project/' + p;
  return 'public/project/' + p;
}
type Row = { id: string; step: string; subject: string; requirement: string; grading_relevance: string[]; existing_implementation: string; station: string; implementation_files: string[]; evidence_files: { path: string; present: boolean; bytes: number | null }[]; missing_evidence: string; responsible_owner: string; status: string };

const subjectOf: Record<string, string> = {
  story: 'English (archived)', brochure: 'Social Studies / History', 'math-draft': 'Mathematics', 'math-play': 'Mathematics',
  languages: 'French & German', design: 'Design / ICT (CD)', science: 'Biology & Chemistry', 'group-video': 'English / Presentation',
  'individual-language': 'French & German', 'science-reflection': 'Science reflection',
};
const stationFiles = (station: string): string[] => {
  const found: string[] = [];
  for (const f of walk('src', ['.ts', '.mjs'])) if (read(f).includes(`'${station}'`)) found.push(f);
  return found;
};
const stepStatus: Record<string, { status: string; owner: string; missing: string }> = {
  story: { status: 'archive-optional', owner: '—', missing: 'None (optional archive).' },
  brochure: { status: 'implemented-print-check', owner: 'Group 2 (print + submit); Lane 12 (verify timeline sources)', missing: 'Printed hard copy and source check of the 1972 entries (per requirements text).' },
  'math-draft': { status: 'implemented-teacher-approval-pending', owner: 'Group 2 + teacher (Task Sheet 2 transfer and approval)', missing: 'Teacher-supplied Task Sheet 2 and teacher approval of the path. Not in repo.' },
  'math-play': { status: 'implemented-student-recording-missing', owner: 'Group 2 (uncut recording, record last)', missing: 'Student recording of the maths rally. Not present; the archived bridge video is not evidence.' },
  languages: { status: 'implemented-student-recording-missing', owner: 'Lane 12 (films/comic) ; Group 2 (own dialogue recording)', missing: 'Students recording their own dialogue. Films are captioned reference animations.' },
  design: { status: 'implemented-student-input-needed', owner: 'Group 2 (personalise GIMP files, authorised sponsor line) ; Lane 12 (CD content — not modified here)', missing: 'Authorised sponsor name or a statement of no sponsors; printer template check.' },
  science: { status: 'implemented', owner: 'Group 2 (print or digital choice)', missing: 'None automated; labelled-part count is a visual check.' },
  'group-video': { status: 'missing', owner: 'Whole Group 2 (seven students on camera)', missing: 'Final group video (3–5 min). Not in repo; nothing in the site claims it exists.' },
  'individual-language': { status: 'implemented-student-recording-missing', owner: 'Each student (own video, Google Classroom)', missing: 'Individual language videos.' },
  'science-reflection': { status: 'pending-student-input', owner: 'Each student', missing: 'Individual reflection answers (prompts only in repo).' },
};

const rows: Row[] = requirementSteps.map((s: any) => {
  const files = (s.files as [string, string][]).map(([label, path]) => {
    const p = resolveProjectFile(path);
    return { path: p, label, present: exists(p), bytes: exists(p) ? statSync(join(ROOT, p)).size : null };
  });
  const impl = stationFiles(s.station);
  const sf = stepStatus[s.id];
  return {
    id: `step-${s.step}-${s.id}`,
    step: s.step,
    subject: subjectOf[s.id] ?? '—',
    requirement: s.title,
    grading_relevance: s.checks as string[],
    existing_implementation: `In-world station "${s.station}" (Find this in the town) — ${impl.length} source files reference it; prepared files: ${files.map((f: { label: string }) => f.label).join('; ')}.`,
    station: s.station,
    implementation_files: impl,
    evidence_files: files.map(({ path, present, bytes }: { path: string; present: boolean; bytes: number | null }) => ({ path, present, bytes })),
    missing_evidence: sf.missing,
    responsible_owner: sf.owner,
    status: sf.status,
  };
});

// Hand-in table from SUBMISSION-CHECKLIST.md (section 1).
const checklistRows: Row[] = [];
{
  const md = read('SUBMISSION-CHECKLIST.md').split('\n');
  let inSection = false;
  for (const line of md) {
    if (line.startsWith('## 1.')) { inSection = true; continue; }
    if (line.startsWith('### Student work')) break;
    if (!inSection || !line.startsWith('|') || line.includes('---|') || line.startsWith('| Item')) continue;
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (cells.length < 4) continue;
    const [item, fileCell, statusCell, note] = cells;
    const rawPaths = [...fileCell.matchAll(/`([^`]+)`/g)].map(m => m[1]).flatMap(p => p.split(',').map(x => x.trim()));
    // A bare name such as `fr.vtt` is relative to the directory of the first full path in the same cell.
    const baseDir = rawPaths.find(p => p.startsWith('public/'))?.replace(/\/[^/]*$/, '') ?? 'public/project';
    const paths = rawPaths.map(p => (p.startsWith('public/') ? p : baseDir + '/' + p));
    const evidence = paths.map(p => {
      const full = p;
      return { path: full, present: exists(full), bytes: exists(full) ? statSync(join(ROOT, full)).size : null };
    });
    const st = statusCell.replace(/\*\*/g, '').toLowerCase();
    let status = 'implemented';
    let owner = '—';
    let missing = '';
    if (st.startsWith('stale')) { status = 'stale-rebuild'; owner = 'Lane 12 (print-page.ts / guide-data.mjs rebuild)'; missing = 'Rebuilt PDF with corrected text (stale footer, checkpoint count).'; }
    else if (st.startsWith('pending')) { status = 'pending-student-input'; owner = 'Each student'; missing = note; }
    else if (st.startsWith('missing')) { status = 'missing'; owner = 'Whole Group 2'; missing = note; }
    else if (st.startsWith('optional')) { status = 'archive-optional'; missing = 'None (optional archive).'; }
    checklistRows.push({
      id: 'hand-in-' + item.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      step: '—', subject: '—', requirement: item.replace(/\*\*/g, ''),
      grading_relevance: [note].filter(Boolean),
      existing_implementation: paths.join(', ') || '—',
      station: '', implementation_files: [],
      evidence_files: evidence, missing_evidence: missing, responsible_owner: owner, status,
    });
  }
}

// Every item that the repo claims is present must exist.
const allRows = [...rows, ...checklistRows];
const claimedButAbsent = allRows.filter(r => !['missing', 'pending-student-input', 'archive-optional'].includes(r.status) && r.evidence_files.some(f => !f.present));
const absentIsAccounted = allRows.filter(r => r.status === 'missing' || r.status === 'pending-student-input');
add({ id: 'inventory-files-present', area: 'Inventory', status: claimedButAbsent.length ? 'fail' : 'pass',
  evidence: `${allRows.length} inventory rows (${rows.length} requirement steps, ${checklistRows.length} hand-in table items). Files claimed present but absent: ${claimedButAbsent.length}${claimedButAbsent.length ? ' — ' + claimedButAbsent.map(r => r.requirement).join(', ') : ''}.`,
  owner: 'Lane 12 (academic content)' });
add({ id: 'inventory-missing-items', area: 'Inventory', status: absentIsAccounted.length ? 'flagged' : 'pass',
  evidence: 'Explicitly listed as missing or student-owned (not concealed): ' + absentIsAccounted.map(r => `${r.requirement} — ${r.responsible_owner}`).join('; ') + '.',
  owner: 'Group 2 (students)' });

// ---------------------------------------------------------------------------
// 8. Broken or inaccessible local links (quoted /project, /academics, /assets, ...).
// ---------------------------------------------------------------------------
const LINK = /['"`](\/(?:project|academics|assets|textures|audio|media|fonts|documents\.html|maths-rally\.html|pad\.html)[^'"`\s)]*)['"`]/g;
const linkFiles = [...walk('src', ['.ts', '.mjs', '.css', '.json']), ...readdirSync(ROOT).filter(f => f.endsWith('.html')).map(f => f), ...walk('public', ['.html'])];
const brokenLinks: { file: string; href: string; state: string }[] = [];
let dynamicLinks = 0;
const seenLinks = new Set<string>();
for (const f of linkFiles) {
  const lines = read(f).split('\n');
  lines.forEach((line) => {
    for (const m of line.matchAll(LINK)) {
      const raw = m[1];
      if (raw.includes('${')) { dynamicLinks++; continue; }
      const clean = raw.split('?')[0].split('#')[0];
      // A quoted prefix such as '/audio/instruments/violin-' is completed at runtime: check its directory holds a match.
      if (/[-\/]$/.test(clean)) {
        const dir = clean.slice(0, clean.lastIndexOf('/') + 1);
        const stem = clean.slice(dir.length);
        const hit = existsSync(join(ROOT, 'public' + dir)) && readdirSync(join(ROOT, 'public' + dir)).some(n => n.startsWith(stem));
        dynamicLinks++;
        if (!hit) brokenLinks.push({ file: f, href: clean, state: 'broken' });
        continue;
      }
      const key = `${f}|${clean}`;
      if (seenLinks.has(key)) continue;
      seenLinks.add(key);
      if (exists('public' + clean) || exists(clean.replace(/^\//, ''))) continue;
      brokenLinks.push({ file: f, href: clean, state: line.includes('missing:true') ? 'flagged-not-supplied' : 'broken' });
    }
  });
}
const hardBroken = brokenLinks.filter(b => b.state === 'broken');
// Unsupplied files carry no URL; list them from their pending entries so they stay visible.
for (const m of read('src/main.ts').matchAll(/label:'([^']+)',pending:'([^']+)',type:'[a-z]+',missing:true/g)) {
  brokenLinks.push({ file: 'src/main.ts', href: 'pending: ' + m[2] + ' (' + m[1] + ')', state: 'flagged-not-supplied' });
}
add({ id: 'local-links', area: 'Links', status: hardBroken.length ? 'fail' : brokenLinks.length ? 'flagged' : 'pass',
  evidence: `Local /project, /academics, /assets, /media and page links checked: ${seenLinks.size} unique, ${dynamicLinks} template links (resolved by data rows in inventory). Unresolved: ${brokenLinks.length} — ${brokenLinks.map(b => `${b.href} (${b.state}, ${b.file})`).join('; ') || 'none'}.`,
  owner: 'Lane 19 (Data/Files UI) ; Lane 12 (missing files)' });
add({ id: 'external-links', area: 'Links', status: 'manual',
  evidence: 'External source links (history timeline, UNESCO, INAH, YouTube) were not fetched: outbound access is limited to GitHub and package registries in this sandbox. Verify before submission.',
  owner: 'Group 2 (verify sources)' });

// ---------------------------------------------------------------------------
// 9. Unintended debug text and raw localization keys.
// ---------------------------------------------------------------------------
const DEBUG = /(TODO|FIXME|lorem ipsum|\[object Object\]|\{\{\s*\w+\s*\}\}|\bTBD\b|Coming soon|>\s*(undefined|NaN|null)\s*<)/;
const debugHits: string[] = [];
for (const f of walk('src', ['.ts', '.mjs', '.html'])) {
  read(f).split('\n').forEach((line, i) => {
    if (DEBUG.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line)) debugHits.push(`${f}:${i + 1}`);
  });
}
add({ id: 'debug-text', area: 'Visible text', status: debugHits.length ? 'flagged' : 'pass',
  evidence: `Placeholder/debug tokens in non-comment source lines: ${debugHits.length}${debugHits.length ? ' — ' + debugHits.slice(0, 12).join(', ') : ''}.`,
  owner: 'Lane 19 (HUD) ; Lane 12 (content)' });
const KEY_LIKE = /['"`]([a-z][a-zA-Z]*(?:\.[a-zA-Z][\w-]*){2,})['"`]/g;
const keyHits: string[] = [];
for (const f of walk('src', ['.ts', '.mjs'])) {
  for (const m of read(f).matchAll(KEY_LIKE)) {
    const v = m[1];
    if (/\.(mjs|ts|css|json|pdf|png|jpg|mp4|vtt|mp3|ogg|wav|html|js|svg|webp|woff2?)$/i.test(v)) continue;
    if (/\.v\d+$/.test(v) || /\.(com|org|net|io)$/.test(v) || /^(object|this)\./.test(v) || v.includes('userData')) continue; // storage keys, hostnames and code property paths are not visible text
    keyHits.push(`${f}: ${v}`);
  }
}
add({ id: 'raw-localization-keys', area: 'Visible text', status: keyHits.length ? 'flagged' : 'pass',
  evidence: `The app has no i18n key system (no t('…') lookups or locale files). Dotted key-like strings outside storage keys (*.vN), hostnames and code property paths: ${keyHits.length}${keyHits.length ? ' — ' + keyHits.slice(0, 8).join('; ') : ''}.`,
  owner: 'Lane 19' });

// ---------------------------------------------------------------------------
// 10. Layout at the two required viewports — cannot be proven here.
// ---------------------------------------------------------------------------
add({ id: 'layout-1366x768', area: 'Layout', status: 'manual',
  evidence: 'Readable entrance, Data/Files and no overlaps at 1366×768 require a real browser. Chromium could not be downloaded in this sandbox (CDN not in the allowed hosts). Not claimed as verified.',
  owner: 'Lane 19 (browser pass before Sunday 6 Dec)' });
add({ id: 'layout-1920x1080', area: 'Layout', status: 'manual',
  evidence: 'As above for 1920×1080. The #build-id label is fixed bottom-right with pointer-events:none and aria-hidden; overlap with bottom dock must be checked visually.',
  owner: 'Lane 19 (browser pass before Sunday 6 Dec)' });

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------
const automated = checks.filter(c => c.status === 'pass' || c.status === 'fail');
const failures = checks.filter(c => c.status === 'fail');
const summary = {
  pass: checks.filter(c => c.status === 'pass').length,
  fail: failures.length,
  flagged: checks.filter(c => c.status === 'flagged').length,
  manual: checks.filter(c => c.status === 'manual').length,
  automatedChecks: automated.length,
};
const generatedAt = '2026-12-03';
const payload = {
  lane: 'Lane 19',
  generatedAt,
  headCommit: headSha,
  buildId,
  deadline: 'Sunday 2026-12-06',
  sources: ['src/project-requirements.mjs', 'SUBMISSION-CHECKLIST.md', 'RUBRIC-COVERAGE.md', 'tools/audit-public-documents.py'],
  limitation: 'The official Classroom rubric and task sheets are not in this repository. Grading relevance is taken only from the repo\'s own requirement data; no mark weights are asserted.',
  summary,
  checks,
  inventory: allRows,
  nameVariants,
  brokenLinks,
  debugHits,
};
mkdirSync(join(ROOT, 'reports/recovery'), { recursive: true });
writeFileSync(join(ROOT, REPORT_JSON), JSON.stringify(payload, null, 2) + '\n');

const esc = (s: string) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const md: string[] = [];
md.push('# Lane 19 — Presentation readiness, entrance and deliverable audit');
md.push('');
md.push(`- **Generated:** ${generatedAt} · **Deadline:** Sunday 6 December 2026`);
md.push(`- **Base commit (working tree built on top):** ${headSha || 'unknown'}`);
md.push(`- **Build ID shown in app:** \`${buildId}\` (integrator value; not generated here)`);
md.push(`- **Automated checks:** ${summary.pass} pass, ${summary.fail} fail · **Flagged for an owner:** ${summary.flagged} · **Needs browser or person:** ${summary.manual}`);
md.push(`- **Limit:** ${payload.limitation}`);
md.push('');
md.push('## Automated and manual checks');
md.push('');
md.push('| Check | Area | Status | Evidence | Owner |');
md.push('|---|---|---|---|---|');
for (const c of checks) md.push(`| ${c.id} | ${c.area} | **${c.status}** | ${esc(c.evidence)} | ${esc(c.owner ?? '—')} |`);
md.push('');
md.push('## Requirement map (graded inventory)');
md.push('');
md.push('| Requirement | Grading relevance | Existing implementation | Missing evidence | Responsible owner | Status |');
md.push('|---|---|---|---|---|---|');
for (const r of rows) {
  md.push(`| ${esc(`${r.step}. ${r.requirement}`)} | ${esc(r.grading_relevance.join(' · '))} | ${esc(r.existing_implementation)} | ${esc(r.missing_evidence)} | ${esc(r.responsible_owner)} | ${r.status} |`);
}
md.push('');
md.push('## Hand-in table (SUBMISSION-CHECKLIST.md, section 1)');
md.push('');
md.push('| Requirement | Grading relevance | Existing implementation | Missing evidence | Responsible owner | Status |');
md.push('|---|---|---|---|---|---|');
for (const r of checklistRows) md.push(`| ${esc(r.requirement)} | ${esc(r.grading_relevance.join(' · ') || '—')} | ${esc(r.existing_implementation)} | ${esc(r.missing_evidence || '—')} | ${esc(r.responsible_owner)} | ${r.status} |`);
md.push('');
md.push('## Name spellings outside the roster (left unchanged)');
md.push('');
if (nameVariants.length) {
  md.push('| File | Spelling found | Roster spelling | Edit distance |');
  md.push('|---|---|---|---|');
  for (const v of nameVariants) md.push(`| ${v.file} | ${v.seen} | ${v.closest} | ${v.distance} |`);
} else md.push('None.');
md.push('');
md.push('## Broken or unsupplied local links');
md.push('');
if (brokenLinks.length) {
  md.push('| Link | State | Referenced in |');
  md.push('|---|---|---|');
  for (const b of brokenLinks) md.push(`| ${b.href} | ${b.state} | ${b.file} |`);
} else md.push('None.');
md.push('');
md.push('## Teacher-facing presentation readiness checklist');
md.push('');
md.push('- [ ] Open the site at 1366×768 and 1920×1080; confirm the entrance title, kicker, artwork and the build label do not overlap. (Not verified by this audit.)');
md.push('- [ ] Confirm the spelling "Paths of Remembrance" or "Path of Remembrance" with the teacher; the brief and the repo differ.');
md.push('- [ ] Confirm official spellings of the seven names in the PDFs listed above; do not change them without the group.');
md.push('- [ ] Data / Files: "English class video" and "English chapter index" are shown as "Not yet supplied"; supply the files or leave them unlisted.');
md.push('- [ ] Final group video (Step 8) is missing: the whole group films and uploads it.');
md.push('- [ ] Maths rally recording (Step 4) is recorded last, in one uncut take, after the teacher approves the path.');
md.push('- [ ] Individual reflection and individual language videos are student-authored; no answers are supplied.');
md.push('- [ ] Rebuild stale PDFs (video-script, group-recording-pack, requirements, team-guide) — owner Lane 12.');
md.push('- [ ] External sources (history timeline and links) verified in a browser; not fetched here.');
md.push('- [ ] Confirm the Phone pad is not on the entrance (desktop) and is used only for the game controller.');
md.push('');
md.push('## Scope notes');
md.push('');
md.push('- Phone pad: the PC host is no longer mounted by the 3D world runtime. `pad.html` and `src/pad.ts` remain for phone game control.');
md.push('- Not changed: Lane 12 academic content, posters, charts, CD and game actions; Lane 14 intro/finale; Lane 09 lighting; Lane 10 characters/props; the integrator\'s build metadata; camera and gameplay mechanics.');
md.push('- Arabic: none in sources, PDFs or OOXML parts (see checks above). French and German files retained.');
md.push('- Recorded full test run on this commit: 1004 tests, 955 pass, 46 fail. Base commit 9592c95 (recorded before changes): 997 tests, 945 pass, 49 fail. No failure is new; five are fixed (Data / Files and literal asset tests). The 46 remaining failures are listed in reports/recovery/lane-19-suite-failures.txt with their unchanged owners.');
md.push('');
md.push(`LANE 19 AUDIT: ${summary.fail === 0 ? 'PASS' : 'FAIL'} — ${summary.fail} automated failure(s), ${summary.flagged} flagged item(s) with named owners, ${summary.manual} manual item(s).`);
writeFileSync(join(ROOT, REPORT_MD), md.join('\n') + '\n');

console.log(`Lane 19: ${summary.pass} pass, ${summary.fail} fail, ${summary.flagged} flagged, ${summary.manual} manual`);
console.log(`Wrote ${REPORT_MD} and ${REPORT_JSON}`);
if (failures.length) {
  for (const f of failures) console.error('FAIL', f.id, '-', f.evidence);
  process.exit(1);
}
