# Lane 12 integration contract — Academic Tour Game CD

**Purpose:** give Lane 12 a narrow integration surface for the existing Playroom Game CD flow. This document is a contract and handoff only; Lane 16 does not reimplement or override academic/game-launch behavior in `src/main.ts`.

## Existing behavior verified

- The Playroom Game CD and PS5 ray targets survive static-world batching.
- The Academic Tour CD action routes through the Maths Rally modal; it does not open the separate PS5 game. `node --test tests/playroom-interaction.test.mjs`: **2/2 pass**.
- The independent Tour 2 director supports Skip Intro and objective-gated advancement; a full objective-driven pass completes. `node --test tests/tour2-director.test.mjs tests/tour2-stops.test.mjs`: **7/7 pass**. This is not evidence that the main Academic Tour lifecycle was browser-verified.

## Ownership boundary

- **Lane 12 owns** the Academic Tour state machine, Game CD interaction and launch, required-stop progression, summary/completion behavior, skip/exit semantics, and return-to-menu reset.
- The main application should host Lane 12's contract and route callbacks, not maintain a second competing set of tour progression state.
- Lane 16 contributes only world landmarks/routes and the Playroom world-space scene; do not move game launch, academic content, or completion logic into Lane 16.

## Required adapter contract

Lane 12 should expose one session-scoped controller (or equivalent adapter) with these semantics:

- `start({ entry: 'academic-tour' })` — starts a fresh session at the first required stop and initializes progress exactly once.
- `onGameCdCollected()` / `onGameCdInserted()` — consume the existing Playroom actions and progress through the agreed Maths Rally launch route. The Academic Tour must not divert to the separate PS5 game.
- `onRequiredStopCompleted(stopId)` — advances only when that required stop reports success; closing a modal is not success.
- `skipIntro()` — skips only the intro presentation, never a required stop and never the completion gate.
- `exit(reason: 'explicit-exit' | 'main-menu')` — aborts/clears the active run and returns to the requested shell. It must not emit normal completion or show the thank-you summary.
- `complete()` / completion event — emitted only after the final required stop reports completion during a normal run. Only this event may display the academic summary and thank-you.
- A subsequent `start()` creates a clean new run; no previous `stage`, `academicBridgeDone`, completion flag, or stale overlay may leak across visits.

Required event order (IDs are illustrative; Lane 12 owns the canonical IDs):

`Playroom / Game CD → Maths Rally → remaining required academic stops → final required stop → normal completion → Academic Summary / thank-you`

Optional German/French media must remain optional and cannot advance or complete the required route by being opened or closed.

## Acceptance checks for Lane 12

| Scenario | Required outcome | Current status from source/test inspection |
|---|---|---|
| Normal completion | All required stops complete in order; summary and thank-you appear once, after the final required stop | Partially implemented; main flow has bridge → theatre → video. End button reaches announcement, but route lifecycle has no demonstrated completion guard |
| Skip Intro | Intro may be skipped; first required stop still begins, no thank-you | Tour 2 director unit behavior passes; main Academic Tour cross-flow not verified |
| Explicit Exit Tour | Abort to chooser/menu; no completion event or thank-you | No Academic Tour-specific explicit exit path was found in the inspected main flow |
| Return to main menu | Clears active session and returns to chooser; next entry is fresh | Not verified; Data / Files return-to-world mode retention is an existing unrelated TODO |
| Repeated entry | Starts again at Playroom/first stop with clean required-stop and completion state | Main source has module-level stage/completion variables and `startAcademicTour()` does not visibly reset them; needs Lane 12 lifecycle ownership and test |
| Close/Escape a required-stop dialog | Pause/close/abort according to contract; never silently count the stop complete | Main theatre close advances; video close calls the same advance path as the End button. This needs Lane 12 review before sign-off |

## Source observations for Lane 12

- `src/main.ts` currently has module-level `academicBridgeDone` and `academicTourStage` state.
- `advanceAcademicTour()` advances bridge → theatre → video, then announces the thank-you when invoked at video stage.
- `openTheaterModal()` wires both Continue and Close to `advanceAcademicTour()`; `openGroupVideoPlaceholder()` wires both Close and End Academic Tour to it. Those close paths do not distinguish normal completion from exit/abort.
- `startAcademicTour()` does not visibly reset the above module-level state before beginning.
- `openCdModal()` routes `Insert CD` to `openAcademicRallyModal()` when `tourMode === 'academic-tour'`; otherwise it opens the separate PS5 game.

These are handoff findings, not Lane 16 code changes. Keep the completion/exit correction with Lane 12.
