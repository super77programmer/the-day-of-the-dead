# Crossing investigation

## Histories and integration

The investigation started on `arena/bc8261a7-the-day-of-the-dead` at `9c377d25527afc9bd2bdfb816508768aa7ad8fe1`. The published `release/chatgpt-afterlife` was fetched at `817580d9f6d02e32b6ce0e23b0b4c01ea51c1c05`; their merge base is `c5095fd20452e2cb47958f69f388596de0226566`. Neither branch was merged. The release's active-time crossing clock and its tests were ported, not cherry-picked, alongside the town changes from 9c377d2. The release's dynamic Afterlife menu count and Skip announcement were also incorporated; this branch already calculated remembrance progress using the 15-stop list. The release's documentation was not overwritten or claimed as new publication.

## Reproduction and evidence

Measured locally using headless Chromium 143.0.7499.0, Linux, ANGLE/SwiftShader, low quality, 640×480 desktop and 390×844 emulated mobile at DPR 1. This is an unusually slow **software renderer**, not a physical phone or a representative hardware GPU. The browser tests enter through the actual crossing button handler using a programmatic DOM click to bypass the preceding journey; arrival and return use the real UI handlers. The pause/resume test uses the `?qa` runtime API, and backgrounding uses a simulated `document.hidden` and `visibilitychange` rather than actual OS suspension. The independent control test uses the presentation panel, actual Escape key, native audio element and score controls. Browser autoplay was explicitly permitted for automation; no audible human assessment was made.

Before the fix, 45 seconds after the first observed crossing frame, the timeline was at **1.8 / 32 seconds** and had not arrived (`crossing-evidence/baseline-9c377d2.json`). The cause is the standalone cinematic following GSAP's lag-smoothed ticker: under extreme frame stalls elapsed animation time fails to reflect active wall time. The release's active monotonic clock advances on rendered frames by elapsed active time and excludes pauses and hidden intervals. At low frame rates it necessarily skips intermediate poses, but no longer stretches the crossing indefinitely. It does not make rendering faster.

After the fix, both unskipped crossings reached the terrace story and returned to the living realm, with no captured `pageerror`. The desktop elapsed time was ~50.4 s from the first sampled crossing frame to completion **plus return**, including 4 s paused and 4 s simulated hidden; emulated mobile was ~35.6 s including return. Preparation and scene compilation precede the first observed crossing frame and are not included in these durations. The desktop paused at 7.5 s and remained at 7.5 s for four seconds; simulated background held at 10.4 s for four seconds. Details and timing samples are in `crossing-evidence/measured-fixed.json`.

Independent `requestAnimationFrame` interval samples, not object counts, expose poor performance in this software environment: mobile p50 **633 ms**, p95 **1,800 ms**, p99 **3,150 ms**; desktop p95 **1,233 ms**, p99 **2,717 ms**. Desktop p50 (16.7 ms) is not a representative active-crossing frame time because the sample includes deliberately paused/background periods when the browser continues issuing rAF callbacks. Samples include prewarm and return; these are browser callback intervals, not GPU timing or per-frame renderer instrumentation. No general speedup or smoothness claim is warranted.

CDP `Runtime.getHeapUsage` measured JavaScript heap in the same sessions, not GPU, native allocations or total process memory. Desktop: ~207 MiB after load, ~177 MiB at crossing start, ~169 MiB at arrival, ~172 MiB after return. Emulated mobile: ~168, 184, 168 and 170 MiB respectively. GC makes these snapshots non-monotonic; they do not establish peak memory or absence of leaks.

The original standalone crossing soundtrack continued playing while the presentation panel paused the world. The panel now temporarily holds and resumes the same track only if it was already active and remains eligible. A desktop browser check held both cinematic position (3.0 s) and audio time (16.066 s) across four seconds, then both resumed. An already paused, replaced or stopped track is not restarted in the unit tests.

`crossing-evidence/controls-fixed.json` records desktop tests for standalone Skip and Escape, reduced-motion arrival, presentation pause, and score-controlled crossing using the actual bundled audio and media seeking. In the score test, song 1 was sought to the crossing section, song 2 was selected and sought to 5 s, then paused/resumed; the camera clock stayed at 20.4 s and the audio at 10.946 s across the pause. Skip preserved song 2's position. This is a partial, seek-assisted score test, **not** a complete uninterrupted music-led tour or proof of audible synchronization. Reduced motion begins in reading view by design; the test explicitly entered 3D, then verified direct arrival without a crossing animation.

## Reproduce

With dependencies installed and this branch served on port 5173, install a compatible Playwright Chromium separately, or supply an existing executable in `CHROMIUM_PATH`. Both scripts enable SwiftShader and autoplay for repeatability and write JSON/screenshots outside the repository by default. On the investigation host Chromium and its supporting libraries were installed temporarily under `/tmp`, not committed.

```sh
npx vite --host 0.0.0.0 --port 5173
# In a second shell, with Chromium libraries available:
APP_URL=http://127.0.0.1:5173/ CHROMIUM_PATH=/path/to/chromium node scripts/measure-crossing-browser.cjs
APP_URL=http://127.0.0.1:5173/ CHROMIUM_PATH=/path/to/chromium node scripts/verify-crossing-browser.cjs
npm run check
node --test tests/*.test.mjs  # film tests require ffprobe on PATH
npm run build
```

Remaining release checks: physical desktop and phone/GPU measurements; actual background/OS suspension, real touch controls and every Skip/Escape/reduced-motion combination on mobile; full unskipped music-led journey through automatic song transition and return; audible sync; peak JS/native/GPU memory and repeated-crossing leak profiling; screenshots/video and visual acceptance. The software-rendered results are too slow to claim a smooth experience. No merge or deployment was performed by this investigation.
