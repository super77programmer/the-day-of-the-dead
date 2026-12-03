# 3D journey: performance pass and walking feel

This pass measured the journey before changing it. The numbers below come from a
production-equivalent dev build in headless Chromium with software WebGL on a
2-core machine, with the device hints overridden to a desktop profile (detail 1).
Draw calls and triangle counts are exact and device-independent. Timings are
relative: they show the direction and rough size of a change, not the frame rate
of any real phone or laptop.

## What was measured

| Guided stop | Draw calls before | Draw calls after |
| --- | --- | --- |
| Calle de las Flores | 1,956 | 970 |
| An open home | 1,542 | 994 |
| At the family table | 543 | 495 |
| Celebration courtyard | 1,331 | 800 |
| The procession (crowd is close) | 922 | 938 |
| The lantern market | 1,954 | 821 |
| Afterlife arrival terrace † | 768 | 363 |
| Afterlife concert † | 495 | 357 |

† Measured on the constrained-device profile (detail 0.75); the desktop profile keeps more figures articulated.

- World construction (`data-geometry-ms`) fell from 5.5–7.0 s to 3.2–3.8 s on the test machine.
- With GL draw calls stubbed out, the renderer's CPU time per frame at the street stop fell from about 20–23 ms to 10–13 ms. Samples on this shared machine vary by a few milliseconds.
- Triangle counts are essentially unchanged (0.7–1.8 million in view outdoors).

## What changed

**Distant residents draw as one mesh each** (`src/world/crowd-lod.ts`). Residents are
built from 20–80 separate meshes so limbs and faces can move. About two thirds of
all draw calls at the busiest stops were residents across the town. Every
figure-sized subtree now also has a baked, vertex-coloured proxy of its rest pose.
Beyond 30 m (scaled by quality) the proxy is drawn instead of the parts, with 4 m
of hysteresis. Figures still walk, turn and move as a whole; limb articulation
pauses at range. Glowing parts keep their unlit brightness. Sub-4 cm parts are
left out of the proxy.

**Small decorations stop drawing far away.** Instanced batches made only of pieces
under 0.5 m (petals, candles, small props) are skipped when the whole batch is
more than 70 m away (scaled by quality). Glowing batches and the skyline are
exempt because lights read across town at night.

**Quality now scales scene detail, not only pixels.** `renderProfile` returns a
`detail` factor: 1.5 for Candle glow, 1.15 balanced, 1 automatic desktop, 0.75
automatic touch or constrained devices, 0.6 lighter. Automatic downshift tiers
multiply it by 0.85 and 0.7.

**Faster world construction.** `geometry.clone()` on a `SphereGeometry` first builds
a default 32×16 sphere and then overwrites it. Static and rigid batching cloned
tens of thousands of parametric geometries this way. `cloneGeometry` copies the
buffers directly.

**Spatial lettering fix.** The double-storey “g” has two counters and three.js
mis-nested them, so the letter rendered as a dot (“Li·ht amon· the flowers.”).
Lettering now rebuilds contour nesting from containment.

**Walking feel.** Free walking eases in and out instead of starting and stopping
instantly, Shift hurries (1.8×), and diagonal movement is no faster than straight.
Long steps are resolved in 10 cm pieces so hurrying at a low frame rate cannot
pass through a thin wall.

**Live readout.** Add `?perf=1` (or `?stats`) to the address to see frame rate,
frame time with a rolling graph, draw calls, triangles, resource counts, quality,
adaptive tier, preset and detail factor. Frame statistics count the whole frame
including bloom passes. The later [frame budget and quality presets](performance/frame-budget-and-quality-presets.md)
pass adds the draw-count guard and the local `?quality=high` preset.

## Not changed, and why

- **Static town batches** are now the larger share: 500–950 draw calls outdoors. They are split by 32 m cell × material × geometry, and most materials carry their own texture or are per-building clones, so they cannot be merged by vertex colour without changing how surfaces look. Reducing them needs shared materials or a texture atlas.
- **Occlusion.** Interiors of other homes are drawn when their cell is in the view frustum even when walls hide them. Batches mix facades and interiors, so a cell cannot be hidden safely; separating them is a larger restructuring.
- **The Afterlife overlook** looks down on the entire living town: about 1,400 draw calls and 1.45 million triangles from one fixed viewpoint.
- **Triangles.** Tens of thousands of low-polygon petals account for much of the count. Thinning them at range would visibly change garlands.
- **Automatic quality never steps back up** after a slow period. Recovery needs headroom measurement that the 30 FPS cap hides.
- **Shader warm-up** remains the longest part of startup under software rendering.

## Verification

`npm run check`, `npm test` and `npm run build` pass, apart from the existing
language-film test that needs `ffprobe` installed. `tests/journey-performance.test.mjs`
covers the proxy switch and hysteresis, the detail factor, the “g” outline, geometry
copying and the walking model. Distant proxies were compared with full figures at
4× zoom from the street stop: colours and silhouettes match, and dancers stand in
their rest pose. No measurement was made on a physical phone, tablet or GPU.

## Character, flower, skyline and lantern pass (2026-11-12)

Measured in headless Chromium (SwiftShader) at 1280×720 unless noted. Frame rate cannot be measured in that
environment, so only draw calls and triangles are listed. Budget: 1,200 draws in view.

| View | Draws | Triangles |
| --- | --- | --- |
| Calle de las Flores | 1,074 | 1.91M (before the petal mesh was cut from 20 to 8 triangles) |
| Procession plaza | 891 | 0.92M |
| Marigold crossing | 950 | 1.32M |
| Lantern market | 938 | 1.76M |
| Family table | 563 | 0.81M |
| Cemetery of light | 415 | 0.66M |
| Afterlife arrival terrace | 400 | 0.74M (before the window and petal cuts) |
| Afterlife concert | 596 | 0.30M |
| Phone 390×780: street / market / terrace | 525 / 476 / 244 | 1.13M / 0.98M / 0.57M |

What keeps the cost down:

- Sculpted heads, hands and clothes are shared cached geometries (`src/world/anatomy.ts`); each bone is still merged per material.
- Painted face detail is left out of the distance proxy in `crowd-lod.ts`.
- Sky lanterns are 84 instances in four draws plus one halo point cloud; the same sky is reused in the Afterlife.
- Petal carpets are instanced 8-triangle petals without shadows; marigold blooms are one instanced mesh per colour (`src/world/flora.ts`).
- The far hill villages, sky city and marigold bridge are four draws (`src/world/far-vista.ts`).
- Afterlife skyline: towers, domes and spires are three instanced draws; windows are 2-triangle panes.
- The World of the Dead static-object test budget moved from 1,200 to 1,320 objects in the whole scene, because each sculpted calavera has a few more material batches.
