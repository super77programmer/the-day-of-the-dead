

## Polish-round addendum (constrained automatic profile)

The current session branch is fixed by the workspace as `arena/361c1524-the-day-of-the-dead` at `b19601b`. The requested `arena/polish-perf` branch could not be created or checked out here; `arena/reorg-three-modes` was fetched read-only as `8cfa7f2` for comparison. Its render policy already includes a more aggressive automatic detail/tier strategy, so this focused patch changes only the constrained automatic profile on the current branch. It does **not** claim to be based on that integration head; merge only after applying/rebasing the lane diff onto the intended integration branch.

Changed constrained automatic rendering (`src/render-policy.mjs`):

- Coarse-pointer or limited devices (`deviceMemory <= 4`, `hardwareConcurrency <= 4`, or Save-Data) now cap automatic rendering at 800,000 physical pixels (previously 900,000), use detail factor 0.68 (previously 0.75), disable the shadow pass, and keep the 30 FPS admission target. Desktop auto remains unchanged at 1.2M pixels, detail 1.0, shadows enabled, and 60 FPS. Balanced/High manual profiles are unchanged. This retains full geometry and the full-detail manual setting; at constrained auto, non-emissive small props are culled sooner and resident models use their existing rest-pose proxy sooner. No texture dimensions, authored exhibits, or collision/altar bounds were changed.
- Extended `tools/scene-audit.mjs` with `--width=`, `--height=`, and `--detail=` options so the virtual camera and live culling detail can be checked at the requested desktop formats. This remains a CPU-side inventory, not renderer draw calls or GPU timing.

Computed policy at DPR 2 (the layout aspect is 16:9 in both cases):

| Viewport | Profile | Ratio | Pixel budget | Detail | Shadows | FPS cap |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| 1366×768 | constrained auto | 0.873 | 800,000 | 0.68 | off | 30 |
| 1920×1080 | constrained auto | 0.621 | 800,000 | 0.68 | off | 30 |
| 1366×768 | desktop auto | 1.070 | 1,200,000 | 1.00 | on | 60 |
| 1920×1080 | desktop auto | 0.761 | 1,200,000 | 1.00 | on | 60 |

CPU scene inventory (source world, ten named camera views, `--width=1366 --height=768`, full detail 1.0 → constrained detail 0.68):

| View | Submissions before → after | Triangles before → after |
| --- | ---: | ---: |
| Arrival | 782 → 729 | 1,530,786 → 1,476,178 |
| Street | 1,265 → 1,131 | 1,914,538 → 1,867,478 |
| Family home | 559 → 559 | 791,294 → 791,294 |
| Living concert | 814 → 810 | 820,502 → 789,146 |
| Cemetery | 1,504 → 1,071 | 1,643,024 → 1,628,792 |
| Tomb | 192 → 192 | 559,272 → 559,272 |
| Portal | 484 → 484 | 1,443,405 → 1,443,405 |
| Afterlife arrival | 476 → 455 | 1,271,869 → 1,269,745 |
| Afterlife concert | 110 → 110 | 531,979 → 531,979 |
| Afterlife shop | 439 → 303 | 1,220,973 → 1,206,105 |

At this set of poses, the summed inventory across ten independent views goes from 6,625 to 5,844 submissions and 11,727,642 to 11,563,394 triangles. This is a reduction in a **sum of fixed-view CPU inventory samples**, not a single-frame/world budget or measured FPS. Street triangles remain 1.87M and the original 2.88M capture is still not located. 1920×1080 has the same aspect ratio and virtual framing, so expected inventory counts are identical; only the computed raster pixel ratio changes. No image-based visual QA was available.

Build output comparison against the earlier build in this same checkout: runtime chunk 465.18 KB / 169.42 KB gzip → 465.19 KB / 169.41 KB gzip; Three.js 543.90 KB / 139.80 KB gzip unchanged; Afterlife chunk 177.50 KB / 65.98 KB gzip unchanged. This policy/CLI patch does not claim bundle or startup improvement.

Validation after this addendum: `npm test` **407/407 passed**; `npm run check` passed; `npm run build` passed; `npm run audit:world` passed (all Afterlife destinations reachable, zero clipping/floating/degenerate geometry reported); `tests/render-policy.test.mjs` passed 7/7. Commands `node tools/scene-audit.mjs --width=1366 --height=768 --detail=1`, `--detail=0.68`, and `node tools/scene-audit.mjs --width=1920 --height=1080 --detail=0.68` reproduced the inventory. No visual browser check, device frame-time, or actual draw-call measurement was made.

Names/public credits and the honest student-group-video placeholder were not edited. This patch does not change world collision or altar geometry.
