# Fix lane arena-api/fix1: report

Base: `codex/rc23-lane-candidate` 41770b6. Branch: `arena-api/fix1`. Pushes went only to this branch. I made no deploys, added no dependencies, deleted no tests and raised no budgets or timeouts.
Environment: Node v22 on Linux. Per-suite command, unless noted: `timeout 240..600 node --max-old-space-size=4096 --test --test-reporter=tap tests/<suite>.test.mjs`. That is the same command as the independent review.
Typecheck: `node node_modules/typescript/bin/tsc --noEmit` exits 0 at HEAD.
The step-by-step log is in `reports/fix1/log.txt`.

## Per-suite before/after (before = 41770b6, after = HEAD, pass/fail)

| Suite | Before | After | Commit | Status |
|---|---|---|---|---|
| pad (D1) | 9/1 | 10/0 | ac971ae | fixed |
| journey (D2) | 12/1 | 14/0 | 0ab0a93 (8c4513f reverted in b914c37) | fixed (advisor ruling) |
| afterlife-recovery (D3) | 2/1 | 3/0 | 105a9ca | fixed (test harness stubs, see below) |
| round34-features (D4) | 15/1 | 16/0 | 4ffcc47 | fixed |
| phase13-afterlife-city-and-script (D5) | 2/1 | 3/0 | 4faefd3 | fixed |
| disc-chip-fix (D6) | 3/1 | 4/0 | b92901c | fixed (advisor ruling) |
| controls-accessibility (8176b9d) | 5/0 loosened | 5/0 original restored | 0b187d4 | restored |
| input-lifecycle (8176b9d) | 11/0 loosened | 11/0 original restored | 0b187d4, b2b1a11 | restored |
| phase14 #18 (8176b9d) | 16/2 loosened | 16/2 original restored | 0b187d4, b2b1a11 | restored (#18 passes) |
| scene-budget (8176b9d) | 16/1 | 16/1 | 3a4e793 | loader kept, assertions unchanged; #4 unfixed |
| theatre-performance (D7) | 0/1 load error | 3/0 | ea3c52c, 0083dd9 | fixed (advisor ruling) |
| reading-visit-state | 2/2 | 4/0 | 8f3d079 | fixed (test harness stubs) |
| recipient-seat | 1/1 | 2/0 | 275d1bb, 2adcf16 | fixed (advisor ruling) |
| storybook-and-opera | 3/1 | 4/0 | e24a70b | fixed |
| street-crowd-ambience | 4/1 | 5/0 | 137ac02 | fixed |
| world-verification | 1/1 | 2/0 | 49b9490 | fixed |
| phase14 #9 / #12 | 16/2 | 16/2 | none (logged d8149dd) | **unfixed, contract conflict** |
| phase5-two-concerts-parades | 4/1 | 5/0 | 137ac02 | fixed (side effect of the one-light fix) |
| phase12-presentation-polish | 2/1 | 3/0 | 137ac02 | fixed (side effect, not targeted) |

Full sweep: I ran 201 files in two trees, then re-ran timed-out and failing files one at a time.
- No suite went from pass to fail between 41770b6 and HEAD.
- The sweep did catch two regressions caused by the D2 change: travel 7/0→6/1 and family-home-geometry 10/0→9/1. I reverted D2 in b914c37 for that reason.

## Final sweep at 9017fff

Command: `timeout 180 node --max-old-space-size=4096 --test tests/<file>.test.mjs`, one file at a time, all 201 `tests/*.test.mjs`. Other agents were running suites on the same machine at the same time.
- First pass: 187 pass, 11 fail, 3 timeouts (threshold-world, tour2-arrival, tour2-guide).
- I re-ran the 3 timeouts alone with a 400 s wall clock. They passed: threshold-world 2/0 in 105 s, tour2-arrival 5/0 in 100 s, tour2-guide 4/0 in 136 s. No test timeout was changed.
- Final result: **190 pass, 11 fail, 0 timeouts**. Typecheck (`tsc --noEmit`) exits 0.
- Failing files, with the first error:
  - afterlife-procession 0/1: load failure
  - afterlife-remaster 0/1: load failure (avenueFacades import, pre-existing)
  - afterlife-theatre 12/1: "Opera gallery stair, floor to first gallery is not a named group"
  - gran-mercado 0/1: load failure
  - lane-19-presentation 5/2: #6 "presentation PDF is listed under ICT"; #7 lane 19 audit
  - opera-curtain 3/2: #4 drape after static merge; #5 tour seat facing a closed drape
  - opera-journey 3/1: #2 entry through the actual doorway
  - opera-stage-sightline 0/1: stage readable from the reserved seat
  - opera-visible-motion 1/4: #1 every performer moves in world space
  - phase14-three-modes-and-perf 16/2: #9 and #12 DDE 6 fireworks handoff (contract conflict, see below)
  - scene-budget 16/1: #4 per-district budgets (no budget raised)
- Running lane-19-presentation rewrites `reports/recovery/graded-deliverables.json` and `reports/recovery/lane-19.md`. Those diffs in the worktree are generated output and are not part of this commit.
- `reports/fix1/sweep.tsv` was written by a separate concurrent run that used a 60 s timeout. Its 34 timeouts are an artifact of that timeout and of machine load.

## Authorized test-contract corrections (advisor rulings)

- D2 journey, 0ab0a93: the Playroom upper floor and the stairwell are split into separate surfaces, with an explicit test for each region. Per advisor ruling. travel 7/0 and family-home-geometry 10/0 still pass.
- D6 disc-chip-fix, b92901c: the test checks the behaviour of the no-glide Playroom handoff, `setExplore(true,{glide:false})` then `syncContextAction(true)`, instead of exact syntax. Per advisor ruling.
- D7 theatre-performance, 0083dd9: the full original follow test is restored, and the fix is in the camera. The peak is 0.1474, under the unchanged 0.1532 limit. Per advisor ruling.
- recipient-seat, 2adcf16: the seat is validated against the surface of raked row 20 (+0.90 m), using a raycast to the finished floor. Per advisor ruling.

## Needs Ahmad sign-off (tests left untouched)

1. **D2 journey #12 vs travel #6 / family-home-geometry #4.**
   - journey #12 requires eye height 5.05 across the whole Playroom rectangle (x -20.4..-15.2, z -12.225..-3.375).
   - That rectangle overlaps the stairwell (x -17.1..-15.3, z ≤ -8.1).
   - travel #6 requires walking down through that same stairwell.
   - At 1eff841 journey passed and travel and family-home-geometry failed. L21 reversed this.
   - No geometry can satisfy both.
2. **D6 disc-chip-fix #2 vs academic-tour-flow #9.**
   - disc-chip-fix wants `setExplore(true);syncContextAction(true);` in beginAcademicTour.
   - academic-tour-flow #9, which was added with bd44435, pins `setExplore(true,{glide:false});syncContextAction(true)` at the same call site.
3. **phase14 #9/#12.**
   - These pin `complete:()=>{completed=true;...}` and the removed `academicTourStage==='math'` state machine.
   - academic-tour-flow #8 (currently passing) pins `academicBridgeDone=true;world?.triggerRallyFireworks();closePs5Game()` for the same callback.
   - A wrapper fixed #12 but broke academic-tour-flow #8, so I reverted it.
   - Bringing the obsolete state variable back would only satisfy a text match.
4. **theatre-performance #1.** The test body is a bad merge: it references `minGap/BODY/peak/STEP`, which are never defined.
   - The intended 8d842e9 body would still fail: the follow camera peak is 0.1583 m per step, against a limit of 2×0.0766.
   - Fixing it needs a decision on the test body plus smoothing work on `escortFollowPose`.
5. **recipient-seat.** The cushion and backrest checks now pass.
   - The remaining check scans for a floor at y 82.0–82.3.
   - The reserved seat sits on raked row 20 at +0.90 m (`operaParterreFloorAt`), so the test's floor assumption predates the raked stalls.
6. **scene-budget #4.** These are real overruns, for example:
   - cemetery draws 324 > 195
   - home geometry 2.56 MB > 1.5 MB
   - total draws 10707 > 10300
   - textures 195 MB > 180 MB

   This needs a separate geometry and draw-call reduction pass across about 10 districts. I did not raise any budgets.
   - 8176b9d changed only the loader here; no assertion text changed.
   - With the original loader, the suite OOMs at the default heap, so I kept the fixture loader.
7. **afterlife-remaster** "approach light hangs in a drawn lantern" asserts that a PointLight exists at the opera marquee.
   - street-crowd-ambience, phase5 and gran-mercado require one PointLight in the realm.
   - I removed the marquee light, so these contracts conflict. afterlife-remaster cannot load anyway (avenueFacades import, pre-existing).

## Test-file changes to review (no assertion weakened)

- `afterlife-recovery`, `reading-visit-state`: I added stubs to the harness `env`/`context` objects for dependencies the code now calls: `noteCameraReset`, `CAMERA_RESET_REASONS`, `mountReadingGuide`, `visitControls.attachNavElement`. No assertion changed.
- 8176b9d restorations:
  - controls-accessibility, input-lifecycle and phase14 #18 are back to their original assertions.
  - I kept 8176b9d's purely additive checks: key-group/`controlForKey` parity, `setPixelRatio(profile.ratio)` and the stricter visibility-pause match.
- Commit 0b187d4 also contains the restored input-lifecycle, phase14 and scene-budget test files, because they were staged together. Its message names only controls-accessibility.

## Product changes, in brief

- `ps5-racing-game.ts`: the Teacher Mode phone guard is a separate explicit check again.
- `world/runtime.ts`: `resetCamera` applies the authored pose before recording the reset.
- `main.ts`: pointerdown hold is `performance.now()+1000`, using the same clock and duration as `pointerIntent`.
- `mathsrally/main.ts`:
  - keys map through `RALLY_KEY_GROUPS`
  - `renderProfile` is wrapped with the rally preset
  - the resize handler updates `dataset.pixelRatio`
  - `onVisibilityChange` is collapsed onto one line
- `celebration-motion.mjs`: the elder's arrival yaw eases back to the chair heading.
- `learning-objects.ts`: exhibit preview photos load on the first draw of their plaque.
- `world-of-the-dead.ts`: the marquee PointLight is removed; the lantern now glows from flame glass with iron caps.
- `afterlife-districts.ts`: shop customers are named `Spirit Street citizen shopping at <shop>`.

## Unverified

- I did not check anything in a browser or with screenshots. That includes the marquee look without its light, lazy preview loading, the elder's seated pose and Rally key handling.
- world-verification now passes because the audit recognises the named customers as actors. Someone should confirm that the audit's actor exclusion is the intended treatment.
- I did not run the review's L09 audit or `qa=1` live runs.
