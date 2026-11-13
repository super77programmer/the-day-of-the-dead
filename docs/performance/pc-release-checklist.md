# PC release gate — pending

PR #5 must remain draft. Do not merge, deploy or publish without the owner's explicit authorization. A complete successful PC playthrough with evidence attached to the PR is also required. Automated checks and offline scene inventories cannot satisfy this gate.

## Current browser attempt

On 2026-11-11, direct navigation to the PR preview failed with `Browser Use could not read requirements`. The supported native fallback displayed Chromium's start page. The private-window shortcut did not visibly open a private window. Native URL input then failed: `AT-SPI provider with process ID 17519 is unavailable for X11 window 29360132; registry reported 0 provider connections`. The game never loaded.

Observed desktop: Linux, Chromium, 1364 × 1024 desktop, 1212 × 886 outer browser window. Actual game viewport, browser zoom, DPR, browser version and renderer/GPU identity remain unverified. These dimensions are not a completed laptop-size test. No game screenshots, audible playback, Console/Network results, frame rate, GPU time or memory measurements are claimed.

## Evidence to capture when browser control works

Use a fresh private Chrome or Edge window at 100% zoom. Record exact commit, preview URL, OS, browser version, CPU/GPU, viewport, DPR, rendering resolution, manual/automatic quality and whether hardware acceleration is active. Use both a desktop viewport and a smaller laptop window; include phone landscape for touch layout. Keep an uninstrumented pass for perceived comfort, then use DevTools for measurements.

For every row below, attach location, steps, expected/actual result, screenshot or recording, and any fix/regression check. All rows are currently **BLOCKED — game page not reached**.

| Test | Required evidence |
| --- | --- |
| Fresh entry | Choose each of four entrance options once; capture initial loading and first camera movement. |
| Arrival stress | Walk and rotate quickly; inspect stutter, pop-in, flashing surfaces, delayed textures, automatic degradation and recovery. |
| Complete route | Living World streets, stairs, upstairs study, home interiors, cemetery, tomb, portal, every Afterlife district and return. |
| Music | Both complete local recordings in order; pause/resume/seek, background/foreground, restart, audio refusal and visible Play recovery. No overlap, restart or timing drift. |
| Five shopkeepers | Luz, Elena, Marisol, Inés and Mateo: test outside, wrong floor, through wall, beside counter and in front. No invalid conversations or greetings. |
| Residents/parade | Several minutes among walkers and parade: body clearance, feet, turns, repeated greetings, synchronized motion, wall reactions and transitions. |
| Portal interruptions | Cancel/pause/leave guided movement at approach, ascent, aperture, bridge and landing; recover safe control and a useful view. Repeat return crossings. |
| Quality | Each manual tier, then automatic at Arrival and demanding views. Record tier timeline; no repeated visible oscillation. |
| Accessibility/UI | Keyboard/mouse, touch, reduced motion, focus/Escape, stuck recovery and saved settings; no obscured controls/content at laptop size and phone landscape. |
| Persistence | Complete activities, discover places, reload and restore. Verify safe named checkpoint, no restored portal/camera animation or unsolicited audio. |
| Console/network | Preserve logs for a full journey; zero console errors and zero failed required assets. Optional external tools listed separately. |
| Repeat/memory | Capture heap and renderer resource counts before crossing, after return and after repeated cycles. Check stabilization; distinguish delayed GC from retained growth. |

## Measurement rules and release targets

- Mostly 50–60 FPS on desktop; no sustained section below 30 FPS. Record frame-time distribution and the duration/location of slow sections, not just a single FPS value.
- Record browser Performance traces for CPU/main-thread time. GPU frame time and GPU memory are **unavailable** if the browser/device does not expose them; never infer them from JS submission time or mesh/texture counts.
- Inspect the world host's `data-fps`, `data-draw-calls`, `data-triangles`, `data-adaptive-tier`, `data-render-profile`, `data-pixel-ratio`, `data-frame-limit`, `data-geometry-ms` and `data-ready-ms` where available. FPS is a short rendered-frame average, not a GPU timer.
- Frame draw/triangle counters now encompass all renderer calls in the composed frame, including postprocessing and any rendered shadow passes. Previously bloom could leave only the final pass in the counters. Do not compare old and new browser counters as an optimization result.
- Offline CPU inventory: Arrival 3,050 meshes / 2,235,589 triangles after rigid-prop batching; initial PR baseline 3,212 / 2,235,589. This is a regression reference, not proof that Arrival meets the FPS target.
- If Arrival misses the target, use the contributor breakdown and actual trace to prioritize submissions. Retain district bounds and joint pivots; validate any staged-interior/culling change from both doorway sides and through windows before accepting it.

## Additional creative scope

The [additional direction](../additional-creative-direction.md) is preserved verbatim. Existing remembrance lights, explorable districts, character roles and native media synchronization provide foundations. Named checkpoint restoration is now implemented with offline regressions (see arrival-deferral-and-restoration.md); its real-browser UX remains pending. The full action-dependent NPC memory/cooldown design is not certified complete. Track and verify those behaviors explicitly rather than treating a dialogue card or stored preference as equivalent coverage.

## Automated evidence for the current pass

`npm run verify` passed: TypeScript, 213 tests (0 failures), and Vite production build (7.40 s). The focused counters/interior/culling run passed 13 tests. Both audit scripts pass Node syntax checks; `git diff --check` is clean. Test fixtures emitted existing texture-serialization warnings; this is not a browser-console result. No runtime audio assets were modified.

## Recovery follow-up

See [recovery integration](recovery-integration.md) for the newest browser retry and application-level fixes discovered while browser testing was blocked. The ambient in-app preview could not be bound by the exposed Chrome tool; fresh Chrome navigation and native input also failed. No PC release row is marked passed. The final automated run passed 222 tests, TypeScript and the production build.
