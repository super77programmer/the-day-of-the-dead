# Arrival deferral and safe visit restoration

Baseline: `e966c81`. Same offline 1280 × 720 camera, 58° FOV, poses, frustum tests, stubbed textures and inventory tool. Counts below are CPU scene inventories; no FPS, GPU time or appearance claim is made.

| View | Meshes before → after | Triangles before → after |
| --- | ---: | ---: |
| arrival | 3,050 → 1,280 | 2,235,589 → 1,506,671 |
| street | 2,045 → 2,045 | 1,784,101 → 1,784,101 |
| family-home | 631 → 631 | 698,804 → 698,804 |
| living-concert | 772 → 772 | 746,104 → 746,104 |
| cemetery | 932 → 932 | 865,006 → 865,006 |
| tomb | 167 → 167 | 456,004 → 456,004 |
| portal | 853 → 853 | 527,926 → 527,926 |
| afterlife-arrival | 720 → 720 | 402,796 → 402,796 |
| afterlife-concert | 461 → 461 | 182,174 → 182,174 |
| afterlife-shop | 803 → 803 | 470,432 → 470,432 |

Arrival submissions decrease **58.0%**, exceeding the requested further 15%. All other sampled inventories are unchanged. Geometry is neither removed nor simplified.

## Ranked Arrival sources

| Source / district | Before | After |
| --- | ---: | ---: |
| neighborhood.ts — plaza performers/parade | 558 | 539 |
| celebration.ts — patio residents/props | 376 | 0 |
| lantern-quarter.ts — residents and boats | 363 | 0 |
| city-of-remembrance.ts + homes/hosts | 348 | 30 |
| plazuela.ts — musicians/residents | 139 | 0 |
| procession.ts — welcome procession | 118 | 15 |
| family-home.ts — indoor family | 106 | 0 |
| upper-home.ts — upstairs residents | 77 | 0 |
| neighborhood.ts — static material/zone output (mixed builders) | 799 | 614 |

The full [profile](arrival-occlusion-profile.json) ranks source modules, geometry/prop representation, materials, animation class, interior/exterior class and culling zones. Static batches already combine source builders and some rooms/facades: those are explicitly marked mixed. Authored prop names cannot be reliably recovered from merged buffers. Geometry type describes the rendered representation, rather than pretending a buffer identifies a chair or candle. Material IDs are local to an inventory process; color/type plus counts identify the ranked materials.

Largest baseline materials: dark `#291d29` (297 meshes), wood `#693e30` (282), gold `#e8b658` (202), orange `#f29821` (198), rose `#bf4f68` (143). Static output is already material-batched and repeated rigid primitives instanced within spatial cells. Joining more cells or animated joints would trade away useful culling/articulation.

## Implementation and tradeoffs

The existing threshold has an opaque panel at z = −0.65 with two eye apertures. While its opacity is exactly one, conservative world bounding spheres are projected onto that panel. Meshes wholly behind the panel and wholly outside both eye bounding rectangles can be deferred. Bounds touching either eye, crossing the panel/outer edge, any shadow caster, and meshes owning child objects are retained. Lights, source colliders, interactions and authored geometry remain intact.

Visibility is restored before every update. Deferral ends before the panel fades; regular district/room/frustum culling then owns visibility again. Tests exercise the aperture boundaries, half a million sampled sphere points, repeated opening/street transitions, motion-off behavior and unchanged collider data. Existing animation comparison still matches 58 object/material groups at three poses within 1.993e-8 relative world-vertex moment error.

This is render deferral, not lazy asset loading. All interiors are still constructed and shader prewarming remains intact. Their geometry can remain visible through doorways/windows later in the journey. The opening-only pass adds matrix/bounds checks; actual main-thread/GPU impact needs browser profiling. Remaining 539 plaza meshes and 614 static batches retain articulated joints, shadow casters, eye-visible geometry and local material/cell boundaries. No town-wide batch was introduced.

## Save and recovery

A versioned local visit stores the world, an allowlisted named checkpoint, discovered checkpoints, graphics quality, ambient-motion choice and challenge mode. Capture requires proximity within 4 m and the same floor (height tolerance 0.65 m), and skips active tours, lantern flights, activities and dialogs. Settings changes can update the last checkpoint independently. Existing activity, question and Afterlife progress stores stay authoritative. Backup export/import now includes the visit; merging retains current location/settings and unions discoveries. Older backups cannot erase an existing saved visit. Storage/JSON failures are handled without crashing.

“Continue saved visit” is an explicit entrance choice. It returns through the existing named destination placement APIs, with zero saved movement velocity/animation state. Coordinates, arbitrary floors, portal frames and playback state are never restored. Invalid names fall back to Calle de las Flores or the Afterlife terrace. Reduced-motion preferences take precedence. Playback is stopped and world-song autostart is suppressed during restoration; the existing music controls remain available.

## Verification and limits

Focused checks cover aperture math, actual town visibility restoration, collision invariance, visit validation, floor checks, corrupt/unavailable storage and backup compatibility/merge. The full run passed 219/219 tests, TypeScript and the production build (7.79 s). After the final discovery-union normalization, all eight save/backup tests and a final TypeScript check passed. Both audit scripts pass syntax checks and git diff whitespace checks are clean. No bundled media or narration behavior was changed.

The PC release checklist remains pending. The latest shared Chromium attempt failed before navigation (`Browser Use could not read requirements`); native input also failed with an unavailable AT-SPI provider. There is no game screenshot, audible playthrough, Console/Network inspection, measured FPS, GPU memory or visual-comfort evidence. Repository-side measurements and tests do not replace those checks. PR #5 remains draft and unmerged; no deployment/publication is authorized.
