# Afterlife scene inventory, version 38 line

Offline **CPU scene counts** only: a 1280 × 720 virtual camera at 58° FOV, hierarchy
visibility and Three.js frustum tests, texture loading stubbed, dormant realm excluded.
This is **not** measured WebGL draw calls, frame rate, frame pacing, startup time, GPU
memory or browser evidence, and no device pixel ratio was measured. Nothing here should
be read as an FPS claim. Reproduce with:

```
node tools/scene-audit.mjs --breakdown
```

Snapshot: `afterlife-v38-inventory.json`. Source line `ccbf40e` on
`arena/49f47b96-the-day-of-the-dead`, which carries version 38's published rendering
policies unchanged: building-culling radius 15, the reduced-motion visibility fixes and
`render-policy.mjs` (Lighter cap 0.85) are all untouched.

`--breakdown` previously crashed on every `afterlife-*` view, so no per-subtree Afterlife
profile existed. That is fixed in `68778df`; the living-world views are byte-identical to
their pre-fix baseline.

## Headline counts

| View | Mesh submissions | Triangles | Geometries | Textures | Camera far |
| --- | ---: | ---: | ---: | ---: | ---: |
| afterlife-arrival | 575 | 776,691 | 377 | 31 | 950 |
| afterlife-concert | 597 | 532,878 | 324 | 18 | 950 |
| afterlife-shop | 644 | 722,840 | 383 | 27 | 950 |

The only Afterlife budget the suite asserts is the Concert view
(`tests/phase15-perf-and-study.test.mjs`: `objs < 1200`, `tris < 650000`). Measured
597 submissions and 532,878 triangles, so roughly 50% and 18% of headroom respectively.
No Afterlife budget is asserted for the arrival or shop views.

`camera far` is 950 on all three views, which means the far plane culls nothing in a realm
about 200 m across. Distance rejection in the Afterlife is done by the realm's own
`visibleBounds` spheres (radius 15 per shop, 42 for the street) rather than by the far
plane. Radius 15 is pinned by `tests/afterlife-building-culling.test.mjs`; lowering it to
8 breaks that test, so it was left alone.

## What is already optimised

Recorded so that a later pass does not redo it or mistake it for waste:

- **Shadows are off throughout.** Every Afterlife subtree reports
  `shadowCastingMeshes: 0`; `afterlife-districts.ts` forces `castShadow=false` and
  `receiveShadow=false` over every group it builds.
- **The street is one merged batch per material.** `Calle de los Espíritus` holds 200,758
  triangles in 39 direct children, of which 33–36 survive the frustum. The two largest are
  single merged batches of 38,464 and 28,704 triangles.
- **Repeated decoration is instanced, not duplicated.** 5,150 petals across three
  `InstancedMesh` submissions (3,200 centreline carpet, 1,200 doorway trails, 750 secondary
  carpet) at 8 triangles each; `Cempasúchil blooms` as 2 × 171 instances at 120 triangles;
  `InstancedMesh` accounts for 26–29% of view triangles in 20–29 submissions.
- **Characters are LOD-proxied.** `crowd-lod.ts` bakes a rest-pose `Distance proxy` per
  rig, so a distant shopkeeper costs one 8,072-triangle submission instead of roughly forty
  animated ones. The proxy is not extra geometry — it is the same triangles in one call.
- **Transparency is rare.** At most one transparent mesh per major subtree.

## Cost of restoring the courtyard bougainvillea planters

Commit `ccbf40e` fixed a NaN placement that had left both planters rendering nowhere while
still being traversed and submitted. Making them actually visible is measurable:

| View | Submissions | Triangles |
| --- | ---: | ---: |
| afterlife-arrival | 573 → 575 | 774,543 → 776,691 (+2,148) |
| afterlife-concert | 597 → 597 | 532,878 → 532,878 (unchanged) |
| afterlife-shop | 637 → 644 | 712,484 → 722,840 (+10,356) |

Both planters fall outside the Concert frustum, so the asserted budget is unaffected. About
5,178 triangles each, nearly all of it the 357 merged blossom meshes per planter. This is
authored content that was silently absent, restored rather than added; if the corner
planters are judged too expensive, the blossom count is the place to reduce, and that is a
visual decision.

## Remaining draw-call opportunity — recorded for AI 2, not changed here

The gap worth attention is submissions against **distinct materials**. Every Afterlife
submission carries exactly one material group, so a subtree using 27 materials across 203
submissions is issuing 203 calls where static same-material geometry could in principle be
merged toward 27:

| View | Subtree | Submissions | Distinct materials | Ratio |
| --- | --- | ---: | ---: | ---: |
| afterlife-concert | Grand Afterlife Plaza | 432 | 31 | 13.9× |
| afterlife-shop | World of the Dead Arrival Terrace | 203 | 27 | 7.5× |
| afterlife-arrival | Grand Afterlife Plaza | 167 | 27 | 6.2× |
| afterlife-shop | Grand Afterlife Plaza | 165 | 27 | 6.1× |
| afterlife-arrival | World of the Dead Arrival Terrace | 144 | 24 | 6.0× |
| afterlife-shop | Florería Cempasúchil | 50 | 30 | 1.7× |
| afterlife-shop | Calle de los Espíritus | 33 | 28 | 1.2× |

The two largest — the Grand Afterlife Plaza and the Arrival Terrace — are the concert stage
and the arrival/Abuela features, which AI 2 owns. They are measured and recorded here rather
than restructured. The 432-submission Plaza in the Concert view is the single biggest
submission count in any Afterlife view and is the most promising target.

Two honest caveats on that ratio. It is an upper bound on what merging could remove, not a
forecast: animated parts must stay separate, the Plaza holds dancers, musicians and
fireworks, and `crowd-lod.ts` already proxies distant characters, so the achievable
reduction is somewhere below 432 − 31. And submission counts here are CPU inventory, not
renderer draw calls, so no frame-time saving can be inferred from them.

The shop interiors and the street are already close to 1:1 submissions-to-materials, so
there is little left to win there without restructuring working batching.

## Verification status

`node tools/scene-audit.mjs` and `--breakdown` both exit 0 on all ten views.
`npm run audit:world` passes all five world audits, and
`tests/world-verification.test.mjs` drives them from `npm test` so a geometry change cannot
silently invalidate the baked petals. `tests/phase15-perf-and-study.test.mjs` passes with
the Concert budget unchanged.

No browser is available in this environment: Chromium cannot be installed
(`cdn.playwright.dev` is not reachable), so there are **no screenshots, no measured frame
times and no visual confirmation** of anything in this document. Every number here is a
CPU-side count.
