# World Builder verification: room-prop clearance

Branch `arena-api/builder`. Task: check that room props do not block doorways, stairs or the guided tour path. Fix only clear bugs.
Toolchain: `/tmp/opencode/dde-node/bin/node` v22.21.1 with the repo's existing `node_modules` symlink (read only). Nothing was pushed to main and nothing was deployed.

Commits for this task:

| SHA | Content |
| --- | --- |
| `edcb6e0` | Probe `reports/builder/clearance-probe.mjs` plus the claim update. |
| `42bb042` | Fix 1: dining-room skirting across the stair-hall doorway (`src/world/family-home.ts`). |
| `f3d2691` | Fix 2: playroom skirting across the west-study passage (`src/world/upper-home.ts`). |
| `f502626` | Probe results `clearance-probe.json`, software-render shots, and the open finding. |

Method: `node reports/builder/clearance-probe.mjs` builds the real room builders headless (living homes, entrance home, family home, upper home). It tests every mesh's world AABB, not just `userData.solid` colliders, against doorway openings, the stair flight and the tour body. The tour body comes from `journeyPose`, with radius .24 and a height band from eye-1.55 to eye+.15, which matches `blockedAt`. Stair treads (`floorHeight`) and other stair structure are excluded by name or shape. The probe exits 1 while any candidate remains. Its current exit status is 1, from finding F3.

## VERIFIED

- **Living-home east doorways (3).** No mesh other than doorway structure enters the opening box x 28.6..30.4, z centre±0.98, y 0.06..2.7 at centres -28.1, -21.4 or -13.9.
- **Builder wall displays (paper board, bread rack, garland rack).** All three span x 23.67..25.63 and y 1.43..2.21. They miss both window openings (x 21.475..22.925 and 26.325..27.775) and stay west of the door zone (x > 27.9). They sit 2.198 / 2.215 / 2.21 m from the lane centre and are not colliders. `tests/preparation-wall-props.test.mjs` passes 2/2.
- **Tour through the three living homes.** The probe swept progress .92...985 in 13001 samples against all 3088 living-home meshes and found 0 intrusions. The actual interior passes are about .9299-.9344, .9389-.9433 and .9480-.9525. (My first probe run used .936-.9805 and missed the first pass. That window was corrected before these results.)
- **Upper-home stair flight.** None of the 18 treads (x -17.0..-15.4, 2.0 m headroom above each) has a non-structural mesh. The 1.2 m approach in front of the first tread (z -15.4..-14.2) is also clear.
- **Family house tour sweep.** Progress .34...788 was swept in 10001 samples against 6137 meshes. After both fixes, the only candidate left is F3.
- **Tests.** The targeted set (`family-home-geometry`, `family-home-occlusion`, `household-life`, `lane-17-gameplay-physics`, `home-layout`, `preparation-wall-props`) passed 39/39 before the fixes and 39/39 after. `tsc --noEmit` exits 0.
- **Measured budgets.** These are real `measureScene` numbers on the full neighbourhood, not projections. Each fix added one instance and no draws: family went from 705 to 706 instances, upper-home from 1602 to 1603. Current rows: living-home-paper 38 draws / 611 instances (cap 42/620), living-home-kitchen 34/424 (cap 38/450), living-home-portrait 38/656 (cap 42/670).
- **Software render only.** Rendered with Chromium headless shell 1248 on SwiftShader through a temporary standalone harness page (since deleted) using simplified lights. The production app, lighting and post-processing were not used. Shots are in `reports/builder/shots/` and the script is in `shots/shoot.mjs`.
  - `01` shows the dining-room stair doorway with no board across the threshold.
  - `02` shows the playroom west passage clear. The thin line in that shot is the flush seam between the two floor slabs at y 3.30. Nothing rises above the floor there.
  - Uncommitted shots (paper display, kitchen display, portrait display, and tour poses .9300, .9322, .9411, .9502) showed the displays on the side walls with the central lane clear.

## FAILED

- **F1, fixed in `42bb042`.** The dining-room west skirting was one unbroken board spanning the stair-hall doorway (no gap at the door).
  - Board bounds: x -12.973..-12.927, y 0..0.25, z -16.475..-8.025.
  - Doorway opening: z -15.785..-13.615, between the jambs at -15.83 and -13.57.
  - The tour body hit it at progress .5597, position (-12.7, 1.75, -14.75).
  - It is not a collider, so the visitor walked through a visible 25 cm bar.
  - The board is now two pieces that end inside the jambs.
- **F2, fixed in `f3d2691`.** The playroom west skirting also ran unbroken across the open passage into the west study.
  - Board bounds: x -22.793..-22.747, y 3.30..3.52, z -16.45..-9.15.
  - Passage opening: z -16.0..-14.25, measured from the wall lintel bounds.
  - The tour body hit it at progress .64657, position (-22.59, 5.05, -15.1).
  - The board is now two pieces.
- **F3, open, not fixed.** The tour camera passes through the "Study companion arranging marigolds and keepsake notes" resident (`src/world/upper-home.ts`, placed at (-24.85, 3.269, -13.45)).
  - The tour body's min x is about -24.71 while the figure's AABB max x is -24.671 (face), -24.674 (torso) and -24.71 (pelvis). The first hit is at progress .6484, position (-24.45, 5.05, -13.97).
  - The software render `shots/08-west-study-companion-6484.png` shows her head filling about a third of the frame.
  - Not fixed because she is a resident, not a prop, and a fix means moving her or changing tour frames .644-.651. Both are outside this lane's claim. Handed to the camera/designer lanes.
- **Pre-existing, not caused by this lane: scene budget.** `tests/scene-budget.test.mjs` "the living town holds its per-district draw, instance and memory budgets" fails before and after the fixes. Breaches:
  - artisan-quarter draws 269 > 260
  - cemetery draws 324 > 195 and instances 8653 > 8500
  - home draws 108 > 78, instances 3415 > 3400 and geometry 2560.8 > 1500 KB
  - upper-home draws 82 > 70 and geometry 1105.6 > 450 KB
  - family-avenue draws 62 > 55
  - crossing draws 28 > 25
  - actors draws 7666 > 7400 and instances 11020 > 9600
  - particles instances 1264 > 1000
  - Detail lane draws 98 > 60
  - total draws 10713 > 10300 and instances 90626 > 90000

  In the same run, these also failed: "Academic Tour sends CD Insert to DDE 6 and gates the theater handoff on a completed drive" and "Academic Tour pauses for DDE 6 and returns to the theater only after a completed bridge drive".
- **Pre-existing failures from a partial full-suite run before any fix (unrelated files):**
  - `tests/afterlife-procession.test.mjs`
  - `tests/afterlife-remaster.test.mjs`
  - `tests/gran-mercado.test.mjs`
  - "Data / Files shows unsupplied files as notes, not dead Download or Watch links"
  - "lane 19 audit runs, passes its automated invariants and covers every requirement step"
  - "the built drape survives the world static merge, hides the stage shut and clears it open"
  - "a guided tour cannot land at the reserved seat facing a closed drape, or watch the cycle loop past it"
  - "the companion and visitor enter through the actual doorway before approaching their seats"
  - "the stage stays readable from the reserved seat in the stalls"
- **Pre-existing stair-related failure.** `tests/afterlife-theatre.test.mjs:147` fails with the error `Opera gallery stair, floor to first gallery is not a named group`. The opera gallery stairs do not exist in `src`. This is missing geometry, not a prop blockage, and was left alone (no new features).

## UNVERIFIED

- **Full `npm test`.** The run hit a 30-minute timeout and was stopped after 716 result lines, so there is no full-suite pass/fail count. The lane-19 test rewrote `reports/recovery/graded-deliverables.json` and `reports/recovery/lane-19.md` during that run; both were restored with `git checkout`.
- **Other build and audit steps.** `npm run build`, `npm run audit:world` and `npm run audit:budget` were not run.
- **Other stairs not probed.** The probe did not cover the artisan workshop stairs (three flights), the remaster playroom/bedroom stairs, or the theatre and afterlife stairs. Only their existing tests apply.
- **Other doorways not scanned.** Free-roam doorways outside the living homes, the dining stair door and the west-study passage were not scanned exhaustively.
- **AABB precision.** All probe hits are AABB-based, which overstates rotated meshes. F3's overlap is small (under 4 cm) by AABB, but the render shows how close she is.
- **Animation.** Residents were checked in their build pose only.
- **Real GPU and production app.** Visuals in the production app on a real GPU, lighting/contrast, readability in motion and frame timing are unverified. The renders above are software renders only.
- **REPORT.md is out of date.** Its statement that no Node verification was possible is superseded by this file.
