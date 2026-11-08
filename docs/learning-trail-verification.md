For the current ordered levels, world markers and device policies, see [levels and device optimization](levels-and-device-optimization.md).

# Learning trail and exploration polish

Choose **Begin the six levels** at the entrance or from Journey. Six discoveries connect the open home, procession, paper-flower workshop, kitchen, cemetery and final memorial. Visit a place, then open the notebook to answer its question. The procession includes an interactive mathematical route: three lines and three parabolas with equations, domains and matching endpoints. This classroom model is explicitly separate from the measured 3D camera route. It does not alter the town’s geometry or block free exploration, narration or the lantern ending.

Progress is saved locally when browser storage is available. Restarting the trail clears only learning progress, not the remembrance dedication. Reduced motion traces each piece immediately. No account, external API or new runtime dependency is required. Cultural/science sources accompany relevant discoveries; there is no time penalty for an incorrect answer.

Destination dots now visit a place directly; arrows still walk the route. Tour controls remain reachable at the entrance. Touch exploration supports simultaneous walking and turning, shifted WASD keys work, and mobile controls account for safe-area insets. Lighter quality caps pixel density at 0.75 and disables shadows; switching back refreshes cached shadows.

## Validation

`npm run check`, `npm test` (89 tests, no skips) and `npm run build` passed during implementation. The existing nonfatal Vite chunk-size warning remains. The browser regression completed all six discoveries, wrong-answer retry, mandatory graph tracing, saved progress across reload, independent reset, lighter/balanced quality switching, destination navigation, exploration, and the no-3D reading fallback. Mobile controls were checked for overlap at 390×844; desktop and short landscape screenshots were inspected. No JavaScript page errors were recorded.

Run `node scripts/verify-learning-trail.mjs` with the development server running for the repeatable browser workflow. It uses system Chromium when present or Playwright’s installed Chromium; override with `CHROMIUM_PATH`, and use `APP_URL` for a different server. Screenshots and results go to ignored `artifacts/site-polish/`. These software-rendered/mobile-emulation checks do not establish physical-phone performance or subjective audio quality. No deployment or environment publication was performed.

The exhaustive startup route-collision audit runs only with the `auditRoute` query parameter. Inspect `#world`’s `data-route-clear`, `data-route-collisions` and `data-route-check-ms` diagnostics after initialization. Normal visits report `not-run`, rather than paying for the developer audit or claiming an unchecked result. Geometry regression tests continue to run in `npm test`.

Additional normal-motion checks passed after the navigation timing fix: the exhaustive opt-in collision audit found no collisions, the latest of two rapid destination requests won, an animated graph piece completed, and an interrupted piece did not grant progress. Run `node scripts/verify-travel-transitions.mjs` against the running development server to repeat these checks. Direct visits use a short CSS fade with an independently scheduled destination change, avoiding dependence on GSAP lag smoothing during slow rendering.

## Reading mode and deferred 3D startup

The same six discoveries can now be completed without WebGL. The reading guide includes a learning-trail entry; each stop offers an authored scene, an acknowledgement before its question, an optional clue, the same mathematical trace, and source links. Reading and 3D exploration share the same local progress. A clearer next-discovery card, entrance labels and notebook indicator help visitors resume rather than restart.

Opening `#read`, using the `no3d` query parameter, or preferring reduced motion opens the reading view without importing or constructing the 3D renderer. Choosing the 3D entry or a scene link initializes the town once. If the reader opens the notebook while that initialization is pending, the notebook stays open and the app does not switch views underneath it. The existing 3D journey remains available on demand when supported.

`node scripts/verify-reading-trail.mjs` checks all six discoveries without WebGL, clue feedback, graph tracing, a 320px layout, progress after reload, renderer request counts, a single deferred initialization, cancellation of pending entry, shared progress, scene links and a deliberately unavailable WebGL context. The development server must be running. The checked reading workflow made no 3D-runtime requests until the explicit 3D entry; the eventual runtime was requested once. Expected errors from the deliberately blocked WebGL context were handled by the reading fallback, with no unhandled page errors.

The original 3D six-discovery browser workflow was replayed successfully after the deferred-start change, including saved progress, destination navigation, quality switching and mobile layouts. Notebook scene changes now reset the drawer scroll and place keyboard focus on the scene heading; successful answers retain focus on their explanation. Disabled/unavailable 3D entries are labelled consistently, including after a context-loss event. The extended reading browser workflow verified those focus and failure states with no unhandled page errors. Type checking, the production build and all 89 existing tests passed. Physical-device performance remains unverified; nothing was deployed or published.
