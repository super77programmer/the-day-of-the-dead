# Lane 17 — Gameplay & Physics Recovery QA Report

- **Branch:** arena/809cee16-the-day-of-the-dead
- **Base commit:** 9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb
- **Audit engine:** scripts/recovery/audit-lane-17.ts
- **Audit test:** tests/lane-17-gameplay-physics.test.mjs
- **Viewports:** headless
- **Frame rates checked:** 20, 30, 60, 72, 144, 240 Hz
- **BEFORE defects:** 9
- **AFTER defects:** 0
- **Pass:** true

## Rule table

| Rule | Area | Severity | Before | After | Pass | Metric |
| --- | --- | --- | --- | --- | --- | --- |
| `rally-held-input-release` | maths-rally | P0 | defect | ok | yes | legacy latched=true, current released=true, both handlers share one source id=true |
| `rally-frame-rate-travel` | maths-rally | P1 | defect | ok | yes | travel spread 0.123227 m -> 0.00e+0 m, steering spread 0.146086 m -> 0.00e+0 m across 20/30/60/72/144/240 Hz, fixed step 8.33 ms |
| `rally-frame-rate-coast` | maths-rally | P1 | defect | ok | yes | coast spread 0.073694 m -> 0.00e+0 m |
| `mathsdrive-module-parses` | mathsdrive | P0 | defect | ok | yes | 17 duplicate declarations -> 0 |
| `mathsdrive-single-render-loop` | mathsdrive | P0 | defect | ok | yes | 3 loop(s) (tick, renderLoop, renderLoop) -> 1 loop(s) (tick) |
| `mathsdrive-answer-panel-wired` | mathsdrive | P0 | defect | ok | yes | live tick opens the answer panel: false -> true |
| `mathsdrive-steering-frame-rate` | mathsdrive | P1 | defect | ok | yes | legacy half-steering delay 0.2193 s at 30 Hz vs 0.0274 s at 240 Hz -> scaled by the frame time |
| `mathsdrive-frame-delta-clamp` | mathsdrive | P1 | defect | ok | yes | clamp limit 0.05 s, a 0.5 s frame is clamped to 0.05 s |
| `mathsdrive-type-checked` | mathsdrive | P1 | defect | ok | yes | src/mathsdrive excluded from tsc --noEmit: true -> false |
| `living-walk-substep` | living-world | P1 | ok | ok | yes | 0.1 m wall held for 20/20 steps, a 0.18 m frame step is split into 2 pieces |
| `upper-home-stair-collision` | upper-home | P1 | ok | ok | yes | 18 treads, 0.3 m run, 0.1833 m rise, the ramp reaches 5.05 m at the nose |
| `upper-home-stair-clearance` | upper-home | P1 | ok | ok | yes | flight 1.76 m wide, passage 1.6 m wide, body 0.48 m |

## Defects found before the repair

| Area | Rule | Object | Detail | Severity |
| --- | --- | --- | --- | --- |
| maths-rally | `rally-held-input-release` | keyup ArrowLeft | the release addressed the control id "left", which no press had registered, so the steering and the throttle stayed latched after the key came up | P0 |
| maths-rally | `rally-frame-rate-travel` | 2 s of full throttle with steering | the same two seconds of driving covered 0.123227 m more at 20 Hz than at 240 Hz, and the steering differed by 0.146086 m | P1 |
| maths-rally | `rally-frame-rate-coast` | 3 s of coasting from 4 m/s | the coasting distance differed by 0.073694 m across 20/30/60/72/144/240 Hz, so a slow classroom laptop braked later than a desktop | P1 |
| mathsdrive | `mathsdrive-module-parses` | src/mathsdrive/world.ts | 17 names were declared twice in the same scope (playerX, playerZ, laneIndex, laneOffsets, speed, boosting, braking, steering, jumpT, jumpDuration, jumpHeight, inputs, particleGeo, particleCount, posArray, particleMat, particles), which is a hard parse error: the module could not be loaded at all | P0 |
| mathsdrive | `mathsdrive-single-render-loop` | src/mathsdrive/game.ts | 3 render loops were declared (tick, renderLoop, renderLoop); the later copy shadowed the earlier one and neither was ever called, so the answer panel never opened | P0 |
| mathsdrive | `mathsdrive-answer-panel-wired` | src/mathsdrive/game.ts | the live tick loop had an empty answer-validation branch; only the shadowed, never-called copy opened the answer panel, so a pupil could never answer a gate | P0 |
| mathsdrive | `mathsdrive-steering-frame-rate` | src/mathsdrive/world.ts | the steering blend used a fixed 0.1 per frame, so half of the steering arrived after 0.219 s at 30 Hz but after 0.027 s at 240 Hz | P1 |
| mathsdrive | `mathsdrive-frame-delta-clamp` | src/mathsdrive/game.ts | the frame delta was integrated unclamped, so a single long frame (a backgrounded tab, a stalled load) teleported the car across the road | P1 |
| mathsdrive | `mathsdrive-type-checked` | tsconfig.json | src/mathsdrive was excluded from the project type check, which is why the parse error and the duplicate render loops went unnoticed | P1 |

## Defects after the repair

None — every rule above passes.

## Observations outside this lane's repair scope

- `mathsdrive.html` is not one of the vite build inputs and is not linked from the site navigation, so the repaired DDE 6 graph-drive module is still not deployed; adding the page to the build is a deployment decision, not a gameplay/physics one.
- `src/mathsdrive/fallback.ts` is still a stub: a machine without WebGL gets a status line instead of the drive, so the fallback never opens an answer panel.
- The repository test suite already fails 48 tests at the base commit (afterlife geometry clipping, opera district budgets, QA helper contracts). Those failures are unchanged by this lane: the full suite was run on both the base commit and this branch, and this lane introduces no new failure while repairing one.

