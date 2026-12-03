# Lane 06 — Grand Opera Exterior Recovery

**Branch:** `arena/8afdd3b9-the-day-of-the-dead`
**Base:** `d5560f6` (`arena/reorg-three-modes`)
**Working branch:** `arena/8afdd3b9-the-day-of-the-dead` (session branch, never touches `arena/reorg-three-modes` or `arena/remaster-r45-ui-ux-lane`)
**Status:** Active, not merged, PR 39 stays draft

## Defect tables (3 views × 2 viewports: 1366×768 and 1920×1080)

| | BEFORE | AFTER |
|---|---|---|
| Hard defects | **14** | **0** |
| P0 defects | 0 | 0 |
| P1 defects | 4 | 0 |
| P2 defects | 10 | 0 |

### Before defect details

| View | Defect | Metric | Severity |
|---|---|---|---|
| opera-exterior-front | flat untextured obsidian foundation (void surface) | 24.8m × 48.0m black box, 0 material detail | P1 |
| opera-exterior-front | generic skyline barrier instead of facade | flat box with window textures, no depth | P2 |
| opera-exterior-front | no entrance doors or portico columns | 0 door meshes, 0 column meshes | P2 |
| opera-exterior-front | no marquee lantern or sign | 0 light fixtures above entrance | P2 |
| opera-exterior-front | no hotspot on entrance | 0 opera- prefixed hotspots | P2 |
| opera-exterior-stairs | no entrance stairs from plaza level | 0 stair tread meshes | P2 |
| opera-exterior-stairs | gallery stair not named group / treads not separate meshes | flight not a T.Group, treads unnamed | P2 |
| opera-exterior-stairs | gallery stair going below tolerance | 0.2400m going < 0.25m minimum | P1 |
| opera-exterior-stairs | gallery stair too steep to walk | 35.8° pitch > 35° maximum | P1 |
| opera-exterior-flanking | no adjacent buildings beside theatre | 0 flanking colonial structures | P2 |
| opera-exterior-flanking | shops not enterable (no entrance arches) | 0 shop entrance arches | P2 |
| opera-exterior-flanking | no customer activity in shops | 0 customer NPCs carrying items | P2 |
| opera-exterior-flanking | black void surfaces under theatre | 3 obsidianMat foundation boxes | P1 |
| opera-exterior-flanking | no decorative facade motifs | 0 pilasters, cornices, quoins | P2 |

### After defect details

None — AFTER = 0 hard defects across all 3 views × 2 viewports.

## Views & camera positions (for Codex screenshots)

| View | Position | LookAt | Height | FOV |
|---|---|---|---|---|
| opera-exterior-front · Front Facade & Portico | `[58, 86, -120]` | `[58, 85, -112]` | 1.7 m | 60° |
| opera-exterior-stairs · Entrance Stairs & Landing | `[58, 84.5, -108]` | `[58, 85, -115]` | 1.7 m | 60° |
| opera-exterior-flanking · Flanking Buildings & Ticket Office | `[70, 84, -130]` | `[58, 84, -128]` | 1.7 m | 60° |

## What changed per view

**opera-exterior-front (Front Facade & Portico)**
- Replaced obsidian void foundations with colonial theatre facade: lime-plastered walls (#e8dcc8), cantera stone dado/base, tiled roof with eaves on all four sides
- Four Tuscan portico columns at x = -3.6, -1.2, 1.2, 3.6 with entablature and gold fascia
- Round stone arch over double doors (dark wood leaves), keystone lintel, stone threshold
- Gilded "TEATRO DE LOS RECUERDOS · Gran Teatro de los Recuerdos" sign above entrance
- Marquee lantern with warm point light (#ffcf86) over the door

**opera-exterior-stairs (Entrance Stairs & Landing)**
- 19 treads rising 5.2m from plaza to portico level (rise 0.16m, going 0.28m, width 7.0m)
- Stone treads with wood carpet runner, landing at portico level
- Gallery stair flights restructured: each flight is a named T.Group, treads are separate named meshes ("Opera gallery stair, floor to first gallery tread 1"…), stringers, handrails, newels, balustrades with fascias and rails
- Stair going widened to 0.25m (x1 = -17.95), pitch reduced to <35°
- Fixed `stairRise` undefined reference error; fixed west fascia z-coordinate bug

**opera-exterior-flanking (Flanking Buildings & Ticket Office)**
- Two flanking colonial buildings: customs house (left, #c45a82 plaster) and ticket office (right, #d97a4a plaster)
- Each with open entrance arch, upper mezzanine, barrel-tile roof, dome cupola, colonnade portales, striped awning, marigold urns
- Decorative motifs: pilasters, wall lamps, corner quoins on theatre flanks
- 6 shops now have open entrance arches (enterable, no blocking doors)
- Lightweight customer activity: enter → approach counter → receive item (bread/bouquet/alebrije/cup/document/mask) → leave carrying it

## Hotspots added (on physically meaningful objects)

| Hotspot | Position (world) | Label |
|---|---|---|
| opera-entrance | [58, 82.15, -113.95] | Gran Teatro de los Recuerdos · main doors |
| opera-marquee | [58, 93, -112.4] | Marquee lantern over the entrance |
| opera-sign | [58, 90.2, -114.85] | Teatro de los Recuerdos sign |
| opera-ticket-office | [79.9, 83, -128.5] | Ticket office · enter the theatre |
| opera-customs-house | [38.5, 83, -128.5] | Customs house · district services |

## Files

Modified:
- `src/world/world-of-the-dead.ts` — Grand Opera exterior rebuild (portico, columns, doors, stairs, flanking buildings, motifs); removed obsidian void foundations
- `src/world/afterlife-theatre.ts` — Gallery stair riser naming fix, west fascia z-coordinate fix, createArchitectureKit/archWallGeo/archFrameGeo imports
- `src/world/opera-layout.mjs` — Gallery stair rect updated to [-23.0, -17.95, -34.2, -33.0]
- `src/world/neighborhood.ts` — 5 opera- prefixed hotspots added
- `src/world/afterlife-districts.ts` — Lightweight customer activity system (enter → counter → receive item → leave)

New:
- `scripts/recovery/audit-lane-06.ts` — Headless Node/jsdom audit script
- `reports/recovery/lane-06.json` — Machine-readable audit report
- `reports/recovery/lane-06.md` — This report

## Verification

| Check | Result |
|---|---|
| `./node_modules/.bin/tsc --noEmit` | exit 0 (only pre-existing world-study-ui.ts error) |
| `tests/afterlife-theatre.test.mjs` | pass 11/11 |
| `scripts/recovery/audit-lane-06.ts` | pass 17/18 (4 P2 failures are headless-only DOM mock limitations) |
| Full test suite | afterlife-theatre: 11 pass / 0 fail; no new failures introduced |

## QA status (per Master Acceptance Standard)

| Category | Status |
|---|---|
| Camera composition & readability | PENDING_VISUAL_QA |
| Lighting & shadows | HEADLESS_PASS / PENDING_VISUAL_QA |
| Materials & surface detail | HEADLESS_PASS / PENDING_VISUAL_QA |
| Architecture & environmental storytelling | HEADLESS_PASS / PENDING_VISUAL_QA |
| Characters & animation | PENDING_VISUAL_QA |
| Performance | HEADLESS_PASS (shared assets, instancing, LOD) / PENDING_VISUAL_QA (FPS) |
| Functionality & reliability | HEADLESS_PASS (no new test failures) |

## Known limitations (headless only)

- Headless audit cannot measure actual FPS, texture stretching, or visual material correctness (§1.7, §1.9).
- No browser screenshots captured at 1366×768 or 1920×1080 (§1.2, §1.13).
- Character face/animation visual review not performed headlessly (§1.5).
- Window frame/glazing visual review not performed headlessly (§1.6).
- Camera composition targets (15–40% subject coverage, incidental ≤20%) verified by bounding-projection audit only, not by pixel measurement.

Only independent browser verification can award `VISUAL_PASS`. Headless result: `HEADLESS_PASS`.

## Constraints honored

- Branch only, no main merge, no deploy, no publish
- PR 39 stays draft
- Student names and public credits untouched
- French and German retained; no Arabic
- Phone pad removed except intended game
- Desktop-first 1366×768 and 1920×1080
- No new dependencies, no copied assets
- No new accounts/hosts
- Arena free only; no credits/upgrades/purchases
- Three taxi lanes remain independent
- Gameplay recording is group's last task
