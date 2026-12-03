# Published v32 performance investigation

Baseline is exactly `5704733bc029ebdb12bc516a68431a79a4e9a16c`, fast-forwarded on the existing PR branch before changes. The performance change keeps its concert position `[58,83.75,-115.5]`, crossing clock, soundtrack pause behavior, activities and project materials. No publication or deployment was initiated by this investigation.

## Method and baseline

Linux headless Chromium 143.0.7499.0, ANGLE/SwiftShader software rasterization, local Vite server, desktop 960×540 and emulated touch phone 390×844, DPR 1, autoplay enabled. Browser first entry initially uses default automatic quality; immediately afterward the test selects the explicit Lighter quality (`low`) before first Afterlife preparation and the concert measurement. These are software-renderer measurements, not hardware GPU or physical-phone claims. One run per variant, sequentially; cold/warm shader cache and host contention can change loading times. We do not have independent true cold-cache runs.

A 22-second browser rAF sample at the concert reported 556 desktop / 303 mobile draw calls via `renderer.info`, with 565k / 382k triangles at the sampled frames. rAF intervals include GPU scheduling/other browser delays, not isolated GPU render time. DevTools JS CPU samples were mostly `(idle)` (~21 of 22 s); that is not proof of GPU saturation. No GPU timer query or native/GPU/peak memory was measured. `Runtime.getHeapUsage` after loading was ~224 / 214 MiB JS used and ~167 / 166 MiB at the concert, with garbage collection in between. These are point samples, not leak or peak-memory tests.

Controlled diagnostic probes on the exact baseline temporarily intercepted the Vite-served runtime **only for measurement**, hiding named subtrees for the render call and restoring visibility afterward. The full concert plaza (including performers and deck) contributed roughly 360 of 552 submissions: its removal changed the 15-second desktop rAF median from ~1100 to ~817 ms in this single noisy trial. That removal is not a proposed optimization: it destroys the view. Hiding the distant metropolis changed ~1100 to ~1017 ms, while hiding the 40 visible paper flags did not show a reliable timing reduction on its own. Detailed diagnostic results are in `isolation-probe.jsonl` and `plaza-inventory.json`; scene inventory numbers are frustum-based mesh submissions, not measured GPU time.

A separate same-camera desktop resolution experiment halved both viewport dimensions (816×459 to 408×229 actual canvas pixels) with similar draw counts. rAF median changed from ~1150 to ~733 ms, then ~1133 ms when restored. This supports pixel workload as a contributor on this software renderer, but the experiment also resizes the browser and does not isolate GPU fill rate from all layout/raster effects. Data: `pixel-probe.jsonl`.

## Changes and before/after

- The 44 independently swaying concert paper flags now use four instanced material batches rather than 44 separate meshes. Sway phases, shape, material and motion-off behavior are retained. The intermediate flags-only run decreased sampled desktop submissions from 556 to 523 but had ~1117 vs ~1100 ms median: no credible isolated frame-time improvement.
- Only the user-selected **Lighter** quality cap changes from 0.85 to 0.70 DPR. At 960×540 DPR 1 this reduces actual canvas pixels from ~375k to ~254k (~32% fewer), at the cost of sharpness. Auto, Balanced and High policies remain unchanged.

| Sample | Desktop baseline → final | Mobile-emulated baseline → final |
|---|---:|---:|
| rAF median, concert | 1117 → 1000 ms | 483 → 400 ms |
| rAF p95, concert | 3433 → 2617 ms | 667 → 550 ms |
| Observed calls | 556 → 528 | 303 → 286 |
| Initial 3D ready, wall | 15.5 → 13.7 s | 9.7 → 10.1 s |
| First Afterlife prepare, wall | 10.2 → 5.9 s | 3.3 → 3.6 s |
| JS heap used, concert | 167 → 167 MiB | 166 → 165 MiB |

Frame samples were small (18–80 rAF intervals per run) and timing is highly variable; the table is directional evidence, not a benchmark guarantee. The first-entry times cannot be attributed to the flags/quality change from one run. Performance remains very poor on this software renderer, and these changes do not claim smooth 30/60 fps. See `before.json`, `flags-only.json`, and `after.json` for raw samples, CPU summaries, quality and triangle counts.

## Functional and visual checks

The actual unskipped crossing handler ran to Arrival Terrace and returned to the living world on desktop and mobile-sized emulation; desktop pause and simulated hidden-tab intervals held the crossing clock. The script uses a programmatic DOM click to start the handler, `?qa` for low quality/pause, and simulated visibility, not an end-to-end walk or actual OS backgrounding (`crossing.json`). CDP-generated touch input held the visible forward/back/left/right buttons at the concert: positions or yaw changed and no `pageerror` occurred (`mobile-controls.json`). This is emulated touch, not a physical device or a complete mobile accessibility test.

The geometry regression test samples 180 poses (> one 26.18 s parade cycle), maintaining at least 2.5 m between the viewpoint and each actual figure bounding box. The `screenshots/*-cycle-verified-*.png` sequence samples five phases from 0 through 26.18 s using the QA score clock with soundtrack stopped; the camera stays at the published concert position. **Visual limitation:** the parade float crosses the center sightline at phase 0, and overlapping hotspot labels cover the stage in desktop screenshots. Clearance from the camera does not guarantee an unobstructed stage view. These issues existed at the published viewpoint and were not changed in this performance pass. These are discrete samples, not a continuous human-observed video.

## Reproduction

Start the current source with `npx vite --host 0.0.0.0 --port 5173`, then use a compatible Chromium installation:

```sh
APP_URL=http://127.0.0.1:5173 CHROMIUM_PATH=/path/to/chromium node scripts/profile-afterlife-browser.cjs
APP_URL=http://127.0.0.1:5173 CHROMIUM_PATH=/path/to/chromium node scripts/measure-crossing-browser.cjs
APP_URL=http://127.0.0.1:5173 CHROMIUM_PATH=/path/to/chromium node scripts/verify-mobile-touch-browser.cjs
npm run check && node --test tests/*.test.mjs && npm run build
```

The profile script saves raw JSON and screenshots under `/tmp/afterlife-profile` unless `PERF_ARTIFACT_DIR` is provided. It uses `?qa` and direct concert navigation to isolate rendering. `ffprobe` is needed for the full test suite. Physical desktop/mobile timing, actual GPU and total memory profiling, accessibility, uninterrupted soundtrack playback and visual acceptance remain outstanding.

The baseline-only diagnostic probes can likewise be reproduced with `scripts/profile-afterlife-isolate.cjs`, `scripts/profile-afterlife-pixelprobe.cjs` and `scripts/profile-afterlife-inventory.cjs` against a Vite server serving the baseline commit (they log to stdout). The isolation and inventory scripts depend on the exact baseline runtime source marker and intentionally intercept that source in the test browser; they do not alter repository files.

Regression run on the final worktree: `npm run check`, 286/286 Node tests with `ffprobe` on PATH, `npm run build`, and `git diff --check` all passed. Tests/build were run alongside a second mobile touch run; they were not run alongside the recorded profile runs.
