# Lane 01 — Rooms 01–03 headless audit

**Implementation SHA:** `e7e2a013b572e2ad9ca1bc942dcdbb13baad9575`  
**Audit status:** `HEADLESS_PASS` for the isolated room modules  
**Visual status:** `PENDING_VISUAL_QA`  
**Seed:** deterministic procedural surface seeds 352, 353 and 354  
**Units:** metres; room heights and camera coordinates are world-space metres.

## Scope and important limitation

This lane adds independent room factories under `src/remaster/rooms/01-03/` and tests/audit under the lane-owned paths. Per the ownership boundary, it does not edit the global scene registry, existing legacy room factories, camera controls, or `src/main.ts`. **The remastered rooms are not wired into the live tour.** The integrator must map them to the intended legacy room IDs and register/load them before they can replace the current rooms.

The current checkout does not expose a stable mapping from HUD counter positions 01–03 to three independently buildable legacy room roots with their default camera anchors. Therefore a valid per-room legacy baseline could not be produced. The earlier whole-neighborhood proxy audit is not a comparable baseline and is intentionally excluded rather than presented as room measurements.

## Before / after defect table

| Room | Defect | Baseline measurement | Remaster measurement | Severity | Headless status | Required visual proof |
|---|---|---:|---:|---|---|---|
| 01 Family Room | Per-room legacy scene/camera mapping unavailable | `BLOCKED_BY_DEPENDENCY` | 0 audited defects; 0 meshes within 0.75 m; 0% near-foreground coverage; focal ray grid 100% | P1 baseline unknown | Pass (isolated module) | Browser capture at both sizes after integration |
| 02 Bedroom | Per-room legacy scene/camera mapping unavailable | `BLOCKED_BY_DEPENDENCY` | 0 audited defects; 0 meshes within 0.75 m; 0% near-foreground coverage; focal ray grid 100% | P1 baseline unknown | Pass (isolated module) | Browser capture at both sizes after integration |
| 03 Room of Remembrance | Per-room legacy scene/camera mapping unavailable | `BLOCKED_BY_DEPENDENCY` | 0 audited defects; 0 meshes within 0.75 m; 0% near-foreground coverage; focal ray grid 100% | P1 baseline unknown | Pass (isolated module) | Browser capture at both sizes after integration |

The zero after-count applies to the **isolated lane scenes and structural audit only**, not to the live game. The audit’s conservative foreground estimate is a 40×24 screen grid over objects with nearest surfaces within 1.5 m; focal visibility uses 25 rays. This is not a rendered object-ID mask or a visual-review result.

## Per-room default camera and composition

| Room | Position (m) | Target (m) | FOV / near | Focus |
|---|---|---|---|---|
| 01 Family Room | `(0, 1.66, 3.05)` | `(-0.9, 1.42, -1.55)` | `58° / 0.06 m` | shared family-ofrenda / conversation area |
| 02 Bedroom | `(0, 1.66, 2.8)` | `(-0.7, 1.34, -1.55)` | `58° / 0.06 m` | low carved bed; wardrobe kept to side wall |
| 03 Room of Remembrance | `(0, 1.66, 2.9)` | `(0, 1.5, -1.65)` | `58° / 0.06 m` | framed remembrance portrait and candle altar |

Horizontal roll is zero in the authored camera model. Codex screenshot requests should use these exact camera anchors at 1366×768 and 1920×1080 after the integrator wires the scenes.

## Implementation summary

- Three individually composed room modules with purposeful family, bedroom, and remembrance layouts; original low-poly furniture silhouettes and modeled construction details.
- Deterministic 256×256 procedural plaster, wood, ceramic/tile, fabric and detail maps; materials use shared cached resources.
- Framed twilight windows with glazing/view treatment, sill, curtains and warm bounce; warm key plus cool ambient fill; a single shadow-casting directional light on high and no shadow-map light on low.
- Characters have named eyes, pupils, brows, nose, mouth, hair/headwear, clothing, hands and feet; elder and child body variants are supported.
- Semantic room objects, focal interaction targets, contact-shadow proxies, one instanced cushion batch, explicit high/low resource limits and deterministic seeds.

## Audit outputs

- `reports/remaster/lane-01.json` — machine-readable 12-row audit (3 rooms × 2 aspects × 2 quality tiers).
- `scripts/remaster/audit-lane-01.ts` — writes the report using the test audit implementation.
- `tests/remaster/lane-01/audit.mjs` — headless Three.js scene projection, clearances, semantic grouping, focal-ray grid, material and budget counters.
- `tests/remaster/lane-01/audit.test.mjs` — five lane-specific tests.

## Validation

- `npm run check`: passed.
- `node --test tests/remaster/lane-01/audit.test.mjs`: 5/5 passed.
- `node scripts/remaster/audit-lane-01.ts`: `HEADLESS_PASS`, 12 audit rows, zero isolated-lane structural defects.
- `npm run build`: passed (existing CSS syntax and large-chunk warnings remain).
- Full `npm test`: **failed on the latest base**: 948 passed, 34 failed, 1 skipped, 3 todo. Visible failures include `tests/afterlife-district-landmarks.test.mjs` (missing expected profile data) and `tests/world-verification.test.mjs` (unreachable lantern-court hotspot); these are outside Lane 01 ownership and were not modified.

## Integration instructions and remaining QA

1. Integrator confirms the exact legacy room IDs and educational interactions for HUD slots 01–03.
2. Integrator wires the factories into the lazy room registry; keep only the active room mounted and stop updates when inactive. Shared procedural materials/textures should remain cached across room visits.
3. Verify existing exits, persistence, academic tour, free roam and all-24 room counter after wiring.
4. Capture each default view at both desktop resolutions; compare projected masks against the headless estimates, inspect texture identity and lighting, and run the 10-second mouse/tour-reset regression.
5. Benchmark high on the RTX 5050 reference and low on the school-PC reference. Headless budgets are estimates, not measured GPU performance.

**Visual quality, live integration, live interactions, all-24-room regression, screenshots and hardware performance remain pending.**
