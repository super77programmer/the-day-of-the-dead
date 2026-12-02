/**
 * The taxi HUD.
 *
 * This is the whole dashboard in one place: the fare meter, the passenger card with its
 * arithmetic question, the minimap pointer, the radio and the low-end 2D toggle. The game
 * publishes one state object and the HUD pushes it to every widget, so the three views of
 * the same run - the fare, the card and the top-down map - can never disagree.
 *
 * Nothing in this module touches the entry flow in `src/main.ts`. It is mounted by whoever
 * owns the taxi game and removed again with `dispose()`.
 */

import { makeElement, readStored, setAttribute, setClass, setText, writeStored } from './dom';
import { createFareMeter } from './fare-meter';
import type { FareMeterHandle } from './fare-meter';
import { createPassengerCard } from './passenger-card';
import type { PassengerCardHandle } from './passenger-card';
import { createMinimap } from './minimap';
import type { MinimapHandle } from './minimap';
import { createTaxiRadio } from './radio';
import type { RadioAudioPort, TaxiRadioHandle } from './radio';
import { createLowEndView } from './lowend-view';
import type { LowEndViewHandle } from './lowend-view';
import { computeFare } from './state';
import type { FareBreakdown, TaxiPassenger, TaxiPrompt, TaxiState } from './state';
import { createDemoTaxiState } from './demo';

export interface TaxiHudOptions {
  /** Element the HUD is built inside. */
  mount: HTMLElement;
  /** Document used to build the HUD; defaults to the mount's own document. */
  doc?: Document;
  /** First state to show. */
  state?: TaxiState;
  /** Start in the low-end 2D mode. */
  lowEnd?: boolean;
  /** Where the low-end choice is remembered. */
  storage?: Storage | null;
  /** Audio connection for the radio. */
  audio?: RadioAudioPort;
  /** Called whenever the low-end mode is switched. */
  onLowEndChange?: (enabled: boolean) => void;
  /** Called with the answer to a passenger's question. */
  onPromptAnswer?: (result: { correct: boolean; value: number | null; prompt: TaxiPrompt; passenger: TaxiPassenger }) => void;
  /** Called whenever the fare changes. */
  onFareChange?: (fare: FareBreakdown) => void;
}

export interface TaxiHudHandle {
  element: HTMLElement;
  readonly fare: FareMeterHandle;
  readonly card: PassengerCardHandle;
  readonly map: MinimapHandle;
  readonly radio: TaxiRadioHandle;
  readonly lowEndView: LowEndViewHandle;
  /** True while the low-end 2D view is on. */
  readonly lowEndEnabled: boolean;
  /** Push a new state (or a patch of one) into every widget. */
  update(state: Partial<TaxiState> | TaxiState): void;
  /** Switch the low-end 2D view on or off. */
  setLowEnd(enabled: boolean): void;
  dispose(): void;
}

const LOW_END_KEY = 'dde.taxi.lowend.v1';

export function createTaxiHud(options: TaxiHudOptions): TaxiHudHandle {
  const mount = options.mount;
  const doc = options.doc ?? mount.ownerDocument;
  const storage = options.storage ?? null;

  const element = makeElement(doc, 'section', 'tx-hud');
  element.setAttribute('aria-label', 'Taxi dashboard');
  mount.append(element);

  const fareSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-fare');
  const topSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-top');
  const mapSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-map');
  const cardSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-card');
  const stageSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-stage');
  const radioSlot = makeElement(doc, 'div', 'tx-hud-slot tx-hud-radio');
  element.append(fareSlot, topSlot, mapSlot, cardSlot, stageSlot, radioSlot);

  const fare = createFareMeter({ doc });
  const card = createPassengerCard({
    doc,
    onAnswer: (result) => options.onPromptAnswer?.(result),
  });
  const map = createMinimap({ doc });
  const radio = createTaxiRadio({ doc, audio: options.audio, storage });
  const lowEndView = createLowEndView({ doc });

  fareSlot.append(fare.element);
  mapSlot.append(map.element);
  cardSlot.append(card.element);
  radioSlot.append(radio.element);
  stageSlot.append(lowEndView.element);

  const toggle = makeElement<HTMLButtonElement>(doc, 'button', 'tx-btn tx-mode-toggle', '2D lite view');
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  const hint = makeElement(doc, 'p', 'tx-hud-hint', 'Same fare, same passenger, no WebGL');
  topSlot.append(toggle, hint);

  let current: TaxiState = options.state ?? createDemoTaxiState();
  let lowEnd = options.lowEnd ?? readStored(storage, LOW_END_KEY) === '1';

  const applyLowEnd = (enabled: boolean, notify: boolean) => {
    lowEnd = enabled;
    setAttribute(toggle, 'aria-pressed', enabled ? 'true' : 'false');
    setClass(toggle, 'is-active', enabled);
    setText(toggle, enabled ? '3D view' : '2D lite view');
    setText(hint, enabled ? 'Low-end mode: the top-down view of the same run' : 'Same fare, same passenger, no WebGL');
    setClass(element, 'is-low-end', enabled);
    lowEndView.setActive(enabled);
    if (enabled) lowEndView.update(current);
    writeStored(storage, LOW_END_KEY, enabled ? '1' : '0');
    if (notify) options.onLowEndChange?.(enabled);
  };

  const onToggle = () => applyLowEnd(!lowEnd, true);
  toggle.addEventListener('click', onToggle);

  // Browsers only allow sound after a gesture. The first press anywhere in the dashboard
  // wakes the radio up; the station buttons also resume the context themselves.
  const onFirstGesture = () => {
    radio.unlock();
    element.removeEventListener('pointerdown', onFirstGesture);
    element.removeEventListener('keydown', onFirstGesture);
  };
  element.addEventListener('pointerdown', onFirstGesture);
  element.addEventListener('keydown', onFirstGesture);

  const handle: TaxiHudHandle = {
    element,
    fare,
    card,
    map,
    radio,
    lowEndView,
    get lowEndEnabled() {
      return lowEnd;
    },
    update(next: Partial<TaxiState> | TaxiState) {
      const patch = next as Partial<TaxiState>;
      current = {
        ...current,
        ...patch,
        taxi: { ...current.taxi, ...(patch.taxi ?? {}) },
        fare: { ...current.fare, ...(patch.fare ?? {}) },
      };
      const breakdown = computeFare(current.fare);
      fare.update(breakdown, {
        state: current.phase ?? (current.passenger ? 'driving' : 'hailing'),
        tripDistanceM: current.tripDistanceM,
      });
      options.onFareChange?.(breakdown);
      card.update(current.passenger);
      map.update({
        from: current.taxi.at,
        heading: current.taxi.heading,
        to: current.passenger?.destinationPoint ?? null,
      });
      lowEndView.update(current);
    },
    setLowEnd(enabled: boolean) {
      applyLowEnd(enabled, true);
    },
    dispose() {
      toggle.removeEventListener('click', onToggle);
      element.removeEventListener('pointerdown', onFirstGesture);
      element.removeEventListener('keydown', onFirstGesture);
      fare.dispose();
      card.dispose();
      map.dispose();
      radio.dispose();
      lowEndView.dispose();
      element.remove();
    },
  };

  handle.update(current);
  applyLowEnd(lowEnd, false);
  return handle;
}
