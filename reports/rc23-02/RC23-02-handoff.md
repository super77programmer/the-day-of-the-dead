# RC23-02 — Integration handoff (Lead Integrator)

Candidate named **RC23-02**. This is NOT V23.

## Identity

- NEW EXACT SHA: `c97c7316f696e88b176fe5140c97f62e2eb857ea` (this branch tip; RC23-02 candidate build)
- BASELINE SHA: `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb` (RC23-01)
- Branch: `arena/a1edd749-the-day-of-the-dead` (pushed only; no main merge, no publish)

## Root cause of the QA/production discrepancy

RC23-01's QA path and the production Academic Tour resolved scenes through **two different code
paths**: the QA hook selected/constructed its scene content and cameras independently of the
runtime's scene-resolution, and it captured at `frame=1` before the destination's scene-activation
step had run (world update, culling, activation state, lighting state). The capture therefore
measured an unactivated, differently-composed diagnostic scene — sparse draws/meshes on market,
workshop, kitchen, preparation, tombs, graves and a navy-void garden were artifacts of *what the
hook looked at and when*, not of the production factories themselves.

Unification: both paths now resolve through one authoritative production resolver and shared
factory/lighting helpers in `src/world/production-scene.ts`
(`resolveProductionStop`, `createProductionLivingScene`, `createProductionLighting`,
`createProductionAfterlifeScene`, `createProductionAfterlifeLighting`); `src/world/runtime.ts`
routes through the same helpers. The QA hook (`src/qa-screenshot.mjs`) may control timing, seed,
quality tier and camera selection only. It runs the production scene-update/activation step,
validates root + camera + lighting, performs one warm-up render, then captures the first *ready*
frame. Readiness states are explicit: `LOADING → READY | FAILED` (a timeout or any failed
precondition yields FAILED — never a false PASS).

## Gate results

- REGISTERED STOPS: **24/24** (`src/world/journey.mjs` stop IDs, distinguished from room/chapter IDs)
- SUCCESSFULLY CONSTRUCTED STOPS: **24/24** (all READY with completed render in real browser)
- CORRECTLY WIRED REMASTER FACTORIES: **24/24** (all stops resolve to the shared production
  neighborhood factory that contains the lane-remastered rooms; verified by test and real render)
- QA/PRODUCTION FACTORY EQUIVALENCE: **24/24** (test-asserted id/source/root/location/camera
  equality between `runQA` and `resolveProductionStop`)
- REAL-BROWSER POPULATED SCENES: **24/24** (see audit table; screenshots in `reports/rc23-02/screenshots/`)
- KNOWN BLANK OR MALFORMED STOPS: **zero**. Eight composition-review notes are recorded in the
  manifest (near-lens residents at west-study/celebration/plaza, threshold gate-base tiles,
  market facade-forward framing, avenue near-foreground edge, opera facade relief/billboard,
  opera-interior sparse foreground). None are blank or malformed; they are follow-up polish items.
- OPERA: verified through its **actual production factory** (`world-of-the-dead`) via the
  QA-accessible landmark selector `?qa=1&landmark=opera-exterior|opera-interior` (production
  landmark metadata in `src/world/production-scene.ts`). Exterior anchor corrected to the
  fixture-proven camera `[60,88.5,-84] → [60,84,-118.5]`. Normal player route documented:
  afterlife map drawer "World of the Dead · City & Grand Opera" → `enterOtherWorld('foyer' | 'concert' | …)`
  (`underworldOrder` in `src/main.ts`, afterlife place IDs in `src/world/afterlife-places.mjs`).
- EXISTING GOOD SCENES: **preserved** (family, playroom, celebration, avenue, cemetery compositions
  visually confirmed unchanged in `reports/rc23-02/screenshots/`)
- BUILD IDENTITY: exact candidate SHA above; `npm run check` and `npm run build` pass on it.

## Complete 24-stop audit table

Real Chromium (SwiftShader software WebGL) via `scripts/rc23-02-browser-sweep.mjs`; draw calls are
`renderer.info.render` after one completed ready render of the intended frame (shadow map disabled
in the QA instrument, so counts are main-render calls; the manifest records
`drawCallsSource`). "Anchor" = tour-definition content-anchor matched among visible semantic IDs
(* = production geometry at this stop is intentionally unnamed — interiors/tomb sets; content
verified by screenshot review).

| Stop | Location ID | Factory | Ready | Renderables | Visible | Browser draws | Triangles | Camera (pos → target) | Anchor | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| threshold | living/threshold | living-neighborhood | READY | 2474 | 1686 | 1514 | 1354046 | [ 0, 2.65, 7.9 ] → [ 0, 2.3464213446238356, -0.09423792490566285 ] | yes | PASS (review) |
| street | living/street | living-neighborhood | READY | 10294 | 2306 | 2858 | 1919252 | [ 0, 1.75, -9.5 ] → [ 0, 2.105204908965763, -17.49211045172967 ] | yes | PASS |
| home | living/home | living-neighborhood | READY | 10294 | 1918 | 2299 | 1390658 | [ -7.1, 1.75, -21 ] → [ -15.099527452080274, 1.8369513853486987, -21 ] | yes | PASS |
| music-salon | living/music-salon | living-neighborhood | READY | 10294 | 1969 | 2380 | 1436868 | [ -4.65, 1.75, -13 ] → [ -12.483733202408978, 0.24351284569058107, -13.602594861723766 ] | yes | PASS |
| hearth-parlor | living/hearth-parlor | living-neighborhood | READY | 10305 | 1218 | 1588 | 1172110 | [ -15.2, 1.75, -18.3 ] → [ -22.972596986073572, 1.4690627595395094, -20.17291493640327 ] | yes | PASS |
| family | living/family | living-neighborhood | READY | 10305 | 1628 | 765 | 893466 | [ -10.5, 1.75, -13.8 ] → [ -10.500000000000002, 0.7873490598461015, -5.858129743730334 ] | yes | PASS |
| playroom | living/playroom | living-neighborhood | READY | 10305 | 1470 | 1842 | 1185008 | [ -18.25, 5.05, -9.65 ] → [ -24.1535617692206, 3.6950841841133037, -14.876103861277253 ] | yes | PASS |
| west-study | living/west-study | living-neighborhood | READY | 10317 | 479 | 759 | 832444 | [ -24.6, 5.05, -12.2 ] → [ -30.328544296020723, 2.390318719704665, -7.28981917483938 ] | yes | PASS (review) |
| overlook | living/overlook | living-neighborhood | READY | 10317 | 5943 | 6383 | 3051365 | [ -13.65, 5.05, -14.7 ] → [ -5.934620758780692, 2.9544648974466083, -14.985754786711825 ] | no* | PASS |
| celebration | living/celebration | living-neighborhood | READY | 10328 | 1439 | 1776 | 1197130 | [ -14, 1.75, -28.8 ] → [ -21.97095890362907, 1.989128767108872, -28.162323287709672 ] | yes | PASS (review) |
| plazuela | living/plazuela | living-neighborhood | READY | 10328 | 689 | 948 | 792424 | [ -32.8, 1.75, -29 ] → [ -40.679362108820726, 1.6808827885191164, -27.617655770382324 ] | yes | PASS |
| plaza | living/plaza | living-neighborhood | READY | 10328 | 834 | 1138 | 917634 | [ 0.4, 1.75, -36.6 ] → [ 0.06069105246123074, 2.3013770397504976, -44.57376026716104 ] | yes | PASS (review) |
| crossing | living/crossing | living-neighborhood | READY | 10328 | 3913 | 4339 | 2092096 | [ 21, 1.75, -51.5 ] → [ 28.714239937030896, 3.263177833802214, -50.01649231980175 ] | yes | PASS |
| market | living/market | living-neighborhood | READY | 10328 | 3647 | 3002 | 2027543 | [ 35, 1.75, -47.6 ] → [ 35, 3.4473017701304935, -39.782125180004996 ] | yes | PASS (review) |
| artisan-courtyard | living/artisan-courtyard | living-neighborhood | READY | 10328 | 1425 | 1695 | 978662 | [ 52.2, 1.75, -45.2 ] → [ 59.28057741783238, 2.3898112124547333, -48.868250951407134 ] | yes | PASS |
| workshop | living/workshop | living-neighborhood | READY | 10328 | 4017 | 4500 | 2368638 | [ 25.8, 1.75, -28.1 ] → [ 17.828990961750904, 1.0695480089299552, -28.1 ] | yes | PASS |
| kitchen | living/kitchen | living-neighborhood | READY | 10328 | 5085 | 4381 | 2331416 | [ 25.8, 1.75, -21.4 ] → [ 17.828990961750904, 1.0695480089299552, -21.4 ] | yes | PASS |
| preparation | living/preparation | living-neighborhood | READY | 10328 | 4613 | 3904 | 2113210 | [ 25.8, 1.75, -13.9 ] → [ 17.828990961750904, 1.0695480089299552, -13.899999999999999 ] | yes | PASS |
| avenue | living/avenue | living-neighborhood | READY | 10339 | 1180 | 1492 | 1019847 | [ 37.1, 1.75, -26.8 ] → [ 38.33783212147595, 1.8452178554981498, -18.896917993653574 ] | yes | PASS (review) |
| cemetery | living/cemetery | living-neighborhood | READY | 10339 | 730 | 1032 | 986098 | [ 49.5, 1.75, -21 ] → [ 57.495211403523754, 2.0267573178142837, -21.000000000000004 ] | yes | PASS |
| tomb | living/tomb | living-neighborhood | READY | 10339 | 142 | 363 | 582944 | [ 65, 1.75, -22.25 ] → [ 72.05210671404224, 0.8684866607447229, -18.577027753103017 ] | yes | PASS |
| tombs | living/tombs | living-neighborhood | READY | 10294 | 2530 | 2901 | 1598716 | [ 61.25, 1.75, -28.6 ] → [ 61.24999999999999, 0.39074466793882956, -36.483680925954786 ] | no* | PASS |
| graves | living/graves | living-neighborhood | READY | 10294 | 6453 | 5994 | 3150199 | [ 55.4, 1.75, -11.4 ] → [ 47.58046494206878, 0.8477459548540897, -12.828568904814352 ] | yes | PASS |
| garden | living/garden | living-neighborhood | READY | 10294 | 295 | 490 | 669396 | [ 54.5, 1.75, -8.1 ] → [ 57.90468347889597, 0.04765826055201994, -1.0636541436150209 ] | yes | PASS |
| opera-exterior (landmark) | afterlife/grand-opera/exterior | world-of-the-dead | READY | 1641 | 1373 | 513 | 1453393 | [ 60, 88.5, -84 ] → [ 60, 84, -118.5 ] | yes | PASS (review) |
| opera-interior (landmark) | afterlife/grand-opera/foyer | world-of-the-dead | READY | 1639 | 594 | 225 | 1105079 | [ 58, 83.75, -119.4 ] → [ 58, 86.2, -162 ] | yes | PASS (review) |

* anchor names absent on unnamed production geometry (interiors/tomb sets); content verified by screenshot review.

Opera rows are QA landmark captures of the actual afterlife factory (outside the 24-stop Academic
Tour, which is preserved unchanged).

## Browser evidence performed

- 24-stop + 2-landmark capture sweep (production resolver, real WebGL) with pixel-stat blank
  detection (modal-background fraction) — `reports/rc23-02/stop-manifest.json`.
- Integrator visual review of every stop screenshot (verdicts embedded in the manifest as
  `visualReview`).
- Guided-tour traversal over the production `createNeighborhood` factory (tour2 director):
  arrival → bridge → street → home → family → celebration → plazuela → plaza → market →
  artisan-courtyard → cemetery → garden → tour complete (14 recorded steps).
- Player-entry smoke: `index.html` and `game.html` load with captures.

## Type check / build / individual tests

- TYPE CHECK: `npm run check` — pass.
- BUILD: `npm run build` — pass (Vite production build).
- INDIVIDUAL TEST RESULTS (run serially; heavy suites use the repo's heap convention
  `node --max-old-space-size=… --test`, as `npm test` does):
  - `tests/qa-screenshot.test.mjs` — 11/11 pass (24-stop construction + QA/production factory
    equivalence + readiness contract + Opera landmark metadata)
  - `tests/qa-opera-landmark.test.mjs` — 1/1 pass (real afterlife production factory construct +
    render through the landmark selector)
  - `tests/remaster/lane-05/rooms.test.mjs` — 13/13 pass
  - `tests/remaster/lane-05/audit-metrics.test.mjs` — pass
  - `tests/remaster/lane-08.test.mjs` — 7/7 pass
  - `tests/remaster/lane-06-rooms.test.mjs` — pass
  - `tests/journey.test.mjs` — pass (tour routing)
  - `tests/tour2-stops.test.mjs` — pass (tour routing/camera anchors)
  - `tests/academics.test.mjs` — pass (academic interaction registrations)

## Remaining failures (pre-existing; none introduced, none suppressed)

- The four confirmed pre-existing failures remain documented and untouched, along with the wider
  parity set recorded in `reports/remaster/lane-08.json` (full suite on base 9a978cb: 986 tests,
  948 pass, 34 fail — identical failing set to base d5560f6; named areas include
  afterlife-remaster, escort-clock, gran-mercado, maths3d-game). No test was weakened or
  suppressed for RC23-02.
- Note: `tests/qa-screenshot.test.mjs` and `tests/qa-opera-landmark.test.mjs` are heavy (they
  construct production worlds); run them with `--max-old-space-size=3072` or higher, per the
  repository's existing `npm test` convention (`--max-old-space-size=4096`).

## Browser verification required (next pass — not claimed here)

- Normal Academic Tour traversal **inside the production player build** (index → game journey),
  capturing settled stop-arrival frames at each of the 24 stops (the tour2 traversal frames here
  land on the travel camera between stops).
- Opera exterior and interior **through the normal player route** (afterlife map →
  `enterOtherWorld('foyer'/'concert')`), not only the QA landmark selector.
- Visual sign-off on the eight composition-review notes (see manifest `visualReview`), especially
  west-study near-lens occlusion and the Opera upper facade/billboard framing.
- Hardware-GPU verification (this run used software WebGL; draw/triangle counts are real but
  hardware numbers will differ).

No V23 approval is requested or implied. Next private build after this audit: **RC23-02** (this
candidate).
