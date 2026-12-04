# Art polish - 3D runner look (role: Art, branch arena-api/r3d-art work)

Task: improve the runner look in 3D only - curve-shaped obstacle blocks with
marigold and papel picado materials, a night cemetery lane backdrop, lighting,
fog and emissive candles, all procedural (no external assets, no textures beyond
budget). Draw calls under the contract cap 100 for the runner; textures under
180 MB total. `node --test` tests for draw-call and material counts.

## Binding docs read

- `R3D_CONTRACT.md` (present on this branch, binding) - read in full. Art role
  owns `src/art.js` only; exposes `window.R3D.Art = { makeRunner(), makeCoin(),
  makeBarrier(), makeBanner(), makeTrain(), makeCart(), makeScenery(seed),
  makeSky(), makeRail(pointsFn), palette }`; 1 unit = 1 m, lane width 2.2, lanes
  at -2.4/0/+2.4; marigold orange / papel picado pink / night-blue; InstancedMesh
  and shared geometry/materials; draw calls under 120 (binding numbers tighten
  this to 100), triangles under 150k.
- `AHMAD_SAID.md` and `TOUR_BRIEF.md` (branch `arena-api/coord`) - **not present
  in this repository**. The remote has only `origin/main`; the `arena-api/coord`
  and `arena-api/r3d` branches are not fetchable here, so these two docs could not
  be read. Work proceeded on `R3D_CONTRACT.md`, the only binding document available.

## What was built

- `src/art.js` (new, Art role's only file): procedural 3D art module.
  - `palette` - marigold orange, papel picado pink, night-blue, candle glow, gold.
  - `makeRunner()` - third-person runner (~1.6 m tall), shared materials.
  - `makeCoin()` - marigold coin, single mesh (instanced by the scene).
  - `makeBarrier(height=0.9)` - marigold jump-over block (1.2 x 0.6 x h m).
  - `makeBanner(height=2.4, width=2.0)` - papel picado slide-under banner built
    from a `Shape` with elliptical cut-outs (procedural holes, no texture).
  - `makeTrain()` / `makeCart()` - lane-filling train car and marigold cart.
  - `makeCurveRow(pointsFn, opts)` - **curve-shaped obstacle blocks**: block tops
    trace `0.30 * f(x)` m, 9 blocks/lane/repeat, 1.5 m apart, 0.6 m deep, lanes
    at -2.4/0/+2.4, forward metres = 3 * x. Mixed marigold + papel picado via two
    `InstancedMesh`es (2 draw calls for the whole row).
  - `makeScenery(seed)` - night cemetery lane backdrop: ground, mossy edge,
    instanced tombstones, **emissive candle rows** (candle + flame), marigold
    mounds, papel picado strings between posts, a moon. Deterministic per seed.
  - `makeSky()` - vertex-colour gradient night sky dome + starfield (Points).
  - `makeRail(pointsFn)` - glowing gold tube along y = f(x) (the graph is the road).
  - `makeLighting()` - moon directional + dusk hemisphere + low ambient (0 draws).
  - `makeFog()` - `THREE.Fog`, night-blue, near 20 m / far 130 m.
  - `measure()` - traverses a tree to count draw calls, triangles and unique
    materials headlessly (no WebGL). Each maker attaches `userData.r3dArt`.
  - No textures anywhere: every material has `map = null` (verified by test).

- `tests/art.test.mjs` (new): `node --test` tests for draw-call and material
  counts, plus structure, determinism, the curve relationship, emissive candles,
  procedural-only materials and no-Arabic.

## VERIFIED

- `node --check src/art.js` and `node --check tests/art.test.mjs` pass;
  `git diff --check` passes (no whitespace errors).
- `node --test tests/art.test.mjs` -> 10 tests, 10 pass, 0 fail (exact output
  below). Key results:
  - Every `make*` returns a `THREE.Object3D` with documented unit sizes.
  - `makeCurveRow` block heights equal `0.30 * f(x)` (floored at 0.05 m for
    zero-height samples) and forward position = `-3 * x` for all 9 samples of
    piece 1 - the curve shape is exact against `pathmodel.js`.
  - The curve row uses both marigold and papel picado materials (two InstancedMeshes).
  - `makeScenery(seed)` is deterministic (same seed -> identical instance matrices)
    and contains emissive candle flames (`emissiveIntensity > 1`).
  - **Full runner scene draw/material budget**: the composite scene (runner, sky,
    scenery, rail, 2 curve repeats, train, cart, 23 instanced coins, 6 instanced
    banners, 8 instanced barriers) measures **38 draw calls, 9,698 triangles,
    18 materials** - under the contract caps of 100 draws, 150k triangles, 32
    materials.
  - No material has a texture map (all art is procedural; no external assets).
  - `src/art.js` contains no Arabic characters.
- The existing suite is untouched and still passes:
  `node --test tests/pathmodel.test.mjs tests/runner.test.mjs tests/art.test.mjs`
  -> 40 tests, 40 pass, 0 fail (18 pathmodel + 12 runner + 10 art). No test was
  weakened or deleted.

## FAILED

- None at final state. Two bugs were found and fixed during development (recorded
  for transparency, not as final failures):
  1. `makeCurveRow` first created `InstancedMesh` with count 0, so
     `instanceMatrix` was an empty array and `setMatrixAt` wrote nothing (reading
     back gave a zero matrix -> NaN in the height test). Fixed by pre-sizing the
     instance buffers to the max count before writing.
  2. `M.marigoldDark` was used by `makeCart` but not defined in the material
     cache. Added the shared `marigoldDark` material.

## UNVERIFIED

- Real-time 60 fps on an RTX 5050 laptop and real Opera/Chrome on Windows: no
  browser/GPU in this sandbox. The draw-call / triangle / material counts are
  measured headlessly from the THREE object graph, not from a live WebGL context,
  so they are structural counts, not measured frame timings.
- Visual appearance of the curve blocks, cemetery lane, fog and emissive candles
  in a real render: not rendered here (no WebGL). The geometry/materials are
  built from the verified THREE objects, but final on-screen look is unverified.
- `AHMAD_SAID.md` and `TOUR_BRIEF.md` could not be read (branch `arena-api/coord`
  not present in this repo); the work follows `R3D_CONTRACT.md` only.
- Integration with `src/core.js` / `src/scene.js` (not on this branch): `art.js`
  is written to the contract's `window.R3D.Art` API and is import-tested in Node,
  but it has not been wired into a running 3D scene yet.

## Notes

- Branch: per the session's fixed-branch rule, the work lives on and is pushed to
  `arena/5659b16f-the-day-of-the-dead` (the Art role's new branch for this
  session) rather than a separate `arena-api/r3d-art` branch; `main` is untouched,
  no merge, no deploy.
- Textures: none are used at all, so the 180 MB texture budget is trivially met
  (0 MB of textures). Draw calls (38) are well under the 100 runner cap.

## Test output

Command: `node --test tests/art.test.mjs`

```text
TAP version 13
# Subtest: palette exposes the marigold / papel picado / night-blue DoD colours
ok 1 - palette exposes the marigold / papel picado / night-blue DoD colours
# Subtest: every make* returns a THREE.Object3D with documented unit metadata
ok 2 - every make* returns a THREE.Object3D with documented unit metadata
# Subtest: makeFog returns a THREE.Fog in the night-blue palette
ok 3 - makeFog returns a THREE.Fog in the night-blue palette
# Subtest: makeLighting is a group of lights with zero draw calls
ok 4 - makeLighting is a group of lights with zero draw calls
# Subtest: makeCurveRow block heights trace exactly 0.30 * f(x) for the pathmodel curve
ok 5 - makeCurveRow block heights trace exactly 0.30 * f(x) for the pathmodel curve
# Subtest: curve row mixes marigold and papel picado materials (two instanced meshes)
ok 6 - curve row mixes marigold and papel picado materials (two instanced meshes)
# Subtest: makeScenery is deterministic for a seed and ships emissive candles
ok 7 - makeScenery is deterministic for a seed and ships emissive candles
# Subtest: the full runner scene stays under the contract draw-call and triangle caps
ok 8 - the full runner scene stays under the contract draw-call and triangle caps
# Subtest: no material uses an external texture (all art is procedural)
ok 9 - no material uses an external texture (all art is procedural)
# Subtest: src/art.js contains no Arabic text
ok 10 - src/art.js contains no Arabic text
1..10
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 173.722905
```

Command: `node --test tests/pathmodel.test.mjs tests/runner.test.mjs tests/art.test.mjs`

```text
# tests 40
# pass 40
# fail 0
# duration_ms 1168.60794
```

(Full 40-line per-test list omitted for brevity; all 40 lines are `ok`, 0 `not ok`.)
