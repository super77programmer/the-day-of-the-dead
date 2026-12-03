# R35 — Entrance & Tour Remake: Integrator Hook List

Everything ships in **new files** (`src/tour2/*`, `tour2.html`, tests). `src/main.ts` is **untouched** —
every hook below is a suggested wiring point for the integrator, with real anchors in the current code.
The preview page (`/tour2.html`, entry `src/tour2/preview.ts`) is the working reference implementation:
run `npm run dev` and open `/tour2.html` to see all hooks operating together.

Modules delivered:

| File | Exports | Role |
|---|---|---|
| `src/tour2/arrival.ts` | `sampleArrival`, `ARRIVAL_DURATION`, `ARRIVAL_GUIDE_SPOT`, `arrivalShots` | The cinematic arrival film: gate → bridge of flowers → first street reveal, ending exactly on `journeyPose(0)`. Pure data + math. |
| `src/tour2/stops.ts` | `tour2Stops`, `tour2StopPose`, `tour2StopById` | 12 tour stops with bilingual titles, objectives, guide lines and verified guide spots; every pose rides the existing guided route. |
| `src/tour2/guide.ts` | `createTour2Guide` | Marisol, the town guide: one resident rig + farolito lantern, idle animation, `placeNear` collider-aware placement. |
| `src/tour2/hud.ts` | `buildTour2Hud` | Desktop-first DOM overlay: shot captions, objective panel, guide bubble, stop dots, completion card. |
| `src/tour2/director.ts` | `createTour2Director`, `OBJECTIVE_DWELL`, `tour2StopLine` | State machine `idle → arrival → tour → complete`; camera authority during the arrival only; objective-gated advancement; events. |
| `src/tour2/preview.ts` + `tour2.html` | — | Standalone preview page (registered in `vite.config.ts` input). |

---

## H1 · Imports (one block, top of `src/main.ts` with the other world imports)

```ts
import {createTour2Director} from './tour2/director';
import {createTour2Guide} from './tour2/guide';
import {tour2Stops,tour2StopById} from './tour2/stops';
```

No `src/tour2` module imports `main.ts`, `runtime.ts`, or any app shell — the boundary is one-directional.

## H2 · Create the guide + director once, after the world exists

Anchor: the `world=createWorld(...)` / `await world.ready` block inside `prepareWorld()` (the startup
sequence that ends with `startupStage='Connecting visit controls'`).

```ts
const tour2Guide=createTour2Guide(world.qa.scene,createPalette()); // world.qa.scene is the live town scene
const tour2Director=createTour2Director({
  camera:world.camera,          // runtime already exposes the live PerspectiveCamera
  host:$('#tour2-hud')!,        // add one empty <div id="tour2-hud"> next to the other overlays in the shell markup
  guide:tour2Guide,
  // colliders:…   // optional — see H9; when omitted, the verified authored stop spots are used
  onEvent:event=>{experience.dataset.tour2=event.type==='stop-presented'||event.type==='stop-arrive'
    ?`stop:${event.stopId}`:event.type;},
});
```

Notes:
- `world.qa` (`{renderer,scene,afterlifeScene}`) already exposes the scene — no runtime change needed.
- The director's HUD is created lazily from `host`; without `host` the director still runs headless.
- `createPalette()` builds a second small palette (the guide's wrap/lantern). Cheap; alternatively
  expose the neighborhood palette in `qa` (see H9) and pass that instead.

## H3 · Drive the director from the frame loop

Anchor: right next to the existing `world.onFrame(...)` usage (the runtime exposes
`onFrame(callback(camera))` for exactly this kind of per-frame guest logic).

```ts
world.onFrame(camera=>{
  const now=performance.now()/1000;
  tour2Director.update(now,camera.position);
  if(tour2Director.state==='tour')world.setProgress(tour2Director.tourProgress());
});
```

- During the **arrival** the director owns the camera (it re-poses it every frame; the runtime's
  guided pose application must be suppressed for those ~24.5 s — simplest is `world.setMode('guided')`
  plus pausing the route cursor, or gate the runtime's pose application on
  `tour2Director.state!=='arrival'`).
- During the **tour** the director never touches the camera; it only observes `camera.position`
  (works unchanged for walk mode, guided playback and `jumpTo`).
- Reduced motion: `if(reduced.matches)tour2Director.skip()` instead of `start()`.

## H4 · Start / skip the arrival per mode

- `startAcademicTour()` / `beginAcademicTour()` (mode `academic-tour`): after the world is ready call
  `tour2Director.start({afterFilm:'hold'})` — the film plays alone, then the host takes the camera (the app
  cuts to the playroom). Use plain `start()` only when the twelve-stop tour should follow the film.
- `startFreeRoam()`: call `tour2Director.dismiss()` — the director stops driving the camera and hides
  every overlay (it does not enter the stop tour, which would fight free walking). Free roam shows no film.
- Film budget: `createShadowPacer(renderer)` (`src/tour2/film-budget.mjs`) refreshes the sun shadow on one
  frame in four during the arrival only; call `tick()` each frame and the pacer ends with the film.
- Thank-you card (end of the tour): **Keep exploring** dismisses to free roam (`tour-dismiss`), **Walk it
  again** replays the film (`tour-replay`), **Exit the tour** calls the host `onExit` (`tour-exit`).
  The film has a **Skip the film** control that jumps to stop 1 (no HUD-only skip is needed on reduced motion).
- Session persistence: `if(sessionStorage.getItem('tour2-arrival-seen'))tour2Director.skip();` and set
  the flag in the `arrival-end` event handler.

## H5 · Objective completion sources (per stop)

`tour2Director.completeActiveObjective()` returns `false` unless the visitor has *arrived* at the
current stop, so the host can call it freely from existing interactions:

| Stop (`stopId`) | Suggested existing trigger in `main.ts` |
|---|---|
| `gate`, `bridge` | arrival alone (auto-complete on `stop-arrive` if desired) |
| `street` | bakery/plaza hotspot interactions via `world.hotspots`, or the existing checkpoint panel open |
| `home` | the ofrenda hotspot (`hotspot id 'portrait'`) or any home hotspot |
| `family` | the family-room host story (`showHostStory('family')`) |
| `celebration` | courtyard band hotspot / `startConcert` |
| `plazuela` | plazuela checkpoint open (`checkpoint.open`) |
| `market` | market stall hotspot |
| `artisan-courtyard` | workshop/artisan hotspot |
| `plaza` | parade checkpoint or `#next` past the plaza |
| `cemetery` | cemetery checkpoint |
| `garden` | `startFinale(...)` (the lantern send) — call `completeActiveObjective()` in its callback |

A generic wiring: on any hotspot interaction, `tour2Director.completeActiveObjective()`.

## H6 · Retire the legacy entrance guide while tour2 is active

`setGuide(false)` (the `guideTour`/`world.setGuide` toggle around the `#guide-button` handler) — the
legacy entrance guide and Marisol otherwise stand in the same street. The tour2 guide replaces the
"guide character at the entrance" role for the whole tour; keep the legacy guide for free-roam only.

## H7 · Tour-stop UI hooks the host already owns

- `tour2Stops()` gives ordered stops with `journeyStopId` — the footer stop strip and `jumpTo(id)`
  can highlight/complete tour2 stops without new plumbing (`tour2StopById(id).number` for labels).
- `experience.dataset.tour2` (set in the H2 `onEvent`) is the QA attribute; existing QA flows read
  dataset attributes (see `host.dataset.routeClear` patterns in runtime).

## H8 · Preview page

`tour2.html` is already registered in `vite.config.ts` (`input.tour2`). It builds standalone and
loads `src/tour2/preview.ts`. If the integrator prefers a different page name or route, move the
input entry and the file — nothing else references them.

## H9 · Optional one-liners in `runtime.ts` (not required, not integrator-locked)

The runtime's public return does not currently expose the neighborhood palette or colliders, so:
- `p:world.p` in the `qa:{...}` return → lets H2 reuse the live palette instead of `createPalette()`.
- `get colliders(){return world.colliders;}` on the public return → lets H2 pass live colliders so
  the guide's `placeNear` refines placement at every stop. Without it the director falls back to the
  authored `guideAt` spots, which tests verify clear against the same world.

## H10 · Acceptance checks (already enforced by tests)

- `npm run check` — tsc green.
- `npm test` — the five `tests/tour2-*.test.mjs` suites: arrival path clearance against the real
  world, handoff equality with `journeyPose(0)`, stop/plan integrity (checkpoint ids exist, poses and
  guide spots clear), guide rig behavior, director state machine + HUD DOM, and the page/vite wiring.
- `npm run build` — `tour2.html` emitted as its own entry.
