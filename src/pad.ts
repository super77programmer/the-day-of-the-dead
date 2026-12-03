/**
 * PHONEPAD — phone remote control for The Day of the Dead.
 *
 * The PC page shows a QR code plus a 6-character room code. The phone opens
 * the pad page with ?pad=CODE and sends steer, throttle, look and buttons
 * over a WebRTC data channel (free STUN only, no paid service, no TURN).
 * A manual offer/answer QR exchange (with copy/paste fallback) is included
 * for networks where automatic signaling is unavailable. Same-device tabs
 * also connect automatically through BroadcastChannel.
 *
 * Controls on the phone (landscape):
 * - Walk: multitouch movement stick, swipe-to-look area, Interact, Journal, Sprint.
 * - Rally: proportional three-spoke steering wheel, Brake, Gas, Handbrake.
 * - Optional DeviceOrientation steering, Calibrate, vibration, and synced Pause.
 *
 * Keyboard stays default. This module never adds or removes keyboard
 * listeners and never touches the entry flow in main.ts. The pad merges
 * with existing touch input through exactly one hook:
 *
 *   import { attachPadHost } from the pad module;
 *   const pad = attachPadHost(world, { onButton: (id, pressed) => { ... } });
 *
 * attachPadHost wraps world.setTouch so on-screen touch buttons and pad
 * input are summed (clamped) before reaching the world. WASD and arrow
 * keys are handled inside the world runtime and are added on top, so they
 * keep working unchanged alongside the pad.
 *
 * Phone side (standalone page, no main.ts edit needed):
 *   import { autoInitPad } from the pad module;
 *   autoInitPad();
 * autoInitPad mounts the phone remote when ?pad=CODE is present, and the
 * host panel on pad.html when no code is present. The world runtime lazily
 * mounts its host through attachPadHost on desktop; other pages may call it
 * explicitly when they have a World instance.
 *
 * Performance notes: the QR is rendered once, pad messages are small JSON
 * sent at 20 Hz plus immediately on button changes, DOM nodes are reused,
 * and no per-frame allocations happen in the send path beyond one object.
 */
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './pad.css';

/* ------------------------------------------------------------------ */
/* Room code and pad URL                                               */
/* ------------------------------------------------------------------ */

/** Room codes are 6 characters from an unambiguous alphabet (no I, L, O, 0, 1). */
export const ROOM_CODE_LENGTH = 6;
export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Generate a random 6-character room code. Uses crypto randomness when available. */
export function generateRoomCode(): string {
  const alphabet = ROOM_ALPHABET;
  const out: string[] = [];
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint8Array(ROOM_CODE_LENGTH * 2);
    cryptoObj.getRandomValues(buf);
    let i = 0;
    while (out.length < ROOM_CODE_LENGTH && i < buf.length) {
      const v = buf[i++] % alphabet.length;
      out.push(alphabet[v]);
    }
    while (out.length < ROOM_CODE_LENGTH) {
      out.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
    }
    return out.join('');
  }
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
  }
  return out.join('');
}

/** Uppercase the input and keep only room-code characters (max 6). */
export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[ILO01]/g, '').slice(0, ROOM_CODE_LENGTH);
}

/** True when the value is exactly a valid 6-character room code. */
export function isValidRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (const ch of code) {
    if (!ROOM_ALPHABET.includes(ch)) return false;
  }
  return true;
}

/**
 * Build the phone URL for a room code. Defaults to the standalone pad page
 * so the QR works without any main.ts change. Pass an origin to build an
 * absolute URL (the host panel does this from location.origin).
 */
export function padUrlForCode(code: string, origin?: string): string {
  const clean = normalizeRoomCode(code);
  const base = (origin ?? '').replace(/\/+$/, '');
  return `${base}/pad.html?pad=${clean}`;
}

/** Read and validate the ?pad=CODE parameter from a query string or params object. */
export function parsePadCode(search: string | URLSearchParams): string | null {
  let params: URLSearchParams;
  if (typeof search === 'string') {
    const q = search.includes('?') ? search.slice(search.indexOf('?') + 1) : search;
    params = new URLSearchParams(q);
  } else {
    params = search;
  }
  const raw = params.get('pad');
  if (!raw) return null;
  const code = normalizeRoomCode(raw);
  return isValidRoomCode(code) ? code : null;
}

/* ------------------------------------------------------------------ */
/* WebRTC: free STUN only (no paid service, no TURN credentials)       */
/* ------------------------------------------------------------------ */

/** Free public STUN servers. No TURN, no API keys, no paid service. */
export const PAD_STUN_SERVERS: readonly string[] = [
  'stun:stun.l.google.com:19302',
  'stun:stun1.l.google.com:19302',
  'stun:stun2.l.google.com:19302',
  'stun:stun3.l.google.com:19302',
];

/** ICE server list for RTCPeerConnection (STUN only). */
export const PAD_ICE_SERVERS: RTCIceServer[] = [{ urls: [...PAD_STUN_SERVERS] }];

/* ------------------------------------------------------------------ */
/* Pad input messages                                                  */
/* ------------------------------------------------------------------ */

export type PadMode = 'walk' | 'rally';

export type PadButtonId = 'interact' | 'journal' | 'sprint' | 'brake' | 'gas' | 'handbrake' | 'pause' | 'boost' | 'jump';

export const PAD_BUTTONS: readonly PadButtonId[] = ['interact', 'journal', 'sprint', 'brake', 'gas', 'handbrake', 'pause', 'boost', 'jump'];

export const PAD_BUTTON_LABELS: Record<PadButtonId, string> = {
  interact: 'Interact',
  journal: 'Journal',
  sprint: 'Sprint',
  brake: 'Brake',
  gas: 'Gas',
  handbrake: 'Handbrake',
  pause: 'Pause',
  boost: 'Boost',
  jump: 'Jump',
};

/**
 * One pad input sample.
 * - steer: -1 (left) .. 1 (right)
 * - throttle: -1 (back) .. 1 (forward)
 * - lookX: -1 .. 1 look velocity (right positive)
 * - lookY: -1 .. 1 look velocity (up positive)
 * - buttons: held state per button id
 * - seq: monotonically increasing sequence number (drops stale packets)
 * - t: sender timestamp in milliseconds
 */
export interface PadInput {
  steer: number;
  throttle: number;
  lookX: number;
  lookY: number;
  buttons: Partial<Record<PadButtonId, boolean>>;
  seq: number;
  t: number;
}

/** Clamp a value to the pad range -1..1 (non-finite becomes 0). */
export function clampPad(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  if (value > 1) return 1;
  if (value < -1) return -1;
  return value;
}

/** A neutral pad input (no steering, no throttle, no buttons). */
export function emptyPadInput(seq = 0, t = 0): PadInput {
  return { steer: 0, throttle: 0, lookX: 0, lookY: 0, buttons: {}, seq, t };
}

/** Serialize a pad input to a small JSON message for the data channel. */
export function encodePadMessage(input: PadInput): string {
  const round = (v: number): number => Math.round(clampPad(v) * 1000) / 1000;
  const buttons: Record<string, boolean> = {};
  for (const id of PAD_BUTTONS) {
    if (input.buttons[id]) buttons[id] = true;
  }
  return JSON.stringify({
    kind: 'input',
    v: 1,
    steer: round(input.steer),
    throttle: round(input.throttle),
    lookX: round(input.lookX),
    lookY: round(input.lookY),
    buttons,
    seq: Number.isFinite(input.seq) ? Math.floor(input.seq) : 0,
    t: Number.isFinite(input.t) ? Math.floor(input.t) : 0,
  });
}

/** Parse and validate a pad message. Returns null for anything malformed. Never throws. */
export function decodePadMessage(raw: string): PadInput | null {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const rec = obj as Record<string, unknown>;
  const num = (key: string): number => (typeof rec[key] === 'number' ? clampPad(rec[key] as number) : 0);
  const buttons: Partial<Record<PadButtonId, boolean>> = {};
  if (typeof rec.buttons === 'object' && rec.buttons !== null) {
    const b = rec.buttons as Record<string, unknown>;
    for (const id of PAD_BUTTONS) {
      if (b[id] === true) buttons[id] = true;
    }
  }
  const seq = typeof rec.seq === 'number' && Number.isFinite(rec.seq) ? Math.floor(rec.seq) : 0;
  const t = typeof rec.t === 'number' && Number.isFinite(rec.t) ? Math.floor(rec.t) : 0;
  return {
    steer: num('steer'),
    throttle: num('throttle'),
    lookX: num('lookX'),
    lookY: num('lookY'),
    buttons,
    seq,
    t,
  };
}

/** Touch state as the world runtime already exposes it (on-screen buttons). */
export interface PadTouchState {
  forward: number;
  turn: number;
}

/**
 * Merge on-screen touch input with pad input. Keyboard input is handled
 * inside the world runtime and added on top, so it stays default and
 * untouched. The result is clamped to -1..1 per axis.
 */
export function mergePadInput(touch: PadTouchState, pad: PadInput): { forward: number; turn: number } {
  return {
    forward: clampPad(touch.forward + pad.throttle),
    turn: clampPad(touch.turn + pad.steer),
  };
}

/* ------------------------------------------------------------------ */
/* Touch math (pure, unit-tested)                                      */
/* ------------------------------------------------------------------ */

/**
 * Convert a stick drag offset to steer/throttle.
 * dx is right-positive, dy is down-positive, radius is the max drag distance.
 * Diagonal input is normalised so it is no faster than straight input.
 */
export function stickToInput(dx: number, dy: number, radius: number): { steer: number; throttle: number } {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(radius) || radius <= 0) {
    return { steer: 0, throttle: 0 };
  }
  let nx = dx / radius;
  let ny = dy / radius;
  const len = Math.hypot(nx, ny);
  if (len > 1) {
    nx /= len;
    ny /= len;
  }
  const dead = 0.08;
  if (Math.abs(nx) < dead) nx = 0;
  if (Math.abs(ny) < dead) ny = 0;
  return { steer: clampPad(nx), throttle: clampPad(-ny) };
}

/** Convert a wheel delta to throttle (wheel up = forward). */
export function wheelToThrottle(deltaY: number, sensitivity = 0.0025): number {
  if (!Number.isFinite(deltaY)) return 0;
  return clampPad(-deltaY * sensitivity);
}

/**
 * Convert a wheel drag offset to throttle. dy is down-positive relative to
 * the wheel centre; dragging up is forward. Snaps to 0 near the centre.
 */
export function dragToThrottle(dy: number, trackHeight: number): number {
  if (!Number.isFinite(dy) || !Number.isFinite(trackHeight) || trackHeight <= 0) return 0;
  const half = trackHeight / 2;
  const v = clampPad(-dy / half);
  return Math.abs(v) < 0.1 ? 0 : v;
}

/**
 * Convert a DeviceOrientation gamma (left/right tilt, degrees) to steer.
 * baseline is the calibrated centre; deadzone and range are in degrees.
 * Returns -1..1 (right positive).
 */
export function tiltToSteer(gamma: number | null, baseline = 0, deadzone = 8, range = 30): number {
  if (gamma === null || !Number.isFinite(gamma)) return 0;
  const d = gamma - baseline;
  if (Math.abs(d) <= deadzone) return 0;
  const span = Math.max(1, range - deadzone);
  return clampPad((d - Math.sign(d) * deadzone) / span);
}

/**
 * Convert a DeviceOrientation beta (front/back tilt, degrees) to throttle.
 * Leaning forward (beta above baseline) is forward. Returns -1..1.
 */
export function tiltToThrottle(beta: number | null, baseline = 0, deadzone = 8, range = 30): number {
  if (beta === null || !Number.isFinite(beta)) return 0;
  const d = beta - baseline;
  if (Math.abs(d) <= deadzone) return 0;
  const span = Math.max(1, range - deadzone);
  return clampPad((d - Math.sign(d) * deadzone) / span);
}

/** Convert a rally wheel's relative angle to proportional steer. */
export function rallyWheelToSteer(angleRadians: number, maxRadians = Math.PI / 3): number {
  if (!Number.isFinite(angleRadians) || !Number.isFinite(maxRadians) || maxRadians <= 0) return 0;
  return clampPad(angleRadians / maxRadians);
}

/* ------------------------------------------------------------------ */
/* QR code (byte mode, ECC level M, versions 1-6, rendered locally)    */
/* ------------------------------------------------------------------ */

interface QrVersion {
  version: number;
  total: number;
  ecPerBlock: number;
  blocks: number;
}

const QR_VERSIONS: QrVersion[] = [
  { version: 1, total: 26, ecPerBlock: 10, blocks: 1 },
  { version: 2, total: 44, ecPerBlock: 16, blocks: 1 },
  { version: 3, total: 70, ecPerBlock: 26, blocks: 1 },
  { version: 4, total: 100, ecPerBlock: 18, blocks: 2 },
  { version: 5, total: 134, ecPerBlock: 24, blocks: 2 },
  { version: 6, total: 172, ecPerBlock: 16, blocks: 4 },
];

/** Alignment pattern centres per version (index 0 unused). */
const QR_ALIGN: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
/** Remainder bits per version (index 0 unused). */
const QR_REMAINDER: number[] = [0, 0, 7, 7, 7, 7, 7];

/** Max byte-mode payload for the largest supported version (V6-M). */
export const QR_MAX_BYTES = 106;

const GF_EXP: number[] = new Array<number>(512).fill(0);
const GF_LOG: number[] = new Array<number>(256).fill(0);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsDivisor(degree: number): number[] {
  const result: number[] = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

function rsRemainder(data: number[], divisor: number[]): number[] {
  const result: number[] = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    for (let i = 0; i < divisor.length; i++) {
      result[i] ^= gfMul(divisor[i], factor);
    }
  }
  return result;
}

function qrDataTotal(v: QrVersion): number {
  return v.total - v.ecPerBlock * v.blocks;
}

function qrByteCapacity(v: QrVersion): number {
  return qrDataTotal(v) - 2;
}

function utf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const encoded = unescape(encodeURIComponent(text));
  const out: number[] = [];
  for (let i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i) & 0xff);
  return out;
}

function qrBitstream(bytes: number[], dataTotal: number): number[] {
  const bits: number[] = [];
  const push = (value: number, length: number): void => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, 8); // length (versions 1-9 use 8 bits)
  for (const b of bytes) push(b, 8);
  const capacity = dataTotal * 8;
  push(0, Math.min(4, capacity - bits.length)); // terminator
  while (bits.length % 8 !== 0) bits.push(0);
  let pad = 0xec;
  while (bits.length < capacity) {
    push(pad, 8);
    pad = pad === 0xec ? 0x11 : 0xec;
  }
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    out.push(byte);
  }
  return out;
}

function qrInterleave(data: number[], v: QrVersion): number[] {
  const dataLen = qrDataTotal(v) / v.blocks;
  const blocks: { data: number[]; ec: number[] }[] = [];
  const divisor = rsDivisor(v.ecPerBlock);
  for (let b = 0; b < v.blocks; b++) {
    const blockData = data.slice(b * dataLen, (b + 1) * dataLen);
    blocks.push({ data: blockData, ec: rsRemainder(blockData, divisor) });
  }
  const out: number[] = [];
  for (let i = 0; i < dataLen; i++) {
    for (const block of blocks) out.push(block.data[i]);
  }
  for (let i = 0; i < v.ecPerBlock; i++) {
    for (const block of blocks) out.push(block.ec[i]);
  }
  return out;
}

function qrFormatBits(mask: number): number {
  const data = mask; // ECC level M indicator is 00, so data is just the mask (5 bits)
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  }
  return ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
}

function qrMaskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return (r * c) % 2 + (r * c) % 3 === 0;
    case 6: return ((r * c) % 2 + (r * c) % 3) % 2 === 0;
    default: return ((r + c) % 2 + (r * c) % 3) % 2 === 0;
  }
}

function qrPenalty(modules: boolean[][], isFunction: boolean[][]): number {
  const size = modules.length;
  let score = 0;
  const runScore = (line: boolean[]): void => {
    let runColor = line[0];
    let runLen = 1;
    for (let i = 1; i < line.length; i++) {
      if (line[i] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = line[i];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  };
  for (let r = 0; r < size; r++) runScore(modules[r]);
  for (let c = 0; c < size; c++) {
    const col: boolean[] = [];
    for (let r = 0; r < size; r++) col.push(modules[r][c]);
    runScore(col);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) score += 3;
    }
  }
  const patternScore = (line: boolean[]): void => {
    for (let i = 0; i + 11 <= line.length; i++) {
      let a = true;
      let b = true;
      const patA = [true, false, true, true, true, false, true, false, false, false, false];
      const patB = [false, false, false, false, true, false, true, true, true, false, true];
      for (let j = 0; j < 11; j++) {
        if (line[i + j] !== patA[j]) a = false;
        if (line[i + j] !== patB[j]) b = false;
      }
      if (a || b) score += 40;
    }
  };
  for (let r = 0; r < size; r++) patternScore(modules[r]);
  for (let c = 0; c < size; c++) {
    const col: boolean[] = [];
    for (let r = 0; r < size; r++) col.push(modules[r][c]);
    patternScore(col);
  }
  let dark = 0;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (modules[r][c]) dark++;
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  if (k > 0) score += k * 10;
  void isFunction;
  return score;
}

/**
 * Encode text as a QR matrix (true = dark module). Byte mode, ECC level M,
 * versions 1-6. Throws when the text exceeds the V6-M capacity (106 bytes).
 * The pad URL is short, so it always fits.
 */
export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = utf8Bytes(text);
  let chosen: QrVersion | null = null;
  for (const v of QR_VERSIONS) {
    if (bytes.length <= qrByteCapacity(v)) {
      chosen = v;
      break;
    }
  }
  if (!chosen) {
    throw new Error('Pad QR text is too long for the built-in encoder (max 106 bytes).');
  }
  const v = chosen;
  const size = v.version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFunction = (x: number, y: number, dark: boolean): void => {
    if (x >= 0 && x < size && y >= 0 && y < size) {
      modules[y][x] = dark;
      isFunction[y][x] = true;
    }
  };

  // Timing patterns.
  for (let i = 0; i < size; i++) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }
  // Finder patterns with separators (9x9 area, clipped at the edges).
  const drawFinder = (dx: number, dy: number): void => {
    for (let dy2 = -4; dy2 <= 4; dy2++) {
      for (let dx2 = -4; dx2 <= 4; dx2++) {
        const dist = Math.max(Math.abs(dx2), Math.abs(dy2));
        setFunction(dx + dx2, dy + dy2, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);
  // Alignment patterns (skip the three that overlap finders).
  const centers = QR_ALIGN[v.version];
  for (const a of centers) {
    for (const b of centers) {
      if ((a === 6 && b === 6) || (a === 6 && b === size - 7) || (a === size - 7 && b === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunction(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }
  // Reserve format areas (drawn after the mask is chosen).
  for (let i = 0; i <= 5; i++) setFunction(8, i, false);
  setFunction(8, 7, false);
  setFunction(8, 8, false);
  setFunction(7, 8, false);
  for (let i = 9; i < 15; i++) setFunction(14 - i, 8, false);
  for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, false);
  for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, false);
  setFunction(8, size - 8, true); // dark module

  // Data codewords.
  const dataBytes = qrBitstream(bytes, qrDataTotal(v));
  const allBytes = qrInterleave(dataBytes, v);
  const remainder = QR_REMAINDER[v.version];
  const totalBits = allBytes.length * 8 + remainder;
  const bitAt = (i: number): boolean => {
    if (i >= allBytes.length * 8) return false; // remainder bits are 0
    return ((allBytes[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
  };
  const placeData = (): void => {
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunction[y][x] && i < totalBits) {
            modules[y][x] = bitAt(i);
            i++;
          }
        }
      }
    }
  };
  placeData();

  // Try all masks, keep the lowest penalty.
  let bestMask = 0;
  let bestScore = Infinity;
  const snapshot: boolean[][] = modules.map((row) => [...row]);
  for (let mask = 0; mask < 8; mask++) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunction[r][c] && qrMaskBit(mask, r, c)) {
          modules[r][c] = !snapshot[r][c];
        } else if (!isFunction[r][c]) {
          modules[r][c] = snapshot[r][c];
        }
      }
    }
    const score = qrPenalty(modules, isFunction);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
    }
  }
  // Apply the winning mask.
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunction[r][c]) {
        modules[r][c] = snapshot[r][c] !== qrMaskBit(bestMask, r, c);
      }
    }
  }
  // Draw format bits for the winning mask.
  const format = qrFormatBits(bestMask);
  const getBit = (i: number): boolean => ((format >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) setFunction(8, i, getBit(i));
  setFunction(8, 7, getBit(6));
  setFunction(8, 8, getBit(7));
  setFunction(7, 8, getBit(8));
  for (let i = 9; i < 15; i++) setFunction(14 - i, 8, getBit(i));
  for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, getBit(i));
  for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, getBit(i));
  setFunction(8, size - 8, true);
  return modules;
}

/** Render text as a QR SVG string (white background, dark modules). */
export function qrSvg(text: string, scale = 6, border = 4): string {
  const matrix = encodeQrMatrix(text);
  const size = matrix.length;
  const total = (size + border * 2) * scale;
  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        rects += `<rect x="${(c + border) * scale}" y="${(r + border) * scale}" width="${scale}" height="${scale}"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}" role="img" aria-label="QR code for phone pad link"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#201428">${rects}</g></svg>`;
}

/** Draw a QR code for text onto a canvas (browser only). */
export function drawQr(canvas: HTMLCanvasElement, text: string, scale = 6, border = 4): void {
  const matrix = encodeQrMatrix(text);
  const size = matrix.length;
  canvas.width = (size + border * 2) * scale;
  canvas.height = (size + border * 2) * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#201428';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) ctx.fillRect((c + border) * scale, (r + border) * scale, scale, scale);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Manual signaling (offer/answer QR frames plus copy/paste fallback)  */
/* ------------------------------------------------------------------ */

export interface PadSignal {
  type: 'offer' | 'answer';
  sdp: string;
  code: string;
}

/** Encode a signaling description for copy-paste (base64url JSON). */
export function encodeSignal(signal: PadSignal): string {
  const json = JSON.stringify({ type: signal.type, sdp: signal.sdp, code: normalizeRoomCode(signal.code) });
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decode a pasted signaling string. Returns null when malformed. Never throws. */
export function decodeSignal(text: string): PadSignal | null {
  const trimmed = text.trim().replace(/\s+/g, '');
  if (!trimmed) return null;
  let json: string;
  try {
    const b64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    json = atob(padded);
  } catch {
    return null;
  }
  let obj: unknown;
  try {
    obj = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const rec = obj as Record<string, unknown>;
  if (rec.type !== 'offer' && rec.type !== 'answer') return null;
  if (typeof rec.sdp !== 'string' || !rec.sdp) return null;
  const code = typeof rec.code === 'string' ? normalizeRoomCode(rec.code) : '';
  if (!isValidRoomCode(code)) return null;
  return { type: rec.type, sdp: rec.sdp, code };
}

export interface PadQrSignalFrame {
  code: string;
  nonce: string;
  index: number;
  count: number;
  chunk: string;
}

const PAD_QR_SIGNAL_CHUNK_SIZE = 80;

function signalQrNonce(): string {
  const alphabet = ROOM_ALPHABET;
  const values = new Uint8Array(4);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(values);
    return Array.from(values, (v) => alphabet[v % alphabet.length]).join('');
  }
  return Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

/** Split a base64url offer/answer into small QR frames for offline manual signaling. */
export function encodeSignalQrFrames(signal: string, code: string, nonce = signalQrNonce()): string[] {
  const cleanCode = normalizeRoomCode(code);
  if (!isValidRoomCode(cleanCode)) throw new Error('QR signaling needs a valid 6-character room code.');
  if (!/^[A-Za-z0-9_-]+$/.test(signal)) throw new Error('QR signaling must be a base64url string.');
  if (!Array.from(nonce).every((ch) => ROOM_ALPHABET.includes(ch)) || nonce.length !== 4) {
    throw new Error('QR signaling nonce must be 4 unambiguous characters.');
  }
  const count = Math.ceil(signal.length / PAD_QR_SIGNAL_CHUNK_SIZE);
  if (!count || count > 9999) throw new Error('QR signaling payload is empty or too long.');
  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    const chunk = signal.slice(i * PAD_QR_SIGNAL_CHUNK_SIZE, (i + 1) * PAD_QR_SIGNAL_CHUNK_SIZE);
    frames.push(`DP1:${cleanCode}:${nonce}:${i + 1}/${count}:${chunk}`);
  }
  if (frames.some((frame) => utf8Bytes(frame).length > QR_MAX_BYTES)) {
    throw new Error('QR signaling frame exceeds the built-in QR capacity.');
  }
  return frames;
}

/** Parse one QR signaling frame; malformed, oversized or foreign frames are rejected. */
export function decodeSignalQrFrame(raw: string): PadQrSignalFrame | null {
  if (utf8Bytes(raw).length > QR_MAX_BYTES) return null;
  const match = /^DP1:([A-Z0-9]{6}):([A-Z0-9]{4}):(\d{1,4})\/(\d{1,4}):([A-Za-z0-9_-]+)$/.exec(raw);
  if (!match) return null;
  const [, code, nonce, indexText, countText, chunk] = match;
  const index = Number(indexText);
  const count = Number(countText);
  if (!isValidRoomCode(code) || !Array.from(nonce).every((ch) => ROOM_ALPHABET.includes(ch))) return null;
  if (!Number.isInteger(index) || !Number.isInteger(count) || index < 1 || count < 1 || index > count) return null;
  return { code, nonce, index, count, chunk };
}

export interface PadQrCollection {
  code: string;
  received: number;
  total: number;
  complete: boolean;
  signal?: string;
}

/** Collect out-of-order QR frames and reset automatically when a new signal begins. */
export function createSignalQrCollector(expectedCode?: string): {
  add(raw: string): PadQrCollection | null;
  reset(): void;
} {
  const expected = expectedCode ? normalizeRoomCode(expectedCode) : '';
  let key = '';
  let parts: string[] = [];
  let count = 0;
  let received = 0;
  const reset = (): void => { key = ''; parts = []; count = 0; received = 0; };
  return {
    add(raw: string): PadQrCollection | null {
      const frame = decodeSignalQrFrame(raw);
      if (!frame || (expected && frame.code !== expected)) return null;
      const frameKey = `${frame.code}:${frame.nonce}:${frame.count}`;
      if (frameKey !== key) {
        key = frameKey;
        count = frame.count;
        parts = new Array<string>(count);
        received = 0;
      }
      if (parts[frame.index - 1] === undefined) {
        parts[frame.index - 1] = frame.chunk;
        received++;
      }
      const complete = received === count;
      return {
        code: frame.code,
        received,
        total: count,
        complete,
        ...(complete ? { signal: parts.join('') } : {}),
      };
    },
    reset,
  };
}

/* ------------------------------------------------------------------ */
/* Shared DOM helpers (browser only)                                   */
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

interface SignalQrCarousel {
  show(signal: string): void;
  hide(): void;
  dispose(): void;
}

/** Render an animated set of small QR frames for an offer or answer. */
function createSignalQrCarousel(root: HTMLElement, selector: string, code: string): SignalQrCarousel {
  const panel = root.querySelector<HTMLElement>(selector);
  if (!panel) return { show: () => {}, hide: () => {}, dispose: () => {} };
  const image = panel.querySelector<HTMLElement>('.pad-signal-qr-image')!;
  const progress = panel.querySelector<HTMLElement>('.pad-signal-qr-progress')!;
  const previous = panel.querySelector<HTMLButtonElement>('.pad-signal-qr-prev')!;
  const next = panel.querySelector<HTMLButtonElement>('.pad-signal-qr-next')!;
  const play = panel.querySelector<HTMLButtonElement>('.pad-signal-qr-play')!;
  let frames: string[] = [];
  let index = 0;
  let timer = 0;
  let playing = false;
  const render = (): void => {
    if (!frames.length) return;
    image.innerHTML = qrSvg(frames[index], 5, 4);
    progress.textContent = `Frame ${index + 1} of ${frames.length}`;
    previous.disabled = frames.length < 2;
    next.disabled = frames.length < 2;
  };
  const stop = (): void => {
    if (timer) window.clearInterval(timer);
    timer = 0;
    playing = false;
    play.textContent = 'Play';
    play.setAttribute('aria-pressed', 'false');
  };
  const step = (direction: number): void => {
    if (!frames.length) return;
    index = (index + direction + frames.length) % frames.length;
    render();
  };
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  play.addEventListener('click', () => {
    if (playing) {
      stop();
      return;
    }
    if (frames.length < 2) return;
    playing = true;
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    timer = window.setInterval(() => step(1), 900);
  });
  return {
    show(signal: string): void {
      stop();
      try {
        frames = encodeSignalQrFrames(signal, code);
      } catch {
        panel.hidden = true;
        return;
      }
      index = 0;
      panel.hidden = false;
      render();
      if (frames.length > 1) play.click();
    },
    hide(): void {
      stop();
      panel.hidden = true;
      image.replaceChildren();
      frames = [];
    },
    dispose(): void {
      stop();
      panel.hidden = true;
      image.replaceChildren();
      frames = [];
    },
  };
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

/** Scan a sequence of manual offer/answer QR frames with the local camera (no service). */
function createSignalQrScanner(
  root: HTMLElement,
  expectedCode: string,
  onSignal: (signal: PadSignal) => boolean,
): () => void {
  const panel = root.querySelector<HTMLElement>('.pad-signal-scanner')!;
  const video = panel.querySelector<HTMLVideoElement>('video')!;
  const status = panel.querySelector<HTMLElement>('.pad-signal-scan-status')!;
  const stopButton = panel.querySelector<HTMLButtonElement>('.pad-signal-scan-stop')!;
  panel.hidden = false;
  const Collector = createSignalQrCollector(expectedCode);
  const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
  let stopped = false;
  let timer = 0;
  let busy = false;
  let stream: MediaStream | null = null;
  let detector: BarcodeDetectorLike | null = null;
  const stop = (hidePanel = true): void => {
    if (!stopped) {
      stopped = true;
      if (timer) window.clearInterval(timer);
      timer = 0;
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      video.pause();
      video.srcObject = null;
    }
    if (hidePanel) {
      panel.hidden = true;
      stopButton.removeEventListener('click', clickStop);
    }
  };
  const clickStop = (): void => stop(true);
  stopButton.addEventListener('click', clickStop, { once: true });
  if (!Detector || !navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'QR camera scanning is not supported here. Use the copy/paste offer and answer instead.';
    return stop;
  }
  status.textContent = 'Allow camera access, then point it at the other screen. Keep the other device on its QR sequence.';
  void navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(async (camera) => {
    if (stopped) {
      camera.getTracks().forEach((track) => track.stop());
      return;
    }
    stream = camera;
    video.srcObject = camera;
    detector = new Detector({ formats: ['qr_code'] });
    try {
      await video.play();
    } catch {
      status.textContent = 'Could not start the camera preview. Use copy/paste signaling instead.';
      stop(false);
      return;
    }
    const scan = async (): Promise<void> => {
      if (stopped || busy || !detector || video.readyState < 2) return;
      busy = true;
      try {
        const hits = await detector.detect(video);
        for (const hit of hits) {
          if (typeof hit.rawValue !== 'string') continue;
          const result = Collector.add(hit.rawValue);
          if (!result) continue;
          status.textContent = `Reading QR frames: ${result.received} of ${result.total}`;
          if (result.complete && result.signal) {
            const signal = decodeSignal(result.signal);
            if (signal && signal.code === expectedCode && onSignal(signal)) {
              stop();
              return;
            }
            Collector.reset();
            status.textContent = 'That QR sequence is not a valid offer or answer for this room.';
          }
        }
      } catch {
        status.textContent = 'Could not read that QR frame. Move closer or use copy/paste signaling.';
      } finally {
        busy = false;
      }
    };
    timer = window.setInterval(() => { void scan(); }, 250);
  }).catch(() => {
    status.textContent = 'Camera access was unavailable. Use the copy/paste offer and answer instead.';
    stop(false);
  });
  return stop;
}

/* ------------------------------------------------------------------ */
/* Host (PC page): QR + room code, receives pad input                  */
/* ------------------------------------------------------------------ */

/** Minimal world surface the pad needs. The real World object satisfies this. */
export interface PadWorld {
  setTouch(forward: number, turn: number): void;
  setRunning?(value: boolean): void;
  setPaused?(value: boolean): void;
  isPaused?(): boolean;
  look?(x: number, y: number): void;
  clearInput?(): void;
}

export interface PadHostOptions {
  mount?: HTMLElement;
  world?: PadWorld | null;
  code?: string;
  mode?: PadMode;
  onInput?: (input: PadInput) => void;
  onButton?: (id: PadButtonId, pressed: boolean) => void;
  onPause?: (paused: boolean) => void;
  getPaused?: () => boolean;
}

export interface PadHost {
  code: string;
  url: string;
  element: HTMLElement;
  getInput(): PadInput;
  isConnected(): boolean;
  setMode(mode: PadMode): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

/**
 * Create the PC-side pad host: QR code, room code, WebRTC data channel and
 * manual QR and copy/paste offer/answer fallback. When a world is provided, pad input is
 * merged with on-screen touch input through one setTouch wrapper and
 * keyboard input keeps working unchanged.
 */
export function createPadHost(options: PadHostOptions = {}): PadHost {
  if (typeof document === 'undefined') {
    throw new Error('Pad host needs a browser document.');
  }
  const mount = options.mount ?? document.body;
  const code = options.code ? normalizeRoomCode(options.code) : generateRoomCode();
  if (!isValidRoomCode(code)) {
    throw new Error('Pad host needs a valid 6-character room code.');
  }
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const url = padUrlForCode(code, origin);

  const root = makeEl('section', 'pad-host');
  root.setAttribute('aria-label', 'Phone pad pairing');
  root.dataset.state = 'waiting';
  root.dataset.collapsed = 'true';
  root.innerHTML =
    '<div class="pad-host-head"><h2>Phone pad</h2>' +
    '<div class="pad-host-badges"><span class="pad-host-status"><span class="pad-host-dot" aria-hidden="true"></span><span class="pad-host-status-text">Waiting</span></span>' +
    '<span class="pad-host-ping" aria-label="Round trip latency">— ms</span></div>' +
    '<button type="button" class="pad-host-toggle" aria-expanded="false" aria-label="Expand phone pad panel">+</button>' +
    '<button type="button" class="pad-host-use" aria-label="Use phone as controller">Use phone as controller</button></div>' +
    '<div class="pad-host-body">' +
    '<div class="pad-host-qr"><div class="pad-host-qr-slot"></div><div class="pad-host-code"></div><div class="pad-host-url"></div></div>' +
    '<div class="pad-host-row pad-host-actions"><button type="button" class="pad-host-copy-url">Copy link</button>' +
    '<button type="button" class="pad-host-disconnect">Disconnect</button></div>' +
    '<details class="pad-host-manual"><summary>Manual WebRTC pairing</summary><div class="pad-host-manual-body">' +
    '<p class="pad-host-hint">After scanning the room link, exchange these QR sequences. Copy/paste is available if camera scanning is unsupported.</p>' +
    '<label>Offer to send to phone<textarea class="pad-host-offer" readonly rows="2" aria-label="Offer to send to phone"></textarea></label>' +
    '<div class="pad-host-row"><button type="button" class="pad-host-create-offer">Create offer</button>' +
    '<button type="button" class="pad-host-copy-offer">Copy offer</button>' +
    '<button type="button" class="pad-host-show-offer-qr">Show offer QR</button></div>' +
    '<div class="pad-host-signal-qr pad-signal-qr" hidden><div class="pad-signal-qr-image"></div>' +
    '<p class="pad-signal-qr-progress" aria-live="polite"></p><div class="pad-host-row">' +
    '<button type="button" class="pad-signal-qr-prev">Previous</button><button type="button" class="pad-signal-qr-play" aria-pressed="false">Play</button>' +
    '<button type="button" class="pad-signal-qr-next">Next</button></div></div>' +
    '<label>Answer from phone<textarea class="pad-host-answer" rows="2" aria-label="Answer from phone"></textarea></label>' +
    '<div class="pad-host-row"><button type="button" class="pad-host-use-answer">Use answer</button>' +
    '<button type="button" class="pad-host-scan-answer">Scan answer QR</button></div>' +
    '<div class="pad-signal-scanner" hidden><video playsinline muted aria-label="Camera scanning QR frames"></video>' +
    '<p class="pad-signal-scan-status" aria-live="polite"></p><button type="button" class="pad-signal-scan-stop">Stop scanning</button></div>' +
    '<p class="pad-host-error" role="alert"></p></div></details>' +
    '</div>';

  const qrSlot = root.querySelector<HTMLElement>('.pad-host-qr-slot')!;
  const codeEl = root.querySelector<HTMLElement>('.pad-host-code')!;
  const urlEl = root.querySelector<HTMLElement>('.pad-host-url')!;
  const statusText = root.querySelector<HTMLElement>('.pad-host-status-text')!;
  const pingEl = root.querySelector<HTMLElement>('.pad-host-ping')!;
  const errorEl = root.querySelector<HTMLElement>('.pad-host-error')!;
  const offerBox = root.querySelector<HTMLTextAreaElement>('.pad-host-offer')!;
  const answerBox = root.querySelector<HTMLTextAreaElement>('.pad-host-answer')!;
  const toggleBtn = root.querySelector<HTMLButtonElement>('.pad-host-toggle')!;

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
  let latest: PadInput = emptyPadInput();
  let lastSeq = -1;
  let prevButtons: Partial<Record<PadButtonId, boolean>> = {};
  let lookAccX = 0;
  let lookAccY = 0;
  let bus: BroadcastChannel | null = null;
  let runtimeBus: BroadcastChannel | null = null;
  let padMode: PadMode = options.mode ?? 'walk';
  let hostPaused = options.getPaused?.() ?? options.world?.isPaused?.() ?? false;
  let latestPing = -1;
  let pingTimer = 0;
  let reconnectTimer = 0;
  let pingSequence = 0;
  let pendingPing: { id: number; sentAt: number } | null = null;

  function worldPaused(): boolean | undefined {
    return options.getPaused?.() ?? options.world?.isPaused?.();
  }

  const setStatus = (state: 'waiting' | 'connected' | 'reconnecting' | 'disconnected', text: string): void => {
    root.dataset.state = state;
    statusText.textContent = text;
  };
  const paintPing = (): void => {
    pingEl.textContent = latestPing >= 0 ? `${latestPing} ms` : '— ms';
    pingEl.setAttribute('aria-label', latestPing >= 0 ? `Round trip latency ${latestPing} milliseconds` : 'Round trip latency unavailable');
  };
  const sendPeerMessage = (message: Record<string, unknown>): void => {
    if (!channel || channel.readyState !== 'open') return;
    try { channel.send(JSON.stringify(message)); } catch { /* channel may close between checks */ }
  };
  const sendState = (): void => sendPeerMessage({ kind: 'state', mode: padMode, paused: hostPaused, ping: latestPing });
  const updateMode = (mode: PadMode): void => {
    if (mode !== 'walk' && mode !== 'rally') return;
    if (padMode === mode) return;
    padMode = mode;
    root.dataset.mode = mode;
    if (mode === 'walk') hostPaused = worldPaused() ?? false;
    sendState();
    runtimeBus?.postMessage({ kind: 'mode', mode });
  };
  const updatePaused = (paused: boolean): void => {
    hostPaused = Boolean(paused);
    sendState();
  };
  root.dataset.mode = padMode;
  paintPing();
  const setError = (text: string): void => {
    errorEl.textContent = text;
  };
  const offerQr = createSignalQrCarousel(root, '.pad-host-signal-qr', code);
  let stopScan: (() => void) | null = null;

  // One-hook merge: wrap world.setTouch so touch buttons and pad input sum.
  const world = options.world ?? null;
  let touchForward = 0;
  let touchTurn = 0;
  let originalSetTouch: ((forward: number, turn: number) => void) | null = null;
  const applyPad = (): void => {
    if (!world || !originalSetTouch) return;
    const merged = mergePadInput({ forward: touchForward, turn: touchTurn }, latest);
    originalSetTouch(merged.forward, merged.turn);
  };
  if (world && typeof world.setTouch === 'function') {
    const orig = world.setTouch.bind(world);
    originalSetTouch = orig;
    world.setTouch = (forward: number, turn: number): void => {
      touchForward = clampPad(forward);
      touchTurn = clampPad(turn);
      applyPad();
    };
  }

  const handleInput = (input: PadInput): void => {
    if (input.seq <= lastSeq && lastSeq >= 0) return; // drop stale packets
    lastSeq = input.seq;
    latest = input;
    for (const id of PAD_BUTTONS) {
      const was = prevButtons[id] === true;
      const now = input.buttons[id] === true;
      if (was === now) continue;
      if (options.onButton) options.onButton(id, now);
      if (id === 'pause' && now && padMode === 'walk') {
        const nextPaused = !worldPaused();
        if (options.onPause) options.onPause(nextPaused);
        else world?.setPaused?.(nextPaused);
        hostPaused = worldPaused() ?? nextPaused;
        sendState();
      }
    }
    prevButtons = { ...input.buttons };
    world?.setRunning?.(input.buttons.sprint === true);
    if (world && typeof world.look === 'function') {
      lookAccX = clampPad(lookAccX + input.lookX * 0.15);
      lookAccY = clampPad(lookAccY + input.lookY * 0.15);
      world.look(lookAccX, lookAccY);
    }
    runtimeBus?.postMessage({ kind: 'input', code, mode: padMode, input });
    applyPad();
    if (options.onInput) options.onInput(input);
  };

  const neutralizeInput = (): void => {
    for (const id of PAD_BUTTONS) {
      if (prevButtons[id] !== true) continue;
      if (options.onButton) options.onButton(id, false);
    }
    world?.setRunning?.(false);
    latest = emptyPadInput();
    lastSeq = -1;
    prevButtons = {};
    lookAccX = 0;
    lookAccY = 0;
    if (world && typeof world.look === 'function') world.look(0, 0);
    runtimeBus?.postMessage({ kind: 'input', code, mode: padMode, input: latest });
    applyPad();
    if (options.onInput) options.onInput(latest);
  };

  const closeConnection = (): void => {
    stopScan?.();
    stopScan = null;
    if (pingTimer) window.clearInterval(pingTimer);
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    pingTimer = reconnectTimer = 0;
    pendingPing = null;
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

  const sendPing = (): void => {
    if (!channel || channel.readyState !== 'open') return;
    const id = ++pingSequence;
    pendingPing = { id, sentAt: performance.now() };
    sendPeerMessage({ kind: 'ping', id });
  };
  let scheduleReconnect = (): void => {};

  const ensurePeer = (): RTCPeerConnection | null => {
    if (pc) return pc;
    if (typeof RTCPeerConnection === 'undefined') {
      setError('WebRTC is not available in this browser. Manual pairing needs WebRTC.');
      return null;
    }
    pc = new RTCPeerConnection({ iceServers: PAD_ICE_SERVERS });
    const activePeer = pc;
    const activeChannel = activePeer.createDataChannel('pad', { ordered: true });
    channel = activeChannel;
    activeChannel.onopen = (): void => {
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      reconnectTimer = 0;
      setStatus('connected', 'Connected');
      setError('');
      latestPing = -1;
      paintPing();
      sendState();
      sendPing();
      if (pingTimer) window.clearInterval(pingTimer);
      pingTimer = window.setInterval(sendPing, 2000);
    };
    activeChannel.onclose = (): void => {
      if (channel !== activeChannel) return;
      channel = null;
      if (pingTimer) window.clearInterval(pingTimer);
      pingTimer = 0;
      pendingPing = null;
      const closingPeer = pc;
      pc = null;
      if (closingPeer) {
        closingPeer.onconnectionstatechange = null;
        try { closingPeer.close(); } catch { /* already closed */ }
      }
      neutralizeInput();
      if (!disposed) {
        setStatus('reconnecting', 'Reconnecting…');
        scheduleReconnect();
      }
    };
    activeChannel.onmessage = (event: MessageEvent): void => {
      let packet: Record<string, unknown> | null = null;
      try {
        const parsed: unknown = JSON.parse(String(event.data));
        if (typeof parsed === 'object' && parsed !== null) packet = parsed as Record<string, unknown>;
      } catch { /* invalid packets are ignored below */ }
      if (packet?.kind === 'pong' && typeof packet.id === 'number' && pendingPing?.id === packet.id) {
        latestPing = Math.max(0, Math.round(performance.now() - pendingPing.sentAt));
        pendingPing = null;
        paintPing();
        sendState();
        return;
      }
      const input = decodePadMessage(String(event.data));
      if (input) handleInput(input);
    };
    activePeer.onconnectionstatechange = (): void => {
      if (pc !== activePeer) return;
      if (activePeer.connectionState === 'connected') {
        setStatus('connected', 'Connected');
        setError('');
      } else if (activePeer.connectionState === 'failed' || activePeer.connectionState === 'disconnected') {
        neutralizeInput();
        setStatus('reconnecting', 'Reconnecting…');
        if (activePeer.connectionState === 'failed') setError('Trying to restore the phone link…');
        scheduleReconnect();
      }
    };
    return activePeer;
  };

  let createOffer = async (_iceRestart = false): Promise<void> => {};
  createOffer = async (iceRestart = false): Promise<void> => {
    setError('');
    if (!iceRestart && pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed' || !channel || channel.readyState === 'closed')) {
      closeConnection();
    }
    const peer = ensurePeer();
    if (!peer) return;
    try {
      const offer = await peer.createOffer(iceRestart ? { iceRestart: true } : undefined);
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
      setStatus(iceRestart ? 'reconnecting' : 'waiting', iceRestart ? 'Offer refreshed — scan to reconnect' : 'Offer ready — scan its QR sequence or copy it to the phone');
      if (bus) {
        try { bus.postMessage({ kind: 'offer', signal: encoded }); } catch { /* no-op */ }
      }
    } catch {
      setError(iceRestart ? 'Reconnect attempt failed. Create a new offer to try again.' : 'Could not create an offer. Try again.');
    }
  };
  scheduleReconnect = (): void => {
    if (disposed || reconnectTimer) return;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = 0;
      if (disposed || (channel?.readyState === 'open' && pc?.connectionState === 'connected')) return;
      void createOffer(true);
    }, 1800);
  };

  const useAnswer = async (): Promise<void> => {
    setError('');
    const peer = ensurePeer();
    if (!peer) return;
    const signal = decodeSignal(answerBox.value);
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

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bus = new BroadcastChannel(`dotd-pad-${code}`);
      bus.onmessage = (event: MessageEvent): void => {
        const data = event.data as { kind?: string; signal?: string } | null;
        if (!data || typeof data.signal !== 'string') return;
        if (data.kind === 'answer') {
          answerBox.value = data.signal;
          void useAnswer();
        }
      };
      runtimeBus = new BroadcastChannel('dotd-pad-runtime');
      runtimeBus.onmessage = (event: MessageEvent): void => {
        const data = event.data as { kind?: string; mode?: PadMode; paused?: boolean } | null;
        if (!data) return;
        if (data.kind === 'mode' && (data.mode === 'walk' || data.mode === 'rally')) updateMode(data.mode);
        else if (data.kind === 'pause-state' && typeof data.paused === 'boolean') updatePaused(data.paused);
      };
    } catch {
      bus = null;
      runtimeBus = null;
    }
  }

  const bodyEl = root.querySelector<HTMLElement>('.pad-host-body')!;
  const useBtn = root.querySelector<HTMLButtonElement>('.pad-host-use')!;
  const toggleCollapse = (expand: boolean) => {
    root.dataset.collapsed = expand ? 'false' : 'true';
    toggleBtn.setAttribute('aria-expanded', expand ? 'true' : 'false');
    toggleBtn.textContent = expand ? '-' : '+';
    bodyEl.hidden = !expand;
    useBtn.hidden = expand;
  };
  toggleBtn.addEventListener('click', () => toggleCollapse(root.dataset.collapsed === 'true'));
  useBtn.addEventListener('click', () => toggleCollapse(true));
  root.querySelector<HTMLButtonElement>('.pad-host-create-offer')!.addEventListener('click', () => void createOffer());
  root.querySelector<HTMLButtonElement>('.pad-host-use-answer')!.addEventListener('click', () => void useAnswer());
  root.querySelector<HTMLButtonElement>('.pad-host-show-offer-qr')!.addEventListener('click', () => {
    if (!offerBox.value) {
      setError('Create an offer first.');
      return;
    }
    offerQr.show(offerBox.value);
    setError('');
  });
  root.querySelector<HTMLButtonElement>('.pad-host-scan-answer')!.addEventListener('click', () => {
    stopScan?.();
    stopScan = createSignalQrScanner(root, code, (signal) => {
      if (signal.type !== 'answer') {
        setError('That QR contains an offer, not an answer.');
        return false;
      }
      answerBox.value = encodeSignal(signal);
      void useAnswer();
      return true;
    });
  });
  root.querySelector<HTMLButtonElement>('.pad-host-copy-url')!.addEventListener('click', () => {
    void copyText(url).then((ok) => setError(ok ? '' : 'Copy failed. Select the link text to copy it.'));
  });
  root.querySelector<HTMLButtonElement>('.pad-host-copy-offer')!.addEventListener('click', () => {
    if (!offerBox.value) {
      setError('Create an offer first.');
      return;
    }
    void copyText(offerBox.value).then((ok) => setError(ok ? '' : 'Copy failed. Select the offer text to copy it.'));
  });
  root.querySelector<HTMLButtonElement>('.pad-host-disconnect')!.addEventListener('click', () => {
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
    getInput: (): PadInput => ({ ...latest, buttons: { ...latest.buttons } }),
    isConnected: (): boolean => channel !== null && channel.readyState === 'open',
    setMode: updateMode,
    setPaused: updatePaused,
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      closeConnection();
      offerQr.dispose();
      if (bus) {
        try { bus.close(); } catch { /* already closed */ }
        bus = null;
      }
      if (runtimeBus) {
        try { runtimeBus.close(); } catch { /* already closed */ }
        runtimeBus = null;
      }
      if (world && originalSetTouch) {
        world.setTouch = originalSetTouch;
        originalSetTouch = null;
      }
      root.remove();
    },
  };
}

/**
 * THE ONE HOOK for the integrator. Mounts the PC pad host and merges pad
 * input into the world. Keyboard input stays default and untouched.
 */
export function attachPadHost(world: PadWorld, options: Omit<PadHostOptions, 'world'> = {}): PadHost {
  return createPadHost({ ...options, world });
}

/* ------------------------------------------------------------------ */
/* Phone remote: multitouch walk, Rally wheel, look, optional tilt     */
/* ------------------------------------------------------------------ */

export interface PadPhoneOptions {
  mount?: HTMLElement;
  code?: string;
}

export interface PadPhone {
  code: string;
  element: HTMLElement;
  dispose(): void;
}

/** Create the phone-side remote. Open with ?pad=CODE (or pass a code). */
export function createPadPhone(options: PadPhoneOptions = {}): PadPhone {
  if (typeof document === 'undefined') {
    throw new Error('Pad phone needs a browser document.');
  }
  const mount = options.mount ?? document.body;
  const fromUrl = typeof location !== 'undefined' ? parsePadCode(location.search) : null;
  let code = options.code ? normalizeRoomCode(options.code) : (fromUrl ?? '');
  if (code && !isValidRoomCode(code)) code = '';

  const root = makeEl('section', 'pad-phone');
  root.setAttribute('aria-label', 'Phone pad remote');
  root.dataset.state = code ? 'waiting' : 'disconnected';
  root.innerHTML =
    '<header class="pad-phone-top">' +
    '<div class="pad-phone-identity"><span class="pad-phone-code"></span>' +
    '<span class="pad-phone-status"><span class="pad-host-dot" aria-hidden="true"></span><span class="pad-phone-status-text">Waiting for PC</span><span class="pad-phone-ping">— ms</span></span></div>' +
    '<div class="pad-phone-tools">' +
    '<button type="button" class="pad-phone-tilt" aria-pressed="false">Tilt off</button>' +
    '<button type="button" class="pad-phone-calibrate">Calibrate</button>' +
    '<button type="button" class="pad-phone-vibrate" aria-pressed="false">Vibration off</button>' +
    '<button type="button" class="pad-phone-pause" data-button="pause" aria-pressed="false" aria-label="Pause on PC">Ⅱ</button>' +
    '<button type="button" class="pad-phone-disconnect">Disconnect</button>' +
    '</div></header>' +
    '<div class="pad-phone-orientation"><div class="pad-phone-orientation-card"><span class="pad-marigold-mark" aria-hidden="true">✿</span>' +
    '<h1>Turn your phone sideways</h1><p>The remote is designed for landscape play.</p></div></div>' +
    '<main class="pad-phone-main" data-mode="walk">' +
    '<section class="pad-walk-layout" aria-label="Walking and free roam controls">' +
    '<div class="pad-phone-look" aria-label="Swipe to look around"><span>Swipe to look</span></div>' +
    '<div class="pad-phone-controls"><div class="pad-stick" aria-label="Walking stick. Move to walk and steer.">' +
    '<div class="pad-stick-ring"></div><div class="pad-stick-knob"></div><span class="pad-stick-label">MOVE</span></div>' +
    '<div class="pad-walk-buttons">' +
    '<button type="button" class="pad-action-button" data-button="interact" aria-pressed="false">Interact</button>' +
    '<button type="button" class="pad-action-button" data-button="journal" aria-pressed="false">Journal</button>' +
    '<button type="button" class="pad-action-button pad-sprint-button" data-button="sprint" aria-pressed="false">Sprint</button>' +
    '</div></div></section>' +
    '<section class="pad-rally-layout" aria-label="Rally driving controls" hidden>' +
    '<button type="button" class="pad-rally-pedal pad-rally-brake" data-button="brake" aria-pressed="false">Brake</button>' +
    '<div class="pad-rally-center"><div class="pad-rally-wheel" aria-label="Steering wheel. Turn to steer.">' +
    '<svg class="pad-rally-angle" viewBox="0 0 220 220" aria-hidden="true"><path class="pad-rally-angle-track" d="M 22 110 A 88 88 0 0 1 198 110"/><path class="pad-rally-angle-value" d="M 110 22 A 88 88 0 0 1 110 22"/></svg>' +
    '<div class="pad-rally-wheel-face"><span class="pad-rally-spoke pad-rally-spoke-top"></span><span class="pad-rally-spoke pad-rally-spoke-left"></span><span class="pad-rally-spoke pad-rally-spoke-right"></span><span class="pad-rally-hub"><span>✿</span></span></div></div>' +
    '<button type="button" class="pad-rally-handbrake" data-button="handbrake" aria-pressed="false">Handbrake</button></div>' +
    '<button type="button" class="pad-rally-pedal pad-rally-gas" data-button="gas" aria-pressed="false">Gas</button>' +
    '</section></main>' +
    '<section class="pad-phone-signaling" aria-label="Manual connection tools">' +
    '<details><summary>Manual WebRTC connection</summary>' +
    '<label>Offer from PC (paste or scan)<textarea class="pad-phone-offer" rows="2" aria-label="Offer from PC"></textarea></label>' +
    '<div class="pad-host-row"><button type="button" class="pad-phone-create-answer">Create answer</button>' +
    '<button type="button" class="pad-phone-scan-offer">Scan offer QR</button></div>' +
    '<div class="pad-signal-scanner" hidden><video playsinline muted aria-label="Camera scanning QR frames"></video>' +
    '<p class="pad-signal-scan-status" aria-live="polite"></p><button type="button" class="pad-signal-scan-stop">Stop scanning</button></div>' +
    '<label>Answer (copy or scan to PC)<textarea class="pad-phone-answer" readonly rows="2" aria-label="Answer to send to PC"></textarea></label>' +
    '<div class="pad-host-row"><button type="button" class="pad-phone-copy-answer">Copy answer</button>' +
    '<button type="button" class="pad-phone-show-answer-qr">Show answer QR</button></div>' +
    '<div class="pad-phone-signal-qr pad-signal-qr" hidden><div class="pad-signal-qr-image"></div>' +
    '<p class="pad-signal-qr-progress" aria-live="polite"></p><div class="pad-host-row">' +
    '<button type="button" class="pad-signal-qr-prev">Previous</button><button type="button" class="pad-signal-qr-play" aria-pressed="false">Play</button>' +
    '<button type="button" class="pad-signal-qr-next">Next</button></div></div>' +
    '</details><p class="pad-phone-error" role="alert"></p></section>' +
    '<div class="pad-phone-pause-screen" aria-hidden="true" hidden><div class="pad-phone-pause-card">' +
    '<span class="pad-marigold-mark" aria-hidden="true">✿</span><p class="pad-phone-pause-kicker">PAUSED ON PC</p>' +
    '<h2>The road can wait.</h2><p>Resume when you are ready.</p><button type="button" class="pad-phone-resume">Resume</button></div></div>';

  const codeEl = root.querySelector<HTMLElement>('.pad-phone-code')!;
  const statusText = root.querySelector<HTMLElement>('.pad-phone-status-text')!;
  const pingEl = root.querySelector<HTMLElement>('.pad-phone-ping')!;
  const errorEl = root.querySelector<HTMLElement>('.pad-phone-error')!;
  const offerBox = root.querySelector<HTMLTextAreaElement>('.pad-phone-offer')!;
  const answerBox = root.querySelector<HTMLTextAreaElement>('.pad-phone-answer')!;
  const main = root.querySelector<HTMLElement>('.pad-phone-main')!;
  const walkLayout = root.querySelector<HTMLElement>('.pad-walk-layout')!;
  const rallyLayout = root.querySelector<HTMLElement>('.pad-rally-layout')!;
  const stickEl = root.querySelector<HTMLElement>('.pad-stick')!;
  const knobEl = root.querySelector<HTMLElement>('.pad-stick-knob')!;
  const lookEl = root.querySelector<HTMLElement>('.pad-phone-look')!;
  const rallyWheel = root.querySelector<HTMLElement>('.pad-rally-wheel')!;
  const rallyWheelFace = root.querySelector<HTMLElement>('.pad-rally-wheel-face')!;
  const rallyAngle = root.querySelector<SVGPathElement>('.pad-rally-angle-value')!;
  const tiltBtn = root.querySelector<HTMLButtonElement>('.pad-phone-tilt')!;
  const calibrateBtn = root.querySelector<HTMLButtonElement>('.pad-phone-calibrate')!;
  const vibrateBtn = root.querySelector<HTMLButtonElement>('.pad-phone-vibrate')!;
  const pauseScreen = root.querySelector<HTMLElement>('.pad-phone-pause-screen')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('.pad-phone-pause')!;
  const resumeBtn = root.querySelector<HTMLButtonElement>('.pad-phone-resume')!;

  const syncCode = (): void => {
    codeEl.textContent = code ? `Room ${code}` : 'No room code';
  };
  syncCode();

  const setStatus = (state: 'waiting' | 'connected' | 'reconnecting' | 'disconnected', text: string): void => {
    root.dataset.state = state;
    statusText.textContent = text;
  };
  const setError = (text: string): void => {
    errorEl.textContent = text;
  };
  const setMode = (nextMode: PadMode): void => {
    if (nextMode !== 'walk' && nextMode !== 'rally') return;
    if (mode === nextMode) return;
    mode = nextMode;
    root.dataset.mode = nextMode;
    main.dataset.mode = nextMode;
    walkLayout.hidden = nextMode !== 'walk';
    rallyLayout.hidden = nextMode !== 'rally';
    for (const id of PAD_BUTTONS) {
      if (id === 'pause') continue;
      buttons[id] = false;
      buttonEls.get(id)?.setAttribute('aria-pressed', 'false');
    }
    setRallySteer(0);
    resetStick();
    stickPointer = null;
    lookPointer = null;
    look.x = look.y = 0;
    wheelPointer = null;
  };
  const setPaused = (paused: boolean): void => {
    isPaused = Boolean(paused);
    root.dataset.paused = String(isPaused);
    pauseBtn.setAttribute('aria-pressed', String(isPaused || buttons.pause === true));
    pauseBtn.setAttribute('aria-label', isPaused ? 'Resume on PC' : 'Pause on PC');
    pauseScreen.hidden = !isPaused;
    pauseScreen.setAttribute('aria-hidden', String(!isPaused));
  };
  const setPing = (ping: number): void => {
    pingEl.textContent = ping >= 0 ? `${Math.round(ping)} ms` : '— ms';
    pingEl.setAttribute('aria-label', ping >= 0 ? `Round trip latency ${Math.round(ping)} milliseconds` : 'Round trip latency unavailable');
  };
  let mode: PadMode = 'walk';
  let isPaused = false;
  let vibrationEnabled = false;
  let rallySteer = 0;
  let wheelPointer: number | null = null;
  const stick = { steer: 0, throttle: 0 };
  const tilt = { steer: 0 };
  const look = { x: 0, y: 0 };
  const buttons: Partial<Record<PadButtonId, boolean>> = {};
  let tiltEnabled = false;
  let tiltBaseline = { beta: 0, gamma: 0 };
  let lastTilt = { beta: null as number | null, gamma: null as number | null };
  const setRallySteer = (value: number): void => {
    rallySteer = clampPad(value);
    rallyWheelFace.style.transform = `rotate(${rallySteer * 62}deg)`;
    const delta = rallySteer * (Math.PI / 3);
    const end = -Math.PI / 2 + delta;
    const radius = 88;
    const x = 110 + Math.cos(end) * radius;
    const y = 110 + Math.sin(end) * radius;
    rallyAngle.setAttribute('d', `M 110 22 A 88 88 0 0 ${delta >= 0 ? 1 : 0} ${x.toFixed(2)} ${y.toFixed(2)}`);
  };
  let stopScan: (() => void) | null = null;
  const answerQr = createSignalQrCarousel(root, '.pad-phone-signal-qr', code);

  // Controls use pointer capture so a stick, wheel and look swipe can overlap.
  const buttonEls = new Map<PadButtonId, HTMLButtonElement>();
  root.querySelectorAll<HTMLButtonElement>('button[data-button]').forEach((button) => {
    const id = button.dataset.button as PadButtonId;
    if (PAD_BUTTONS.includes(id)) buttonEls.set(id, button);
  });

  let disposed = false;
  let pc: RTCPeerConnection | null = null;
  let channel: RTCDataChannel | null = null;
  let seq = 0;
  let bus: BroadcastChannel | null = null;

  const currentInput = (): PadInput => ({
    steer: clampPad((mode === 'rally' ? rallySteer : stick.steer) + tilt.steer),
    throttle: mode === 'rally'
      ? Number(buttons.gas === true) - Number(buttons.brake === true || buttons.handbrake === true)
      : clampPad(stick.throttle),
    lookX: clampPad(look.x),
    lookY: clampPad(look.y),
    buttons: { ...buttons },
    seq,
    t: Date.now(),
  });

  const sendNow = (): void => {
    if (!channel || channel.readyState !== 'open') return;
    seq++;
    try {
      channel.send(encodePadMessage(currentInput()));
    } catch {
      /* channel closed mid-send; next tick will retry */
    }
  };

  const sendTimer = window.setInterval(sendNow, 50);

  const closeConnection = (): void => {
    stopScan?.();
    stopScan = null;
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
  };

  const ensurePeer = (): RTCPeerConnection | null => {
    if (pc) return pc;
    if (typeof RTCPeerConnection === 'undefined') {
      setError('WebRTC is not available in this browser.');
      return null;
    }
    pc = new RTCPeerConnection({ iceServers: PAD_ICE_SERVERS });
    const activePeer = pc;
    activePeer.ondatachannel = (event: RTCDataChannelEvent): void => {
      const activeChannel = event.channel;
      channel = activeChannel;
      activeChannel.onopen = (): void => {
        setStatus('connected', 'Connected');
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
        stopScan?.();
        stopScan = null;
        if (!disposed) {
          setStatus('reconnecting', 'Reconnecting…');
          setError('The PC is refreshing the link. If it does not recover, scan the latest offer QR.');
        }
      };
      activeChannel.onmessage = (event: MessageEvent): void => {
        let packet: Record<string, unknown> | null = null;
        try {
          const parsed: unknown = JSON.parse(String(event.data));
          if (typeof parsed === 'object' && parsed !== null) packet = parsed as Record<string, unknown>;
        } catch { /* ignore malformed control packets */ }
        if (!packet) return;
        if (packet.kind === 'state') {
          if (packet.mode === 'walk' || packet.mode === 'rally') setMode(packet.mode);
          if (typeof packet.paused === 'boolean') setPaused(packet.paused);
          if (typeof packet.ping === 'number' && Number.isFinite(packet.ping)) setPing(packet.ping);
        } else if (packet.kind === 'ping' && typeof packet.id === 'number') {
          try { activeChannel.send(JSON.stringify({ kind: 'pong', id: packet.id })); } catch { /* channel may close */ }
        }
      };
    };
    activePeer.onconnectionstatechange = (): void => {
      if (pc !== activePeer) return;
      if (activePeer.connectionState === 'connected') {
        setStatus('connected', 'Connected');
        setError('');
      } else if (activePeer.connectionState === 'disconnected' || activePeer.connectionState === 'failed') {
        setStatus('reconnecting', 'Reconnecting…');
        if (activePeer.connectionState === 'failed') setError('Link interrupted. Scan the latest offer QR if it does not recover.');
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
      setStatus('waiting', 'Answer ready — scan its QR sequence or copy it to the PC');
      if (bus) {
        try { bus.postMessage({ kind: 'answer', signal: encoded }); } catch { /* no-op */ }
      }
    } catch {
      setError('Could not create an answer. Try again.');
    }
  };

  if (code && typeof BroadcastChannel !== 'undefined') {
    try {
      bus = new BroadcastChannel(`dotd-pad-${code}`);
      bus.onmessage = (event: MessageEvent): void => {
        const data = event.data as { kind?: string; signal?: string } | null;
        if (!data || typeof data.signal !== 'string') return;
        if (data.kind === 'offer') {
          offerBox.value = data.signal;
          void createAnswer();
        }
      };
    } catch {
      bus = null;
    }
  }

  // Stick (multi-touch safe: one pointer per control).
  let stickPointer: number | null = null;
  const stickRadius = 56;
  const updateStick = (clientX: number, clientY: number): void => {
    const rect = stickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const input = stickToInput(dx, dy, stickRadius);
    stick.steer = input.steer;
    stick.throttle = input.throttle;
    const kx = clampPad(dx / stickRadius) * 44;
    const ky = clampPad(dy / stickRadius) * 44;
    knobEl.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
  };
  const resetStick = (): void => {
    stick.steer = 0;
    stick.throttle = 0;
    knobEl.style.transform = 'translate(-50%,-50%)';
  };
  stickEl.addEventListener('pointerdown', (event: PointerEvent) => {
    if (stickPointer !== null) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    try { stickEl.setPointerCapture(event.pointerId); } catch { /* no-op */ }
    updateStick(event.clientX, event.clientY);
  });
  stickEl.addEventListener('pointermove', (event: PointerEvent) => {
    if (event.pointerId !== stickPointer) return;
    event.preventDefault();
    updateStick(event.clientX, event.clientY);
  });
  const endStick = (event: PointerEvent): void => {
    if (event.pointerId !== stickPointer) return;
    stickPointer = null;
    resetStick();
  };
  stickEl.addEventListener('pointerup', endStick);
  stickEl.addEventListener('pointercancel', endStick);

  // Rally steering wheel; the angle arc and three spokes turn with the finger.
  let wheelStartAngle = 0;
  let wheelStartSteer = 0;
  const pointerAngle = (event: PointerEvent): number => {
    const rect = rallyWheel.getBoundingClientRect();
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  };
  const wheelMove = (event: PointerEvent): void => {
    let delta = pointerAngle(event) - wheelStartAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    setRallySteer(wheelStartSteer + rallyWheelToSteer(delta));
  };
  rallyWheel.addEventListener('pointerdown', (event: PointerEvent) => {
    if (wheelPointer !== null) return;
    event.preventDefault();
    wheelPointer = event.pointerId;
    wheelStartAngle = pointerAngle(event);
    wheelStartSteer = rallySteer;
    try { rallyWheel.setPointerCapture(event.pointerId); } catch { /* no-op */ }
  });
  rallyWheel.addEventListener('pointermove', (event: PointerEvent) => {
    if (event.pointerId !== wheelPointer) return;
    event.preventDefault();
    wheelMove(event);
  });
  const endWheel = (event: PointerEvent): void => {
    if (event.pointerId !== wheelPointer) return;
    wheelPointer = null;
    setRallySteer(0);
  };
  rallyWheel.addEventListener('pointerup', endWheel);
  rallyWheel.addEventListener('pointercancel', endWheel);

  // Look area (drag velocity, springs to zero on release).
  let lookPointer: number | null = null;
  let lookStart = { x: 0, y: 0 };
  lookEl.addEventListener('pointerdown', (event: PointerEvent) => {
    if (lookPointer !== null) return;
    event.preventDefault();
    lookPointer = event.pointerId;
    lookStart = { x: event.clientX, y: event.clientY };
    try { lookEl.setPointerCapture(event.pointerId); } catch { /* no-op */ }
  });
  lookEl.addEventListener('pointermove', (event: PointerEvent) => {
    if (event.pointerId !== lookPointer) return;
    event.preventDefault();
    look.x = clampPad((event.clientX - lookStart.x) / 60);
    look.y = clampPad(-(event.clientY - lookStart.y) / 60);
  });
  const endLook = (event: PointerEvent): void => {
    if (event.pointerId !== lookPointer) return;
    lookPointer = null;
    look.x = 0;
    look.y = 0;
  };
  lookEl.addEventListener('pointerup', endLook);
  lookEl.addEventListener('pointercancel', endLook);

  // Buttons (hold to press, pointer plus keyboard).
  const setButton = (id: PadButtonId, pressed: boolean): void => {
    const next = Boolean(pressed);
    if ((buttons[id] === true) === next) return;
    buttons[id] = next;
    const el = buttonEls.get(id);
    if (el) el.setAttribute('aria-pressed', String(id === 'pause' ? isPaused || next : next));
    if (next && vibrationEnabled && 'vibrate' in navigator) navigator.vibrate?.(id === 'pause' ? 18 : 12);
    sendNow();
  };
  const pulseButton = (id: PadButtonId): void => {
    setButton(id, true);
    window.setTimeout(() => setButton(id, false), 120);
  };
  for (const id of PAD_BUTTONS) {
    const el = buttonEls.get(id);
    if (!el) continue;
    el.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      try { el.setPointerCapture(event.pointerId); } catch { /* no-op */ }
      setButton(id, true);
    });
    const release = (): void => setButton(id, false);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('keydown', (event: KeyboardEvent) => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) setButton(id, true);
    });
    el.addEventListener('keyup', (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') setButton(id, false);
    });
  }
  resumeBtn.addEventListener('click', () => pulseButton('pause'));
  vibrateBtn.addEventListener('click', () => {
    vibrationEnabled = !vibrationEnabled;
    vibrateBtn.setAttribute('aria-pressed', String(vibrationEnabled));
    vibrateBtn.textContent = vibrationEnabled ? 'Vibration on' : 'Vibration off';
    if (vibrationEnabled && 'vibrate' in navigator) navigator.vibrate?.(12);
  });

  // Tilt is proportional and steering-only. On iOS, both controls request
  // permission directly inside the user's tap gesture.
  const onOrientation = (event: DeviceOrientationEvent): void => {
    lastTilt = { beta: event.beta, gamma: event.gamma };
    if (tiltEnabled) tilt.steer = tiltToSteer(event.gamma, tiltBaseline.gamma);
  };
  const setTilt = (enabled: boolean): void => {
    tiltEnabled = enabled;
    root.dataset.tilt = enabled ? 'on' : 'off';
    tiltBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    tiltBtn.textContent = enabled ? 'Tilt on' : 'Tilt off';
    if (!enabled) calibrateBtn.textContent = 'Calibrate';
    if (enabled) window.addEventListener('deviceorientation', onOrientation);
    else {
      window.removeEventListener('deviceorientation', onOrientation);
      tilt.steer = 0;
    }
  };
  const enableTilt = async (): Promise<boolean> => {
    if (typeof DeviceOrientationEvent === 'undefined') {
      setError('Tilt sensors are not available here. The touch controls still work.');
      return false;
    }
    const request = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (typeof request === 'function') {
      try {
        const state = await request.call(DeviceOrientationEvent);
        if (state !== 'granted') {
          setError('Tilt permission was not granted. The touch controls still work.');
          return false;
        }
      } catch {
        setError('Tilt permission was not granted. The touch controls still work.');
        return false;
      }
    }
    setTilt(true);
    setError('');
    return true;
  };
  tiltBtn.addEventListener('click', () => {
    if (tiltEnabled) setTilt(false);
    else void enableTilt();
  });
  calibrateBtn.addEventListener('click', () => {
    void (async () => {
      if (!tiltEnabled && !(await enableTilt())) return;
      const deadline = performance.now() + 700;
      while (lastTilt.gamma === null && performance.now() < deadline) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 40));
      }
      if (lastTilt.gamma === null) {
        setError('Tilt sensor is not reporting yet. Hold the phone steady and tap Calibrate again.');
        return;
      }
      tiltBaseline = { beta: lastTilt.beta ?? 0, gamma: lastTilt.gamma };
      tilt.steer = 0;
      calibrateBtn.textContent = 'Calibrated';
      window.setTimeout(() => { if (!disposed && tiltEnabled) calibrateBtn.textContent = 'Calibrate'; }, 1400);
      setError('');
    })();
  });

  root.querySelector<HTMLButtonElement>('.pad-phone-create-answer')!.addEventListener('click', () => void createAnswer());
  root.querySelector<HTMLButtonElement>('.pad-phone-show-answer-qr')!.addEventListener('click', () => {
    if (!answerBox.value) {
      setError('Create an answer first.');
      return;
    }
    answerQr.show(answerBox.value);
    setError('');
  });
  root.querySelector<HTMLButtonElement>('.pad-phone-scan-offer')!.addEventListener('click', () => {
    stopScan?.();
    stopScan = createSignalQrScanner(root, code, (signal) => {
      if (signal.type !== 'offer') {
        setError('That QR contains an answer, not an offer.');
        return false;
      }
      offerBox.value = encodeSignal(signal);
      void createAnswer();
      return true;
    });
  });
  root.querySelector<HTMLButtonElement>('.pad-phone-copy-answer')!.addEventListener('click', () => {
    if (!answerBox.value) {
      setError('Create an answer first.');
      return;
    }
    void copyText(answerBox.value).then((ok) => setError(ok ? '' : 'Copy failed. Select the answer text to copy it.'));
  });
  root.querySelector<HTMLButtonElement>('.pad-phone-disconnect')!.addEventListener('click', () => {
    closeConnection();
    answerBox.value = '';
    setStatus('disconnected', 'Disconnected');
  });
  root.addEventListener('contextmenu', (event: Event) => event.preventDefault());

  mount.append(root);
  if (!code) {
    setStatus('disconnected', 'No room code — open the link from the PC QR code');
  }

  return {
    code,
    element: root,
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      window.clearInterval(sendTimer);
      window.removeEventListener('deviceorientation', onOrientation);
      closeConnection();
      if (bus) {
        try { bus.close(); } catch { /* already closed */ }
        bus = null;
      }
      root.remove();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Auto-init (phone page and pad.html host; no-op elsewhere)           */
/* ------------------------------------------------------------------ */

/**
 * Mount the right pad surface for this URL:
 * - ?pad=CODE present: phone remote.
 * - pad.html without a code (or ?padhost): PC host panel.
 * - Any other page: null (the integrator mounts the host via attachPadHost).
 */
export function autoInitPad(): PadHost | PadPhone | null {
  if (typeof document === 'undefined' || typeof location === 'undefined') return null;
  if (document.querySelector('.pad-host, .pad-phone')) return null;
  const params = new URLSearchParams(location.search);
  const code = parsePadCode(params);
  if (code || params.has('pad')) return createPadPhone({ code: code ?? '' });
  const isPadPage = location.pathname.endsWith('pad.html');
  const wantsHost = params.has('padhost');
  if (isPadPage || wantsHost) return createPadHost();
  return null;
}
