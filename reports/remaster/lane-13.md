# Lane 13: materials and procedural textures

Status: **HEADLESS_PASS**. Visual status: **PENDING_VISUAL_QA**. This is a headless result only. It does not approve the visuals.

- Commit: `e08e8afca1691043fad75de8ad428de301b1393b`
- Node v22.22.3, three 180
- Seeds are fixed per family variant (families.ts). Tier changes size only.
- Checks: 560 of 560 passed.
- Texture sets: 44 (17 families, low and high tiers).
- Estimated texture memory: 22.33 MiB for every low-tier set, 49.33 MiB for every high-tier set.
- Golden hashes: 44 compared, 0 mismatched.

## Defect table

Before configuration is taken from the base commit (`95bea18`). The baseline audit measured 1,298 material defects, mostly flat colour on walls, floors and props. Measured counts: 180 `MeshStandardMaterial` constructions and 34 `CanvasTexture` constructions, with no shared procedural set.

| Material family | Before problem | Before configuration | New implementation | Cost impact | Headless status |
|---|---|---|---|---|---|
| Painted plaster (lime wash) | Walls read as one flat cream colour. | MeshStandardMaterial colour only, roughness literal 0.8–0.9, no map | standard: tile 2.4 m, roughness 0.8–0.95, metalness 0, 2 variant(s), hero | 2.00 MiB low / 8.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Terracotta (fired clay) | Roof and pot clay is a flat orange-brown. | MeshStandardMaterial colour only, no map, no normal | standard: tile 0.6 m, roughness 0.7–0.9, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Glazed ceramic tile (talavera-style) | Glazed tile has no grout, glaze or motif. | Flat colour; no ceramic tile texture exists in src | standard: tile 0.4 m, roughness 0.2–0.35, metalness 0, 1 variant(s), hero | 1.00 MiB low / 4.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Aged wood (weathered planks) | Weathered wood is a flat brown (wood `693e30` class). | MeshStandardMaterial colour only, roughness ~0.85, no map | standard: tile 1.2 m, roughness 0.75–0.85, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Finished wood (oiled, polished) | Finished wood has no grain, so it looks like painted card. | Flat colour; glossy trim colour `f0bd63` class, no map | standard: tile 1.2 m, roughness 0.36–0.5, metalness 0, 1 variant(s), hero | 1.00 MiB low / 4.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Woven fabric | Cloth and upholstery have no weave. | Flat colour, roughness literal 0.85–0.95 | standard: tile 0.5 m, roughness 0.85–0.95, metalness 0, 2 variant(s) | 2.00 MiB low / 2.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Woven rug with border | Rugs are flat colour with no border or pattern. | Flat colour, no map | standard: tile 1.6 m, roughness 0.85–0.95, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Handmade paper | Paper sheets are flat cream. | Flat colour; the earlier shared sheet is a canvas, not a fibre map | standard: tile 1 m, roughness 0.88–0.98, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Damask-style wallpaper | Wallpaper is a flat tint. | Flat colour, no map | standard: tile 0.9 m, roughness 0.8–0.92, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Metal (brass and wrought iron) | Metal reads as painted plastic. | Flat colour, metalness literal, no roughness variation | metal: tile 0.6 m, roughness 0.3–0.5, metalness 1, 2 variant(s) | 2.00 MiB low / 2.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Glass (window pane) | Windows are bright flat panels. | Flat colour, opaque; no transparency or sheen | glass: tile 1 m, roughness 0.03–0.08, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Limestone blocks | Stone and ground are flat grey (`67695a` and `9e9086` class). | Flat colour, no map | standard: tile 1.6 m, roughness 0.72–0.9, metalness 0, 1 variant(s), hero | 1.00 MiB low / 4.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Skin (three tones) | Figure skin is one flat tone with no pores or tone variation. | Flat colour, roughness literal | standard: tile 0.5 m, roughness 0.5–0.62, metalness 0, 3 variant(s), hero | 3.00 MiB low / 12.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Foliage (leaves with veins) | Foliage has no veins or mottling. | Flat green, no map | standard: tile 0.6 m, roughness 0.5–0.66, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Marigold petals | Marigold flowers are flat orange discs. | Flat colour, no map | standard: tile 0.4 m, roughness 0.45–0.6, metalness 0, 1 variant(s), hero | 1.00 MiB low / 4.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Candle wax | Candles are flat cream cylinders. | Flat colour, no drips or tone variation | standard: tile 0.5 m, roughness 0.42–0.6, metalness 0, 1 variant(s) | 1.00 MiB low / 1.00 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |
| Emissive paper lantern | Lanterns glow only through a flat emissive colour. | Emissive colour, no emissive map or ribs | emissive: tile 0.5 m, roughness 0.85–0.95, metalness 0, 1 variant(s) | 1.33 MiB low / 1.33 MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |

## Failures

None.

## Shared-library and integration notes

See `src/remaster/assets/materials/CONTRACT.md`. Consumers call `acquireMaterial({family, variant, tier, widthM, heightM, tint})` and must call `releaseMaterial`. Call `disposeUnused()` when a room unloads.

## Known limitations

- Textures are generated from data in Node-compatible code. No browser screenshot has been taken. Visual review is pending.
- Normal maps come from the height field, not from measured or scanned surfaces.
- Glass is an opaque-tinted transparent material. It has no refraction.
- High tier uses 512 px, not 1024 px. Nothing justified 1024 px in this pass.
- The sector bake in `src/world/sector-bake.mjs` folds only untextured meshes. Surfaces using these materials keep their own draw calls.

## Browser verification requirements

Open `tests/remaster/lane-13/material-swatch.html` under the Vite dev server. Capture near, medium and distant views. Check for texture stretching, excessive gloss and visible repetition. Only independent browser review can award VISUAL_PASS.
