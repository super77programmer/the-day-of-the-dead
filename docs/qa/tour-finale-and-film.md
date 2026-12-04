# Tour finale, exit and the woman-with-lantern film

Branch: `arena/d3319d11-the-day-of-the-dead` (from `arena/remaster-r45` @ `d367319`).

The "woman with lantern" is **Marisol**, the town guide who carries a farolito and hosts the
cinematic arrival (`src/tour2/arrival.ts`, `src/tour2/guide.ts`). She is kept as the concept.

## What changed

| Problem | Cause | Fix |
|---|---|---|
| Film captions, objective panel and completion card never showed | `main.ts` mounted `<div id="tour2-hud" hidden>` | Host is visible; the director hides its own root when idle |
| World flashed when the Academic Tour started | `beginAcademicTour()` started the film **and** jumped to the playroom at once, while the director drove `world.setProgress` every frame | The film plays alone (`start({afterFilm:'hold'})`); at hand-off it stops driving the camera and the playroom cut runs once (`pendingPlayroomEntry`) |
| World flashed when free roam started | `startFreeRoam()` called `skip()`, which entered the tour and kept setting route progress | `startFreeRoam()` calls `dismiss()` (idle, no camera control) |
| Film lagged | sun shadow map re-rendered every frame | `createShadowPacer` refreshes it every 4th frame during the film only; live setting restored at the end |
| No thank-you screen or exit | the Academic Tour's summary ("Academic journey complete") had only restart, presentation and return actions | Summary now opens with a thank-you line and an **Exit the tour** button that returns to the chooser |
| No thank-you on the stop tour | completion card had no actions | The 12-stop card (preview page and `director`) has *Keep exploring*, *Walk it again*, *Exit the tour* |
| No way to skip the film | none | *Skip the film* control; reduced-motion visitors skip the film and go straight to the playroom |

Panels moved from the top corners (under the site header) to 92 px from the top.

## Academic Tour finale (this lane)

- `src/academic-tour-flow.mjs`: stage order rally → film room → video → finale. Each entry restarts at the rally; the thank-you summary opens only after the video stop.
- `src/main.ts`: `advanceAcademicTour()` and `showAcademicTourFinale()` use the flow. The rally code and the CD insert route are unchanged.
- `src/academics/classroom.lessons.ts`: `summary()` accepts optional intro copy for the chooser tour.
- `docs/qa/game-cd-integration-contract.md`: interface for Lane 12. Lane 12 owns game launch.
- `docs/qa/lane-15-startup-resource-evidence.md`: startup resource evidence for Lane 15. Lane 15 owns lifecycle changes.
- Tests: `tests/academic-tour-flow.test.mjs` (8), plus two new tests in `tests/tour2-finale.test.mjs` (Skip Intro in the held film; repeated director runs).

Browser verification is pending. The checks above are static.

## Tests

- `tests/tour2-finale.test.mjs` (7 tests): shadow pacer, thank-you actions, exit, keep/replay,
  film skip, `main.ts` wiring guards.
- Existing `tests/tour2-*.test.mjs` and `tests/cinematic-*.test.mjs`: 55/55 pass.
- `npx tsc --noEmit`: clean.
- `npm test` (full glob `tests/*.test.mjs`):
  - base `d367319`: 987 tests, 944 pass, 39 fail.
  - this branch (after the Academic Tour finale lane): 1016 tests, 973 pass, 39 fail. The failing names are identical to base.
  - The failing test names are identical in both runs. They are pre-existing: afterlife geometry and
    stairs, opera stage and curtain, mathsdrive and maths3d, Data / Files mode, light-lane, living-town budgets,
    theatre performance, and others. They are not in the tour, film, or finale code.
- `npm run build`: passes.

Pre-existing, unchanged by this branch (identical on base `d367319`):
- `npm run audit:world` fails with 1 destination failure.
- `npm run audit:budget` reports the same 9 breaches (artisan quarter, street-north, family avenue,
  crossing, actors, detail lane).

## Not done here (honest limits)

- No browser or GPU in this sandbox: frame rate, flashing and layout are **not measured**.
- The world is still built in one pass. The film does not defer textures such as
  `abuelita-portrait.jpg`; deferring them touches the runtime and is out of this lane.
- Particle density is set by the quality preset at build time; the film does not change it.
- The 12-stop objective tour (`src/tour2/director.ts`) is **not** started by the Academic Tour: the
  film hands off to the playroom, as before, so `tests/disc-chip-fix.test.mjs` (Game CD chip) still holds.
  The 12-stop tour therefore runs only from the `tour2.html` preview page. Wiring it into the app needs
  an owner decision about where the Academic Tour's content should start.

## Screenshots needed

Run `npm run dev` and open the app at `http://localhost:5173` (or the live preview). Save each
image to `docs/qa/screenshots/` with the file name shown. Browser verification is still pending;
these steps are the checklist for it.

1. **Film gate (Academic Tour)** — `docs/qa/screenshots/01-film-gate.png`
   - Steps: on the chooser, select *Academic Tour* (`data-mode="academic-tour"`). Wait for the film to start.
   - Expect: the caption and Marisol are visible; the tour HUD does not overlap the header (panels sit below 92 px).
   - Size: 1366×768.

2. **Film bridge caption** — `docs/qa/screenshots/02-film-bridge-caption.png`
   - Steps: continue the film until the flower bridge shot.
   - Expect: the caption is legible over the bridge; the *Skip the film · Saltar* control is visible and not covering the caption.

3. **Hand-off into the playroom** — `docs/qa/screenshots/03-playroom-handoff.png`
   - Steps: let the film end (or press *Skip the film*) and wait for the playroom cut.
   - Expect: a single cut from the film to the playroom, with no flicker, no black frame and no stacked overlay.
   - Capture the frame immediately after the cut.

4. **Academic summary with thank-you** — `docs/qa/screenshots/04-academic-summary-1366x768.png` and `04-academic-summary-1920x1080.png`
   - Steps: complete the required stops in order: maths rally (Game CD → *Inspect game disc* chip → insert), film room, group video. Then the summary opens.
   - Expect: the thank-you line and *Exit the tour* are visible. The summary must not appear before the video stop.
   - Capture at both sizes: 1366×768 and 1920×1080.

5. **After Exit the tour** — `docs/qa/screenshots/05-chooser-after-exit.png`
   - Steps: from the summary, select *Exit the tour* (`exit`).
   - Expect: the chooser returns with no leftover overlay, dialog or film layer. The Academic Tour dialogs are closed.

6. **Free roam with no film** — `docs/qa/screenshots/06-free-roam-no-film.png`
   - Steps: from the chooser, select *Free Roam* (`data-mode="free-roam"`).
   - Expect: no film starts and no tour overlay appears.

7. **Preview page 12-stop card** — `docs/qa/screenshots/07-tour2-thank-you-card.png`
   - Steps: open `/tour2.html`, walk all 12 stops (or use the preview's finish control).
   - Expect: the thank-you card shows its three buttons: *Keep exploring*, *Walk it again*, *Exit the tour*.
