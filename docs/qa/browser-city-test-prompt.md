# Independent browser acceptance test

You are testing the latest Día de Muertos release, not editing it. Treat every observation as evidence, not a reason to declare the app perfect. Use the actual browser UI. Do not simulate completed steps by changing application state in JavaScript. Read-only DOM, performance diagnostics and native media currentTime inspection are useful. Do not clear a user's real saved progress; use a fresh/private profile for destructive reset tests.

Target: the latest release on https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site, matching the published source commit in the release record. A PR preview can also be tested, but record its exact commit separately. Record the exact URL and build SHA before testing.

Record the release/commit shown in the accompanying report and UTC test time. In DevTools Network, retain the document and JS asset names so the build can be identified. Record browser/version, OS, CPU/GPU, viewport, DPR, zoom, display refresh rate, power mode, graphics quality, cache state, extensions, and whether audio output can actually be heard. If unavailable, write “not observable.” Never infer FPS from mesh counts or claim audible playback from a moving progress bar.

## New environment and camera acceptance

Read `docs/qa/pr6-environment-refinement.md` for the affected code and CPU-only evidence. Compare screenshots of all 14 street/plaza house exteriors and all five Afterlife elevations/roofs from front and sides. Check tile seams, rafters/gables, shutters, glazing, plaster repetition, stone/Talavera trim, doorway petal carpets, and courtyard planting. Confirm no new details block doors, floors, staff or activity props. Check the actual guided plaza checkpoint over at least two complete parade laps; Catrina and the float must not clip or fill the immediate camera space. Inspect all character hats, flowers, clothes and foot contact. Check the far city and bridge from their intended viewpoints. Test 1440×900 and 390×844, with captured graphics quality, DPR and zoom. Return explicit Pass/Fail/Not tested per area, then rerender identical affected views after fixes.

Cancel a crossing before the fade starts, during realm preparation, at takeoff and on the bridge. Repeat while the soundtrack is playing, paused and stopped. Escape must restore **free walking** at the Living memorial; a deliberate pause remains paused, and an already-playing La Bruja must retain its position when skipping to Arrival.

## First: reproduce the previous blockers

1. Fresh profile: no completed discoveries or story actions. Choose Afterlife from the entrance. Watch the entire crossing without seeking. On arrival, screenshot the elder, chapter card, HUD and title together. They must all agree on **Arrival Terrace, 1/15**. Abuela should remain there until you choose another stop or the optional escort. No automatic jump to concert/waterfalls.
2. Repeat in a separate fresh profile using **Skip crossing** at early, middle and late points. It must be reachable without opening the music player, also at 1366×768 and 200% zoom. Both paths must yield the same safe Arrival viewpoint and first chapter.
3. Guided sequence must be **terrace → overlook → concert → waterfalls → customs → spirit-street → bakery → flower-shop → alebrije-gallery → café → market → cantina → workshop → music-hall → candle-maker**. Before each action, verify the chapter card/title/counter/scene/announcement agree. Complete all fifteen activities and use the final Return button. It must return to the actual Living World memorial with walking control. A replay starts at 1/15 while preserving discoveries. Jumping away via the route menu must close the old story card.
4. Open `/game.html` (or `/game`, if the host supports that route). Initially, after Reset, and after toggling the cubic bonus, no victory overlay at x=0. Walk manually to x=24, then independently Auto-trace to x=24. Repeat with cubic to x=28 and 14/14 marigolds. Pause demo mid-path and resume. Victory appears only at the true endpoint. Photograph graph, position, controls and status together.

## Complete both worlds

Test all four entrance choices separately. First-time primary action should clearly start a guided journey; free exploration has no forced questions; Challenges preserves all nine exhibits. Both songs must remain bundled/local and no automatic narration should start.

Complete the Living World route once continuously, then inspect every named checkpoint through Journey: entrance, house, music salon, hearth parlor, dining room, continuous staircase, bedroom/lounge, playroom, West Study, courtyard, plazuela, artisan rooms, evening homes, market/canal, concert, cemetery, grave altars, Panteón interior, memorial. Record every location actually visited. Check every doorway and staircase in both directions. Try corners, counters, railings, ceiling/floor transitions and returning from interiors. Record inaccessible doors, camera clipping and lost controls with coordinates or nearest stop.

Afterlife: walk, do not rely solely on checkpoint jumps. From Arrival reach the memory window, concert, falls vista, remembrance pavilion, Spirit Street, bakery, florist, gallery and café, then walk back. The city must feel like a distinct realm with finished open interiors, signs and everyday residents. Inspect the masonry oven and shaped bread, florist pergola/baskets, distinct owl/rabbit/lizard artwork, café seating/cups/guitar and the same grandmother photograph as the Living house. At the overlook, a clearly miniature memory vignette recalls the ofrenda and vigil; it is not a literal view of a second fully rendered city. Check roof/sightline composition, overly bright windows, invisible collisions and obvious unfinished structures. Distant skyline silhouettes are scenery, not promised entrances.

Look for the silver-braided elder, cream embroidered clothing, ochre shawl, smiling expression, lantern reception and clear sightline at eye height. Compare with the portrait in the Living home. Is the connection understandable without exposition? Does the story allow grief, affection and everyday happiness respectfully? Do not treat the fantasy city, glowing bridge or alebrijes-as-guides as a factual universal belief. Check that traditions are contextualized and sources remain available.

## Interaction and NPC stress tests

For each of Luz, Elena, Marisol, Inés and Mateo: try from the guided position, beside the counter, outside the doorway, behind the side/back wall and on an incorrect floor. Record whether interaction is available and whether the explanation matches the person. No conversation through walls or wrong floors. Confirm the tour destination itself is safe and within valid interaction range.

Observe street residents, welcoming citizens, band, dancers and parade for at least 5 minutes. Block each pedestrian's path for 15 seconds, then leave. They should yield and resume, without entering lamps, walls, furniture or one another. Look for foot sliding/ground penetration, abrupt turns, synchronized poses, repeated greeting loops and stale personal-space collisions. Turn ambient motion off and on; moving figures should freeze and resume coherently. Check that café tables/chairs, shop counters and resident footprints are solid without blocking routes.

## Portal recovery and realm isolation

Interrupt with Escape, Living World return, route selection, reading view, tab backgrounding and Restart at takeoff, near the aperture, on the bridge and reception. Repeat with reduced motion and with music paused/buffering. Each route must return safe control on a valid floor; no stranded cinematic camera or lingering input block.

Read-only inspect `#world.dataset.realm` and `.afterlifeBuilt`: before first crossing the Afterlife should not be built; after intentional entry it may be cached. Only one realm should render/simulate at a time. Living geometry remains cached for return; do not mistake retained cache for a memory leak. There must be no physical stair winding out of the Living city into the Afterlife. Record any first-entry shader/asset hitch separately from steady-state performance.

## Audio: listen as well as inspect

Quiéreme mucho belongs to Living World, La Bruja to the Afterlife. In free exploration, movement remains under your control while the appropriate local recording plays. In the music tour, camera movement/crossing follows real media playback, including pause and seeks. After Arrival the fifteen-stop story is visitor-paced; La Bruja and music-reactive effects continue. Never call this visitor-paced section time-locked choreography.

Let both recordings play through once. Test Play/Pause, loading/retry states, seeking, playback rate, switching worlds, repeated entry, soundtrack close/reopen, restart, a modal drawer, and tab switching. No duplicate media owners, overlapping songs or accidental restart on background return. A deliberate world/song change may select the other track. Block autoplay in a fresh profile and confirm the visible Play/Retry control works after a gesture. Note actual currentTime before/after each operation and whether audio was heard. Test `/music.html` separately. Inspect required audio requests for failures; optional user-selected local media must remain optional.

## Save, controls and responsive UX

Complete actions and exhibits, change quality/motion settings, refresh in each world and Resume. Restore a named safe checkpoint, discoveries/activities/settings; do not restore a mid-portal, wall, guided movement or invalid-floor pose. Export/import a progress backup in a disposable profile and verify merges do not erase completed actions.

At 1440×900, 1366×768, 390×844, 100% and 200% zoom: inspect entrance, soundtrack expanded/minimized, Skip, chapter cards, route menu, questions, reading, game and final return. Check tab order, visible focus, Escape, screen-reader labels, readable contrast and reduced motion. The route menu should expose both world sections immediately and keep Close accessible. During checkpoint fades, no stale hotspots/counter should float over darkness. Note obscured world content and click targets under 44px.

## Performance and asset evidence

Use Chrome/Edge DevTools, not subjective impressions alone. Capture one cold start and one warm start; record first visible scene, controls ready, first camera movement and first crossing. Record 20–30 second Performance traces at Arrival while rotating rapidly, concert, cemetery interior, Afterlife street, Afterlife concert and repeated portal return. Report median FPS, low percentiles, long frames, sustained drops below30 FPS, JS heap, renderer draw calls/triangles (from `#world.dataset` when exposed), and GPU memory only when actually observable. State instrumentation overhead and quality tier.

Use auto quality for several demanding minutes. Then manually switch Lighter/Balanced/Candle glow and return to Automatic. No repeated visible tier oscillation. Observe heap after 1, 3 and 5 round trips with comparable idle periods; distinguish a stable cache plateau from continuing growth. Capture Console errors/warnings and Network failed required requests throughout. Export trace/HAR only after excluding private data. A passing unit suite does not substitute for these observations.

## Report format

- Build + configuration + exact coverage; separate completed routes from checkpoint samples.
- P0/P1/P2 defects: concise title, starting state, numbered reproduction, expected/actual, frequency, screenshot/video and console/network/time evidence.
- Acceptance table: Pass / Fail / Not tested for each section above. No invented measurements.
- Performance table per scene with trace duration, graphics tier, FPS/frame times, memory and renderer submissions.
- Top five visual/UX improvements grounded in screenshots; identify which are defects and which are preferences.
- Final recommendation: keep draft / needs fixes / ready for owner review. Do not merge or publish anything.
