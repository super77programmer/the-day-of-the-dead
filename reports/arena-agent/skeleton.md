# Skeleton task report — role: skeleton

Branch: `arena/4ff2bc83-the-day-of-the-dead`

Task: procedural walking skeleton and Omar chemistry-stop hook

Binding sources read before implementation: `AHMAD_SAID.md` and `TOUR_BRIEF.md` from `arena-api/coord`, plus `R3D_CONTRACT.md` from `arena-api/r3d`.

## VERIFIED

- Added `src/characters/skeleton.mjs`: dependency-injected three.js module using primitive geometry only; no external models, images, textures, or runtime network requests.
- Skeleton parts include a low-poly skull and jaw, instanced ribs, spine/limbs, joint spheres, and a marigold held at the animated right hand. Supported modes are `idle`, `walk`, and `wave`.
- `createChemistryStop(THREE)` returns a mountable `THREE.Group` with a small 3D chemistry table and sample vessels. The stop metadata tags `Omar` as the guide. Call `stop.mount(scene)` (or `scene.add(stop)`) and `stop.update(seconds)` from the host tour loop. It constructs no scene geometry until called.
- Node geometry traversal measured the character at **1,311 triangles, 10 draw calls, and 15,506 geometry/instance-buffer bytes**. The full chemistry stop measured **1,515 triangles, 14 draw calls, and 20,674 geometry/instance-buffer bytes**. Both are below 2,000 triangles, 15 draw calls, and 300,000 bytes; the module uses zero textures. These are component-level counts, not a production renderer profile.
- Added `tests/skeleton.test.mjs` for pure animation math, the three animation modes, mount behavior, and character/scene geometry budgets. Existing tests were not edited, weakened, removed, or skipped.
- The task files were scanned for Arabic Unicode; none was found. No photos or real-person likenesses are used. No deployment or merge was performed.
- Final command `node --test tests/*.test.mjs` passed **35/35** tests. Exact final output:

```text
TAP version 13
# Subtest: piece 1: equation, domain, type and coefficient
ok 1 - piece 1: equation, domain, type and coefficient
  ---
  duration_ms: 2.147355
  type: 'test'
  ...
# Subtest: piece 2: equation, domain, type and coefficient
ok 2 - piece 2: equation, domain, type and coefficient
  ---
  duration_ms: 0.245865
  type: 'test'
  ...
# Subtest: piece 3: equation, domain, type and coefficient
ok 3 - piece 3: equation, domain, type and coefficient
  ---
  duration_ms: 0.240899
  type: 'test'
  ...
# Subtest: piece 4: equation, domain, type and coefficient
ok 4 - piece 4: equation, domain, type and coefficient
  ---
  duration_ms: 0.235098
  type: 'test'
  ...
# Subtest: piece 5: equation, domain, type and coefficient
ok 5 - piece 5: equation, domain, type and coefficient
  ---
  duration_ms: 0.187058
  type: 'test'
  ...
# Subtest: piece 6: equation, domain, type and coefficient
ok 6 - piece 6: equation, domain, type and coefficient
  ---
  duration_ms: 0.226992
  type: 'test'
  ...
# Subtest: endpoints and all five joins have the specified heights and are continuous
ok 7 - endpoints and all five joins have the specified heights and are continuous
  ---
  duration_ms: 0.15795
  type: 'test'
  ...
# Subtest: parabola vertices are maxima and vertex plus one point gives a = -0.5
ok 8 - parabola vertices are maxima and vertex plus one point gives a = -0.5
  ---
  duration_ms: 0.286676
  type: 'test'
  ...
# Subtest: grounded player height equals f at 200 evenly spaced samples
ok 9 - grounded player height equals f at 200 evenly spaced samples
  ---
  duration_ms: 2.076918
  type: 'test'
  ...
# Subtest: each boundary has exactly one lookup owner, including the finish
ok 10 - each boundary has exactly one lookup owner, including the finish
  ---
  duration_ms: 0.561228
  type: 'test'
  ...
# Subtest: marigolds float above every integer from 1 through 23
ok 11 - marigolds float above every integer from 1 through 23
  ---
  duration_ms: 0.285508
  type: 'test'
  ...
# Subtest: seeded obstacles are anchored to the curve and clear of joins and the altar
ok 12 - seeded obstacles are anchored to the curve and clear of joins and the altar
  ---
  duration_ms: 1.748123
  type: 'test'
  ...
# Subtest: jump arc peaks halfway through and lands back on f
ok 13 - jump arc peaks halfway through and lands back on f
  ---
  duration_ms: 0.88012
  type: 'test'
  ...
# Subtest: a jump next to a join lands before the next piece can be traversed airborne
ok 14 - a jump next to a join lands before the next piece can be traversed airborne
  ---
  duration_ms: 0.240738
  type: 'test'
  ...
# Subtest: pure collision checks distance, ground clearance and sliding under banners
ok 15 - pure collision checks distance, ground clearance and sliding under banners
  ---
  duration_ms: 0.125746
  type: 'test'
  ...
# Subtest: lives drain once per collision, then refill at the current piece without losing flowers
ok 16 - lives drain once per collision, then refill at the current piece without losing flowers
  ---
  duration_ms: 0.246958
  type: 'test'
  ...
# Subtest: runner advances automatically and trace follows the ground to the altar in 25 seconds
ok 17 - runner advances automatically and trace follows the ground to the altar in 25 seconds
  ---
  duration_ms: 7.810032
  type: 'test'
  ...
# Subtest: timed jumps and slides clear the full default course with every life and flower
ok 18 - timed jumps and slides clear the full default course with every life and flower
  ---
  duration_ms: 3.832653
  type: 'test'
  ...
# Subtest: held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0
ok 19 - held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0
  ---
  duration_ms: 2.277558
  type: 'test'
  ...
# Subtest: grounded hero stays exactly on f(x) and a jump returns exactly to f(x)
ok 20 - grounded hero stays exactly on f(x) and a jump returns exactly to f(x)
  ---
  duration_ms: 3.943181
  type: 'test'
  ...
# Subtest: jump buffering: a press up to about 110 ms before landing still jumps on landing
ok 21 - jump buffering: a press up to about 110 ms before landing still jumps on landing
  ---
  duration_ms: 0.733399
  type: 'test'
  ...
# Subtest: coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed
ok 22 - coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed
  ---
  duration_ms: 0.285382
  type: 'test'
  ...
# Subtest: every jump lands by the end of its piece and the join stays on f
ok 23 - every jump lands by the end of its piece and the join stays on f
  ---
  duration_ms: 2.040814
  type: 'test'
  ...
# Subtest: landing creates a short squash and emits jump and land events
ok 24 - landing creates a short squash and emits jump and land events
  ---
  duration_ms: 1.810804
  type: 'test'
  ...
# Subtest: piece info reports slope for lines and a for parabolas
ok 25 - piece info reports slope for lines and a for parabolas
  ---
  duration_ms: 0.462477
  type: 'test'
  ...
# Subtest: camera follow is smooth and converges on the target
ok 26 - camera follow is smooth and converges on the target
  ---
  duration_ms: 0.229756
  type: 'test'
  ...
# Subtest: slide lasts about 0.6 s and lowers the body under a banner
ok 27 - slide lasts about 0.6 s and lowers the body under a banner
  ---
  duration_ms: 1.183759
  type: 'test'
  ...
# Subtest: seeded course mixes banners and hurdles, deterministic, clear of joins and the altar
ok 28 - seeded course mixes banners and hurdles, deterministic, clear of joins and the altar
  ---
  duration_ms: 14.818057
  type: 'test'
  ...
# Subtest: a scripted player clears 300 seeded courses at every pace without a hit
ok 29 - a scripted player clears 300 seeded courses at every pace without a hit
  ---
  duration_ms: 893.908348
  type: 'test'
  ...
# Subtest: three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
ok 30 - three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
  ---
  duration_ms: 1.43175
  type: 'test'
  ...
# Subtest: animation math is deterministic, periodic, finite, and bounded
ok 31 - animation math is deterministic, periodic, finite, and bounded
  ---
  duration_ms: 1.726921
  type: 'test'
  ...
# Subtest: skeleton uses only primitive meshes and stays under its triangle, draw-call, and geometry budgets
ok 32 - skeleton uses only primitive meshes and stays under its triangle, draw-call, and geometry budgets
  ---
  duration_ms: 4.995062
  type: 'test'
  ...
# Subtest: idle, walking, and wave animation modes update the 3D character through the same API
ok 33 - idle, walking, and wave animation modes update the 3D character through the same API
  ---
  duration_ms: 1.862351
  type: 'test'
  ...
# Subtest: chemistry stop is a mountable 3D group tagged for Omar and stays within the same budgets
ok 34 - chemistry stop is a mountable 3D group tagged for Omar and stays within the same budgets
  ---
  duration_ms: 3.832537
  type: 'test'
  ...
# Subtest: invalid animation names fail fast rather than silently changing behavior
ok 35 - invalid animation names fail fast rather than silently changing behavior
  ---
  duration_ms: 1.809096
  type: 'test'
  ...
1..35
# tests 35
# suites 0
# pass 35
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1178.312522
```

## FAILED

- Final verification: none. An early authoring run exposed incorrect group-based draw-call counting and a test assertion that read `instanceMatrix.needsUpdate` rather than observing its version; both were corrected. The full final suite is green. The exact output above is from the final all-tests run.

## UNVERIFIED

- No browser/WebGL renderer or tour application is present in this checkout for an appearance check. Visual quality and animation presentation in the actual cemetery scene remain unverified.
- FPS on the target Windows/Opera hardware and the aggregate cemetery/home/whole-tour budgets remain unverified. The counts above are the module's static component estimates; they do not replace a real renderer counter or scene profile.
- The stop hook is tested as a Three.js group with a mount/update API, but it is not wired into the tour's stop controller on this branch. The integrator should instantiate it only when the stop opens, add it to the scene, and call `update(elapsedSeconds)`.

## Changes and pushes

- `reports/arena-agent/ACK.md` was committed and pushed first (`6b0cc43`).
- Implementation and tests: `src/characters/skeleton.mjs`, `tests/skeleton.test.mjs` (`c74f7b1`).
- This report: `reports/arena-agent/skeleton.md`.
- Work and pushes stayed on the Arena-assigned branch `arena/4ff2bc83-the-day-of-the-dead`; no different branch was created or pushed. The ACK was pushed within the requested first-push window; no merge or deploy was done.
