# Neighborhood verification — November 1, 2026

## Executed

- TypeScript check, 36 Node tests, and Vite production build pass.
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

## Spatial-lettering refinement

- Verified the user-reported detail flow in production, then hardened pause capture so repeated offering changes keep the valid scene frame. Rechecked candles → water → candles with the altar visibly retained and blurred.
- Welcome and chapter headlines now render as beveled, scene-positioned geometry with the existing licensed font's outlines. Mobile framing at 390×844 keeps the street welcome inside its flower arch with no horizontal overflow.
- Tests cover the English reading interval, slow bilingual transition, persistent Spanish, and reduced-motion state.
- Moved the plaza noticeboard away from the guided camera corridor to avoid the oversized close-up seen in the user's screenshot.
- Reduced small floral meshes, instanced paper banners by material, consolidated text geometry groups, precompiled shaders before entering, capped default pixel density, and load optional bloom only on demand.
- At the same local home stop, observed render geometry fell from about 420,452 triangles before this refinement to 316,022 in the first refined capture. Later text-group consolidation also skips the invisible language. Local mobile emulation showed about 52 fps at the street stop during the checked pass. These are local observations, not physical-device performance guarantees.
- Checked the optional Candle glow load and return to Balanced without console errors. The focused review scored its retry/fallback fix resolved.
- The shipped spatial font is a 45-glyph, approximately 35.7 kB subset of the existing licensed face. No new third-party font or model download is required.
- Impeccable detector reported only generic Fraunces-popularity warnings. The user-approved typography is retained.

## November 2 expansion

- Added a connected dining room with four seated, subtly animated family members, a laid table, domestic props, and a compact JBL-style boombox. Added a west courtyard with two dancing neighbors, a buffet, string lights, and a party speaker. The scene uses original procedural geometry and no external models.
- Seven guided stops now visit these spaces through real openings. Scene-derived collision sampling reports zero intersections over the full expanded route. Moved an existing flower pot away from the new doorway.
- Independent family-module spec review passed. The integration review caught look-target cancellation at both turnarounds; continuous unwrapped viewing angles now keep the target eight meters away. Across 10,001 samples the maximum angular step fell from 24.3° to 1.14° per 0.0001 progress. The new regression is included among the 21 passing tests.
- Kept the camera centered through the full skull socket and faded the dark surround before the face crossing. Browser inspection of the crossing showed the actual street without a dark obstruction.
- Floating Spanish wayfinding replaces the main walkthrough placards and fades gently when passed at close range. Chapter headlines keep their English-to-Spanish timing.
- Retained precompiled lighting variants by keeping the dining light outside the culled actor group. Cached static sunlight shadows, culled distant performers, reduced miniature skull detail, and lowered distant flower-petal geometry from 36 to 20 triangles per petal while preserving the entrance skull's floral detail. Balanced pixel density is capped at one.
- Browser inspected family and courtyard compositions, the connected travel, retained checkpoint blur, and seven-stop controls. The checked console had no warnings or errors. Local foreground observations before the final petal reduction were about 39 fps in the dining room and 43 fps in the courtyard; physical-device performance is not guaranteed.
- Final 390×844 mobile check showed the full family title, seven navigation stops within the viewport, zero horizontal overflow, and about 50 observed fps / 125,280 submitted triangles at the family stop. The viewport override was reset after testing.

## Performance and boundaries

The world uses shared materials, batched rigid character parts, per-zone static batches, instanced petals, bounded pixel ratios, an optional bloom tier, and pauses rendering when reading/details are open or the page is hidden. Live diagnostic DOM attributes expose render calls, triangles, and a rolling observed frame rate for QA. During the initial multi-tab checks, the emulated mobile scene ran around 31–32 fps and desktop home/plaza views around 37–40 fps; those are local observations, not physical-device guarantees. The later zone batching reduces unnecessary off-camera geometry.

The default renderer bundle is about 679 kB minified / 193 kB gzip, including dimensional type, expanded rooms and the city/cemetery; Vite reports its normal 500 kB chunk warning. It is loaded dynamically after the HTML UI. Optional bloom loads in separate chunks only when requested. The large illustrative triptych is lazy-loaded in reading mode.

## November 3 — City of remembrance and brisker travel

- Ground exploration envelopes increase from 1387.815 to 2668.415 square meters, +92.2745%, as an exact rectangle union before collision exclusions. The new supported floor is connected to the market by a real lane. Tests guard the area ratio, overlap counting and connected exploration.
- Added seven avenue homes, flower stalls, bicycles, porches, an original children's courtyard game, 17 fictional decorated graves, an open memorial pavilion, 19 residents including five children, and 18 distant homes on five retaining terraces. Existing scenery is retained. No film assets or extra PointLights were added.
- Fourteen stops now cover a 420.36-unit route, versus 283.25 previously (distance plus turn allowance). The travel cap increases from1.6 to2m/s; guided target speed from1.25 to1.6m/s; acceleration2.5m/s² and queued intent<=2.2m preserve controlled input. The longer route still takes more total time; individual travel is modestly faster.
- Independent review checked 30,001 actual-height positions against873colliders, and another15,001 city positions with .3m body radius: zero intersections after moving a market pot and lantern post out of the new corridor. Actual resolveWalk reaches all24 waypoints market→graves→return→garden; no unsupported ground samples. The original camera pose/target/FOV through .9 is unchanged.
- Playtest findings fixed: blocked market exit, empty cemetery horizon, backward-facing close-up portrait, a cramped intermediate-width footer, an above-frame grave headline, and Next incorrectly selecting the street near the garden. New adjacentStop regression verifies the return and every ordinary next-stop pair.
- Static instancing audit preserved891,389 static triangles and873colliders.36newbatches replace26,428 repeated primitives; maximum transform/bounds difference under.000004m. Stored position values fall from3,063,681 to1,052,106. Same-process construction benchmark3344→1342ms. Runtime explicitly disposes instance buffers.
- Browser observed geometry construction1934–2216ms, route validation118–120ms and first-ready2785–3088ms after optimization. Representative local grave view showed38–39calls/about144,980triangles; observed frame rates are local, not physical-device guarantees. Browser checks covered entrance/street, avenue children, guided cemetery→grave travel, checkpoint blur, Explore with W, Escape and reading return. At390x844 the smaller grave headline fits, the current stop remains visible in the scrolling14-stop strip, and there is no page overflow. A strong3-page gesture advances a short distance, observed accelerating at.5m/s immediately afterward. The final full return/finale and live verification are recorded in the delivery response.

## November 3 — Lantern quarter and larger sky

- Added an eastern district with 21 additional homes/backdrop terrace buildings, three stalls, four residents, a below-deck canal, a marigold-lined bridge and finished retaining terraces. The authored addition spans x12.97..66.49 and z-77.84..-33.7. Existing ground was cropped to the canal bank so the water remains visible beneath the bridge.
- Eleven destinations now connect the town. The physical route measure increases from 220.47 to 283.25 travel units (translation plus time allowed for turning), about 28.5 percent. The 1.6 m/s velocity cap, acceleration and bounded input queue remain unchanged.
- Independent spec review sampled 7,851 actual-height guided positions against 380 scene colliders, with zero intersections after moving an existing garden planter away from the new entrance. Walking across actual colliders reaches x34; attempting to leave the bridge stops at z-50.32. A later viewpoint adjustment remains inside the open court.
- Stars increased from 520 to 1,980 across two seeded point clouds. Seven staggered 120-particle fireworks replace three 76-particle bursts; maximum radius increases from 4.2 to 6.8 meters. Tests verify deterministic values, finite bounds and continuous brightness at launch, burst and cycle boundaries. The moon radius increases to 4.1 meters. New sky resources have explicit disposal; no dynamic lights were added.
- Desktop browser review checked the crossing, market composition, readable Spanish 3D text and retained-world checkpoint blur. It caught flags crossing the original market title; the final viewpoint places the title above the central paper strand. Console checks returned no warnings/errors.
- At 390x844, the market title and eleven stop controls fit without document overflow. A strong three-page scroll gesture moved a short distance at walking speed (observed 0.68 m/s during acceleration). Next-place travel returned through the bridge to the garden. The complete lantern finale reached its 19-second hold and Return to the garden restored normal controls. The temporary viewport was reset afterward.
- Local observed frame rates were approximately 101 at the crossing, 86 at the market and 78 in phone emulation. These observations are environment-specific, not guarantees for physical devices. The final TypeScript check, all 33 Node tests and the Vite production build passed.

## Finished home, moonlit procession and farewell

- Home spec review independently checked 2,631 actual-height positions with zero collisions. A quality pass checked the complete route at 10,001 samples for desktop and mobile: zero collisions and at least one meter of overhead clearance in the home. Broadening the playroom opening improved the closest departure view from 0.46 meters to 1.36 meters desktop / 1.63 meters mobile.
- Replaced the timber cage effect with slimmer iron guards and finished stair materials/supports. Completed the double-height dining roof and walls, added domestic traces and a paper-folding relative, and retained all existing diners and children. Browser inspected the clearer overlook into the furnished dining room.
- Added 520 seeded stars, a textured moon, three 76-point fireworks and four welcoming marchers; the plaza group follows a broader walking loop. Motion-off preserves current transforms and particle poses. Rendering still pauses with the page hidden or an explanation open.
- The 19-second farewell owns the camera explicitly, follows the rising lantern, then holds a bilingual closing view. Skip, replay, garden return, reading, hidden-page and motion-off branches were reviewed. Lantern paper is emissive so release does not change the precompiled scene light count.
- Added deterministic/bounded firework tests, central-lane procession bounds and monotonic finale ascent tests. TypeScript, 31 tests and the production build pass.
- Browser ran the complete ascent through the 19-second hold, verified the bilingual closing view over the real sky, then tested Skip, Return to the garden and Begin again. The checked browser console had no errors or warnings. The release adds no light-count shader change.

## Unhurried open home

- Reproduced a three-page scroll moving 2,160 native pixels through roughly a fifth of the original rail. The final GSAP Observer limits that same large gesture to 264 scroll pixels, approximately one measured travel meter. Pending input is bounded to 1.8 meters, and the renderer advances with acceleration and a 1.6 m/s upper limit. The measured rail is now about 58,000 pixels at the checked viewport; turns receive their own travel time.
- Added nine stops, opening double doors, 18 visible stairs rising 3.3 meters, a north landing, a guarded gallery overlooking the family table, and a furnished upstairs room with two children and held controllers. The original TV game updates at 384×216 / 10 fps and freezes with ambient motion.
- Upper-room spec review passed with independent dimensional checks and 541 clear ascent samples. Integration review found and resolved a landing rail graze and a conditional floor-height snap. The final dense route check reports zero actual-height collisions across 10,001 samples, including door bounds. Maximum sampled stair Y step is 1.86 mm per 0.00001 progress.
- Widened the courtyard forecourt, added a flower gate, and delayed the viewing turn until the street facade is cleared. Independent forward-ray sampling found no surface within 0.6 meters of the camera across the approach; minimum forward clearance is 2.33 meters.
- Automated tests now cover route-distance inversion, bounded movement after an extreme scroll request, cancellation of queued input on reversal, vertical-aware furniture collisions, continuous walking ascent/descent, and guided landing continuity.
- Direct Journey selections use a short fade; next/previous traverses the complete physical route. Resize preserves the distance scale. Reading and paused-story paths retain explicit ownership of the camera.
- Browser verified a cold direct visit before any scroll, the paced family-to-playroom journey, the original animated game and held controllers, and 390×844 room framing with all nine controls inside a 318-pixel footer and no page overflow. Responsive framing broadens only around the playroom stop; its eye remains inside the room. Upper rooms have ceiling caps with more than a meter of camera headroom. Viewport overrides were reset.

Reduced-motion entry and WebGL-error fallback were reviewed in code. The complete reading alternative and its return flow were browser tested. Physical mobile hardware, forced GPU context loss, and OS-level reduced-motion emulation were not available in this verification surface.

The initial independent review was unavailable because of an account usage limit. A subsequent source review of the spatial-lettering refinement completed successfully; it found one lazy-postprocessing retry issue, which was corrected with caught failures, reset loading state, and a visible balanced-view fallback. Browser verification remains the primary agent's work.
