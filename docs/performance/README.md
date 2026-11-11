# Scene inventory and verification limits

These are **offline CPU scene counts**, not measured WebGL draw calls, frame rates, startup times, GPU memory or browser evidence. The audit uses a 1280 × 720 virtual camera at 58° FOV, hierarchy visibility and Three.js frustum tests. Texture loading is stubbed. Runtime sky, postprocessing, shadows and actual GPU costs are outside the measurement. No device pixel ratio was measured.

The live baseline is version 26, source `48c77377a1f514990b0ea6c0c12d30d149653adc`. The review build changes UI, activation, audio/simulation timing and adaptive quality, rather than adding geometry. Its scene inventory remains within the baseline costs. The earlier version 25 snapshot is retained to make the preceding NPC change inspectable as well.

| View | Live v26 meshes | Review meshes | Review triangles |
| --- | ---: | ---: | ---: |
| arrival | 3,212 | 3,212 | 2,235,589 |
| street | 2,202 | 2,202 | 1,784,081 |
| family-home | 631 | 631 | 698,804 |
| living-concert | 874 | 874 | 746,104 |
| cemetery | 932 | 932 | 865,006 |
| tomb | 167 | 167 | 456,004 |
| portal | 853 | 853 | 527,926 |
| afterlife-arrival | 720 | 720 | 402,796 |
| afterlife-concert | 461 | 461 | 182,174 |
| afterlife-shop | 803 | 803 | 470,432 |

Reproduce with `node tools/scene-audit.mjs [checkout-path]`. The v25 snapshot is commit `47b0a927e84772ccafa76ffe937357c01d0c723d`; v26 is commit `48c77377a1f514990b0ea6c0c12d30d149653adc`. JSON snapshots accompany this document.

The added resident articulation has a small geometry cost compared with v25; it is not described as a rendering speedup. The performance benefit of the review branch is cautiously recovering automatic quality after sustained healthy samples, with backing off after a failed recovery probe. This policy is tested with simulated frame samples, not measured GPU behavior.

A real PC playthrough remains blocked before the game page loads. Browser navigation failed with `Browser Use could not read requirements`. Native Chromium input failed with an unavailable AT-SPI provider and zero registry connections. The available desktop screenshot showed a blank browser start page, not the game. Console, network, actual startup/frame times, audible playback, smaller game viewports and GPU memory remain unverified.

No lint script is configured in package.json. TypeScript, focused tests, the full suite and the production build are the available automated release checks. The review branch must not replace production until the requested browser-verification condition has been met.
