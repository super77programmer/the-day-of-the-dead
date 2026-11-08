# Minimal visit controls, editorial reader and original music

The persistent 3D interface now uses a single 52px dock with Tour, Explore and More. More contains the current place description, context actions, previous/next travel, tour speed, sound and the listening room. The old caption card, destination strip and stacked toolbars no longer cover the world. At a learning stop, a single compact level pill replaces the progress pill. Walking on small screens keeps Done and More beside the touch controls; Tour remains available after leaving walking mode and through Journey. The entrance offers the six-level journey and free exploration; Journey also starts the automatic tour.

Read uses an ivory editorial layout, an illustrated cover, marigold accents, a sticky horizontal chapter bar and reading progress. Cultural explanations, sources, regional variations, offering tabs, keyboard navigation and the shared learning trail remain available. A WebP of the existing original artwork is 259,866 bytes versus the 2.4 MB PNG. Both appearances reuse that single asset. GSAP handles the opening, chapter reveals and offering changes; reduced motion keeps the content still. Reading animation contexts are reverted on return to the world so triggers do not accumulate or animate the 3D scroll rail.

The listening room offers three original 16-bar instrumentals: Courtyard Waltz, Marigold Path and After the Candlelight. Samples load after a playback click and are reused across track changes. A visitor can listen explicitly while reading. Narration ducks the score; other details and hidden pages pause it. Traditional-song searches and a visitor-supplied YouTube playlist are separate external listening options. No particular “Mexico Day of the Dead” playlist was supplied or downloaded. External playback depends on YouTube availability. The earlier Godfather recording remains under More → Your previous recording.

See [instrument sources and composition notes](instrument-license.md) for CC0 sample credits. No additional plugin or runtime dependency was needed. Nothing was deployed or published.

## Verification

- `npm run check`, `npm test` (99 tests), and `npm run build`.
- `node scripts/verify-visual-refresh.mjs`: 11 reading and dock sizes from 320×568 to 1920×1080; three original scores with nonzero bounded audio; instrument request reuse; no external player before consent; keyboard offering tabs; More dismissal and focus; walking controls; reading transitions and actual GSAP trigger counts.
- `node scripts/verify-reading-trail.mjs`: all six discoveries without WebGL, shared saved progress, lazy 3D entry, deliberate WebGL failure and context-loss fallback.
- `node scripts/verify-learning-trail.mjs`: all six levels in the real 3D world, graph tracing, lantern finish, progress after reload, independent restart, quality settings and direct map navigation.

Browser checks use system Chromium with SwiftShader. Screenshots and JSON evidence are in ignored `artifacts/visual-refresh`, `artifacts/site-polish` and `artifacts/reading-trail`. Viewport and touch emulation do not establish physical hardware performance or subjective listening quality. A nonfatal Vite warning for the existing large lazy-loaded 3D runtime remains.

Latest verification completed successfully: 99 unit/geometry tests, TypeScript checking, the production build, the complete 3D and reading six-level journeys, the 11-size touch/pixel-budget matrix, and the visual/music workflow. The reader retained exactly 10 total ScrollTriggers across repeated animated entries (nine reading triggers plus the existing world trigger). All three scores produced bounded nonzero audio. The external playlist mount/stop/close test used a mocked provider response; availability of an actual third-party playlist is not claimed. No unhandled browser page errors were recorded.
