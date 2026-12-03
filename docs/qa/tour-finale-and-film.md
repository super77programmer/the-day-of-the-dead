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

## Tests

- `tests/tour2-finale.test.mjs` (7 tests): shadow pacer, thank-you actions, exit, keep/replay,
  film skip, `main.ts` wiring guards.
- Existing `tests/tour2-*.test.mjs` and `tests/cinematic-*.test.mjs`: 55/55 pass.
- `npx tsc --noEmit`: clean.
- `npm test` (full glob `tests/*.test.mjs`):
  - base `d367319`: 987 tests, 944 pass, 39 fail.
  - this branch: 1006 tests, 963 pass, 39 fail.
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

1. Film gate shot in the Academic Tour: caption and Marisol visible, and the HUD not overlapping the header.
2. Film bridge shot: caption legibility over the flower bridge.
3. Hand-off into the playroom: a single cut, with no flicker between the film and the playroom.
4. Academic summary with the thank-you line and *Exit the tour*, at 1366×768 and 1920×1080.
5. After *Exit the tour*: the chooser returns with no leftover overlay or dialog.
6. Free roam started from the chooser: no film and no overlay.
7. `tour2.html` preview: the 12-stop thank-you card and its three buttons.
