# Game CD in the Academic Tour — integration contract (for Lane 12)

Owner of game launch and academic interactions: **Lane 12**. This document states the
interface the tour finale relies on. It does not copy or replace Lane 12's code.

## Current path (main application, chooser → Academic Tour)

1. Chooser button `academic-tour` → `startAcademicTour()` sets `tourMode = 'academic-tour'`.
2. `beginAcademicTour()` plays the film (`tour2Director.start({afterFilm:'hold'})`), then the
   playroom cut runs (`pendingPlayroomEntry`).
3. In the playroom, `syncContextAction()` shows `#playroom-cd-chip` ("Inspect game disc") and the
   "Play DDE 6 on PS5" action.
4. Chip → `openCdModal()`. Its `#cd-insert-ps5` button:
   - `tourMode === 'academic-tour'` → `openAcademicRallyModal()` (iframe `/maths-rally.html?tour=academic`);
   - otherwise → `openPs5Game()`.
5. The rally posts `math-bridge-complete` (same origin). The listener enables `#math-bridge-done`.
6. `#math-bridge-done` sets `academicBridgeDone = true` and calls `advanceAcademicTour()`.

## What this lane supplies (and only this)

| Element | Where | Purpose |
|---|---|---|
| `createAcademicTourFlow({rallyDone})` | `src/academic-tour-flow.mjs` | Stage order: rally → film room → video → finale. Decides normal completion. |
| `academicTour.begin()` | `beginAcademicTour()` | Each entry starts at the rally; `academicBridgeDone` is reset. |
| `advanceAcademicTour()` | `src/main.ts` | Calls `academicTour.advance()` and opens the next stop. Opens the finale only after the video. |
| `showAcademicTourFinale()` | `src/main.ts` | Academic summary with thank-you, restart, presentation, return to walking, exit. |

The rally predicate is `() => academicBridgeDone`. The flow never opens the rally or the CD itself.

## Lane 12 must keep

- `tourMode === 'academic-tour'` as the signal that the CD insert belongs to the Academic Tour.
- The `math-bridge-complete` message contract from `maths-rally.html` (origin-checked).
- `#math-bridge-done` setting `academicBridgeDone = true` before calling `advanceAcademicTour()`.
- No direct call to the finale; only the flow decides completion.
- The Game CD chip stays visible in the playroom (`tests/disc-chip-fix.test.mjs`).

## Open dependencies (Lane 12 to decide; not changed here)

1. **Dialog Escape.** The theater and video dialogs close on Escape without calling
   `advanceAcademicTour()`. The visitor can then reopen the chip. Lane 12 should route dialog
   `cancel` through the same advance, or keep Escape inert.
2. **Stage guard.** If the rally's done button fires while the flow is past `rally` (for example
   after a reopen), `advance()` moves on from the current stage. A stage-specific call from the
   rally (`academicTour.advance()` only when `stage === 'rally'`) would make this exact.
3. **Browser check pending.** Chip visibility, rally iframe load, and the done button enabling
   are not verified in a browser from this lane.

## Tests that guard this contract

- `tests/academic-tour-flow.test.mjs` (order, finale only after video, repeated entry, exit, rally untouched).
- `tests/disc-chip-fix.test.mjs` (chip logic).
- `tests/tour2-finale.test.mjs` (`afterFilm:'hold'` and the playroom cut).
