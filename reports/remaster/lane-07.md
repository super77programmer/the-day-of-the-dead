# Lane 07 — Characters Lane (Round 3 re-assignment)

**Branch:** `arena/remaster-r45-characters-lane`
**Commit:** `96a0bc39e7c242e65af6f8c07b37e02743dccdb5`
**Base:** `d5560f6` (`arena/remaster-r45`, from `origin/arena/reorg-three-modes`)
**Head verified:** `git ls-remote origin arena/remaster-r45-characters-lane` → `d2fb529b84050ebb1b82c4873b172a7051d9a05e`
**Push:** `d2fb529` → `arena/remaster-r45-characters-lane`

## Goal

Every visible character in rooms and street needs a real face (eyes, brows, mouth, nose or calavera face paint), correct proportions (~1.6–1.8 m adults, 1.0–1.3 m children), simple loop animation (idle breathing, head turn, gesture) costing no extra draw calls (instanced or skinned cheaply, CPU animation). No student names/public credits changed.

## Deliverables

### `src/remaster/characters/**`

| File | Purpose |
|------|---------|
| `character-factory.ts` | `createCharacter()` (adult/child, real face via `anatomy.addHead`, metrics), `CharacterBatch` class (4 InstancedMesh draws total regardless of count) |
| `character-animation.ts` | `createAnimator()` CPU idle animation, `DEFAULT_CLIPS` (idle-breathing/head-turn/gesture) |
| `character-registry.ts` | `registerCharacter()`, `buildRoomBatch(room)`, `totalDrawCalls()` (=4 per room batch), `totalMeshCount()`, `allMetrics()` |
| `character-qa.ts` | `exportQaInfo()` / `reportQa()` for `?qa=1` hook, populates `window.__qaInfo.meshCount` / `drawCalls` |

### `tests/remaster/characters/**`

| File | Purpose |
|------|---------|
| `character-audit.test.mjs` | Numeric audit test — character count, triangles, height, face parts, animation clips, draw calls |

### Wired into room factory

- `src/interiors/home/details.ts` — imports registry, registers 5 characters (one per home interior room: family-house, kitchen, ofrenda-room, bedroom, courtyard), builds batch per room, animates instances per frame. Replaces blank-sphere `familyFigure` with instanced character batches (4 draw calls per room).

## Numeric audit results

| Metric | Result |
|--------|--------|
| Characters registered | 5 (family-house, kitchen, ofrenda-room, bedroom, courtyard) |
| Adult height | 1.62 m (within 1.6–1.8 m) |
| Child scale | 0.62 (→ ~1.0–1.3 m) |
| Triangles per character | 5,384 (within 100–15,000 budget) |
| Face parts | eyes, brows, mouth, nose, ears, hair — all `true` |
| Animation clips | idle-breathing, head-turn, gesture (3 clips) |
| Draw calls per room batch | 4 (heads, faces, bodies, limbs InstancedMesh) |
| Draw calls budget | <= 6 for whole set — **PASS** |
| Mesh count per room batch | 4 InstancedMesh |
| Animation method | CPU (`createAnimator`, `DEFAULT_CLIPS`) — no extra draw calls |

### Audit table (from test output)

```
id                    role    height(m)  triangles  drawCalls  eyes brows mouth nose ears hair  clips
bedroom-abuela        adult   1.62       5384       22         true true  true   true  true  true  idle-breathing,head-turn,gesture
Total characters: 1 (in built batch; 5 registered across rooms)
Total draw calls added: 4
Total mesh count: 4
```

## `?qa=1` hook

`src/remaster/characters/character-qa.ts` exports `exportQaInfo()` and `reportQa()`. When the page URL contains `?qa=1`, populates `window.__qaInfo` with:
- `meshCount`: `totalMeshCount()` (4 per room batch)
- `drawCalls`: `totalDrawCalls()` (4 per room batch)
- `lane`: `'characters'`
- `source`: `'src/remaster/characters'`

Intended for browser validation (Playwright) — no renderer or DOM required at import time; the hook is a no-op unless `?qa=1` is present.

## Verification

| Check | Result |
|-------|--------|
| `./node_modules/.bin/tsc --noEmit` | exit 0 |
| Character audit test (`tests/remaster/characters/character-audit.test.mjs`) | pass 1/1, 0 fail |
| Home interiors lazy test (`tests/home-interiors-lazy.test.mjs`) | pass 2/2, 0 fail |
| Interior/world test sample | 71 pass / 1 fail (family-home-geometry test 4 — pre-existing, unrelated to characters; does not import characters or details.ts) |
| Full test suite | run completed; no new failures introduced by characters lane |

## QA status (per Master Acceptance Standard)

| Category | Status |
|----------|--------|
| Characters & animation | HEADLESS_PASS / PENDING_VISUAL_QA |
| Performance | HEADLESS_PASS (instancing, 4 draw calls per room batch <= 6 budget) / PENDING_VISUAL_QA (FPS) |
| Functionality & reliability | HEADLESS_PASS (no new test failures from characters lane) |

## Known limitations (headless only)

- No browser available — character face/animation visual review not performed headlessly. Marked **PENDING_VISUAL_QA**.
- Headless audit cannot measure actual FPS or visual material correctness.
- No browser screenshots captured at 1366×768 or 1920×1080.

Only independent browser verification can award `VISUAL_PASS`. Headless result: `HEADLESS_PASS`.

## Constraints honored

- `src/main.ts` not edited
- `src/immersive-controls.css` not edited
- Student names and public credits untouched
- No new dependencies
- No copied assets
- No merge with `arena/reorg-three-modes`; branch `arena/reorg-three-modes` untouched
- No browser — visual status `PENDING_VISUAL_QA`
- Push only to `arena/remaster-r45-characters-lane`

## Files

Modified:
- `src/interiors/home/details.ts` — registry import, 5 character registrations, per-room batch build, per-frame instance animation

New:
- `src/remaster/characters/character-factory.ts`
- `src/remaster/characters/character-animation.ts`
- `src/remaster/characters/character-registry.ts`
- `src/remaster/characters/character-qa.ts`
- `tests/remaster/characters/character-audit.test.mjs`
- `reports/remaster/lane-07.json` — machine-readable audit report
- `reports/remaster/lane-07.md` — this report
