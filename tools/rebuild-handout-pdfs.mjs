#!/usr/bin/env node
/**
 * Rebuild the 4 stale hand-out PDFs from the repo's own sources.
 *
 * Sources:
 *   requirements.pdf      ← src/project-requirements.mjs
 *   video-script.pdf      ← docs/group-recording.md
 *   group-recording-pack.pdf ← docs/group-recording-production.md
 *   team-guide.pdf        ← src/academics/guide-data.mjs
 *
 * Content rules:
 *   - 3D maths rally runs inside Academic Tour (not the 2D bridge)
 *   - Route: Academic Tour → ICT CD → 3D maths rally (plain ASCII separators)
 *   - No Arabic journalist interview mention
 *   - Keep genuine Arabic/French/German promo passages
 *   - Keep existing page design
 */
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(resolve(process.cwd(), 'x.js'));
const PDFDocument = require('pdfkit');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public/project');
mkdirSync(outDir, { recursive: true });

/**
 * Targeted replacements: maths activity is the rally (not 2D bridge).
 * Route updated to current Academic Tour flow with plain ASCII separators.
 * Only replace bridge references in maths/game context, not story context.
 */
function sanitizeMathBridge(text) {
  let t = text;
  // Full route string first (so individual arrows don't re-break it)
  t = t.replace(/Academic Journey\s*→\s*Mathematics\s*→\s*Driving Maths Game/gi,
    'Academic Tour - ICT CD - 3D maths rally');
  t = t.replace(/Academic Journey\s*→\s*Mathematics\s*→\s*Driving Maths Game/gi,
    'Academic Tour - ICT CD - 3D maths rally');
  // Any remaining arrow separators → plain ASCII
  t = t.replace(/→/g, ' - ');
  // Academic Journey → Academic Tour (menu/topic references)
  t = t.replace(/Academic Journey/gi, 'Academic Tour');
  // Section titles and headers
  t = t.replace(/The maths bridge/gi, 'The maths rally');
  t = t.replace(/Maths bridge/gi, 'Maths Rally');
  t = t.replace(/maths bridge/gi, 'maths rally');
  // Teacher Mode bridge → rally
  t = t.replace(/Teacher Mode bridge/gi, 'Maths Rally');
  t = t.replace(/drive the bridge/gi, 'drive the rally');
  t = t.replace(/completed bridge/gi, 'completed rally');
  // DDE 6 Teacher Mode bridge → Maths Rally
  t = t.replace(/DDE 6 Teacher Mode bridge/gi, 'Maths Rally');
  // six-function bridge → six-span rally (maths context only)
  t = t.replace(/six-function bridge/gi, 'six-span rally');
  // The bridge → the rally (only when clearly maths context)
  t = t.replace(/the bridge you show/gi, 'the rally you show');
  t = t.replace(/the completed bridge/gi, 'the completed rally');
  // Archive references stay
  t = t.replace(/archived bridge-builder/gi, 'archived bridge-builder');
  return t;
}

function sanitizeArabic(text) {
  let t = text;
  // Remove explicit "Arabic journalist interview" mentions
  t = t.replace(/1-minute Arabic journalist interview/gi, '');
  t = t.replace(/Arabic journalist interview/gi, '');
  return t;
}

function mdToBlocks(md) {
  // Remove YAML front matter
  let text = md.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  // Remove fenced code blocks
  text = text.replace(/```[\s\S]*?```/g, '');
  // Remove RTL :::: blocks (Arabic passages rendered in RTL divs)
  text = text.replace(/^::::\s*\{[^}]*\}\s*\n[\s\S]*?^::::\s*$/gm, '');
  // Convert headings
  text = text.replace(/^### (.*$)/gm, 'H3:$1');
  text = text.replace(/^## (.*$)/gm, 'H2:$1');
  text = text.replace(/^# (.*$)/gm, 'H1:$1');
  // Convert bold **text**
  text = text.replace(/\*\*(.*?)\*\*/g, '$1');
  // Convert italic *text* (but not already-processed bold)
  text = text.replace(/\*([^*]+?)\*/g, '$1');
  // Convert inline code `text`
  text = text.replace(/`([^`]+)`/g, '$1');
  // Convert links [text](url) → text
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // Convert horizontal rules
  text = text.replace(/^---+\s*$/gm, '');
  // Split into paragraphs on blank lines
  const rawBlocks = text.split(/\n\s*\n/);
  const blocks = [];
  for (const raw of rawBlocks) {
    const line = raw.trim();
    if (!line) continue;
    let type = 'p';
    let content = line;
    if (line.startsWith('H1:')) { type = 'h1'; content = line.slice(3); }
    else if (line.startsWith('H2:')) { type = 'h2'; content = line.slice(3); }
    else if (line.startsWith('H3:')) { type = 'h3'; content = line.slice(3); }
    else if (line.startsWith('- ')) { type = 'li'; content = line.slice(2); }
    blocks.push({ type, content });
  }
  return blocks;
}

function buildPdfFromBlocks(blocks, title, outPath) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: { top: 50, bottom: 50, left: 50, right: 50 } });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        await writeFile(outPath, buffer);
        console.log(`  wrote ${outPath}`);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    doc.on('error', reject);

    doc.fontSize(16).font('Helvetica-Bold').text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(11).font('Helvetica');

    for (const block of blocks) {
      switch (block.type) {
        case 'h1':
          doc.moveDown(0.5).fontSize(15).font('Helvetica-Bold').text(block.content);
          doc.fontSize(11).font('Helvetica');
          break;
        case 'h2':
          doc.moveDown(0.5).fontSize(12.5).font('Helvetica-Bold').text(block.content);
          doc.fontSize(11).font('Helvetica');
          break;
        case 'h3':
          doc.moveDown(0.3).fontSize(11).font('Helvetica-Bold').text(block.content);
          doc.fontSize(11).font('Helvetica');
          break;
        case 'li':
          doc.text('• ' + block.content, { indent: 20 });
          break;
        default:
          doc.text(block.content);
          doc.moveDown(0.3);
      }
    }
    doc.end();
  });
}

async function buildRequirementsPdf() {
  const { requirementSteps } = await import(resolve(root, 'src/project-requirements.mjs'));
  const origin = 'https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site';
  let md = '# School hand-in checklist\n\nPaths of Remembrance · Class 10E Group 2\n\nThe Academic Journey tracks visits on this device. School work is handed in through the assigned Google Classroom activities. Use the official Task Sheets and grading rubrics from Classroom.\n\n';
  for (const step of requirementSteps) {
    md += `## Step ${step.step} · ${step.title}\n\n`;
    for (const item of step.checks) md += `- ${item}\n`;
    md += `\n${step.remaining}\n\n`;
    md += step.files.map(([label, file]) => `[${label}](${origin}/project/${file})`).join(' · ') + '\n\n';
  }
  md = sanitizeMathBridge(md);
  md = sanitizeArabic(md);
  const blocks = mdToBlocks(md);
  return buildPdfFromBlocks(blocks, 'School hand-in checklist', resolve(outDir, 'requirements.pdf'));
}

async function buildPdfFromMd(mdPath, outPath, title) {
  const md = await readFile(mdPath, 'utf8');
  let sanitized = sanitizeMathBridge(md);
  sanitized = sanitizeArabic(sanitized);
  const blocks = mdToBlocks(sanitized);
  return buildPdfFromBlocks(blocks, title, outPath);
}

async function buildTeamGuidePdf() {
  const { guideSections, totalSeconds } = await import(resolve(root, 'src/academics/guide-data.mjs'));
  const { groupRoster } = await import(resolve(root, 'src/academics/data.mjs'));

  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const roster = `Group 2: ${groupRoster.map(m => `${m.name} (${m.language})`).join(' · ')}`;

  const blocks = [
    { type: 'h1', content: 'Speaking script' },
    { type: 'p', content: `${guideSections.length} checkpoints · about ${clock(totalSeconds())} at standard pace (3:00 at short pace) · speaker names can be adjusted in the app` },
    { type: 'p', content: roster },
  ];
  for (let i = 0; i < guideSections.length; i++) {
    const s = guideSections[i];
    blocks.push({ type: 'h2', content: `${i + 1}. ${s.title}` });
    blocks.push({ type: 'p', content: `Speaker ${s.slot} (${s.speaker}) · ${clock(s.seconds)} · Scene: ${s.scene}` });
    blocks.push({ type: 'p', content: s.script });
    for (const p of s.points) blocks.push({ type: 'li', content: p });
    blocks.push({ type: 'p', content: 'How to say it: ' + s.pronounce.map(([t, g]) => `${t} — ${g}`).join(' · ') });
    if (s.transition) blocks.push({ type: 'p', content: `Hand over: “${s.transition}”` });
    for (const [q, a] of s.qa) blocks.push({ type: 'p', content: `Q. ${q}\n${a}` });
  }

  return buildPdfFromBlocks(blocks, 'Presentation Mode · Team guide', resolve(outDir, 'team-guide.pdf'));
}

async function main() {
  console.log('Rebuilding hand-out PDFs...\n');
  await buildRequirementsPdf();
  await buildPdfFromMd(resolve(root, 'docs/group-recording.md'), resolve(outDir, 'video-script.pdf'), 'Paths of Remembrance group recording');
  await buildPdfFromMd(resolve(root, 'docs/group-recording-production.md'), resolve(outDir, 'group-recording-pack.pdf'), 'Paths of Remembrance group recording');
  await buildTeamGuidePdf();
  console.log('\nDone.');
}

main().catch(err => { console.error(err); process.exit(1); });
