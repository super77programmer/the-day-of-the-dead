# Integration report (arena-agent)

Task: merge arena-api/r3d-core, arena-api/r3d-art, arena-api/r3d-hud, arena-api/r3d-tests, arena/a08feece (levels), arena/8a4031f4 (brochure), arena/d0df4b66 (cast), arena/4ff2bc83 (skeleton) into one integration branch based on arena-api/r3d (b55b265). Not merged into main. Nothing deployed.

## Where the integration lives (deviation from the request)

- The request asked for a NEW integration branch. The session rules allow work only on the current branch, so I did not create one. The integration is on **`arena/2fc6697e-the-day-of-the-dead`** (base `b55b265`, equal to `origin/arena-api/r3d`).
- Pushed to `origin/arena/2fc6697e-the-day-of-the-dead`, final commit `cea6819`. Not pushed to main or any other branch.
- The local clone was shallow (`git rev-parse --is-shallow-repository` returned `true`). I ran `git fetch --unshallow origin`, which was needed for correct merge bases.
- Per the brief ("Merge only on Ahmad's word"), this is an integration candidate. It is not approved for main.

## Merge log (all with `--no-ff`)

| Branch | Merge commit | Result |
|---|---|---|
| arena-api/r3d-core | 921c8b9 | clean (adds reports/runner-core/ACK.md only) |
| arena-api/r3d-art | 104df81 | clean (adds reports/runner-art/ACK.md only) |
| arena-api/r3d-hud | 5c3746c | clean (adds reports/pathgame/ACK.md only) |
| arena-api/r3d-tests | 4055315 | clean (adds build.mjs, tests/API.md, tests/arabic.test.mjs, tests/build.test.mjs, tests/r3d-core.test.mjs, reports/runner-tests/ACK.md) |
| arena/a08feece (levels) | dceb4ac | clean (adds src/levels/*) |
| arena/8a4031f4 (brochure) | 5a99f0d | 1 conflict, resolved |
| arena/d0df4b66 (cast) | f55b432 | 1 conflict, resolved |
| arena/4ff2bc83 (skeleton) | cea6819 | 1 conflict, resolved |

## Conflicts resolved

1. **reports/arena-agent/ACK.md** (add/add, 3 times: brochure, cast, skeleton). Every branch used the same path. Resolution: kept ALL four ACK texts, each under its own heading (`## ACK from branch arena/<id> (levels|brochure|cast|skeleton)`). Nothing from any branch was dropped. The conflict markers were checked (0 left).
2. The four `r3d-*` branches carried older copies of `R3D_CONTRACT.md` (they deleted the rev-4 and binding-number text). Those changes merged without conflict and the base version was kept. Check: `git diff b55b265 HEAD -- R3D_CONTRACT.md` gives 0 lines, and `pathmodel.js`, `game.js`, `index.html` also show 0 diff vs base.
3. No test file was removed or edited during the integration.

## Test output (node --test, one run per file, exact summary lines)

Command: `node --test tests/<file>.test.mjs`, run in `/home/user/the-day-of-the-dead`, Node v22.22.3.

```
tests/arabic.test.mjs        # tests 3  # pass 3   # fail 0  # skipped 0
tests/brochure-3d.test.mjs   # tests 1  # pass 1   # fail 0  # skipped 0
tests/brochure-data.test.mjs # tests 13 # pass 13  # fail 0  # skipped 0
tests/brochure-hook.test.mjs # tests 13 # pass 13  # fail 0  # skipped 0
tests/build.test.mjs         # tests 6  # pass 5   # fail 0  # skipped 1
tests/pathmodel.test.mjs     # tests 18 # pass 18  # fail 0  # skipped 0
tests/r3d-core.test.mjs      # tests 1  # pass 0   # fail 1  # skipped 0
tests/runner.test.mjs        # tests 12 # pass 12  # fail 0  # skipped 0
tests/skeleton.test.mjs      # tests 5  # pass 5   # fail 0  # skipped 0
tests/tour-cast.test.mjs     # tests 8  # pass 8   # fail 0  # skipped 0
```

Aggregate: `node --test tests/*.test.mjs` gave `# tests 80 / # pass 78 / # fail 1 / # skipped 1` (rc=1). The one failure is r3d-core below.

Exact failure, `tests/r3d-core.test.mjs`:
```
# AssertionError [ERR_ASSERTION]: src/core.js is missing; Runner Core must implement tests/API.md before these tests can run
#     at file:///home/user/the-day-of-the-dead/tests/r3d-core.test.mjs:12:8
not ok 1 - tests/r3d-core.test.mjs
```

Exact skip, `tests/build.test.mjs`:
```
ok 6 - the real src/ tree builds and its scripts parse # SKIP src/core.js, src/art.js or src/scene.js not pushed yet
```

`node build.mjs` (exit 1):
```
build failed: missing required source: src/core.js
```

## VERIFIED

- Eight branches merged into `arena/2fc6697e-the-day-of-the-dead`; merge commits listed above; pushed (`cea6819`). Push output: `4055315..cea6819 HEAD -> arena/2fc6697e-the-day-of-the-dead`.
- Per-file test results: see the table above (exact output). 78 of 80 tests pass in the aggregate run; 1 fails (r3d-core, missing module), 1 is skipped (build, missing modules).
- No Arabic-script characters in any tracked text file. Python scan over `git ls-files` (excluding `vendor/`) gave 0 hits for the Arabic, Arabic Supplement, Arabic Extended-A, Presentation Forms-A and B ranges. `tests/arabic.test.mjs` passes 3/3.
- `node --check` passes on all 21 tracked JS/MJS source files: build.mjs, game.js, pathmodel.js, src/brochure/{brochure3d,data,geometry,hook,panels}.mjs, src/characters/skeleton.mjs, src/levels/{engine,level1,level3,level4,level5,level6}.js, src/world/{cast,home-layout,journey,memorial-location,night-locations,walkable-area}.mjs.
- `R3D_CONTRACT.md`, `pathmodel.js`, `game.js` and `index.html` are byte-identical to base b55b265 (0 diff lines). The path maths numbers were not touched.
- No network fetch in the new code: the only `https://` strings in `src/`, `build.mjs` and `tests/` are citation labels in `src/brochure/data.mjs` (display text), plus one deliberately bad CDN URL used as a negative fixture in `tests/build.test.mjs` (line 98), which the build test is meant to reject.
- Brochure canvas (`src/brochure/brochure3d.mjs`) is a 2D canvas used only to paint a texture for the 3D prop. It is not a visible 2D screen.

## FAILED

1. **tests/r3d-core.test.mjs: 0 of 1 pass.** `src/core.js` does not exist on any branch. The arena-api/r3d-core branch contains only `reports/runner-core/ACK.md` and the earlier contract ACK. The test was not weakened or skipped.
2. **build.mjs exits 1** (`build failed: missing required source: src/core.js`). `src/art.js` and `src/scene.js` are also missing (see build.test skip).
3. **Runner 3D is not in this integration.** arena-api/r3d-core, arena-api/r3d-art and arena-api/r3d-hud contain ACK commits only, with no runner, art or HUD code. So the 3D lane runner (Subway-style, with the chase camera, trains and the six levels in game) does not exist yet in this branch.
4. **Levels (arena/a08feece) has no tests and no report.** Its ACK promised `tests/arena-levels.test.mjs`, `src/levels/README.md` and `reports/arena-agent/levels.md`. None are on the branch. `src/levels/engine.js` and levels 1, 3, 4, 5, 6 are present and parse, but nothing checks their numbers against pathmodel.js or the solvability rules in R3D_CONTRACT.md. Level 2 is not on the branch at all.
5. **The 2D runner is still the live game.** `index.html` loads `pathmodel.js` and `game.js` (`<script defer src="game.js">`). `game.js` is a 2D canvas game from base. The brief says the 2D runner is superseded and Ahmad says "I NEVER WANT ANYTHING 2D". This integration does not replace it.
6. **Brochure texture exceeds the brief's cap.** The brief says skeleton and brochure each add under 0.3 MB. The brochure's own report states a 1920x960 texture = 7,372,800 bytes (about 7.0 MiB, 7.37 MB) and only claims "far under the 0.3 MB limit" for geometry (552 bytes). If the texture counts, this is over the cap. Needs a decision: smaller texture or lazy paint.
7. The brochure report says `src/world/journey.mjs` does not exist on coord or main. That file arrives via the cast branch in this integration, so the claim is now out of date. Its stop numbers were not checked against the brief.

## UNVERIFIED

- All runtime behaviour: no real browser in this sandbox. Frame rate, draw calls, triangle counts, texture memory and the 80 fps target are not measured. The brochure's and skeleton's self-reported counts (skeleton: 1,311 triangles, 10 draw calls, 15,506 bytes; full chemistry stop 1,515 triangles, 14 draw calls, 20,674 bytes) are the branches' own component-level numbers, not re-measured here.
- Whether the merged cast content keeps the journey frames unchanged (the cast ACK says "no visual change"). The cast tests pass (8/8), but I did not diff the frames.
- Whether the levels engine matches the binding numbers (block top = 0.30 f(x), 12 m repeat, lane offsets, speed ramps). Only parsing is verified.
- The brochure event-date text ("December 8th & 9th") is copied from its source and flagged by its author for Ahmad to confirm.
- Stop numbers (#2 brochure, #20/#21 skeleton, #11 French, #14/#17 German, #7 ICT, #8 maths) are from the TOUR_BRIEF proposal and are not approved by Ahmad.

## Estimates

None. No percentages are given in this report.

## Next steps for the advisor

1. Runner Core must push `src/core.js`, `src/scene.js` and `src/art.js` (from arena-api/r3d-core and arena-api/r3d-art). Then `build.mjs` and the r3d-core test can run. Do not edit the test.
2. Levels branch: add the missing tests and levels.md, and push Level 2 (the binding first build target).
3. Decide on the 2D `game.js` (keep as a crash fallback only, flagged to Ahmad) and on the brochure texture size.
