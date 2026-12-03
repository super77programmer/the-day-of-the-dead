# R3 materials and textures: numeric audit

Visual status: **PENDING_VISUAL_QA**. These checks prove counts and budgets headlessly. They do not
prove the look. A browser pass is still needed.

## Run

- Tests: `node --test tests/remaster/materials/materials.test.mjs` (also run by `npm test` through `tests/remaster-materials.test.mjs`).
- Table and JSON: `node tests/remaster/materials/lib/report.mjs` writes `AFTER.json` and `AFTER.txt`.
- Baseline: `BEFORE.json` was measured at HEAD `a162e4f` with the same scene-graph method (before any R3 wiring).

## Where the code is

- `src/remaster/materials/textures.ts`: canvas painters for eight families (wood, plaster, stone, fabric, marigold petal, wax, papel picado, tile). Albedo for all, roughness maps for wood, plaster, stone, wax and tile. Mipmaps and anisotropy 8 on every texture.
- `src/remaster/materials/library.ts`: one shared library per process. `material()` caches textured materials, `flatMaterial()` caches flat metal and glow, and `RoomScope` records what each room uses.
- `src/remaster/materials/palette.ts`: the named slots and the colour router (metal and glow stay flat).
- `src/remaster/materials/qa.ts`: `window.__qaInfo` under `?qa=1` (wired in `src/world/runtime.ts`).
- Wired into: `src/world/materials.ts` (`createPalette()` is now one shared palette), `src/interiors/civic/kit.ts` (and the five civic room builders), `src/interiors/market/build.ts`, `src/interiors/home/details.ts`.

## Open decision

Eight rooms are above the 12-material cap (five civic rooms at 23–35 materials, three market rooms at 13). Draw calls are unchanged in every room, because each material keeps its own draw batch. Meeting the cap would mean merging colours, which lowers draw calls. The choice is between a higher cap for civic rooms or merging colours. The test lists these rooms by name and fails if any other room goes over.
