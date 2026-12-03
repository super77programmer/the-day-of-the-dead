/**
 * tx3 lane · HUD / MENUS — `mountTaxiUI(root, state)`.
 *
 * One DOM overlay for the night-shift taxi game: start screen, pause menu,
 * HUD (speed, money, fare timer, destination arrow), radio panel and the
 * game-over / night-summary screen. Desktop-first (1366×768 and 1920×1080).
 *
 * Ownership contract:
 *  - The UI owns `state.screen` and `state.language` (menu flow, label set).
 *  - The game owns simulation values (speed, money, fare, nav, stats, radio
 *    display data) and calls `render()` after changing them.
 *  - Every button / key emits one `TaxiUIAction` through `state.onAction`, so
 *    the game (and the radio / engine audio) stay in sync.
 *
 * Rendering is allocation-free per frame: element references are captured at
 * mount and `render()` only writes textContent / transforms / hidden flags,
 * so it is safe to call every animation frame inside the 80 fps budget.
 * Labels are English with French and German sets (allowed languages; the
 * lane contains no Arabic text — a lane test asserts it).
 */

import { getTaxiLabels, TAXI_LANGUAGES, type TaxiLabels, type TaxiLanguage } from './labels.ts';
import './taxi-ui.css';

export type { TaxiLanguage };

export type TaxiScreen = 'start' | 'playing' | 'paused' | 'gameover';

export interface TaxiFare {
  /** Passenger display name (one of our characters). */
  readonly passenger: string;
  /** Alebrije form of the passenger, e.g. “jaguar-moth alebrije”. */
  readonly creature: string;
  readonly pickup: string;
  readonly dropoff: string;
  /** Pesos paid on delivery. */
  readonly reward: number;
  /** Maximum tip for a fast delivery. */
  readonly tipPossible: number;
  /** Seconds left on the fare timer. */
  readonly timerS: number;
  /** Timer length at pickup, for the bar. */
  readonly totalS: number;
  readonly phase: 'pickup' | 'dropoff';
}

export interface TaxiNav {
  /** Degrees relative to the car heading: 0 = straight ahead, positive = right. */
  readonly angleDeg: number;
  readonly distanceM: number;
}

export interface TaxiStats {
  readonly fares: number;
  readonly lost: number;
  readonly tips: number;
  readonly earned: number;
  readonly distanceM: number;
  readonly shiftS: number;
  readonly bestTip: number;
}

export interface TaxiRadioDisplay {
  readonly stationIndex: number;
  readonly stationName: string;
  readonly genre: string;
  readonly playing: boolean;
  readonly volume: number;
  readonly chatterSpeaker: string;
  readonly chatter: string;
  readonly chatterKind: 'host' | 'news';
}

export type TaxiUIAction =
  | { readonly type: 'start' }
  | { readonly type: 'pause' }
  | { readonly type: 'resume' }
  | { readonly type: 'restart' }
  | { readonly type: 'quit' }
  | { readonly type: 'radio-next' }
  | { readonly type: 'radio-prev' }
  | { readonly type: 'radio-toggle' }
  | { readonly type: 'radio-volume'; readonly volume: number }
  | { readonly type: 'language'; readonly language: TaxiLanguage };

export interface TaxiUIState {
  screen: TaxiScreen;
  language: TaxiLanguage;
  /** Current speed in km/h. */
  speedKph: number;
  /** Money earned this shift, in pesos. */
  money: number;
  /** Active fare, or null while cruising. */
  fare: TaxiFare | null;
  /** Arrow guidance to the current target, or null off-duty. */
  nav: TaxiNav | null;
  radio: TaxiRadioDisplay;
  stats: TaxiStats;
  /** How the shift ended — shown on the summary screen. */
  outcome: 'shift-complete' | 'fired' | 'wrecked';
  /** Transient notice shown as a toast when it changes. */
  notice: string;
  onAction: (action: TaxiUIAction) => void;
}

export interface TaxiUIHandle {
  readonly root: HTMLElement;
  /** Paint the current state. Cheap; safe at frame rate. */
  render(): void;
  /** Show a transient message (tip earned, fare accepted, …). */
  toast(text: string, kind?: 'tip' | 'info' | 'warn'): void;
  dispose(): void;
}

/** Build one element with an optional class and text. */
function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** `$1,234.50` — deterministic, no Intl (jsdom-safe and stable across locales). */
export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const negative = safe < 0;
  const cents = Math.round(Math.abs(safe) * 100);
  const whole = Math.floor(cents / 100);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${String(cents % 100).padStart(2, '0')}`;
}

/** `1:05` from seconds. */
export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const total = Math.ceil(safe);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** `240 m` under a kilometre, else `1.2 km`. */
export function formatDistance(meters: number): string {
  const safe = Math.max(0, Number.isFinite(meters) ? meters : 0);
  return safe < 1000 ? `${Math.round(safe)} m` : `${(safe / 1000).toFixed(1)} km`;
}

const TOAST_LIFE_MS = 4200;
const MAX_TOASTS = 4;

export function mountTaxiUI(root: HTMLElement, state: TaxiUIState): TaxiUIHandle {
  const doc = root.ownerDocument;
  const ui = el(doc, 'div', 'taxi-ui');
  ui.dataset.screen = state.screen;

  // ---- static skeleton ----------------------------------------------------
  // Start screen
  const start = el(doc, 'section', 'taxi-start');
  const startCard = el(doc, 'div', 'taxi-menu-card taxi-start-card');
  const title = el(doc, 'h1', 'taxi-title');
  const subtitle = el(doc, 'p', 'taxi-subtitle');
  const startBtn = el(doc, 'button', 'taxi-btn taxi-btn-primary');
  startBtn.type = 'button';
  startBtn.dataset.action = 'start';
  const controlsHeading = el(doc, 'h2', 'taxi-menu-heading');
  const controlsList = el(doc, 'dl', 'taxi-controls');
  const langHeading = el(doc, 'h2', 'taxi-menu-heading');
  const langGroup = el(doc, 'div', 'taxi-lang-group');
  langGroup.setAttribute('role', 'group');
  const langButtons: HTMLButtonElement[] = [];
  for (const language of TAXI_LANGUAGES) {
    const button = el(doc, 'button', 'taxi-btn taxi-btn-quiet taxi-lang-btn');
    button.type = 'button';
    button.dataset.lang = language;
    langGroup.append(button);
    langButtons.push(button);
  }
  startCard.append(title, subtitle, startBtn, controlsHeading, controlsList, langHeading, langGroup);
  start.append(startCard);

  // HUD (shown while playing and while paused)
  const hud = el(doc, 'div', 'taxi-hud');
  const hudTop = el(doc, 'div', 'taxi-hud-top');
  const moneyPanel = el(doc, 'div', 'taxi-panel taxi-money-panel');
  const moneyLabel = el(doc, 'span', 'taxi-label');
  const moneyValue = el(doc, 'span', 'taxi-money-value');
  moneyPanel.append(moneyLabel, moneyValue);
  const farePanel = el(doc, 'div', 'taxi-panel taxi-fare-panel');
  const fareRow = el(doc, 'div', 'taxi-fare-row');
  const fareLabel = el(doc, 'span', 'taxi-label');
  const fareAction = el(doc, 'span', 'taxi-fare-action');
  const farePassenger = el(doc, 'span', 'taxi-passenger');
  fareRow.append(fareLabel, fareAction, farePassenger);
  const destRow = el(doc, 'div', 'taxi-dest-row');
  const destLabel = el(doc, 'span', 'taxi-label');
  const destValue = el(doc, 'span', 'taxi-destination');
  destRow.append(destLabel, destValue);
  const timerWrap = el(doc, 'div', 'taxi-timer');
  timerWrap.setAttribute('role', 'progressbar');
  const timerBar = el(doc, 'div', 'taxi-timer-bar');
  const timerFill = el(doc, 'div', 'taxi-timer-fill');
  timerBar.append(timerFill);
  const timerText = el(doc, 'span', 'taxi-timer-text');
  timerWrap.append(timerBar, timerText);
  farePanel.append(fareRow, destRow, timerWrap);
  const speedPanel = el(doc, 'div', 'taxi-panel taxi-speed-panel');
  const speedValue = el(doc, 'span', 'taxi-speed-value');
  const speedLabel = el(doc, 'span', 'taxi-label');
  speedPanel.append(speedValue, speedLabel);
  hudTop.append(moneyPanel, farePanel, speedPanel);

  // Destination arrow + distance
  const compass = el(doc, 'div', 'taxi-compass');
  const compassArrow = el(doc, 'div', 'taxi-compass-arrow');
  compassArrow.setAttribute('aria-hidden', 'true');
  const compassDist = el(doc, 'div', 'taxi-compass-dist');
  compass.append(compassArrow, compassDist);

  // Radio panel
  const radioPanel = el(doc, 'div', 'taxi-panel taxi-radio-panel');
  const radioHead = el(doc, 'div', 'taxi-radio-head');
  const radioLabel = el(doc, 'span', 'taxi-label');
  const radioStation = el(doc, 'span', 'taxi-radio-station');
  const radioGenre = el(doc, 'span', 'taxi-radio-genre');
  radioHead.append(radioLabel, radioStation, radioGenre);
  const radioChatter = el(doc, 'div', 'taxi-radio-chatter');
  const radioSpeaker = el(doc, 'span', 'taxi-radio-speaker');
  const radioLine = el(doc, 'span', 'taxi-radio-line');
  radioChatter.append(radioSpeaker, radioLine);
  const radioControls = el(doc, 'div', 'taxi-radio-controls');
  const mkRadioBtn = (action: string, glyph: string, aria: string): HTMLButtonElement => {
    const button = el(doc, 'button', 'taxi-btn taxi-btn-quiet taxi-radio-btn');
    button.type = 'button';
    button.dataset.action = action;
    button.textContent = glyph;
    button.setAttribute('aria-label', aria);
    return button;
  };
  const radioPrev = mkRadioBtn('radio-prev', '◀', 'Previous station');
  const radioToggle = mkRadioBtn('radio-toggle', '▶', 'Radio on/off');
  const radioNext = mkRadioBtn('radio-next', '▶▶', 'Next station');
  const volDown = mkRadioBtn('radio-volume-down', '−', 'Quieter');
  const volUp = mkRadioBtn('radio-volume-up', '+', 'Louder');
  const volume = el(doc, 'input', 'taxi-radio-volume') as HTMLInputElement;
  volume.type = 'range';
  volume.min = '0';
  volume.max = '100';
  volume.step = '5';
  radioControls.append(radioPrev, radioToggle, radioNext, volDown, volume, volUp);
  radioPanel.append(radioHead, radioChatter, radioControls);

  const toasts = el(doc, 'div', 'taxi-toasts');
  toasts.setAttribute('aria-live', 'polite');
  hud.append(hudTop, compass, radioPanel, toasts);

  // Pause menu
  const pause = el(doc, 'section', 'taxi-overlay taxi-pause');
  pause.setAttribute('role', 'dialog');
  pause.setAttribute('aria-modal', 'true');
  const pauseCard = el(doc, 'div', 'taxi-menu-card');
  const pauseTitle = el(doc, 'h1', 'taxi-menu-title');
  const resumeBtn = el(doc, 'button', 'taxi-btn taxi-btn-primary');
  resumeBtn.type = 'button';
  resumeBtn.dataset.action = 'resume';
  const restartBtn = el(doc, 'button', 'taxi-btn');
  restartBtn.type = 'button';
  restartBtn.dataset.action = 'restart';
  const quitBtn = el(doc, 'button', 'taxi-btn');
  quitBtn.type = 'button';
  quitBtn.dataset.action = 'quit';
  const pauseRadioRow = el(doc, 'div', 'taxi-pause-row');
  const pauseRadioLabel = el(doc, 'span', 'taxi-label');
  const pauseStationPrev = mkRadioBtn('radio-prev', '◀', 'Previous station');
  const pauseStationName = el(doc, 'span', 'taxi-radio-station');
  const pauseStationNext = mkRadioBtn('radio-next', '▶▶', 'Next station');
  pauseRadioRow.append(pauseRadioLabel, pauseStationPrev, pauseStationName, pauseStationNext);
  const pauseLangRow = el(doc, 'div', 'taxi-pause-row');
  const pauseLangLabel = el(doc, 'span', 'taxi-label');
  const pauseLangGroup = el(doc, 'div', 'taxi-lang-group');
  pauseLangGroup.setAttribute('role', 'group');
  const pauseLangButtons: HTMLButtonElement[] = [];
  for (const language of TAXI_LANGUAGES) {
    const button = el(doc, 'button', 'taxi-btn taxi-btn-quiet taxi-lang-btn');
    button.type = 'button';
    button.dataset.lang = language;
    pauseLangGroup.append(button);
    pauseLangButtons.push(button);
  }
  pauseLangRow.append(pauseLangLabel, pauseLangGroup);
  pauseCard.append(pauseTitle, resumeBtn, restartBtn, quitBtn, pauseRadioRow, pauseLangRow);
  pause.append(pauseCard);

  // Game over + night summary
  const gameover = el(doc, 'section', 'taxi-overlay taxi-gameover');
  gameover.setAttribute('role', 'dialog');
  gameover.setAttribute('aria-modal', 'true');
  const overCard = el(doc, 'div', 'taxi-menu-card');
  const outcomeTitle = el(doc, 'h1', 'taxi-menu-title');
  const summaryHeading = el(doc, 'h2', 'taxi-menu-heading');
  const summaryList = el(doc, 'dl', 'taxi-summary');
  const summaryRows: { dt: HTMLElement; dd: HTMLElement; value: (labels: TaxiLabels) => string }[] = [];
  const addSummaryRow = (value: (labels: TaxiLabels) => string): void => {
    const dt = el(doc, 'dt');
    const dd = el(doc, 'dd');
    summaryList.append(dt, dd);
    summaryRows.push({ dt, dd, value });
  };
  addSummaryRow((l) => l.faresDelivered);
  addSummaryRow((l) => l.faresLost);
  addSummaryRow((l) => l.tipsEarned);
  addSummaryRow((l) => l.totalEarned);
  addSummaryRow((l) => l.bestTip);
  addSummaryRow((l) => l.distanceTravelled);
  addSummaryRow((l) => l.shiftTime);
  const againBtn = el(doc, 'button', 'taxi-btn taxi-btn-primary');
  againBtn.type = 'button';
  againBtn.dataset.action = 'restart';
  const overQuitBtn = el(doc, 'button', 'taxi-btn');
  overQuitBtn.type = 'button';
  overQuitBtn.dataset.action = 'quit';
  overCard.append(outcomeTitle, summaryHeading, summaryList, againBtn, overQuitBtn);
  gameover.append(overCard);

  ui.append(start, hud, pause, gameover);
  root.append(ui);

  // ---- behaviour ----------------------------------------------------------
  let disposed = false;
  const emit = (action: TaxiUIAction): void => {
    try {
      state.onAction(action);
    } catch {
      /* a broken handler must never break the menus */
    }
  };

  let renderedLanguage: TaxiLanguage | null = null;
  let renderedNotice = '';

  const paintLabels = (labels: TaxiLabels): void => {
    title.textContent = labels.title;
    subtitle.textContent = labels.subtitle;
    startBtn.textContent = labels.startShift;
    controlsHeading.textContent = labels.controlsHeading;
    controlsList.replaceChildren();
    for (const row of labels.controls) {
      controlsList.append(el(doc, 'dt', 'taxi-key', row.keys), el(doc, 'dd', undefined, row.what));
    }
    langHeading.textContent = labels.languageHeading;
    for (const button of [...langButtons, ...pauseLangButtons]) {
      button.textContent = getTaxiLabels(button.dataset.lang as TaxiLanguage).languageName;
    }
    moneyLabel.textContent = labels.money;
    speedLabel.textContent = labels.speedUnit;
    fareLabel.textContent = labels.passenger;
    destLabel.textContent = labels.destination;
    radioLabel.textContent = labels.radio;
    radioPrev.setAttribute('aria-label', labels.stationPrev);
    radioNext.setAttribute('aria-label', labels.stationNext);
    radioToggle.setAttribute('aria-label', state.radio.playing ? labels.radioOff : labels.radioOn);
    volUp.setAttribute('aria-label', labels.volumeUp);
    volDown.setAttribute('aria-label', labels.volumeDown);
    volume.setAttribute('aria-label', labels.volume);
    pauseTitle.textContent = labels.pauseTitle;
    resumeBtn.textContent = labels.resume;
    restartBtn.textContent = labels.restartShift;
    quitBtn.textContent = labels.quitToTitle;
    pauseRadioLabel.textContent = labels.radio;
    pauseStationPrev.setAttribute('aria-label', labels.stationPrev);
    pauseStationNext.setAttribute('aria-label', labels.stationNext);
    pauseLangLabel.textContent = labels.languageHeading;
    summaryHeading.textContent = labels.summaryTitle;
    againBtn.textContent = labels.playAgain;
    overQuitBtn.textContent = labels.quitToTitle;
  };

  const paintSummaryValues = (labels: TaxiLabels): void => {
    const s = state.stats;
    const values = [
      String(s.fares),
      String(s.lost),
      formatMoney(s.tips),
      formatMoney(s.earned),
      formatMoney(s.bestTip),
      formatDistance(s.distanceM),
      formatTimer(s.shiftS),
    ];
    for (let i = 0; i < summaryRows.length; i += 1) {
      summaryRows[i].dt.textContent = summaryRows[i].value(labels);
      summaryRows[i].dd.textContent = values[i];
    }
    outcomeTitle.textContent =
      state.outcome === 'shift-complete'
        ? labels.shiftComplete
        : state.outcome === 'fired'
          ? labels.shiftFired
          : labels.shiftWrecked;
  };

  const paintHud = (labels: TaxiLabels): void => {
    moneyValue.textContent = formatMoney(state.money);
    speedValue.textContent = String(Math.round(Math.max(0, state.speedKph)));

    const fare = state.fare;
    if (fare) {
      fareAction.textContent = fare.phase === 'pickup' ? labels.pickup : labels.dropoff;
      const target = fare.phase === 'pickup' ? fare.pickup : fare.dropoff;
      farePassenger.textContent = `${fare.passenger} · ${fare.creature}`;
      destValue.textContent = target;
      const total = Math.max(1, fare.totalS);
      const ratio = Math.max(0, Math.min(1, fare.timerS / total));
      timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      timerText.textContent = formatTimer(fare.timerS);
      timerWrap.dataset.tier = ratio > 0.5 ? 'ok' : ratio > 0.2 ? 'warn' : 'urgent';
      timerWrap.setAttribute('aria-valuenow', String(Math.round(Math.max(0, fare.timerS))));
      timerWrap.setAttribute('aria-valuemax', String(Math.round(total)));
    } else {
      fareAction.textContent = labels.noFare;
      farePassenger.textContent = '';
      destValue.textContent = '—';
      timerFill.style.width = '0%';
      timerText.textContent = '--:--';
      timerWrap.dataset.tier = 'ok';
    }

    const nav = state.nav;
    compass.hidden = !nav;
    if (nav) {
      compassArrow.style.transform = `rotate(${Math.round(nav.angleDeg)}deg)`;
      compassDist.textContent = `${formatDistance(nav.distanceM)} ${labels.distanceAway}`;
    }

    const r = state.radio;
    radioStation.textContent = r.stationName;
    radioGenre.textContent = r.genre;
    radioToggle.textContent = r.playing ? '❚❚' : '▶';
    radioSpeaker.textContent = r.chatterSpeaker;
    radioLine.textContent = r.chatter;
    if (doc.activeElement !== volume) volume.value = String(Math.round(r.volume * 100));
    pauseStationName.textContent = r.stationName;

    for (const button of langButtons) button.setAttribute('aria-pressed', String(button.dataset.lang === state.language));
    for (const button of pauseLangButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === state.language));
    }
  };

  const render = (): void => {
    if (disposed) return;
    const labels = getTaxiLabels(state.language);
    ui.dataset.screen = state.screen;
    start.hidden = state.screen !== 'start';
    hud.hidden = state.screen === 'start' || state.screen === 'gameover';
    pause.hidden = state.screen !== 'paused';
    gameover.hidden = state.screen !== 'gameover';
    if (renderedLanguage !== state.language) {
      renderedLanguage = state.language;
      paintLabels(labels);
    }
    if (state.screen === 'gameover') paintSummaryValues(labels);
    else paintHud(labels);
    if (state.notice && state.notice !== renderedNotice) {
      renderedNotice = state.notice;
      toast(state.notice);
    }
  };

  const toast = (text: string, kind: 'tip' | 'info' | 'warn' = 'info'): void => {
    if (disposed || !text) return;
    const node = el(doc, 'div', `taxi-toast taxi-toast-${kind}`, text);
    toasts.append(node);
    while (toasts.childElementCount > MAX_TOASTS) toasts.firstElementChild?.remove();
    const remove = (): void => {
      node.classList.add('taxi-toast-out');
      setTimeout(() => node.remove(), 400);
    };
    setTimeout(remove, TOAST_LIFE_MS);
  };

  const onClick = (event: Event): void => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    const button = target.closest<HTMLButtonElement>('button[data-action], button[data-lang]');
    if (!button || !ui.contains(button)) return;
    if (button.dataset.lang) {
      state.language = button.dataset.lang as TaxiLanguage;
      render();
      emit({ type: 'language', language: state.language });
      return;
    }
    switch (button.dataset.action) {
      case 'start':
        state.screen = 'playing';
        render();
        emit({ type: 'start' });
        break;
      case 'resume':
        state.screen = 'playing';
        render();
        emit({ type: 'resume' });
        break;
      case 'restart':
        state.screen = 'playing';
        render();
        emit({ type: 'restart' });
        break;
      case 'quit':
        state.screen = 'start';
        render();
        emit({ type: 'quit' });
        break;
      case 'radio-next':
        emit({ type: 'radio-next' });
        break;
      case 'radio-prev':
        emit({ type: 'radio-prev' });
        break;
      case 'radio-toggle':
        emit({ type: 'radio-toggle' });
        break;
      case 'radio-volume-up':
        emit({ type: 'radio-volume', volume: Math.round(Math.min(1, state.radio.volume + 0.1) * 100) / 100 });
        break;
      case 'radio-volume-down':
        emit({ type: 'radio-volume', volume: Math.round(Math.max(0, state.radio.volume - 0.1) * 100) / 100 });
        break;
      default:
        break;
    }
  };

  const onInput = (event: Event): void => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    const slider = target.closest<HTMLInputElement>('input.taxi-radio-volume');
    if (!slider || !ui.contains(slider)) return;
    emit({ type: 'radio-volume', volume: Number(slider.value) / 100 });
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (disposed || event.repeat) return;
    if (event.key === 'Escape') {
      if (state.screen === 'playing' || state.screen === 'paused') {
        event.preventDefault();
        event.stopPropagation();
        state.screen = state.screen === 'playing' ? 'paused' : 'playing';
        render();
        emit({ type: state.screen === 'paused' ? 'pause' : 'resume' });
      }
      return;
    }
    if ((event.key === 'r' || event.key === 'R') && state.screen === 'playing') {
      event.preventDefault();
      emit({ type: 'radio-next' });
    }
  };

  ui.addEventListener('click', onClick);
  ui.addEventListener('input', onInput);
  doc.addEventListener('keydown', onKeyDown);

  render();

  return {
    root: ui,
    render,
    toast,
    dispose() {
      if (disposed) return;
      disposed = true;
      ui.removeEventListener('click', onClick);
      ui.removeEventListener('input', onInput);
      doc.removeEventListener('keydown', onKeyDown);
      ui.remove();
    },
  };
}
