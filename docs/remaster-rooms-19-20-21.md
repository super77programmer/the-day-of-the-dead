# Remaster: rooms 19, 20 and 21

**Branch** `arena/5c0e6f48-the-day-of-the-dead` · desktop-first at 1366×768 and 1920×1080 · no new dependencies, no copied assets, everything procedural.

## Which rooms these are

The repo has **no numbered room list**. Two enumerations could be meant, so the mapping was
settled by measurement rather than assumption:

| candidate | count | verdict |
| --- | --- | --- |
| enterable interiors (`home` 5 + `market` 5 + `civic` 5 + `theatre` 4) | **19** | rejected — cannot contain room 19–21 |
| `src/world/journey.mjs` `stops` | **24** | **accepted** |
| `src/world/afterlife-layout.mjs` destinations | 9 | rejected |

`src/main.ts` prints the checkpoint HUD as `${idx+1}/${stops.length}`, so the visitor is shown
"N/24" straight from `stops`. Both of the owner's own examples land on it:

* stop 6 `family` → HUD label **"Family Room"**
* stop 9 `overlook` → **"Bedroom & shared lounge"** (the room with the wardrobe)

So:

| room | stop | id | name |
| --- | --- | --- | --- |
| 19 | 19 | `avenue` | The family neighborhood |
| 20 | 20 | `cemetery` | The cemetery of light |
| 21 | 21 | `tomb` | Inside the guitarist's tomb |

`tests/remaster/remaster.test.mjs` asserts this mapping so it cannot drift.

## Screenshot list for a browser pass

Positions are world metres, from `journeyPose(stop.progress)`. Look at the target, use the FOV.

| room | view name | camera position | look-at target | fov |
| --- | --- | --- | --- | --- |
| 19 | `avenue` | `37.10, 1.75, -26.80` | `38.34, 1.85, -18.90` | 59 |
| 20 | `cemetery` | `49.50, 1.75, -21.00` | `57.50, 2.03, -21.00` | 58 |
| 21 | `tomb` | `65.00, 1.75, -22.25` | `72.05, 0.87, -18.58` | 57 |

Capture each at **1366×768** and **1920×1080**.

## How the proof works

There is no browser in this sandbox, so the audit (`tests/remaster/audit.mjs`) builds the real
world with three.js in node and draws each room's default camera into a **software z-buffer**.
That gives genuine per-pixel coverage (per material *and* per mesh), a genuine nearest-surface
distance, and real depth ordering — not a proxy.

Sky shells, additive glows, screen-space fades with `depthWrite:false`, LOD proxies and the
1.4 km land/hills mesh are excluded from "a surface that blocks the view": they are meant to be
behind everything. Petals, blossoms and skin are excluded from the *texture* question because
they get their realism from modelled form and per-instance colour, not a tiling map.

The auditor is proved able to fail. `remaster.test.mjs` plants the owner's exact defects and
requires them to be reported:

* a huge flat yellow plane → `BLOCKED_VIEW`, `FLAT_COLOUR`, `UNTEXTURED`
* a wardrobe in the doorway → `NEAR_MESH`

## Before → after

**BEFORE — 10 defects.**

| room | view | size | near m | px mapped | flat max | props | p/m² | chars | meshes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 19 | avenue | 1366×768 | 3.68 | 64 % | 5.7 % | 415 | 2.10 | 8 | 401 |
| 19 | avenue | 1920×1080 | 3.68 | 64 % | 5.8 % | 415 | 2.11 | 8 | 411 |
| 20 | cemetery | 1366×768 | 3.19 | 77 % | 4.2 % | 251 | 1.30 | 5 | 199 |
| 20 | cemetery | 1920×1080 | 3.19 | 77 % | 4.2 % | 251 | 1.30 | 5 | 203 |
| 21 | tomb | 1366×768 | **1.75** | 84 % | 6.4 % | 43 | **0.23** | **0** | 69 |
| 21 | tomb | 1920×1080 | 1.75 | 84 % | 6.4 % | 43 | 0.23 | 0 | 69 |

Defect list: `UNTEXTURED` ×6, `NO_CHARACTERS` ×2, `EMPTY` ×2.

**AFTER — 0 defects.**

| room | view | size | near m | px mapped | surf mapped | flat max | big obj | props | p/m² | chars | meshes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 19 | avenue | 1366×768 | 3.68 | 99 % | 89 % | 0.3 % | 4.9 % | 2802 | 2.08 | 23 | 401 |
| 19 | avenue | 1920×1080 | 3.68 | 99 % | 89 % | 0.3 % | 4.9 % | 2802 | 2.08 | 23 | 411 |
| 20 | cemetery | 1366×768 | 3.19 | 91 % | 98 % | 1.5 % | 8.0 % | 1124 | 1.54 | 5 | 199 |
| 20 | cemetery | 1920×1080 | 3.19 | 91 % | 98 % | 1.5 % | 8.0 % | 1124 | 1.54 | 5 | 203 |
| 21 | tomb | 1366×768 | 1.75 | 97 % | 100 % | 0.9 % | 14.4 % | 188 | 5.16 | 2 | 97 |
| 21 | tomb | 1920×1080 | 1.75 | 97 % | 100 % | 0.9 % | 14.4 % | 188 | 5.16 | 2 | 98 |

Every bar holds at both sizes: nearest surface ≥ 1 m, worst single mesh ≤ 15 % of the viewport,
≥ 85 % of drawn pixels mapped, ≥ 85 % of room surfaces mapped, ≥ 12 props at ≥ 0.55 per m²,
characters present with ≥ 18 parts, a face, and a mapped (clothing) material.

## What changed

### `src/world/materials.ts` — the root cause of "flat untextured walls"

`wood`, `woodLight`, `green`, `leaf`, `pink`, `purple`, `gold`, `iron`, `dark`, `orange`,
`yellow`, `paperTeal`, `white`, `bread` and `icing` carried **no map at all**; only plaster,
stone and cloth did. Timber alone was 1 013 flat surfaces in a single frame.

`surface()` gained five new procedural kinds — `wood` (grain, knots, end figure), `woodLight`,
`weave` (over-under basket weave for wicker, cloth and paper), `metal` (brush plus flecks) and
`earth` (mottled lime render) — and every one of those palette entries now samples one. Each map
is built **once per palette**, so a thousand timber boxes are still one material and one texture.

### `src/world/sector-bake.mjs` — keeping the draw budget honest

Texturing those materials made them ineligible for the sector bake, which used to fold only
*untextured* meshes. That would have cost ~2 000 draw calls, so the bake learned a second
eligibility class: `bakeableMapped()` folds meshes that **share the same map instance** with
their sector peers. Vertex colours multiply the map in a standard material, so writing each
mesh's own `material.color` into its vertices preserves the appearance exactly while still
sampling the grain. Merged groups are keyed by `layout + map`, and one material is created per
distinct map.

Measured outcome: **7 482 sources folded, 7 362 draws saved** — up from 1 998 / 1 997.

### `src/world/city-of-remembrance.ts` — the empty tomb

Room 21 had no people and 0.23 props/m². The Guitarist's Mausoleum now holds a vigil:

* **a mourner** on the south aisle, hands folded and head bowed
* **a mariachi** at the foot of the coffin with his guitar, string hand on the neck
* a worn **timber reclinatorio** with a cloth pad at knee height
* a **marigold offering basket** beside the coffin

They are placed beyond the doorway sightline, clear of the bier (x 65.7–67.3) and the sanctuary
altar (x = 68.15). The first attempt put the mourner at `z = -22.32`, i.e. one metre in front of
the camera — exactly the defect being fixed. The audit caught it; the final positions do not
crowd the lens.

### `tests/remaster/`

* `audit.mjs` — headless build, software z-buffer, defect table, exit 1 on any defect.
* `remaster.test.mjs` — 8 tests: the room mapping, each bar, the tomb occupancy (asserted on
  geometry, not names — the sector bake renames groups), and the negative controls.
* `npm run audit:remaster` runs the table.

## Verification

* `npx tsc --noEmit` — clean
* `node --test tests/remaster/remaster.test.mjs` — 8/8
* `npm run audit:remaster` — exit 0, 0 defects
* `npm test` — 948 pass / 34 fail, **none** in a touched area
* `npm run build` — clean

Pre-existing failures on `arena/reorg-three-modes` at `2b3cf08` that are *not* mine: seven
suites fail at import because upstream renamed exports (`afterlife-layout.mjs`,
`opera-score.mjs`, `theatre-performance.mjs`, …); `wave4-perf` "school and laptop are real
presets" and `scene-budget` "per-district budgets" fail identically with and without these
changes (verified by stashing them).
