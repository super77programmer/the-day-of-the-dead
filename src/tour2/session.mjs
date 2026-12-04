/**
 * The tour session — one place that knows what the tour is doing right now.
 *
 * Four things used to be tracked in four different places, and none of them
 * agreed:
 *
 *  - **pointer intent** lived in `main.ts` as a bare `lastPointerX/lastPointerY`
 *    pair. The sample taken *before* the pointer entered a control was still the
 *    baseline when the pointer left it, so the first movement after leaving the
 *    "Continue tour" button looked like a large jump and raised a one-second
 *    hold. That hold paused the tour the visitor never asked to pause.
 *  - **tour identity** (which stop the tour is at, what phase it is in) was
 *    implied by whichever module happened to be running.
 *  - **framing and lettering** — how much the camera may move at this place, and
 *    what the place says — were authored in two places that did not know about
 *    each other.
 *  - **camera ownership** was whatever wrote to the camera last. The camera has
 *    several systems that can each decide where it should be (the guided rail,
 *    the mode glide, the handheld lane, the reading view, the vista fly-over,
 *    the escort and the finale), and a late writer could undo an earlier one.
 *
 * This module holds the tour's own state — identity, pointer intent, framing,
 * lettering, choreography — and *observes* the camera rather than owning it.
 * The world owns the camera; this module is the tour's view of it. That is why
 * there is no second arbiter here: two arbiters would be two answers to "who
 * owns the camera right now", which is the problem this module exists to fix.
 *
 * It is deliberately free of Three.js and the DOM: the same module runs in the
 * browser, in the node test-suite and in the headless recovery audit.
 */

import {
  CAMERA_RESET_REASONS,
  TOUR_CAMERA_OWNER,
  createPointerIntent,
} from '../camera/tour-camera.mjs';
import {
  CELEBRATION,
  FRAMING_KIND,
  celebrationTransition,
  framingFor,
  framingScale,
  revealFrame,
} from './choreography.mjs';
import {LETTERING_COPY} from '../world/lettering-copy.mjs';

/** The phases a tour session can be in. */
export const TOUR_PHASE = {
  IDLE: 'idle',
  ARRIVAL: 'arrival',
  TOUR: 'tour',
  HELD: 'held',
  PAUSED: 'paused',
  COMPLETE: 'complete',
};

/** A frozen snapshot of the tour's identity. */
const snapshot = (stopId, progress, phase) => Object.freeze({ stopId, progress, phase });

/**
 * The camera as the tour sees it.
 *
 * The world is the only writer of the camera, so the session reads it rather
 * than keeping a second opinion. Before the world exists (or in a headless
 * test) the session reports the neutral rail state and records nothing.
 */
const NEUTRAL_CAMERA = Object.freeze({
  owner: TOUR_CAMERA_OWNER.RAIL,
  resets: 0,
  unintended: 0,
});

/**
 * @param {{
 *   now?:()=>number,
 *   minDistance?:number,
 *   holdMs?:number,
 *   staleMs?:number,
 *   onIdentity?:(identity:{stopId:string;progress:number;phase:string})=>void,
 *   onPhase?:(phase:string)=>void,
 *   onReset?:(reason:string)=>void,
 * }} [options]
 */
export function createTourSession(options = {}) {
  const {
    now = () => Date.now(),
    minDistance = 1.5,
    holdMs = 1000,
    staleMs = 400,
    onIdentity,
    onPhase,
    onReset,
  } = options;

  const pointer = createPointerIntent({ minDistance, holdMs, staleMs, now });

  let identity = snapshot('', 0, TOUR_PHASE.IDLE);
  let identityChanges = 0;
  let boundaryCrossings = 0;
  let pointerHolds = 0;
  let resets = 0;

  /** The world's camera, once the world exists. */
  let camera = null;

  const publish = () => onIdentity?.(identity);

  const session = {
    /** The tour's identity: which stop, how far, which phase. */
    get identity() { return identity; },
    /** The stop the tour is at ('' before the first stop). */
    get stopId() { return identity.stopId; },
    /** How far along the route the tour is (0..1). */
    get progress() { return identity.progress; },
    /** Which phase the tour is in. */
    get phase() { return identity.phase; },
    /** How many times the tour changed stop or phase. */
    get identityChanges() { return identityChanges; },
    /** How many times the pointer crossed a control boundary. */
    get boundaryCrossings() { return boundaryCrossings; },
    /** How many pointer gestures raised a hold. */
    get pointerHolds() { return pointerHolds; },
    /** How many camera resets the tour recorded. */
    get resets() { return resets; },
    /** Who owns the camera, as the world reports it. */
    get owner() { return camera?.ownership().owner ?? NEUTRAL_CAMERA.owner; },
    /** The camera resets the world has recorded. */
    get cameraResets() { return camera?.ownership().resets ?? NEUTRAL_CAMERA.resets; },
    /** The camera resets the world recorded with no known reason. */
    get unintendedResets() { return camera?.ownership().unintended ?? NEUTRAL_CAMERA.unintended; },
    /** The pointer tracker (intent, holds). */
    get pointer() { return pointer; },

    /**
     * Watch the world's camera.
     *
     * `source` must expose `ownership()` returning
     * `{owner, resets, unintended}` and `recordReset(reason)`. Passing null
     * detaches the session and returns it to the neutral rail state.
     */
    bindCamera(source) {
      camera = source ?? null;
      return camera;
    },

    /**
     * Move the tour to a stop. This is the only thing that may change the
     * identity: pointer movement, hovering and control boundaries never do.
     */
    setStop(stopId, progress = identity.progress, phase = identity.phase) {
      const next = snapshot(stopId, progress, phase);
      if (next.stopId === identity.stopId && next.phase === identity.phase) {
        // Only the distance along a known stop changed; that is progress, not a
        // new identity, and it must not count as one.
        identity = next;
        publish();
        return identity;
      }
      identity = next;
      identityChanges++;
      publish();
      return identity;
    },

    /**
     * The tour's distance along its current stop.
     *
     * This is progress, not identity: the tour is still at the same place, so
     * it does not count as a change of identity.
     */
    setProgress(value) {
      if (value === identity.progress) return identity.progress;
      identity = snapshot(identity.stopId, value, identity.phase);
      publish();
      return identity.progress;
    },

    /** Change only the phase (arrival → tour → held → complete). */
    setPhase(phase) {
      if (phase === identity.phase) return identity;
      identity = snapshot(identity.stopId, identity.progress, phase);
      identityChanges++;
      onPhase?.(phase);
      publish();
      return identity;
    },

    /**
     * Record a pointer sample. `overControl` says whether the pointer is over a
     * tour control. Returns true when the sample raised a hold.
     *
     * A sample that crosses a control boundary is never a gesture: the pointer
     * did not move, it only entered or left a button.
     */
    pointerMove(x, y, overControl = false) {
      const before = pointer.overControl;
      const held = pointer.move(x, y, overControl);
      if (before !== pointer.overControl) boundaryCrossings++;
      if (held) pointerHolds++;
      return held;
    },

    /** The pointer button went down or up. */
    pointerPress(down) { pointer.press(down); },

    /** Forget the pointer baseline (a new device, a modal, a mode change). */
    resetPointer() { pointer.reset(); },

    /** Drop a pending hold without forgetting the baseline. */
    clearPointerHold() { pointer.clearHold(); },

    /**
     * Record a camera reset. The reason must be one of the known reasons; a
     * reset without one is counted as unintended by the world, which is exactly
     * what the recovery audit asserts against.
     */
    recordReset(reason = '') {
      resets++;
      camera?.recordReset?.(reason);
      onReset?.(reason);
      return reason;
    },

    /**
     * How much the camera may move at a place.
     *
     * An interior stop allows a fraction of the exterior swing: the same dolly
     * that reads as a slow push on a street puts the lens through plaster in a
     * three-metre parlour.
     */
    framing(stopId = identity.stopId) {
      return { kind: framingFor(stopId), scale: framingScale(stopId) };
    },

    /** The scale the arrival camera move may use at a place. */
    arrivalScale(stopId = identity.stopId) { return framingScale(stopId); },

    /** The bilingual line a place says. */
    lettering(stopId = identity.stopId) {
      return LETTERING_COPY[stopId] ?? { english: '', spanish: '' };
    },

    /** The Share an Evening transition: approach, hold, or depart. */
    celebration(phase = 'hold', seconds = 0) { return celebrationTransition(phase, seconds); },

    /**
     * The Share an Evening transition, driven by the tour's own clock.
     *
     * The courtyard is the busiest place in the town and the tour passes
     * through it twice, so the camera is never guessing how long to hold: the
     * approach, the hold and the departure each have an authored duration, and
     * the phase follows from how long the tour has been there.
     */
    celebrationState(seconds = 0) {
      const elapsed = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
      if (elapsed < CELEBRATION.approachSeconds) return celebrationTransition('approach', elapsed);
      if (elapsed < CELEBRATION.approachSeconds + CELEBRATION.holdSeconds) return celebrationTransition('hold', elapsed - CELEBRATION.approachSeconds);
      if (elapsed < CELEBRATION.approachSeconds + CELEBRATION.holdSeconds + CELEBRATION.departSeconds) return celebrationTransition('depart', elapsed - CELEBRATION.approachSeconds - CELEBRATION.holdSeconds);
      return { phase: 'done', progress: 1, duration: CELEBRATION.departSeconds };
    },

    /** The authored reveal envelope for a character rig. */
    reveal(seconds, duration) { return revealFrame(seconds, duration); },

    /** Forget everything (a new visit). */
    reset() {
      identity = snapshot('', 0, TOUR_PHASE.IDLE);
      identityChanges++;
      boundaryCrossings = 0;
      pointerHolds = 0;
      resets = 0;
      camera = null;
      pointer.reset();
      publish();
    },
  };

  return session;
}

export { CAMERA_RESET_REASONS, TOUR_CAMERA_OWNER, CELEBRATION, FRAMING_KIND };
