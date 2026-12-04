# Path of Remembrance — verification (round 2, polish)

## Verified

- Node v22.21.1: `node --test tests/pathmodel.test.mjs tests/runner.test.mjs` → 30 tests, 30 pass, 0 fail (output below).
  - The 18 original model tests are unchanged and pass: the six equations, domains, types, a = -0.5, join heights, vertices, lookup owners, and grounded height = f(x).
  - 12 new tests cover the new pure logic in `pathmodel.js` (`step`, `buildCourse`, `simulateJump`, `pieceInfo`, `followCamera`): held jump peak about 1.3 units, early release gives a lower and shorter jump, stronger gravity when falling, grounded offset exactly 0, jump buffer (110 ms), coyote time (90 ms) and no double jump, landing at offset 0 at every join for paces 3.5/4/4.5, landing squash and events, slide of about 0.6 s, fast drop when sliding in the air, banners that cannot be jumped, three hurdle types with hitboxes, one hit then 1.2 s invulnerable, piece restart that keeps marigolds, slope/a in the HUD data and smooth camera convergence.
  - Course rules checked for 300 seeds: deterministic per seed, at least 2 banners and 3 hurdles, consecutive obstacles at least 2.2 units apart, none within 0.3 units plus half its width of x = 4, 8, 12, 16, 20, and none in the last 1.5 units before the altar. A scripted player finished all 300 courses at all three paces with no hits and 23/23 marigolds. A player who does nothing gets hit.
- `node --check` on both scripts and `git diff --check` passed. No lint or typecheck command is configured.
- Chromium Headless Shell 1248 (Playwright from /tmp/opencode, GPU disabled) opened `index.html` over `file://` with no page errors or console errors while it ran the title screen, runner, jump, slide key, grid toggle, a full runner finish and a full recording run. The recording finish card read "All six pieces traced from (0, 0) to (24, 2) in 25.0 s."
- Each commit was pushed to `origin/arena-api/pathgame`, and `git ls-remote` matched the local HEAD after every push.

Screenshots (**software render only**, 1200 × 720, headless): [title](title.png) · [runner jump](runner-jump.png) · [runner finish](runner-finish.png) · [assignment grid](assignment-grid.png) · [recording mid-run](recording-mid.png) · [recording finish](recording-finish.png).

## Failed

- Headless captures: the slide screenshot did not land under a banner, because headless frame timing is irregular. It was dropped and not replaced.
- Early in development, two course-rule tests failed: a banner was too close to x = 20, and one seed had too few banners. The generator rules were tightened (banner join clearance 0.6, banner forced after two hurdles), and both tests now pass.
- The headless page drew about 18 animation frames per second in software rendering. This does not measure real hardware.

## Unverified

- 60 fps on an ordinary PC, real-time jump feel, audio output (WebAudio blips, M to mute) and real Opera/Chrome on Windows were not tested. No hardware-accelerated browser or speakers were used.
- Visual quality in a real desktop browser; the screenshots are software renders only.

## Notes

- The round-1 functions `advance`, `placeObstacles` and `obstacles` are kept unchanged so that their 18 tests still pass without changes, but the game now uses `step` and `buildCourse`. The rule of 2.2 units between obstacles cannot fit the round-1 test's at least 12 ground obstacles in 0–22.5 (that would need 24.2 units), so the new course is a separate generator with its own tests.

## Test output

Command: `/tmp/opencode/dde-node/bin/node --test tests/pathmodel.test.mjs tests/runner.test.mjs`

```text
ok 1 - piece 1: equation, domain, type and coefficient
ok 2 - piece 2: equation, domain, type and coefficient
ok 3 - piece 3: equation, domain, type and coefficient
ok 4 - piece 4: equation, domain, type and coefficient
ok 5 - piece 5: equation, domain, type and coefficient
ok 6 - piece 6: equation, domain, type and coefficient
ok 7 - endpoints and all five joins have the specified heights and are continuous
ok 8 - parabola vertices are maxima and vertex plus one point gives a = -0.5
ok 9 - grounded player height equals f at 200 evenly spaced samples
ok 10 - each boundary has exactly one lookup owner, including the finish
ok 11 - marigolds float above every integer from 1 through 23
ok 12 - seeded obstacles are anchored to the curve and clear of joins and the altar
ok 13 - jump arc peaks halfway through and lands back on f
ok 14 - a jump next to a join lands before the next piece can be traversed airborne
ok 15 - pure collision checks distance, ground clearance and sliding under banners
ok 16 - lives drain once per collision, then refill at the current piece without losing flowers
ok 17 - runner advances automatically and trace follows the ground to the altar in 25 seconds
ok 18 - timed jumps and slides clear the full default course with every life and flower
ok 19 - held jump peaks near 1.3 units, early release gives a shorter hop, both land at offset 0
ok 20 - grounded hero stays exactly on f(x) and a jump returns exactly to f(x)
ok 21 - jump buffering: a press up to about 110 ms before landing still jumps on landing
ok 22 - coyote time: about 90 ms after leaving the ground without jumping, a jump is still allowed
ok 23 - every jump lands by the end of its piece and the join stays on f
ok 24 - landing creates a short squash and emits jump and land events
ok 25 - piece info reports slope for lines and a for parabolas
ok 26 - camera follow is smooth and converges on the target
ok 27 - slide lasts about 0.6 s and lowers the body under a banner
ok 28 - seeded course mixes banners and hurdles, deterministic, clear of joins and the altar
ok 29 - a scripted player clears 300 seeded courses at every pace without a hit
ok 30 - three hurdle types with clear hitboxes; a hit costs one candle and blinks invulnerable
# tests 30
# pass 30
# fail 0
```

# Round 3 — in-world 3D maths HUD (this branch)

Scope on `arena/6b68737b-the-day-of-the-dead`: `src/mathshud.js` + `tests/mathshud.test.mjs` only. Full VERIFIED / FAILED / UNVERIFIED report with exact test output: [../arena-agent/hud.md](../arena-agent/hud.md).

- `node --test tests/mathshud.test.mjs` → 21 tests, 21 pass, 0 fail.
- `node --test tests/*.test.mjs` → 51 tests, 51 pass, 0 fail (the 30 round-2 tests above are unchanged and still pass).
- The HUD is a pure state machine plus a lazy THREE builder: six `PlaneGeometry`/`CanvasTexture` panels (`MathsHud3D`) and a `THREE.Line` minimap (`MathsHudMinimap`) in the scene — no DOM overlay screens, English only, 0 Arabic offenders repo-wide with the binding `hasArabic` detector.
- Level timers are the binding targets 48/56/56/64/72/80 s (all inside 40 s–1:30); equations/domains/a come straight from `pathmodel.js`.
- Tour hook: listen-then-Continue unlocks on narration end or after 12 s and never auto-advances; assist after 3 fails or 4 minutes; `returnToTour` returns cleanly from any state.
- HUD cost estimate 9 draws / 320 tris / ≈6.94 MiB textures, under every cap; no budget, contract or existing test was changed.
- Unverified: real browser/GPU rendering (none available in this environment) and end-to-end wiring into `src/scene.js` — that module lives on other branches.
