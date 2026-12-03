/**
 * Lane 11 · pure input policy for the guided tour.
 *
 * The tour may yield to the visitor only for deliberate input: a press/drag in
 * the world, or an interaction panel that is open. Plain hover (mouseenter,
 * mouseleave, pointermove with no button) must never pause, reset or re-anchor
 * the tour, and the scene must never be driven by a music clock that has just
 * reloaded to time 0.
 */
import {playbackTime} from '../music-tour.mjs';

export const CURSOR_HOLD_MS = 1000;

/** Hover never holds the tour. Only a drag (a pressed button) outside the tour control does. */
export function pointerMoveHoldsTour({buttons = 0, overTourControl = false} = {}) {
  if (overTourControl) return false;
  return buttons > 0;
}

/** True when the tour must stay still for the current input state. */
export function cursorHoldActive({pointerIsDown = false, holdUntil = 0, now = 0, panelOpen = false, presenterOpen = false} = {}) {
  return !!(pointerIsDown || now < holdUntil || panelOpen || presenterOpen);
}

/**
 * Score time to drive the 3D scene from the concert clock.
 * States: -1 error, 0 ended, 1 playing, 2 paused, 3 loading/seeking/waiting.
 * While loading the clock reports time 0; using it would show the opening scene,
 * so the last good frame is held instead. Returns null when nothing should be set.
 */
/**
 * @param {{state:number,time:number,duration:number,rate?:number,receivedAt:number}|null|undefined} clock
 * @param {number} now
 * @param {number|null} [lastGood]
 * @returns {number|null}
 */
export function scoreTimeFromClock(clock, now, lastGood = null) {
  if (!clock || !(clock.duration > 0)) return null;
  if (clock.state === 0 || clock.state === 1 || clock.state === 2) return playbackTime(clock, now);
  return lastGood;
}

/** Leaving the browser window (no related target) ends any press that could not be released. */
export function mouseOutLeavesWindow(event) {
  return event?.relatedTarget == null;
}
