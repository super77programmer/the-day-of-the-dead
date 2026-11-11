# Frame pacing and the Afterlife journey

## Performance findings and changes

Music updates marked the scene dirty, bypassing the old render-cap check. Much of the simulation also ran before that check. A phase-locked gate now runs before camera/world simulation and rendering, independent of dirty state. It retains fractional cadence at 90/120/144/240 Hz, consumes the latest media-clock state and drops missed frame slots after backgrounding rather than replaying a backlog.

Simulated ten-second streams with every frame dirty admit approximately 600 frames at a 60 FPS target, including 120/144/240 Hz callback streams. This is an admission-policy regression test, not measured browser FPS. Actual GPU/main-thread timing remains unavailable.

Automatic desktop rendering changes from a maximum 1.65M to 1.2M physical pixels (27.3% less maximum pixel work), from 1536² to 1024² shadow maps (55.6% fewer shadow-map pixels), and skips bloom. Balanced and Candle glow remain manual choices. This trades some default sharpness/shadow resolution/glow for lower rendering cost; it does not remove cultural details or geometry. Automatic quality now responds to sustained sub-target performance (including 40 FPS against a 60 FPS target) rather than waiting until below 28 FPS. Sampling windows reset when the requested cap changes, preserving recovery/backoff behavior.

Static zone batches cache their baked world transforms. Doors, actors, flags and flames remain dynamic. An actual-town regression verifies static matrices through opening, street and interior updates. The same offline scene inventory retains every view's mesh/triangle counts, including Arrival 1,280 meshes / 1,506,671 triangles. Upfront world construction remains a startup cost; these fixes do not establish a measured startup-time or smoothness guarantee.

## Content audit

The existing Afterlife already has ten accessible destinations, five inhabited shops, a cinematic bridge/escort route, performers, a parade, memory threads and bilingual place cards. Its main gaps were a dedicated visitor-paced guided story, sustained cultural explanation, connected actions/progression and an ending that returns the theme to living people. The Tour button previously restarted the full two-song journey.

## New remembrance journey

In free Afterlife exploration, Tour starts a ten-stop story. It is also available from the controls menu as Afterlife journey. Stops are:
1. Arrival terrace: a welcome and the fictional bridge.
2. Remembrance pavilion: photographs, names and ofrendas.
3. Bakery: food, a family recipe and regional variation.
4. Flower shop: cempasúchil, scent and welcoming paths.
5. Alebrije gallery: folk art versus fictional spirit guides.
6. Café: everyday memories, grief, laughter and consent.
7. Spirit Street: the relationships behind a remembered life.
8. Concert: songs and different ways of gathering.
9. Waterfalls: distinguishing fantasy scenery from living traditions.
10. Overlook: a remembrance promise and return to the Living World memorial.

Each stop offers a private reflection and symbolic action, followed by a character/story response. Shop actions require the existing shopkeeper proximity/floor/room checks; other stops require physical proximity on the correct floor. Next unlocks after that chapter's action. These gates apply only to this story: free exploration, all districts and the existing optional questions remain available.

Actions strengthen the existing light connections to living ofrendas. Progress persists locally and merges through journey backups. A completed tour can be revisited without erasing progress. The final response explicitly connects remembrance to ordinary acts among living people and offers a return to the memorial. No personal reflection text is collected. No voice narration, external AI or new geometry was added. Existing Spanish place cards and questions remain available; the new chapter panel is English.

The bridge's existing cinematic gains short contextual captions. Chapter visits use existing named safe placements, with explicit Visit next stop actions; they are chapter cuts, not newly authored continuous walking camera paths. The existing media-clock musical tour and continuous on-foot bridge route remain separate experiences. Actual camera comfort and visual composition still need a PC playthrough.

## Verification and release

Focused tests cover frame admission, target-aware quality recovery, static transforms, story ordering/replay, proximity gating, every chapter action, return-home completion and backup merging. The full run and final build results are recorded on PR #5. Browser control remains blocked by navigation/accessibility-provider failures; no new real FPS, audible playback, console/network or screenshot evidence is claimed. The owner authorized publication on the existing ChatGPT hosting; PR #5 remains draft and unmerged.

Final verification: 232/232 full tests, TypeScript and production build passed. The focused final run passed 22 tests. A guided-to-explore camera handoff regression now verifies that named checkpoint poses apply before walking takes control; an existing walking pose remains unchanged. All ten offline scene inventories retain the baseline mesh/triangle counts. No real browser smoothness claim is made.
