/**
 * The fare meter.
 *
 * A small panel in the corner of the taxi: the running total in marigold, the three parts
 * that make it up, and how far along the trip is. The total rolls up the way a real meter
 * does, but the roll is a short, interruptible tween over a single number - never a layout
 * thrash, and never more than one requestAnimationFrame loop alive at a time.
 */

import { makeElement, prefersReducedMotion, setAttribute, setClass, setText } from './dom';
import type { FareBreakdown } from './state';

/** What the meter is currently doing. */
export type FareMeterState = 'hailing' | 'driving' | 'arrived';

export interface FareMeterOptions {
  /** Document used to build the panel. */
  doc: Document;
  /** Currency label shown next to the total. */
  currency?: string;
  /** Set false to write the total straight to the DOM with no roll. */
  animate?: boolean;
}

export interface FareMeterHandle {
  element: HTMLElement;
  /** Push a new breakdown into the meter. */
  update(fare: FareBreakdown, options?: { state?: FareMeterState; tripDistanceM?: number }): void;
  /** Change only the state line (hailing, driving, arrived). */
  setState(state: FareMeterState): void;
  dispose(): void;
}

const STATE_TEXT: Record<FareMeterState, string> = {
  hailing: 'Waiting for a fare',
  driving: 'Passenger aboard',
  arrived: 'Fare settled',
};

const ROLL_MS = 420;

export function createFareMeter(options: FareMeterOptions): FareMeterHandle {
  const { doc } = options;
  const canAnimate = typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function';
  const animate = options.animate !== false && canAnimate && !prefersReducedMotion(doc);
  const currency = options.currency ?? 'MXN';

  const element = makeElement(doc, 'section', 'tx-panel tx-fare');
  element.setAttribute('aria-label', 'Fare meter');

  const head = makeElement(doc, 'div', 'tx-panel-head');
  const title = makeElement(doc, 'h2', 'tx-panel-title', 'Fare meter');
  const stateText = makeElement(doc, 'p', 'tx-fare-state', STATE_TEXT.hailing);
  head.append(title, stateText);

  const readout = makeElement(doc, 'p', 'tx-fare-readout');
  const amount = makeElement(doc, 'span', 'tx-fare-amount', '0');
  const unit = makeElement(doc, 'span', 'tx-fare-unit', currency);
  readout.append(amount, unit);

  const rows = makeElement(doc, 'dl', 'tx-fare-rows');
  const rowFor = (label: string, key: string) => {
    const row = makeElement(doc, 'div', 'tx-fare-row');
    const dt = makeElement(doc, 'dt', undefined, label);
    const dd = makeElement(doc, 'dd', undefined, '0');
    dd.dataset.row = key;
    row.append(dt, dd);
    rows.append(row);
    return dd;
  };
  const baseRow = rowFor('Base', 'base');
  const distanceRow = rowFor('Distance', 'distance');
  const waitingRow = rowFor('Waiting', 'waiting');

  const progress = makeElement(doc, 'p', 'tx-fare-progress');
  const progressText = makeElement(doc, 'span', undefined, 'No trip yet');
  progress.append(progressText);

  element.append(head, readout, rows, progress);

  /** The number currently on screen. */
  let displayed = 0;
  /** The number the meter is heading for. */
  let target = 0;
  let rollStart = 0;
  let rollFrom = 0;
  let rolling = false;
  let raf = 0;
  let disposed = false;

  const write = (value: number) => {
    const rounded = Math.max(0, Math.round(value));
    displayed = rounded;
    if (amount.textContent !== String(rounded)) amount.textContent = String(rounded);
  };

  const step = (now: number) => {
    if (disposed) return;
    const t = Math.min(1, (now - rollStart) / ROLL_MS);
    // Ease out cubic: fast at first, then settling, like a mechanical meter.
    const eased = 1 - Math.pow(1 - t, 3);
    write(rollFrom + (target - rollFrom) * eased);
    if (t >= 1) {
      rolling = false;
      raf = 0;
      write(target);
      return;
    }
    raf = requestAnimationFrame(step);
  };

  const rollTo = (value: number) => {
    const next = Math.max(0, Math.round(value));
    if (next === target && (rolling || displayed === next)) return;
    target = next;
    if (!animate) {
      write(next);
      return;
    }
    rollFrom = displayed;
    rollStart = performance.now();
    if (!rolling) {
      rolling = true;
      raf = requestAnimationFrame(step);
    }
  };

  const handle: FareMeterHandle = {
    element,
    update(fare: FareBreakdown, updateOptions) {
      const breakdown = fare ?? { base: 0, distance: 0, waiting: 0, total: 0, distanceKm: 0, waitMinutes: 0, currency };
      setText(baseRow, String(breakdown.base));
      setText(distanceRow, `${breakdown.distance}`);
      setText(waitingRow, `${breakdown.waiting}`);
      // The trip line compares the distance already driven with the length of the trip
      // that was quoted, in metres, so the two numbers always mean the same thing.
      const tripDistanceM = Math.max(0, updateOptions?.tripDistanceM ?? 0);
      if (tripDistanceM > 0) {
        const km = breakdown.distanceKm.toFixed(1);
        const trip = (tripDistanceM / 1000).toFixed(1);
        setText(progressText, `${km} of ${trip} km · ${breakdown.currency}`);
      } else {
        setText(progressText, breakdown.distanceKm > 0 ? `${breakdown.distanceKm.toFixed(1)} km driven` : 'No trip yet');
      }
      rollTo(breakdown.total);
      if (updateOptions?.state) handle.setState(updateOptions.state);
    },
    setState(state: FareMeterState) {
      setAttribute(stateText, 'data-state', state);
      setText(stateText, STATE_TEXT[state] ?? STATE_TEXT.hailing);
      setClass(element, 'is-hailing', state === 'hailing');
      setClass(element, 'is-driving', state === 'driving');
      setClass(element, 'is-arrived', state === 'arrived');
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      element.remove();
    },
  };

  handle.setState('hailing');
  return handle;
}
