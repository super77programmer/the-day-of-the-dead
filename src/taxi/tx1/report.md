# Taxi lane `tx1` — numeric performance & design report

**Lane:** `tx1` — Driving and Fares  
**Path:** `src/taxi/tx1/`  
**Target:** 80 fps on an RTX 5050 desktop at 1366×768 and 1920×1080 (desktop-first).  
**Visual QA:** PENDING_VISUAL_QA (no rendering possible in this sandbox).

## Core loop (replicated from the reference, original code)

Drive → fare call → pickup stop → ride → dropoff → payment → tip, with a fare
timer that can derail a fare into a timer penalty. Plus arcade car physics
(accelerate / brake / steer / handbrake drift / collisions), a chase camera, a
waypoint navigation arrow, scoring (money + tips), and a procedural radio loop.

## Per-frame draw budget (worst case, every instance visible)

| Component | Instances | Draw calls | Geometry | Notes |
|---|---|---|---|---|
| Town buildings | 120 | 1 | BoxGeometry (shared) | InstancedMesh, per-instance colour via `setColorAt` |
| Papel picado flags | 64 | 1 | PlaneGeometry (shared) | InstancedMesh, per-instance colour |
| Marigold blooms | 80 | 1 | SphereGeometry(8,5) (shared) | InstancedMesh |
| Road wheels | 4 | 1 | CylinderGeometry (shared) | InstancedMesh |
| Ground slab + curbs | — | 1 | Merged BoxGeometry | Merged geometry |
| Lane markings | — | 1 | Merged boxes | Merged geometry (dashes + edges) |
| Taxi body | — | 1 | Merged geometry | Merged, vertex-coloured |
| Taxi glass | — | 1 | BoxGeometry | Transparent |
| Passenger (alebrije) | — | 1 | Merged geometry | Merged, shown only aboard |
| Waypoint arrow | — | 1 | Merged cone + cylinder | Ground arrow |
| **Total** | **268 instances** | **≈12 draws/frame** | | |

## Triangle budget (worst case, nothing culled)

Approximately 7,000 triangles across all geometry. In practice far fewer are
drawn because of frustum culling and the 95 m district bounds. An RTX 5050
comfortably processes many millions of triangles per frame, so geometry is not
the bottleneck; draw-call count is, and it is kept to ~12.

## Instancing / merging / culling (perf strategy)

- **Instancing:** buildings, papel picado, marigolds and wheels are each a single
  `InstancedMesh` → one draw call per species regardless of count.
- **Merging:** ground, lane markings, taxi body, passenger and arrow are each one
  merged `BufferGeometry` → one draw call each.
- **Culling:** `frustumCulled = true` + `computeBoundingSphere()` on every
  `InstancedMesh`; scene uses `FogExp2` so distant content fades and is cheap;
  the camera is a chase camera with a bounded 95 m district so distant town
  geometry is never submitted.
- **Lights:** one hemisphere fill + one directional "moon" light with shadows;
  no per-object lights.
- **Pixel ratio:** capped at 1.5× device pixel ratio.

## Expected headroom

Draw calls (~12/frame) and triangles (~7k worst case) are far below the
repo's per-preset draw ceilings (school ≈150, laptop ≈260). The simulation
(car physics, fare machine, radio scheduling) is O(1) per frame and runs in
pure, deterministic TypeScript with no GC pressure hot paths. The lane is
designed to hold 80 fps with large headroom on an RTX 5050 at both 1366×768
and 1920×1080.

## Verification status

- `tsc --noEmit`: green (strict)
- Lane tests (`tests/taxi-tx1.test.mjs`): 12/12 pass
- `npm run build`: pending full re-run
- Full repo test suite: running (background)
- Visual QA: PENDING_VISUAL_QA
