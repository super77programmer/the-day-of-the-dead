# REPORT - Arena agent, levels (3D lane runner levels 1, 3, 4, 5, 6)

Branch: `arena/a08feece-the-day-of-the-dead`
Base: `b55b265` (Coordinator: binding numbers from advisor) on `arena-api/r3d`
Date: 2026-12-04

Scope of this branch: the level data and the shared engine for levels 1, 3, 4, 5 and 6
of the 3D lane runner. One level file per level, one shared engine, `pathmodel.js`
reused as the mathematical source of truth and never edited.

Files I own and touch:

* `src/levels/engine.js` - the shared engine (geometry, level build, physics, solver)
* `src/levels/level1.js`, `level3.js`, `level4.js`, `level5.js`, `level6.js`
* `src/levels/README.md`
* `tests/arena-levels.test.mjs`
* `reports/arena-agent/ACK.md`, `reports/arena-agent/levels.md`, this file

Files I do not touch: `pathmodel.js`, `vendor/three.min.js`, `src/core.js`,
`src/scene.js`, `src/art.js`, the files of the other agents, `main`.

---

## VERIFIED

### The binding numbers

Printed by the engine for every level of this branch (exact values, no rounding on
the numbers that matter):

```
L1 | y = 0.5x | 48 s | 8-9.4 m/s | track 417.6 m
   repeats 30 | profile rows 270 | all rows 280 | bars 5 | jump blocks 5 | coins 260
L3 | y = -0.25x + 4 | 56 s | 9.2-10.6 m/s | track 554.4 m
   repeats 41 | profile rows 369 | all rows 383 | bars 7 | jump blocks 7 | coins 355
L4 | y = -0.5(x - 14)² + 3 | 64 s | 9.8-11.2 m/s | track 672.0 m
   repeats 49 | profile rows 441 | all rows 457 | bars 8 | jump blocks 8 | coins 425
L5 | y = 0.25x - 3 | 72 s | 10.4-11.8 m/s | track 799.2 m
   repeats 59 | profile rows 531 | all rows 551 | bars 10 | jump blocks 10 | coins 511
L6 | y = -0.5(x - 22)² + 4 | 80 s | 11-12.4 m/s | track 936.0 m
   repeats 69 | profile rows 621 | all rows 644 | bars 12 | jump blocks 11 | coins 598
```

* the equation, the domain and `a` are read from `pathmodel.js`;
* `trackLength = (speedStart + speedEnd) / 2 * duration`;
* the duration, the labelled repeat count and the two speeds are the binding numbers
  of the contract table.

### The binding geometry

| Rule | Where it is checked | Result |
|---|---|---|
| `forward = 3 * (x - domain start)` (inside a repeat) | test 3 | exact, 1e-12 |
| `block top = 0.30 * f(x)` metres | test 3 | exact, 1e-12 |
| nine blocks per repeat, 1.5 m apart, repeat span 12 m | test 4 | exact |
| sampled every 0.5 x-unit | test 4 | exact |
| 0.60 m deep | `GEOMETRY.BLOCK_DEPTH` | 0.6 |
| lanes at -2.4, 0, +2.4 m | test 4 | exact |
| zero-height sample -> floor marker | test 5 | marker, never a block |
| coins mark the safe neighbouring route | test 7 | one coin per profile row, in the route lane, at `0.30 * f(x)` |
| equation, domain and a on the sign | test 6 | `level.sign` carries all three |

`pathmodel.js` is unchanged on this branch:

```
$ git diff b55b265 --quiet -- pathmodel.js && echo unchanged
unchanged
```

### Every obstacle row is solvable

Test 8 walks every row of every level and checks two things:

* at the forward position of the row, at most two of the three lanes are blocked, so
  the runner always has a lane;
* every block that does block a lane can be cleared with the allowed moves: the
  tallest block of a profile lane is 1.20 m (piece 6, the vertex) and the tallest
  block of a route lane is 0.90 m, both below the 1.45 m jump apex, and a bar has a
  0.95 m underside, above the 0.68 m slide collider.

The timed route (below) is the second proof: a level with no clean route would have
an unfair row.

### The timed route of every level

The solver is a beam search over the exact 120 Hz physics. Every state that touches
anything is thrown away, the inputs are kept 1.0 s apart, and the route is then
replayed through `simulate()`, which is the same physics without any search:

```
L1 | y = 0.5x | 48 s | 8-9.4 m/s | track 417.6 m
   route: ok=true hits=0 coins 260/260 finish 48.01 s distance 417.6 m actions 15 min gap 1.60 s {"slide":5,"left":3,"jump":5,"right":2}
   inputs: 1.60 slide, 4.80 left, 8.00 jump, 11.50 slide, 14.60 left, 17.65 jump, 21.05 slide, 27.00 jump, 28.65 right, 30.30 slide, 36.10 jump, 37.70 right, 39.30 slide, 42.10 left, 44.90 jump
L3 | y = -0.25x + 4 | 56 s | 9.2-10.6 m/s | track 554.4 m
   route: ok=true hits=0 coins 355/355 finish 56.01 s distance 554.4 m actions 20 min gap 1.30 s {"slide":7,"left":4,"jump":7,"right":2}
   inputs: 2.70 slide, 4.20 left, 5.65 jump, 11.35 slide, 12.80 left, 14.25 jump, 19.80 slide, 22.65 jump, 25.35 right, 28.05 slide, 30.85 jump, 33.50 right, 36.15 slide, 37.50 left, 38.85 jump, 44.10 slide, 45.40 left, 46.75 jump, 51.90 slide, 54.50 jump
L4 | y = -0.5(x - 14)² + 3 | 64 s | 9.8-11.2 m/s | track 672.0 m
   route: ok=true hits=0 coins 425/425 finish 64.01 s distance 672.0 m actions 24 min gap 1.35 s {"slide":8,"left":4,"jump":8,"right":4}
   inputs: 1.30 slide, 3.95 left, 5.90 jump, 9.50 slide, 12.05 left, 13.95 jump, 17.50 slide, 21.90 jump, 23.95 right, 25.40 slide, 29.70 jump, 31.75 right, 33.15 slide, 35.60 left, 37.40 jump, 40.80 slide, 43.20 left, 45.00 jump, 48.30 slide, 52.45 jump, 54.35 right, 55.70 slide, 59.75 jump, 61.65 right
L5 | y = 0.25x - 3 | 72 s | 10.4-11.8 m/s | track 799.2 m
   route: ok=true hits=0 coins 511/511 finish 72.01 s distance 799.2 m actions 30 min gap 1.25 s {"slide":10,"left":6,"jump":10,"right":4}
   inputs: 1.25 slide, 3.70 left, 6.15 jump, 8.95 slide, 11.40 left, 13.80 jump, 16.55 slide, 21.35 jump, 22.70 right, 24.05 slide, 28.80 jump, 30.10 right, 31.45 slide, 33.80 left, 36.15 jump, 38.80 slide, 41.05 left, 43.40 jump, 46.00 slide, 50.55 jump, 51.80 right, 53.10 slide, 57.60 jump, 58.85 right, 60.15 slide, 62.35 left, 64.60 jump, 67.15 slide, 69.30 left, 71.50 jump
L6 | y = -0.5(x - 22)² + 4 | 80 s | 11-12.4 m/s | track 936.0 m
   route: ok=true hits=0 coins 598/598 finish 80.01 s distance 936.0 m actions 34 min gap 1.20 s {"slide":12,"left":6,"jump":11,"right":5}
   inputs: 1.15 slide, 3.50 left, 4.85 jump, 8.50 slide, 10.75 left, 12.10 jump, 15.70 slide, 19.30 jump, 21.55 right, 22.85 slide, 26.40 jump, 28.60 right, 29.90 slide, 32.15 left, 33.40 jump, 36.90 slide, 39.10 left, 40.35 jump, 43.85 slide, 47.25 jump, 49.40 right, 50.70 slide, 54.05 jump, 56.20 right, 57.45 slide, 59.60 left, 60.80 jump, 64.15 slide, 66.25 left, 67.50 jump, 70.80 slide, 74.10 jump, 76.20 right, 77.40 slide
```

Every level: no hit, every coin, the gate is reached, and the smallest gap between
two inputs is 1.20 s (the contract asks for 1.0 s).

### The exact test output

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

Tests 13 to 42 are the repository's own tests (`tests/pathmodel.test.mjs`,
`tests/runner.test.mjs`). They were not edited, not weakened and not skipped.

### The shared engine really is shared

All five level files only carry the binding numbers; every level is built by the same
`buildLevel()` and every level is solved by the same `solveRoute()`. Test 10 checks
that the build is deterministic and that the engine and the solver are exported
(commonjs `module.exports` and `window.R3D.Levels` for the browser build).

---

## FAILED

* Nothing in the scope of this branch fails at the end of the work: the test run
  exits with 0 and all 40 tests pass.
* Fixed during the work (recorded because it changed the level shape): the engine
  committed as `cb28da2` never applied a jump and made lane changes instantaneous.
  `stepRun()` wrote the jump start and the new lane into the new state and then
  overwrote both with the values of the old state, so the runner never left the road
  and a lane change was a teleport. The routes that the old solver called clean were
  only clean because of that. Fixed in commit `7b1104f`, and the level shape was
  rebuilt around the binding rule of 1.0 s between the mandatory inputs.

---

## UNVERIFIED

* **The 3D scene.** No scene file exists on this branch (`src/scene.js` is the core
  branch's file). Nothing was rendered. The block shapes, the coin trail, the slide
  bars, the jump blocks, the labelled arches and the trackside sign have never been
  seen by anybody.
* **The feel of the game.** Jump, slide and lane change were verified numerically
  only. Nobody has played a level.
* **Frame rate.** The performance caps (100 draw calls, 150k visible triangles,
  24 MiB textures, one render pass, no dynamic shadows or bloom, six recycled 24 m
  chunks, pools of 192 coins and 64 obstacles, 120 Hz fixed step with at most four
  catch-up steps) are not touched by my files, but the real frame rate on the target
  laptop is unverified.
* **Human input.** The 1.0 s rule was checked on the timed route of the solver. A
  person pressing arrow keys, W, S or space has not been tested, and the touch swipe
  does not exist yet.
* **The single file build.** The engine exposes `window.R3D.Levels` and the level
  files expose `window.R3D.LevelData[id]`, but no `dist/runner3d.html` was built from
  this branch (the build belongs to the tests and build branch).
* **Level 2.** It is the other agent's level and is not in this branch.
* **Audio, score, lives and the assist after three fails** are not part of the level
  data and are not touched here.

---

## How the level shape was designed

The contract keeps **1.0 s between the mandatory inputs** of a route, and a lane
change lasts 0.22 s. At the fastest level speed (12.4 m/s) one repeat of 13.5 m
lasts 1.09 s, so the route may change lane about once per repeat at the very most.
The first shape that was tried - the nine blocks of a repeat spread over the three
lanes, three blocks per lane - asks for a new input every 4.5 m, about 0.45 s. That
shape cannot satisfy the 1.0 s rule, so it was replaced.

The shape that is used now:

* one repeat lays its whole nine block profile in **one** lane, and the lanes rotate
  every three repeats (`WAVE_REPEATS = 3`, a wave is 40.5 m);
* the safe route is the neighbouring lane and the coins mark it, one coin per profile
  row, at the height `0.30 * f(x)`, so the printed curve is visible twice: as the
  obstacle staircase and as the line of coins;
* the lane schedule (`PROFILE_PATTERN` and `ROUTE_PATTERN` in the engine) was found
  by a search over all eight wave patterns, keeping only the schedules that satisfy
  three rules: the runner is never in the profile lane, the runner changes at most
  one lane per wave and only while the profile sits in the third lane (a crossing
  that passes the profile lane would put the runner inside a block), and the profile
  never arrives in the lane the runner has just left (so the crossing can happen at
  the end of a wave and every coin is still collected);
* every wave carries one obstacle in the route lane so the jump and the slide are
  part of the route: on even waves a slide bar (0.95 m underside) at the low part of
  the curve, on odd waves an isolated jump block (at most 0.90 m, a normal jump
  clears it) at the rising part.

The result is a level in which the runner holds one lane for a while, slides under a
bar, jumps a step, and weaves one lane per wave - and the solver proves that every
one of those inputs can be more than 1.0 s apart.
