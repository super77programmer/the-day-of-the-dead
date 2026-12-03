/**
 * TAXI-PAD — connects the existing phone pad (src/pad.ts) to the taxi mode.
 *
 * The PC shows the road (Day of the Dead Mexico taxi mode); the phone becomes
 * a taxi dashboard: steering wheel, gas pedal, brake pedal, horn and a MATH
 * ANSWER keypad so fare answers are typed on the phone while the PC keeps
 * showing the road. Keyboard stays default: this module adds no keyboard
 * listeners and never touches the entry flow in main.ts.
 *
 * Connection to the existing phone pad:
 * - Room codes, URLs, QR rendering and offer/answer signaling come straight
 *   from ../pad (generateRoomCode, parsePadCode, qrSvg, encodeSignal...).
 * - Stick/wheel touch math is reused (stickToInput) for the taxi wheel.
 * - The taxi message is a superset of the pad message, so the stock pad page
 *   (pad.html) can also drive the taxi: its stick maps to gas/brake and its
 *   Interact button becomes the horn. decodeTaxiPadMessage accepts both.
 * - The free STUN-only WebRTC setup and the same-device BroadcastChannel
 *   pairing follow the pad's flow exactly (no TURN, no paid service).
 *
 * ONE HOOK for the integrator (mirrors attachPadHost in ../pad):
 *
 *   import { attachTaxiPad } from the taxi pad-taxi module;
 *   const pad = attachTaxiPad(taxiGame, { mount: panelEl, getQuestion: () => taxiGame.prompt() });
 *
 * Phone side (standalone page, no main.ts edit needed): taxi-pad.html calls
 * autoInitTaxiPad() and mounts the taxi dashboard when ?pad=CODE is present.
 */

import {
  PAD_ICE_SERVERS,
  clampPad,
  createSignalQrCollector,
  decodeSignal,
  encodeSignal,
  encodeSignalQrFrames,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  parsePadCode,
  qrSvg,
  stickToInput,
} from '../pad';
import type { PadButtonId, PadQrCollection, PadSignal } from '../pad';
import {
  applyAnswerKey,
  formatAnswerForHud,
  isTaxiAnswerKey,
} from './model.ts';
import type { TaxiAnswerKey } from './model.ts';
import './taxi.css';

/* ------------------------------------------------------------------ */
/* Taxi pad messages (superset of the pad message)                     */
/* ------------------------------------------------------------------ */

/**
 * One taxi pad sample sent from the phone at 20 Hz plus on every change.
 * - steer: wheel angle -1 (left) .. 1 (right)
 * - gas / brake: pedal travel 0..1
 * - horn: horn button held
 * - key: one-shot math keypad event (null in keepalives)
 * - throttle/buttons mirror the values in the stock pad format so the
 *   existing pad page keeps working as a spare controller.
 */
export interface TaxiPadMessage {
  v: 2;
  steer: number;
  throttle: number;
  lookX: number;
  lookY: number;
  gas: number;
  brake: number;
  horn: boolean;
  key: TaxiAnswerKey | null;
  buttons: Partial<Record<PadButtonId, boolean>>;
  seq: number;
  t: number;
}

/** Host -> phone notice: the fare question or answer feedback. */
export type TaxiNotice =
  | { kind: 'question'; prompt: string }
  | { kind: 'feedback'; ok: boolean };

/** A neutral taxi pad message. */
export function emptyTaxiPadMessage(seq = 0, t = 0): TaxiPadMessage {
  return {
    v: 2,
    steer: 0,
    throttle: 0,
    lookX: 0,
    lookY: 0,
    gas: 0,
    brake: 0,
    horn: false,
    key: null,
    buttons: {},
    seq,
    t,
  };
}

const round3 = (value: number): number => Math.round(clampPad(value) * 1000) / 1000;
const round01 = (value: number): number => {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(Math.min(1, value) * 1000) / 1000;
};

/** Serialize a taxi pad sample to small JSON for the data channel. */
export function encodeTaxiPadMessage(message: TaxiPadMessage): string {
  const steer = round3(message.steer);
  const gas = round01(message.gas);
  const brake = round01(message.brake);
  const buttons: Record<string, boolean> = {};
  if (gas > 0) buttons.boost = true;
  if (brake > 0) buttons.jump = true;
  if (message.horn) buttons.interact = true;
  const btns = message.buttons as Record<string, boolean>;
  for (const id of ['interact', 'jump', 'boost', 'pause'] as const) {
    if (btns[id]) buttons[id] = true;
  }
  return JSON.stringify({
    v: 2,
    steer,
    // Legacy mirror: the stock pad throttle axis carries gas minus brake.
    throttle: round3(gas - brake),
    lookX: 0,
    lookY: 0,
    gas,
    brake,
    horn: message.horn === true,
    key: isTaxiAnswerKey(message.key) ? message.key : null,
    buttons,
    seq: Number.isFinite(message.seq) ? Math.floor(message.seq) : 0,
    t: Number.isFinite(message.t) ? Math.floor(message.t) : 0,
  });
}

/**
 * Parse and validate a taxi pad message. Returns null for malformed input.
 * Never throws. Accepts both taxi messages (v: 2) and stock pad messages
 * (v: 1 from src/pad.ts): a pad sample maps throttle to gas or brake and
 * its Interact button to the horn, so the existing phone pad drives the taxi.
 */
export function decodeTaxiPadMessage(raw: string): TaxiPadMessage | null {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const rec = obj as Record<string, unknown>;
  const num = (field: string): number => (typeof rec[field] === 'number' && Number.isFinite(rec[field]) ? (rec[field] as number) : 0);
  const buttons: Record<string, boolean> = {};
  if (typeof rec.buttons === 'object' && rec.buttons !== null) {
    const raw2 = rec.buttons as Record<string, unknown>;
    for (const id of ['interact', 'jump', 'boost', 'pause'] as const) {
      if (raw2[id] === true) buttons[id] = true;
    }
  }
  const isTaxi = rec.v === 2 || typeof rec.gas === 'number' || typeof rec.brake === 'number' || 'horn' in rec;
  let steer: number;
  let gas: number;
  let brake: number;
  let horn: boolean;
  if (isTaxi) {
    steer = round3(num('steer'));
    gas = round01(num('gas'));
    brake = round01(num('brake'));
    horn = rec.horn === true || buttons.interact === true;
  } else {
    // Stock pad message (src/pad.ts): throttle drives gas or brake and
    // Interact becomes the horn.
    steer = round3(num('steer'));
    const throttle = clampPad(num('throttle'));
    gas = round01(Math.max(0, throttle));
    brake = round01(Math.max(0, -throttle));
    horn = buttons.interact === true;
  }
  const key = isTaxiAnswerKey(rec.key) ? rec.key : null;
  return {
    v: 2,
    steer,
    throttle: round3(gas - brake),
    lookX: round3(num('lookX')),
    lookY: round3(num('lookY')),
    gas,
    brake,
    horn,
    key,
    buttons,
    seq: Number.isFinite(rec.seq) ? Math.floor(num('seq')) : 0,
    t: Number.isFinite(rec.t) ? Math.floor(num('t')) : 0,
  };
}

/** The controls a taxi game must expose so the pad can drive it. */
export interface TaxiInputTarget {
  /** Wheel angle: -1 (left) .. 1 (right). */
  setSteer(value: number): void;
  /** Gas pedal: 0..1. */
  setGas(value: number): void;
  /** Brake pedal: 0..1. */
  setBrake(value: number): void;
  /** Horn held. */
  setHorn(on: boolean): void;
  /** One math keypad event ('0'-'9', '-', 'backspace', 'clear', 'enter'). */
  pressAnswerKey(key: TaxiAnswerKey): void;
}

/** Map a decoded message onto the taxi target. Keypad keys fire once. */
export function applyTaxiPadMessage(target: TaxiInputTarget, message: TaxiPadMessage): void {
  target.setSteer(clampPad(message.steer));
  target.setGas(round01(message.gas));
  target.setBrake(round01(message.brake));
  target.setHorn(message.horn === true);
  if (message.key) target.pressAnswerKey(message.key);
}

/** Release every taxi control (used on disconnect). */
export function neutralizeTaxiTarget(target: TaxiInputTarget): void {
  target.setSteer(0);
  target.setGas(0);
  target.setBrake(0);
  target.setHorn(false);
}

/** Encode a host->phone notice frame. */
export function encodeTaxiNotice(notice: TaxiNotice): string {
  if (notice.kind === 'question') {
    return JSON.stringify({ v: 2, kind: 'question', prompt: String(notice.prompt).slice(0, 64) });
  }
  return JSON.stringify({ v: 2, kind: 'feedback', ok: notice.ok === true });
}

/** Parse a host->phone notice frame. Never throws; null when malformed. */
export function decodeTaxiNotice(raw: string): TaxiNotice | null {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const rec = obj as Record<string, unknown>;
  if (rec.kind === 'question' && typeof rec.prompt === 'string') {
    return { kind: 'question', prompt: rec.prompt.slice(0, 64) };
  }
  if (rec.kind === 'feedback') return { kind: 'feedback', ok: rec.ok === true };
  return null;
}

/** Phone URL for a room code: the standalone taxi pad page. */
export function taxiPadUrlForCode(code: string, origin?: string): string {
  const clean = normalizeRoomCode(code);
  const base = (origin ?? '').replace(/\/+$/, '');
  return `${base}/taxi-pad.html?pad=${clean}`;
}

/** Render the typed answer for the small display: '_' marks the next digit. */
export function formatAnswerDisplay(typed: string): string {
  return formatAnswerForHud(typed);
}

/* ------------------------------------------------------------------ */
/* Small DOM and signaling helpers (mirror the private ones in ../pad) */
/* ------------------------------------------------------------------ */

function makeEl<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function waitForIce(pc: RTCPeerConnection, timeoutMs = 5000): Promise<void> {
  return new Promise<void>((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let timer = 0;
    const cleanup = (): void => {
      window.clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', onChange);
    };
    const onChange = (): void => {
      if (pc.iceGatheringState === 'complete') {
        cleanup();
        resolve();
      }
    };
    timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  return Promise.resolve(false);
}

/** Compact QR frame carousel built on the pad's QR frame encoder. */
interface TaxiFrameViewer {
  show(signal: string): void;
  hide(): void;
  dispose(): void;
}

function createTaxiFrameViewer(panel: HTMLElement, code: string): TaxiFrameViewer {
  const image = panel.querySelector<HTMLElement>('.taxi-signal-qr-image')!;
  const progress = panel.querySelector<HTMLElement>('.taxi-signal-qr-progress')!;
  const prevBtn = panel.querySelector<HTMLButtonElement>('.taxi-signal-qr-prev')!;
  const nextBtn = panel.querySelector<HTMLButtonElement>('.taxi-signal-qr-next')!;
  const playBtn = panel.querySelector<HTMLButtonElement>('.taxi-signal-qr-play')!;
  let frames: string[] = [];
  let index = 0;
  let playing = false;
  let timer = 0;

  const render = (): void => {
    if (!frames.length) return;
    const frame = frames[index];
    try {
      image.innerHTML = qrSvg(frame, 5, 2);
    } catch {
      image.textContent = 'QR unavailable';
    }
    progress.textContent = `Frame ${index + 1} of ${frames.length}${playing ? ' (playing)' : ''}`;
  };
  const stopTimer = (): void => {
    if (timer) window.clearInterval(timer);
    timer = 0;
    playing = false;
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.textContent = 'Play';
  };
  prevBtn.addEventListener('click', () => {
    if (!frames.length) return;
    index = (index - 1 + frames.length) % frames.length;
    render();
  });
  nextBtn.addEventListener('click', () => {
    if (!frames.length) return;
    index = (index + 1) % frames.length;
    render();
  });
  playBtn.addEventListener('click', () => {
    if (playing) {
      stopTimer();
      render();
      return;
    }
    if (!frames.length) return;
    playing = true;
    playBtn.setAttribute('aria-pressed', 'true');
    playBtn.textContent = 'Pause';
    timer = window.setInterval(() => {
      index = (index + 1) % frames.length;
      render();
    }, 320);
    render();
  });
  return {
    show(signal: string): void {
      stopTimer();
      try {
        frames = encodeSignalQrFrames(signal, code);
      } catch {
        frames = [];
      }
      index = 0;
      panel.hidden = frames.length === 0;
      render();
      if (frames.length) {
        // Confirm the frames reassemble into a complete signal up front.
        const collector = createSignalQrCollector(code);
        let done: PadQrCollection | null = null;
        for (const f of frames) done = collector.add(f) ?? done;
        if (done && done.complete) progress.textContent = `Ready: ${frames.length} frames — scan them in order`;
      }
    },
    hide(): void {
      stopTimer();
      frames = [];
      panel.hidden = true;
    },
    dispose(): void {
      stopTimer();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Phone side: the taxi dashboard (wheel, gas, brake, horn, keypad)    */
/* ------------------------------------------------------------------ */

export interface TaxiPadPhoneOptions {
  mount?: HTMLElement;
  code?: string;
}

export interface TaxiPadPhone {
  code: string;
  element: HTMLElement;
  dispose(): void;
}

const KEYPAD_ROWS: readonly (readonly TaxiAnswerKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['-', '0', 'backspace'],
  ['clear', 'enter'],
];

const KEYPAD_LABELS: Record<TaxiAnswerKey, string> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '-': '−',
  backspace: '⌫',
  clear: 'Clear',
  enter: 'OK',
};

/**
 * Build the taxi phone dashboard. Open with ?pad=CODE (or pass a code).
 * The wheel steers, the pedals drive, the horn honks, and the math keypad
 * types fare answers that stream to the PC. The phone keeps a local mirror
 * of the typed answer so the display updates instantly, even offline.
 */
export function createTaxiPadPhone(options: TaxiPadPhoneOptions = {}): TaxiPadPhone {
  if (typeof document === 'undefined') {
    throw new Error('Taxi pad phone needs a browser document.');
  }
  const mount = options.mount ?? document.body;
  const fromUrl = typeof location !== 'undefined' ? parsePadCode(location.search) : null;
  let code = options.code ? normalizeRoomCode(options.code) : (fromUrl ?? '');
  if (code && !isValidRoomCode(code)) code = '';

  const root = makeEl('section', 'taxi-phone');
  root.setAttribute('aria-label', 'Taxi phone pad');
  root.dataset.state = code ? 'waiting' : 'disconnected';
  root.innerHTML =
    '<div class="taxi-phone-top">' +
    '<span class="taxi-phone-code"></span>' +
    '<span class="taxi-phone-status"><span class="taxi-dot" aria-hidden="true"></span><span class="taxi-phone-status-text">Waiting for PC</span></span>' +
    '<button type="button" class="taxi-phone-disconnect">Disconnect</button>' +
    '</div>' +
    '<div class="taxi-phone-question" aria-live="polite">Fare question appears here</div>' +
    '<div class="taxi-phone-answer-row">' +
    '<span class="taxi-phone-answer" aria-live="polite" aria-label="Typed answer">_</span>' +
    '<span class="taxi-phone-feedback"></span>' +
    '</div>' +
    '<div class="taxi-phone-drive">' +
    '<div class="taxi-wheel" aria-label="Steering wheel. Drag left and right to steer."><div class="taxi-wheel-hub"></div></div>' +
    '<div class="taxi-pedals">' +
    '<button type="button" class="taxi-pedal taxi-gas" aria-label="Gas pedal, hold to accelerate">GAS</button>' +
    '<button type="button" class="taxi-pedal taxi-brake" aria-label="Brake pedal, hold to slow down">BRAKE</button>' +
    '</div>' +
    '<button type="button" class="taxi-horn" aria-pressed="false" aria-label="Horn, hold to honk">HORN</button>' +
    '</div>' +
    '<div class="taxi-keypad" aria-label="Math answer keypad"></div>' +
    '<p class="taxi-phone-hint">Wheel steers. Hold GAS and BRAKE to drive. Type the fare answer on the keypad, then press OK. The PC keeps showing the road.</p>' +
    '<div class="taxi-phone-signaling">' +
    '<label>Offer from PC (paste or scan)<textarea class="taxi-phone-offer" rows="2" aria-label="Offer from PC"></textarea></label>' +
    '<div class="taxi-row"><button type="button" class="taxi-phone-create-answer">Create answer</button>' +
    '<button type="button" class="taxi-phone-copy-answer">Copy answer</button>' +
    '<button type="button" class="taxi-phone-show-answer-qr">Show answer QR</button></div>' +
    '<label>Answer (copy to PC)<textarea class="taxi-phone-answer-box" readonly rows="2" aria-label="Answer to send to PC"></textarea></label>' +
    '<div class="taxi-signal-qr" hidden><div class="taxi-signal-qr-image"></div>' +
    '<p class="taxi-signal-qr-progress" aria-live="polite"></p><div class="taxi-row">' +
    '<button type="button" class="taxi-signal-qr-prev">Previous</button><button type="button" class="taxi-signal-qr-play" aria-pressed="false">Play</button>' +
    '<button type="button" class="taxi-signal-qr-next">Next</button></div></div>' +
    '<p class="taxi-phone-error" role="alert"></p>' +
    '</div>';

  const codeEl = root.querySelector<HTMLElement>('.taxi-phone-code')!;
  const statusText = root.querySelector<HTMLElement>('.taxi-phone-status-text')!;
  const errorEl = root.querySelector<HTMLElement>('.taxi-phone-error')!;
  const questionEl = root.querySelector<HTMLElement>('.taxi-phone-question')!;
  const answerEl = root.querySelector<HTMLElement>('.taxi-phone-answer')!;
  const feedbackEl = root.querySelector<HTMLElement>('.taxi-phone-feedback')!;
  const offerBox = root.querySelector<HTMLTextAreaElement>('.taxi-phone-offer')!;
  const answerBox = root.querySelector<HTMLTextAreaElement>('.taxi-phone-answer-box')!;
  const wheelEl = root.querySelector<HTMLElement>('.taxi-wheel')!;
  const gasBtn = root.querySelector<HTMLButtonElement>('.taxi-gas')!;
  const brakeBtn = root.querySelector<HTMLButtonElement>('.taxi-brake')!;
  const hornBtn = root.querySelector<HTMLButtonElement>('.taxi-horn')!;
  const keypadEl = root.querySelector<HTMLElement>('.taxi-keypad')!;

  codeEl.textContent = code ? `Room ${code}` : 'No room code';

  // Keypad buttons.
  for (const row of KEYPAD_ROWS) {
    const rowEl = makeEl('div', 'taxi-keypad-row');
    for (const key of row) {
      const btn = makeEl('button', 'taxi-key', KEYPAD_LABELS[key]);
      btn.type = 'button';
      btn.dataset.key = key;
      btn.setAttribute('aria-label', key === 'backspace' ? 'Backspace' : key === 'clear' ? 'Clear answer' : key === 'enter' ? 'Submit answer' : key);
      rowEl.append(btn);
    }
    keypadEl.append(rowEl);
  }

  // Local mirror of the typed answer (display only; the PC judges).
  const mirror = { typed: '' };
  const refreshAnswer = (): void => {
    answerEl.textContent = formatAnswerDisplay(mirror.typed);
  };
  const flashFeedback = (ok: boolean): void => {
    feedbackEl.textContent = ok ? 'Correct!' : 'Try again';
    feedbackEl.dataset.ok = ok ? 'true' : 'false';
  };

  let disposed = false;
  let pc: RTCPeerConnection | null = null;
  let channel: RTCDataChannel | null = null;
  let seq = 0;
  let busTaxi: BroadcastChannel | null = null;
  let busPad: BroadcastChannel | null = null;

  const steer = { value: 0 };
  const pedals = { gas: 0, brake: 0 };
  const horn = { held: false };

  const currentMessage = (): TaxiPadMessage => ({
    v: 2,
    steer: clampPad(steer.value),
    throttle: round3(pedals.gas - pedals.brake),
    lookX: 0,
    lookY: 0,
    gas: round01(pedals.gas),
    brake: round01(pedals.brake),
    horn: horn.held,
    key: null,
    buttons: {
      ...(pedals.gas > 0 ? { boost: true as const } : {}),
      ...(pedals.brake > 0 ? { jump: true as const } : {}),
      ...(horn.held ? { interact: true as const } : {}),
    },
    seq,
    t: Date.now(),
  });

  const sendNow = (key: TaxiAnswerKey | null = null): void => {
    if (!channel || channel.readyState !== 'open') return;
    seq++;
    const message = currentMessage();
    if (key) message.key = key;
    try {
      channel.send(encodeTaxiPadMessage(message));
    } catch {
      /* channel closed mid-send; next tick retries */
    }
  };

  // 20 Hz keepalive so held pedals survive dropped packets, plus instant
  // sends on every wheel, pedal, horn and keypad change.
  const sendTimer = window.setInterval(() => sendNow(), 50);

  const setStatus = (state: 'waiting' | 'connected' | 'disconnected', text: string): void => {
    root.dataset.state = state;
    statusText.textContent = text;
  };
  const setError = (text: string): void => {
    errorEl.textContent = text;
  };

  const answerQr = createTaxiFrameViewer(root.querySelector<HTMLElement>('.taxi-signal-qr')!, code);

  const closeConnection = (): void => {
    answerQr.hide();
    const closingChannel = channel;
    channel = null;
    if (closingChannel) {
      closingChannel.onclose = null;
      try { closingChannel.close(); } catch { /* already closed */ }
    }
    const closingPeer = pc;
    pc = null;
    if (closingPeer) {
      closingPeer.onconnectionstatechange = null;
      try { closingPeer.close(); } catch { /* already closed */ }
    }
    steer.value = 0;
    pedals.gas = 0;
    pedals.brake = 0;
    horn.held = false;
  };

  const ensurePeer = (): RTCPeerConnection | null => {
    if (pc) return pc;
    if (typeof RTCPeerConnection === 'undefined') {
      setError('WebRTC is not available in this browser. Manual pairing needs WebRTC.');
      return null;
    }
    pc = new RTCPeerConnection({ iceServers: PAD_ICE_SERVERS });
    const activePeer = pc;
    activePeer.ondatachannel = (event: RTCDataChannelEvent): void => {
      const activeChannel = event.channel;
      channel = activeChannel;
      activeChannel.onopen = (): void => {
        setStatus('connected', 'Connected to PC');
        setError('');
        sendNow();
      };
      activeChannel.onclose = (): void => {
        if (channel !== activeChannel) return;
        channel = null;
        const closingPeer = pc;
        pc = null;
        if (closingPeer) {
          closingPeer.onconnectionstatechange = null;
          try { closingPeer.close(); } catch { /* already closed */ }
        }
        if (!disposed) setStatus('disconnected', 'Disconnected from PC');
      };
      activeChannel.onmessage = (event: MessageEvent): void => {
        const notice = decodeTaxiNotice(String(event.data));
        if (!notice) return;
        if (notice.kind === 'question') {
          questionEl.textContent = notice.prompt ? `Fare asks: ${notice.prompt}` : 'Fare question appears here';
        } else {
          flashFeedback(notice.ok);
        }
      };
    };
    activePeer.onconnectionstatechange = (): void => {
      if (pc !== activePeer) return;
      if (activePeer.connectionState === 'failed') {
        setStatus('disconnected', 'Connection failed');
        setError('Connection failed. Create a new answer and try again.');
      }
    };
    return activePeer;
  };

  const createAnswer = async (): Promise<void> => {
    setError('');
    if (!code || !isValidRoomCode(code)) {
      setError('Missing room code. Open the link from the PC QR code.');
      return;
    }
    const peer = ensurePeer();
    if (!peer) return;
    const signal = decodeSignal(offerBox.value);
    if (!signal || signal.type !== 'offer') {
      setError('That offer does not look right. Paste the full offer from the PC.');
      return;
    }
    if (signal.code !== code) {
      setError('That offer is for a different room code. Check the code on the PC.');
      return;
    }
    try {
      await peer.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      await waitForIce(peer);
      const local = peer.localDescription;
      if (!local) {
        setError('Could not create an answer. Try again.');
        return;
      }
      const encoded = encodeSignal({ type: 'answer', sdp: local.sdp, code });
      answerBox.value = encoded;
      answerQr.show(encoded);
      setStatus('waiting', 'Answer ready — copy or show its QR to the PC');
      for (const bus of [busTaxi, busPad]) {
        try { bus?.postMessage({ kind: 'answer', signal: encoded }); } catch { /* no-op */ }
      }
    } catch {
      setError('Could not create an answer. Try again.');
    }
  };

  // Same-device pairing: the taxi page listens on its own channel and on the
  // stock pad channel, so a pad.html tab can answer offers too.
  if (code && typeof BroadcastChannel !== 'undefined') {
    const onOffer = (event: MessageEvent): void => {
      const data = event.data as { kind?: string; signal?: string } | null;
      if (!data || typeof data.signal !== 'string' || data.kind !== 'offer') return;
      offerBox.value = data.signal;
      void createAnswer();
    };
    try {
      busTaxi = new BroadcastChannel(`dotd-taxi-pad-${code}`);
      busTaxi.onmessage = onOffer;
      busPad = new BroadcastChannel(`dotd-pad-${code}`);
      busPad.onmessage = onOffer;
    } catch {
      busTaxi = null;
      busPad = null;
    }
  }

  // Steering wheel (self-centring): drag left or right to steer.
  let wheelPointer: number | null = null;
  const updateWheel = (clientX: number): void => {
    const rect = wheelEl.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    steer.value = stickToInput(dx, 0, Math.max(24, rect.width / 2)).steer;
    wheelEl.style.transform = `rotate(${steer.value * 130}deg)`;
    sendNow();
  };
  const resetWheel = (): void => {
    steer.value = 0;
    wheelEl.style.transform = 'rotate(0deg)';
    sendNow();
  };
  wheelEl.addEventListener('pointerdown', (e: PointerEvent) => {
    wheelPointer = e.pointerId;
    wheelEl.setPointerCapture(e.pointerId);
    updateWheel(e.clientX);
    e.preventDefault();
  });
  wheelEl.addEventListener('pointermove', (e: PointerEvent) => {
    if (wheelPointer !== e.pointerId) return;
    updateWheel(e.clientX);
    e.preventDefault();
  });
  const releaseWheel = (e: PointerEvent): void => {
    if (wheelPointer !== e.pointerId) return;
    wheelPointer = null;
    resetWheel();
  };
  wheelEl.addEventListener('pointerup', releaseWheel);
  wheelEl.addEventListener('pointercancel', releaseWheel);

  // Pedals and horn (hold to press, multi-touch safe).
  const holdControl = (
    el: HTMLElement,
    onDown: () => void,
    onUp: () => void,
  ): void => {
    const heldPointers = new Set<number>();
    el.addEventListener('pointerdown', (e: PointerEvent) => {
      heldPointers.add(e.pointerId);
      el.setPointerCapture(e.pointerId);
      onDown();
      e.preventDefault();
    });
    const release = (e: PointerEvent): void => {
      if (!heldPointers.delete(e.pointerId)) return;
      if (heldPointers.size === 0) onUp();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  };
  holdControl(gasBtn,
    () => { pedals.gas = 1; gasBtn.classList.add('held'); sendNow(); },
    () => { pedals.gas = 0; gasBtn.classList.remove('held'); sendNow(); });
  holdControl(brakeBtn,
    () => { pedals.brake = 1; brakeBtn.classList.add('held'); sendNow(); },
    () => { pedals.brake = 0; brakeBtn.classList.remove('held'); sendNow(); });
  holdControl(hornBtn,
    () => { horn.held = true; hornBtn.setAttribute('aria-pressed', 'true'); hornBtn.classList.add('held'); sendNow(); },
    () => { horn.held = false; hornBtn.setAttribute('aria-pressed', 'false'); hornBtn.classList.remove('held'); sendNow(); });

  // Math answer keypad: local mirror updates instantly, key streams to the PC.
  keypadEl.addEventListener('click', (e: Event) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-key]');
    if (!btn || !keypadEl.contains(btn)) return;
    const key = btn.dataset.key;
    if (!isTaxiAnswerKey(key)) return;
    const result = applyAnswerKey(mirror.typed, key);
    mirror.typed = result.typed;
    refreshAnswer();
    feedbackEl.textContent = '';
    sendNow(key);
  });

  root.querySelector<HTMLButtonElement>('.taxi-phone-create-answer')!.addEventListener('click', () => void createAnswer());
  root.querySelector<HTMLButtonElement>('.taxi-phone-show-answer-qr')!.addEventListener('click', () => {
    if (!answerBox.value) {
      setError('Create an answer first.');
      return;
    }
    answerQr.show(answerBox.value);
    setError('');
  });
  root.querySelector<HTMLButtonElement>('.taxi-phone-copy-answer')!.addEventListener('click', () => {
    if (!answerBox.value) {
      setError('Create an answer first.');
      return;
    }
    void copyText(answerBox.value).then((ok) => setError(ok ? '' : 'Copy failed. Select the answer text to copy it.'));
  });
  root.querySelector<HTMLButtonElement>('.taxi-phone-disconnect')!.addEventListener('click', () => {
    closeConnection();
    setStatus('disconnected', 'Disconnected');
  });

  mount.append(root);
  refreshAnswer();

  return {
    code,
    element: root,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      window.clearInterval(sendTimer);
      closeConnection();
      answerQr.dispose();
      for (const bus of [busTaxi, busPad]) {
        try { bus?.close(); } catch { /* already closed */ }
      }
      busTaxi = null;
      busPad = null;
      root.remove();
    },
  };
}

/* ------------------------------------------------------------------ */
/* PC side: QR pairing panel and THE ONE HOOK for the integrator       */
/* ------------------------------------------------------------------ */

export interface TaxiPadHostOptions {
  mount?: HTMLElement;
  code?: string;
  /** Polled at 2 Hz; when the prompt changes the phone shows the new fare. */
  getQuestion?: () => string | null;
  /** Called for every decoded message (telemetry, tests). */
  onInput?: (message: TaxiPadMessage) => void;
}

export interface TaxiPadHandle {
  code: string;
  url: string;
  element: HTMLElement;
  isConnected(): boolean;
  getInput(): TaxiPadMessage;
  /** Flash feedback on the phone after a submitted answer. */
  pushFeedback(ok: boolean): void;
  dispose(): void;
}

/**
 * THE ONE HOOK for the integrator. Mounts the taxi pad host panel and
 * streams wheel, gas, brake, horn and keypad events into the taxi game.
 * Keyboard input stays default and untouched — this only adds the phone.
 *
 *   const pad = attachTaxiPad(taxiGame, { mount: panel, getQuestion: () => taxiGame.prompt() });
 */
export function attachTaxiPad(target: TaxiInputTarget | null, options: TaxiPadHostOptions = {}): TaxiPadHandle {
  if (typeof document === 'undefined') {
    throw new Error('Taxi pad host needs a browser document.');
  }
  const mount = options.mount ?? document.body;
  const code = options.code ? normalizeRoomCode(options.code) : generateRoomCode();
  if (!isValidRoomCode(code)) {
    throw new Error('Taxi pad host needs a valid 6-character room code.');
  }
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const url = taxiPadUrlForCode(code, origin);

  const root = makeEl('section', 'taxi-pad-host');
  root.setAttribute('aria-label', 'Taxi phone pad pairing');
  root.dataset.state = 'waiting';
  root.innerHTML =
    '<div class="taxi-pad-host-head"><h2>Taxi phone pad</h2>' +
    '<button type="button" class="taxi-pad-host-toggle" aria-expanded="true" aria-label="Collapse taxi pad panel">-</button></div>' +
    '<div class="taxi-pad-host-body">' +
    '<div class="taxi-pad-qr"><div class="taxi-pad-qr-slot"></div><div class="taxi-pad-code"></div><div class="taxi-pad-url"></div></div>' +
    '<p class="taxi-pad-status"><span class="taxi-dot" aria-hidden="true"></span><span class="taxi-pad-status-text">Waiting for phone</span></p>' +
    '<div class="taxi-row"><button type="button" class="taxi-pad-copy-url">Copy link</button>' +
    '<button type="button" class="taxi-pad-disconnect">Disconnect</button></div>' +
    '<details class="taxi-pad-manual"><summary>Manual pairing (QR or copy/paste)</summary>' +
    '<label>Offer (copy or show to phone)<textarea class="taxi-pad-offer" readonly rows="3" aria-label="Offer to send to phone"></textarea></label>' +
    '<div class="taxi-row"><button type="button" class="taxi-pad-create-offer">Create offer</button>' +
    '<button type="button" class="taxi-pad-show-offer-qr">Show offer QR</button></div>' +
    '<div class="taxi-signal-qr" hidden><div class="taxi-signal-qr-image"></div>' +
    '<p class="taxi-signal-qr-progress" aria-live="polite"></p><div class="taxi-row">' +
    '<button type="button" class="taxi-signal-qr-prev">Previous</button><button type="button" class="taxi-signal-qr-play" aria-pressed="false">Play</button>' +
    '<button type="button" class="taxi-signal-qr-next">Next</button></div></div>' +
    '<label>Answer (paste from phone)<textarea class="taxi-pad-answer" rows="3" aria-label="Answer from phone"></textarea></label>' +
    '<div class="taxi-row"><button type="button" class="taxi-pad-use-answer">Use answer</button></div>' +
    '</details>' +
    '<p class="taxi-pad-hint">Scan the QR with the phone to steer, accelerate, brake, honk and type maths answers while the PC shows the road. The stock pad page works too. Keyboard stays default.</p>' +
    '<p class="taxi-pad-error" role="alert"></p>' +
    '</div>';

  const qrSlot = root.querySelector<HTMLElement>('.taxi-pad-qr-slot')!;
  const codeEl = root.querySelector<HTMLElement>('.taxi-pad-code')!;
  const urlEl = root.querySelector<HTMLElement>('.taxi-pad-url')!;
  const statusText = root.querySelector<HTMLElement>('.taxi-pad-status-text')!;
  const errorEl = root.querySelector<HTMLElement>('.taxi-pad-error')!;
  const offerBox = root.querySelector<HTMLTextAreaElement>('.taxi-pad-offer')!;
  const answerBox = root.querySelector<HTMLTextAreaElement>('.taxi-pad-answer')!;
  const toggleBtn = root.querySelector<HTMLButtonElement>('.taxi-pad-host-toggle')!;

  codeEl.textContent = code;
  urlEl.textContent = url;
  try {
    qrSlot.innerHTML = qrSvg(url);
  } catch {
    qrSlot.textContent = 'QR unavailable';
  }

  let disposed = false;
  let pc: RTCPeerConnection | null = null;
  let channel: RTCDataChannel | null = null;
  let latest: TaxiPadMessage = emptyTaxiPadMessage();
  let lastSeq = -1;
  let busTaxi: BroadcastChannel | null = null;
  let busPad: BroadcastChannel | null = null;
  let questionTimer = 0;
  let pushedQuestion = '\u0000';

  const setStatus = (state: 'waiting' | 'connected' | 'disconnected', text: string): void => {
    root.dataset.state = state;
    statusText.textContent = text;
  };
  const setError = (text: string): void => {
    errorEl.textContent = text;
  };
  const offerQr = createTaxiFrameViewer(root.querySelector<HTMLElement>('.taxi-signal-qr')!, code);

  const sendNotice = (notice: TaxiNotice): void => {
    if (!channel || channel.readyState !== 'open') return;
    try {
      channel.send(encodeTaxiNotice(notice));
    } catch {
      /* channel closed mid-send */
    }
  };

  const handleInput = (input: TaxiPadMessage): void => {
    if (input.seq <= lastSeq && lastSeq >= 0) return; // drop stale packets
    lastSeq = input.seq;
    latest = input;
    if (target) applyTaxiPadMessage(target, input);
    if (options.onInput) options.onInput(input);
  };

  const neutralizeInput = (): void => {
    latest = emptyTaxiPadMessage();
    lastSeq = -1;
    if (target) neutralizeTaxiTarget(target);
    if (options.onInput) options.onInput(latest);
  };

  const closeConnection = (): void => {
    offerQr.hide();
    const closingChannel = channel;
    channel = null;
    if (closingChannel) {
      closingChannel.onclose = null;
      try { closingChannel.close(); } catch { /* already closed */ }
    }
    const closingPeer = pc;
    pc = null;
    if (closingPeer) {
      closingPeer.onconnectionstatechange = null;
      try { closingPeer.close(); } catch { /* already closed */ }
    }
    neutralizeInput();
  };

  const ensurePeer = (): RTCPeerConnection | null => {
    if (pc) return pc;
    if (typeof RTCPeerConnection === 'undefined') {
      setError('WebRTC is not available in this browser. Manual pairing needs WebRTC.');
      return null;
    }
    pc = new RTCPeerConnection({ iceServers: PAD_ICE_SERVERS });
    const activePeer = pc;
    const activeChannel = activePeer.createDataChannel('taxi-pad', { ordered: true });
    channel = activeChannel;
    activeChannel.onopen = (): void => {
      setStatus('connected', 'Phone connected');
      setError('');
      pushedQuestion = '\u0000'; // push the current fare right away
    };
    activeChannel.onclose = (): void => {
      if (channel !== activeChannel) return;
      channel = null;
      const closingPeer = pc;
      pc = null;
      if (closingPeer) {
        closingPeer.onconnectionstatechange = null;
        try { closingPeer.close(); } catch { /* already closed */ }
      }
      neutralizeInput();
      if (!disposed) setStatus('disconnected', 'Phone disconnected');
    };
    activeChannel.onmessage = (event: MessageEvent): void => {
      const input = decodeTaxiPadMessage(String(event.data));
      if (input) handleInput(input);
    };
    activePeer.onconnectionstatechange = (): void => {
      if (pc !== activePeer) return;
      if (activePeer.connectionState === 'failed' || activePeer.connectionState === 'disconnected') {
        neutralizeInput();
        setStatus('disconnected', activePeer.connectionState === 'failed' ? 'Connection failed' : 'Connection interrupted');
        if (activePeer.connectionState === 'failed') setError('Connection failed. Try creating a new offer.');
      }
    };
    return activePeer;
  };

  const createOffer = async (): Promise<void> => {
    setError('');
    if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed' || !channel || channel.readyState === 'closed')) {
      closeConnection();
    }
    const peer = ensurePeer();
    if (!peer) return;
    try {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await waitForIce(peer);
      const local = peer.localDescription;
      if (!local) {
        setError('Could not create an offer. Try again.');
        return;
      }
      const encoded = encodeSignal({ type: 'offer', sdp: local.sdp, code });
      offerBox.value = encoded;
      offerQr.show(encoded);
      setStatus('waiting', 'Offer ready — scan its QR sequence or copy it to the phone');
      for (const bus of [busTaxi, busPad]) {
        try { bus?.postMessage({ kind: 'offer', signal: encoded }); } catch { /* no-op */ }
      }
    } catch {
      setError('Could not create an offer. Try again.');
    }
  };

  const useAnswer = async (): Promise<void> => {
    setError('');
    const peer = ensurePeer();
    if (!peer) return;
    const signal: PadSignal | null = decodeSignal(answerBox.value);
    if (!signal || signal.type !== 'answer') {
      setError('That answer does not look right. Paste the full answer from the phone.');
      return;
    }
    if (signal.code !== code) {
      setError('That answer is for a different room code. Check the code on the phone.');
      return;
    }
    try {
      await peer.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
      setStatus('waiting', 'Answer accepted — waiting for phone');
    } catch {
      setError('Could not use that answer. Create a new offer and try again.');
    }
  };

  // Same-device pairing: answers arrive on the taxi channel and on the stock
  // pad channel (a pad.html tab answers offers on its own channel).
  if (typeof BroadcastChannel !== 'undefined') {
    const onAnswer = (event: MessageEvent): void => {
      const data = event.data as { kind?: string; signal?: string } | null;
      if (!data || typeof data.signal !== 'string' || data.kind !== 'answer') return;
      answerBox.value = data.signal;
      void useAnswer();
    };
    try {
      busTaxi = new BroadcastChannel(`dotd-taxi-pad-${code}`);
      busTaxi.onmessage = onAnswer;
      busPad = new BroadcastChannel(`dotd-pad-${code}`);
      busPad.onmessage = onAnswer;
    } catch {
      busTaxi = null;
      busPad = null;
    }
  }

  // Keep the phone's fare strip in sync with the game question.
  if (options.getQuestion) {
    questionTimer = window.setInterval(() => {
      if (!options.getQuestion) return;
      const prompt = options.getQuestion() ?? '';
      if (prompt !== pushedQuestion) {
        pushedQuestion = prompt;
        sendNotice({ kind: 'question', prompt });
      }
    }, 500);
  }

  toggleBtn.addEventListener('click', () => {
    const collapsed = root.dataset.collapsed === 'true';
    root.dataset.collapsed = collapsed ? 'false' : 'true';
    toggleBtn.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
    toggleBtn.textContent = collapsed ? '-' : '+';
  });
  root.querySelector<HTMLButtonElement>('.taxi-pad-create-offer')!.addEventListener('click', () => void createOffer());
  root.querySelector<HTMLButtonElement>('.taxi-pad-use-answer')!.addEventListener('click', () => void useAnswer());
  root.querySelector<HTMLButtonElement>('.taxi-pad-show-offer-qr')!.addEventListener('click', () => {
    if (!offerBox.value) {
      setError('Create an offer first.');
      return;
    }
    offerQr.show(offerBox.value);
    setError('');
  });
  root.querySelector<HTMLButtonElement>('.taxi-pad-copy-url')!.addEventListener('click', () => {
    void copyText(url).then((ok) => setError(ok ? '' : 'Copy failed. Select the link text to copy it.'));
  });
  root.querySelector<HTMLButtonElement>('.taxi-pad-disconnect')!.addEventListener('click', () => {
    closeConnection();
    offerBox.value = '';
    answerBox.value = '';
    setStatus('disconnected', 'Disconnected');
  });

  mount.append(root);

  return {
    code,
    url,
    element: root,
    isConnected: (): boolean => channel !== null && channel.readyState === 'open',
    getInput: (): TaxiPadMessage => ({ ...latest, buttons: { ...latest.buttons } }),
    pushFeedback: (ok: boolean): void => {
      sendNotice({ kind: 'feedback', ok });
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (questionTimer) window.clearInterval(questionTimer);
      questionTimer = 0;
      closeConnection();
      offerQr.dispose();
      for (const bus of [busTaxi, busPad]) {
        try { bus?.close(); } catch { /* already closed */ }
      }
      busTaxi = null;
      busPad = null;
      root.remove();
    },
  };
}

/**
 * Auto-init for taxi-pad.html: the taxi dashboard on a phone when ?pad=CODE
 * is present, the pairing panel otherwise (handy for same-device testing).
 */
export function autoInitTaxiPad(): TaxiPadPhone | TaxiPadHandle | null {
  if (typeof document === 'undefined') return null;
  const code = typeof location !== 'undefined' ? parsePadCode(location.search) : null;
  if (code) return createTaxiPadPhone({ code });
  return attachTaxiPad(null);
}
