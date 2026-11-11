# Minimal entry and soundcheck

The loading gate previously waited for all town textures and compiled both worlds, including hidden districts, before enabling entry. It now culls/prepares the initial view, compiles that view, and enables entry independently of distant texture completion. Texture completion requests a refresh. The separate web-font readiness gate is removed. This reduces blocking dependencies; actual startup time has not been measured in a working browser. Geometry construction remains synchronous, and first visits to other districts can require shader compilation.

The entrance uses four compact text choices: Tour, Challenges, Explore and Afterlife. Full mode descriptions remain in accessible names/tooltips. Question prompts are short, and question cards use a smaller footprint with scrolling, retained focus/Escape behavior and 44 px answer targets.

`/music.html` is a standalone soundcheck without 3D imports. It uses the same native soundtrack owner and local recordings: Quiéreme mucho first, La Bruja second. The visitor selects a track; native controls provide playback, seeking and volume. A single owner prevents overlapping recordings. Background pause/resume and blocked-autoplay recovery remain owned by the existing player. A same-tab return link avoids leaving a second soundtrack playing behind the world.

New readiness regressions prove that unresolved texture promises do not block entry and that shader errors still reach the existing fallback. The native-player regression suite covers song order, seeking, no overlap, autoplay rejection and background behavior. Visual layout, audible playback and actual loading times still need the owner's browser test.

Validation: 224/224 full tests, TypeScript and production build passed. The built soundcheck import graph contains no Three.js, world-runtime or GSAP chunks. The existing browser-tooling blocker prevents real-device visual, audible and startup-time verification.
