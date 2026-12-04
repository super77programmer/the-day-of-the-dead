/**
 * Pure layout for the three brochure panels. No DOM, no THREE: the caller supplies a
 * `measure(text, px, bold)` function (canvas measureText in the browser, a fake in tests).
 * Output is a list of positioned text lines that brochure3d.mjs paints onto the panel texture.
 */
import { PANELS, TIMELINE, CAUSE_EFFECT } from './data.mjs';

export const PANEL_PX = Object.freeze({ width: 640, height: 960, margin: 36, maxPx: 34, minPx: 12, step: 1 });

/** Blocks are {kind, text, bold?, small?, gap?} in reading order. */
export function panelBlocks(panelId) {
  const panel = PANELS.find((p) => p.id === panelId);
  if (!panel) throw new Error(`unknown brochure panel: ${panelId}`);
  if (panelId === 'cover') {
    const blocks = [
      { kind: 'h', text: panel.heading, bold: true, gap: 0.2 },
      { kind: 'p', text: panel.subheading, small: true, gap: 0.6 },
      ...panel.body.map((t) => ({ kind: 'p', text: t, gap: 0.5 })),
      { kind: 'h', text: panel.list.heading, bold: true, gap: 0.4 },
      ...panel.list.items.map((t) => ({ kind: 'li', text: `• ${t}`, gap: 0.2 })),
      { kind: 'p', text: panel.ticket.event, bold: true, gap: 0.6 },
      { kind: 'p', text: panel.ticket.place, small: true },
      { kind: 'p', text: panel.ticket.admit, small: true },
    ];
    return blocks;
  }
  if (panelId === 'timeline') {
    return [
      { kind: 'h', text: panel.heading, bold: true, gap: 0.2 },
      { kind: 'p', text: panel.subheading, small: true, gap: 0.6 },
      ...TIMELINE.flatMap((e) => [
        { kind: 'h', text: `${e.year} · ${e.title}`, bold: true, gap: 0.5 },
        { kind: 'p', text: e.place, small: true, gap: 0.1 },
      ]),
    ];
  }
  if (panelId === 'causes') {
    const group = (label, rows) => [
      { kind: 'h', text: label, bold: true, gap: 0.5 },
      ...rows.flatMap(([t, d]) => [
        { kind: 'p', text: t, bold: true, gap: 0.2 },
        { kind: 'p', text: d, small: true, gap: 0.2 },
      ]),
    ];
    return [
      { kind: 'h', text: panel.heading, bold: true, gap: 0.2 },
      { kind: 'p', text: panel.subheading, small: true, gap: 0.6 },
      ...group('Causes', CAUSE_EFFECT.causes),
      ...group('Traditions meet', CAUSE_EFFECT.blend),
      ...group('Effects', CAUSE_EFFECT.effects),
    ];
  }
  throw new Error(`no blocks for panel: ${panelId}`);
}

/** Greedy word wrap. Returns at least one line per non-empty text. */
export function wrapText(text, maxWidth, measure, px, bold = false) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (line && measure(candidate, px, bold) > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function layoutAt(blocks, px, opts) {
  const { width, height, margin, measure } = opts;
  const maxWidth = width - 2 * margin;
  let y = margin;
  const lines = [];
  for (const b of blocks) {
    const size = b.small ? Math.max(opts.minPx, px * 0.8) : px;
    const wrapped = wrapText(b.text, maxWidth, measure, size, !!b.bold);
    for (const t of wrapped) {
      lines.push({ text: t, px: size, bold: !!b.bold, kind: b.kind, y: y + size });
      y += size * 1.25;
    }
    y += (b.gap || 0) * px;
  }
  return { lines, fits: y - margin <= height - 2 * margin };
}

/**
 * Largest font size (px) from maxPx down to minPx at which the panel's text fits the canvas.
 * `fits` is false when even minPx overflows; the caller must then shorten text, not hide it.
 */
export function layoutPanel(panelId, opts = {}) {
  const o = { ...PANEL_PX, ...opts };
  if (typeof o.measure !== 'function') throw new Error('layoutPanel needs a measure(text, px, bold) function');
  const blocks = panelBlocks(panelId);
  for (let px = o.maxPx; px >= o.minPx; px -= o.step) {
    const r = layoutAt(blocks, px, o);
    if (r.fits) return { panelId, px, fits: true, lines: r.lines };
  }
  const r = layoutAt(blocks, o.minPx, o);
  return { panelId, px: o.minPx, fits: false, lines: r.lines };
}
