# An unhurried, inhabited home

The user requests slower predictable scrolling, a courtyard approach that does not appear to pass through walls, and a larger home with an opening door, a real staircase, a view down toward the family, and children playing a console upstairs. Preserve the approved warm 3D neighborhood and cultural content.

## Motion thesis

The entrance and the opening home door are the focal sequences. Guided movement follows physical distance at a walking pace, with bounded acceleration and no large wheel/touch impulse jumping across the world. GSAP owns presentation sequencing and input observation; the renderer owns one camera. Story pauses retain the existing blurred environment. Floating signs become readable at a distance and recede before the visitor passes them.

## Implementation

1. Reproduce current movement and the courtyard turn. Add failing tests for bounded navigation speed, physical-distance mapping, doorway clearance, floor height and stair continuity.
2. Build a pure route-distance/pacing module. Map native scroll to arc length; use a GSAP ticker to advance with a capped walking velocity, and GSAP Observer to tame wheel/touch deltas. Preserve keyboard, scrollbar, reading return, reduced motion and chapter navigation. Lengthen the scroll rail to a physical 260 pixels per meter, never less than 32,000 pixels; button navigation uses the same paced controller.
3. Widen the courtyard access by moving the nearby blocking street facade away from the passage. Guide visitors around the actual building corner before looking into the courtyard. Include camera-body and near-view checks.
4. Add an original upper-home module: stair hall west of the dining room, 18 steps rising 3.3 meters, open landing, guarded void, and a furnished playroom with two children and a PlayStation-style console/controller. Use original local screen graphics, no external game footage. The implementation agent owns only this new module; root owns integration.
5. Open the dining room's west doorway and add a pair of animated front doors to the main home. Door movement follows approach and is reversible. Expand guided stops through the staircase, playroom and overlook. Add vertical-aware collision bounds and continuous walkable floor heights; exploration follows the same actual stair opening.
6. Keep animation and geometry bounded: static batching by room/floor, distant actors culled, no extra shadow-casting animated meshes or per-object lights. Adapt navigation controls to nine stops without mobile overflow; keep chapter content legible and signs away from the camera.
7. Review the upper module for spec, then quality; review integrated pacing and collisions. Browser-check actual wheel travel, touch-size layout, every doorway, ascent/descent, playroom, courtyard, reading return and pause behavior. Run TypeScript, meaningful tests and build. Publish to the existing private Site and sync source to the existing GitHub repo.

## Spatial contract

The dining room remains x [-13.2,-7.8], z [-16.65,-7.8], ground floor y=0. A west opening at x=-13.08 spans z [-15.8,-13.6]. New stair hall is x [-17.8,-13.2], z [-16.65,-7.8]. Stairs run north at x=-16.2 from z=-14.2 (floor 0) to -8.8 (floor 3.3), width 1.8. The north landing connects west into the playroom x [-23,-17.8], z [-16.65,-7.8], floor 3.3. A gallery along x [-14.8,-13.2] at floor 3.3 looks into the dining room over a lowered west wall. Walking eye height is floor+1.75; upper geometry must not block ground-floor travel. The stairs and floor surfaces themselves are walkable, not horizontal collision obstacles.
