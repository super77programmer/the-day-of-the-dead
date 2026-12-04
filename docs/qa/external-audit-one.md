# Día de Muertos website audit for the build agent

**Fix these two issues before the school presentation.** The bridge cinematic ends without a clear handoff into the guided World of the Dead tour. Separately, the Math Bridge game displays **“Gateway Reached!”** while the player is still at the starting point. Both are visible on the [live deployment](https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/).

I tested in your desktop Opera browser across two passes. I reached the Living World ofrenda, jumped to the finale, watched the crossing through arrival, completed the six-function Math Bridge demo, tested the cubic toggle and reset, and opened all four project showcase tabs. Opera automation stopped again when it couldn’t verify the active URL during a tab switch. **The audit is ready to hand off. Full site coverage is still open**, especially the nine 3D challenges, individual Afterlife destinations, mobile controls, linked files, and measured performance.

## 1. Confirmed issues and fixes

| Priority | Finding and reproduction | Fix and acceptance test |
|---|---|---|
| **P0** | **The second world doesn’t clearly begin as a guided chapter.** Open **Journey → 28. A final light → Cross the Sky-Bridge**. The cinematic completes. The first settled screen I inspected showed **4/10 · Marigold Falls & Skyline** with a **Tour** button available. I saw no guided progression beginning at Arrival Terrace. | Preserve the visitor’s guided mode across the crossing. Land at **1/10 · Arrival Terrace**, establish the reunion, and carry the visitor through all ten stops. Test from the entrance without checkpoint jumps, then repeat using the skip option. Both paths should reach the same arrival state. |
| **P0** | **Math Bridge declares victory before play.** On the [Math Bridge page](https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/game), the visible **“Gateway Reached!”** banner appeared at approximately `(0.03, 0.02)` with **0/12 marigolds**. It was still visible around `(8.83, 1.79)` with **4/12** during the demo. The text also remained exposed in the accessibility tree after reset. | Render the victory message only once the player reaches the active route’s gateway. Reset must hide it, return to `(0, 0)`, and clear the collection count. Test both the standard endpoint `(24, 2)` and the bonus route ending at `x = 28`. |
| **P1** | **The Afterlife HUD and announcement disagree.** The heading and counter identified stop 4, **Marigold Falls & Skyline**. The accessibility announcement identified stop 3, **Plaza de los Ancestros · Concert & Band**. | Drive the camera, title, counter, hotspots, and announcement from one active checkpoint. Confirm that all five agree after a guided advance, a direct jump, and a refresh. |
| **P1** | **The soundtrack player covers part of the cinematic skip control.** During multiple stages of the crossing, **“Enter World of the Dead now”** sat behind the bottom-right player. | Put **Skip crossing** in a separate position with reserved space. Check it with the player collapsed and expanded, at narrow widths and increased zoom, using both pointer and keyboard. |
| **P1** | **A checkpoint jump briefly displays the previous scene’s controls over a dark screen.** Jumping from **3/28 · An open home** to **28. A final light** briefly left the altar hotspots and old counter floating over the transition. The destination eventually loaded. | Clear the old scene controls when the fade begins. Show the destination name during the transition, then reveal the new scene and its controls together. |
| **P1** | **The route drawer makes the second world harder to find.** The ten Afterlife stops sit below all 28 Living World stops. The heading and close button scroll away. | Give **Living World** and **World of the Dead** their own immediately visible sections. Keep the close button and current location visible while scrolling. Open the drawer near the active stop. |
| **P1** | **The finale gives three ways to interpret the crossing.** The modal repeats its heading and offers both **Enter World of the Dead** and **Cross the Sky-Bridge**. A further crossing action is visible behind it. | Use **Cross the Marigold Bridge** as the primary action and **Skip crossing** for immediate entry. Keep **Light a remembrance candle** optional and explain its effect. |
| **P1** | **The game graph and movement controls compete for vertical space.** At the tested desktop size, the top of the graph was clipped by the sticky header in the scroll position where the buttons and live metrics were visible. At the page top, the graph extended below the fold before the controls appeared. | Make the playable area fit together on a typical laptop screen. Put the graph, movement controls, and live coordinate readout in one panel. Move the long introduction and PDF links outside that panel. |
| **P2** | **The running demo still looks like it can be started.** During Auto-Trace the button was highlighted, but its wording still began with **“▶ Auto-Trace Demo”**. The player had already advanced through several functions. | Change the active control to **Pause demo** and **Resume demo** as appropriate. Show the active state through text and icon as well as color. |
| **P2** | **The opening choices move and compete for attention.** The action row changed position between captures as the soundtrack control appeared. **Tour**, **Challenges**, **Explore**, **Afterlife**, **Test music**, and **Continue** all share the entrance. | Reserve the entrance controls’ position during loading. Lead with **Start guided tour** and one line explaining that it covers both worlds. Group optional modes and put **Test music** in the player or listening room. Show **Resume at [stop]** when there is a visit to resume. |
| **P2** | **The audio UI briefly reported conflicting states.** Opera exposed **“Unable to play media”** while the visible player offered **Pause** at the start of the tour. Later, Opera exposed **La Bruja** as active media during the crossing. Opening the route drawer also paused the tour and soundtrack in my run. | Make **Loading**, **Playing**, **Paused**, and **Retry** reflect actual media state. Verify what happens when a visitor opens and closes the drawer, switches worlds, or changes tracks. Audible playback and synchronization still need verification. |

## 2. Visual and storytelling direction

### Entrance and Living World

- **Keep the skull with the town visible through its eyes.** It’s the strongest opening image. Put the project title and the primary action on screen while the 3D assets load. The first navigation briefly showed a dark view with no visible readiness cue.
- **Make the ofrenda the model for the other scenes.** The portrait, candles, bread, water, and flowers give the visitor concrete things to examine. The seven hotspots and separate candle action crowd the composition. Show a few primary pins by default, then reveal a full list on demand. Give explanatory pins and playable actions different visual treatments.
- **Fix text contrast and framing.** At the ofrenda, the large title became hard to read against the bright interior, and clipped lettering appeared at the left edge. English and Spanish rotated during the visit. Keep essential captions in a stable, readable screen area. Give bilingual text predictable timing and make both versions available in the reading view.
- **Use a single name for each control and destination.** The interface alternates between **Afterlife**, **World of the Dead**, **Other World**, and **Land of the Dead**. Use one label across the map, HUD, and buttons. **Route map** would also communicate the purpose of **Journey** more clearly.

### Crossing and World of the Dead

- **Reframe the portal and arrival.** The portal bloom washed out the center of the image. Arches, large banners, and pillars blocked parts of the welcome text and plaza during the camera move. Reduce bloom, move the camera path clear of the foreground, and hold the first wide shot long enough for the visitor to understand the layout.
- **Make the reunion recognizable.** The caption **“A remembered life welcomes you”** played over views containing several similar characters. Frame one character at eye level, give them a distinct silhouette and gesture, and connect their greeting to the lantern. Provide a readable caption for the greeting.
- **Give the second world a clear visual hierarchy.** In the crossing views, the saturated skyline, bright rectangles, particles, and foreground geometry all drew attention at once. Dim the distant city, vary building silhouettes and rooflines, and use the brightest lights for entrances and story moments. Give each destination one landmark visible from the street.
- **Make the concert feel like an event.** The stage, band, and crowd were visible during the cinematic. Give the performance a clear start, a closer view of the guitarist and band, captions where relevant, and a replay action. Give visitors a clear **Next stop** after the performance.
- **Carry a few objects across both worlds.** The bread at the ofrenda can return in the bakery. The Living World workshop can lead into the alebrije gallery. The cemetery lantern can return at the remembrance pavilion. These connections give the second half a story that builds on the first.

| World of the Dead stop | Suggested scene or interaction |
|---|---|
| **1. Arrival Terrace** | Give the welcoming character a short conversation and show where the lantern arrives. |
| **2. Sky Overlook** | Frame the Living World below and identify familiar landmarks from the first tour. |
| **3. Plaza de los Ancestros** | Stage a short, replayable performance with a clear transition afterward. |
| **4. Marigold Falls & Skyline** | Open with a clean wide shot, then reveal the giant alebrije. Preserve the existing explanation that this scenery belongs to the imagined world. |
| **5. Pabellón de los Recuerdos** | Develop one memorial with a portrait, an object, and a short personal story. |
| **6. Calle de los Espíritus** | Use readable signs, visible entrances, and one short encounter to make the street feel inhabited. |
| **7. Panadería del Más Allá** | Let visitors inspect a loaf or watch it being shaped. Connect it to the ofrenda. |
| **8. Florería Cempasúchil** | Let visitors assemble a small offering and recall the marigold trail. |
| **9. Galería de Alebrijes** | Give a few pieces distinct silhouettes and close-up views. Link back to the Living World workshop. |
| **10. Café & Canto Nocturno** | Use a quiet reprise or final conversation, then show **Journey complete** with options to revisit either world. |

## 3. Math Bridge and project showcase

**The core math works.** Auto-Trace crossed the standard route and finished at **`(24.00, 2.00)` with 12/12 marigolds**. The cubic toggle exposed a seventh piece on **`24 ≤ x ≤ 28`** and changed the total to **14**. Reset returned the player to **`(0.00, 0.00)` with 0/14** while the bonus stayed enabled. I didn’t complete a full bonus run.

I checked the five internal joins from the displayed equations. The neighboring pieces agree at **`(4, 2)`, `(8, 2)`, `(12, 1)`, `(16, 1)`, and `(20, 2)`**. Use that in the interface. When someone selects a join, highlight both neighboring pieces and substitute the shared \(x\)-value into both equations. That would demonstrate continuity directly. Rename the last row’s **Endpoint join** value to **Gateway endpoint** on the standard route.

| Showcase section | What I verified | Improvement |
|---|---|---|
| **Math game** | The standard demo completed, counters updated, the bonus extended the route, and reset returned the coordinates to zero. | Fix the premature win banner first. Put controls beside the graph, label the axes explicitly, and use a distinct line style for the active piece. Test game keys with the canvas focused and while navigating the page. |
| **Story and travel brochure** | The tab opened and showed both sections, plus links to the story PDF, DOCX, and brochure PDF. | Show a small brochure preview and put the primary document action next to each summary. Verify each linked file opens. |
| **Science poster** | Historical audit note: the tab opened and exposed sections for 16 skeletal parts, joints and muscles, bone chemistry, preservation, and marigolds and copal. The current checked-in poster and Step 7 requirements specify 18 parts; the in-world list/model now matches that count. | Keep the full poster easy to enlarge. Pair numbered diagram labels with a readable list and check the print version at its intended size. |
| **CD cover, languages, and presentation** | The tab opened and showed the CD print proof link, French and German studio links, and presentation, video script, and teacher guide links. The page describes the animated interviews as silent. | Put front and back cover previews side by side. Label each interview with its language, runtime, and audio status. Verify each video, caption track, studio flow, and linked document directly. |

## 4. Remaining test matrix

These checks still need a browser run. Their current status is **unverified**.

| Area | What the build agent should prove |
|---|---|
| **Both guided routes** | Start from a fresh session. Visit Living World 1–28 and World of the Dead 1–10 through normal playback. Test pause, resume, opening a hotspot, direct jumping, skipping the crossing, refreshing, returning to the Living World, and finishing the tour. |
| **Free exploration and interiors** | Test WASD, arrows, dragging, Escape, doors, stairs, floor edges, and spawn points. Walk through the evening interiors and verify a recovery route if the camera gets trapped. |
| **Nine 3D challenges** | Start and finish each challenge. Verify instructions, incorrect answers, retry, scoring, completion, repeat attempts, and return to the same tour location. |
| **Math Bridge manual and bonus runs** | Complete both modes with keyboard and on-screen controls. Verify joins, reverse movement, collection count, reset mid-demo, reset after winning, bonus toggling after a standard win, and the actual bonus endpoint. |
| **Reading, sources, and deliverables** | Open each advertised PDF, DOCX, video, studio, cultural source, and artwork credit. Verify the reading view covers both worlds and keeps the key information available without 3D. |
| **Mobile and accessibility** | Test a real phone in portrait and landscape, touch walking and looking, keyboard-only navigation, focus return after dialogs, text zoom, and reduced motion. Watch for collisions among the player, skip button, movement controls, and hotspots. |
| **Performance** | Record cold and warm loads, the ofrenda, the crossing, and the concert plaza. Compare Automatic and the lowest 3D quality. Inspect frame times, long tasks, and memory over repeat crossings. I observed a brief dark transition with stale controls. I couldn’t establish sustained lag or measure FPS. |
| **Music** | Verify actual audio, track transitions, playback after opening a drawer, background-tab return, mute and volume behavior, and recovery when a track loads slowly or fails. |

**Build order:** fix the guided handoff and premature Math Bridge victory, then resolve the overlay and checkpoint state bugs. Once both paths work end to end, put the visual effort into the reunion, concert, and closing scene. Those are the moments that will make the World of the Dead feel like a complete second half.