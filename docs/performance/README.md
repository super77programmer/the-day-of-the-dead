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
