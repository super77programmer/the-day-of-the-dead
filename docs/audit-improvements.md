# Audit improvements — 8 November 2026

This update keeps the expanded 7,406 m² supported world, all 31 full-tour destinations, both entrances and the 119 instanced residents plus detailed character rigs. Questions remain optional and discoverable in any order during free exploration.

## Changes

- Replaced 252-triangle fence caps with 20-triangle caps and partitioned the perimeter into conservative local batches.
- Generate only visible 3D title languages and nearby signs. Preserve the English/Spanish crossfade and release geometry after leaving.
- Partition residents into local batches, use simpler round geometry at distance with hysteresis, and reduce distant posing frequency. Add soft contact shadows without scene lights.
- Render neutral town surface textures immediately; load real images progressively. Failed images retain neutral fallback pixels and individual successful loads trigger redraws, including with reduced motion. Entry no longer waits for every texture. Font readiness has a bounded wait.
- Hide the inactive legacy Discover quiz in clue inspection and add Back to question. Preserve answers through clue inspection and reload.
- Give world-only mode its own help. Honor Ctrl/Meta/Alt shortcuts and contain keyboard focus in question cards.
- Show session-only progress when saving is unavailable, and offer discoveries/journal export.
- Recover automatic quality cautiously after sustained healthy frame samples, including intentionally capped 30 FPS tiers.
- Return to a nearby route position on the correct floor. Blend short returns; fade larger changes instead of flying through walls. Reduced-motion mode changes immediately.
- Add an optional map showing the supported ground, current position and all 31 destinations. It does not reveal undiscovered questions.
- Offer Full town and Highlights routes in More controls. Full town remains a continuous 31-stop walk. Highlights visits eight landmarks with brief fades between them and normal pauses at each stop. It is optional and does not remove places or shorten free exploration.
- Add look sensitivity, clearer entrance descriptions, teal question cues and a Start selected tour button accessible from free walking.

## Verification

TypeScript checks and the production build pass. All **126 tests pass**, including nine additional tests for the audited behavior and title/texture lifecycle. Existing scene, collision, world-size, stairs, walking and character checks remain green.

The managed preview could not start: `relay could not open browser port 4173: timed out waiting for relay readiness`. Its status then reported stopped. Browser screenshots, real-device FPS, touch feel and GPU memory remain unverified. No alternate preview infrastructure was used.

## Structural performance comparison

Measured by the same Node/Three.js harness with mocked canvas and unloaded textures. These are mesh/frustum estimates for one main pass, excluding shadows, bloom, points, browser overhead and actual GPU scheduling. They are not browser FPS.

Initial geometry attribute/index allocation falls from **189.05 MiB to 85.59 MiB**. The maximum across the 31 sampled views is **90.78 MiB**, including lazily visible titles. This excludes textures, driver copies, JS objects and retained source geometries.

| View | Estimated triangles before → after | Estimated submissions before → after |
|---|---:|---:|
| threshold | 3,157,087 → 2,684,645 | 2,233 → 2,314 |
| street | 3,287,006 → 1,955,852 | 1,336 → 1,422 |
| home | 3,156,766 → 1,963,114 | 1,367 → 1,435 |
| plaza | 2,177,188 → 1,146,228 | 515 → 574 |
| garden-boulevard | 1,532,618 → 400,584 | 169 → 176 |
| community-pavilion | 5,152,008 → 3,853,702 | 4,313 → 4,467 |
| graves | 1,310,006 → 314,224 | 145 → 158 |

Triangle work falls by roughly 40% at the street, 47% at the plaza and 76% at the graves. Local culling and contact shadows increase mesh submissions modestly in some views; the pavilion remains expensive. Further work should use a real browser trace to determine whether those views are CPU submission-bound or GPU-bound before adding occlusion or changing nearby models. Avoid claiming a specific FPS increase from these results.

The full world still constructs eagerly except for title geometry; larger-scale district streaming is a future architectural option if browser profiling shows startup remains a problem.

## Publication checks still requiring a device

Compare screenshots at the entrance, altar, plaza, skull path, pavilion and graves. Inspect title scales and Spanish transition, distant character transitions, contact shadows and map labels. Test portrait and short landscape controls; measure frame time on a mid-range phone and desktop. Validate highlight fades and guided-path returns visually. Preserve the existing mystical ground light, nearby altar/grave details, people count and world size while tuning.
