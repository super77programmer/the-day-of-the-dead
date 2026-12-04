# World Polisher verification: dusk cart grounding

Branch: `arena-api/polisher`. Baseline: `5a9d8fe`. Node: `v22.21.1`.

## VERIFIED

- `node --test tests/world-polisher.test.mjs`: 4 passed, 0 failed after the fix. Existing assertions and tolerances were retained. The added test raycasts the built Lantern Quarter paving at both wheels and the crate on each cart. All four wheels and both crate bases contact the paving at `y = 0.020 m` within `0.001 m`. The wheels have equal vertical and fore-aft diameters of `0.160 m` and are `0.045 m` thick. Both bread tray bases meet their pan tops. Steam kept its original offset relative to the carts. The isolated carts still use 23 placements in five batches.
- `node node_modules/typescript/bin/tsc --noEmit` and `git -c core.whitespace=cr-at-eol diff --check` passed. The project has no lint script.
- Playwright launched headless Chromium with ANGLE/SwiftShader (software render only). The built Lantern Quarter submitted a dusk frame (`nightMix = 0`) from the first cart viewpoint. No image was captured, so this does not verify appearance.

## FAILED

- **Baseline, fixed:** `market carts meet the street and keep props in the existing instanced batches` failed with `ERR_ASSERTION`: `0.004999995231628418 is not within 0.001 of 0` (`tests/world-polisher.test.mjs:55` at the baseline).
- **Baseline, fixed:** Both carts used zero as the ground reference instead of the court slab top (`y = 0.020 m`). The tires were scaled on the wrong axes after rotation: their lowest points were at `y = 0.071 m` (51 mm above paving), while the feet reached `y = 0.005 m` (15 mm into paving). Both crate bases were 20 mm into paving. The wheels had no connection to the cart frame; the deck-to-chest, lid-to-warmer, and warmer-to-pan-stand gaps were 10 mm, 7.5 mm, and 50 mm respectively. The fixes are confined to the cart geometry and its placement against the existing slab.
- **Verification attempt:** The full-quarter screenshot command timed out after `95000 ms`; the reduced-quarter render timed out after `100000 ms`; the isolated cart retry exited with `page.evaluate: Target crashed`.
- **Verification attempt:** `node tools/scene-budget-audit.mjs` timed out after `120000 ms` without output; no budget failure or pass was established.

## UNVERIFIED

- Visual wheel, crate, tray, and steam alignment at dusk, the dusk-to-night transition in the full app, pedestrian clearance in motion, and hardware rendering. No completed screenshot or real-browser result is claimed.
- Full test suite, production build, and school-PC performance budget were not run for this focused check.
