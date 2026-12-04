/**
 * Manual listen-then-Continue hook for the brochure stop. Pure logic: no DOM, no THREE, no audio.
 *
 * Rules (TOUR_BRIEF section 3, binding):
 * - On arrival the captions show at once and the stop does not advance by itself.
 * - Continue enables when the narration ends OR after 12 s, whichever comes first.
 * - Space and Enter trigger Continue, but only once it is enabled. Nothing auto-advances.
 * - Audio failure never blocks: if narration fails or never starts, the 12 s cap still enables Continue.
 */

export const CAP_SECONDS = 12;
export const CONTINUE_KEYS = Object.freeze(['Enter', ' ', 'Spacebar']);

/** Maps a KeyboardEvent.key to a tour action, or null. */
export function keyToAction(key) {
  return CONTINUE_KEYS.includes(key) ? 'continue' : null;
}

/** Walk-up trigger: true when the visitor stands within `radius` metres of the display (x/z plane). */
export function isWalkUpInRange(player, display, radius = 3) {
  const dx = player.x - display.x;
  const dz = player.z - display.z;
  return Math.hypot(dx, dz) <= radius;
}

/**
 * @param {object} [opts]
 * @param {number} [opts.capSeconds=12]   time after which Continue enables regardless of audio.
 * @param {string} [opts.caption='']      caption shown at once on arrival.
 * @param {(() => void)} [opts.onContinue] called once, when the visitor presses Continue while enabled.
 */
export function createBrochureStop(opts = {}) {
  const capSeconds = Number.isFinite(opts.capSeconds) ? opts.capSeconds : CAP_SECONDS;
  const caption = String(opts.caption ?? '');
  const onContinue = typeof opts.onContinue === 'function' ? opts.onContinue : () => {};

  let phase = 'idle'; // idle -> listening -> ready -> done
  let elapsed = 0;
  let audio = 'none'; // none | playing | ended | failed
  let reason = null; // why Continue enabled: 'narration' | 'cap'

  function enable(why) {
    if (phase === 'listening') {
      phase = 'ready';
      reason = why;
    }
  }

  return {
    /** Arrive at the display: captions show now, Continue stays disabled. */
    arrive() {
      if (phase !== 'idle') return;
      phase = 'listening';
      if (audio === 'ended') enable('narration');
    },
    /** Audio started playing the narration. */
    narrationStarted() {
      if (phase === 'listening' && audio === 'none') audio = 'playing';
    },
    /** Narration reached its end. Enables Continue. */
    narrationEnded() {
      if (audio === 'failed') return;
      audio = 'ended';
      enable('narration');
    },
    /** Audio could not load or play. Does not enable Continue; the cap still does. */
    narrationFailed() {
      if (audio === 'ended') return;
      audio = 'failed';
    },
    /** Advance the clock by dt seconds (negative or NaN values are ignored). */
    tick(dt) {
      if (phase !== 'listening') return;
      const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
      elapsed += step;
      if (elapsed >= capSeconds) enable('cap');
    },
    /**
     * A key or button press. Returns 'continue' when the stop advanced, otherwise 'ignored'.
     * Pressing before Continue is enabled does nothing.
     */
    press(action) {
      if (action !== 'continue') return 'ignored';
      if (phase !== 'ready') return 'ignored';
      phase = 'done';
      onContinue();
      return 'continue';
    },
    get phase() { return phase; },
    get elapsed() { return elapsed; },
    get audio() { return audio; },
    get enableReason() { return reason; },
    get canContinue() { return phase === 'ready'; },
    get caption() { return caption; },
    get capSeconds() { return capSeconds; },
  };
}
