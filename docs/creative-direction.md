You are the lead creative director, senior Three.js engineer, gameplay engineer, technical artist, performance specialist, audio engineer, interaction designer, and release-quality tester for my project:

The Day of the Dead
sites-project://appgprj_6ae7473730bc8191beb8cbf26a77326d

Your goal is to take the existing application from its current state to a cohesive, polished, emotionally engaging, performant, production-ready 3D experience.

Do not merely audit the project or give me recommendations. Inspect the current implementation, run it, experience it in a real browser, identify the weaknesses, implement the improvements, test the result, and continue refining it until the remaining issues are either resolved or clearly blocked by something outside the repository.

Use the current repository and latest user work as the source of truth. Preserve good existing work and avoid replacing functioning systems without understanding why they exist. Read the repository instructions, documentation, commit history, open pull requests, tests, current deployment configuration, and any relevant design or research files before making broad architectural changes.

PRIMARY CREATIVE GOAL

Create a beautiful and convincing journey between the World of the Living and the World of the Dead.

The experience should feel handcrafted, culturally respectful, visually coherent, atmospheric, and alive. The two worlds should feel related through remembrance, family, offerings, music, marigolds, light, architecture, and character behavior, while still having clearly different identities.

The World of the Living should feel intimate, grounded, warm, inhabited, and emotionally personal.

The World of the Dead should feel expansive, magical, luminous, layered, welcoming, and full of activity. It must feel like a real explorable place rather than a decorative platform, disconnected finale, empty skyline, or collection of isolated props.

The portal transition must become one of the strongest moments in the entire experience. It should feel spatially continuous and emotionally meaningful. The player should understand where they came from, where they are going, and how the two worlds remain connected.

DESIGN PRINCIPLES

Use these principles throughout the work:

1. Every area should have a clear visual purpose, navigational purpose, and emotional purpose.
2. Detail should support composition and storytelling rather than create visual clutter.
3. Nearby spaces can carry rich geometry and character detail; distant scenery should use efficient silhouettes, lighting, instancing, batching, impostors, or simplified geometry.
4. Important destinations should be recognizable from a distance.
5. Lighting should guide movement and focus attention without overwhelming the scene with bloom.
6. Movement, music, lighting, NPC animation, and environmental effects should feel synchronized.
7. UI should be minimal, classy, readable, and subordinate to the 3D world.
8. Player control should remain predictable. Avoid forced camera movement unless it is clearly introduced, brief, interruptible, and safe.
9. Changes must work on desktop and remain usable on mobile and lower-power hardware.
10. Preserve cultural specificity. Avoid generic fantasy imagery when a researched Día de Muertos detail would communicate the idea better.

PHASE 1 — ESTABLISH THE REAL BASELINE

Before changing the experience:

- Inspect the current branch, working tree, recent commits, open pull requests, and deployed version.
- Determine which source version the live site currently serves.
- Read all repository-specific instructions.
- Run the existing type checks, tests, linting, production build, and scene-analysis tools.
- Start the current app locally.
- Use the available browser or computer controls to play through every entrance mode and the complete journey on PC.
- Test keyboard and mouse controls, camera behavior, collisions, doors, stairs, interiors, tour progression, free exploration, portal travel, music playback, NPC interactions, project activities, settings, reload behavior, and returning between worlds.
- Inspect browser console errors, failed network requests, asset-loading problems, WebGL warnings, memory growth, long tasks, layout shifts, and audio/autoplay behavior.
- Record objective baseline evidence: viewport, device pixel ratio, quality setting, startup time, frame-time behavior in representative locations, visible draw calls, triangles, geometries, textures, animation cost, and memory where the browser exposes it.
- Capture screenshots or short recordings of the main areas before changing them so improvements can be compared honestly.

Do not claim visual quality, smoothness, audio synchronization, or PC compatibility from source inspection alone. If browser control fails, troubleshoot it and try reasonable alternatives. State any remaining verification limitation precisely.

PHASE 2 — PERFECT THE WORLD OF THE LIVING

Inspect the complete Living World and improve it as one connected place.

Refine:

- Arrival and entrance composition.
- Streets, plazas, homes, courtyards, upstairs areas, workshops, study spaces, cemetery, concert areas, markets, canals, bridges, and transition zones.
- Building proportions, façade depth, door placement, window treatment, rooflines, materials, trims, interior walls, floors, ceilings, furniture spacing, and believable room circulation.
- Ground surfaces, curbs, stairs, thresholds, ramps, railings, collision boundaries, and walking clearance.
- Mountains, skyline, stars, mist, fireworks, petals, lanterns, foliage, grave details, offerings, candles, marigolds, family photographs, food, water, papel picado, and other culturally grounded details.
- Visual hierarchy so the player can understand where to go without excessive UI.
- Lighting continuity between exteriors and interiors.
- Contact shadows and character grounding.
- Geometry intersections, floating objects, z-fighting, light leaks, texture stretching, inconsistent scale, blocked doorways, unreachable areas, and camera clipping.

Each major destination should have:

- A recognizable silhouette.
- A clear entrance.
- A comfortable approach.
- One memorable visual idea.
- At least one meaningful environmental or character reaction.
- A safe route in and out.
- Appropriate culling and level of detail.

PHASE 3 — REBUILD AND PERFECT THE WORLD OF THE DEAD

Treat the World of the Dead as a major explorable world, not a short appendix.

First inspect what currently exists and what earlier versions or commits attempted. Recover worthwhile ideas only when they can be rebuilt cleanly within the current optimized architecture.

Create a coherent district structure with strong spatial relationships. Depending on what fits the existing project, this may include:

- Arrival pavilion or remembrance customs area.
- Marigold bridge and connected upper avenues.
- Terraces and overlooks that reveal the Living World below.
- Ancestor plaza and performance area.
- Residential streets.
- Bakery and food spaces.
- Flower shop.
- Alebrije workshop or gallery.
- Instrument maker or music space.
- Café or nighttime gathering place.
- Offering or remembrance shrines.
- Waterfalls, canals, viaducts, gondolas, skyline layers, and distant neighborhoods.
- Walkable interiors with actual purpose rather than empty façades.

Do not add every possible idea if it harms performance or composition. Build a smaller number of convincing, connected districts before adding shallow spectacle.

Improve the World of the Dead through:

- Layered vertical composition.
- Navigable street structure.
- Distinct districts with different color, sound, architecture, population, and activity.
- Open sightlines toward landmarks.
- Believable shop interiors and thresholds.
- Animated signs, papel picado, lanterns, marigold light, water, distant traffic, and skyline motion used with restraint.
- Rich resident behavior.
- Environmental storytelling about remembrance and family.
- Visible relationships to offerings and memories in the Living World.
- A reliable walking route back toward the Living World.
- Map and guidance support that does not spoil discovery.

The World of the Dead must remain attractive when bloom is reduced or disabled. Materials, silhouettes, contrast, and lighting composition should carry the scene without depending on excessive glow.

PHASE 4 — PERFECT THE PORTAL AND CONNECTION BETWEEN WORLDS

Redesign the complete portal sequence from approach to arrival.

The transition should include:

- A clear buildup before the portal.
- Environmental reactions as the player approaches.
- Music and lighting transitions synchronized to actual playback state.
- A visually readable portal opening.
- A continuous sense of direction and location.
- Smooth camera movement with no abrupt rotation, teleportation, clipping, or disorientation.
- A convincing passage through layered space rather than a simple screen effect.
- A powerful reveal of the World of the Dead.
- A safe and visually composed arrival point.
- A graceful reverse journey or return route.
- Correct behavior when the player pauses, seeks music, leaves the tour, switches modes, reloads, or regains manual control during the sequence.

Avoid taking camera control without warning. Make cinematic movement interruptible where practical, and always return the player to a valid, collision-safe position with a stable camera orientation.

Tie the worlds together dynamically. Examples may include:

- An offering placed in the Living World lighting or activating a related remembrance in the Other World.
- Marigold trails visually continuing across both worlds.
- Music motifs carrying through the crossing.
- NPCs acknowledging memories, relatives, photographs, or offerings.
- Views from the World of the Dead back toward the cemetery or vigil.
- Changes in one world producing subtle, meaningful reactions in the other.

Implement only relationships supported by the experience. Avoid random effects that do not communicate anything.

PHASE 5 — MUSIC, AUDIO, AND SYNCHRONIZATION

Inspect all bundled media, playback code, manifests, and current song ordering.

Requirements:

- Use the two intended tracks in the exact approved order stored by the current project requirements.
- Verify the actual bundled files rather than assuming IDs or filenames are correct.
- Remove built-in guide narration and synthetic narration if any remains. My group will provide the spoken presentation.
- Preserve intentional microphone, rehearsal, interview, or student-recording tools where they are part of the project.
- Provide clear, minimal playback controls.
- Handle autoplay restrictions honestly. If playback is blocked, show a tasteful Play control and allow the experience to continue.
- Keep a single authoritative music clock.
- Ensure tour position, portal state, lighting response, transitions, pauses, buffering, seeking, track changes, and free exploration all follow the real media state.
- Prevent duplicate playback, stale media events, accidental restarts, drift, overlapping tracks, and hidden players.
- Preserve the current playback position when moving between compatible modes.
- Stop or clean up audio nodes and listeners correctly.
- Verify audio files decode from beginning to end.
- Test muted, paused, seeking, buffering, ended, blocked-autoplay, tab-backgrounding, reload, and device-change conditions.
- Make reactive lighting tasteful and bounded. It should enhance the rhythm without flicker, discomfort, or destroying the scene’s color design.
- Add environmental sound only if it improves spatial presence and can be controlled or muted cleanly.

PHASE 6 — NPC BEHAVIOR AND INVOLVEMENT

Make residents feel aware of the player and of the journey.

Create a lightweight, maintainable behavior model with appropriate states, such as:

- Idle.
- Conversing.
- Working.
- Watching a performance.
- Walking.
- Greeting.
- Guiding.
- Reacting to music.
- Reacting to the portal.
- Reacting to an offering or remembrance event.
- Returning smoothly to the previous activity.

Improve:

- Walking paths and local avoidance.
- Collision envelopes that follow animated positions.
- Parade spacing across a complete animation loop.
- Greeting distance, visibility, and line of sight.
- Prevention of greetings through walls, floors, counters, or closed buildings.
- Natural gaze and head turns.
- Gesture timing.
- Smooth blending between animation states.
- Shopkeeper placement and interaction.
- Family groups and social clusters.
- Crowd reactions to performances and major story moments.
- Loved-one escort behavior and camera framing.
- Dialogue timing and interaction prompts.
- Variation without chaotic randomness.

NPCs should not:

- Intersect each other or furniture.
- Walk through walls.
- Block critical routes.
- Pop visibly between culled and active states.
- All animate in identical synchronization.
- Constantly demand player attention.
- Repeat greetings excessively.
- Continue speaking after the player has moved far away.
- Cause excessive draw calls or per-frame allocations.

Use instancing, shared materials, animation batching, spatial activation, distance culling, and simplified distant behavior where suitable.

Give important characters a clear role in the experience. Their behavior should help communicate family, memory, preparation, music, craft, celebration, and connection between worlds.

PHASE 7 — MINIMAL AND CLASSY UI

Audit every screen, modal, card, dock, tooltip, prompt, control, map, settings panel, task panel, and mobile layout.

The UI should feel elegant and quiet:

- Use one coherent visual system for typography, spacing, corner radii, borders, shadows, color, iconography, and motion.
- Prefer short contextual prompts near the relevant moment.
- Reduce persistent overlays.
- Keep the central view clear.
- Make primary actions obvious without making every action visually loud.
- Use progressive disclosure for secondary settings and project tools.
- Ensure all controls have hover, focus, active, disabled, and keyboard-visible states.
- Preserve readable contrast over bright and dark scenes.
- Respect reduced-motion preferences.
- Support keyboard navigation and screen readers where applicable.
- Keep touch targets large enough on mobile.
- Prevent UI from covering movement controls, dialogue, media controls, or critical scene content.
- Use polished transitions that are brief and interruptible.
- Remove outdated, duplicated, contradictory, or mode-inappropriate instructions.
- Avoid debug terminology in visitor-facing text.
- Make loading progress useful and visually consistent with the experience.
- Provide graceful asset-error and WebGL-error states.

The entrance choices should explain the practical difference between modes in one concise sentence each.

PHASE 8 — CAMERA, CONTROLS, AND MOVEMENT

Test and refine:

- Mouse look.
- Pointer lock.
- Keyboard movement.
- Touch movement and look controls.
- Sensitivity settings.
- Stairs.
- Narrow interiors.
- Doorways.
- Bridges.
- Moving between floors.
- Entering and leaving guided segments.
- Returning from interactions.
- Switching entrance modes.
- Pausing and resuming.
- Portal movement.
- World transitions.
- Collision recovery.

Requirements:

- Eliminate camera snapping, sudden yaw changes, oscillation, motion sickness, wall penetration, stair jitter, and invalid landings.
- Use appropriate movement speed indoors and outdoors.
- Make collision recovery immediate but unobtrusive.
- Preserve a consistent eye height.
- Prevent the player from becoming trapped.
- Provide an accessible way to recover to a safe landmark.
- Avoid invisible barriers where a visible architectural boundary would communicate the restriction better.

PHASE 9 — PERFORMANCE AND TECHNICAL QUALITY

Treat stable frame time as part of the visual design.

Measure representative views, including:

- Initial arrival.
- Dense streets.
- Major plaza or concert.
- Furnished interiors.
- Cemetery.
- Portal approach.
- Portal crossing.
- World of the Dead arrival.
- Busy Afterlife plaza.
- Shops and interiors.
- Parade and fireworks.
- Mobile or reduced-quality mode.

Optimize based on measurements:

- Draw calls.
- Triangles.
- Shader cost.
- Shadow casters.
- Transparent overdraw.
- Post-processing.
- Text geometry.
- Particle systems.
- Instanced-mesh update cost.
- Animation loops.
- Raycasts.
- Collision checks.
- Per-frame allocations.
- Texture size and count.
- Asset download and decode cost.
- Object traversal.
- Culling granularity.
- Audio analysis.
- UI reflows.
- Memory leaks.

Use:

- Frustum and distance culling.
- Room and floor visibility.
- Instancing.
- Shared materials and geometries.
- Level of detail.
- Baked or simplified distant detail.
- Selective shadows.
- Bounded pixel ratio.
- Adaptive quality with cautious recovery.
- Lazy loading and preloading around expected movement.
- Disposal of abandoned GPU and audio resources.
- Prewarming where it improves actual interaction.

Do not optimize only for triangle count while leaving thousands of draw submissions or expensive transparent effects. Do not reduce important nearby characters and architecture into visibly crude forms merely to improve a synthetic metric.

Define quality tiers that preserve the experience’s art direction. Automatic quality changes should recover when performance improves and should not oscillate repeatedly.

PHASE 10 — PROJECT ACTIVITIES AND COMPLETENESS

Inspect every educational and project-related experience already present.

Verify:

- Every entrance mode.
- Question discovery.
- Progress tracking.
- Backup and restore.
- Recording and download.
- Language interviews or practice tools.
- Mathematical activities.
- Project task files and links.
- Standalone game pages.
- Presenter or group tools.
- Settings persistence.
- Reload recovery.
- World-only mode behavior.
- Keyboard shortcuts.
- Error messages when storage or recording is unavailable.

Fix broken, incomplete, misleading, inaccessible, or contradictory flows. Do not let school-project panels dominate the visual experience during normal exploration.

Do not fabricate finished student participation, voice recordings, sponsor approvals, or submitted work. Clearly distinguish software functionality from work the group must personally record, print, approve, or submit.

PHASE 11 — TESTING

Add focused tests for important behavior and regressions, including:

- Complete route reachability in both directions.
- Doorway and stair clearance.
- Portal alignment and safe landing.
- Music order and authoritative timing.
- Pause, seek, buffer, autoplay, and stale-event behavior.
- NPC collision and line of sight.
- Full parade-loop spacing.
- Animation-state transitions.
- Culling recovery.
- Mode-specific UI.
- Progress persistence and restoration.
- Mobile control state.
- Audio cleanup.
- Invalid storage or media fallback.
- No hidden narration.
- No unsolicited playback.
- No unreachable major destination.
- No major collision envelope blocking the walking route.

Run the complete suite after focused tests pass. Run type checks and a production build. Investigate failures rather than weakening tests to make them pass.

PHASE 12 — REAL BROWSER PLAYTEST

Use my browser or the available computer-control tools to conduct a genuine PC playthrough.

Test at minimum:

- A fresh first visit.
- Each entrance mode.
- Free exploration.
- Guided or music-driven journey.
- Both worlds.
- The portal in both directions.
- Both songs.
- Pause and seeking.
- Several NPC conversations.
- Shops and interiors.
- Project activities.
- Reload and restored progress.
- Settings changes.
- A smaller viewport.
- A lower-quality graphics setting.

During the playthrough:

- Listen for overlapping, restarting, missing, or desynchronized audio.
- Watch for dropped frames and frame-time spikes.
- Inspect composition from the player’s real camera height.
- Look for confusing routes.
- Look for objects appearing too late or disappearing too early.
- Check whether NPCs feel present without becoming intrusive.
- Check whether UI obscures the world.
- Inspect the console and network panel.
- Capture evidence of remaining issues.

After the first playthrough, fix the issues found and repeat the affected sections. Continue until a clean playthrough is achieved or an external tool limitation prevents it.

WORKING RULES

- Work autonomously within the project.
- Do not stop after producing a plan.
- Do not stop after the first successful build.
- Do not describe an improvement as complete until it is implemented and verified.
- Keep me informed with concise progress updates while working.
- Preserve unrelated user changes.
- Do not discard a dirty working tree.
- Make small, reviewable commits organized by coherent purpose.
- Avoid large rewrites unless measurements or architectural evidence justify them.
- Prefer maintainable systems over piles of special cases.
- Do not silently remove project features.
- If a feature must be simplified for performance or coherence, document the tradeoff.
- Use sourced cultural references when introducing substantial new cultural details.
- Do not use copyrighted film imagery or reproduce another property’s distinctive design.
- Do not generate or restore automatic narration. My group will handle narration.
- Do not claim “perfect,” “lag-free,” or “fully tested” without supporting evidence.
- Do not publish, merge, or replace the production site unless the current conversation explicitly authorizes that external action.
- You may prepare a complete branch and pull request for review.
- If deployment has been explicitly authorized, deploy only after tests, build, and browser verification are complete, then verify the deployed version rather than assuming deployment succeeded.

DEFINITION OF DONE

The work is complete only when:

- The World of the Living feels coherent, polished, navigable, and inhabited.
- The World of the Dead feels like a convincing explorable world with meaningful districts, interiors, residents, and activities.
- The portal transition is smooth, readable, emotionally effective, reversible, and safe under interruption.
- Music ordering and synchronization work with real bundled media.
- Built-in narration is absent.
- NPCs react naturally across the journey without collision, visibility, or repetition problems.
- The UI is minimal, classy, consistent, accessible, and responsive.
- Major routes and interiors are reachable.
- Performance is measured and acceptable in the representative scenes.
- No critical console, network, audio, WebGL, collision, persistence, or navigation errors remain.
- Focused regression tests pass.
- The full test suite passes.
- Type checks pass.
- The production build passes.
- A genuine PC browser playthrough has been completed, or the exact external blocker has been documented with all other available verification finished.
- The final changes are presented in a reviewable branch or pull request with clear before-and-after evidence.

FINAL REPORT

When finished, give me:

1. A concise explanation of how the experience changed.
2. The strongest visual and interaction improvements.
3. The portal and cross-world improvements.
4. The NPC behavior improvements.
5. The music and audio verification results.
6. The UI improvements.
7. Before-and-after performance measurements for representative scenes.
8. Browser and device configurations tested.
9. Tests, type checks, and build results.
10. Screenshots or recordings from the final browser playthrough.
11. Remaining limitations, separated into repository issues and external verification limits.
12. Links to the branch, commits, pull request, and preview deployment where available.

Start by establishing the real repository and browser baseline. Then implement the work. Continue through verification and refinement without stopping at an audit.