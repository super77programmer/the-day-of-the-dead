# Arena agent report - the 3D lane runner levels (levels 1, 3, 4, 5, 6)

Branch: `arena/a08feece-the-day-of-the-dead` (based on `arena-api/r3d`).
Role: levels. Files I own and touch: `src/levels/engine.js`, `src/levels/level1.js`,
`src/levels/level3.js`, `src/levels/level4.js`, `src/levels/level5.js`,
`src/levels/level6.js`, `src/levels/README.md`, `tests/arena-levels.test.mjs`,
`reports/arena-agent/levels.md`, `reports/arena-agent/REPORT.md`.
Files I do not touch: `pathmodel.js`, `vendor/three.min.js`, `src/core.js`,
`src/scene.js`, `src/art.js`, the files of the other agents, `main`.

Nothing is merged, published or deployed. `main` was never touched.

## VERIFIED

Verified by the tests in `tests/arena-levels.test.mjs` (node --test, exit code 0) and
by the exact numbers printed by the engine.

### 1. The binding numbers of every level

| Level | Piece | Equation | Domain | Duration | Labelled repeats | Speed | Track length |
|---|---|---|---|---|---|---|---|
| 1 | line 1 | `y = 0.5x` | 0 <= x <= 4 | 48 s | 5 | 8.0 -> 9.4 m/s | 417.6 m |
| 3 | line 3 | `y = -0.25x + 4` | 8 <= x <= 12 | 56 s | 6 | 9.2 -> 10.6 m/s | 554.4 m |
| 4 | parabola 4 | `y = -0.5(x - 14)^2 + 3` | 12 <= x <= 16 | 64 s | 7 | 9.8 -> 11.2 m/s | 672.0 m |
| 5 | line 5 | `y = 0.25x - 3` | 16 <= x <= 20 | 72 s | 8 | 10.4 -> 11.8 m/s | 799.2 m |
| 6 | parabola 6 | `y = -0.5(x - 22)^2 + 4` | 20 <= x <= 24 | 80 s | 9 | 11.0 -> 12.4 m/s | 936.0 m |

Track length is `(speedStart + speedEnd) / 2 * duration`, the equation and the domain
come from `pathmodel.js` (`piece.equation`, `piece.min`, `piece.max`), and `a` for the
parabola levels is `piece.a` from the same file.

### 2. The binding geometry

* `forward = 3 * (x - domain start)` inside every repeat, the repeats tile the track
  on the uniform 1.5 m block grid: `forward = repeat * 13.5 + 1.5 * sample`;
* `block top = 0.30 * f(x)` metres for every block, checked against `pathmodel.js`
  with a tolerance of 1e-12;
* one repeat spans 12 m (first to last block centre), nine blocks, 1.5 m apart,
  sampled every 0.5 x-unit, 0.60 m deep;
* lanes at -2.4 m, 0 m and +2.4 m;
* a zero-height sample is a floor marker (`kind === 'marker'`), never a block;
* the trackside sign carries the equation, the domain and `a` (`level.sign`).

### 3. Every obstacle row is solvable

The test walks every row of every level: at the forward position of a row, at most
two of the three lanes are blocked (the runner always has a lane), and every blocked
lane can still be cleared with the allowed moves - a block is at most 0.90 m in the
route lane and at most 1.20 m in the profile lane, both below the 1.45 m jump apex,
and a bar has a 0.95 m underside, above the 0.68 m slide collider.

### 4. The timed route of every level

The solver is a beam search over the exact 120 Hz physics. Its route is replayed
through `simulate()` (the same physics, no search involved) and the result is:

| Level | Route found | Hits | Coins | Finish | Distance | Inputs | Smallest gap between two inputs |
|---|---|---|---|---|---|---|---|
| 1 | yes | 0 | 260 / 260 | 48.01 s | 417.6 m | 15 | 1.60 s |
| 3 | yes | 0 | 355 / 355 | 56.01 s | 554.4 m | 20 | 1.30 s |
| 4 | yes | 0 | 425 / 425 | 64.01 s | 672.0 m | 24 | 1.35 s |
| 5 | yes | 0 | 511 / 511 | 72.01 s | 799.2 m | 30 | 1.25 s |
| 6 | yes | 0 | 598 / 598 | 80.01 s | 936.0 m | 34 | 1.20 s |

The smallest gap between two mandatory inputs is 1.20 s, so the contract's 1.0 s
rule holds on every level. The exact input lists are in `reports/arena-agent/REPORT.md`.

### 5. The exact test output

```
$ node --test tests/*.test.mjs
ok 1 - the five levels of this branch carry the binding numbers
ok 2 - the track length follows the binding duration and speed ramp
ok 3 - every block top is exactly 0.30 * f(x) and every forward is 3 * (x - domain start)
ok 4 - one repeat spans 12 m: nine blocks, 1.5 m apart, 0.60 m deep, sampled every 0.5 x-unit
ok 5 - a zero-height sample is a floor marker, never a block
ok 6 - the trackside sign carries the equation, the domain and the coefficient a
ok 7 - the coins mark the safe neighbouring route, one per profile row
ok 8 - every obstacle row of every level can be passed - no unfair spawn
ok 9 - the timed route of every level: no hit, every coin, 1.0 s between the inputs
ok 10 - the physics keep the binding tuning
ok 11 - a hit is counted once, and the first hit says what it was
ok 12 - the shared engine builds every level file, and the browser build exposes it
ok 13 - piece 1: equation, domain, type and coefficient
ok 14 - piece 2: equation, domain, type and coefficient
ok 15 - piece 3: equation, domain, type and coefficient
ok 16 - piece 4: equation, domain, type and coefficient
ok 17 - piece 5: equation, domain, type and coefficient
ok 18 - piece 6: equation, domain, type and coefficient
ok 19 - endpoints and all five joins have the specified heights and are continuous
ok 20 - parabola vertices are maxima and vertex plus one point gives a = -0.5
ok 21 - grounded player height equals f at 200 evenly spaced samples
ok 22 - each boundary has exactly one lookup owner, including the finish
ok 23 - marigolds float above every integer from 1 through 23
ok 24 - seeded obstacles are anchored to the curve and clear of joins and the altar
ok 25 - jump arc peaks halfway through and lands back on f
ok 26 - a jump next to a join lands before the next piece can be traversed airborne
ok 27 - pure collision checks distance, ground clearance and sliding under banners
ok 28 - lives drain once per collision, then refill at the current piece without losing flowers
ok 29 - runner advances automatically and trace follows the ground to the altar in 25 seconds
ok 30 - timed jumps and slides clear the full default course with every life and flower
ok 31 - held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0
ok 32 - grounded hero stays exactly on f(x) and a jump returns exactly to f(x)
ok 33 - jump buffering: a press up to about 110 ms before landing still jumps on landing
ok 34 - coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed
ok 35 - every jump lands by the end of its piece and the join stays on f
ok 36 - landing creates a short squash and emits jump and land events
ok 37 - piece info reports slope for lines and a for parabolas
ok 38 - camera follow is smooth and converges on the target
ok 39 - slide lasts about 0.6 s and lowers the body under a banner
ok 40 - seeded course mixes banners and hurdles, deterministic, clear of joins and the altar
ok 41 - a scripted player clears 300 seeded courses at every pace without a hit
ok 42 - three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
# tests 42
# pass 42
# fail 0
```

(Tests 13 to 42 are the tests that were already in the repository: `pathmodel.test.mjs`
and `runner.test.mjs`. They were not changed, not weakened and not skipped.)

### 6. `pathmodel.js` was not edited

`git diff b55b265 --quiet -- pathmodel.js` is empty on this branch (the base
commit of this branch is `b55b265`).

## FAILED

Nothing in the scope of this branch is failing at the end of the work. The tests
above pass, the exit code of `node --test tests/*.test.mjs` is 0.

One defect was found and fixed during the work, and it is recorded here because it
is the reason the level shape changed:

* the engine that was committed as `cb28da2` never applied a jump (`stepRun` wrote
  the jump start into the new state and then overwrote it with the value of the old
  state), and a lane change was a teleport (the lateral position was read from the
  old state, so the runner jumped sideways instantly). The routes that the old
  solver reported as clean were only clean because of those two defects. Fixed in
  commit `7b1104f`.

## UNVERIFIED

These are the parts I could not verify in this sandbox. They are not guesses about
the game, they are the checks that need a browser or another branch.

* **The 3D scene.** No scene file exists on this branch (`src/scene.js` belongs to
  the core branch). Nothing was rendered, so the block shapes, the coin trail, the
  slide bars, the jump blocks, the labelled arches and the trackside sign have never
  been seen.
* **The feel of the game.** The jump, the slide and the lane change were verified
  numerically only. Nobody has played the levels.
* **Frames per second.** The performance caps of the contract (100 draw calls,
  150k triangles, 24 MiB textures, one render pass, no shadows or bloom, six
  recycled 24 m chunks, pools of 192 coins and 64 obstacles, 120 Hz fixed step) are
  not touched by my files, but the real frame rate on the target laptop is unverified.
* **The input feel.** The 1.0 s rule was checked on the timed route of the solver.
  A human player pressing the arrow keys has not been tested.
* **The scene integration.** The engine exports `window.R3D.Levels` and the level
  files export `window.R3D.LevelData[id]`, but no build step that inlines them into
  `dist/runner3d.html` was run from this branch (the build belongs to the tests and
  build branch).
* **Level 2.** It is the second agent's level and is not in this branch.

## Decisions and readings of the contract

* **"repeats"** is the number of labelled curve arches, not the number of nine block
  profiles. The duration and the speed ramp fix the track length (417.6 m for L1) and
  one profile spans 12 m, so a level holds far more profiles than the table number.
  The nine sample profile tiles the whole track; the arches are spread over it and
  the last one stands at the ofrenda gate.
* **"one profile per lane"** is read as: every repeat lays one curve profile (nine
  blocks) in one lane, and the lanes rotate, so every lane carries the same profile
  along the level. A profile that swept across the three lanes inside one repeat
  would need a new input every 4.5 m (about 0.45 s) and would break the 1.0 s rule
  for the mandatory inputs.
* **The lane schedule** (`PROFILE_PATTERN` / `ROUTE_PATTERN` in the engine) is
  searched, not guessed: the runner is never in the profile lane, the runner changes
  at most one lane per wave and only while the profile sits in the third lane (so a
  crossing never passes a block), and the profile never arrives in the lane the
  runner has just left (so the crossing can happen at the end of a wave and every
  coin is still collected).
* **The route lane carries the curve as well**: the coin trail sits at
  `0.30 * f(x)`, so the printed curve is visible twice, once as the obstacle
  staircase and once as the line of coins.
* **The jump and the slide are part of the route**: every wave carries one obstacle
  in the route lane - a slide bar at the low part of the curve on even waves, an
  isolated jump block (at most 0.90 m, so a normal jump clears it) at the rising
  part on odd waves.
