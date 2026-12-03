# Visual QA Plan — The Day of the Dead (remaster-r45 / remaster-combined)

**Target device:** Ahmad's real RTX 5050 PC, Chromium/Opera (headless lane sandboxes have NO browser — Codex or Ahmad must capture real screenshots).

**Build to test:** `arena/remaster-r45` @ `9958574daa83b7b953fda6facebbf24a6889fb53` (also replicated to `arena/remaster-combined` @ `bfcbb0ba149c1373c02e425a8a5b39e0ea0a2c7b`).

**Rule:** Nothing is marked done without a screenshot. PR 39 stays draft. No merge to main. Arena free only.

---

## 1. Build ID — visible on screen

A small build ID is rendered bottom-right of the page: `Build <short-sha>` (injected at build time via vite `define: __APP_BUILD__` from `git rev-parse --short=12 HEAD`).

**Pass criterion:** The bottom-right corner shows `Build 9958574...` (r45) or `Build bfcbb0b...` (combined) on every page load. This is how we verify which commit is actually live.

**Screenshot needed:** Full page showing the build ID in the bottom-right corner.

---

## 2. Rooms / stops to capture (real screenshots)

Capture every stop on the Academic Tour path plus the entrance screen. Stop list from `src/world/journey.mjs` (`stops` array):

| # | Stop id | Name | Progress | What to verify |
|---|---------|------|----------|----------------|
| 1 | `threshold` | The threshold | 0.000 | Entrance screen: title "Path of Remembrance", Class 10E Group 2, student names from `groupRoster`, papel picado/marigold/candle theme imagery, no Arabic |
| 2 | `street` | Calle de las Flores | 0.215 | Lights ON 24/7 (no black areas), farolitos rising, warm window panes |
| 3 | `home` | An open home | 0.340 | Family dining room, ofrenda, warm lighting |
| 4 | `music-salon` | Villa music salon | 0.428 | Piano scene — NO person appearing from nowhere |
| 5 | `hearth-parlor` | West hearth parlor | 0.462 | Hearth lighting ON |
| 6 | `family` | At the family table | 0.505 | Family at table scene |
| 7 | `playroom` | Upstairs, together | 0.623 | PS5 console, game CD disc visible ("Play DDE 6" interactive) |
| 8 | `west-study` | West Study & Craft Wing | 0.646 | Subject content visible |
| 9 | `overlook` | Bedroom & shared lounge | 0.657 | Bedroom scene (the "old bedroom and bed" Ahmad complained about — verify it's updated) |
| 10 | `celebration` | Celebration courtyard | 0.855 | Celebration stage, French/German interviews |
| 11 | `plazuela` | Plazuela de las Flores | 0.8675 | Plazuela fountain, serenata |
| 12 | `plaza` | The procession | 0.910 | Procession plaza, bandstand |
| 13 | `market` | The lantern market | 0.921 | Lantern market, luminarias |
| 14 | `artisan-courtyard` | Barrio de los Artesanos | 0.9258 | Craft quarter, workshops |
| 15 | `workshop` | The paper-flower home | 0.942 | Workshop — verify no overlapping decorations blocking entrances (chapter 16 area) |
| 16 | `kitchen` | The family kitchen | 0.957 | Kitchen scene |
| 17 | `preparation` | A home being decorated | 0.972 | Decorated home |
| 18 | `avenue` | The family neighborhood | 0.980 | Neighborhood view |
| 19 | `cemetery` | The cemetery of light | 0.9875 | Cemetery — burial area and Barrio de los Tronos kept as-is (Ahmad liked them) |
| 20 | `tomb` | Inside the guitarist's tomb | 0.9904 | Guitarist's tomb |
| 21 | `tombs` | Tomb 4 & side altars | 0.9938 | Tomb 4 altars |
| 22 | `graves` | Among the memories | 0.9968 | Graveside vigil |
| 23 | `garden` | A final light | 1.000 | Garden finale |
| 24 | `World of the Dead` | Afterlife realm | — | Cross the Marigold Bridge, Arrival Terrace, Grand Opera (lights ON 24/7 here too) |

**Academic stops** (from `src/academics/classroom-route.mjs`, shown via `showAcademicStation`):
- `culture` (threshold) — Social Studies: brochure, timeline, cause/effect panels
- `story` (home) — English: story folios, book on pedestal
- `design` (playroom) — ICT: CD front/back/disc artwork gallery
- `math` (playroom) — Mathematics: route graph, six bridge functions, "Open DDE 6" → PS5 game
- `production` (celebration) — Foreign Languages: French & German interviews, German comic
- `chemistry` (workshop) — Chemistry: embalming, preservation diagram, `science-poster.pdf` link
- `rhetoric` (kitchen) — English: persuasive devices, video script
- `anatomy` (graves) — Biology: poster with 18 labelled skeletal parts, 3 joint types, biceps/triceps, bone chemistry and professional preservation stages
- `reflection` (garden) — Project review

**Subject content pass criteria:** At each academic stop, the physical display and opened study panel show its subject artwork/content (poster, Mathematics six-function route graph, brochure/interview/script, game and CD disc) — NOT an empty panel. The checked-in science poster shows 18 labelled skeletal parts, three joint types, opposing biceps/triceps, protein cross-links, material roles and professional preservation stages; it is an educational overview, not a procedural embalming guide. ICT shows `game-disc.png`.

**Count reconciliation:** `public/project/requirements.pdf` Step 7 and `public/project/science-poster.pdf` both specify 18 labelled skeletal parts; the in-world anatomy data/model has been brought into line with those 18 labels. The older 13-bone QA note was stale and is superseded by those checked-in artifacts. `public/project/route-graph.pdf` is the available six-function route graph and is displayed at the Mathematics stop. No separate asset identified as a dedicated classroom window chart was found, so that specific deliverable is not certified by this review. The official classroom rubric pack remains unavailable/incomplete, so this content check is not rubric certification.

**Pause/resume pass criteria:** Moving the cursor does NOT pause the tour. Resume continues from exactly where it paused (no camera snap back). Tour continues regardless of cursor state.

**Lighting pass criteria:** All lights, windows and lamps are ON at all times (lights 24/7). No black areas anywhere in either realm. Window panes glow warmly. Farolitos rise over rooftops immediately (not gated behind progress).

---

## 3. What counts as PASS (per stop)

| Check | Pass condition |
|-------|---------------|
| Build ID visible | Bottom-right shows `Build <sha>` |
| Lights ON | No black areas; all windows/lamps lit from first frame |
| No pop-in people | No person appears from nowhere in "Room for everyone" or piano scene |
| No floating blocks | Decorations grounded, no overlapping entrances |
| Workshop (ch 16) | Not broken; de-overlapped; entrances clear |
| Academic content visible | Subject poster/charts/game/CD disc shown at every stop |
| "Play DDE 6" interactive | PS5 game launches from math stop |
| Pause/resume stable | Cursor movement doesn't pause; resume from paused pose, no snap |
| Burial area + Barrio de los Tronos | Kept as-is (Ahmad approved) |

---

## 4. Screenshot capture instructions (Codex or Ahmad)

Since lane sandboxes run headless Node with no browser, **real screenshots must be taken on Ahmad's RTX 5050 in Opera/Chromium**:

1. Open `https://{port}-{sandboxId}.e2b.app` (or the deployed preview URL) for `arena/remaster-r45`
2. For each stop in the table above, jump to that stop (or walk the tour) and capture a full-page screenshot
3. Capture the bottom-right corner showing the build ID
4. Capture each academic stop showing subject content
5. Capture the World of the Dead / Grand Opera showing lights ON
6. Name screenshots: `qa-<stop-id>.png` (e.g., `qa-threshold.png`, `qa-playroom.png`, `qa-graves.png`)

**Deliverable:** A folder of screenshots, one per stop, plus the build-ID shot. Without these, nothing is marked done.

---

## 5. Performance targets (RTX 5050)

- Target: 80 fps minimum on RTX 5050
- Worst case: cinematic intro and world view — objects should not teleport, fountains and characters should not lag
- Already applied: pixel ratio capped at 1.5, `powerPreference: 'high-performance'`, shadow map size per preset, bloom half-resolution on lower tiers, light pool capped at 4 pooled point lights, per-frame allocations minimized, startup work spread across loading stages

---

## 6. Status

| Item | Status |
|------|--------|
| Build ID on screen | DONE (committed) |
| Lights ON 24/7 | DONE (committed) |
| Pause/resume stable | DONE (committed) |
| Academic subject content visible | DONE (committed — `showAcademicStation` now loads `classroomLessons`) |
| Lane-04 ground/collision merge | DONE (merged to both branches) |
| Lane-02 scene lifecycle wiring | PENDING (awaiting branch from another session) |
| Visual QA screenshots | PENDING_VISUAL_QA — real screenshots required on RTX 5050 |
