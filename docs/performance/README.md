# Scene inventory and verification limits

These are **offline CPU scene counts**, not measured WebGL draw calls, frame rates, startup times, GPU memory or browser evidence. The audit uses a 1280 × 720 virtual camera at 58° FOV, hierarchy visibility and Three.js frustum tests. Texture loading is stubbed. Runtime sky, postprocessing, shadows and actual GPU costs are outside the measurement. No device pixel ratio was measured.

The live baseline is version 26, source `48c77377a1f514990b0ea6c0c12d30d149653adc`. The initial review build changed UI, activation, audio/simulation timing and adaptive quality. The subsequent rigid-prop pass batches flower decorations on two plaza dancers and two parade banners, plus ten small held patio prop groups. It preserves their animated parent groups and district culling bounds. The earlier version 25 snapshot is retained to make the preceding NPC change inspectable as well.

| View | Initial PR meshes | Current meshes | Current triangles |
| --- | ---: | ---: | ---: |
| arrival | 3,212 | 3,050 | 2,235,589 |
| street | 2,202 | 2,045 | 1,784,101 |
| family-home | 631 | 631 | 698,804 |
| living-concert | 874 | 772 | 746,104 |
| cemetery | 932 | 932 | 865,006 |
| tomb | 167 | 167 | 456,004 |
| portal | 853 | 853 | 527,926 |
| afterlife-arrival | 720 | 720 | 402,796 |
| afterlife-concert | 461 | 461 | 182,174 |
| afterlife-shop | 803 | 803 | 470,432 |

Reproduce with `node tools/scene-audit.mjs [checkout-path]`. The v25 snapshot is commit `47b0a927e84772ccafa76ffe937357c01d0c723d`; v26 is commit `48c77377a1f514990b0ea6c0c12d30d149653adc`. JSON snapshots accompany this document. `polish-scene-inventory.json` is the initial PR baseline (`ee86ec7`); `rigid-props-scene-inventory.json` is the current result. Add `--breakdown` to inspect contributors by scene subtree, including material-group, transparency and shadow-caster counts. Those counts are still CPU inventory; material groups are not actual renderer passes. `--breakdown` used to crash on the three `afterlife-*` views because it walked ancestors to the living scene rather than the active realm; that is fixed, and the living-world numbers above are unchanged by the fix. The Afterlife has its own profile in `afterlife-v38-scene-inventory.md` with the snapshot `afterlife-v38-inventory.json`.

The added resident articulation has a small geometry cost compared with v25; it is not described as a rendering speedup. The performance benefit of the review branch is cautiously recovering automatic quality after sustained healthy samples, with backing off after a failed recovery probe. This policy is tested with simulated frame samples, not measured GPU behavior.

A real PC playthrough remains blocked before the game page loads. Browser navigation failed with `Browser Use could not read requirements`. Native Chromium input failed with an unavailable AT-SPI provider and zero registry connections. The available desktop screenshot showed a blank browser start page, not the game. Console, network, actual startup/frame times, audible playback, smaller game viewports and GPU memory remain unverified.

No lint script is configured in package.json. TypeScript, focused tests, the full suite and the production build are the available automated release checks. The review branch must not replace production until the requested browser-verification condition has been met.

## Arrival optimization evidence

Arrival loses 162 mesh submissions (5.0%) with the same triangles; Living concert loses 102 (11.7%). Street loses 157 (7.1%); its conservative combined prop bounds retain 20 additional triangles at the frustum edge. The seven other sampled views retain their counts. No FPS improvement is inferred from these changes. Arrival still needs profiling against the desktop target.

The largest Arrival contributors before the change were plaza performers/parade (`1/9`, 690 meshes), patio residents/props (`1/31`, 406), lantern-quarter residents (`1/4`, 363), and remembrance city residents (`1/5`, 348). The first two now contribute 558 and 376. Subtree indexes refer to this snapshot, not stable application IDs. See [before/after breakdown](arrival-submissions.json).

[Geometry comparison](rigid-prop-equivalence.json) checks 58 named-object/material groups at 0, 12 and 45 seconds against v26. Expanded triangle-vertex counts and world-space first/second moments agree within a maximum relative error of 1.993e-8. Reproduce with `node tools/rigid-prop-audit.mjs <baseline-checkout> [review-checkout]`. This catches material/placement/animation regressions in the selected props; it is not a pixel-level visual comparison.

The runtime draw counter now resets once around the entire composed frame, preserving counts across scene and bloom/output passes. Tests cover multiple passes, consecutive frames and render failures. Old bloom-enabled browser counters could represent only the final pass and must not be used as a before/after performance baseline.

[PC release checklist](pc-release-checklist.md) records the owner's thresholds, all pending evidence, the latest browser-control failure and the requirement for explicit release authorization.

## Current follow-up

[Arrival deferral and checkpoint restoration](arrival-deferral-and-restoration.md) records the next pass: Arrival 3,050 → 1,280 meshes, unchanged other sampled views, complete ranked profiles, safe named visits and validation limits. Earlier tables above remain historical baselines.

## Real-browser frame profiling

`tools/perf-profile.mjs` measures the built app in a real Chromium through Playwright, at five
representative viewpoints: `living-market`, `living-house`, `afterlife-city`, `afterlife-theatre`
and `afterlife-flight`. It records startup readiness, per-frame intervals, draw calls, triangles,
geometries, textures, shader programs, JS heap, DOM counters, Linux per-process CPU/PSS, and
startup plus steady-state `.cpuprofile` traces. Every run asserts the requested camera pose and
saves a PNG, so a drifted viewpoint cannot be reported as a valid sample.

```
npm run build
node node_modules/vite/bin/vite.js preview --host 0.0.0.0 --port 4175 --strictPort
PERF_CHROMIUM=/path/to/chromium PERF_LABEL=before \
  node tools/perf-profile.mjs --url http://127.0.0.1:4175/ --out artifacts/perf/before
```

Useful environment knobs: `PERF_SCENES`, `PERF_QUALITY` (`auto` default in the app, `low` in the
harness), `PERF_SAMPLE_MS`, `PERF_WARMUP_MS`, `PERF_MIN_FRAMES`, `PERF_WIDTH`/`PERF_HEIGHT`, and
`PERF_NO_MSAA=1` for a context-multisampling ablation. `PERF_NO_MSAA` is diagnostic only; it
overrides the context attribute and is not a shipping quality setting.

Read `sample.renderedFps` (rendered frames divided by wall time) before `frameInterval.p50`.
On a saturated renderer, frames arrive in bursts: a multi-second stall is often followed by a
~100 ms callback, so the median can look healthy while throughput is a fraction of a frame per
second. Compare `renderer` (the unmasked backend string) and `hardware` first — a SwiftShader
or llvmpipe run is CPU rasterisation, not a phone or a hardware GPU, and its absolute numbers
must never be quoted as device frame rates. Adaptive `auto` quality also changes tier during a
run, so paired before/after comparisons are cleanest at a fixed `PERF_QUALITY`.

The world reports `data-graphics-backend` (`software`, `hardware` or `unknown`) and
`data-antialias` on `#world`. `src/world/graphics-capability.mjs` skips default-framebuffer
multisampling only on a positively identified CPU rasteriser, where the resolve cost is paid on
every frame; hardware and unidentified backends keep multisampling exactly as before. Resolution,
geometry, scenery and detail distances are untouched by that decision.

## Drawing-buffer reallocation (v49 follow-up)

The largest main-thread cost measured on the integrated v49 build was not JavaScript scene
work: it was `WebGLRenderer.setSize`. Steady-state CPU traces at seven viewpoints attributed
4.9-10.7 s of self time to it, while the rest of the application logic stayed in single-digit
milliseconds. Assigning `canvas.width`/`canvas.height` reallocates the WebGL drawing buffer,
and Three.js does not skip that assignment when the value is unchanged.

The old resize path reallocated twice per adaptive-tier change, because `setPixelRatio()`
already forwards to `setSize()` internally and the caller then called `setSize()` again. It
also reallocated on every ResizeObserver callback even when the host size had not changed.
`src/world/surface-size.mjs` now applies ratio and size only when they actually differ, which
halves the assignments per quality change and removes no-op resizes. The resulting surface,
resolution and quality policy are unchanged; `tests/surface-size.test.mjs` asserts the counts.

Reproduce with `node tools/resize-stall-probe.mjs --url <preview> --out <json>`. It patches the
canvas dimension setters before app code runs, then drives the public quality control through
a fixed script and reports assignment counts, synchronous stall time, the settled tier/ratio,
and a correctness check at 390x844, 640x480 and 1280x720.

Measured on ANGLE/SwiftShader, 1280x720, `auto`, identical script (counts are canvas dimension
assignments, so two assignments equal one logical resize): startup 6 -> 2, forty seconds of
ordinary viewing 4 -> 2, six quality re-applies 14 -> 2, four quality changes 16 -> 8. Both
builds settled at the same tier 1 / ratio 0.884, and all three viewports produced a drawing
buffer matching host size times pixel ratio with matching CSS size.

**Still unfixed:** one genuine resolution change still costs seconds on a CPU rasteriser. That
is the remaining cause of the freeze when adaptive quality steps down in a dense scene.
Seeding the budget one tier lower for software renderers was tried and rejected: it did not
remove the stall and it settled at ratio 0.778 instead of 0.884, so it lowered visual quality.
Any further work here must keep the settled resolution intact. These numbers are software
rasterisation only; no hardware GPU or physical phone was available.

## Portal crossing: shader-link blocking (issue #30, AI 4)

Measured on current main `55e6c68` in Chromium 153 / ANGLE-SwiftShader, 1280x720, `auto`,
2 vCPU, 4 GiB reported device memory. The real visitor path was driven through the UI:
Explore, Places, dedicate a lantern, release. The crossing is automatic after release;
`#finish-journey` stays hidden during the departure, so "click to realm" is not a user click.

Baseline: time to usable 3D 7.0 s (app `readyMs` 6.75 s, `geometryMs` 2.79 s); release to the
World of the Dead 52-59 s; six to seven long tasks in that window totalling ~18 s, the largest
8.6 s. JS heap rose from ~192 MB to ~224 MB across the crossing.

A CPU profile attributed the crossing's main-thread time precisely: **`getProgramInfoLog`
14.7 s**, `setSize` 7.8 s, `getShaderInfoLog` 0.3 s. Three.js runs those queries on every
program's first use when `renderer.debug.checkShaderErrors` is true (the default), and each
query blocks until the driver finishes linking. `KHR_parallel_shader_compile` is **not**
available on SwiftShader, so `compileAsync` cannot hide that cost here.

`shaderDiagnostics(backend)` in `src/world/graphics-capability.mjs` now disables the blocking
log fetch only on a positively identified CPU rasteriser. Hardware and unidentified backends
keep full shader diagnostics. `#world` exposes `data-shader-diagnostics`.

Reproduce with `node tools/shader-link-probe.mjs --url <preview> --out <json>`. It times the
WebGL calls directly, which is deterministic where end-to-end crossing time is not:

| Phase | main calls / ms | candidate calls / ms |
| --- | ---: | ---: |
| startup | 162 / 192 | 54 / 200 |
| living (steady) | 0 / 0 | 0 / 0 |
| crossing | 534 / 17315 | 142 / 4365 |
| afterlife (steady) | 6 / 1986 | 2 / 288 |

The remaining 142 calls are uniform/attribute queries Three.js still needs. Release-to-realm
in the paired run fell 59.3 s -> 40.3 s, but end-to-end crossing time varies by tens of percent
between runs on this box, so the call timings above are the trustworthy evidence.

**Trade-off for reviewers:** on a detected software rasteriser, Three.js will no longer print
shader link errors. Context-creation diagnostics and the reading-view fallback are unchanged,
and the state is visible in `data-shader-diagnostics`. Hardware devices are unaffected.

Rejected by measurement: starting realm preparation when the lantern is released. It did move
construction earlier (`afterlifeBuilt` flipped before the crossing) but release-to-realm was
unchanged, because shader linking, not geometry construction, dominates. It was reverted.

Light budget for AI 1 / AI 2: the market currently renders 5 point lights plus one hemisphere
and one directional light; the opera audience view renders 0 point lights. Three.js evaluates
every visible light per fragment. Adding 3 non-shadow point lights to the market could not be
resolved against run-to-run variance (the measured mean moved -13%, which is noise, not a
speedup), so **no per-light cost budget is claimed**. Stay within the existing 8-PointLight
neighborhood cap, prefer non-shadow lights, and re-measure on a hardware GPU before committing
to a denser lighting setup.

### Follow-up: resizing and forced startup failure

On `55b973bd`, Chromium 153 / ANGLE SwiftShader, 1280×720 DPR 1, 2 vCPU,
4 GiB reported device memory, `PROBE_REPEATS=2 PROBE_SWITCHES=1` with the
40-second settle window, `tools/resize-stall-probe.mjs` observed two canvas
assignments during settling, totaling 5,129.9 ms. Width and height setters
individually took 2,589.6 and 2,540.3 ms. This is one run, not a causal estimate
for hardware. A genuine buffer size change still requires the assignments; a
quality reduction, deferred resizing, or driver-specific workaround would need
separate evidence and visual review. No such change is made here.

In that run Automatic settled at tier 1, 1131×636 (719,316 pixels), while
Lighter used 1088×612 (665,856 pixels). Automatic at tier 0 was 1264×711
(898,704 pixels); adaptive settings and viewport determine the comparison.
The two reapplications of Automatic in the probe's `noop` phase caused a
real tier reset and resize in this run, so its 6,263.8 ms is **not** proof of
redundant allocations. Switching to Lighter and back caused four assignments
in total, taking 14,971.2 ms; this is noisy software timing, not GPU frame time.
All three tested viewport dimensions matched their expected canvas and CSS sizes.

Run `PERF_CHROMIUM=/path/to/chromium node tools/webgl-fallback-probe.mjs --url
<preview>` to force WebGL `getContext` to return null before startup. On the
candidate this showed the reading view and the startup error message, hid the
loading banner, disabled the return-to-3D button, and produced no uncaught page
errors. This checks one injected failure path only, not every GPU failure,
keyboard accessibility or a hardware device.
