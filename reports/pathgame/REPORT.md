# Path of Remembrance — verification

## Verified

- Node v22.21.1: all 18 model tests passed. The equations, shared heights, vertices, coefficients, lookup boundaries, and player heights were checked independently. The tests also cover the 23 marigolds, seeded placement, jump peak and landing, collision and candle lives, the complete runner, and trace timing.
- `node --check pathmodel.js`, `node --check game.js`, and `git diff --check` passed. No separate lint or typecheck command is configured.
- Chromium Headless Shell (build 1248) loaded `index.html` directly over `file://`, with GPU acceleration disabled. Keyboard replay checked pace selection, jumping, sliding, a complete runner finish, trace, grid toggling, and restart. The runner finished at the altar with `23 / 23` and all three candles. Trace reached `24.00 / 24` after 25 simulated seconds. No page exceptions or failed page loads were reported.
- In the 1200 × 720 software screenshots, the runner was visibly above a skull mid-jump, with marigolds and papel picado on the course. During piece 3 the HUD showed `y = -0.25x + 4`, and the gold trail stopped at the hero. The assignment screenshot showed numbered axes to 28 and 35 and a teal player dot near the bottom, where the functions lie. The finish screens showed the hero at the candle-lit altar.
- The model (`161de96`) and game (`dff284a`) milestones were pushed to `origin/arena-api/pathgame`; `git ls-remote` matched their respective local heads after each push.

Software captures: [title](title.png) · [runner jump](runner.png) · [runner finish](runner-finish.png) · [trace piece 3](trace-piece-3.png) · [full assignment grid](assignment-grid.png) · [trace finish](trace-finish.png).

## Failed

- The first software capture showed the title touching the progress meter. The meter was moved and the screenshots were recaptured; the final captures show separation. No outstanding test failures.

## Unverified

- Visuals are unverified in a real desktop browser; the captures are software renders only. The checks used a stepped frame clock, so 60 fps on an ordinary PC, real-time play feel, and hardware-accelerated rendering were not measured.

## Test output

Command: `/tmp/opencode/dde-node/bin/node --test tests/pathmodel.test.mjs`

```text
TAP version 13
# Subtest: piece 1: equation, domain, type and coefficient
ok 1 - piece 1: equation, domain, type and coefficient
  ---
  duration_ms: 24.419742
  type: 'test'
  ...
# Subtest: piece 2: equation, domain, type and coefficient
ok 2 - piece 2: equation, domain, type and coefficient
  ---
  duration_ms: 0.684279
  type: 'test'
  ...
# Subtest: piece 3: equation, domain, type and coefficient
ok 3 - piece 3: equation, domain, type and coefficient
  ---
  duration_ms: 0.65544
  type: 'test'
  ...
# Subtest: piece 4: equation, domain, type and coefficient
ok 4 - piece 4: equation, domain, type and coefficient
  ---
  duration_ms: 9.783671
  type: 'test'
  ...
# Subtest: piece 5: equation, domain, type and coefficient
ok 5 - piece 5: equation, domain, type and coefficient
  ---
  duration_ms: 0.617902
  type: 'test'
  ...
# Subtest: piece 6: equation, domain, type and coefficient
ok 6 - piece 6: equation, domain, type and coefficient
  ---
  duration_ms: 7.08571
  type: 'test'
  ...
# Subtest: endpoints and all five joins have the specified heights and are continuous
ok 7 - endpoints and all five joins have the specified heights and are continuous
  ---
  duration_ms: 0.569085
  type: 'test'
  ...
# Subtest: parabola vertices are maxima and vertex plus one point gives a = -0.5
ok 8 - parabola vertices are maxima and vertex plus one point gives a = -0.5
  ---
  duration_ms: 0.79374
  type: 'test'
  ...
# Subtest: grounded player height equals f at 200 evenly spaced samples
ok 9 - grounded player height equals f at 200 evenly spaced samples
  ---
  duration_ms: 10.03066
  type: 'test'
  ...
# Subtest: each boundary has exactly one lookup owner, including the finish
ok 10 - each boundary has exactly one lookup owner, including the finish
  ---
  duration_ms: 4.596578
  type: 'test'
  ...
# Subtest: marigolds float above every integer from 1 through 23
ok 11 - marigolds float above every integer from 1 through 23
  ---
  duration_ms: 0.836317
  type: 'test'
  ...
# Subtest: seeded obstacles are anchored to the curve and clear of joins and the altar
ok 12 - seeded obstacles are anchored to the curve and clear of joins and the altar
  ---
  duration_ms: 7.111306
  type: 'test'
  ...
# Subtest: jump arc peaks halfway through and lands back on f
ok 13 - jump arc peaks halfway through and lands back on f
  ---
  duration_ms: 7.388669
  type: 'test'
  ...
# Subtest: a jump next to a join lands before the next piece can be traversed airborne
ok 14 - a jump next to a join lands before the next piece can be traversed airborne
  ---
  duration_ms: 0.821537
  type: 'test'
  ...
# Subtest: pure collision checks distance, ground clearance and sliding under banners
ok 15 - pure collision checks distance, ground clearance and sliding under banners
  ---
  duration_ms: 0.415955
  type: 'test'
  ...
# Subtest: lives drain once per collision, then refill at the current piece without losing flowers
ok 16 - lives drain once per collision, then refill at the current piece without losing flowers
  ---
  duration_ms: 0.556141
  type: 'test'
  ...
# Subtest: runner advances automatically and trace follows the ground to the altar in 25 seconds
ok 17 - runner advances automatically and trace follows the ground to the altar in 25 seconds
  ---
  duration_ms: 43.824627
  type: 'test'
  ...
# Subtest: timed jumps and slides clear the full default course with every life and flower
ok 18 - timed jumps and slides clear the full default course with every life and flower
  ---
  duration_ms: 30.220337
  type: 'test'
  ...
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 494.2149
```
