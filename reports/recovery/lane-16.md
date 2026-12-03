# Lane 16 — Open-world exterior architecture audit

**Status: PASS_STATIC_AUDIT.** This is a deterministic source/route audit, not browser QA.

## Acceptance summary

- Route samples: **486** across 6 links; route pass: **true**.
- Whole-world destination/connectivity audit: **PASS**.
- Shop thresholds: **6/6** statically clear at 5.2 m authored opening width.
- Exterior estimate on High: **236/250** draws; lane additions: **18** batched draws. Estimated from the existing afterlife exterior builder plus 18 batched draws (terrain 1, pavement 4, backdrop buildings 9, landmarks 4); actors, particles and interiors excluded.
- Browser verification: **required and not run**; this report does not claim visual sign-off.

## District findings

| District | Previous defect | Replacement | Geometry budget | Route validity | Browser verification required |
|---|---|---|---|---|---|
| Calle de las Flores / Calavera Gate | Pillar lower fields lacked a continuous floral cadence at pedestrian eye level. | Added paired street-level marigold reliefs below the skull medallions; sculpted open-span cantera gate and clear road aperture remain unchanged. | Instanced into the existing bloom batch; no new draw call. | Static samples pass; see route table. | Yes — pending |
| Grand Opera exterior | Interiors and ticket marquee read as isolated giant box; long side walls lacked scale cues. | Grounded wall plinths, repeated engaged pilasters, gold cornice, stepped corner towers and raised entrance crown. | 4 batched static draws (included in lane addition). | Static samples pass; see route table. | Yes — pending |
| Calle de los Espíritus | Disconnected paving patches, flat repeated street edge. | Continuous pedestrian shoulders, low curbs and centered connected plaza boulevard. | 4 batched pavement draws. | Static samples pass; see route table. | Yes — pending |
| Florería entrance | Generic shop arch repeated across the artisan row. | Dedicated pilaster portal, carved banding, flower-pot capitals and marigold crest; 5.2 m clear door. | Merged into static shop district. | Static samples pass; see route table. | Yes — pending |
| Lantern Court district link | East parapet sealed off the published Lantern Court destination. | A 14 m parapet opening, a 2.2 m threshold through the shop-end alley and a flush courtyard floor connect Calle de los Espíritus to Patio de los Faroles. | Merged into the existing district-floor batch. | Static samples pass; see route table. | Yes — pending |
| Artisan quarter fringe | Exposed edge/parapet with no surrounding urban silhouette. | Four varied plaster houses with stepped, gabled, lantern and tiled roof profiles, set beyond the Lantern Court approach. | 9 batched static draws. | Static samples pass; see route table. | Yes — pending |
| Island terrain | Floating architecture over ungrounded void. | Continuous broad basalt landform with level city shelf and sloped, terraced outer escarpments. | 1 vertex-colored static draw. | Static samples pass; see route table. | Yes — pending |

## Route validation

| Route | Samples | Valid |
|---|---:|---|
| mirador-to-terrace | 81 | PASS |
| opera-to-cascades | 81 | PASS |
| opera-east-gateway | 81 | PASS |
| spirit-street-main | 81 | PASS |
| artisan-east-arcade | 81 | PASS |
| artisan-street-to-lantern-court | 81 | PASS |

### Shop entrances and activity anchors

| Shop | Activity role | Clear opening | Approach to door | Activity anchor | Valid |
|---|---|---:|---|---|---|
| customs | archivist | 5.2 m | 81.5, -108 → 81.5, -107.5 | 81.5, -99.25 | PASS |
| bakery | baker | 5.2 m | 92.8, -115 → 93.5, -115 | 102.75, -115 | PASS |
| flower-shop | florist | 5.2 m | 92.8, -130 → 93.5, -130 | 102.75, -130 | PASS |
| alebrije-gallery | painter | 5.2 m | 92.8, -145 → 93.5, -145 | 102.75, -145 | PASS |
| cafe | guitarist | 5.2 m | 79.5, -152 → 79.5, -152.5 | 79.5, -160.65 | PASS |
| workshop | maskmaker | 5.2 m | 92.8, -157.8 → 93.5, -157.8 | 102.75, -157.8 | PASS |

## Workshop fountain / stair clearance

| Stair | Center-to-footprint distance | Clearance beyond 2.5 m fountain dressing |
|---|---:|---:|
| Pottery superstore | 7.61 m | 5.11 m |
| Alebrije superstore | 28.46 m | 25.96 m |
| Luthier superstore | 27.72 m | 25.22 m |

## Composition / preservation checks

- PASS — continuousTerrain
- PASS — terrainSlope
- PASS — roadsAndPavements
- PASS — lanternCourtLink
- PASS — shopOpenings
- PASS — flowerPortal
- PASS — operaExterior
- PASS — variedFringe
- PASS — workshopFountainClearance
- PASS — wholeWorldRouteConnectivity
- PASS — placementMetadata
- PASS — originalGate
- PASS — gateFlowerReliefs
- PASS — familyHomeUnmodified
- PASS — preserved landmark: calleDeLasFlores
- PASS — preserved landmark: skyCrown
- PASS — preserved landmark: burialArea
- PASS — preserved landmark: firstHome
- UNCHANGED BY THIS LANE — preserved landmark: barrioDeLosTronos (Preserved as-is per visual QA plan; exterior lane makes no edits to burial district.)

## Browser QA checklist (required)

- Verify continuous terrain under the city edge, Opera base, waterfall terrace, and artisan quarter; inspect the terrain silhouette from the sky crown.
- Walk the five route links and each shop threshold; confirm 1.5 m+ route clearance, no clipping, and no blocked doorway.
- Inspect the original flower gate / Calle de las Flores view, Grand Opera exterior, workshop row, and the fountain approach from multiple camera angles.
- Check no unintended floating masses, black voids, shop/fountain/stair intersections, or lost legacy landmarks at 1366×768 and mobile width.
- Profile High preset draw submissions in-browser; the 236-draw number is an estimate, not a GPU capture.

