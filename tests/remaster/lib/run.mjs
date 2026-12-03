// Runs every character view at both viewports and groups the results by family for printing.
import {VIEWS, prepareView} from './views.mjs';
import {VIEWPORTS, cameraFor, evaluateView} from './audit.mjs';

export async function runAudit(views = VIEWS) {
  const reports = [];
  for (const view of views) {
    const prepared = await prepareView(view);
    for (const viewport of VIEWPORTS) {
      const camera = cameraFor(prepared, viewport);
      const report = evaluateView({id: prepared.id, label: prepared.label, root: prepared.root}, prepared.records, camera, viewport);
      reports.push(report);
    }
  }
  return reports;
}

/** One line per view and family (viewport 1366x768 is the primary row; defects are identical across both 16:9 viewports). */
export function summarise(reports) {
  const primary = reports.filter(r => r.viewport === '1366x768');
  const lines = [];
  for (const r of primary) {
    if (!r.rows.length) lines.push({view: r.label, family: '(no characters found)', n: 0, defects: r.viewDefects});
    for (const row of r.rows) lines.push({view: r.label, family: row.family, n: row.count, face: row.features, row, defects: [...row.defects, ...r.viewDefects]});
  }
  return lines;
}

/** Defects per viewport, so each size is gated on its own. */
export function countDefects(reports) {
  const totals = {};
  for (const r of reports) totals[r.viewport] = (totals[r.viewport] ?? 0) + r.defectCount;
  return totals;
}

export function totalDefects(reports) {
  return Object.values(countDefects(reports)).reduce((a, b) => a + b, 0);
}

export function formatTable(reports) {
  const head = ['view', 'family', 'n', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'hair', 'cloth', 'hands', 'shoes', 'anim', 'contact', 'draws', 'defects'];
  const rows = [head];
  for (const r of reports.filter(x => x.viewport === '1366x768')) {
    if (!r.rows.length) rows.push([r.label, '(no characters)', '0', '', '', '', '', '', '', '', '', '', '', '', '', String(r.viewDefects.length)]);
    for (const row of r.rows) {
      const f = row.features;
      const mark = v => (v ? 'yes' : 'NO');
      rows.push([r.label, row.family, String(row.count), mark(f.eyes), mark(f.brows), mark(f.nose), mark(f.mouth), mark(f.ears), mark(f.hair), String(row.clothing), String(row.hands), String(row.shoes), mark(row.animated), mark(row.contact), String(row.draws), String(row.defects.length + r.viewDefects.length)]);
    }
  }
  const width = head.map((_, i) => Math.max(...rows.map(row => String(row[i]).length)));
  return rows.map(row => row.map((cell, i) => String(cell).padEnd(width[i])).join('  ')).join('\n');
}

export function defectDetails(reports) {
  const out = [];
  for (const r of reports.filter(x => x.viewport === '1366x768')) {
    for (const row of r.rows) for (const d of row.defects) out.push(`${r.label} · ${row.family}: ${d}`);
    for (const d of r.viewDefects) out.push(`${r.label} · view: ${d}`);
  }
  return out;
}
