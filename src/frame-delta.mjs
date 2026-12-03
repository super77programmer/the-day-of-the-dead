// Shared frame-delta clamp for the driving games.
//
// The physics steps of every drive game are integrated against the frame delta,
// so a long frame (a backgrounded tab, a stalled asset load, a slow machine)
// must never be integrated whole: the car would jump across the road or the
// timer would race ahead. The clamp keeps one step inside the range the
// handling model was tuned for.

/** Longest frame delta the driving games integrate in a single step. */
export const MAX_FRAME_DELTA = 0.05;

/**
 * Clamp a raw animation-frame delta into the range the physics expects.
 *
 * @param {number} seconds raw delta between two animation frames
 * @param {{max?: number, min?: number}} [options]
 * @returns {number} a finite delta inside [min, max]
 */
export function clampFrameDelta(seconds, { max = MAX_FRAME_DELTA, min = 0 } = {}) {
  if (!Number.isFinite(seconds)) return min;
  return Math.min(max, Math.max(min, seconds));
}
