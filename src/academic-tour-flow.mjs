/**
 * ACADEMIC TOUR FLOW — the ordered required stops of the chooser's Academic Tour, and the
 * single point where its normal completion is decided.
 *
 * Order: the Playroom disc and maths rally → the film room (theater) → the group
 * video → finale. The finale is reached only by advancing past the video, never earlier, so the
 * thank-you screen cannot appear before the final required stop.
 *
 * This module owns no DOM and no game launch. `src/main.ts` opens the dialogs and calls
 * `advance()` when a stop is closed. The rally's own completion (Game CD → maths rally) stays in
 * its existing code; the host resolves the stop through the injected `rallyDone` predicate, so the
 * CD / rally implementation is not duplicated or overridden here. See
 * docs/qa/game-cd-integration-contract.md.
 */

export const ACADEMIC_TOUR_ORDER = Object.freeze(['rally', 'theater', 'video']);

/**
 * @param {{rallyDone?: () => boolean}} [options]
 */
export function createAcademicTourFlow(options = {}) {
  const rallyDone = typeof options.rallyDone === 'function' ? options.rallyDone : () => false;
  let stage = 'idle'; // idle | rally | theater | video | finale
  let runs = 0;
  let completions = 0;

  return {
    /** Current stage: idle, rally, theater, video or finale. */
    get stage() {
      return stage;
    },
    /** How many times the tour has been entered (repeated entry resets the stages). */
    get runs() {
      return runs;
    },
    /** How many times the finale has been reached. */
    get completions() {
      return completions;
    },
    /** Enter the tour from its first required stop. Safe to call again after a finale or exit. */
    begin() {
      runs += 1;
      stage = 'rally';
      return stage;
    },
    /** The host may skip the legacy Playroom game. This does not grant maths credit. */
    skipLegacyGame() {
      if (stage !== 'rally') return false;
      stage = 'theater';
      return true;
    },
    /**
     * A stop was closed. Returns `{next, reason?}`: `next` is the stage to open
     * ('theater' | 'video' | 'finale') or null when the visitor must stay on the current stop.
     */
    advance() {
      if (stage === 'rally') {
        if (!rallyDone()) return { next: null, reason: 'rally-required' };
        stage = 'theater';
        return { next: 'theater' };
      }
      if (stage === 'theater') {
        stage = 'video';
        return { next: 'video' };
      }
      if (stage === 'video') {
        stage = 'finale';
        completions += 1;
        return { next: 'finale' };
      }
      return { next: null, reason: 'not-in-tour' };
    },
    /** Leave the tour (exit, return to the main menu, or leave the playroom flow). */
    exit() {
      stage = 'idle';
      return stage;
    },
  };
}
