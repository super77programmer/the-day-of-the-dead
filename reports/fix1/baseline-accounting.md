# Baseline accounting: the 32 failures in review.md

Source: only `./review.md` (independent review on `arena-api/rev2`, range `1eff841..41770b6`, Node v22.21.1). I did not re-run any tests or change any code. Every claim below comes from that file.
"Fix lanes" means the nine commits in `1eff841..41770b6`. A test counts as **pre-existing** if review.md reports it failing at `1eff841`.

## Totals

| Bucket | Tests | Files |
|---|---:|---:|
| A. Pre-existing, on the 49-row baseline list | 19 | 16 |
| B. Pre-existing, not on the 49-row list | 7 | 4 |
| C. New regressions introduced by fix lanes (D1–D6) | 6 | 6 |
| **Total** | **32** | **26** |

This matches the review's headline numbers (32 fail, 26 files exit 1). The per-suite table adds up to 32.

**Discrepancy:** review.md says the baseline carry-overs are "21 tests in 17 files". Its own per-suite table gives **19 tests in 16 files** for those rows. 19 + 7 + 6 = 32, while 21 + 7 + 6 = 34. The "21/17" figure is wrong, so 19/16 is used here.

## A. Pre-existing, on the baseline list (19)

| # | Test file (fails) | Root cause per review.md | Predates fix lanes |
|---|---|---|---|
| 1 | afterlife-procession (1) | `ESCORT_SECONDS` import missing [row 3] | Yes |
| 2 | afterlife-remaster (1) | `avenueFacades` import missing [row 4] | Yes |
| 3 | afterlife-theatre (1) | galleries/stairs assertion [row 5] | Yes |
| 4 | escort-clock (1) | `ESCORT_SECONDS` export missing [row 10] | Yes |
| 5 | gran-mercado (1) | `granMercado` export missing [row 12] | Yes |
| 6 | opera-curtain (1) | `OPERA_SCORE_TRACK` missing [row 21] | Yes |
| 7 | opera-journey (1) | doorway assertion [row 22] | Yes |
| 8 | opera-stage-sightline (1) | stage sightline [row 23] | Yes |
| 9–12 | opera-visible-motion (4) | four visible-motion tests [rows 24–27] | Yes |
| 13 | phase12-presentation-polish (1) | opera/escort bounds [row 28] | Yes |
| 14 | phase5-two-concerts-parades (1) | opera house singer/band [row 31] | Yes |
| 15 | recipient-seat (1) | elder seat [row 37] | Yes |
| 16 | scene-budget #4 (1) | living-town budget [row 38] | Yes |
| 17 | street-crowd-ambience (1) | warmth/light counts [row 41] | Yes |
| 18 | theatre-performance (whole file, 1) | `SyntaxError`: `theatreDancePose` declared twice (test imports `theatre-performance.mjs` at lines 3 and 9) [row 42, D7] | Yes |
| 19 | world-verification #2 (1) | prop colliders [row 49] | Yes |

Recurring cause: rows 1, 2, 4, 5 and 6 are missing exports or imports, so whole files fail at module load. The opera/escort tests (7–14) form one cluster. Row 18 is a defect in the test file itself.

## B. Pre-existing, not on the baseline list (7)

All 7 fail at `1eff841` too, according to review.md.

| # | Test | Root cause per review.md | Predates |
|---|---|---|---|
| 20 | phase14-three-modes-and-perf #9 | Academic CD completion gating not satisfied | Yes |
| 21 | phase14-three-modes-and-perf #12 | Same cluster as #9 | Yes |
| 22 | reading-visit-state #1 | Not stated | Yes |
| 23 | reading-visit-state #2 | Not stated | Yes |
| 24 | storybook-and-opera #1 | Not stated (probably the opera cluster) | Yes |
| 25 | lane-19-presentation #6 | Not stated | Yes |
| 26 | lane-19-presentation #7 | Not stated | Yes |

The 49-row baseline list does not include these, even though they fail at `1eff841`. Either the baseline (Node 24.22.1) missed them, or they depend on the environment.

## C. Regressions introduced by fix lanes (6)

Each one passed at `1eff841` and fails at `41770b6`. They were attributed by bisecting per commit.

| # | Test | Commit | Root cause per review.md |
|---|---|---|---|
| 27 (D1) | pad #10 "phone-pad scope is explicit" | 03797bc QA DDE 6 | The PS5 game no longer ignores phone input in Teacher Mode |
| 28 (D2) | journey #12 walkingEyeHeight | 2820223 L21 | Playroom eye height is 1.75 instead of 5.05; the upper floor gets ground-floor height |
| 29 (D3) | afterlife-recovery #3 checkpoint handoff | f2ed7c2 L18 | `noteCameraReset is not defined` inside the extracted `setMode` source |
| 30 (D4) | round34-features #7 resetCamera | f2ed7c2 L18 | `resetCamera` no longer applies the authored pose |
| 31 (D5) | phase13-afterlife-city-and-script #2 | f2ed7c2 L18 | The 1s cursor hold delay is no longer configured |
| 32 (D6) | disc-chip-fix #2 | bd44435 QA film handoff | `syncContextAction(true)` is no longer called after `setExplore(true)` in the academic tour |

By lane: L18 (f2ed7c2) caused 3, and QA DDE 6, L21 and QA film handoff caused 1 each.

## Other notes

- **Previously failing, now passing:** phase14 #18 (Rally lifecycle/bfcache) and the 30 baseline rows the review did not reproduce. Some of these may be due to Node 22 vs 24 rather than real fixes.
- **D8 and D9** are duplicate symbols, not test failures. They are excluded from the 32.
- **Weakened tests:** 8176b9d loosened assertions in 4 test files (`controls-accessibility`, `input-lifecycle`, `phase14`, `scene-budget`). That conflicts with the RULES ban on weakening tests. Because of it, the pass counts in those suites, including scene-budget showing only 1 fail, are not like-for-like with the baseline.
- **Unclear SHA:** review.md's closing section cites commit `0baa646…` and a push. That cannot be checked from this worktree.

## Recommendations

1. **Block the merge on bucket C.** Each new regression should go back to its owning lane: L18 gets D3–D5, and the QA DDE 6, L21 and film-handoff owners get D1, D2 and D6.
2. **D3 first.** It is a ReferenceError, which suggests a real runtime break in `setMode`, not just a stale test contract.
3. **Have reviewers sign off on 8176b9d's test loosening** (RULES: never weaken a test). The 4 files should be re-run with their original assertions to get an honest count.
4. **Correct the baseline:** add the 7 tests in bucket B to `reports/recovery/codex-baseline-failures.md`. Re-run the 30 rows that no longer reproduce on Node 24.22.1 to tell real fixes from environment effects.
5. **Fix the review's arithmetic** ("21 tests in 17 files" should be 19 in 16).
6. **Bucket A is cheap to fix but outside these lanes.** Restoring the missing exports (`ESCORT_SECONDS`, `avenueFacades`, `granMercado`, `OPERA_SCORE_TRACK`) and the duplicate import in theatre-performance should be assigned explicitly. No owner should be assumed.
7. **Get explicit sign-off for edits to forbidden areas** (camera, tour, rooms, terrain, games, QA hook), as the review lists them.
