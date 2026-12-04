# Task report: in-world 3D maths HUD for the runner

Branch: `arena/6b68737b-the-day-of-the-dead` (from `arena-api/r3d` @ `b55b265`)
Deliverables on this branch: `src/mathshud.js` (636 lines), `tests/mathshud.test.mjs` (21 tests), `reports/arena-agent/hud.md`, `reports/pathgame/REPORT.md` (round-3 section appended). Nothing else was touched.

What the module is: a pure, immutable HUD state machine (`createHud` / `updateHud` plus helpers — no THREE, no DOM) and a lazy THREE builder (`buildHudPanels(THREE)`) that renders every HUD element as 3D mesh panels in the scene: six `PlaneGeometry` + `CanvasTexture` text panels (equation/piece/x row, score, lives, timer, title card, state card) grouped as `MathsHud3D`, plus a `THREE.Line` minimap of the current piece's `f(x)` with a player dot (`MathsHudMinimap`). No DOM overlay screens are created: no `div`/`span`, no `innerHTML`, no `appendChild` — asserted by test 18. English only.

## VERIFIED

- **HUD state machine: 21 tests pass** — `node --test tests/mathshud.test.mjs` → `# tests 21 / # pass 21 / # fail 0` (exact output below).
- **Whole suite: 51 tests pass** — `node --test tests/*.test.mjs` → `# tests 51 / # pass 51 / # fail 0`. The 30 pre-existing pathmodel/runner tests are unchanged and still pass; no existing test was edited, weakened or deleted.
- **Equations, domains and a/slope are exactly `pathmodel.js`** (test 1): all six levels match `PathModel.pieces` and `PathModel.pieceInfo` field-for-field; `infoValue` sequence `[0.5, -0.5, -0.25, -0.5, 0.25, -0.5]`.
- **Level timers are the binding numbers and inside 40 s – 1:30** (tests 2, 3): targets `48, 56, 56, 64, 72, 80` seconds, `isTimerValid` enforces `40 <= t <= 90`, `formatTimer` renders `0:40` … `1:30` as `M:SS`.
- **Full runner flow** (tests 4–10): `title → countdown → running`; timer freezes during countdown and pause; coins +10; three hits or timer expiry → `failed`; `finish` → `complete` and unlocks the tour gate; `retry` resets lives and timer but keeps score; `next` advances the level with fresh lives/timer; last level `next` → `returning`.
- **Manual listen-then-Continue** (test 11): in `tourMode`, Continue stays locked until `narrationEnded` **or** 12 s (`LISTEN_MAX_MS = 12000`) elapse, and the state never auto-advances past the manual stop — the player must still play the level to unlock (`canContinue` requires `listenDone && (unlocked || assistDone)`).
- **Assist rule** (tests 12, 13): "Watch the solution run" is offered after 3 fails on the level **or** 4 minutes stuck (`ASSIST_AFTER_FAILS = 3`, `ASSIST_AFTER_STUCK_MS = 240000`), never before the threshold; taking it unlocks Continue.
- **Clean return to the tour** (test 14): `returnToTour` works from any state, moves to `returning`, emits `return` once, and the state then ignores further input while preserving the unlock.
- **English only, no Arabic** (tests 16, 18): all HUD strings (`getEquationText`, `getWorking`, `getFallbackText`, `formatScore`, `formatLives`, panel text) are Arabic-free. A repo-wide scan with the binding detector `hasArabic` from `origin/arena-api/r3d-tests:build.mjs` over all 12 text files found **0 offenders** (output below).
- **3D panels receive the real text** (test 20): with vendored `vendor/three.min.js` (r149) and a stubbed canvas, `buildHudPanels` produces group `MathsHud3D` with **7 meshes + 1 line**; the captured `fillText` calls contain `Piece 1 of 6`, the level equation, `0 <= x <= 4`, `slope m = 0.5`, `x = 6.5`, `Score 10`, `Lives 3 of 3`, `Time 0:48`, plus the 3D cards `Target time: 48 seconds` / `Press Enter to start` (title), `Get ready` (countdown), `Level complete`, `Try again` (retry). `dispose()` removes geometries, textures and materials.
- **Perf caps not raised** (test 19): `getHudCost()` estimate = **9 draw calls, 320 triangles, 7,274,496 bytes (≈6.94 MiB) texture budget, 4,096 bytes geometry** — under the binding caps (100 draws, 150k tris, 24 MiB textures). A live probe against the vendored three.js counted actual geometry of **92 triangles** across the 7 meshes. No budget was changed anywhere; `pathmodel.js`, `vendor/three.min.js`, `build.mjs`, `src/core.js`, `src/scene.js`, `src/art.js` and existing tests are untouched (`git status` shows only this branch's new files).
- **Checks**: `node --check src/mathshud.js` OK; `git diff --check` clean.
- **State-machine/panel probe**: stepping `updateHud` through start → run → coin → pause → resume → finish → next → timeout → retry → three hits → assist → assistDone → returnToTour, calling `built.update` after every step, completed with final state `returning` and no errors.
- **Push**: branch `arena/6b68737b-the-day-of-the-dead` pushed to `origin` (ACK `f6b5406` first, then the implementation commits below).

## FAILED

- **The literal command `node --test tests` fails on Node v22.22.3 in this environment** — the bare directory argument is executed as a test module instead of being scanned:

  ```text
  TAP version 13
  # node:internal/modules/cjs/loader:1433
  #   throw err;
  #   ^
  # Error: Cannot find module '/home/user/the-day-of-the-dead/tests'
  #     at Function._resolveFilename (node:internal/modules/cjs/loader:1430:15)
  ...
  #   code: 'MODULE_NOT_FOUND',
  #   requireStack: []
  # }
  # Node.js v22.22.3
  # Subtest: tests
  not ok 1 - tests
    failureType: 'testCodeFailure'
    exitCode: 1
  1..1
  # tests 1
  # pass 0
  # fail 1
  ```

  Reproduced on an empty `/tmp/tdir` with a single passing test file, so it is the Node CLI treating a non-glob path as a file, not a defect in this repository. The same tests pass under the equivalent forms: `node --test` (no args, default scan) → 51 pass; `node --test tests/*.test.mjs` → 51 pass; `node --test 'tests/**/*.test.mjs'` → 51 pass; `node --test tests/mathshud.test.mjs` → 21 pass. Reported here rather than worked around silently.
- **Two test-authoring bugs found and fixed while writing the suite** (the assertions were corrected, never removed): (1) the panel test cleared its `fillText` capture between updates, but `drawPanel` caches by text so lives/timer are drawn only once — the capture now keeps all draws; (2) the first draft asserted the countdown card after the state had already advanced to `running`. Both final tests assert strictly more content than the drafts did.
- **Self-check caught literal Arabic-range characters in the test file's regex** (they would have tripped the repo-wide Arabic scan). Replaced with `\u`-escape ranges identical to `build.mjs`'s `ARABIC_RE` before commit; the binding scan then reported 0 offenders.

## UNVERIFIED

- **Real browser rendering**: no Chromium/Playwright was available in this environment, so the panels were never seen on a GPU. Panel text was verified through captured `fillText` calls and the scene graph through the vendored three.js in Node; visual layout, legibility at distance, font quality and z-ordering in the live scene are unverified.
- **Real draw calls and texture memory**: `getHudCost()` is a labelled estimate (9 draws / 320 tris / ≈6.94 MiB); the Node probe counted 7 meshes, 1 line and 92 triangles of geometry, but actual GPU draw calls, texture upload size and frame time on real hardware were not measured.
- **Integration with the running game**: this branch ships the standalone module only — `src/core.js`, `src/scene.js` and `build.mjs` live on other branches and were not touched, so wiring `buildHudPanels` into the scene, feeding `updateHud` real input/collision events, and mounting the tour listen hook have not been exercised end-to-end.
- **Tour audio**: the listen gate was tested with synthetic `narrationEnded` input only; the real narration ending (and audio-failure-does-not-block behaviour) depends on the tour branch's audio code.
- **60 fps feel, real hardware, other browsers** — not tested.

## Exact test output

Command: `node --test tests/mathshud.test.mjs` (Node v22.22.3), exit code 0:

```text
ok 1 - levels match pathmodel exactly: equations, domains, a and slope
ok 2 - level timers are within 40 seconds to 1:30 and match binding numbers
ok 3 - formatTimer renders M:SS for the whole range
ok 4 - createHud starts on title with full lives, zero score and level timer
ok 5 - title -> countdown -> running flow, timer counts down only while running
ok 6 - pause freezes the timer and resume continues
ok 7 - coins add 10 points each and hits cost one life
ok 8 - timer expiry fails the level and retry resets lives and timer but keeps score
ok 9 - finish completes the level, unlocks the tour gate and next advances the level
ok 10 - last level next returns cleanly to the tour
ok 11 - manual listen-then-Continue: narration end or 12 seconds, never auto-advance
ok 12 - assist is offered after 3 fails or 4 minutes stuck and unlocks the gate
ok 13 - assist is not offered before the threshold
ok 14 - clean return to tour works from any state and preserves unlock
ok 15 - updateHud never mutates its input and returns fresh events each step
ok 16 - equation, working and fallback text are English, exact and Arabic-free
ok 17 - tour hook reports listen, unlock and assist for the tour integrator
ok 18 - source creates no DOM overlay screens and stays English-only
ok 19 - HUD cost stays well under the binding caps
ok 20 - 3D panels receive the equation, score, lives and timer text (no DOM screens)
ok 21 - every level working shows the calculated a or slope from pathmodel
1..21
# tests 21
# suites 0
# pass 21
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 128.619272
```

Command: `node --test tests/*.test.mjs`, exit code 0:

```text
1..51
# tests 51
# suites 0
# pass 51
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1208.105208
```

Arabic scan with the binding detector from `origin/arena-api/r3d-tests:build.mjs` over every text file in the repo:

```text
files scanned: 12
Arabic offenders: []
```

`node --check src/mathshud.js` → OK. `git diff --check` → clean.
