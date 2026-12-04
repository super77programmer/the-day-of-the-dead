# Tour 24 harness report

Harness: `tests/tour24-harness.test.mjs` (commit bb4e5bd)
Source under test: `src/world/journey.mjs` (`stops`, `journeyPose`, `boundWalk`), `src/world/walkable-area.mjs` (`groundRooms`), `src/world/home-layout.mjs`.
Command: `node --test tests/tour24-harness.test.mjs`

## Status: NOT RUN

`node` is not installed in this environment (`node: command not found`), so the suite could not be run.
No pass/fail results exist yet. Nothing below is a result.

| # | Stop | Setting | Camera target | Pose | Route from previous |
|---|------|---------|---------------|------|---------------------|
| 01 | threshold | exterior | not run | not run | start of route |
| 02 | street | exterior | not run | not run | not run |
| 03 | home | interior | not run | not run | not run |
| 04 | music-salon | interior | not run | not run | not run |
| 05 | hearth-parlor | interior | not run | not run | not run |
| 06 | family | interior | not run | not run | not run |
| 07 | playroom | interior | not run | not run | not run |
| 08 | west-study | interior | not run | not run | not run |
| 09 | overlook | interior | not run | not run | not run |
| 10 | celebration | exterior | not run | not run | not run |
| 11 | plazuela | exterior | not run | not run | not run |
| 12 | plaza | exterior | not run | not run | not run |
| 13 | crossing | exterior | not run | not run | not run |
| 14 | market | exterior | not run | not run | not run |
| 15 | artisan-courtyard | exterior | not run | not run | not run |
| 16 | workshop | interior | not run | not run | not run |
| 17 | kitchen | interior | not run | not run | not run |
| 18 | preparation | interior | not run | not run | not run |
| 19 | avenue | exterior | not run | not run | not run |
| 20 | cemetery | exterior | not run | not run | not run |
| 21 | tomb | interior | not run | not run | not run |
| 22 | tombs | exterior | not run | not run | not run |
| 23 | graves | exterior | not run | not run | not run |
| 24 | garden | exterior | not run | not run | not run |

## What each check asserts

- Camera target: progress is in [0,1]; position and target are finite vec3; the target is more than 1 m from the camera; pitch is below the gimbal limit; fov is in 30..90.
- Pose: each stop is classed interior or exterior. An interior pose must sit inside an interior envelope (family home ground or upper floor, the three row homes, the Panteon mausoleum) at a floor eye height (1.75, 5.05 or 5.35). An exterior pose must sit outside every envelope with an eye height of 1.5 to 3 m. Ground poses must be on a `groundRooms` rectangle and survive `boundWalk` with no more than 0.15 m of drift.
- Route: progress increases from the previous stop. 2000 `journeyPose` samples between the two stops must be finite, move no more than 0.75 m per sample, and stay within 0.15 m of `boundWalk` walkable ground.

## Blockers

1. `node` is not available, so the step 3 run could not happen.
2. Branch conflict, reported and not resolved: this worktree (`/home/ahmedramyeais/we`) is checked out on `arena-api/lane-e`, and RULES.txt names that branch. `arena-api/tester` is checked out in another worktree outside this one, and its local tip is an unpushed commit `e2cc6a6` ("Add headless production tour checkpoint harness"). `origin/arena-api/tester` does not exist. Pushing this worktree to `arena-api/tester` would create a remote branch that diverges from that local commit, so nothing was pushed.

## Recommendations

- Install Node 22 or newer in this worktree's environment, then run `node --test tests/tour24-harness.test.mjs` and replace the table above with the real results.
- Decide who owns `arena-api/tester`. Either let this lane push `HEAD:arena-api/tester`, or move bb4e5bd onto the tester worktree's branch after that lane's owner checks `e2cc6a6`.
- The interior/exterior labels and envelope boxes live in the test because `journey.mjs` has no interior flag. Add a `setting` field to each stop in `src/world/journey.mjs` so this does not drift.
- The likeliest failures are the stair legs (family to playroom, overlook to celebration) and doorway thresholds missing from `groundRooms`. If route drift fails, look at those legs first.
