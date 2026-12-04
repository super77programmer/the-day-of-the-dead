# REPORT - Arena agent, levels (3D lane runner levels 1, 3, 4, 5, 6)

Branch: `arena/a08feece-the-day-of-the-dead`
Base: `b55b265` (Coordinator: binding numbers from advisor) on `arena-api/r3d`
Date: 2026-12-04

Scope of this branch: the level data and the shared engine for levels 1, 3, 4, 5 and 6
of the 3D lane runner. One level file per level, one shared engine, `pathmodel.js`
reused as the mathematical source of truth and never edited. Plus the Runner Core
logic (`src/core.js`), which no fetched branch contains and which the acceptance file
only checks when it exists.

Files I own and touch:

* `src/levels/engine.js` - the shared engine (geometry, level build, physics, solver)
* `src/levels/level1.js`, `level3.js`, `level4.js`, `level5.js`, `level6.js`
* `src/levels/README.md`
* `src/core.js` - the Runner Core logic, implements `tests/API.md`
* `tests/arena-levels.test.mjs`
* `tests/API.md`, `tests/r3d-core.test.mjs` - copied verbatim from
  `origin/arena-api/r3d-tests` (the Tests agent's contract and acceptance file)
* `reports/arena-agent/ACK.md`, `reports/arena-agent/levels.md`, this file

Files I do not touch: `pathmodel.js`, `vendor/three.min.js`, `src/scene.js`,
`src/art.js`, the files of the other agents, `main`.

---

## VERIFIED

### The binding numbers

Printed by the engine for every level of this branch (exact values, no rounding on
the numbers that matter):

```
L1 | y = 0.5x | 48 s | 8-9.4 m/s | track 417.6 m
   arches 5 | profile repeats 34.8 | block repeats 31 | rows 279 | coins 268 | bars 5 | jump blocks 5
L3 | y = -0.25x + 4 | 56 s | 9.2-10.6 m/s | track 554.4 m
   arches 6 | profile repeats 46.2 | block repeats 42 | rows 378 | coins 356 | bars 7 | jump blocks 7
L4 | y = -0.5(x - 14)^2 + 3 | 64 s | 9.8-11.2 m/s | track 672.0 m
   arches 7 | profile repeats 56.0 | block repeats 50 | rows 450 | coins 431 | bars 9 | jump blocks 8
L5 | y = 0.25x - 3 | 72 s | 10.4-11.8 m/s | track 799.2 m
   arches 8 | profile repeats 66.6 | block repeats 60 | rows 540 | coins 513 | bars 10 | jump blocks 10
L6 | y = -0.5(x - 22)^2 + 4 | 80 s | 11-12.4 m/s | track 936.0 m
   arches 9 | profile repeats 78.0 | block repeats 70 | rows 630 | coins 601 | bars 12 | jump blocks 11
```

* the equation, the domain and `a` are read from `pathmodel.js`;
* `trackLength = (speedStart + speedEnd) / 2 * duration`;
* the duration, the labelled arch count and the two speeds are the binding numbers
  of the contract table.

### The three repeat counts

A level has three different repeat counts, each with its own field, and they are
never mixed up:

| Field | L1 | L3 | L4 | L5 | L6 | Meaning |
|---|---|---|---|---|---|---|
| `archCount` (`repeats`) | 5 | 6 | 7 | 8 | 9 | the **labelled curve arches** (the binding table's "repeats") |
| `profileRepeats` | 34.8 | 46.2 | 56.0 | 66.6 | 78.0 | the **12 m curve-profile repeats** that tile the track |
| `repeatCount` | 31 | 42 | 50 | 60 | 70 | the **13.5 m physical block-grid repeats** that carry the rows |

`engine.repeatCounts(level)` returns the three side by side.
`engine.impliedDuration(level)` is the duration the binding numbers imply:
`profileRepeats * 12 m / average speed`, which is the stated duration exactly for
every level (L1: `34.8 * 12 / 8.7 = 48.00 s`).

`repeatCount` rounds **up** so the curve blocks reach the ofrenda gate; rounding
down left up to 12.6 m of track with no curve blocks (L1 had 12.6 m of empty road
before the gate). `level.runOut` is the margin **past** the gate line (0 .. 13.5 m).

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
| the three repeat counts | test 13 | named, separate and pinned to exact numbers |

`pathmodel.js` is unchanged on this branch:

```
$ git diff b55b265 --quiet -- pathmodel.js && echo unchanged
unchanged
```

### Every obstacle row is solvable

Test 8 walks every obstacle of every level - the curve rows, the slide bars and the
jump blocks - and checks two things:

* at the forward position of an obstacle, at most two of the three lanes are blocked,
  so the runner always has a lane;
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
   route: ok=true hits=0 coins 268/268 finish 48.01 s distance 417.6 m actions 15 min gap 1.60 s {"slide":5,"left":3,"jump":5,"right":2}
   inputs: 1.60 slide, 4.80 left, 8.00 jump, 11.50 slide, 14.60 left, 17.65 jump, 21.05 slide, 27.00 jump, 28.65 right, 30.30 slide, 36.10 jump, 37.70 right, 39.30 slide, 42.10 left, 44.90 jump
L3 | y = -0.25x + 4 | 56 s | 9.2-10.6 m/s | track 554.4 m
   route: ok=true hits=0 coins 356/356 finish 56.01 s distance 554.4 m actions 20 min gap 1.30 s {"slide":7,"left":4,"jump":7,"right":2}
   inputs: 2.70 slide, 4.20 left, 5.65 jump, 11.35 slide, 12.80 left, 14.25 jump, 19.80 slide, 22.65 jump, 25.35 right, 28.05 slide, 30.85 jump, 33.50 right, 36.15 slide, 37.50 left, 38.85 jump, 44.10 slide, 45.40 left, 46.75 jump, 51.90 slide, 54.50 jump
L4 | y = -0.5(x - 14)^2 + 3 | 64 s | 9.8-11.2 m/s | track 672.0 m
   route: ok=true hits=0 coins 431/431 finish 64.01 s distance 672.0 m actions 25 min gap 1.35 s {"slide":9,"left":4,"jump":8,"right":4}
   inputs: 1.30 slide, 3.95 left, 5.90 jump, 9.50 slide, 12.05 left, 13.95 jump, 17.50 slide, 21.90 jump, 23.95 right, 25.40 slide, 29.70 jump, 31.75 right, 33.15 slide, 35.60 left, 37.40 jump, 40.80 slide, 43.20 left, 45.00 jump, 48.30 slide, 52.45 jump, 54.35 right, 55.70 slide, 59.75 jump, 61.65 right, 63.00 slide
L5 | y = 0.25x - 3 | 72 s | 10.4-11.8 m/s | track 799.2 m
   route: ok=true hits=0 coins 513/513 finish 72.01 s distance 799.2 m actions 30 min gap 1.25 s {"slide":10,"left":6,"jump":10,"right":4}
   inputs: 1.25 slide, 3.70 left, 6.15 jump, 8.95 slide, 11.40 left, 13.80 jump, 16.55 slide, 21.35 jump, 22.70 right, 24.05 slide, 28.80 jump, 30.10 right, 31.45 slide, 33.80 left, 36.15 jump, 38.80 slide, 41.05 left, 43.40 jump, 46.00 slide, 50.55 jump, 51.80 right, 53.10 slide, 57.60 jump, 58.85 right, 60.15 slide, 62.35 left, 64.60 jump, 67.15 slide, 69.30 left, 71.50 jump
L6 | y = -0.5(x - 22)^2 + 4 | 80 s | 11-12.4 m/s | track 936.0 m
   route: ok=true hits=0 coins 601/601 finish 80.01 s distance 936.0 m actions 34 min gap 1.20 s {"slide":12,"left":6,"jump":11,"right":5}
   inputs: 1.15 slide, 3.50 left, 4.85 jump, 8.50 slide, 10.75 left, 12.10 jump, 15.70 slide, 19.30 jump, 21.55 right, 22.85 slide, 26.40 jump, 28.60 right, 29.90 slide, 32.15 left, 33.40 jump, 36.90 slide, 39.10 left, 40.35 jump, 43.85 slide, 47.25 jump, 49.40 right, 50.70 slide, 54.05 jump, 56.20 right, 57.45 slide, 59.60 left, 60.80 jump, 64.15 slide, 66.25 left, 67.50 jump, 70.80 slide, 74.10 jump, 76.20 right, 77.40 slide
```

Every level: no hit, every coin, the gate is reached, and the smallest gap between
two inputs is 1.20 s (the contract asks for 1.0 s).

### The Runner Core (`src/core.js`)

`src/core.js` implements `tests/API.md` exactly: the constants, the pure helpers
(`clampLane`, `laneOffset`, `heightAt`, `xForDistance`, `speedAt`, `coinPosition`,
`collides`), the seeded `generateRows`, `createGame`, and the new-object,
edge-triggered `step` (lane clamp, jump and slide physics, collision and
invulnerability, coin pickup, finish and crash events). It is pure logic: no THREE,
no DOM, no network, no timers. `module.exports = api` under Node,
`window.R3D.Core = api` in a browser.

The canonical acceptance file `tests/r3d-core.test.mjs` (copied verbatim from
`origin/arena-api/r3d-tests`) passes all 11 of its cases: the API names and the
constants, the lane clamp, the x mapping and the speed ramp, the jump (peak
1.3875 m against `JUMP_HEIGHT` 1.35 m, airtime 0.608 s against `JUMP_DURATION`
0.6 s, no double jump), the slide, the collision rules per obstacle type, one life
per invulnerability window, the crash on the last life, the coins exactly on
`PathModel.f(x)` collected once, the deterministic seeded spawns that never block
all three lanes, and the purity of `step`.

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
ok 13 - the three repeat counts of a level are explicit and never mixed up
ok 14 - the core banner rule agrees with the level tuning (slide passes, jump does not)
ok 15 - the core spawn generator never blocks all three lanes
ok 16 - piece 1: equation, domain, type and coefficient
ok 17 - piece 2: equation, domain, type and coefficient
ok 18 - piece 3: equation, domain, type and coefficient
ok 19 - piece 4: equation, domain, type and coefficient
ok 20 - piece 5: equation, domain, type and coefficient
ok 21 - piece 6: equation, domain, type and coefficient
ok 22 - endpoints and all five joins have the specified heights and are continuous
ok 23 - parabola vertices are maxima and vertex plus one point gives a = -0.5
ok 24 - grounded player height equals f at 200 evenly spaced samples
ok 25 - each boundary has exactly one lookup owner, including the finish
ok 26 - marigolds float above every integer from 1 through 23
ok 27 - seeded obstacles are anchored to the curve and clear of joins and the altar
ok 28 - jump arc peaks halfway through and lands back on f
ok 29 - a jump next to a join lands before the next piece can be traversed airborne
ok 30 - pure collision checks distance, ground clearance and sliding under banners
ok 31 - lives drain once per collision, then refill at the current piece without losing flowers
ok 32 - runner advances automatically and trace follows the ground to the altar in 25 seconds
ok 33 - timed jumps and slides clear the full default course with every life and flower
ok 34 - exports the API names, constants and obstacle table from tests/API.md
ok 35 - lane changes clamp to 0..2 and lane offsets are -2.2, 0, +2.2
ok 36 - forward distance maps to x, height follows PathModel.f, and the run finishes at END_X
ok 37 - jump rises above the road, peaks near JUMP_HEIGHT, lands in JUMP_DURATION and forbids double jumps
ok 38 - slide starts on the ground, lasts about SLIDE_DURATION and then releases
ok 39 - collision rules are per obstacle type: jump barriers, slide banners, trains/carts always block
ok 40 - a train in the player lane costs exactly one life and a dodge avoids it
ok 41 - the last life crashes the run with a crash event
ok 42 - coins are exactly on the PathModel curve for every piece, and are collected once
ok 43 - seeded spawns are deterministic and never block all three lanes
ok 44 - stepping is pure and deterministic for a given seed and input sequence
ok 45 - held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0
ok 46 - grounded hero stays exactly on f(x) and a jump returns exactly to f(x)
ok 47 - jump buffering: a press up to about 110 ms before landing still jumps on landing
ok 48 - coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed
ok 49 - every jump lands by the end of its piece and the join stays on f
ok 50 - landing creates a short squash and emits jump and land events
ok 51 - piece info reports slope for lines and a for parabolas
ok 52 - camera follow is smooth and converges on the target
ok 53 - slide lasts about 0.6 s and lowers the body under a banner
ok 54 - seeded course mixes banners and hurdles, deterministic, clear of joins and the altar
ok 55 - a scripted player clears 300 seeded courses at every pace without a hit
ok 56 - three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
# tests 56
# pass 56
# fail 0
```

Tests 16 to 33 and 45 to 56 are the repository's own tests (`tests/pathmodel.test.mjs`,
`tests/runner.test.mjs`). They were not edited, not weakened and not skipped.
Tests 34 to 44 are the Runner Core acceptance file, copied verbatim from the Tests
branch.

### The two acceptance files of the other branches, run against this branch

Both were copied into `tests/` unchanged, run, and removed again:

* `origin/arena/f2ec230f-the-day-of-the-dead:tests/r3d-levels.test.mjs` -
  **9 of 10 pass**. The one failure is the binding arithmetic in the FAILED section.
* `origin/arena/2fc6697e-the-day-of-the-dead:tests/arena-levels.test.mjs` -
  **9 of 9 pass**.

### The shared engine really is shared

All five level files only carry the binding numbers; every level is built by the same
`buildLevel()` and every level is solved by the same `solveRoute()`. Test 12 checks
that the build is deterministic and that the engine and the solver are exported
(commonjs `module.exports` and `window.R3D.Levels` for the browser build).

---

## FAILED

**One assertion of the standalone acceptance file cannot pass as written. It is a
contradiction inside the binding numbers, not a defect of this branch, and it needs
a coordinator decision.**

`origin/arena/f2ec230f-the-day-of-the-dead:tests/r3d-levels.test.mjs` carries its own
copy of the binding level table with a column named `repeats` (5, 6, 6, 7, 8, 9) and
derives the implied duration of a level as
`level.repeats * 12 m / average speed` (`GEOMETRY.REPEAT_LENGTH_M = 12`), then
requires `40 s <= implied <= 90 s`. With the `repeats` column of the binding table:

| Level | `repeats` | average speed | implied | required |
|---|---|---|---|---|
| 1 | 5 | 8.7 m/s | 6.90 s | 40 - 90 s |
| 2 | 6 | 9.3 m/s | 7.74 s | 40 - 90 s |
| 3 | 6 | 9.9 m/s | 7.27 s | 40 - 90 s |
| 4 | 7 | 10.5 m/s | 8.00 s | 40 - 90 s |
| 5 | 8 | 11.1 m/s | 8.65 s | 40 - 90 s |
| 6 | 9 | 11.7 m/s | 9.23 s | 40 - 90 s |

The same table fixes the stated durations (48, 56, 56, 64, 72, 80 s) and the speed
ramps, and those three together are consistent: 48 s at an average of 8.7 m/s is a
417.6 m track. Five arches of 12 m are 60 m, so the `repeats` column cannot be the
number of 12 m curve repeats - it is the number of **labelled curve arches**, which
the contract places along the track ("the last repeat has the full labelled curve as
a glowing arch") and which carry no length of their own.

Read as the number of **12 m curve-profile repeats** the same formula gives the
stated duration exactly (L1: `34.8 * 12 / 8.7 = 48.00 s`, and the same for the other
five levels).

**What this branch does about it.** The three counts are separated and named
(`archCount`, `profileRepeats`, `repeatCount`), `engine.impliedDuration(level)`
computes the duration the way the acceptance file does, and this branch's own test
13 runs the acceptance file's check with the profile repeats and requires
`40 s <= implied <= 90 s` and `implied == stated duration` for every level. The
acceptance file's own table cannot be changed from here - it belongs to another
branch and it hard codes the `repeats` column - so the fix has to be made there (or
by the coordinator): the column has to carry the profile repeat count, or the
formula has to use the track length.

**Three defects were found and fixed during this work** (recorded because they
changed the numbers):

* the engine committed as `cb28da2` never applied a jump and made lane changes
  instantaneous. `stepRun()` wrote the jump start and the new lane into the new
  state and then overwrote both with the values of the old state, so the runner
  never left the road and a lane change was a teleport. The routes that the old
  solver called clean were only clean because of that. Fixed in commit `7b1104f`,
  and the level shape was rebuilt around the binding rule of 1.0 s between the
  mandatory inputs.
* the engine rounded the repeat count **down**, so up to 12.6 m of every track had
  no curve blocks at the end (L1 had 12.6 m of empty road before the ofrenda gate).
  It now rounds up, and `runOut` is the margin past the gate line.
* the slide bars and the jump blocks were pushed into `level.rows`, which broke the
  "nine rows per repeat, 1.5 m apart" property of the curve rows. They now keep
  their own lists (`level.slideBars`, `level.jumpBlocks`) and the collision code
  reads all three lists, taking the earliest of them as the first hit.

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
* **The single file build.** The engine exposes `window.R3D.Levels`, the level
  files expose `window.R3D.LevelData[id]` and the core exposes `window.R3D.Core`,
  but no `dist/runner3d.html` was built from this branch (the build belongs to the
  tests and build branch).
* **The browser run of `src/core.js`.** The core is verified under Node only. The
  browser path (`window.R3D.Core`) has not been executed in a browser here.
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
