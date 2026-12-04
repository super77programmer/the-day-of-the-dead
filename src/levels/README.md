# src/levels - the 3D lane runner levels

One file per level, one shared engine. The maths is not in here: the equation, the
domain and the curve come from `pathmodel.js` at the repository root, which nobody
edits. This folder only carries the binding numbers of the levels and the engine
that turns them into a playable, provable level.

```
src/levels/engine.js    shared engine: geometry, level build, physics, route solver
src/levels/level1.js    Level 1 - line 1,  y = 0.5x,          0 <= x <= 4
src/levels/level3.js    Level 3 - line 3,  y = -0.25x + 4,     8 <= x <= 12
src/levels/level4.js    Level 4 - parabola 4, y = -0.5(x - 14)^2 + 3,  12 <= x <= 16
src/levels/level5.js    Level 5 - line 5,  y = 0.25x - 3,      16 <= x <= 20
src/levels/level6.js    Level 6 - parabola 6, y = -0.5(x - 22)^2 + 4,  20 <= x <= 24
```

Level 2 belongs to another agent, so it is not in this folder.

## The binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM)

| Level | Piece | Equation | Domain | Duration | Labelled repeats | Speed |
|---|---|---|---|---|---|---|
| 1 | line 1 | `y = 0.5x` | 0 <= x <= 4 | 48 s | 5 | 8.0 -> 9.4 m/s |
| 3 | line 3 | `y = -0.25x + 4` | 8 <= x <= 12 | 56 s | 6 | 9.2 -> 10.6 m/s |
| 4 | parabola 4 | `y = -0.5(x - 14)^2 + 3` | 12 <= x <= 16 | 64 s | 7 | 9.8 -> 11.2 m/s |
| 5 | line 5 | `y = 0.25x - 3` | 16 <= x <= 20 | 72 s | 8 | 10.4 -> 11.8 m/s |
| 6 | parabola 6 | `y = -0.5(x - 22)^2 + 4` | 20 <= x <= 24 | 80 s | 9 | 11.0 -> 12.4 m/s |

The duration and the speed ramp fix the length of the track:
`trackLength = (speedStart + speedEnd) / 2 * duration` (417.6 m for L1, 936.0 m for
L6). One curve repeat spans 12 m, so a level holds far more curve repeats than the
"repeats" number of the table. `repeats` is therefore the number of **labelled curve
arches** placed along the track (the contract: "the last repeat has the full labelled
curve as a glowing arch", the last one at the ofrenda gate). The nine sample profile
of the piece tiles the whole track.

### The three repeat counts

A level has three different repeat counts. They are never mixed up, and each one has
its own field:

| Field | L1 | Meaning |
|---|---|---|
| `level.archCount` (`level.repeats`) | 5 | the **labelled curve arches**, the binding table's "repeats" |
| `level.profileRepeats` | 34.8 | the **12 m curve-profile repeats** that tile the track (the printed piece) |
| `level.repeatCount` | 31 | the **13.5 m physical block-grid repeats** that carry the rows |

`engine.repeatCounts(level)` returns the three of them side by side, and
`engine.impliedDuration(level)` is the duration the binding numbers imply:

```
impliedDuration = profileRepeats * 12 m / average speed
```

For L1 that is `34.8 * 12 / 8.7 = 48.00 s`, the stated duration exactly.

**Why the mapping exists.** The standalone acceptance table
(`tests/r3d-levels.test.mjs`, branch `arena/f2ec230f-the-day-of-the-dead`) carries the
binding table with a column called `repeats` (5, 6, 6, 7, 8, 9) and derives the
implied duration as `repeats * 12 m / average speed`. With the **arch** count that is
`5 * 12 / 8.7 = 6.90 s` for L1, which is outside the 40-90 s window the same file
requires: five arches of 12 m cannot be a 48 s track at 8.7 m/s. With the **profile**
count the same formula gives the stated duration. So the standalone table's column has
to be read as the profile repeats - `level.profileRepeats` carries exactly that
number. This is the only assertion in either acceptance file that this branch cannot
pass as written, and it needs a coordinator decision, not an implementation change.
See `reports/arena-agent/levels.md`.

`level.repeatCount` rounds **up**, so the curve blocks reach the ofrenda gate:
rounding down left up to 12.6 m of track with no curve blocks (L1 had 12.6 m of
empty road before the gate). `level.runOut` is the margin **past** the gate line
(0 .. 13.5 m).

## The binding geometry

| Binding | Where it lives |
|---|---|
| forward metres = `3 * (x - domain start)` | `GEOMETRY.FORWARD_SCALE`, `row.forward` |
| block top = `0.30 * f(x)` metres | `GEOMETRY.VERTICAL_SCALE`, `row.height` |
| one repeat spans 12 m, sampled every 0.5 x-unit | `SAMPLES = 9`, `SAMPLE_STEP = 0.5`, `REPEAT_SPAN = 12` |
| nine blocks 1.5 m apart, 0.60 m deep | `BLOCK_SPACING = 1.5`, `BLOCK_DEPTH = 0.60`, `REPEAT_PITCH = 13.5` |
| lanes at -2.4, 0, +2.4 m | `LANE_OFFSETS` |
| one profile per lane, coins mark the safe neighbouring route | `PROFILE_PATTERN`, `ROUTE_PATTERN`, `placeCoins()` |
| zero-height samples get a floor marker | `row.kind === 'marker'` |
| equation, domain and a on a 3D trackside sign | `level.sign` |

The domain maps to 12 m of track, the repeats tile the track on the uniform 1.5 m
block grid, so row `r` of repeat `t` sits at `forward = t * 13.5 + 1.5 * r` and
`forward - t * 13.5 = 3 * (x - domain start)` exactly.

## The shape of a level, and why

The obstacles are the curve itself: the nine blocks of a repeat are the nine samples
of the printed piece, so their tops trace `y = f(x)` exactly. The contract also
keeps **1.0 s between the mandatory inputs** of a route. A lane change lasts 0.22 s,
so the route may only change lane about once per repeat at the fastest level speed.
A profile that swept across all three lanes inside one repeat would ask for a new
input every 4.5 m (about 0.45 s) - impossible under the 1.0 s rule.

So one repeat lays its whole profile in **one** lane, and the lanes rotate:

```js
PROFILE_PATTERN = [0, 0, 2, 2, 1, 2, 2, 0];   // the lane that carries the blocks
ROUTE_PATTERN    = [2, 1, 1, 0, 0, 0, 1, 1];   // the lane the runner uses (the coins)
```

Both patterns run on the same eight wave cycle, and a wave is `WAVE_REPEATS = 3`
repeats (40.5 m). The pattern obeys three rules:

1. the runner is never in the lane that carries the profile;
2. the runner changes at most one lane per wave, and only while the profile sits in
   the third lane, so the crossing never passes a block (a lane change that crosses
   the profile lane would put the runner inside a block);
3. the profile never arrives in the lane the runner has just left, so the crossing
   can happen at the end of the wave and the runner still collects every coin.

Every wave also carries one obstacle **in the route lane**, so the runner has to use
the jump and the slide:

* even waves: a **slide bar** (underside 0.95 m) at the low part of the curve - the
  runner slides under it;
* odd waves: an **isolated jump block** at the rising part of the curve, never taller
  than 0.90 m, so a normal jump (apex 1.45 m) clears it.

Those route lane obstacles are **not** curve rows: a bar hangs over the road and a
jump block stands in the route lane, while the nine rows of a repeat are the nine
samples of the printed piece. So `level.rows` holds exactly the nine curve rows of
every repeat, 1.5 m apart, and the route lane obstacles live in their own lists,
`level.slideBars` and `level.jumpBlocks`. The collision code reads all three lists;
the "first hit" is the earliest of them.

## The physics (fixed step, no per frame allocation)

`stepRun(state, level, action, dt)` is one 120 Hz step (`TUNING.stepTime = 1/120`).
It never mutates the state, it returns a new one, and it does no allocation per step
except the (rare) action log.

* lane change: 0.22 s, the lateral position eases from where the runner is to the
  centre of the next lane; the lanes are clamped to 0..2;
* jump: apex 1.45 m at 0.36 s, 0.72 s in the air, a press while already in the air
  is buffered for 100 ms;
* slide: 0.70 s, the collider drops from 1.60 m to 0.68 m;
* collision: swept against the forward distance, the runner is 0.35 m wide and a
  block fills its 2.4 m lane, so the runner is hit when it is inside the lane and its
  feet are below the block top (or its head is above the underside of a bar);
* actions may be combined: `jumpLeft`, `jumpRight`, `slideLeft`, `slideRight`.

## The route solver

`solveRoute(level, options)` is a beam search over the exact physics. It returns a
**timed route**: a list of `{ t, action }` inputs that

* never collide (the search throws away every state that hits something),
* collects every coin of the level,
* keeps 1.0 s between two inputs (the contract's rule for the mandatory inputs),
* reaches the ofrenda gate.

`simulate(level, actions)` replays a route through the same physics and is what the
tests use to double check the search result. The solver is also the proof that every
obstacle row of a level can be passed: a level with no timed route is a level with an
unfair row.

```js
const engine = require('./src/levels/engine.js');
const model  = require('./pathmodel.js');
const level  = engine.buildLevel(require('./src/levels/level4.js'), model);
const route  = engine.solveRoute(level, { width: 120, decisionStep: 0.05 });
// route.ok, route.actions -> [{ t, action }]
```

In the browser the same file exposes `window.R3D.Levels` and every level file adds
itself to `window.R3D.LevelData[id]`, so the scene can build a level without any
build step.

## What the scene branch gets

`buildLevel()` returns plain data, ready for the 3D scene:

| Field | Meaning |
|---|---|
| `rows` | the curve rows: `forward`, `lane`, `height`, `kind` (`block`, `marker`), `x`, `curve`, `repeat`, `sample` |
| `profileRows` | the nine block rows of every repeat (the curve shape) |
| `coins` | the coin trail of the safe route: `forward`, `lane`, `x`, `y` (metres) |
| `slideBars`, `jumpBlocks` | the obstacles in the route lane |
| `arches` | the labelled curve arches, the last one at the gate |
| `routeLanes`, `startLane` | the safe route per repeat and the start lane |
| `sign`, `title` | equation, domain, a / slope and the working, for the sign and the HUD |
| `profile` | the nine printed samples with their block heights |
| `trackLength`, `duration`, `speedStart`, `speedEnd` | the shape of the track |
| `archCount`, `profileRepeats`, `repeatCount`, `runOut` | the three repeat counts and the margin past the gate |

## The runner core

`src/core.js` (the repository root of `src/`) is the Runner Core logic: the lane
state machine, the jump and slide physics, the forward progress mapped to x, the
collision rules, the seeded spawn schedule, the coins on the curve, the score and the
lives. It is pure logic - no THREE, no DOM, no timers - and it implements
`tests/API.md`. Under Node it exports `module.exports = api`, in a browser it sets
`window.R3D.Core = api`.

It is on this branch because the standalone acceptance file
(`tests/r3d-levels.test.mjs`) checks the core rules **when `src/core.js` exists**:
the banner rule (slide passes, jump does not) and the seeded spawns (never all three
lanes blocked). Without the file those checks are skipped; with it, they run.

## Tests

* `tests/arena-levels.test.mjs` proves the binding numbers, the exact geometry against
  `pathmodel.js`, that every obstacle row is passable, that the timed route of
  every level has no hit, every coin and 1.0 s between the inputs, and the three
  repeat counts.
* `tests/r3d-core.test.mjs` is the Runner Core acceptance file (from the Tests
  branch, `tests/API.md`): 11 cases over the constants, the lane clamp, the speed
  ramp, the jump and slide timing, the collision rules, the lives, the coins and the
  determinism of the seeded rows.

```
node --test tests/*.test.mjs
```
