# Tester report: fix1 built-site load harness

**Every screenshot and timing in this report comes from a SOFTWARE RENDER** (headless Chromium using ANGLE on SwiftShader, CPU only, no GPU).

## Setup
- Branch: `arena-api/lane-e`, in the `~/we` worktree. It was reset to `origin/arena-api/fix1` @ `9017fff3d845`, and then my lane's two earlier tester-only commits were cherry-picked back on top (`tests/tour24-harness.test.mjs`, `reports/tester/tour24.md`). I did not change any game code (`git diff origin/arena-api/fix1 -- src` is empty). The old lane-e head is kept as the local tag `tester/lane-e-pre-fix1` (`86ec622`).
- Build: `vite build` of fix1 → `dist/`, which is gitignored and not committed. Served with `vite preview` on 127.0.0.1. All requests to other hosts were aborted.
- Browser: chromium-headless-shell 156.0.8078.4 (Playwright 1.64.1). WebGL renderer reported: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`. The site's `#world[data-graphics-backend]` was `software` on every page.
- Harness: `reports/tester/fix1-harness.mjs`. Each location loads in a fresh browser context from `/?qa=1&room=<id>`, the site's own production QA route in `src/qa-screenshot.mjs`. The harness waits until `window.__qaReady===true`, or stops on `__qaError`.
- Viewport: 800×450, DPR 1.
- Results: `reports/tester/fix1/results.json` plus one JPEG per location. Each JPEG is the WebGL canvas frame captured by the site QA hook.

Timing columns:
- **load**: from navigation start to the `load` event.
- **DCL**: `domContentLoadedEventEnd` from Navigation Timing.
- **ready**: from navigation start until the QA hook reported the checkpoint was rendered and its checks passed. This number is dominated by CPU (SwiftShader) rendering. It is not a real-hardware load time.

Location mapping: entrance = `threshold` (stop 1). The three rooms are the first three interior stops: `home`, `music-salon` and `hearth-parlor`. Opera = `opera` (Grand Opera, afterlife realm, `concert`). Tombs = `tombs` (stop "Tomb 4 & side altars").

## Verified (software render, this machine, single run each)
| Location | room | load ms | DCL ms | ready ms | console errors | page errors | HTTP ≥400 | QA frame check | screenshot |
|---|---|---|---|---|---|---|---|---|---|
| entrance | threshold | 1795 | 1533 | 128733 | 0 | 0 | 0 | passed | fix1/entrance.jpg |
| street | street | 1264 | 1096 | 105450 | 0 | 0 | 0 | passed | fix1/street.jpg |
| room 1 | home | 1598 | 1286 | 162135 | 0 | 0 | 0 | passed | fix1/room-home.jpg |
| room 2 | music-salon | 2388 | 2190 | 120621 | 0 | 0 | 0 | passed (2nd attempt; see Failed) | fix1/room-music-salon.jpg |
| room 3 | hearth-parlor | 3609 | 2792 | 162001 | 0 | 0 | 0 | passed | fix1/room-hearth-parlor.jpg |
| opera | opera | 2125 | 1857 | 108598 | 0 | 0 | 0 | passed | fix1/opera.jpg |
| tombs | tombs | 2106 | 1898 | 119229 | 0 | 0 | 0 | passed | fix1/tombs.jpg |

- "QA frame check passed" means the site's `inspectProductionFrame` passed. It checks that the correct realm/chapter is mounted, the factory root has visible geometry, lighting is ready, the camera is within 0.12 m of the authored pose (living stops only), draw calls and triangles are above zero, and no single flat colour fills the frame.
- I opened all 7 screenshots and checked them by eye. Each one shows the expected scene: skull gate, flower street, home altar, piano salon, hearth parlor, opera auditorium, tomb altar.

## Failed
- **music-salon, attempt 1:** the renderer tab crashed (`page.waitForFunction: Target crashed`, `Page crashed`) before the QA hook was ready. The load event had fired at 3839 ms, and there was no screenshot. The record is in commit `36582a1`'s `results.json`.
- The retry passed (table above) on the same build, with no code change. I don't know the cause. It could be memory pressure from SwiftShader while other lanes were using the same machine, or something in the page. With n=1 retry I can't say whether this is flaky on real hardware.

## Unverified / not provable here
- **Real-GPU frame rate cannot be proven in this sandbox.** There is no GPU, so everything renders in software. I did not measure FPS, and none of these timings should be read as performance on a real device.
- The ready times are not real-user load times. They include CPU rasterisation of roughly 0.6–1.9 M triangles per frame.
- Console **warnings** were counted (9–13 per page) but not read or classified.
- Each location ran once (plus one retry for music-salon). I have no repeat-run variance, so I make no claims about stability or percentages.
- Covered only: the default camera, 800×450, the `adaptive` quality preset, and the QA deep-link route. Getting to these locations by normal user navigation (chooser → tour buttons) was not exercised.
- Only 3 of the interior rooms were tested. The other living-world interiors and the other afterlife districts were not loaded.
- The `commit` field in `results.json` is whichever lane-e commit was HEAD on the last run. The game code was fix1 `9017fff` for every run (see `gameCodeFrom`).

## Re-run
```
PATH=/tmp/opencode/dde-node/bin:$PATH node node_modules/vite/bin/vite.js build
PATH=/tmp/opencode/dde-node/bin:$PATH PLAYWRIGHT_BROWSERS_PATH=/tmp/opencode/dde-playwright \
  node reports/tester/fix1-harness.mjs [entrance street room-home room-music-salon room-hearth-parlor opera tombs]
```
