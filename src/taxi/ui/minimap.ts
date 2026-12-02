/**
 * The minimap pointer.
 *
 * A small compass in the corner of the taxi: a marigold needle that points at the
 * destination *relative to the way the taxi is facing*, so a driver reads it the way a driver
 * reads a compass - up is straight ahead. The distance and the compass letter sit under it
 * as real text, so the information is available without reading the drawing.
 *
 * The canvas is tiny and it only repaints when the bearing or the distance has actually
 * changed, which keeps it free on a school PC.
 */

import { makeElement, setAttribute, setText } from './dom';
import { bearingBetween, compassPoint, distanceBetween } from './state';
import type { TaxiPoint } from './state';

export interface MinimapOptions {
  /** Document used to build the pointer. */
  doc: Document;
  /** Width and height of the dial, in CSS pixels. */
  size?: number;
}

export interface MinimapTarget {
  /** Where the taxi is. */
  from: TaxiPoint;
  /** Heading of the taxi, in radians clockwise from north. */
  heading: number;
  /** Where the passenger wants to go; null while there is no fare. */
  to: TaxiPoint | null;
}

export interface MinimapHandle {
  element: HTMLElement;
  /** Point the needle at a new target. */
  update(target: MinimapTarget): void;
  dispose(): void;
}

const GOLD = '#ffc16e';
const GOLD_SOFT = '#ffdcab';
const PLUM = '#80384f';
const INK = '#1a1324';

export function createMinimap(options: MinimapOptions): MinimapHandle {
  const { doc } = options;
  const size = options.size ?? 150;

  const element = makeElement(doc, 'section', 'tx-panel tx-map');
  element.setAttribute('aria-label', 'Minimap pointer');

  const head = makeElement(doc, 'div', 'tx-panel-head');
  const title = makeElement(doc, 'h2', 'tx-panel-title', 'Minimap');
  head.append(title);

  const canvas = makeElement<HTMLCanvasElement>(doc, 'canvas', 'tx-map-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Compass pointing at the destination');

  const readout = makeElement(doc, 'p', 'tx-map-readout');
  const distanceText = makeElement(doc, 'span', 'tx-map-distance', 'No fare');
  const directionText = makeElement(doc, 'span', 'tx-map-direction', '');
  readout.append(distanceText, directionText);

  element.append(head, canvas, readout);

  const context = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let lastBearing = Number.NaN;
  let lastDistance = Number.NaN;
  let lastHasTarget = false;
  /** The dial is drawn in CSS pixels; the backing store is scaled for the display. */
  let cssSize = size;
  let ratio = 1;

  /**
   * Match the backing store to the box the panel actually gives the dial, so the compass
   * is sharp on a high-density screen and still small on a school PC.
   */
  const resize = () => {
    const width = canvas.clientWidth || size;
    cssSize = width;
    const density = Math.min(2, Math.max(1, doc.defaultView?.devicePixelRatio ?? 1));
    ratio = density;
    const pixels = Math.max(1, Math.round(width * density));
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }
    lastBearing = Number.NaN;
  };

  const draw = (relative: number, hasTarget: boolean) => {
    if (!context) return;
    const half = cssSize / 2;
    const radius = half - 12;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, cssSize, cssSize);

    // Dial face.
    context.beginPath();
    context.arc(half, half, radius + 6, 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    context.beginPath();
    context.arc(half, half, radius + 6, 0, Math.PI * 2);
    context.strokeStyle = 'rgba(255,193,110,.45)';
    context.lineWidth = 1.5;
    context.stroke();

    // Cardinal marks.
    context.fillStyle = GOLD_SOFT;
    context.font = '600 11px "Source Sans 3", system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const marks: [string, number, number][] = [
      ['N', half, half - radius + 7],
      ['E', half + radius - 7, half],
      ['S', half, half + radius - 7],
      ['W', half - radius + 7, half],
    ];
    for (const [letter, x, y] of marks) context.fillText(letter, x, y);

    context.strokeStyle = 'rgba(255,193,110,.35)';
    context.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const inner = radius - (i % 4 === 0 ? 9 : 4);
      context.beginPath();
      context.moveTo(half + Math.sin(angle) * inner, half - Math.cos(angle) * inner);
      context.lineTo(half + Math.sin(angle) * radius, half - Math.cos(angle) * radius);
      context.stroke();
    }

    if (!hasTarget) {
      context.fillStyle = 'rgba(255,220,171,.55)';
      context.font = '500 12px "Source Sans 3", system-ui, sans-serif';
      context.fillText('Waiting', half, half + 3);
      return;
    }

    // Needle: up is straight ahead, so it is drawn relative to the taxi's heading.
    context.save();
    context.translate(half, half);
    context.rotate(relative);
    context.beginPath();
    context.moveTo(0, -radius + 4);
    context.lineTo(9, 12);
    context.lineTo(0, 6);
    context.lineTo(-9, 12);
    context.closePath();
    context.fillStyle = GOLD;
    context.fill();
    context.beginPath();
    context.moveTo(0, 8);
    context.lineTo(6, radius - 8);
    context.lineTo(-6, radius - 8);
    context.closePath();
    context.fillStyle = PLUM;
    context.fill();
    context.restore();

    // Hub.
    context.beginPath();
    context.arc(half, half, 4.5, 0, Math.PI * 2);
    context.fillStyle = GOLD_SOFT;
    context.fill();
  };

  const onResize = () => {
    resize();
    draw(lastHasTarget ? lastBearing : 0, lastHasTarget);
  };
  const view = doc.defaultView;
  view?.addEventListener('resize', onResize, {passive: true});
  // The panel may be laid out after the dial was built, so watch the box itself.
  const observer =
    typeof ResizeObserver === 'function' ? new ResizeObserver(() => onResize()) : null;
  observer?.observe(canvas);

  const handle: MinimapHandle = {
    element,
    update(target: MinimapTarget) {
      const to = target?.to ?? null;
      const hasTarget = !!to;
      if (!hasTarget) {
        setText(distanceText, 'No fare');
        setText(directionText, '');
        setAttribute(canvas, 'aria-label', 'Compass idle: no destination yet');
        if (lastHasTarget || !Number.isNaN(lastBearing)) {
          lastBearing = Number.NaN;
          lastDistance = Number.NaN;
          lastHasTarget = false;
          draw(0, false);
        }
        return;
      }
      const absolute = bearingBetween(target.from, to);
      const relative = absolute - (target.heading || 0);
      const distance = distanceBetween(target.from, to);
      const letter = compassPoint(absolute);
      const text = distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`;
      setText(distanceText, text);
      setText(directionText, letter);
      setAttribute(canvas, 'aria-label', `Destination ${text} ${letter} of the taxi`);

      // Repaint only when the needle or the distance has really moved.
      const changed =
        !lastHasTarget ||
        Math.abs(relative - lastBearing) > 0.017 ||
        Math.abs(distance - lastDistance) > 2;
      if (changed) {
        draw(relative, true);
        lastBearing = relative;
        lastDistance = distance;
        lastHasTarget = true;
      }
    },
    dispose() {
      view?.removeEventListener('resize', onResize);
      observer?.disconnect();
      element.remove();
    },
  };

  resize();
  draw(0, false);
  return handle;
}
