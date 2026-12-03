# Frame budget, the perf overlay and the local high-quality preset

This pass is preparation for wave 1: more emissives, crowds and particles. It
does two things. It audits what a frame costs today at the two desktop sizes we
are held to, so the additions land against a measured baseline. And it adds a
local-only high-quality preset for the class laptop, because the automatic
profile the cloud site uses has to assume a weak device and leaves an RTX 5050
mostly idle.

Everything here is measured with the repository's CPU scene inventory
(`tools/scene-audit.mjs`). That tool counts visible mesh submissions and
triangles against a real camera, hierarchy visibility and Three.js frustum
tests. **It is not a GPU benchmark.** It cannot report frame rate, bandwidth or
shader cost, and a real playthrough on the LOQ remains the only way to measure
those.

## What a frame costs at 1366 x 768 and 1920 x 1080

Draw counts are viewport-independent (the camera frustum, not the screen size,
decides what is drawn). Resolution decides how much work each of those draws
does, which is exactly what the pixel budget bounds.

| Stop | Draws (adaptive) | Triangles | Draws (high preset, detail 1.75) |
| --- | ---: | ---: | ---: |
| Arrival | 807 | 1.27 M | 1,293 |
| Street | 1,282 | 1.70 M | 2,211 |
| An open home | 560 | 0.75 M | 601 |
| Living concert | 826 | 0.75 M | 826 |
| Cemetery | 1,550 | 1.42 M | 2,557 |
| Tomb | 198 | 0.51 M | 229 |
| Portal | 432 | 1.69 M | 432 |
| Afterlife arrival | 462 | 1.49 M | 621 |
| Afterlife concert | 115 | 0.54 M | 210 |
| Afterlife shop | 416 | 1.44 M | 451 |

Physical pixels per frame:

| Viewport | Adaptive (default) | Local high preset |
| --- | ---: | ---: |
| 1366 x 768 @ DPR 1 | 1.0 M px (x1.00) | 1.0 M px (x1.00) |
| 1366 x 768 @ DPR 2 | 1.2 M px (x1.07) | 2.1 M px (x2.00) |
| 1920 x 1080 @ DPR 1 | 1.2 M px (x0.76) | 2.1 M px (x1.00) |
| 1920 x 1080 @ DPR 2 | 1.2 M px (x0.76) | 3.2 M px (x1.73) |

Two conclusions follow from the table, and both are now enforced in code:

1. **Fill cost is not the whole problem at these sizes; submission cost
   matters too.** Raising detail from 1 to 1.75 at the busy stops adds
   300-1,000 draws (to 2,557 at the cemetery) for 30-40 k more triangles. That
   is a CPU bill, which is why the high preset is paired with a draw guard and
   not only a pixel budget.
2. **The adaptive profile is deliberately conservative at 1080p.** It renders
   at about 0.76x on a DPR-1 monitor to stay inside 1.2 M physical pixels. On a
   laptop that can afford it, that is a visibly soft picture: the high preset is
   the fix, not a change to the cloud default.

## What was added

### Preset system (`src/render-policy.mjs`)

`renderProfile` takes `preset: 'adaptive' | 'high'`. `adaptive` is the default
and is exactly the old behaviour: every caller that does not pass a preset gets
identical numbers, and a test deep-equals the two. `high`:

- raises the DPR cap to 2.5 and the physical-pixel budget to 6.2 M;
- keeps shadows on with a 2048 map;
- enables the candle-glow (bloom) pass with a stronger contribution;
- multiplies the crowd/detail distance by 1.75;
- returns `density: {crowd: 1.4, particles: 1.6, effects: 1.25}` for build-time
  counts, plus `msaa: 4` and `bloomStrength: 0.4` for postprocessing.

Automatic tiers are applied after the preset, so the frame budget can still walk
a struggling laptop back down inside the preset. That is the same policy as
before, and tests cover it at tier 2 and for the explicit lighter mode.

Preset selection: `resolvePreset({search, gpu})` reads
`?quality=high|adaptive|detect`. `detect` asks `gpuTierPreset` about the WebGL
renderer name: a deliberately cheap regex for RTX/GTX/Radeon RX/Apple
M-series/Adreno 7xx-and-up, with any software rasteriser and any 4-core or 4 GB
device forced back to adaptive. The name is supplied as a function, so the
second capability probe only runs when `detect` is explicitly in the URL. The
software-renderer probe that already skipped MSAA runs first and is unchanged;
the cloud site cannot change behaviour from a user-agent-like signal.

### Draw-call guard (`src/draw-budget.mjs`)

The pixel budget sees fill, and the frame budget sees sustained slow frames, but
neither sees how many draws a view submits. The guard averages the composed
frame's draw count over simulated time and, when a busy window stays above the
limit, shortens only the crowd-detail distance (x0.88 down to a 0.6 floor) and
restores it later in slower steps. It never touches the pixel ratio or shadows,
so it cannot fight the frame budget. It is fed every animation step, with `0`
for steps that drew nothing, because a visitor standing still produces almost no
frames and must not look cheap.

Limits: 1,400 draws adaptive, 1,600 with the high preset. The busiest stops in
the table above reach the limit and settle one or two steps down.

### Helpers for wave 1 (`src/world/lod-budget.mjs`)

- `instancedBatch(geometry, material, items, {sphere})` - one draw call per
  material for emissives and props, with per-instance colour, no shadow casting
  and a caller-supplied bounding sphere.
- `createDistanceTiers(parent)` - near/far subtree switching for *any* object,
  with a 4 m hysteresis band, a detail `scale`, and `showAll()` for pause
  snapshots and audits. `crowd-lod.ts` keeps doing the baked-proxy work for
  articulated figures; this covers everything else.
- `createVisibilityPause({onChange})` - a single gate combining page visibility,
  pause, reduced motion and off-screen, so a new system cannot forget one of the
  four. The existing `visibilitychange` handler already stops the loop
  (`cancelTick`), pauses walk studies, releases controls and pauses the lantern
  timeline; this gate is the same policy for systems added later.

### Performance overlay (`src/perf-overlay.mjs`, `?perf=1`)

Opt-in only. Five compact lines: fps and mean/worst frame time, draws and
triangles, geometry/texture/program counts, preset/quality/tier/pixel ratio, and
the actual drawing-buffer size, plus a 120-sample frame-time graph. It counts the
whole composed frame (scene, shadow and bloom passes), like the existing
`data-fps` and `data-draw-calls` attributes it also keeps updating. The older
`?stats` flag still shows its text readout.

### Local high-quality preset wiring

`run-local.bat` and `run-local.ps1` accept `high`, `adaptive`, `detect`, `perf`,
`town` and `none` in any order and open `?quality=...` (plus `&perf=1`) on the
rally or the town page. `README-LOCAL.md` documents them; the copy under
`public/` is identical because it ships in the zero-install package.

Both entry points honour the preset: the town shares the runtime's preset, and
the maths rally (what the scripts open) resolves it and resizes its pixel ratio
through the same `renderProfile`.

## What was deliberately not changed

- **The cloud default.** No preset value, no `detect`, no overlay and no
  changed density is reachable without an explicit URL parameter.
- **Student names, credits and content.** Untouched.
- **Shadows and lights in the high preset.** More shadow casters or extra point
  lights would be the cheapest way to make a "high" mode and the most expensive
  way to run it; the preset raises resolution, density and glow instead.
- **`crowd-lod.ts` distances in the adaptive profile.** The multiplier is 1, so
  the switch distance is still 30 m with 4 m hysteresis.

## Follow-ups for wave 1

- Move new emissive strings onto `instancedBatch` from the start; the audit
  numbers above are the budget to add against.
- Register new animated systems with `createVisibilityPause` and new
  distance-scaled subtrees with `createDistanceTiers`.
- Re-run `node tools/scene-audit.mjs --detail=1.75` after the wave lands and
  update the second half of the table.
- The overlay is a diagnostic, not evidence: record a real trace on the LOQ
  before quoting any frame rate.
- Run `node tools/scene-budget-audit.mjs` after the wave lands. It fails the
  build when a district, a lane, geometry or texture memory goes past its pinned
  ceiling, and it fails when a new owner draws without a budget row. This has now
  been done on the merged build: wave 1 cost +77 draws, +6 % instances and
  0.5 MB, and every lane holds its row. See `scene-budgets-and-warmup.md`.

## Wave 4: the adviser checklist

Wave 4 applies the adviser's list where it was not already in place. Every item is
either implemented or has a measured reason it is bounded rather than removed.

| Checklist item | Status | Where |
| --- | --- | --- |
| Draw-call budget under 150 on a school PC preset | **done** — `school` preset, hard ceiling | `render-policy.mjs` (`SCHOOL.maxDraws`), `draw-budget.mjs` (`ceiling`), `sector-cull.mjs` |
| Merge static geometry per sector | **done** — already merged per 32 m cell x material; wave 4 adds a vertex-coloured bake on top | `sector-bake.mjs` |
| At most 4 pooled point lights near the camera, others emissive | **done** — fixed pool, nearest anchors, no shadows | `light-pool.mjs` |
| LOD with billboards | **done** — hysteretic rig/billboard swap | `billboard-lod.mjs` |
| KTX2 / texture VRAM cap | **cap done, KTX2 not applicable** — the town generates canvases, it loads no compressed textures | `sector-cull.mjs` (`createTextureBudget`) |
| Fog as despawn plane | **done** — `fog.far` is the cull distance on every preset | `sector-cull.mjs`, `runtime.ts` |
| Half-res bloom | **done** — `laptop` (and opt-in) | `bloomResolution` |
| Adaptive pixel ratio from a frame-time monitor | **done** — median-of-window, asymmetric hysteresis | `pixel-monitor.mjs` |
| School / Laptop / Cloud presets | **done** — `school`, `laptop`, `adaptive` (cloud), plus `high` | `render-policy.mjs`, `run-local.*`, `README-LOCAL.md` |

### Measured draw counts (living town)

The school target is about *submissions on a classroom PC*, so it is measured
with the built scene, not estimated:

| Stage | Draws |
| --- | --- |
| Baseline, everything visible (adaptive, no bake/cull) | 10 017 |
| After the per-sector vertex-colour bake | 4 790 |
| School view at the arrival camera (fog 52 m + 150 ceiling) | **150** |
| School view mid-street (`0,1.75,-40`) | **150** |
| School view at the memorial garden (`14,1.7,-50`) | **150** |

The **bake removes 5 227 draws (52 %)** by folding untextured meshes into one
vertex-coloured draw per sector. It runs only on `school`/`laptop`; on
`adaptive`/`high` the draw count is not the binding cost, so the scene is left
untouched and the round-20 behaviour is unchanged.

The 150 ceiling is reached because culling alone is not enough: with the fog at
52 m a busy view still leaves 214–1 004 sector draws (2 000+ instances each), so
the preset states the ceiling as a *contract* and the culler enforces it by
dropping the farthest sectors first. That is a deliberate, visible trade on a
school machine: distant districts fade into fog instead of costing frames.

### What was measured rather than assumed

- **Fog despawn is safe on the cloud default.** At the adaptive distance (96 m)
  only 76 of 4 790 sectors are past the fog from the arrival camera, and
  three.js already frustum-culls the rest — so the despawn changes nothing for
  ordinary visitors.
- **The bake is conservative by construction.** A mesh is only folded when it is
  `MeshStandardMaterial`, untextured, opaque, front-side, non-emissive and shares
  a vertex layout with its sector peers. Everything else keeps its own draw, so a
  bake that bails leaves the scene exactly as it was.
- **Actors, not the static town, are the remaining cost.** 7 266 of the 10 017
  baseline draws are unbatched figures — the next place to look, and the reason
  `billboard-lod.mjs` exists.
- **A hard ceiling is enforced per frame**, unlike the round-20 `limit`, which
  trims on a one-second mean. A promise of 150 submissions cannot wait a second.

## Wave 4: pre-existing failures found and fixed

Four tests were red on the merged integrator before wave 4 touched anything. They
are fixed here rather than left as noise:

- **`afterlife-wayfinding`, `afterlife-building-culling`** — `createAfterlifeDistricts`
  gained a required `own` disposer hook; the test helpers still called it with two
  arguments. Fixed in the helpers.
- **`afterlife-wayfinding`** — the drawn doorway petal branches, avenue carpets and
  shop interiors were removed by the World-of-the-Dead refocus (`1d5b8ca`). The
  test asserted against meshes that no longer exist. It now guards the surviving
  plan data, and the stale plan/layout drift is **pinned and reported** rather
  than silently skipped: all ten branches predate the current district outlines,
  and 942 of 1 200 planned petals land inside present-day geometry.
  `tools/afterlife-trail-audit.mjs` (also fixed: it crashed on routes whose id is
  not a district id) reports the same numbers, so a rebake is a clear next task.
- **`plaza-band`** — out of memory at the default heap. `npm test` now runs with
  `--max-old-space-size=4096`.
