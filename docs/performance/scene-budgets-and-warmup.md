# Scene budgets, memory checks and shader warm-up (round 26)

Round 1 (see `frame-budget-and-quality-presets.md`) measured **frames**: pixels per
frame, draw-call submissions per view, and the adaptive DPR policy that keeps
both inside the budget. This round measures the **built scene**, because the
wave-1 lanes (emissive light-up, market dressing, crowds, particles) add cost at
build time that no frame measurement can refuse.

Two additions:

- `src/world/scene-budget.mjs` — attributes every draw, instance, point light,
  geometry buffer and texture to an owner, and compares each owner with a pinned
  budget (`tools/scene-budget-audit.mjs` prints the census and gates CI).
- `src/world/shader-warmup.mjs` — compiles every distinct material variant after
  the entry reveal, in idle slices, so the first visit to the cemetery or the
  first light-up no longer hitches on a driver compile.

## Baseline census

The wave-1 lanes are now merged: `arena/reorg-three-modes` shipped them (plus
hero lighting, the cemetery ofrenda plaza, the petal storm, wayfinding and the
camera transitions) and this round is measured on that merged build. Totals with
`visibleOnly:false`:

| | Living town (merged) | Living town (pre-merge) | Afterlife (merged) |
|---|---|---|---|
| Draw submissions | 9 989 | 9 912 | 1 738 |
| Instances | 87 768 | 82 634 | 34 675 |
| Geometries | 3 391 | 3 347 | 1 130 |
| Geometry memory | 104.4 MB | 103.9 MB | 72.6 MB |
| Textures | 94 | 92 | 36 |
| Texture memory | 101.0 MB | 100.8 MB | 51.5 MB |
| Point lights | 8 | 8 | 1 |
| Distinct shader variants | 140 | 128 | 66 |

The whole of wave 1 cost **+77 draws (0.8 %), +5 134 instances (+6 %), +0.5 MB
of geometry and +12 shader variants**. Every lane held the instancing line: the
Ofrenda plaza puts 3 826 instances into 8 submissions and the petal storm puts
520 into 1.

Owners, largest first. `actors` is everything not batched into a district — the
single most expensive owner and where new crowds land.

| Owner | Draws | Instances | Geometry |
|---|---|---|---|
| actors (unbatched figures, props) | 7 266 | 9 404 | 34.1 MB |
| evening-residents | 431 | 0 | 2.1 MB |
| proxies (distant rest-pose figures) | 295 | 0 | 54.9 MB |
| city-street-blocks | 250 | 6 857 | 0.5 MB |
| artisan-quarter | 241 | 6 257 | 2.2 MB |
| city-distant-blocks | 180 | 6 882 | 0.4 MB |
| cemetery | 176 | 8 042 | 3.2 MB |
| plazuela | 155 | 9 273 | 2.2 MB |
| all other districts | ≤ 71 each | | ≤ 1.4 MB each |

Two findings worth keeping:

- **`proxies` is 54.9 MB of geometry for 295 draws.** The distant rest-pose
  figures are draw-cheap and memory-expensive: 53 % of all living-realm geometry
  sits in that one owner. It is the first place to look if texture/geometry
  pressure ever shows up on the 8 GB LOQ, and the reason the geometry budget is
  per-owner rather than only a global cap.
- **`evening-residents` (431) is the busiest district**, not the town's batch
  cells (≤ 250). A crowd lane therefore grows the same owner the tour spends the
  most time in front of, which is why that row is pinned in the test.

## Budgets

Written by hand from the baseline with a small margin, in `SCENE_BUDGETS`. Every
row is a ceiling for that owner, not a target:

- per district: `maxDraws`, `maxInstances`, `maxGeometryKB`
- `actors`, `proxies`, `particles`
- per lane, one row each: `Light lane` (10 draws, 1 200 instances, 64 KB, 4 point
  lights), `Detail lane` (60 draws, 400 instances, 800 KB), `Hero lighting layer`
  (8 draws, 400 instances, 32 KB, 0 point lights), `Marigold petal storm` (2
  draws, 800 instances, 16 KB) and `Ofrenda plaza` (12 draws, 4 600 instances,
  24 KB)
- realm totals: draws, instances, geometry MB, texture count and MB, point lights

The audit fails (exit 1) on three different mistakes, which is the point:

1. an owner exceeds a budget → `BREACH <owner> <metric>: <actual> > <budget>`
2. a budget row names an owner that no longer exists → `STALE`
3. an owner draws with no budget row at all → `UNBUDGETED`

(3) is what stops a lane from shipping without claiming a budget.

```
node tools/scene-budget-audit.mjs            # check, exit 1 on any problem
node tools/scene-budget-audit.mjs --report   # print every owner
node tools/scene-budget-audit.mjs --json     # machine-readable
```

Measurement is CPU-side and deterministic: no GPU, no frame timing, no uploads.
Texture memory assumes 4 bytes per channel with mipmaps (+34 %) and treats an
unknown image as 512² so a missing image cannot look free. Geometry memory counts
real typed-array bytes, including morph targets.

## Attacking cost to an owner

- **Lanes.** Every object under a group whose name starts with a `LANE_PREFIXES`
  entry belongs to that lane. A lane's point lights are credited to the lane
  whether they are nested in its group or (as the Light lane does) parented
  straight onto the scene and named `Light lane …`, so a lane cannot dodge its
  light budget. A new lane must be added to `LANE_PREFIXES` *and* given a row.
- **Districts.** `userData.cityZone` wins; otherwise the town's batch names
  (`zone:X:Z` cells, derived from the zone key) resolve to the parent zone, so a
  district's draws are aggregated across its cells. See
  `src/world/neighborhood.ts` around the static batching pass.
- **Everything else** is `proxies` (`Distance proxy`), `particles` (points and the
  petal/mote/smoke vocabularies) or `actors`.

## The lanes as merged

Measured on the merged build, with the lane layer included even where it is
switched off at build time:

| Lane | Draws | Instances | Geometry | Point lights |
|---|---|---|---|---|
| Detail lane | 48 | 162 | 381 KB | 0 |
| Ofrenda plaza | 8 | 3 826 | 4.8 KB | 0 |
| Light lane | 7 | 861 | 25 KB | 0 |
| Hero lighting layer | 4 | 235 | 13 KB | 0 |
| Marigold petal storm | 1 | 520 | (1 geometry) | 0 |

The pre-merge predictions held exactly for the two lanes that existed then
(Light lane 7 draws / 861 instances, Detail lane 48 / 162), which is what makes
the model trustworthy for lanes that land later.

Conclusions to carry forward:

- **Instancing density, not draw count, is the thing to budget.** The plaza
  renders 3 826 instances in 8 submissions; a per-item implementation of the
  same density would have added thousands of draws. Route every wave-1 emissive
  and dressing prop through `instancedBatch`/`InstancedProps`.
- **The lanes are cheap in memory** (0.4 MB together, 0.6 % of the geometry) and
  add no real-time lights: the Light lane's four practicals come out of a capped
  pool that reuses `PointLight`s, and the realm total stays at 8.
- **A new shader variant is a compile, not a draw.** The lanes add 12 living
  variants and 2 Afterlife ones; the warm-up covers all of them.

## Two attribution rules the merged build forced

Both were found by the census disagreeing with reality, and both are pinned by
tests now.

**1. A lane nested inside a district is charged to the lane.** The Ofrenda plaza
builds its candle sea, sugar-skull wall and papel picado canopies *inside the
cemetery's own group*. Charged naively, the cemetery appeared to grow from 8 042
to 11 868 instances (+48 %) when the plaza had added nothing to the cemetery's
own work. `NESTED_LANES` props are now counted once for the lane's row (the cost
is real) and subtracted from the host district (the district did not build it).
The cemetery returns to exactly 8 042. Netting moves a draw between two rows; it
never loses or duplicates one, and the census-sum invariant is asserted.

**2. Visibility hides draws, never memory.** Light lane and Hero lighting keep
their layers `visible=false` between light-up waves, and `visible` is *local* on
the child. Two separate bugs hid here:

- a naive `object.visible` check counted a hidden layer's children as drawn, so
  the lanes were over-counted;
- gating memory on visibility would have made a switched-off lane's buffers and
  textures vanish from the memory check, which is exactly backwards — VRAM is
  allocated whether or not the layer is drawn.

Draws and instances are gated on "shown" (no hidden ancestor); geometries,
textures and materials are counted regardless. `visibleOnly:false` still measures
a fully-visible build for comparison.

## Shader warm-up

`createShaderWarmup()` collects one entry per distinct material variant
(`materialKey()` folds type, transparency, blending, side, tone mapping, defines
and every map slot) and compiles them in slices of 8 from
`requestIdleCallback` (falling back to animation frames). On the town that is 128
variants + 64 for the Afterlife; three.js' program cache makes anything the entry
view already compiled free.

Design points:

- **After the reveal, never before it.** `prepareFirstView` still owns the first
  frame (`renderer.compileAsync`). The warm-up is kicked off from `reveal()`.
- **Never blocking.** One idle slice per callback, 64 slices maximum, capped by
  the browser's idle deadline. Input, touring and the frame loop are untouched.
- **Failures are contained.** A driver that refuses a variant is swallowed: a
  warm-up is an optimisation, and a refused compile must not break startup.
- **Observable, and honest about failure.** `?perf=1` shows
  `shaders <pending>/<total>` while warming; the host exposes `data-shader-warm`
  (`warming` → `ready`, or `deferred` if the 64-slice idle cap ran out first) plus
  `data-shader-warm-queue` and `data-shader-warm-count`. A capped run still
  compiles the rest on first use, exactly as before this round — it just never
  claims to have finished.
- **Disposed** with the runtime (`cancelWarmup`, `reset()`).

## Tests

`tests/scene-budget.test.mjs` (17 tests) pins:

- geometry and texture accounting against real buffers
- exhaustive attribution: summed owner draws equal total draws, no uncovered
  owner, no stale row
- the living and Afterlife realms hold every budget as built (on the merged
  build, with all five lanes landed)
- a lane nested inside a district is netted out of the district and still bears
  its own cost, and netting preserves the census-sum invariant
- a switched-off lane layer still costs its memory while submitting no draws
- warm-up reaches materials inside switched-off lane layers
- `evening-residents` is the busiest district and stays under 450 draws
- a squeezed budget reports a breach with units, so the checker is not vacuous
- a wave-1 lane is held to its row independently of its district, including lights
- warm-up covers every variant exactly once, is idempotent, survives a throwing
  renderer, defers to idle callbacks, can be cancelled, reports a capped run as
  `deferred` rather than `ready`, and is wired into the runtime after the reveal
  and disposed with it

## Not changed

- No preset value, density or budget is reachable without an explicit URL
  parameter; `adaptive` is still the default and the cloud build is unaffected.
- `src/main.ts` entry flow, student names and credits: untouched.
- No shadow casters or extra real-time lights were added to buy the budget.
