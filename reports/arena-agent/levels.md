# Arena agent report - the 3D lane runner levels (levels 1, 3, 4, 5, 6)

Branch: `arena/a08feece-the-day-of-the-dead` (based on `arena-api/r3d`, base `b55b265`).
Role: levels, plus the Runner Core logic that the acceptance file needs.
Date: 2026-12-04.

Files I own and touch: `src/levels/engine.js`, `src/levels/level1.js`,
`src/levels/level3.js`, `src/levels/level4.js`, `src/levels/level5.js`,
`src/levels/level6.js`, `src/levels/README.md`, `src/core.js`,
`tests/arena-levels.test.mjs`, `tests/API.md`, `tests/r3d-core.test.mjs`,
`reports/arena-agent/ACK.md`, `reports/arena-agent/levels.md`,
`reports/arena-agent/REPORT.md`.

`src/core.js` is nominally the Runner Core agent's file and `tests/API.md` +
`tests/r3d-core.test.mjs` are the Tests agent's files. They are on this branch
because **no fetched branch contains `src/core.js`**, and the standalone acceptance
file checks the core rules *only when `src/core.js` exists* (otherwise the checks
are skipped). The two test files are copied verbatim from
`origin/arena-api/r3d-tests`; the contract's integration protocol allows merging
the other agents' branches into this working branch.

Files I do not touch: `pathmodel.js`, `vendor/three.min.js`, `src/scene.js`,
`src/art.js`, the files of the other agents, `main`.

Nothing is merged, published or deployed. `main` was never touched.

## VERIFIED

Verified by the tests in `tests/arena-levels.test.mjs` and
`tests/r3d-core.test.mjs` (node --test, exit code 0) and by the exact numbers
printed by the engine.

### 1. The binding numbers of every level

| Level | Piece | Equation | Domain | Duration | Labelled arches | Speed | Track length |
|---|---|---|---|---|---|---|---|
| 1 | line 1 | `y = 0.5x` | 0 <= x <= 4 | 48 s | 5 | 8.0 -> 9.4 m/s | 417.6 m |
| 3 | line 3 | `y = -0.25x + 4` | 8 <= x <= 12 | 56 s | 6 | 9.2 -> 10.6 m/s | 554.4 m |
| 4 | parabola 4 | `y = -0.5(x - 14)^2 + 3` | 12 <= x <= 16 | 64 s | 7 | 9.8 -> 11.2 m/s | 672.0 m |
| 5 | line 5 | `y = 0.25x - 3` | 16 <= x <= 20 | 72 s | 8 | 10.4 -> 11.8 m/s | 799.2 m |
| 6 | parabola 6 | `y = -0.5(x - 22)^2 + 4` | 20 <= x <= 24 | 80 s | 9 | 11.0 -> 12.4 m/s | 936.0 m |

Track length is `(speedStart + speedEnd) / 2 * duration`, the equation and the domain
come from `pathmodel.js` (`piece.equation`, `piece.min`, `piece.max`), and `a` for the
parabola levels is `piece.a` from the same file.

### 2. The three repeat counts, and why they are three

A level has three different repeat counts. Each one has its own field and they are
never mixed up:

| Field | L1 | L3 | L4 | L5 | L6 | Meaning |
|---|---|---|---|---|---|---|
| `archCount` (`repeats`) | 5 | 6 | 7 | 8 | 9 | the **labelled curve arches** (the binding table's "repeats") |
| `profileRepeats` | 34.8 | 46.2 | 56 | 66.6 | 78 | the **12 m curve-profile repeats** that tile the track |
| `repeatCount` | 31 | 42 | 50 | 60 | 70 | the **13.5 m physical block-grid repeats** that carry the rows |

`engine.repeatCounts(level)` returns the three side by side, and
`engine.impliedDuration(level)` is the duration the binding numbers imply:
`profileRepeats * 12 m / average speed`. For L1 that is `34.8 * 12 / 8.7 = 48.00 s`,
the stated duration exactly.

`repeatCount` rounds **up**, so the curve blocks reach the ofrenda gate. Rounding
down left up to 12.6 m of track with no curve blocks at all (L1 had 12.6 m of empty
road before the gate). `level.runOut` is the margin **past** the gate line
(0 .. 13.5 m).

### 3. The binding geometry

* `forward = 3 * (x - domain start)` inside every repeat, the repeats tile the track
  on the uniform 1.5 m block grid: `forward = repeat * 13.5 + 1.5 * sample`;
* `block top = 0.30 * f(x)` metres for every block, checked against `pathmodel.js`
  with a tolerance of 1e-12;
* one repeat spans 12 m (first to last block centre), nine blocks, 1.5 m apart,
  sampled every 0.5 x-unit, 0.60 m deep;
* lanes at -2.4 m, 0 m and +2.4 m;
* a zero-height sample is a floor marker (`kind === 'marker'`), never a block;
* `level.rows` holds exactly the nine curve rows of every repeat; the route lane
  obstacles (the slide bars and the jump blocks) keep their own lists;
* the trackside sign carries the equation, the domain and `a` (`level.sign`).

### 4. Every obstacle row is solvable

The test walks every obstacle of every level - the curve rows, the slide bars and the
jump blocks - and checks two things:

* at the forward position of an obstacle, at most two of the three lanes are blocked
  (the runner always has a lane);
* every blocked lane can still be cleared with the allowed moves - a block is at most
  0.90 m in the route lane and at most 1.20 m in the profile lane, both below the
  1.45 m jump apex, and a bar has a 0.95 m underside, above the 0.68 m slide collider.

### 5. The timed route of every level

The solver is a beam search over the exact 120 Hz physics. Its route is replayed
through `simulate()` (the same physics, no search involved) and the result is:

| Level | Route found | Hits | Coins | Finish | Distance | Inputs | Smallest gap between two inputs |
|---|---|---|---|---|---|---|---|
| 1 | yes | 0 | 268 / 268 | 48.01 s | 417.6 m | 15 | 1.60 s |
| 3 | yes | 0 | 356 / 356 | 56.01 s | 554.4 m | 20 | 1.30 s |
| 4 | yes | 0 | 431 / 431 | 64.01 s | 672.0 m | 25 | 1.35 s |
| 5 | yes | 0 | 513 / 513 | 72.01 s | 799.2 m | 30 | 1.25 s |
| 6 | yes | 0 | 601 / 601 | 80.01 s | 936.0 m | 34 | 1.20 s |

The smallest gap between two mandatory inputs is 1.20 s, so the contract's 1.0 s
rule holds on every level. The exact input lists are in `reports/arena-agent/REPORT.md`.

### 6. The Runner Core (`src/core.js`)

`src/core.js` implements `tests/API.md` exactly: the constants, the pure helpers
(`clampLane`, `laneOffset`, `heightAt`, `xForDistance`, `speedAt`, `coinPosition`,
`collides`), the seeded `generateRows`, `createGame` and the new-object,
edge-triggered `step`. The canonical acceptance file `tests/r3d-core.test.mjs`
(copied verbatim from `origin/arena-api/r3d-tests`) passes all 11 of its cases:

* the API names, the constants and the obstacle table;
* the lane clamp (0..2) and the lane offsets (-2.2, 0, +2.2);
* the x mapping, `heightAt` equal to `PathModel.f(x)`, the speed ramp and the finish;
* the jump: peak 1.3875 m against the 1.35 m `JUMP_HEIGHT`, airtime 0.608 s against
  the 0.6 s `JUMP_DURATION`, and no double jump;
* the slide: it lasts and releases, and it cannot start in the air;
* the collision rules per obstacle type (jump the barrier, slide the banner, never
  jump or slide a train or a cart);
* a train costs exactly one life per invulnerability window, and a lane change avoids
  it;
* the last life crashes the run with a `crash` event, and a crashed run stops moving;
* the coins sit exactly on `PathModel.f(x)` for every piece, are collected once, and
  every piece of the curve has a seeded coin;
* the seeded spawns are deterministic, different seeds differ, and no row ever blocks
  all three lanes;
* `step` is pure and deterministic, and the state is plain JSON data.

### 7. The exact test output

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
...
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
...
ok 56 - three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
# tests 56
# pass 56
# fail 0
```

Tests 16 to 33 and 45 to 56 are the repository's own tests (`tests/pathmodel.test.mjs`,
`tests/runner.test.mjs`). They were not edited, not weakened and not skipped.
Tests 34 to 44 are the Runner Core acceptance file, copied verbatim from the Tests
branch.

### 8. `pathmodel.js` was not edited

`git diff b55b265 --quiet -- pathmodel.js` is empty on this branch (the base
commit of this branch is `b55b265`).

### 9. The two acceptance files of the other branches, run against this branch

Both were copied into `tests/` unchanged, run, and removed again:

* `origin/arena/f2ec230f-the-day-of-the-dead:tests/r3d-levels.test.mjs` -
  **9 of 10 pass**. The one failure is the binding arithmetic below.
* `origin/arena/2fc6697e-the-day-of-the-dead:tests/arena-levels.test.mjs` -
  **9 of 9 pass**.

The second file needed two changes in this branch to pass, both of them real
defects and not test changes:

* the block rows must reach the gate (`repeatCount` rounds up, not down);
* `level.rows` must hold only the nine curve rows of a repeat, so the rows stay
  1.5 m apart.

## FAILED

**One assertion of the standalone acceptance file cannot pass as written. It is a
contradiction inside the binding numbers, not a defect of this branch, and it needs
a coordinator decision.**

`origin/arena/f2ec230f-the-day-of-the-dead:tests/r3d-levels.test.mjs` carries its own
copy of the binding level table with a column named `repeats` (5, 6, 6, 7, 8, 9) and
derives the implied duration of a level as:

```
implied = level.repeats * 12 m / average speed      (GEOMETRY.REPEAT_LENGTH_M = 12)
```

and then requires `40 s <= implied <= 90 s`. With the `repeats` column of the binding
table that is:

| Level | `repeats` | average speed | implied | required |
|---|---|---|---|---|
| 1 | 5 | 8.7 m/s | 6.90 s | 40 - 90 s |
| 2 | 6 | 9.3 m/s | 7.74 s | 40 - 90 s |
| 3 | 6 | 9.9 m/s | 7.27 s | 40 - 90 s |
| 4 | 7 | 10.5 m/s | 8.00 s | 40 - 90 s |
| 5 | 8 | 11.1 m/s | 8.65 s | 40 - 90 s |
| 6 | 9 | 11.7 m/s | 9.23 s | 40 - 90 s |

The same table also fixes the stated durations (48, 56, 56, 64, 72, 80 s) and the
speed ramps, and those three together are consistent: 48 s at an average of 8.7 m/s
is a 417.6 m track. Five arches of 12 m are 60 m, so the `repeats` column cannot be
the number of 12 m curve repeats - it is the number of **labelled curve arches**,
which the contract places along the track ("the last repeat has the full labelled
curve as a glowing arch") and which carry no length of their own.

Read as the number of **12 m curve-profile repeats** the same formula gives the
stated duration exactly:

| Level | profile repeats | implied | stated |
|---|---|---|---|
| 1 | 34.8 | 48.00 s | 48 s |
| 2 | 43.4 | 56.00 s | 56 s |
| 3 | 46.2 | 56.00 s | 56 s |
| 4 | 56.0 | 64.00 s | 64 s |
| 5 | 66.6 | 72.00 s | 72 s |
| 6 | 78.0 | 80.00 s | 80 s |

**What this branch does about it.** The three counts are separated and named
(`archCount`, `profileRepeats`, `repeatCount`), `engine.impliedDuration(level)`
computes the duration the way the acceptance file does, and this branch's own test
13 runs the acceptance file's check with the profile repeats and requires
`40 s <= implied <= 90 s` and `implied == stated duration` for every level. The
acceptance file's own table cannot be changed from here - it belongs to another
branch and it hard codes the `repeats` column - so the fix has to be made there (or
by the coordinator): the column has to carry the profile repeat count, or the
formula has to use the track length.

**Two defects were found and fixed during this work** (both are recorded because
they changed the numbers):

* the engine rounded the repeat count **down**, so up to 12.6 m of every track had
  no curve blocks at the end (L1 had 12.6 m of empty road before the ofrenda gate).
  It now rounds up, and `runOut` is the margin past the gate line.
* the slide bars and the jump blocks were pushed into `level.rows`, which broke the
  "nine rows per repeat, 1.5 m apart" property of the curve rows. They now keep
  their own lists (`level.slideBars`, `level.jumpBlocks`) and the collision code
  reads all three lists, taking the earliest of them as the first hit.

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
* **The scene integration.** The engine exports `window.R3D.Levels`, the level
  files export `window.R3D.LevelData[id]` and the core exports `window.R3D.Core`,
  but no build step that inlines them into `dist/runner3d.html` was run from this
  branch (the build belongs to the tests and build branch).
* **Level 2.** It is the second agent's level and is not in this branch.
* **The browser run of `src/core.js`.** The core is verified under Node only. The
  browser path (`window.R3D.Core`) has not been executed in a browser here.

## Decisions and readings of the contract

* **"repeats"** is the number of labelled curve arches, not the number of nine block
  profiles, and not the number of 13.5 m block repeats. The three counts are named
  separately and the conflict with the acceptance file is written down above.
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
* **`src/core.js` on this branch.** The Runner Core file is implemented here because
  no fetched branch has one and the acceptance file only checks the core rules when
  the file exists. The coordinator may prefer to move it to `arena-api/r3d-core`; the
  content is exactly the contract in `tests/API.md`.
