# Spirit Street façade prototypes

Two shops on Calle de los Espíritus get their own upper storey, roof and tile as a trial of a richer
architectural language for the World of the Dead. The other eight shops, the row houses, the temple,
the plaza theatre, the Living World and the interface are not touched.

Base: PR #26 head `2e8d9914`. Code: `src/world/spirit-street-facades.ts`.

## What changed

| | Before (shared shell) | After |
|---|---|---|
| **Cantina de los Sueños** (west row, 76, −109) | Solid upper box in the wall colour, three windows applied to the front face, none on the sides; flat slab with a timber pergola and pots | Limewashed upper storey. Avenue side: three glazed doors set 0.3 m back in the wall, opening on a timber corredor with joists, corbels, posts, bolsters, a baluster rail and three hanging lanterns. Clay barrel-tile gable with real tile caps and lapped courses; the avenue slope runs on over the corredor. Timber boarding and rafter tails under the eaves, bargeboards, a round attic vent. Timber rail on the slab over the shop arch. Talavera above the stone base on both side walls. |
| **Taller de Máscaras** (east row, 96, −142) | Same shared shell | Round-headed windows set 0.3 m back in the wall on three elevations, each with a limewashed surround, stone sill and Talavera apron; a tiled frieze under the cornice; carved masks between the bays. Flat azotea behind a limewashed parapet capped in clay tile, corner merlons, two clay waterspouts over the avenue. A corner mirador with four arched openings, a lantern and a pyramid tile roof. A mask-drying rack on the roof. Talavera above the stone base and under the string course on both side walls. |

Both use only materials each shop already drew (house plaster, the pale ceiling limewash, limestone,
timber, clay roof, iron, lit glass, Talavera), so no new batch is created.

## What was kept

- Ground-floor walls, shop arch, portico columns, counters, residents, signs and lanterns are the shared code, unchanged.
- `afterlife-layout.mjs` (colliders, rooms, benches, planters) and `afterlife-trail-routes.mjs` (baked petal trails) are not modified. `tools/afterlife-trail-plan.mjs --check` still reports the bake as current.
- Below 2.2 m both buildings occupy exactly the envelope they did before: x −4.218…4.218, z −4.205…4.77. The only additions under 4.5 m are flat tile panels 8 mm off the wall. The corredor starts at 4.65 m.
- The culling sphere (radius 15 m) and the 90 m distance cut are unchanged.

One existing test was edited: `tests/afterlife-scene-integrity.test.mjs` requires each shop to name a
roofline. The Cantina and workshop used to satisfy it through the pavilion's stone drum, which
`detailAfterlifeArchitecture` also built for them inside the closed upper storey where it could not
be seen. That drum is no longer built for the two prototypes and the test now accepts their own
roofline names. The same hidden drum is still built for the market, music hall and candle maker.

## Rendering cost

CPU inventory, `node tools/spirit-street-facade-audit.mjs` (run against a checkout of `2e8d9914` for
"before"). Full output: `docs/performance/spirit-street-facades-{before,after}.json`.

| Building | Mesh submissions | Triangles | Materials | Height | Farthest box corner / sphere radius | Margin |
|---|---|---|---|---|---|---|
| Cantina, before | 50 | 34,407 | 29 | 10.61 m | 11.37 / 15 m | 3.64 m |
| Cantina, after | 49 | 30,846 | 28 | 9.93 m | 11.05 / 15 m | 3.95 m |
| Workshop, before | 52 | 42,311 | 29 | 10.61 m | 11.10 / 15 m | 3.91 m |
| Workshop, after | 51 | 40,235 | 28 | 12.40 m | 12.54 / 15 m | 2.47 m |

Both got cheaper. The pergola's potted marigolds were most of the old roof's triangles, and one
material (the pots' foliage green) left each batch. The other eight shops are identical before and
after. The workshop's mirador uses 1.44 m of the culling margin; 2.47 m remains.

Whole-realm frustum inventory from the same tool (mesh submissions / triangles):

| View | Before | After |
|---|---|---|
| Spirit Street checkpoint | 349 / 502,595 | 348 / 500,519 |
| Cantina from the avenue | 569 / 726,815 | 568 / 723,254 |
| Workshop from the avenue | 139 / 334,664 | 138 / 332,588 |
| Avenue looking north | 653 / 1,021,343 | 651 / 1,015,706 |
| Arrival terrace | 542 / 803,683 | 538 / 787,937 |

Renderer counters from the running app (`renderer.info`, read by
`scripts/capture-spirit-street-facades.mjs` at 1280×720, automatic quality):

| View | Draw calls | Triangles |
|---|---|---|
| cantina-avenue | 483 → 482 | 772,594 → 769,033 |
| cantina-side | 383 → 382 | 724,985 → 721,424 |
| cantina-front | 385 → 384 | 722,733 → 719,172 |
| cantina-roof | 482 → 481 | 789,421 → 785,860 |
| workshop-avenue | 170 → 169 | 374,328 → 372,252 |
| workshop-side | 158 → 157 | 367,768 → 365,692 |
| workshop-front | 140 → 139 | 356,892 → 354,816 |
| workshop-roof | 179 → 178 | 378,272 → 376,196 |
| street-south | 335 → 334 | 532,909 → 530,833 |
| street-north | 441 → 440 | 759,979 → 756,418 |

**Not measured:** frame time, GPU time, fill rate or memory. The only browser available was headless
Chromium on SwiftShader, a software rasteriser, where timings mean nothing. Both buildings add lit
glass and overlapping timber near the camera on the avenue, so overdraw there may have risen even
though triangle and draw counts fell. That needs a real device.

## Rendered views

`docs/qa/spirit-street-facades/before/` and `after/` hold the same ten camera positions from the real
app (its scene, lights, fog and post-processing; interface hidden for the photograph; reduced motion).

| View | Before | After |
|---|---|---|
| Cantina from the avenue | ![](spirit-street-facades/before/cantina-avenue.jpg) | ![](spirit-street-facades/after/cantina-avenue.jpg) |
| Cantina, avenue side | ![](spirit-street-facades/before/cantina-side.jpg) | ![](spirit-street-facades/after/cantina-side.jpg) |
| Cantina from above | ![](spirit-street-facades/before/cantina-roof.jpg) | ![](spirit-street-facades/after/cantina-roof.jpg) |
| Workshop from the avenue | ![](spirit-street-facades/before/workshop-avenue.jpg) | ![](spirit-street-facades/after/workshop-avenue.jpg) |
| Workshop, avenue side | ![](spirit-street-facades/before/workshop-side.jpg) | ![](spirit-street-facades/after/workshop-side.jpg) |
| Workshop from above | ![](spirit-street-facades/before/workshop-roof.jpg) | ![](spirit-street-facades/after/workshop-roof.jpg) |

Also in both folders: `cantina-front`, `workshop-front`, `street-south`, `street-north`.

## What the renders do and do not show

Seen in the renders: the corredor, set-back glazing, tile gable, parapet, mirador, masks and tile
panels all draw, sit where intended and read against the night sky; no missing faces or see-through
roofs from these ten positions.

Not established:

- **Front elevations.** Every shop faces a 1–2 m alley, so the two `-front` views are grazing shots that show almost none of the front wall. The fronts are visible only in the two elevated views.
- **Outer side and rear** of both buildings (towards the row houses) were not photographed.
- **Motion.** Stills only. Shimmer on the tile panels, the 8 mm tile offset at long range, and tile-cap aliasing were not checked while walking.
- **Other quality profiles and screen sizes.** Automatic quality at 1280×720 only; no phone.
- **Hardware.** Software rendering only. Colour and bloom should match a GPU, but this was not compared.
- **The mirador lantern** is hard to pick out in the stills; it may need to be larger or brighter.
- The Talavera is the existing shared map; at eye level its tiles read large and bright against the dark walls. Whether that is the right weight is a design call.

## Reproducing

```
node tools/spirit-street-facade-audit.mjs            # this checkout
node tools/spirit-street-facade-audit.mjs ../base    # any other checkout
npm run dev &                                        # then:
CHROMIUM_PATH=/path/to/chromium node scripts/capture-spirit-street-facades.mjs out/
node --test tests/spirit-street-facades.test.mjs
```
