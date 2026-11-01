# Neighborhood verification — November 1, 2026

## Executed

- TypeScript check, 15 Node tests, and Vite production build pass.
- Tested deterministic, finite, reversible camera samples; eye crossing; chapter selection; walking boundaries and doorway gating; browser-local memory behavior including malformed records and unavailable storage.
- Browser inspected the entrance, street, open home, offering details, moving procession, garden, named lantern release, ascent and camera return.
- Checked desktop compositions at 1280×720 and 1440×900, plus 390×844 mobile emulation. No document horizontal overflow. Mobile character navigation, controls, and drawer layouts inspected.
- Switched portrait → water explanations, closed details, moved chapters, entered walking mode, used W, and returned with Escape.
- Reproduced and fixed reading-mode return resetting the visitor to the threshold. Rechecked a procession → reading → procession round trip.
- Dedicated a test candle on the local-preview origin, observed its named lantern rising above the garden, then checked the persistent record and clearing through the UI. No test dedication is submitted to a server.
- Browser console showed no errors or warnings in the checked flow after material cleanup.
- Opened `/?no3d`, confirmed the complete reading view, zero canvas elements, and a disabled 3D-return control.
- Added scene-derived solid colliders for houses, doorway walls, furniture, pots, altar tiers, bandstand, and memorial table. Free walking slides beside these objects. The renderer samples the entire guided neighborhood route against the actual transformed collider bounds; the check reports zero intersections with an 18 cm camera clearance.
- Straightened the home's departure through the center of the open doorway, with a regression test for that passage.
- Added English-to-Spanish word transitions in the welcome and learning checkpoints. Checkpoints pause movement and blur a retained frame of the same world, avoiding a cleared WebGL buffer during compositor changes. Returning immediately restores the live 3D camera.
- Browser-checked the compact mobile checkpoint, visible blurred street, Spanish title and English explanation, Look around transition into exploration, and return to guided doorway travel.

## Preview content

The user confirmed this is the concept/design preview for next week. Full presentation requirements and content will follow separately. `src/world/checkpoints.ts` centralizes the current sourced preview explanations for replacement when that brief arrives. The 3D neighborhood remains the primary experience; reading is an optional alternative.
- Impeccable detector reported only generic Fraunces-popularity warnings. The user-approved typography is retained.

## Performance and boundaries

The world uses shared materials, batched rigid character parts, per-zone static batches, instanced petals, bounded pixel ratios, an optional bloom tier, and pauses rendering when reading/details are open or the page is hidden. Live diagnostic DOM attributes expose render calls, triangles, and a rolling observed frame rate for QA. During the initial multi-tab checks, the emulated mobile scene ran around 31–32 fps and desktop home/plaza views around 37–40 fps; those are local observations, not physical-device guarantees. The later zone batching reduces unnecessary off-camera geometry.

The default renderer bundle is about 577 kB minified / 152 kB gzip; Vite reports its normal 500 kB chunk warning. It is loaded dynamically after the HTML UI. The large illustrative triptych is lazy-loaded in reading mode.

Reduced-motion entry and WebGL-error fallback were reviewed in code. The complete reading alternative and its return flow were browser tested. Physical mobile hardware, forced GPU context loss, and OS-level reduced-motion emulation were not available in this verification surface.

Independent review was requested, but the review agent could not run because of an account usage limit. Review was completed directly through source inspection and the browser checks above; no independent-review claim is made.
