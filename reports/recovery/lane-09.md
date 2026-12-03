# Lane 09 — Lighting & Environment Rendering Recovery QA Report

- **Branch:** arena/870581bb-the-day-of-the-dead
- **Base commit:** d367319458bd19314a7159252eabf3046a973292 (arena/remaster-r45)
- **Viewports:** headless (Node) — configuration and scene-graph audit only
- **BEFORE defects:** 7
- **AFTER defects:** 0
- **Pass:** true

## Report — Scene/preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification

| Scene/preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification |
|---|---|---|---|---|---|
| Living town exterior · all quality presets | Lights appeared to activate only after arrival; district glow waves ran after load. | light-lane lightUp animated 0→1 in district waves and the hero layer keyed to the same clock; pooled slots flipped `visible` on assignment. | lightUp pinned at 1; every district gate open from the first frame; pool slots fade by intensity only and stay resident. | 8 persistent point lights + ≤4 pooled + ≤4 lane practicals (High) / pool only (School/Laptop); 1 shadow caster (sun) High & Laptop, 0 on Low & School. | First-frame capture at the threshold and mid-street (screenshot). |
| Living · threshold & villa interiors | Key/rim practicals flipped visible at the approach edge; illumination changed as the player left the home. | light.visible toggles at approach=1 (shader recompile) plus intensity fade tied to the same event. | Presence constant for the realm lifetime; intensity fades 24→0 / 12→0 over progress .08–.205 (no visibility flips). | Part of the 8 persistent living lights; no new lights. | Threshold departure sequence (screenshot pair). |
| Living · cemetery, burial vigil & figures | Areas rendered black before entry; figures and altars lit inconsistently; illumination changed on arrival. | chancel/court practicals snap-teleported between region posts on camera-inside box tests; altarLight distance-gated at 28 m; memoryLight interaction-only. | Shared practicals glide to their post (PRACTICAL_GLIDE 3.4/s, snap >30 m camera jumps); altar light resident at 18 + flicker; remembrance floor MEMORY_LIGHT_BASE 2.4 + moment lift. | 2 shared practicals + resident locals (no growth); emissive proxies carry distance. | Traversal frame between avenue and cemetery + burial composition capture (tasks 8). |
| Living · guitarist’s tomb (mausoleum) | Tomb candle glow washed out the coffin, guitar and altar detail. | Tomb practicals 18/13 at decay 1.68 close to dense flames + full-strength additive halos within ~1 m of the lens. | TOMB_PRACTICAL key 10.5 / fill 7.5 at decay 1.9 (distance 18); HALO_NEAR_PROTECT eases halos to 0.55 within 1.1–3.2 m and keeps mid/far glow. | Same 2 shared practicals at reduced level; glow maintained by emissive flames, halos and light-lane slabs. | Before/after tomb captures at the chandelier and altar (task 9; exposure judged in browser). |
| World of the Dead · crossing & terrace | Realm rendered black before the first update; the practical ramped only as the crossing revealed. | terraceLight constructed at intensity 0; level arrived only inside update(). | Constructor starts at AFTERLIFE_PRACTICAL_FLOOR 34; reveal terms (receive/worldReveal/music) are additive on top; presence never toggles. | Exactly 1 point light, 0 shadow casters (realm budget preserved). | Crossing reveal capture + terrace first-frame capture (screenshot). |
| World of the Dead · Sky Crown Belvedere | None — successful view preserved (task 10). | — | Unchanged; skyCrownPosition/Look/Fov regression-guarded by this audit. | 0 shadow casters; terrace practical reaches the galleries (72) by design. | Sky Crown regression capture (screenshot, compare with v22). |
| Interiors · 4 lighting presets (candle-warm, dusk-cool, night-practical, bright-study) | Inconsistent illumination between interiors and windows; presets carried no enforced floor. | Lighting presets were data-only; validity (ambient/key > 0, sane exposure) was not audited per environment. | All presets validated: ambient & key > 0, fog > 0, exposure 0.95–1.05 (clamped resolveLighting scale 0–1.5). | Renderer-adapter lights per room; no shadow casters. | Interior comparison captures — non-emissive highlight clipping target < 2 % (measured in browser, NOT in Node). |
| Living · windows & emissive facades | Some window panes read as black surfaces at night. | Window glass outside the warm lit-glass band earned no emissive and no sill glow from the light-lane facade scan. | Factory glass kept warm inside the band (palette .85, town .65 emissiveIntensity); light-lane scans and adds sill veladoras; flame material stays unlit/toneMapped=false. | 0 lights — four instanced emissive batches + one sprite cloud + halo points. | Night facade capture on the north street (screenshot). |

## Before/After defect table

| Environment | Variant | Rule | Object | Detail | Severity |
|---|---|---|---|---|---|
| Living town exterior (all presets) | before | arrival-gated-light-up | light-lane lightUp clock + district gates | District glow ran as a wave from lightUp=0 after load: lanterns, ofrendas and sprite gates stayed dark until their wave arrived — illumination appeared only after the player did. | P0 |
| Living town — pooled & local practicals | before | light-visibility-toggle | altarLight (28 m), memoryLight (26 m), familyLights (34 m), lightPool slots | Practicals toggled `visible` on camera proximity. A visibility flip changes three.js’ lights-state version and recompiles every lit material at the arrival frame, and the light pops from 0 to full exactly when the player arrives. | P0 |
| Living town — shared practicals | before | practical-teleport | chancelLight/courtLight region chain | The two shared practicals snap-teleported between region posts on camera-inside box tests: areas rendered black from any view before entry, then illumination changed abruptly on arrival. | P0 |
| Living — cemetery / burial vigil / figures | before | inconsistent-illumination | altarLight, memoryLight, familyLights, crowd figures | Altars and figures read inconsistently: the family altar light was distance-gated, the remembrance table lit only during memory moments, household room lights toggled at 34 m. | P1 |
| Living — guitarist’s tomb | before | tomb-candle-washout | inTomb practicals + flame halos | Tomb practicals 18/13 at decay 1.68 plus full-strength additive halos within ~1 m of the lens washed out the coffin, guitar and altar detail. | P1 |
| World of the Dead — crossing/terrace | before | prearrival-dark | terraceLight constructor | The realm’s single budgeted practical was constructed at intensity 0 and only reached its level in the first update — any frame captured before the first update (or during the crossing reveal floor) rendered the realm unlit. | P1 |
| Living — key/rim threshold pair | before | light-visibility-toggle | key/rim at approach=1 | The threshold key/rim pair flipped `visible` when the approach fade reached zero — visually silent but a shader recompile mid-journey. | P2 |

## Checks

| Check | Status | Notes |
|---|---|---|
| Every environment has a persistent valid lighting configuration | PASS | 3 realm moods + 4 interior presets validated; exposure 1; tomb {"key":10.5,"fill":7.5,"distance":18,"decay":1.9} |
| No runtime light visibility toggles; sky & renderer contracts intact | PASS | sky crown [42.8,124.25,-155.65] fov 72 |
| Quality presets hold the shadow-caster and pooled-light budgets | PASS | high shadows true@2048, low false, school false, laptop true@1024 |
| Living realm: persistent presence, pre-arrival readiness, tomb caps | PASS | 8 point lights, 0 shadow caster(s), 10 camera samples; lightUp=1 |
| Afterlife realm: one budgeted persistent practical, floor held | PASS | 1 point light(s), 0 shadow caster(s), 3 camera samples |
| Distant lanterns/candles are emissive proxies; window factories stay lit glass | PASS | sills 481, lanterns 208, votives 115, ofrendas 22, clusters 23, farolitos 44 |

## Targets & budgets

- High preset: generally one active shadow-casting light (the sun).
- Low preset: zero or one — render policy disables shadows on low (and school); laptop keeps the 1024 sun.
- No unexplained dark/blank frames: every practical is resident before the first render and never toggles visibility.
- No delayed appearance of lighting after scene arrival: district gates open at build (lightUp = 1), pooled slots fade by intensity only.
- Non-emissive highlight clipping target below 2 % in ordinary interior comparison captures — **visual verification only; never measured in Node.**

## What needs screenshots (browser / RTX 5050 visual QA)

- First-frame capture at the threshold and mid-street — proof lights are lit before arrival (task 3).
- Traversal frame between family avenue and cemetery — neighbouring areas stay lit (task 4).
- Burial vigil & cemetery composition — confirm the strong composition is preserved (task 8).
- Guitarist’s tomb before/after at chandelier and altar — exposure reduced, glow retained (task 9).
- Sky Crown Belvedere regression — compare with the successful v22 view (task 10).
- Interior comparison captures — non-emissive highlight clipping < 2 % (browser measurement).
- Night facade on the north street — windows glow, no black panes (task 7).

## Coordination

- **Lane 02 (scene readiness):** Scene readiness: district geometry and the emissive lane build before reveal (prewarm); the scene-budget drift reported by tests/scene-budget.test.mjs (artisan-quarter, street-north, family-avenue, crossing, actors, Detail lane over budget) is content-lane territory and needs Lane 02 to re-baseline budgets or trim dressing.
- **Lane 01 (renderer exposure/shadows):** Renderer exposure/shadow settings: WORLD_EXPOSURE 1.0 with ACES, shadowMap.enabled follows the quality preset, sun is the only shadow-caster (High/Laptop), Low/School run zero shadow casters — keep these when touching render-policy.

## Test run (this branch)

- 959 passed, 34 failed (node --test tests/*.test.mjs on this branch: 997 tests, 959 pass, 34 fail, 1 skipped, 3 todo. All 34 failures are pre-existing at base d367319 (identical failure set verified in a base-commit worktree); this lane additionally fixes 5 stale wave-contract tests (light-lane x2, hero-lighting, wave-three, wave4-perf). npm run check and npm run build pass.)

LANE 09 PASS: BEFORE=7 defects, AFTER=0 defects.