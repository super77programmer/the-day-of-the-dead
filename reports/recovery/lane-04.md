# Lane 04 — World Foundation & Navigation Recovery QA Report

- **Branch:** arena/lane-04-recovery
- **Base commit:** f1fa18df3a168e5ae4704e981e7e5a1cb4f3ee76 (arena/remaster-r45)
- **Viewports:** headless
- **BEFORE defects:** 0
- **AFTER defects:** 0
- **Pass:** true

## Before/After defect table

| Room | Variant | Viewport | Rule | Object | Detail | Severity |
|------|---------|----------|------|--------|--------|----------|
| — | — | — | — | — | CLEAN | — |

## Metrics

| Room | Viewport | Variant | Ground Rects | Area (m²) | Route Positions | Reachable | Blocked | Door Clearances | Failed Doors | Spawn Safe | Colliders |
|------|----------|---------|-------------|-----------|-----------------|-----------|---------|-----------------|--------------|------------|-----------|
| lane-04-world | headless | before | 52 | 6591.37 | 141 | 140 | 0 | 2 | 0 | true | 0 |
| lane-04-world | headless | after | 52 | 6591.37 | 141 | 141 | 0 | 2 | 0 | true | 0 |

## Thresholds
- Player radius: 0.3 m (target 0.25–0.35 m)
- Door clearance min: 0.8 m
- Exterior pathway min: 1.5 m
- Ground eye height: 1.75 m
- Spawn safe margin: 0.5 m

LANE 04 PASS: BEFORE=0 defects, AFTER=0 defects.