# Recovery and background playback integration

Source baseline: `cfdf5d4`. This pass changes control state and background playback integration; it adds no geometry, media or narration.

## Fixed behaviors

- A lantern retained after the crossing no longer means the player is still releasing it once free Afterlife control is active. Previously `isReleasing` stayed true because the lantern object still existed. This suppressed hotspot UI and checkpoint capture. Actual Living World lantern releases remain blocking.
- Entering the Afterlife cancels queued direct visits, pending camera travel and held movement. A delayed Living World placement can no longer run after the new destination is placed.
- The application visibility handler no longer destroys the native soundtrack on backgrounding. Its existing media owner pauses/resumes the same element, song and timestamp. The score-tour mode remains attached; a visitor's manual pause remains paused. Optional external music is still stopped in the background.
- Changing the system reduced-motion preference respects a saved motion-off choice when reduction is later turned off.

## Regression evidence

Tests execute the real release-state getter and checkpoint-capture controller without creating a WebGL context. A retained lantern now permits a nearby café checkpoint to save, while an active score tour still prevents capture. Another test executes the actual Afterlife-entry, stop-travel and direct-visit cancellation functions with a queued Living World placement and verifies that the final realm stays Afterlife.

The native-player test registers the actual application visibility handler alongside the media owner, testing both recordings at 47.25 seconds. Background/foreground preserves the same element, selected song, timestamp and active playback; manually paused playback stays paused. This exercises the integration missed by testing the native media owner alone.

Focused recovery/native-player/checkpoint tests: 12 passed. The final full run passed 222/222 tests, TypeScript, and the Vite production build (9.97 s). Whitespace checks are clean.

## Browser limitation

The new attempt could not bind the ambient in-app preview: `Tab not found in browser 1`. The exposed Chrome inventory contained no tabs. Creating a Chrome tab failed with `Browser Use could not read requirements`. Native fallback showed only Chromium's start page at a 1364 × 1024 desktop with a 1212 × 886 outer window; URL input failed because the AT-SPI provider (process 25606, window 29360131) was unavailable and the registry reported zero provider connections.

The user-visible in-app tab is therefore not established as controllable through the exposed Chrome tool. No game viewport, DPR, browser zoom, playthrough, audible playback, screenshot, console/network inspection or GPU frame timing was obtained. This remains a browser-tooling blocker, not a demonstrated application navigation failure. PR #5 stays draft; no merge, deployment or publication is authorized.
