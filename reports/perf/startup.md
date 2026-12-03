# Startup performance: before and after

**Read this first.** Every number here is an ESTIMATE from headless Chromium with **software WebGL (SwiftShader)**. SwiftShader rasterises on the CPU, so frame times and driver shader-compile waits are NOT representative of a GPU such as the RTX 5050. Use these numbers to compare the base and the change, not as a prediction of GPU fps. Visual status: `PENDING_VISUAL_QA`.

Click-to-ready is noisy (98 s to 152 s on the same build) because the shader warm-up is paced by idle callbacks, which depend on how slow each frame is. The metrics below that are stable across runs are main-thread JS self-time and the warm-up overhead functions.

Method: `scripts/perf/startup-profile.mjs` (needs `CHROMIUM_KIT`). It opens `/`, clicks `#return-world` (the 3D world is built only on that click), and records a CPU profile and long tasks until `#world[data-shader-warm=ready]`. Base and after builds are unminified (`vite build --minify false`) so functions have readable names. Raw JSON: `reports/perf/startup/`.

## Before / after

| Metric (estimate) | Base (run 1 / 2) | After (run 1 / 2) |
|---|---|---|
| three.js JS self-time, main thread (s) | 43.2 / 30.3 | 10.1 / 18.0 |
| Warm-up overhead: getParameters + getProgramCacheKey + getProgram + traverse + prepareMaterial (ms) | 22,366 / n.a. | 462 / n.a. |
| Driver shader-compile wait, getProgramParameter (s) | 37.9 / 35.5 | 48.2 / 47.3 |
| Long tasks, count (harness, one run each) | 53 | 14 |
| Long tasks, total (ms, harness) | 96,390 | 72,856 |
| Longest single long task (ms, harness) | 22,076 | 21,192 |
| Programs linked (harness) | 175 | 194 |
| Warm-up queue (variants) | 209 | 209 |
| Reveal (`readyMs`, ms since build start) | 36,315 / 35,257 | 41,015 / 38,406 |
| Click to ready (s, harness, noisy) | 152.4 | 81.7 |

Meshes and draw calls at the first view were not re-measured on the live build in this pass. The earlier base first-view count is about 125 draw calls and 139k triangles per frame (CPU-side estimate, default camera). Those counts come from the scene, which this change does not alter, but they are not re-verified after.

## What was changed

1. **Warm-up overhead (`src/world/shader-warmup.mjs`).** For each queued variant, the warm-up called `renderer.compile(scene, camera)`. In three r0.180 that walks the whole town and recomputes every program key, so about 209 full-scene passes ran during the first minute of play. Now each variant compiles through a probe scene that holds the scene's visible lights plus one shallow clone of an object that uses the material. Same program set (the queue is unchanged), with the scene-wide walk removed. Overhead dropped from about 22 s to about 0.5 s in SwiftShader. Test: `tests/perf/shader-warmup.test.mjs`.
2. **First-view texture gate (`src/startup-readiness.mjs`, `src/world/runtime.ts`).** The reveal now waits for the town's wall and paving maps, for at most 2.5 s. This is opt-in (`awaitTextures`), so the existing default test ("first view opens while distant textures remain pending") is unchanged. Test: `tests/perf/shader-warmup.test.mjs`.

## Black-world causes

- **Verified mechanism, race not triggered here.** The town's plaster and paving maps are `.webp` files loaded asynchronously. Until decoded, three.js samples an empty texture, which is black. The reveal ran after `compileAsync` and did not wait for these maps, only for a refresh. In our runs the maps finished at about 17 s and the reveal came at about 39 s, so the race did not show. On a faster machine or network it can. Change 2 closes it, bounded to 2.5 s.
- **Not verified: renderer size churn.** The base profile shows `WebGLRenderer.setSize` at 12.5 s of self-time. That is consistent with the adaptive pixel monitor changing the ratio repeatedly on slow frames (`runtime.ts` ~908). It is probably a SwiftShader artifact, but the owner should check whether the pixel ratio changes on the GPU using `?stats`.
- **Not investigated: "objects look like they teleport".** Candidates are LOD and sector-culler transitions (`sector-cull.mjs`, `neighborhood.ts`) and the crowd LOD. Nothing here was measured, so this is open.

## Still open

- **Shader compiles are the largest remaining startup cost.** The driver waits (about 35–48 s here) come from 175–194 programs. Reducing material and light variants, or compiling during the loading overlay, is the next lever.
- **+19 programs after the change (175 to 194).** Both runs show it. Probably the probe's light set is read once, while the old code read the visible lights on each call. It is not a missed variant (the queue is the same), but it adds driver work. Needs checking.
- **Long synchronous builds.** `createNeighborhood`, the living-plaza bake, and `objects.ts` still build in one task. Splitting them across frames needs builder changes and was not attempted.
