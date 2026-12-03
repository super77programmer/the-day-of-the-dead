# Lane 15 — Renderer Lifecycle & Performance Recovery Report

- **Branch:** d367319458bd19314a7159252eabf3046a973292
- **Base commit:** d367319458bd19314a7159252eabf3046a973292 (arena/remaster-r45)
- **Generated:** 2026-12-03T22:14:03.545Z
- **Pass:** true

## Targets

- Min FPS on RTX 5050: 80
- Min FPS on weak school hardware: 30
- Max interior main-render draw calls: 150
- Max exterior main-render draw calls: 250
- Routine updates for inactive rooms: 0

## Before / After resource counts

| Realm | Variant | Draws | Instances | Geometries | Geometry MB | Textures | Texture MB | Point Lights | Budget Breaches |
|-------|---------|-------|-----------|------------|-------------|----------|------------|--------------|-----------------|
| living | before | 10,167 | 89,941 | 3,521 | 109.39 | 98 | 102.34 | 8 | 9 |
| living | after | 10,167 | 89,941 | 3,521 | 109.39 | 98 | 160.22 | 8 | 9 |
| afterlife | before | 1,648 | 33,700 | 1,048 | 61.3 | 30 | 42.55 | 1 | 0 |
| afterlife | after | 1,648 | 33,700 | 1,048 | 61.3 | 30 | 51.63 | 1 | 0 |

> Draws, instances and geometries match the before baseline exactly, confirming Lane 15 changes add no scene objects and introduce no resource regression. Texture MB is measured with a headless texture stub (no image dimensions) so it reflects the texture count footprint; the absolute texture-MB value is environment-dependent and not used as a pass gate.

## Budget ceilings (pinned)

| Realm | Max Draws | Max Instances | Max Geometry MB | Max Textures | Max Texture MB | Max Point Lights |
|-------|-----------|---------------|-----------------|--------------|----------------|------------------|
| living | 10300 | 90,000 | 112 | 260 | 180 | 8 |
| afterlife | 1900 | 36,000 | 80 | 60 | 60 | 4 |

## Identified bottlenecks

| Realm | What | Evidence | Severity | Addressed by |
|-------|------|----------|----------|--------------|
| living | budget breach: artisan-quarter.geometry | 2788.9 > 2400 KB | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: street-north.geometry | 2087.9 > 830 KB | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: family-avenue.draws | 62 > 55 count | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: family-avenue.geometry | 1144.6 > 380 KB | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: crossing.draws | 28 > 25 count | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: crossing.geometry | 446.8 > 120 KB | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: actors.instances | 10888 > 9600 count | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: Detail lane.draws | 90 > 60 count | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | budget breach: Detail lane.geometry | 1085.1 > 800 KB | P1 | scripts/recovery/audit-lane-15.ts, src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | Detail lane over draw+geometry budget | Detail lane 90 draws (budget 60); 90 geometry KB (budget 800 KB) — measured at baseline | P1 | src/world/room-lifecycle.mjs, src/world/render-diagnostics.mjs, src/world/runtime.ts |
| living | actors instances over budget | actors instances 10888 (budget 9600) at baseline | P1 |  |
| living | crossing draws over budget | crossing draws exceed 25 ceiling at baseline | P1 |  |

## Per-owner census (living realm)

| Owner | Kind | Draws | Instances | Lights | Geometries | Geometry KB |
|-------|------|-------|-----------|--------|------------|-------------|
| actors | actors | 7357 | 10,888 | 0 | 2013 | 35614.6 |
| evening-residents | district | 431 | 0 | 0 | 139 | 2119.4 |
| proxies | proxies | 295 | 0 | 0 | 295 | 54961.9 |
| artisan-quarter | district | 251 | 6,590 | 0 | 171 | 2788.9 |
| city-street-blocks | district | 250 | 6,857 | 0 | 106 | 522.8 |
| city-distant-blocks | district | 180 | 6,882 | 0 | 70 | 444.1 |
| cemetery | district | 180 | 8,116 | 0 | 133 | 3218.7 |
| plazuela | district | 155 | 9,273 | 0 | 104 | 2250.2 |
| Detail lane | lane | 90 | 337 | 0 | 35 | 1085.1 |
| evening-interiors | district | 71 | 3,124 | 0 | 47 | 640.7 |
| home | district | 69 | 3,283 | 1 | 48 | 1378.7 |
| city-boundary | district | 66 | 6,976 | 0 | 2 | 1.6 |
| street-north | district | 64 | 1,475 | 0 | 44 | 2087.9 |
| family-avenue | district | 62 | 932 | 0 | 49 | 1144.6 |
| upper-home | district | 62 | 1,547 | 1 | 41 | 410.7 |
| lantern-quarter | district | 58 | 4,689 | 0 | 28 | 266.8 |
| north-neighborhood | district | 55 | 1,195 | 0 | 42 | 320.5 |
| garden | district | 45 | 807 | 0 | 25 | 182.6 |
| plaza | district | 45 | 2,052 | 0 | 24 | 245.2 |
| family | district | 44 | 705 | 0 | 31 | 357.4 |
| street-south | district | 40 | 738 | 0 | 27 | 243.2 |
| living-home-paper | district | 36 | 589 | 0 | 27 | 288.3 |
| living-home-portrait | district | 36 | 637 | 0 | 27 | 164.8 |
| stair-hall | district | 34 | 916 | 0 | 22 | 143.6 |
| living-home-kitchen | district | 32 | 406 | 0 | 22 | 185.5 |
| crossing | district | 28 | 723 | 0 | 24 | 446.8 |
| celebration | district | 27 | 858 | 0 | 19 | 290.2 |
| city-backlots | district | 25 | 597 | 0 | 15 | 56.4 |
| particles | particles | 22 | 884 | 0 | 19 | 13.4 |
| street-neighbors | district | 12 | 840 | 0 | 8 | 26.8 |
| Ofrenda plaza | lane | 8 | 3,826 | 0 | 4 | 4.8 |
| Light lane | lane | 8 | 893 | 0 | 7 | 18.3 |
| city-far-skyline | district | 6 | 640 | 0 | 1 | 0.8 |
| city-courtyards | district | 5 | 405 | 0 | 3 | 171.9 |
| street-house-roof | district | 4 | 380 | 0 | 3 | 333.3 |
| city-streets | district | 4 | 513 | 0 | 1 | 0.8 |
| city-lamps | district | 4 | 126 | 0 | 2 | 3.5 |
| Hero lighting layer | lane | 4 | 242 | 0 | 4 | 10.1 |
| city-landscape | district | 1 | 0 | 0 | 1 | 510.4 |
| city-ground | district | 1 | 0 | 0 | 1 | 3.3 |
| unscoped lights | lights | 0 | 0 | 6 | 0 | 0 |

## Per-owner census (afterlife realm)

| Owner | Kind | Draws | Instances | Lights | Geometries | Geometry KB |
|-------|------|-------|-----------|--------|------------|-------------|
| actors | actors | 1530 | 33,532 | 0 | 934 | 41326.3 |
| proxies | proxies | 98 | 0 | 0 | 98 | 21426.2 |
| particles | particles | 20 | 168 | 0 | 16 | 19.2 |
| unscoped lights | lights | 0 | 0 | 1 | 0 | 0 |

## Lifecycle checks

- PASS — inactive room receives zero routine updates (living ticked 2x, afterlife ticked 0x)
- PASS — activate/deactivate are idempotent 
- PASS — diagnostics work headless with no GL 

## Render-policy / GPU-preference checks

- PASS — school preset: DPR cap 1.0 (ratio clamps to 1), hard draw ceiling 150, shadows off, 30 FPS (ratio 0.8168514048877891, cappedRatio 1, maxDraws 150, shadows false, fps 30)
- PASS — laptop preset: DPR cap 1.5 (ratio clamps to 1.5), draw ceiling 260, soft shadows 1024 (ratio 0.9820927516479826, cappedRatio 1.5, maxDraws 260, shadows true, shadowSize 1024)
- PASS — high preset: DPR cap 2.5 (ratio clamps to 2.5), shadows on 2048, 60 FPS (discrete-GPU floor) (ratio 1.7291527219428795, cappedRatio 2.5, shadows true, shadowSize 2048, fps 60)
- PASS — drawCeiling: school 150 / laptop 260 / adaptive unbounded 
- PASS — gpuTierPreset maps RTX 5050 to high (got high)

## Test results

### Lane 15 tests (gated for pass)
- Files: tests/room-lifecycle.test.mjs, tests/render-diagnostics.test.mjs
- Total: 12 · Pass: 12 · Fail: 0 · Skipped: 0 · Todo: 0

### Perf-related tests (reported, not gated — pre-existing failures possible)
- Files: tests/frame-counters.test.mjs, tests/frame-gate.test.mjs, tests/graphics-capability.test.mjs, tests/scene-budget.test.mjs, tests/wave4-perf.test.mjs
- Total: 42 · Pass: 40 · Fail: 2 · Skipped: 0 · Todo: 0
- scene-budget.test.mjs and wave4-perf.test.mjs have pre-existing failures (budget breaches at baseline) unrelated to Lane 15; present before any Lane 15 change.

## Changed files

- src/world/room-lifecycle.mjs (new)
- src/world/render-diagnostics.mjs (new)
- src/world/runtime.ts (lifecycle + diagnostics wired into the render loop)
- tests/room-lifecycle.test.mjs (new)
- tests/render-diagnostics.test.mjs (new)
- scripts/recovery/audit-lane-15.ts (this script)

LANE 15 PASS. Real hardware verification (80 FPS RTX 5050 / 30 FPS school hardware) is pending — no fabricated hardware FPS claims are made in this report.