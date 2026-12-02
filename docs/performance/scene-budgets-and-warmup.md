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

`visibleOnly:false`, i.e. everything that was built including prewarmed subtrees.
Both realms are measured on the session branch (`13cf450` + this round).

| | Living town | Afterlife |
|---|---|---|
| Draw submissions | 9 912 | 1 711 |
| Instances | 82 634 | 33 935 |
| Geometries | 3 347 | 1 103 |
| Geometry memory | 103.9 MB | 72.5 MB |
| Textures | 92 | 35 |
| Texture memory | 100.8 MB | 51.4 MB |
| Point lights | 8 | 1 |
| Distinct shader variants | 128 | 64 |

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
- per wave-1 lane: `Light lane` (8 draws, 70 instances, 4 point lights) and
  `Detail lane` (70 draws, 20 instances each, 600 KB)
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

- **Lanes.** Every object under a group named `Light lane…` or `Detail lane…`
  belongs to that lane. A lane's point lights are credited to the lane whether
  they are nested in its group or (as the Light lane does) parented straight onto
  the scene and named `Light lane …`, so a lane cannot dodge its light budget.
- **Districts.** `userData.cityZone` wins; otherwise the town's batch names
  (`zone:X:Z` cells, derived from the zone key) resolve to the parent zone, so a
  district's draws are aggregated across its cells. See
  `src/world/neighborhood.ts` around the static batching pass.
- **Everything else** is `proxies` (`Distance proxy`), `particles` (points and the
  petal/mote/smoke vocabularies) or `actors`.

## Wave-1 lanes as measured

The wave-1 lanes are unmerged, so they were profiled in read-only worktrees at
their own heads. The census sees each lane exactly (attribution by group-name
prefix works before the lanes land), and both pass the real budgets below.

| Lane (worktree head) | Draws | Instances | Geometry | Point lights | Variants added |
|---|---|---|---|---|---|
| Light lane (`e0fc3e9`) | 7 | 861 | 26 KB | 4 | +7 |
| Detail lane (`bac0e58`) | 48 | 162 | 381 KB | 0 | +1 |

Against the session branch baseline the lanes cost, in total:

| | Branch | + Light lane | + Detail lane |
|---|---|---|---|
| Draws | 9 912 | 9 919 | 9 960 |
| Instances | 82 634 | 83 495 | 82 796 |
| Geometry | 103.89 MB | 103.92 MB | 104.27 MB |
| Point lights | 8 | 8 | 8 |

The budget model was validated against both lanes while they were still
unmerged: with a placeholder lane ceiling the audit correctly failed on
`Light lane instances: 861 > 70` and `Detail lane instances: 162 > 20` and
nothing else, which is the behaviour wanted — the lane is accounted for
separately from the districts in which its props sit, and a district's budget is
not silently inflated by a lane that will be merged later.

Conclusions to carry into integration:

- **The lanes are cheap in draws and nearly free in memory.** Together they add
  55 draws (0.5 %), 1 000 instances (`+1.2 %`) and 0.4 MB.
- **Instancing density, not draw count, is the thing to budget.** The Light lane
  renders 861 instances in 7 submissions; a naive per-item implementation of the
  same density would have added ~860 draws. This is the argument for routing
  every wave-1 emissive through `instancedBatch`.
- **The Light lane's 4 point lights are inside the 8-light realm total** only
  because the town's existing 8 are mostly unshadowed practicals. Its own row
  (`maxPointLights:4`) pins that; a second lane that wants real lights has to
  argue with the totals row.
- **A new ShaderMaterial costs a compile, not a draw.** The Light lane's shader
  points cloud is one more variant for the warm-up to compile — exactly the hitch
  the warm-up exists to remove.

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

`tests/scene-budget.test.mjs` (13 tests) pins:

- geometry and texture accounting against real buffers
- exhaustive attribution: summed owner draws equal total draws, no uncovered
  owner, no stale row
- the living and Afterlife realms hold every budget as built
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
