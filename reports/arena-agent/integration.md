# Integration report (arena-agent)

Branch: `arena/2fc6697e-the-day-of-the-dead` (base `b55b265` = `origin/arena-api/r3d`). Not merged into main. Nothing deployed.
Latest commits: `478e896` (levels fix + new level tests), `4c85609` (round 1 report), `cea6819` (round 1 integration).

---

## Round 2: levels duration, track geometry, and test 7 (follow-up request)

### 1. Duration: 40-90 s for all six levels

**What I found.**

- The failure you quoted, `L1 implied duration 6.9s (track 60m at 8.7m/s)`, does not come from any test in this repo. I searched every fetched remote branch for "implied duration" and found no match. This branch has no test that checks it.
- The 60 m figure is 5 binding "repeats" x 12 m. The engine on this branch does not size the track that way. It sizes the track from the binding speed ramp: `trackLength = (speedStart + speedEnd) / 2 * duration`. For L1 that is 417.6 m, and the engine documents that it treats "repeats" as the number of labelled curve arches (5 to 9), not track repeats.
- **Decision needed (not decided by me):** the binding numbers cannot all hold at once if "repeats" means track repeats. 60 m in 48 s is 1.25 m/s, but the binding speed is 8.0 to 9.4 m/s. Lowering the speed to fit is not realistic. So the only way to meet 40-90 s with the binding speeds is a track of about 418 m for L1, which is about 31 repeats. Physically that is the same track either way. What differs is the label. The advisor needs to confirm which reading to use.

**What I changed.** One real geometry bug. The repeat count was rounded down (`Math.floor`), so the block rows stopped short of the gate. On L3 the block-free tail was 12.6 m. The fix rounds up (`Math.ceil`) so the blocks always reach the gate. The speeds, durations and curve geometry are unchanged. `runOut` now means the block-free margin past the gate.

**Measured on this branch** (`node` run of `buildLevel`, `timeAtForward`):

| Level | Stated | Repeats before -> after | Block track before (s) | Block track after (s) | Block-free tail before -> after (m) |
|---|---|---|---|---|---|
| L1 | 48 s | 30 -> 31 | 46.66 | 48.10 | 12.6 -> 0.9 |
| L2 | 56 s | 38 -> 39 | 55.22 | 56.57 | 7.8 -> 5.7 |
| L3 | 56 s | 41 -> 42 | 55.92 | 57.19 | 0.9 -> 12.6 |
| L4 | 64 s | 49 -> 50 | 63.06 | 64.27 | 10.5 -> 3.0 |
| L5 | 72 s | 59 -> 60 | 71.77 | 72.91 | 2.7 -> 10.8 |
| L6 | 80 s | 69 -> 70 | 79.64 | 80.73 | 4.5 -> 9.0 |

"Block track" is the time to cover `repeats x 13.5 m` with the speed ramp. Every value is inside 40-90 s. L3 and L5 overshoot by one repeat pitch at the slowest speed, which is within the tolerance in the new test. The L3 tail row (12.6 m) is less than one pitch (13.5 m).

**New tests:** `tests/arena-levels.test.mjs`, 9 tests, all pass. They cover: the binding table; the speed ramp; track length equals the ramp integral for every level; implied duration (repeats x pitch, with ramp) in 40-90 s and within one pitch of stated; blocks cover the track; each block top is exactly `0.30 x f(x)`; rows 1.5 m apart; no row blocks more than one lane; every level solvable with the exact simulation finishing at the stated time.

**Mutation check.** I ran the new file against the pre-fix engine (`git show 4c85609:src/levels/engine.js`) in a scratch copy. Test 5 fails there:
```
not ok 5 - blocks cover the whole track: repeats x pitch is never shorter than the track, with less than one pitch of margin
# pass 8
# fail 1
```
Test 4 still passes on the old engine, because the old block track was still inside 40-90 s. The fix is about coverage, not about the 40-90 s range.

**Solvability (exact simulation, beam search, width 80):** all six levels ok, 0 hits, finish at 48.01, 56.01, 56.01, 64.01, 72.01, 80.01 s. Coins on the solver's route: 186/186, 231/234, 247/252, 299/300, 354/360, 418/420. The 3 to 6 coins per level that the route misses are an observed behaviour of the existing engine. I did not change it.

### 2. tests/r3d-core.test.mjs test 7 ("held jump peaks near 1.3 units, ...")

I did **not** change code for this, because the premise does not match the repo.

- The "held jump" test is not in `tests/r3d-core.test.mjs`. It is test 1 of `tests/runner.test.mjs` (12 tests), which tests `pathmodel.js`. It **passes** on this branch: `ok 1 - held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0`.
- `tests/r3d-core.test.mjs` cannot load at all, because `src/core.js` does not exist on any branch. Exact output:
```
# AssertionError [ERR_ASSERTION]: src/core.js is missing; Runner Core must implement tests/API.md before these tests can run
#     at file:///home/user/the-day-of-the-dead/tests/r3d-core.test.mjs:12:8
not ok 1 - tests/r3d-core.test.mjs
# tests 1
# pass 0
# fail 1
```
- Test 7 in that file (counting its `test(` calls) is "a train in the player lane costs exactly one life and a dodge avoids it". It is not the held-jump test, and no test in that file runs because the file fails at load.
- The code that would have to change is `src/core.js`, which belongs to Runner Core (`arena-api/r3d-core`). That branch has not pushed any source yet. Writing a substitute here would duplicate that agent's work. I did not edit or weaken any test.

**To unblock the r3d-core file:** Runner Core pushes `src/core.js` (and `src/scene.js`, `src/art.js` for the build). Or tell me to write `src/core.js` from `tests/API.md`, and I will.

### 3. No test weakened, no budget raised, nothing 2D added, no Arabic

- No existing test file was edited in round 2. The only test change is the new file.
- Budgets: no perf budget changed. The engine change adds at most one repeat pitch (13.5 m) of block track per level.
- 2D: the engine and tests are pure logic, no DOM, no canvas. The old 2D `game.js` is still loaded by `index.html`; see FAILED item 5.
- Arabic: 0 hits in `src/levels/engine.js` and `tests/arena-levels.test.mjs` (Python scan over the codepoint ranges).

### Round 2 test output (exact summary lines, `node --test` one file at a time)

```
tests/arabic.test.mjs        rc=0 | tests 3  pass 3   fail 0 skipped 0
tests/arena-levels.test.mjs  rc=0 | tests 9  pass 9   fail 0 skipped 0
tests/brochure-3d.test.mjs   rc=0 | tests 1  pass 1   fail 0 skipped 0
tests/brochure-data.test.mjs rc=0 | tests 13 pass 13  fail 0 skipped 0
tests/brochure-hook.test.mjs rc=0 | tests 13 pass 13  fail 0 skipped 0
tests/build.test.mjs         rc=0 | tests 6  pass 5   fail 0 skipped 1
tests/pathmodel.test.mjs     rc=0 | tests 18 pass 18  fail 0 skipped 0
tests/r3d-core.test.mjs      rc=1 | tests 1  pass 0   fail 1 skipped 0
tests/runner.test.mjs        rc=0 | tests 12 pass 12  fail 0 skipped 0
tests/skeleton.test.mjs      rc=0 | tests 5  pass 5   fail 0 skipped 0
tests/tour-cast.test.mjs     rc=0 | tests 8  pass 8   fail 0 skipped 0
```

Aggregate `node --test tests/*.test.mjs`: `rc=1`, `# tests 89`, `# pass 87`, `# fail 1`, `# cancelled 0`, `# skipped 1`. The one failure is `tests/r3d-core.test.mjs` (file-load error above). The one skip is in `tests/build.test.mjs`:
```
ok 6 - the real src/ tree builds and its scripts parse # SKIP src/core.js, src/art.js or src/scene.js not pushed yet
```
`node build.mjs`: exit 1, `build failed: missing required source: src/core.js`.

Syntax check (`node --check`): `src/levels/engine.js` and `tests/arena-levels.test.mjs` pass.

---

## Round 1: merge (commits `cea6819`, earlier)

### Where the integration lives

- The request asked for a NEW integration branch. Session rules allow work only on the current branch, so the integration is on `arena/2fc6697e-the-day-of-the-dead`.
- The clone was shallow. I ran `git fetch --unshallow origin` so merge bases were correct.
- Per the brief, this is an integration candidate and not approved for main.

### Merge log (all `--no-ff`)

| Branch | Merge commit | Result |
|---|---|---|
| arena-api/r3d-core | 921c8b9 | clean (adds reports/runner-core/ACK.md only) |
| arena-api/r3d-art | 104df81 | clean (adds reports/runner-art/ACK.md only) |
| arena-api/r3d-hud | 5c3746c | clean (adds reports/pathgame/ACK.md only) |
| arena-api/r3d-tests | 4055315 | clean (build.mjs, tests/API.md, tests/arabic.test.mjs, tests/build.test.mjs, tests/r3d-core.test.mjs, reports/runner-tests/ACK.md) |
| arena/a08feece (levels) | dceb4ac | clean (src/levels/*) |
| arena/8a4031f4 (brochure) | 5a99f0d | 1 conflict, resolved |
| arena/d0df4b66 (cast) | f55b432 | 1 conflict, resolved |
| arena/4ff2bc83 (skeleton) | cea6819 | 1 conflict, resolved |

### Conflicts resolved

1. `reports/arena-agent/ACK.md` (add/add, 3 times: brochure, cast, skeleton). All four ACK texts are kept, each under a heading naming its branch. Nothing was dropped.
2. The `r3d-*` branches carried older copies of `R3D_CONTRACT.md`. They merged without conflict and the base version was kept. `git diff b55b265 HEAD -- R3D_CONTRACT.md` is empty, and `pathmodel.js`, `game.js`, `index.html` are also unchanged from base.

---

## VERIFIED

- Round 2 levels fix is pushed (`478e896`). Before/after numbers are in the table above, measured with `node`.
- `tests/arena-levels.test.mjs`: 9/9 pass. Test 5 fails on the pre-fix engine (mutation check above), so it detects the coverage bug.
- All six levels are solvable by the exact simulation: 0 hits, finish at stated durations.
- No Arabic-script characters in the changed files.
- `R3D_CONTRACT.md`, `pathmodel.js`, `game.js`, `index.html` unchanged from base.
- Round 1 merge: eight branches merged, pushed.

## FAILED

1. **`tests/r3d-core.test.mjs`: 0 of 1 runs.** File-load error: `src/core.js` is missing. Not weakened, not edited. Needs Runner Core's code.
2. **`build.mjs` exits 1** (`src/core.js` missing). `build.test.mjs` skips its real-tree check for the same reason.
3. **The 3D lane runner itself is not in this branch.** `arena-api/r3d-core`, `r3d-art` and `r3d-hud` have only ACK files so far.
4. **Level 2 has no level file** (`src/levels/level2.js` is not on any branch). Its table entry and geometry are tested via `LEVEL_TABLE[2]`. `reports/arena-agent/levels.md` (promised by the levels ACK) is still missing.
5. **The 2D runner is still the live game.** `index.html` loads `game.js`, a 2D canvas game from base. Ahmad's rule says no 2D; the brief says the 2D runner is superseded. Not changed here.
6. **Brochure texture is about 7.37 MB** (1920x960 RGBA). The brief's cap for the brochure is 0.3 MB. Its own report checks only geometry (552 bytes).
7. **Open decision: "repeats".** The binding table's repeats (5 to 9) are used as labelled arches. If they must be track repeats, the track count becomes about 31 to 70 (see table) and the arch concept goes away. The advisor needs to choose. Either way the physical track is the same.

## UNVERIFIED

- Runtime behaviour: no browser in the sandbox. Frame rate, draw calls, triangle counts, texture memory and the 80 fps target are not measured.
- Visual look of the blocks and curve arches: not seen.
- The solver proves a route exists under its own physics model. Whether a human can play it at these speeds is not tested.
- Skeleton and brochure component counts are the branches' own numbers, not re-measured here.
- Cast frames: the cast ACK says "no visual change". The cast tests pass (8/8), but I did not diff the frames.
- Stop numbers (#2, #7, #8, #11, #14, #17, #20, #21) are proposals in TOUR_BRIEF and are not approved by Ahmad.

## Estimates

None. No percentages are given.

## Next steps

1. Advisor: confirm whether "repeats" are labelled arches (current engine) or track repeats (about 31 to 70 per level). Either way durations are now inside 40-90 s and tested.
2. Runner Core: push `src/core.js`, `src/scene.js`, `src/art.js`. Then `build.mjs` and `tests/r3d-core.test.mjs` can run. Do not edit that test.
3. Levels: add `src/levels/level2.js` and `reports/arena-agent/levels.md`.
4. Decide on the 2D `game.js` (keep as a crash fallback only, flagged to Ahmad first) and on the brochure texture size.
