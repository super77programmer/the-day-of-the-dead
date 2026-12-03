# Lane 16 — Open-world exterior architecture audit

**Status: PASS_STATIC_AUDIT.** This is a deterministic source/route audit, not browser QA.

## Acceptance summary

- Route samples: **486** across 6 links; route pass: **true**.
- Whole-world destination/connectivity audit: **PASS**.
- Shop thresholds: **6/6** statically clear at 5.2 m authored opening width.
- Exterior estimate on High: **236/250** draws; lane additions: **18** batched draws. Estimated from existing afterlife exterior builder plus 18 batched draws (terrain 1, pavement 4, backdrop buildings 9, repeated landmark relief 4); marker stonework joins existing static material batches; actors, particles and interiors excluded. Approximate budget pending runtime renderer measurement.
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

## Lane 16 collision and placement handoff

Coordinate frame: afterlife world root, X/Z meters; rectangles are inclusive AABBs.
Clearance note: all new decorative ground solids stay outside published routes, doors and waypoint anchors; marker solids are 0.56 m square.
- Clearance zone El Mirador / sky-crown approach: {"x0":34,"x1":49.1,"z0":-108,"z1":-93}; east bridge x=43.4..49.1, z=-108..-100.
- Clearance zone Patio de los Faroles / Lantern Court: {"x0":105.9,"x1":116.5,"z0":-125.5,"z1":-119.5}; central court loop x=110.55..115.35, z=-124.45..-120.55.
- Clearance zone Waterfall Lookout: {"x0":18.5,"x1":34.5,"z0":-152.5,"z1":-133.5}; opera-to-cascades route at x=27, z=-134.
- Clearance zone Calle de los Espíritus: {"x0":68,"x1":106.6,"z0":-164,"z1":-96}; Spirit Street centered boulevard z=-148.
- Preserved sky crown: retained; sky-overlook route/floor bounds are separately published above.
- Preserved Barrio de los Tronos: no Lane 16 geometry change; exact district footprint not identified in this checkout, so no coordinates are asserted.
- Preserved burial area: no Lane 16 changes; belongs to the living-world cemetery coordinate frame.
- Preserved first home: no Lane 16 changes; belongs to the living-world family-home coordinate frame.

| Shop | Role | Door | Approach | Activity anchor |
|---|---|---|---|---|
| customs | archivist | 81.5, -107.5 | 81.5, -108 | 81.5, -99.25 |
| bakery | baker | 93.5, -115 | 92.8, -115 | 102.75, -115 |
| flower-shop | florist | 93.5, -130 | 92.8, -130 | 102.75, -130 |
| alebrije-gallery | painter | 93.5, -145 | 92.8, -145 | 102.75, -145 |
| cafe | guitarist | 79.5, -152.5 | 79.5, -152 | 79.5, -160.65 |
| workshop | maskmaker | 93.5, -157.8 | 92.8, -157.8 | 102.75, -157.8 |

## Individual suite results and full-suite classification

- **FAIL 1004 total; 965 pass, 35 fail, 1 skipped, 3 todo** — `npm test`
- **PASS** — `npm run check`
- **PASS_WITH_CHUNK_WARNING** — `npm run build`: Vite reports a 550 kB+ Three.js chunk; bundle analysis is included below.
- **PASS 2/2** — `node --test tests/lane16-exterior.test.mjs`
- **PASS 6/6** — `node --test tests/afterlife-district-landmarks.test.mjs`
- **PASS 8/8** — `node --test tests/afterlife-wayfinding.test.mjs`
- **PASS 2/2** — `node --test tests/ambient-life.test.mjs`
- **PASS 3/3** — `node --test tests/ambient-villagers.test.mjs`
- **PASS 1/1** — `node --test tests/afterlife-building-culling.test.mjs`
- **PASS 2/2** — `node --test tests/world-verification.test.mjs`
- **PASS 3/3** — `node --test tests/phase13-afterlife-city-and-script.test.mjs`
- **PASS 2/2; verifies the existing Academic Tour Game CD to Maths Rally route** — `node --test tests/playroom-interaction.test.mjs`
- **PASS 7/7; independent Tour 2 skip/objective contract only** — `node --test tests/tour2-director.test.mjs tests/tour2-stops.test.mjs`
- **FAIL 6 pass, 1 fail, 3 todo; missing Data / Files asset plus existing TODOs** — `node --test tests/mode-controller-jsdom.test.mjs`
- **FAIL 11/13 baseline; Opera stair naming and gallery seat support** — `node --test tests/afterlife-theatre.test.mjs`
- **FAIL baseline module import; ESCORT_SECONDS is not exported** — `node --test tests/afterlife-procession.test.mjs`
- **FAIL baseline module import; avenueFacades is not exported** — `node --test tests/afterlife-remaster.test.mjs`

Full suite: **1004 tests; 965 pass, 35 fail, 1 skipped, 3 todo**. Earlier comparison: 999 tests; 957 pass, 38 fail, 1 skipped, 3 todo. All 35 remaining failures reproduce the earlier baseline failure set; three baseline issues were fixed in this exterior pass (missing profile export, dog route, villager loop). The 3 TODOs are existing Data / Files defects. No new regression observed.

### Resolved baseline failures

- afterlifeDistrictProfiles missing export/module-load failure (landmark suite now 6/6)
- lantern-court dog route unsupported walk points (ambient-life now 2/2)
- lantern-court villager loop unsupported waypoints (ambient-villagers now 3/3)

### Remaining baseline failures (35)

- tests/afterlife-procession.test.mjs — test imports missing ESCORT_SECONDS export
- tests/afterlife-remaster.test.mjs — test imports missing avenueFacades export
- afterlife-theatre.test.mjs — Opera gallery stair is not a named group
- afterlife-theatre.test.mjs — seat at (-1.8,1.025,-60.4) rests on parterre riser
- controls CSS high-contrast focus / scaling assertion
- tests/crossing-playback-recovery.test.mjs — module/test failure
- tests/escort-clock.test.mjs — module/test failure
- family-home-geometry.test.mjs — transformed house route support probe
- tests/gran-mercado.test.mjs — module/test failure
- light-lane.test.mjs — pools/rays district-wave lighting
- round-20 performance guard wiring
- district dusk lighting wave
- farolitos motion/freeze behavior
- living-shop-integrity.test.mjs — pottery gallery climb terminates at eye=4.74, expected 5.35
- tests/maths3d-game.test.mjs — module/test failure
- project controller state method contract
- Data / Files target /project/english-chapters.pdf is absent
- tests/opera-curtain.test.mjs — suite module import failure
- opera journey companion arrival timing
- Opera stage visibility finds only 8 performers
- Opera musician world-space motion is zero
- Opera performance loop position discontinuity
- Opera dancer deck/step visibility
- Opera dancer stage containment
- rally lifecycle pagehide/bfcache disposal assertion
- seated elder cushion placement
- living-town per-district draw/instance/memory budgets
- referenced /project/ and /academics/ assets absent from public/
- missing public asset /project/class-video.mp4 and orphan/bloat audit
- tests/theatre-performance.test.mjs — duplicate theatreDancePose declaration in test module
- advanceAfterlifeTour monotonic elapsed assertion
- staircase climb/descent collision assertion
- ARIA/modal/reduced-motion/focus-ring source assertion
- burial candle clusters remain dark in first lighting wave
- school/laptop hard draw ceiling

### Existing TODOs (not counted as failures)

- Data / Files: presentation.pdf matches no subject filter
- Data / Files: overlapping English/Mathematics/Social Studies subject filters duplicate story.pdf and teacher-guide.pdf
- Data / Files close from the world clears academic-tour mode instead of restoring it

### Exact modified files

- `src/world/afterlife-districts.ts`
- `src/world/afterlife-landmark-data.mjs`
- `src/world/ambient-life.ts`
- `src/world/ambient-villagers.ts`
- `src/world/lane-16-metadata.mjs`
- `scripts/recovery/audit-lane-16.ts`
- `reports/recovery/lane-16.json`
- `reports/recovery/lane-16.md`
- `reports/recovery/lane-12-academic-tour-integration-contract.md`

### Startup-load evidence handed to Lane 15

Production entry HTML lists 1233.8 KiB uncompressed JavaScript across initial module scripts before mode selection. Largest chunk: three-DdCmI9Y3.js (550.3 kB uncompressed; 141.3 kB gzip per Vite output).
Candidate feature-dependent modules: concert-player-SdqsQL-K.js (19.1 kB), story-pages-DmFgECkb.js (6.8 kB), world-learning-data-BPHavoVi.js (17.4 kB), language-interviews-kzcp_8fd.js (44.1 kB), gamepad-bridge-BIMSXtly.js (9.0 kB), learning-trail-BHO3H-dI.js (3.7 kB), city-audio-BivvA00P.js (20.5 kB). Evidence for Lane 15 to assess conditional/dynamic loading against mode and feature entry points. Candidate list is a bundle-graph observation, not a claim that each module is semantically unused.

## Lane 12 integration handoff

Contract: `reports/recovery/lane-12-academic-tour-integration-contract.md`. The existing Game CD → Maths Rally route passes 2/2 targeted tests; the independent Tour 2 director suite passes 7/7. No Academic Tour implementation was changed in Lane 16.
Source inspection identified required Lane 12 follow-up: distinguish Close/Escape from normal completion, gate thank-you on final required-stop completion, reset stage/bridge state on repeated entry, and verify explicit Exit Tour/main-menu return. The contract captures ownership and required outcomes.

## Outstanding external QA blockers

- `docs/qa/tour-finale-and-film.md` was not found in the repository; the requested seven screenshot instructions cannot be followed until Lane 15 supplies the guide or confirms its location.
- Browser QA not run: no Chromium/Chrome/Firefox executable was available. Visual checks of terrain silhouette, facade read, entrances, protected sites and performance remain pending.

