# Separate realms and the Afterlife city

This pass addresses the two external browser audits stored beside this report. It does not establish real-device FPS, audible output, visual polish or Console/Network health. The external tester observed Opera; our attempted Chrome automation failed before navigation with `Browser Use could not read requirements` on 2026-11-11. No browser screenshot or GPU trace was obtained.

## Product changes

- Living and Dead now use separate Three.js scenes. The Dead realm's geometry is deferred until intentional entry. During the Afterlife, Living world/guide/sky/lettering updates stop and the renderer/composer uses only the Dead scene. Assets remain cached for a quick return; this is **not memory eviction**. The first Living city still has upfront construction cost. The first Dead entry still constructs geometry, but explicit crossing prepares and precompiles it before starting the cinematic. A failed construction safely returns to the memorial; shader-prewarm failure retains normal rendering as a fallback.
- The physical winding stair in the Living city is removed, including its unused navigation API. The lightweight sky aperture and marigold bridge remain cinematic scenery. The realm switches under a short dark veil at the aperture; no simultaneous city render. Direct checkpoint interruptions remove the veil. The skip and reduced-motion routes use the same Arrival camera pose as the full crossing.
- The cinematic ends at Arrival, not the concert. Both full/skip entry start the visitor-paced ten-stop story at 1/10. Canonical order is terrace, memory window/overlook, concert, waterfalls, pavilion, Spirit Street, bakery, florist, gallery, café. Near-place detection does not overwrite the active story's checkpoint. Explicit route changes close the old story card. Completed actions persist, and the café ending carries a remembrance promise back to the Living memorial.
- Abuela is an original smiling elder modeled to recall the existing family portrait: silver braids, cream embroidered clothing and ochre shawl. The same bundled portrait is displayed in the pavilion. She stays at reception during the welcome; escort movement is optional. Fictional dialogue acknowledges grief without demanding that the family be happy. Cultural context distinguishes real remembrance from fantasy.
- The bakery has a masonry oven, hearth, peel, recipe setting and shaped pan de muerto. The florist has a woven/pergola setting and baskets of cempasúchil. The gallery has distinct owl, rabbit and lizard silhouettes and a painter's bench. The café has cups, seating, guitar and canopy. The pavilion has a framed family photograph and keepsake. The memory window uses an authored miniature ofrenda/vigil rather than rendering the whole Living city below. Light threads connect these memories to the city.
- Four articulated pedestrians walk a rounded avenue loop with distance-based gait and level feet, yield to nearby visitors, and preserve space between neighbors. Their paths avoid lamps/walls/shops. Five shopkeepers retain bilingual conversations and floor/room/proximity guards. The pavilion forecourt is extended so its entrance can be approached on foot; café furniture now has collision envelopes. Guided shop poses are inside valid conversation range.
- Rigidity batching stays per room/body/joint, not town-wide. New Dead figures cast no shadow maps. Background skyline windows are separated, dimmer and narrower; roof/cornice silhouettes replace the former uninterrupted bright window bands. Portal shimmer is less intense. These are authored changes awaiting visual review, not a claim of improved perceived composition.
- The entrance has one primary “Start guided tour” action; music testing moves into the player. World sections are immediately discoverable in Journey, and Close stays available while scrolling. Crossing Skip is at the top, away from the music dock. Checkpoint fades hide stale hotspots/counters/captions. Native audio controls distinguish Loading/Play/Pause/Retry; retry reconstructs a failed native media owner. The two bundled recordings/order and native clock remain intact. No spoken narration added. After Arrival the story is visitor-paced while La Bruja and media-clock effects continue.
- Math victory respects `hidden`, only appears at x=24 or x=28 with cubic, resets correctly, and has honest Pause/Resume demo labels. Desktop graph/readout and controls sit together, with the equation table below.

## CPU inventories

Reproduce with `node tools/scene-audit.mjs`. 1280×720, 58° FOV, fixed cameras/time, frustum tests, stubbed texture loading; no sky/postprocessing/GPU timing. Before is the v29 shared-scene methodology; after measures the active realm, matching the new runtime. This intentionally changes which realm contributes. Counts are visible mesh submissions, not actual complete renderer draw calls or FPS. The original CPU tool did not include the old runtime stair; its removal is therefore not counted as an inventory saving. The final tool includes the lightweight Living threshold (outside these sampled Living frusta).

| View | Meshes before | Meshes after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Arrival | 1,280 | 1,280 | 1,506,671 | 1,506,671 |
| Street | 2,045 | 2,045 | 1,784,101 | 1,784,101 |
| Family home | 631 | 631 | 698,804 | 698,804 |
| Living concert | 772 | 772 | 746,104 | 746,104 |
| Cemetery | 932 | 932 | 865,006 | 865,006 |
| Tomb interior | 167 | 167 | 456,004 | 456,004 |
| Portal | 853 | 841 | 527,926 | 401,460 |
| Afterlife Arrival | 720 | 771 | 402,796 | 471,048 |
| Afterlife concert | 461 | 457 | 182,174 | 165,082 |
| Afterlife pavilion | 803 | 795 | 470,432 | 428,608 |

Arrival in the Afterlife gains 51 meshes / 68,252 triangles for the elder, furnishings, pedestrians and memory window even after realm isolation. This is a content tradeoff, not a universal mesh reduction. Dead geometry is absent from initial Living startup construction. All six sampled Living inventories remain unchanged. New content remains spatially culled and the whole Dead scene stays below the existing 1,200 draw-object test budget.

The Living animated-prop comparison against v26 samples 58 material/prop groups at 0/12/45 seconds. Maximum relative transformed-vertex moment difference: 1.9923828186934472e-8 (tolerance 1e-6). This supports preservation of sampled Living animation geometry; it does not test all visuals or newly redesigned Dead models.

## Saving and restoration

Existing named checkpoint saves retain world, discoveries, activities and settings. Saved shop IDs now resolve to the new collision-safe conversation poses; no raw arbitrary position is restored. Cinematic/guided positions remain excluded. Story completion IDs are preserved across the canonical-order adjustment and backup merge. Direct checkpoint selection cancels any pending Living placement before entering Dead. Route tests flood-fill the real district collision layout to all entrances and counter approaches.

## Browser review still required

Use [the independent test prompt](browser-city-test-prompt.md). It deliberately requires a continuous journey, normal and interrupted portal, full/skip first-stop agreement, all ten story actions, shop approaches from invalid positions, resident observation, actual listening, cold/warm startup traces, memory plateaus, quality adaptation and responsive/keyboard/reduced-motion checks. Do not call the PR ready solely from automated results. PR #5 remains draft and unmerged. Publication to the existing ChatGPT site is separately owner-authorized.

## Verification results

- Full suite: **238/238 passed**, 263.30 seconds. The legacy continuous physical stair test was retired with the stair API; six realm/city tests and one real DOM/canvas math-playthrough test were added. An additional six-test realm run verifies the final interruption-veil predicate.
- Focused release tests: **24/24 passed** across world budget, realm/city navigation, recovery, story progression, native media and math. Existing wrong-floor/wall conversation tests remain in the full suite.
- `npm run check`: TypeScript passed with no errors.
- `npm run build`: production build passed, final build 20.77 seconds. No dependency changes. Both `dist/media/soundtrack/01-quiereme-mucho.m4a` and `02-la-bruja.m4a`, plus the shared grandmother portrait, are present in the build.
- Sampled Living prop/animation comparison: 58 material groups × three poses, within 1e-6 tolerance. See the JSON alongside the inventories.
- Browser configuration attempted: shared cloud Chrome/CDP on managed Linux. Browser creation failed before navigation; no new PC viewport/audio/GPU evidence. The supplied Opera reports are external evidence from the prior build, not validation of this release.
