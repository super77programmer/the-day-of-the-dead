# Academic Tour Playroom CD pointer-hit fix

## Finding

`buildUpperHome()` assigns `userData.playroomAction` to the visible CD stand and PS5 objects. Those objects are added under `staticRoot`, but `createNeighborhood()` later batches static meshes by material and geometry, clears `staticRoot`, and replaces it with merged or instanced meshes. That bake preserves transforms and appearance, not the source objects' `userData` action tags. A check of the built neighborhood found no surviving `playroomAction` objects, so the runtime raycaster could not return `cd` or `ps5` for pointer clicks on the 3D props. The keyboard-accessible DOM chip and the CD modal's Enter activation are separate routes, which is why keyboard activation could still work.

`src/world/upper-home.ts` now adds two invisible raycast-only boxes to `upperDynamic`, outside the static bake. They reuse the runtime's existing `cd` and `ps5` action tags; invisible Three.js meshes remain raycastable but add no rendered geometry or draw calls. The Playroom's visible models remain in the existing static batches.

## Integrator handoff

No `src/main.ts` patch is required, and that file was not edited. Its current flow is already wired: a `cd` result opens the CD inspection modal, and the modal's Insert CD handler sends Academic Tour to `openAcademicRallyModal()` (while other modes use the separate PS5 game). Keep that routing if the integrator later changes the flow.

## Verification

`tests/playroom-interaction.test.mjs` builds the actual neighborhood with `createNeighborhood()`, confirms its static batches no longer carry the source action tags, and raycasts the complete scene from the authored Playroom arrival pose using the runtime's action-tag lookup. It also uses jsdom to click the source-defined CD-chip and Insert CD handlers through to the maths-rally route. `NODE_OPTIONS=--max-old-space-size=4096 npm run verify` passed (TypeScript, both world audits, all tests, and production build). The default Node heap limit caused an out-of-memory abort in the existing `tests/plaza-band.test.mjs`; the larger test-run heap resolved it without code changes. A browser-rendered reproduction was not available in this sandbox because Playwright's Chromium executable is missing.
