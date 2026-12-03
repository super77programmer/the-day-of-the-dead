# Lane 07 — rooms 19–21 headless report

- **Status:** PENDING_VISUAL_QA
- **Commit:** `d31b1574e9dfbfadcbf643c0709715566e33ceab`
- **Quality:** default world build (quality-specific runtime renderer tiers not independently rendered)
- **Method:** tests/remaster/audit.mjs software z-buffer; bounding boxes and pixel coverage
- **Defects:** 0

## Results

| Room | View | Resolution | Nearest opaque | Mapped pixels | Mapped room surfaces | Largest mesh | Props | Characters | Estimated mesh draws |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|
| 19 | avenue | 1366×768 | 3.68 m | 98.7% | 88.7% | 4.9% | 2802 | 23 | 401 |
| 19 | avenue | 1920×1080 | 3.68 m | 98.6% | 88.7% | 4.9% | 2802 | 23 | 411 |
| 20 | cemetery | 1366×768 | 3.19 m | 91.0% | 98.2% | 8.0% | 1124 | 5 | 199 |
| 20 | cemetery | 1920×1080 | 3.19 m | 91.0% | 98.2% | 8.0% | 1124 | 5 | 203 |
| 21 | tomb | 1366×768 | 1.75 m | 96.9% | 100.0% | 14.4% | 188 | 2 | 97 |
| 21 | tomb | 1920×1080 | 1.75 m | 96.9% | 100.0% | 14.4% | 188 | 2 | 98 |

## Camera anchors

- **avenue**: position [37.1,1.75,-26.8], target [38.33783212147595,1.8452178554981498,-18.896917993653574], FOV 59°
- **cemetery**: position [49.5,1.75,-21], target [57.495211403523754,2.0267573178142837,-21.000000000000004], FOV 58°
- **tomb**: position [65,1.75,-22.25], target [72.05210671404224,0.8684866607447229,-18.577027753103017], FOV 57°

## Defect table

| Room | Baseline defect | Root cause | Before evidence | After evidence | Severity | QA status |
|---|---|---|---|---|---|---|
| 19 avenue | Repetitive flat/unmapped palette; limited crowd and mapped pixels | Palette lacked procedural maps for many wood, foliage, fabric and trim materials | 64% mapped pixels; 5.7% flat max | 99% mapped; 0 detected defects | P2 | PENDING_VISUAL_QA |
| 20 cemetery | Repetitive flat materials and limited mapped surface coverage | Shared palette material treatment | 77% mapped pixels; 4.2% flat max | 91% mapped; 0 detected defects | P2 | PENDING_VISUAL_QA |
| 21 tomb | Empty focal room, low prop density, no characters; camera too close to furnishings | Mausoleum lacked authored occupants and furnishing | 0 characters; 0.23 props/m²; 1.75 m nearest | 2 visible characters; 5.16 props/m²; 0 detected defects | P1 | PENDING_VISUAL_QA |

## Files and tests

Modified: `src/world/materials.ts`, `src/world/sector-bake.mjs`, `src/world/city-of-remembrance.ts`, `tests/wave4-perf.test.mjs`, `package.json`. Added: `tests/remaster/audit.mjs`, `tests/remaster/remaster.test.mjs`, `scripts/remaster/audit-lane-07.ts`, this report. No new dependencies or copied assets. Shared-library dependencies: Three.js and existing world builders/material palette/sector bake.

Acceptance tests: `node --test tests/remaster/remaster.test.mjs`; full audit: `npm run audit:lane-07`. Prior full-suite snapshot: 948 pass, 34 pre-existing failures, none in touched areas; typecheck and production build passed.

## Known limitations and browser QA

No visual pass is claimed. Status is **PENDING_VISUAL_QA** after headless pass. Browser reviewer must capture all camera anchors at 1366×768 and 1920×1080, inspect subject visibility, edges, light/shadow quality and window treatments, and execute the 10-second mouse/tour regression. Performance tiers were not separately benchmarked, and this static headless audit does not prove interaction or collision routes.
