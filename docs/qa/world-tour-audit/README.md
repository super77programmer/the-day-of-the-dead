# World tour audit — initial pass

This is a starting point, not a claim that every interaction, page, or device has been manually accepted. Baseline for this pass: local branch after `748fad5`, with the Afterlife trail change in the worktree. Another agent may be working independently; coordinate before combining changes.

## What was checked

- Mapped the 25 Living World stop definitions (`src/world/journey.mjs`), the 15 Afterlife story activities (`src/afterlife-journey.mjs`), the ten open Afterlife interiors (`src/world/afterlife-layout.mjs`), and separate story, project, guide and NPC systems. Their presence in data is not a manual review of every page or stop.
- The full Node suite passed 287/287, with `ffprobe` available; TypeScript and production build also passed. The existing Afterlife UI walkthrough exercises all 15 activity models in order in JSDOM, including their unique controls and return action. Existing geometry tests sample a full parade lap, exercise shopkeeper greetings, and simulate town pedestrian motion; these checks do not prove the absence of visible glitches in every camera view or real-device input.
- Prior crossing, soundtrack pause, mobile emulation and performance evidence remain documented in `docs/qa/crossing-clock-investigation.md` and `docs/qa/performance-v32/README.md`. No fresh listening/physical-device test is claimed here.
- Browser spot check: local Vite, Chromium 143 headless / SwiftShader, desktop 960×540 DPR 1, low quality, `?qa&stats`; directly visited Spirit Street. Screenshot `spirit-street-wayfinding.png`; no page errors. The performance counter in this software renderer was ~1 fps; that is not a hardware benchmark. This is a sampled view, not a continuous walk or a judgment of every door.

## Improvement in this pass

The original Spirit Street centerline petals ended around z=-142, short of the candle maker and music hall. The instanced carpet now continues to z=-157 and a single additional instanced mesh branches from the avenue to each of the ten open-front locations. Existing doorway carpets remain. No blocking geometry or new gameplay requirements were introduced. The added unit test checks the endpoints, far end, and instancing; it does not establish a collision-free walking route between them. Branches are general wayfinding to entrances, not a dynamic indication of the next required stop; verify the appearance and walkability of each branch before considering this request finished.

## Remaining review / ideas

1. Manually walk the full Living World route, including both floors, every entrance, NPC conversation and activity, at walking speed; record route clipping, arrival position, visibility of petals and whether a new visitor knows what to do next. Existing static trail is not guaranteed to cover every turn.
2. Walk all 15 Afterlife stops in actual story order; check every unique activity, host dialogue, interior decoration, response, saved progress, exit and return. Verify petal branches do not appear to lead through benches, walls or counters; change routing only after a real walk-through.
3. Review all separate pages and original story/presentation/game materials on desktop and physical mobile, including keyboard, touch, focus, small-screen text, reduced motion, audio permissions, playback transitions, mute/pause and background behavior. Do an actual listening pass and obtain human content/cultural review; model and unit tests cannot assess musical quality.
4. Test each NPC greeting and path from multiple viewpoints and for longer real-time sessions, including pause/resume and re-entry. Inspect figure clipping and accessibility of the conversation controls; simulation bounds do not prove good animation.
5. Profile physical hardware and first-entry caching before further performance changes. Avoid hiding content or weakening visual clarity solely to reduce draw calls.
6. Previously observed at the concert viewpoint: overlapping hotspot labels and a float across the center sightline at one sampled parade phase. Desktop and mobile need a complete visual cycle review; coordinate with the other agent before changing that shared area.

No merge, push or deployment was performed for this pass.
