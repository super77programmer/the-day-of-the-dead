# Lane 12 — lighting, windows and sky

Commit: `b91185ec6d94611c4c91f5cfff96a1220fc9c0cf`  ·  Verdict: **HEADLESS_PASS**  ·  Defects: **0**

## Defect table (current)

| ID | Category | Subject | Expected | Measured | Severity |
|---|---|---|---|---|---|
| — | — | none | — | — | — |

## Baseline (before remaster, commit `b91185ec6d94611c4c91f5cfff96a1220fc9c0cf`): 12 defects

| ID | Category | Subject | Expected | Measured | Severity |
|---|---|---|---|---|---|
| L12-001 | preset | candle-warm | verified structural preset (real lights) | module src/remaster/assets/lighting/presets.ts missing or incomplete | P1 |
| L12-002 | preset | dusk-cool | verified structural preset (real lights) | module src/remaster/assets/lighting/presets.ts missing or incomplete | P1 |
| L12-003 | preset | night-practical | verified structural preset (real lights) | module src/remaster/assets/lighting/presets.ts missing or incomplete | P1 |
| L12-004 | preset | bright-study | verified structural preset (real lights) | module src/remaster/assets/lighting/presets.ts missing or incomplete | P1 |
| L12-005 | preset | warm-hearth-glow | verified structural preset (real lights) | module src/remaster/assets/lighting/presets.ts missing or incomplete | P1 |
| L12-006 | window | window factory | buildWindow(...) frame, glass, view, curtains, shaft | module src/remaster/assets/windows/window.ts missing | P1 |
| L12-007 | window | street frontage outside view | every window (8) | 0/8 have a view; the rest are a flat cream/emissive rectangle | P1 |
| L12-008 | window | street frontage curtains | every window (8) | 0/8 dressed | P2 |
| L12-009 | window | street frontage light shafts | every window (8) | 0/8 | P2 |
| L12-010 | window | shaft field | createWindowShaftField / collectWindowShafts exported | missing | P2 |
| L12-011 | sky | procedural sky gradient | SKY_GRADIENT stops + moon + tiers in src/remaster/assets/sky/sky.ts | module not found: src/remaster/assets/sky/sky.ts | P1 |
| L12-012 | preset | contact shadows | addContactShadow(...) decal for low tier | module not found: src/remaster/assets/lighting/contact-shadow.ts | P1 |

## Preset / window / sky table

Preset/window/sky | Baseline problem | Root cause | Before configuration | New configuration | Resource cost
---|---|---|---|---|---|
Street windows | Emissive glass pane with mullions only: no view, curtains or light shaft | Town frontage cut the opening and built the glass box, never dressed it | 8 panes, 0 views, 0 curtain groups, 0 shafts | 8 panes, 8 views, 8 curtain groups, 8 shafts, merged shaft field (1 draw) | 1 shaft draw for all windows; per window ≤ 8 meshes |
Window factory [high] | n/a (new contract) | n/a | n/a | 7 meshes, 150 tris, emissive #ff9a2e @ 0.9 | 7 draw calls, 0 texture bytes |
Window factory [low] | n/a (new contract) | n/a | n/a | 7 meshes, 150 tris, emissive #ff9a2e @ 0.9 | 7 draw calls, 0 texture bytes |
Preset candle-warm [high] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 1 shadow caster(s), exposure 1 | 3 lights, 0 texture bytes |
Preset candle-warm [low] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 0 shadow caster(s), exposure 1 | 3 lights, 0 texture bytes |
Preset dusk-cool [high] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 1 shadow caster(s), exposure 1 | 3 lights, 0 texture bytes |
Preset dusk-cool [low] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 0 shadow caster(s), exposure 1 | 3 lights, 0 texture bytes |
Preset night-practical [high] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 1 shadow caster(s), exposure 0.95 | 3 lights, 0 texture bytes |
Preset night-practical [low] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 0 shadow caster(s), exposure 0.95 | 3 lights, 0 texture bytes |
Preset bright-study [high] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 1 shadow caster(s), exposure 1.05 | 3 lights, 0 texture bytes |
Preset bright-study [low] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 0 shadow caster(s), exposure 1.05 | 3 lights, 0 texture bytes |
Preset warm-hearth-glow [high] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 1 shadow caster(s), exposure 1.02 | 3 lights, 0 texture bytes |
Preset warm-hearth-glow [low] | No shared preset contract on this branch (world mood only, src/world/lighting.ts) | Presets were not defined as materialisable light sets | none (no module) | 3 lights, 0 shadow caster(s), exposure 1.02 | 3 lights, 0 texture bytes |
Sky [high] | No shared gradient or tier contract; night-sky.ts draws its own dome | Sky palette and moon values not frozen as data | night-sky.ts dome only | 900 stars, 48 dome segments, shared gradient texture | 4 draw calls, 1 shared canvas texture |
Sky [low] | No shared gradient or tier contract; night-sky.ts draws its own dome | Sky palette and moon values not frozen as data | night-sky.ts dome only | 260 stars, 24 dome segments, shared gradient texture | 3 draw calls, 1 shared canvas texture |
Contact shadows [low] | No low-cost grounding decal for the low tier | Low tier had no shadow-free grounding | none | one shared soft decal per object, no light, no collider | 1 shared texture, 1 transparent plane per object |

## Screenshot validation required

Capture unmodified screenshots at 1366×768 and 1920×1080 of these views. The camera is at the listed position and looks at the target. The factory window stands at the origin, facing +z, centre height 1.45 m:

- Window seat · facing window: position (0, 1.6, -2.2) → look (0, 1.5, 0)
- Window side · three-quarter: position (1.4, 1.6, -1.6) → look (0, 1.5, 0)
- Street · outside the window: position (0.4, 1.6, 2.4) → look (0, 1.5, 0)

Headless checks cannot prove visual correctness: lighting, contrast, bloom and shadows still need Codex browser validation (PENDING_VISUAL_QA).

## Known limitations

- Highlight clipping, crushed blacks and bloom are NOT measured in Node. They need browser pixel analysis.
- Coverage is a conservative triangle-projection estimate (front-facing, clipped to the viewport), not a pixel count.
- Interior room wiring for presets is not on this branch: presets are materialised by applyLightingPreset, and room code calls it.
- The sky gradient and window shaft are procedural. No image assets were added or copied.
- Frame-rate, draw-call and memory figures come from the headless estimate only. They are not GPU measurements.
- Pre-existing, outside lane 12: src/interiors/theatre imports a missing ../../world/prop-instancing module (tsc error). It is not in the build graph.
