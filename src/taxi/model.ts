/**
 * TAXI MODEL — pure game logic for the Mexico taxi mode (Day of the Dead skin).
 *
 * No DOM, no Three.js, no network: the PC game (game.ts), the phone pad
 * (pad-taxi.ts) and the tests all share this model. The taxi drives an
 * endless cempasuchil-lined route while a passenger fare asks maths
 * questions. Answers are typed on the phone keypad (or on the keyboard,
 * which stays the default input) while the PC keeps showing the road.
 *
 * Everything here is deterministic: the same question id always yields the
 * same question, and the physics step only depends on its inputs.
 */

/* ------------------------------------------------------------------ */
/* Tuning constants (metres, seconds)                                  */
/* ------------------------------------------------------------------ */

export const TAXI_PHYSICS = Object.freeze({
  /** Cruise speed cap in m/s. */
  maxSpeed: 34,
  /** Speed cap while the marigold boost is active in m/s. */
  boostMax: 42,
  /** Forward acceleration under full gas in m/s^2. */
  accel: 11,
  /** Forward acceleration under full gas during a boost in m/s^2. */
  boostAccel: 15,
  /** Braking deceleration in m/s^2. */
  brakeDecel: 24,
  /** Rolling drag per second (fraction of speed lost each second). */
  rollDrag: 0.55,
  /** Extra deceleration in m/s^2 once the wheels touch the curb. */
  offRoadDrag: 8,
  /** Lateral (road-width) units per second at full steering and speed. */
  turnRate: 1.15,
  /** The road runs one unit each side of the centre line. */
  roadHalfWidth: 1,
  /** Hard curb: the taxi cannot steer further out than this. */
  curbLimit: 1.35,
});

/** A correct answer keeps the marigold boost alive this long (seconds). */
export const BOOST_SECONDS = 2.5;
/** Feedback banner length after an answer (seconds). */
export const FEEDBACK_SECONDS = 1.4;
/** The route is complete after this many correct fares. */
export const ROUTE_FARES = 8;
/** A roadside checkpoint arch every this many metres. */
export const CHECKPOINT_METRES = 250;
/** The phone keypad accepts at most this many characters. */
export const MAX_ANSWER_LENGTH = 4;

/* ------------------------------------------------------------------ */
/* Maths questions                                                     */
/* ------------------------------------------------------------------ */

export interface TaxiQuestion {
  /** Stable id; the same id always rebuilds the same question. */
  id: number;
  /** Prompt shown on the road sign and the phone, e.g. "7 x 8". */
  prompt: string;
  /** Integer answer; can be negative (the keypad has a minus key). */
  answer: number;
}

/** Small deterministic generator (numeric LCG) seeded from the question id. */
function seededRandom(seed: number): () => number {
  let s = (Math.floor(seed) * 2654435761 + 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Build fare question `id` deterministically: integer addition, subtraction
 * and multiplication with school-sized numbers. Subtraction can go negative
 * so the minus key on the keypad is real.
 */
export function makeTaxiQuestion(id: number): TaxiQuestion {
  const safeId = Number.isFinite(id) ? Math.max(0, Math.floor(id)) : 0;
  const rng = seededRandom(safeId);
  const pick = (n: number): number => Math.floor(rng() * n);
  const kind = pick(3);
  if (kind === 0) {
    const a = 12 + pick(78);
    const b = 12 + pick(78);
    return { id: safeId, prompt: `${a} + ${b}`, answer: a + b };
  }
  if (kind === 1) {
    const a = pick(80);
    const b = 1 + pick(90);
    return { id: safeId, prompt: `${a} - ${b}`, answer: a - b };
  }
  const a = 2 + pick(8);
  const b = 2 + pick(8);
  return { id: safeId, prompt: `${a} x ${b}`, answer: a * b };
}

/* ------------------------------------------------------------------ */
/* Answer typing (shared by the phone keypad and the keyboard)         */
/* ------------------------------------------------------------------ */

/** Keys the math keypad sends. The keyboard maps onto the same set. */
export type TaxiAnswerKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '-' | 'backspace' | 'clear' | 'enter';

export const TAXI_ANSWER_KEYS: readonly TaxiAnswerKey[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', 'backspace', 'clear', 'enter',
];

export function isTaxiAnswerKey(key: unknown): key is TaxiAnswerKey {
  return typeof key === 'string' && (TAXI_ANSWER_KEYS as readonly string[]).includes(key);
}

/**
 * Map a DOM KeyboardEvent.key onto a keypad key.
 * Digits, '-', '_' (minus on many layouts), Backspace, Enter, Delete and
 * Escape map; everything else returns null and stays untouched.
 */
export function taxiKeyFromKeyboard(key: string): TaxiAnswerKey | null {
  if (key >= '0' && key <= '9') return key as TaxiAnswerKey;
  if (key === '-' || key === '_') return '-';
  if (key === 'Backspace') return 'backspace';
  if (key === 'Enter') return 'enter';
  if (key === 'Delete' || key === 'Escape') return 'clear';
  return null;
}

export interface AnswerKeyResult {
  /** The answer string after the key. */
  typed: string;
  /** True when the key asked for a submit (the 'enter' key with content). */
  submit: boolean;
  /** False when the key was ignored (buffer full, stray minus, empty submit). */
  applied: boolean;
}

/**
 * Apply one keypad key to a typed answer string. Pure: in, out.
 * Minus is only allowed as the first character, the buffer holds at most
 * MAX_ANSWER_LENGTH characters, and 'enter' submits anything non-empty.
 */
export function applyAnswerKey(typed: string, key: TaxiAnswerKey): AnswerKeyResult {
  // Sanitize whatever the caller holds: a buffer is an optional minus plus
  // at most MAX_ANSWER_LENGTH - 1 digits, or that many digits without a sign.
  const current = /^(-\d{0,3}|\d{0,4})$/.test(typed) ? typed : '';
  if (key === 'clear') return { typed: '', submit: false, applied: current !== '' };
  if (key === 'backspace') {
    if (!current) return { typed: '', submit: false, applied: false };
    return { typed: current.slice(0, -1), submit: false, applied: true };
  }
  if (key === 'enter') {
    const usable = current !== '' && current !== '-';
    return { typed: current, submit: usable, applied: usable };
  }
  if (key === '-') {
    if (current.startsWith('-') || current.length >= MAX_ANSWER_LENGTH) {
      return { typed: current, submit: false, applied: false };
    }
    if (current === '') return { typed: '-', submit: false, applied: true };
    return { typed: current, submit: false, applied: false };
  }
  // Digit 0-9.
  if (current.length >= MAX_ANSWER_LENGTH) return { typed: current, submit: false, applied: false };
  return { typed: current + key, submit: false, applied: true };
}

/** Parse a typed answer into an integer. Returns null when it is not one. */
export function parseAnswer(typed: string): number | null {
  if (!/^(-\d{1,3}|\d{1,4})$/.test(typed)) return null;
  const value = Number(typed);
  return Number.isInteger(value) ? value : null;
}

/**
 * Render a typed answer for a small display: '_' marks the next digit.
 * Shared by the phone keypad (pad-taxi.ts) and the PC HUD (game.ts).
 */
export function formatAnswerForHud(typed: string): string {
  const clean = /^(-\d{0,3}|\d{0,4})$/.test(typed) ? typed : '';
  return clean.length < MAX_ANSWER_LENGTH ? `${clean}_` : clean;
}

/* ------------------------------------------------------------------ */
/* Taxi state                                                          */
/* ------------------------------------------------------------------ */

export interface TaxiControls {
  /** Wheel angle: -1 (left) .. 1 (right). */
  steer: number;
  /** Gas pedal: 0 (released) .. 1 (floored). */
  gas: number;
  /** Brake pedal: 0 (released) .. 1 (pressed). */
  brake: number;
  /** Horn button held. */
  horn: boolean;
}

export interface TaxiState {
  /** Metres travelled along the route. */
  distance: number;
  /** Lateral position in road-half-widths: 0 is the centre line. */
  lateral: number;
  /** Forward speed in m/s. */
  speed: number;
  /** Current wheel angle after smoothing. */
  steer: number;
  /** Pedal and horn state as last applied. */
  gas: number;
  brake: number;
  horn: boolean;
  /** How many times the horn has been honked (rising edges). */
  honks: number;
  /** Score: fare bonuses plus checkpoint and distance credit. */
  score: number;
  /** Correct answers so far. */
  solved: number;
  /** Wrong submissions so far. */
  missed: number;
  /** The fare question currently being asked. */
  question: TaxiQuestion;
  /** The answer being typed on the phone (or keyboard). */
  typed: string;
  /** Banner state after a submission. */
  feedback: 'none' | 'correct' | 'wrong';
  /** Seconds left on the feedback banner. */
  feedbackTimer: number;
  /** Seconds left on the marigold boost. */
  boostTimer: number;
  /** Checkpoint arches passed (distance / CHECKPOINT_METRES). */
  checkpoint: number;
  /** Seconds since the route started. */
  elapsed: number;
  /** True once ROUTE_FARES correct answers are in. */
  routeDone: boolean;
  /** Monotonic question counter (question ids). */
  questionCounter: number;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

/** Fresh state at the start of a route. `seed` picks the first question. */
export function createTaxiState(seed = 0): TaxiState {
  return {
    distance: 0,
    lateral: 0,
    speed: 0,
    steer: 0,
    gas: 0,
    brake: 0,
    horn: false,
    honks: 0,
    score: 0,
    solved: 0,
    missed: 0,
    question: makeTaxiQuestion(seed),
    typed: '',
    feedback: 'none',
    feedbackTimer: 0,
    boostTimer: 0,
    checkpoint: 0,
    elapsed: 0,
    routeDone: false,
    questionCounter: seed,
  };
}

/** Speed in whole km/h for the HUD. */
export function taxiSpeedKmh(state: TaxiState): number {
  return Math.round(state.speed * 3.6);
}

/**
 * Advance the taxi by `dt` seconds under `controls`.
 * Gas accelerates, brake decelerates, rolling drag always bleeds speed,
 * steering drifts the taxi across the road proportionally to speed, and
 * touching the curb outside the road costs extra speed. Deterministic.
 */
export function stepTaxi(state: TaxiState, dt: number, controls: Partial<TaxiControls> = {}): void {
  const step = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
  const steer = clamp(Number.isFinite(controls.steer) ? (controls.steer as number) : state.steer, -1, 1);
  const gas = clamp(Number.isFinite(controls.gas) ? (controls.gas as number) : state.gas, 0, 1);
  const brake = clamp(Number.isFinite(controls.brake) ? (controls.brake as number) : state.brake, 0, 1);
  const horn = controls.horn ?? state.horn;

  state.steer = steer;
  state.gas = gas;
  state.brake = brake;
  if (horn && !state.horn) state.honks += 1;
  state.horn = horn;

  const boosting = state.boostTimer > 0;
  const accel = gas * (boosting ? TAXI_PHYSICS.boostAccel : TAXI_PHYSICS.accel);
  state.speed += accel * step;
  state.speed -= brake * TAXI_PHYSICS.brakeDecel * step;
  state.speed -= state.speed * TAXI_PHYSICS.rollDrag * step;

  const offRoad = Math.abs(state.lateral) > TAXI_PHYSICS.roadHalfWidth + 0.05;
  if (offRoad) state.speed -= TAXI_PHYSICS.offRoadDrag * step;

  const speedCap = boosting ? TAXI_PHYSICS.boostMax : TAXI_PHYSICS.maxSpeed;
  state.speed = clamp(state.speed, 0, speedCap);

  // Steering scales with speed: a stopped taxi stays put, and the feel gets
  // livelier as the route picks up.
  const speedFactor = state.speed / TAXI_PHYSICS.maxSpeed;
  state.lateral += steer * TAXI_PHYSICS.turnRate * speedFactor * step;
  state.lateral = clamp(state.lateral, -TAXI_PHYSICS.curbLimit, TAXI_PHYSICS.curbLimit);

  state.distance += state.speed * step;
  state.elapsed += step;
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - step);
  if (state.feedbackTimer > 0) {
    state.feedbackTimer = Math.max(0, state.feedbackTimer - step);
    if (state.feedbackTimer === 0) state.feedback = 'none';
  }

  state.checkpoint = Math.floor(state.distance / CHECKPOINT_METRES);
}

/** Type one keypad/keyboard key into the state and judge on 'enter'. */
export function pressTaxiKey(state: TaxiState, key: TaxiAnswerKey): AnswerKeyResult {
  const result = applyAnswerKey(state.typed, key);
  state.typed = result.typed;
  if (result.submit) submitTaxiAnswer(state);
  return result;
}

/**
 * Judge the typed answer against the current fare question.
 * Correct: score up, next question, marigold boost. Wrong: the same question
 * stays up so the student can try again.
 */
export function submitTaxiAnswer(state: TaxiState): boolean {
  const value = parseAnswer(state.typed);
  const correct = value !== null && value === state.question.answer;
  if (correct) {
    state.solved += 1;
    state.score += 100 + Math.round(state.speed);
    state.feedback = 'correct';
    state.feedbackTimer = FEEDBACK_SECONDS;
    state.boostTimer = BOOST_SECONDS;
    state.questionCounter += 1;
    state.question = makeTaxiQuestion(state.questionCounter);
    state.typed = '';
    if (state.solved >= ROUTE_FARES) state.routeDone = true;
  } else {
    state.missed += 1;
    state.feedback = 'wrong';
    state.feedbackTimer = FEEDBACK_SECONDS;
  }
  return correct;
}

/**
 * Merge keyboard-held controls with pad controls. Keyboard stays default:
 * both sources add on top of each other and are clamped, so releasing one
 * never silences the other.
 */
export function mergeTaxiControls(keyboard: Partial<TaxiControls>, pad: Partial<TaxiControls>): TaxiControls {
  return {
    steer: clamp((keyboard.steer ?? 0) + (pad.steer ?? 0), -1, 1),
    gas: clamp(Math.max(keyboard.gas ?? 0, pad.gas ?? 0), 0, 1),
    brake: clamp(Math.max(keyboard.brake ?? 0, pad.brake ?? 0), 0, 1),
    horn: (keyboard.horn ?? false) || (pad.horn ?? false),
  };
}
