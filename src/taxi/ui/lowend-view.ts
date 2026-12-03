/**
 * The low-end 2D view.
 *
 * A top-down canvas of exactly the same taxi state the HUD shows, drawn without WebGL, for
 * school PCs that cannot afford the 3D scene. The taxi keeps its fare, its passenger, its
 * route and its obstacles; only the picture changes.
 *
 * The drawing is deliberately cheap, because this is the mode that has to survive on an old
 * machine:
 *
 *   - the town is drawn as merged layers - one path for every block, one for every street -
 *     so a frame is a handful of fill and stroke calls rather than one call per object;
 *   - markers that share a colour share a path and are filled together;
 *   - the canvas backing store is capped at 1.25 device pixels;
 *   - the loop is capped at 30 frames a second and only repaints when the state moved;
 *   - nothing runs while the view is hidden or while the tab is in the background.
 */

import { makeElement, setText } from './dom';
import type { TaxiState } from './state';

export interface LowEndViewOptions {
  /** Document used to build the view. */
  doc: Document;
  /** Fallback width in CSS pixels, used when the canvas has no layout box. */
  width?: number;
  /** Fallback height in CSS pixels. */
  height?: number;
  /** How many screen pixels one metre of town covers. */
  pixelsPerMetre?: number;
  /** Frame cap; the low-end mode deliberately runs below the display rate. */
  maxFps?: number;
}

export interface LowEndViewHandle {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  /** True while the view is on screen and painting. */
  readonly active: boolean;
  /** Show or hide the view; showing it starts the frame loop. */
  setActive(active: boolean): void;
  /** Feed the current game state. */
  update(state: TaxiState): void;
  dispose(): void;
}

const NIGHT = '#120e1b';
const BLOCK = '#241a30';
const BLOCK_EDGE = '#33253f';
const ROAD = '#3b2f45';
const ROAD_LINE = 'rgba(255,193,110,.28)';
const GOLD = '#ffc16e';
const GOLD_SOFT = '#ffdcab';
const PLUM = '#80384f';
const CREAM = '#f7ecd6';

export function createLowEndView(options: LowEndViewOptions): LowEndViewHandle {
  const { doc } = options;
  const pixelsPerMetre = options.pixelsPerMetre ?? 2.4;
  const frameInterval = 1000 / (options.maxFps ?? 30);

  const element = makeElement(doc, 'figure', 'tx-lowend');
  const canvas = makeElement<HTMLCanvasElement>(doc, 'canvas', 'tx-lowend-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Top-down map of the taxi, its route and the destination');
  const caption = makeElement(doc, 'figcaption', 'tx-lowend-caption');
  caption.textContent = 'Top-down view · the same fare, the same passenger';
  element.append(canvas, caption);

  const context = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  const canAnimate = typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function';
  let state: TaxiState | null = null;
  let active = false;
  let dirty = true;
  let raf = 0;
  let lastFrame = 0;
  let disposed = false;
  let cssWidth = options.width ?? 640;
  let cssHeight = options.height ?? 360;

  const resize = () => {
    const width = canvas.clientWidth || cssWidth;
    const height = canvas.clientHeight || cssHeight;
    cssWidth = width;
    cssHeight = height;
    const ratio = Math.min(1.25, Math.max(1, (doc.defaultView?.devicePixelRatio ?? 1)));
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    dirty = true;
  };

  const streetWidth = (current: TaxiState) => {
    let widest = 14;
    for (const street of current.streets ?? []) widest = Math.max(widest, street.width);
    return widest;
  };

  /** Draw the whole town, seen from above, centred on the taxi. */
  const draw = () => {
    if (!context || !state) return;
    const ratio = canvas.width / Math.max(1, cssWidth);
    const width = cssWidth;
    const height = cssHeight;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = NIGHT;
    context.fillRect(0, 0, width, height);

    const taxi = state.taxi.at;
    const scale = pixelsPerMetre;
    const originX = width / 2 - taxi.x * scale;
    const originY = height / 2 + taxi.y * scale;

    // World point -> screen point (y is flipped: north is up).
    const sx = (x: number) => originX + x * scale;
    const sy = (y: number) => originY - y * scale;

    // One merged path for every block: a single fill for the whole town.
    context.beginPath();
    for (const block of state.blocks ?? []) {
      const polygon = block.polygon;
      if (!polygon.length) continue;
      context.moveTo(sx(polygon[0].x), sy(polygon[0].y));
      for (let index = 1; index < polygon.length; index++) {
        context.lineTo(sx(polygon[index].x), sy(polygon[index].y));
      }
      context.closePath();
    }
    context.fillStyle = BLOCK;
    context.fill();
    context.strokeStyle = BLOCK_EDGE;
    context.lineWidth = 1;
    context.stroke();

    // One merged path for every street: a single stroke for the whole network.
    context.beginPath();
    for (const street of state.streets ?? []) {
      context.moveTo(sx(street.a.x), sy(street.a.y));
      context.lineTo(sx(street.b.x), sy(street.b.y));
    }
    context.strokeStyle = ROAD;
    context.lineWidth = Math.max(4, streetWidth(state) * scale);
    context.lineCap = 'round';
    context.stroke();

    context.beginPath();
    for (const street of state.streets ?? []) {
      context.moveTo(sx(street.a.x), sy(street.a.y));
      context.lineTo(sx(street.b.x), sy(street.b.y));
    }
    context.strokeStyle = ROAD_LINE;
    context.lineWidth = 1;
    context.setLineDash([6, 8]);
    context.stroke();
    context.setLineDash([]);

    // The route the taxi is expected to follow.
    if ((state.route ?? []).length > 1) {
      context.beginPath();
      context.moveTo(sx(state.route[0].x), sy(state.route[0].y));
      for (let index = 1; index < state.route.length; index++) {
        context.lineTo(sx(state.route[index].x), sy(state.route[index].y));
      }
      context.strokeStyle = 'rgba(255,193,110,.75)';
      context.lineWidth = 2.5;
      context.setLineDash([10, 7]);
      context.stroke();
      context.setLineDash([]);
    }

    // Every named place, batched into one path.
    context.beginPath();
    for (const landmark of state.landmarks ?? []) {
      const x = sx(landmark.at.x);
      const y = sy(landmark.at.y);
      context.moveTo(x + 4, y);
      context.arc(x, y, 4, 0, Math.PI * 2);
    }
    context.fillStyle = 'rgba(255,193,110,.5)';
    context.fill();

    // Everything to drive around, batched into one path.
    context.beginPath();
    for (const obstacle of state.obstacles ?? []) {
      const x = sx(obstacle.at.x);
      const y = sy(obstacle.at.y);
      const radius = Math.max(2, obstacle.radius * scale * 0.8);
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, Math.PI * 2);
    }
    context.fillStyle = PLUM;
    context.fill();

    // Pick-up point, when a passenger is waiting.
    if (state.passenger) {
      const x = sx(state.passenger.pickupPoint.x);
      const y = sy(state.passenger.pickupPoint.y);
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.strokeStyle = CREAM;
      context.lineWidth = 2;
      context.setLineDash([4, 4]);
      context.stroke();
      context.setLineDash([]);
    }

    // The destination.
    if (state.passenger) {
      const x = sx(state.passenger.destinationPoint.x);
      const y = sy(state.passenger.destinationPoint.y);
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      context.fillStyle = GOLD;
      context.fill();
      context.beginPath();
      context.arc(x, y, 17, 0, Math.PI * 2);
      context.strokeStyle = 'rgba(255,193,110,.45)';
      context.lineWidth = 2;
      context.stroke();
    }

    // The taxi itself, turned to face the way it is driving.
    context.save();
    context.translate(sx(taxi.x), sy(taxi.y));
    context.rotate(state.taxi.heading || 0);
    const bodyLength = 9;
    const bodyWidth = 4.6;
    context.beginPath();
    context.moveTo(0, -bodyLength);
    context.lineTo(bodyWidth, -bodyLength * 0.35);
    context.lineTo(bodyWidth, bodyLength * 0.7);
    context.lineTo(0, bodyLength);
    context.lineTo(-bodyWidth, bodyLength * 0.7);
    context.lineTo(-bodyWidth, -bodyLength * 0.35);
    context.closePath();
    context.fillStyle = GOLD;
    context.fill();
    context.beginPath();
    context.moveTo(0, -bodyLength * 0.35);
    context.lineTo(bodyWidth * 0.7, bodyLength * 0.15);
    context.lineTo(-bodyWidth * 0.7, bodyLength * 0.15);
    context.closePath();
    context.fillStyle = PLUM;
    context.fill();
    context.restore();

    // North mark, drawn last so nothing covers it.
    context.fillStyle = GOLD_SOFT;
    context.font = '600 12px "Source Sans 3", system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('N', width - 18, 16);
    context.beginPath();
    context.moveTo(width - 18, 24);
    context.lineTo(width - 22, 32);
    context.lineTo(width - 14, 32);
    context.closePath();
    context.fillStyle = GOLD;
    context.fill();
  };

  const loop = (now: number) => {
    if (disposed || !active) return;
    raf = requestAnimationFrame(loop);
    if (now - lastFrame < frameInterval) return;
    lastFrame = now;
    if (!dirty) return;
    dirty = false;
    draw();
  };

  const onVisibility = () => {
    if (doc.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (active && canAnimate && !raf) {
      lastFrame = 0;
      raf = requestAnimationFrame(loop);
    }
  };

  doc.addEventListener('visibilitychange', onVisibility);

  // A resized window changes the canvas box; the backing store follows it.
  const onResize = () => {
    if (!active) return;
    resize();
  };
  const view = doc.defaultView;
  view?.addEventListener('resize', onResize, {passive: true});
  // The panel is laid out after the canvas is built, so watch the box itself too.
  const observer =
    typeof ResizeObserver === 'function' ? new ResizeObserver(() => onResize()) : null;
  observer?.observe(canvas);

  const handle: LowEndViewHandle = {
    element,
    canvas,
    get active() {
      return active;
    },
    setActive(next: boolean) {
      if (disposed || active === next) return;
      active = next;
      element.hidden = !next;
      if (next) {
        resize();
        dirty = true;
        lastFrame = 0;
        if (canAnimate && !raf) raf = requestAnimationFrame(loop);
        else draw();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    update(next: TaxiState) {
      state = next;
      dirty = true;
      const name = next.passenger?.destination;
      setText(caption, name ? `Top-down view · heading for ${name}` : 'Top-down view · the same fare, the same passenger');
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      doc.removeEventListener('visibilitychange', onVisibility);
      view?.removeEventListener('resize', onResize);
      observer?.disconnect();
      element.remove();
    },
  };

  element.hidden = true;
  resize();
  return handle;
}
