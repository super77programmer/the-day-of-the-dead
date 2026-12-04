# Independent review: arena-api/rev2 (cut from codex/rc23-lane-candidate 41770b6)

I changed no product code. I did not merge, deploy or publish anything. This file is the only one written.
Environment: Node v22.21.1 on Linux. The baseline report used Node 24.22.1, so counts can differ slightly.
Range reviewed: `1eff841..41770b6`, which is nine commits.

| Commit | Claimed scope |
|---|---|
| 03797bc | QA fix: DDE 6 / Academic CD gating (`src/ps5-racing-game.ts`) |
| 2820223 | L21 port: grounded town and opera geometry |
| 575b65c | L10 port: procedural furnishings |
| f2ed7c2 | L18 port: tour camera ownership and hand-back |
| 8176b9d | QA fix: Afterlife batching and rally test contracts |
| 7adaffb | QA fix: Academic CD status announcement (tests only) |
| d43c1b8 | QA fix: production realm required for screenshot readiness |
| bd44435 | QA fix: Academic film handoff lands at the Playroom |
| 41770b6 | QA fix: bounded tour time and Maths 3D desktop framing |

## Defect table

I attributed each regression by running the failing file at every commit in the range, using a detached worktree.

| # | Severity | Introduced by | Suite / test | Evidence |
|---|---|---|---|---|
| D1 | High | 03797bc (QA fix, DDE 6) | `pad` #10 "phone-pad scope is explicit…" | `the PS5 game ignores phone input while Teacher Mode is active`: expected true, got false. This test passed at 1eff841. |
| D2 | High | 2820223 (L21) | `journey` #12 "walkingEyeHeight keeps the Playroom at upper-floor eye height" | Expected 5.05, got 1.75. The upper floor now reads ground-floor eye height. This passed at 1eff841. |
| D3 | High | f2ed7c2 (L18) | `afterlife-recovery` #3 "direct checkpoint handoff…" | `noteCameraReset is not defined` is thrown from the `setMode` source the test extracts. The L18 camera port references an identifier outside the extracted scope, so this may be a source-level contract break. |
| D4 | Medium | f2ed7c2 (L18) | `round34-features` #7 "resetCamera method exposed on world API" | `resetCamera applies authored pose`: false. The camera reset contract changed. |
| D5 | Medium | f2ed7c2 (L18) | `phase13-afterlife-city-and-script` #2 | `1s cursor hold delay configured`: false. Tour or guide timing changed. |
| D6 | Medium | bd44435 (QA fix, film handoff) | `disc-chip-fix` #2 | `syncContextAction(true) called right after setExplore(true) in academic tour`: false. |
| D7 | Low (duplicate) | Pre-existing (fails at 1eff841 too) | `theatre-performance` (whole file) | `SyntaxError: Identifier 'theatreDancePose' has already been declared`. The test imports from `theatre-performance.mjs` twice, at lines 3 and 9. |
| D8 | Low (duplicate) | f2ed7c2 (L18) | `src/camera/study-pose.mjs` vs `src/world/runtime.ts:186-191` | `captureStudyPose`/`restoreStudyPose` are imported with aliases (`captureCameraPose`) and also redefined locally in runtime.ts. There are two implementations with the same names. |
| D9 | Info (duplicate name) | f2ed7c2 | `src/camera/tour-camera.mjs:approach` vs `src/world/neighborhood.ts` | There are two unrelated `approach` symbols. There is no runtime clash. |

Commits that fixed failures (pass at 41770b6, fail at 1eff841): `phase14-three-modes-and-perf` #18 Rally lifecycle/bfcache. The fails in `phase14` #9 and #12, `reading-visit-state`, `scene-budget` #4, `storybook-and-opera`, `world-verification`, `afterlife-theatre` and `lane-19-presentation` were present at both 1eff841 and HEAD, so they are not regressions from this range.

## Edits to forbidden areas (diff `1eff841..41770b6 -- src`)

| Area | Touched? | Files / commit |
|---|---|---|
| Rooms / interiors | **Yes** | `src/interiors/theatre/theatre.ts`, `src/world/entrance-home.ts`, `src/world/upper-home.ts` (575b65c L10) |
| QA hook | **Yes** | `src/qa-screenshot.mjs`, and the `runtime.ts` readiness change (d43c1b8) |
| Lighting | No dedicated lighting files changed. `hero-lighting` and `light-lane` pass. |
| Renderer | Indirectly: `src/world/runtime.ts` and `src/main.ts` (f2ed7c2, d43c1b8, bd44435) |
| Camera | **Yes** | new `src/camera/*`, `src/world/cinematic-camera.mjs` (f2ed7c2) |
| Tour | **Yes** | `src/tour2/director.ts`, `guide.ts`, new `session.mjs`, `choreography.mjs` (f2ed7c2); `afterlife-layout.mjs` tour time (41770b6) |
| Academic UI | **Yes** | `src/maths3d/game.css`, `scene.ts`, `path.mjs` (41770b6) |
| Games | **Yes** | `src/ps5-racing-game.ts` (03797bc), `src/maths3d/*` (41770b6) |
| Terrain | **Yes** | `src/world/landscape.ts` (2820223) |
| Collision | **Yes** | collider comments and footprints in L10 furnishings (`furniture.ts`, `artisan-quarter.ts`, `afterlife-craft.ts`) |
| Student names / credits | No matches in the diff |

Some of these edits may be within the intended port scope (L18 is camera/tour, L10 is rooms). They still need explicit sign-off, because the ports touch areas listed as forbidden. Several of these edits correspond to D1–D6.

## Per-suite results

I ran each file separately with `timeout 240 node --max-old-space-size=4096 --test --test-reporter=tap tests/<name>.test.mjs`, six in parallel through xargs. No suite hit the timeout (no exit 124) and none crashed the process.
Total: **201 files, 1088 pass, 32 fail. 175 files exit 0 and 26 files exit 1.**
Typecheck: `timeout 400 node node_modules/typescript/bin/tsc --noEmit` exited 0. `npx` is not installed on this host.
To compare against the baseline I reran the regression files at 1eff841 with the same command in a worktree at `/tmp/opencode/base`.

## L09 process-level crashes

The L09 report says two files failed at process level: `tests/hero-lighting.test.mjs` and `tests/light-lane.test.mjs`. **They do not occur here.** hero-lighting gives 7 pass / 0 fail and light-lane gives 8 pass / 0 fail, both exit 0.

## The 49 baseline failures (reports/recovery/codex-baseline-failures.md)

Still failing at HEAD (baseline row number in brackets):
- [3] afterlife-procession: ESCORT_SECONDS import
- [4] afterlife-remaster: avenueFacades import
- [5] afterlife-theatre galleries/stairs
- [10] escort-clock: ESCORT_SECONDS
- [12] gran-mercado: granMercado export
- [21] opera-curtain: OPERA_SCORE_TRACK
- [22] opera-journey doorway
- [23] opera-stage-sightline
- [24–27] opera-visible-motion, four tests
- [28] phase12 opera/escort bounds
- [31] phase5 opera house singer/band
- [37] recipient-seat elder
- [38] scene-budget: now 1 fail, the living-town budget
- [41] street-crowd-ambience warmth/light counts
- [42] theatre-performance: duplicate identifier (D7)
- [49] world-verification prop colliders

That is 21 tests in 17 files. The other baseline rows were not reproduced as failures in this run. They include the landmarks, floor continuity, crossing-playback-recovery, maths3d-game, qa-screenshot/runQA, data-files, accessibility, lighting waves and lod presets rows.
Failing at HEAD but not on the 49 list: phase14 #9 and #12, reading-visit-state #1 and #2, storybook-and-opera #1, lane-19-presentation #6 and #7. These fail at 1eff841 too, and D1–D6 are new.

## Unverified claims

- **"Stabilize DDE 6"** (03797bc): the headless suites do not confirm it, and the commit regresses `pad` (D1).
- **"Gate Academic CD completion on maths checkpoints"**: phase14 #9 and #12 still fail.
- **L21 "grounded" geometry**: the Playroom eye height regressed (D2). I did not inspect any rendering.
- **L10 furnishings collider coverage**: `world-verification` #2 still fails. I made no visual check.
- **L18 camera hand-back**: `tour-camera-session` passes, but D3–D5 regress existing contracts. I did no browser test.
- **"Recover Afterlife batching"** (8176b9d): this commit loosened assertions in 4 test files (`controls-accessibility`, `input-lifecycle`, `phase14`, `scene-budget`). This is a test-contract change, and I have not independently confirmed the batching result.
- **"Rendered" CD announcement** (7adaffb) and **"desktop Maths 3D framing"** (41770b6): these need a real browser and rendered screenshots, which I did not run.
- **Screenshot readiness** (d43c1b8): I verified it only through unit tests, not a live `qa=1` run.
- **Bounded tour time** (41770b6): only `scripts/recovery/audit-lane-09.ts` changed with it. I did not run that audit.

<details><summary>Full per-suite table</summary>

| Suite | Exit | Pass | Fail |
|---|---:|---:|---:|
| tests/academic-guide-timer.test.mjs | 0 | 5 | 0 |
| tests/academic-panel-races.test.mjs | 0 | 3 | 0 |
| tests/academics.test.mjs | 0 | 16 | 0 |
| tests/academic-tour-flow.test.mjs | 0 | 9 | 0 |
| tests/adventure-recording.test.mjs | 0 | 3 | 0 |
| tests/afterlife-activities.test.mjs | 0 | 3 | 0 |
| tests/afterlife-building-culling.test.mjs | 0 | 1 | 0 |
| tests/afterlife-canopy.test.mjs | 0 | 1 | 0 |
| tests/afterlife-crowd-density.test.mjs | 0 | 1 | 0 |
| tests/afterlife-district-landmarks.test.mjs | 0 | 6 | 0 |
| tests/afterlife-flight.test.mjs | 0 | 2 | 0 |
| tests/afterlife-floor-continuity.test.mjs | 0 | 3 | 0 |
| tests/afterlife-journey.test.mjs | 0 | 5 | 0 |
| tests/afterlife-motion-visibility.test.mjs | 0 | 3 | 0 |
| tests/afterlife-music.test.mjs | 0 | 5 | 0 |
| tests/afterlife-procession.test.mjs | 1 | 0 | 1 |
| tests/afterlife-recovery.test.mjs | 1 | 2 | 1 |
| tests/afterlife-remaster.test.mjs | 1 | 0 | 1 |
| tests/afterlife-softlock.test.mjs | 0 | 3 | 0 |
| tests/afterlife-theatre.test.mjs | 1 | 12 | 1 |
| tests/afterlife-wayfinding.test.mjs | 0 | 8 | 0 |
| tests/ambient-life.test.mjs | 0 | 2 | 0 |
| tests/ambient-motion.test.mjs | 0 | 2 | 0 |
| tests/ambient-villagers.test.mjs | 0 | 3 | 0 |
| tests/architecture-refinement.test.mjs | 0 | 1 | 0 |
| tests/audio-manager.test.mjs | 0 | 3 | 0 |
| tests/audio-mix.test.mjs | 0 | 5 | 0 |
| tests/bundled-soundtrack.test.mjs | 0 | 3 | 0 |
| tests/calavera-gate.test.mjs | 0 | 9 | 0 |
| tests/camera-path-editor-page.test.mjs | 0 | 12 | 0 |
| tests/camera-path-editor.test.mjs | 0 | 20 | 0 |
| tests/catrina-courtyard.test.mjs | 0 | 3 | 0 |
| tests/celebration.test.mjs | 0 | 4 | 0 |
| tests/character-realm-life.test.mjs | 0 | 3 | 0 |
| tests/cinematic-camera.test.mjs | 0 | 7 | 0 |
| tests/cinematic-mode.test.mjs | 0 | 13 | 0 |
| tests/cinematic-page.test.mjs | 0 | 8 | 0 |
| tests/city-audio.test.mjs | 0 | 5 | 0 |
| tests/city.test.mjs | 0 | 3 | 0 |
| tests/civic-interiors.test.mjs | 0 | 13 | 0 |
| tests/classroom-journey.test.mjs | 0 | 4 | 0 |
| tests/completion-discovery.test.mjs | 0 | 2 | 0 |
| tests/concert-player.test.mjs | 0 | 7 | 0 |
| tests/concert-sightline.test.mjs | 0 | 1 | 0 |
| tests/controls-accessibility.test.mjs | 0 | 5 | 0 |
| tests/courtyard-mercado.test.mjs | 0 | 3 | 0 |
| tests/crossing-audio-pause.test.mjs | 0 | 2 | 0 |
| tests/crossing-clock.test.mjs | 0 | 3 | 0 |
| tests/crossing-controls.test.mjs | 0 | 2 | 0 |
| tests/crossing-playback-recovery.test.mjs | 0 | 4 | 0 |
| tests/data-files.test.mjs | 0 | 3 | 0 |
| tests/detail-lane-dressing.test.mjs | 0 | 7 | 0 |
| tests/disc-chip-fix.test.mjs | 1 | 3 | 1 |
| tests/entry-flow-contract.test.mjs | 0 | 5 | 0 |
| tests/escort-clock.test.mjs | 1 | 0 | 1 |
| tests/explore-input.test.mjs | 0 | 2 | 0 |
| tests/family-home-geometry.test.mjs | 0 | 10 | 0 |
| tests/family-home-occlusion.test.mjs | 0 | 2 | 0 |
| tests/far-vista-visibility.test.mjs | 0 | 1 | 0 |
| tests/field-discovery.test.mjs | 0 | 1 | 0 |
| tests/final-light.test.mjs | 0 | 3 | 0 |
| tests/flame-halo-alignment.test.mjs | 0 | 1 | 0 |
| tests/frame-counters.test.mjs | 0 | 2 | 0 |
| tests/frame-gate.test.mjs | 0 | 4 | 0 |
| tests/gran-mercado.test.mjs | 1 | 0 | 1 |
| tests/graphics-capability.test.mjs | 0 | 9 | 0 |
| tests/guide-tour.test.mjs | 0 | 5 | 0 |
| tests/hero-lighting.test.mjs | 0 | 7 | 0 |
| tests/home-interiors-lazy.test.mjs | 0 | 2 | 0 |
| tests/home-layout.test.mjs | 0 | 5 | 0 |
| tests/hotspot-layout.test.mjs | 0 | 6 | 0 |
| tests/household-life.test.mjs | 0 | 4 | 0 |
| tests/immersive-polish.test.mjs | 0 | 2 | 0 |
| tests/input-lifecycle.test.mjs | 0 | 11 | 0 |
| tests/interact-r35.test.mjs | 0 | 4 | 0 |
| tests/interiors-core.test.mjs | 0 | 25 | 0 |
| tests/interiors-theatre.test.mjs | 0 | 9 | 0 |
| tests/interior-view.test.mjs | 0 | 1 | 0 |
| tests/journey-backup.test.mjs | 0 | 5 | 0 |
| tests/journey-performance.test.mjs | 0 | 6 | 0 |
| tests/journey.test.mjs | 1 | 12 | 1 |
| tests/lane12-exhibits.test.mjs | 0 | 5 | 0 |
| tests/lane16-exterior.test.mjs | 0 | 4 | 0 |
| tests/lane-17-gameplay-physics.test.mjs | 0 | 16 | 0 |
| tests/lane-19-presentation.test.mjs | 1 | 5 | 2 |
| tests/lantern-solid.test.mjs | 0 | 3 | 0 |
| tests/learning-trail.test.mjs | 0 | 8 | 0 |
| tests/lettering.test.mjs | 0 | 3 | 0 |
| tests/level-locations.test.mjs | 0 | 2 | 0 |
| tests/lighting-polish.test.mjs | 0 | 6 | 0 |
| tests/light-lane.test.mjs | 0 | 8 | 0 |
| tests/living-neighbor-dialogue.test.mjs | 0 | 2 | 0 |
| tests/living-shop-integrity.test.mjs | 0 | 13 | 0 |
| tests/local-audio-response.test.mjs | 0 | 2 | 0 |
| tests/local-media.test.mjs | 0 | 2 | 0 |
| tests/local-soundtrack-ui.test.mjs | 0 | 1 | 0 |
| tests/lod-budget.test.mjs | 0 | 3 | 0 |
| tests/market-interiors.test.mjs | 0 | 5 | 0 |
| tests/maths3d-game.test.mjs | 0 | 17 | 0 |
| tests/mathsdrive.test.mjs | 0 | 7 | 0 |
| tests/mathsrally-model.test.mjs | 0 | 12 | 0 |
| tests/math-victory.test.mjs | 0 | 1 | 0 |
| tests/memorial-market.test.mjs | 0 | 20 | 0 |
| tests/memories.test.mjs | 0 | 4 | 0 |
| tests/mode-controller-jsdom.test.mjs | 0 | 10 | 0 |
| tests/mode-deeplink-jsdom.test.mjs | 0 | 1 | 0 |
| tests/mode-transition.test.mjs | 0 | 8 | 0 |
| tests/music-scores.test.mjs | 0 | 2 | 0 |
| tests/music-tour.test.mjs | 0 | 6 | 0 |
| tests/night-of-memories.test.mjs | 0 | 12 | 0 |
| tests/npc-behavior.test.mjs | 0 | 9 | 0 |
| tests/npc-conversations.test.mjs | 0 | 1 | 0 |
| tests/npc-world-audit.test.mjs | 0 | 2 | 0 |
| tests/opera-curtain.test.mjs | 1 | 0 | 1 |
| tests/opera-journey.test.mjs | 1 | 3 | 1 |
| tests/opera-stage-sightline.test.mjs | 1 | 0 | 1 |
| tests/opera-visible-motion.test.mjs | 1 | 1 | 4 |
| tests/pad.test.mjs | 1 | 9 | 1 |
| tests/papel-picado-culling.test.mjs | 0 | 1 | 0 |
| tests/pause-render-culling.test.mjs | 0 | 2 | 0 |
| tests/perf-round20.test.mjs | 0 | 9 | 0 |
| tests/petal-storm.test.mjs | 0 | 7 | 0 |
| tests/phase10-checkpoints-otherworld.test.mjs | 0 | 3 | 0 |
| tests/phase11-polish-audio-coco.test.mjs | 0 | 3 | 0 |
| tests/phase12-presentation-polish.test.mjs | 1 | 2 | 1 |
| tests/phase13-afterlife-city-and-script.test.mjs | 1 | 2 | 1 |
| tests/phase14-three-modes-and-perf.test.mjs | 1 | 16 | 2 |
| tests/phase15-perf-and-study.test.mjs | 0 | 4 | 0 |
| tests/phase2-cemetery-mausoleum.test.mjs | 0 | 3 | 0 |
| tests/phase3-world-concert.test.mjs | 0 | 8 | 0 |
| tests/phase4-world-life.test.mjs | 0 | 3 | 0 |
| tests/phase5-two-concerts-parades.test.mjs | 1 | 4 | 1 |
| tests/phase9-tomb-ai-otherworld.test.mjs | 0 | 3 | 0 |
| tests/playroom-disc-click.test.mjs | 0 | 1 | 0 |
| tests/playroom-interaction.test.mjs | 0 | 2 | 0 |
| tests/plaza-band.test.mjs | 0 | 13 | 0 |
| tests/portal.test.mjs | 0 | 4 | 0 |
| tests/project-games.test.mjs | 0 | 3 | 0 |
| tests/project-pdf-content.test.mjs | 0 | 19 | 0 |
| tests/project-recording.test.mjs | 0 | 6 | 0 |
| tests/project-requirements.test.mjs | 0 | 5 | 0 |
| tests/ps5-race-math.test.mjs | 0 | 7 | 0 |
| tests/qa-screenshot.test.mjs | 0 | 7 | 0 |
| tests/rally-persist.test.mjs | 0 | 4 | 0 |
| tests/rally-polish.test.mjs | 0 | 7 | 0 |
| tests/reading-visit-state.test.mjs | 1 | 2 | 2 |
| tests/realm-city.test.mjs | 0 | 4 | 0 |
| tests/recipient-seat.test.mjs | 1 | 1 | 1 |
| tests/render-diagnostics.test.mjs | 0 | 5 | 0 |
| tests/renderer-diagnostics.test.mjs | 0 | 3 | 0 |
| tests/render-policy.test.mjs | 0 | 16 | 0 |
| tests/room-lifecycle.test.mjs | 0 | 7 | 0 |
| tests/round34-features.test.mjs | 1 | 15 | 1 |
| tests/scene-budget.test.mjs | 1 | 16 | 1 |
| tests/scene-stability.test.mjs | 0 | 5 | 0 |
| tests/screen-coverage.test.mjs | 0 | 1 | 0 |
| tests/shader-diagnostics.test.mjs | 0 | 2 | 0 |
| tests/site-asset-links.test.mjs | 0 | 3 | 0 |
| tests/site-fixes.test.mjs | 0 | 5 | 0 |
| tests/skyline-layer.test.mjs | 0 | 8 | 0 |
| tests/soak-lifecycle.test.mjs | 0 | 9 | 0 |
| tests/spatial-ambience.test.mjs | 0 | 4 | 0 |
| tests/spirit-neighbors.test.mjs | 0 | 1 | 0 |
| tests/startup-readiness.test.mjs | 0 | 2 | 0 |
| tests/storybook-and-opera.test.mjs | 1 | 3 | 1 |
| tests/street-crowd-ambience.test.mjs | 1 | 4 | 1 |
| tests/street-life.test.mjs | 0 | 8 | 0 |
| tests/street-neighbors.test.mjs | 0 | 5 | 0 |
| tests/surface-size.test.mjs | 0 | 12 | 0 |
| tests/text-guide.test.mjs | 0 | 1 | 0 |
| tests/theatre-performance.test.mjs | 1 | 0 | 1 |
| tests/theatre-view.test.mjs | 0 | 5 | 0 |
| tests/threshold-occlusion.test.mjs | 0 | 2 | 0 |
| tests/threshold-world.test.mjs | 0 | 2 | 0 |
| tests/tour2-arrival.test.mjs | 0 | 5 | 0 |
| tests/tour2-director.test.mjs | 0 | 4 | 0 |
| tests/tour2-finale.test.mjs | 0 | 11 | 0 |
| tests/tour2-guide.test.mjs | 0 | 4 | 0 |
| tests/tour2-preview.test.mjs | 0 | 4 | 0 |
| tests/tour2-stops.test.mjs | 0 | 3 | 0 |
| tests/tour-camera-session.test.mjs | 0 | 29 | 0 |
| tests/tour-playback.test.mjs | 0 | 6 | 0 |
| tests/tour-scene-polish.test.mjs | 0 | 6 | 0 |
| tests/town-life-geometry.test.mjs | 0 | 7 | 0 |
| tests/town-plaster-fallback.test.mjs | 0 | 1 | 0 |
| tests/traffic.test.mjs | 0 | 9 | 0 |
| tests/travel.test.mjs | 0 | 7 | 0 |
| tests/trilingual-copy.test.mjs | 0 | 2 | 0 |
| tests/ui2-shell.test.mjs | 0 | 5 | 0 |
| tests/ui-accessibility-polish.test.mjs | 0 | 9 | 0 |
| tests/visit-checkpoint.test.mjs | 0 | 7 | 0 |
| tests/visit-departure.test.mjs | 0 | 3 | 0 |
| tests/vista-flight.test.mjs | 0 | 8 | 0 |
| tests/wave4-perf.test.mjs | 0 | 24 | 0 |
| tests/wave4-plaza-ofrenda.test.mjs | 0 | 3 | 0 |
| tests/wave-three.test.mjs | 0 | 8 | 0 |
| tests/world-atlas.test.mjs | 0 | 2 | 0 |
| tests/world-entry-ui.test.mjs | 0 | 3 | 0 |
| tests/world-learning.test.mjs | 0 | 4 | 0 |
| tests/world-material-inspector.test.mjs | 0 | 1 | 0 |
| tests/world-verification.test.mjs | 1 | 1 | 1 |

</details>

## Pushed SHA

Report content commit: `0baa64603acb4f2ce509bb7a5d431a2e7790803d` (full SHA of the branch tip after this SHA-recording follow-up commit is given in the push log / reviewer message, since a commit cannot contain its own hash).
