# Lane 11 — characters, faces and animation

Status: **HEADLESS_FAIL** (visual: PENDING_VISUAL_QA). Seeds: procedural seeds 0-39, figure builder src/characters/human.ts.

## Structural checks

| Check | Result | Detail |
| --- | --- | --- |
| inventory.featured-faces | PASS | 20 character groups checked; each has eyes, brows, nose, mouth, ears and hair |
| defects.zero-per-viewport | PASS | defects {"1366x768":0,"1920x1080":0} |
| figure.head-to-height | FAIL | face height ratio 0.175–0.236 (target 1:6 to 1:8 = 0.125–0.167) |
| figure.draw-calls | PASS | max 14 meshes per figure (budget 14) |
| figure.shoes-and-hands | PASS | figures without exactly two shoes: 0; without exactly two hands: 0 |
| figure.finite-and-planted | PASS | worst sole drift 0.00 cm over 12 s (tolerance 0.6 cm); non-finite samples 0 |
| animation.idle-cycle | PASS | torso sway 3.31 s, arm sway 6.98 s (idle band 3–8 s) |

## Defect table

Character | Problem | Before evidence | After structure | Geometry cost | Animation result | Browser verification
--- | --- | --- | --- | --- | --- | ---
Civic, market, home, street, neighbours, plaza band, residents | Faceless heads, no hands or shoes, no contact shadow, no animation | BEFORE audit 95 / 95 defects | Shared figure with eyes, brows, nose, mouth, ears, hair, clothing, hands, shoes and contact shadow | About 7 k triangles and 14 draws per figure; instanced crowds | Idle sway, arm sway, planted feet | PENDING_VISUAL_QA

## Camera instructions for Codex (1366×768 and 1920×1080)

Use the 20 views in `tests/remaster/lib/views.mjs` (`VIEWS`). For each character capture:

- Front portrait: a camera about 0.6 m in front of the face, at face height.
- Three-quarter portrait: about 45° yaw from the front at the same distance.
- Full body: a standing camera at 1.6 m height, about 2.5 m from the figure.

| View | Camera position → target |
| --- | --- |
| civic-plaza: Civic plaza (covered market hall) | 0, 1.6, 4.8 → 0, 1.45, -6 |
| civic-artisans: Artisan workshops (loom, clay, paint, carving) | 0, 1.6, 4.8 → 0, 1.45, -6 |
| civic-town-hall: Town hall (council dais) | 0, 1.6, 6.2 → 0, 1.45, -6.5 |
| civic-church: Church nave (pews, chancel) | 0, 1.6, 11.8 → 0, 1.5, -9.5 |
| civic-musicians-hall: Musicians hall (stage and audience) | 0, 1.6, 4.8 → 0, 1.4, -4.6 |
| market-sugar-skull-workshop: Market: sugar-skull workshop | 0, 1.6, 2.1 → 0, 1.35, -4.9 |
| market-lantern-shop: Market: lantern shop | 0, 1.6, 2.1 → 0, 1.35, -4.9 |
| market-panaderia: Market: panaderia | 0, 1.6, 2.1 → 0, 1.35, -4.9 |
| market-fonda-kitchen: Market: fonda kitchen | 0, 1.6, 1.4 → 0, 1.35, -2.6 |
| market-flower-stall: Market: flower stall | 0, 1.6, 1.4 → 0, 1.35, -2.6 |
| home-family-house: Home: family room | -10.5, 2.7, -9.6 → -10.5, 1.2, -11.65 |
| home-kitchen: Home: kitchen | -20.4, 2.7, -9.6 → -20.4, 1.2, -11.65 |
| home-ofrenda-room: Home: ofrenda room | 24.65, 2.7, -11.3 → 24.65, 1.2, -13.35 |
| home-bedroom: Home: bedroom | -10.5, 4.9, -11.9 → -10.5, 4.5, -14.05 |
| home-courtyard: Home: courtyard | -10.5, 2.5, -3.8 → -10.5, 1.2, -6.9 |
| street-life: Calle de las Flores: district street life | -2, 1.6, -15 → -2.2, 1.2, -22 |
| street-neighbors: Town neighbours walking the sidewalks | -48, 1.7, -36 → -54.34, 1.2, -36 |
| plaza-band: Plaza mariachi band | -7, 1.7, -35.5 → -7, 1.2, -43.5 |
| shared-residents: Shared resident gallery (every household costume) | 0, 1.6, 6 → 0, 1.2, 0 |

## Limitations

- Browser screenshots, FPS and visual review were not run. The status is headless, not VISUAL_PASS.
- Figure triangle cost sits in the hero band; background and distant LOD variants are not implemented.
- Eyes, brows and mouth are checked through the shared face geometry, not as an authored texture.
