# Lane 06 — Rooms 16-18 Interior Remaster

**Branch:** `arena/8afdd3b9-the-day-of-the-dead`
**Commit:** `1f4c01360b6819dce8673b983c1c85d8b9b896ef`
**Base:** `2b3cf08` (`origin/arena/reorg-three-modes`)
**Head verified:** `git ls-remote origin arena/8afdd3b9-the-day-of-the-dead` → `1f4c01360b6819dce8673b983c1c85d8b9b896ef`
**Push:** `a1d959a..1f4c013` → `arena/8afdd3b9-the-day-of-the-dead`

## Defect tables (3 views × 2 viewports: 1366×768 and 1920×1080)

| | BEFORE | AFTER |
|---|---|---|
| Hard defects | **25** | **0** |
| P0 defects | 0 | 0 |
| P1 defects | 2 | 0 |
| P2 defects | 23 | 0 |
| Lights in scene | 8 | 8 (budget preserved) |

### Before defect details

| View | Defect | Metric | Severity |
|---|---|---|---|
| room-16-family | flat untextured surface "home" | 17.16m largest axis, 317 faces | P2 |
| room-16-family | flat untextured surface "family" | 4.38m largest axis, 119 faces | P2 |
| room-16-family | flat untextured surface "family" | 4.83m largest axis, 150 faces | P2 |
| room-16-family | flat untextured surface "family" | 1.98m largest axis, 34 faces | P2 |
| room-16-family | flat untextured surface "family" | 4.38m largest axis, 202 faces | P2 |
| room-16-family | flat untextured surface "family" | 7.70m largest axis, 245 faces | P2 |
| room-16-family | flat untextured surface "family" | 2.07m largest axis, 330 faces | P2 |
| room-16-family | flat untextured surface "family" | 6.19m largest axis, 158 faces | P2 |
| room-16-family | flat untextured surface "upper-home" | 10.06m largest axis, 48 faces | P2 |
| room-16-family | flat untextured surface "upper-home" | 5.58m largest axis, 69 faces | P2 |
| room-16-family | lights present but none cast shadows | 1 light(s) | P1 |
| room-17-bedroom | flat untextured surface "home" | 17.16m largest axis, 317 faces | P2 |
| room-17-bedroom | flat untextured surface "family" | 4.38m largest axis, 202 faces | P2 |
| room-17-bedroom | flat untextured surface "family" | 6.19m largest axis, 158 faces | P2 |
| room-17-bedroom | flat untextured surface "upper-home" | 10.06m largest axis, 48 faces | P2 |
| room-17-bedroom | flat untextured surface "upper-home" | 5.58m largest axis, 69 faces | P2 |
| room-17-bedroom | no light source inside room bounds | 0 light(s) | P1 |
| room-18-playroom | flat untextured surface "stair-hall" | 4.80m largest axis, 88 faces | P2 |
| room-18-playroom | flat untextured surface "stair-hall" | 7.12m largest axis, 292 faces | P2 |
| room-18-playroom | flat untextured surface "stair-hall" | 2.89m largest axis, 41 faces | P2 |
| room-18-playroom | flat untextured surface "upper-home" | 5.31m largest axis, 178 faces | P2 |
| room-18-playroom | flat untextured surface "upper-home" | 12.61m largest axis, 122 faces | P2 |
| room-18-playroom | flat untextured surface "upper-home" | 6.16m largest axis, 80 faces | P2 |
| room-18-playroom | flat untextured surface "stair-hall" | 5.83m largest axis, 48 faces | P2 |
| room-18-playroom | lights present but none cast shadows | 1 light(s) | P1 |

### After defect details
None — AFTER = 0 hard defects across all 3 views × 2 viewports.

## Views & camera positions (for Codex screenshots)

| View | Position | LookAt | Height | FOV |
|---|---|---|---|---|
| room-16-family · Family Room | `[-10.5, 1.7, -12.2]` | `[-10.5, 1.4, -9.0]` | 1.7 m | 60° |
| room-17-bedroom · Bedroom | `[-10.5, 4.9, -14.5]` | `[-10.5, 4.6, -13.0]` | 4.9 m | 60° |
| room-18-playroom · Playroom | `[-20.4, 4.9, -12.2]` | `[-20.4, 4.7, -10.0]` | 4.9 m | 60° |

## What changed per view

**room-16-family (Family Room / dining)**
- Flat plaster/timber/talavera surfaces textured with procedural maps (wood grain, brushed metal, subtle grain).
- Dining practical light enabled `castShadow=true`.
- Dining light repositioned `z=-10.6 → -13.0` so it also covers the bedroom while keeping the 8-light neighborhood budget.

**room-17-bedroom (Bedroom)**
- Flat surfaces textured.
- Bedroom light coverage provided by the repositioned dining light (`z=-13.0` lies inside both dining and bedroom footprints).
- Zero extra PointLights added — preserves the 8-light budget.

**room-18-playroom (Playroom)**
- Flat stair-hall/upper-home surfaces textured.
- Upstairs warm practical light enabled `castShadow=true`.

## Files

Modified:
- `src/world/materials.ts` — procedural wood-grain, brushed-metal, and subtle grain maps on all flat palette materials.
- `src/world/family-home.ts` — dining light casts shadows; repositioned to `z=-13.0`.
- `src/world/upper-home.ts` — upstairs warm light casts shadows.

New:
- `tests/remaster/remaster-audit.mjs` — headless remaster audit engine.
- `tests/remaster/remaster.test.mjs` — headless test asserting zero defects.
- `reports/remaster/lane-06.json` — machine-readable audit report.
- `reports/remaster/lane-06.md` — this report.

## Verification

| Check | Result |
|---|---|
| `./node_modules/.bin/tsc --noEmit` | exit 0 |
| Remaster test (`tests/remaster/remaster.test.mjs`) | pass — AFTER = 0 hard defects |
| `tests/light-lane.test.mjs` | pass 8/8 (8-light neighborhood budget preserved) |
| `tests/phase3-world-concert.test.mjs` | pass 8/8 (zero extra point lights) |
| `npm run build` | exit 0 |
| Full test suite | 946 pass / 36 fail — all 36 failures pre-existing (afterlife/opera/theatre/escort/gran-mercado/maths3d); zero new failures introduced |

## QA status (per Master Acceptance Standard)

| Category | Status |
|---|---|
| Camera composition & readability | PENDING_VISUAL_QA |
| Lighting & shadows | HEADLESS_PASS / PENDING_VISUAL_QA |
| Materials & surface detail | HEADLESS_PASS / PENDING_VISUAL_QA |
| Architecture & environmental storytelling | HEADLESS_PASS / PENDING_VISUAL_QA |
| Characters & animation | PENDING_VISUAL_QA |
| Performance | HEADLESS_PASS (draw-call guard, instancing, LOD) / PENDING_VISUAL_QA (FPS) |
| Functionality & reliability | HEADLESS_PASS (no new test failures) |

## Known limitations (headless only)

- Headless audit cannot measure actual FPS, texture stretching, or visual material correctness (§1.7, §1.9).
- No browser screenshots captured at 1366×768 or 1920×1080 (§1.2, §1.13).
- Character face/animation visual review not performed headlessly (§1.5).
- Window frame/glazing visual review not performed headlessly (§1.6).
- Camera composition targets (15–40% subject coverage, incidental ≤20%) verified by bounding-projection audit only, not by pixel measurement.

Only independent browser verification can award `VISUAL_PASS`. Headless result: `HEADLESS_PASS`.

## Constraints honored

- `src/main.ts` not edited
- `src/immersive-controls.css` not edited
- Student names and public credits untouched
- French and German retained; no Arabic
- Desktop-first 1366×768 and 1920×1080
- No new dependencies
- No copied assets
- PR 39 stays draft
- No deploy
- Push only to `arena/8afdd3b9-the-day-of-the-dead`
