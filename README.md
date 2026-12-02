# The Day of the Dead

> **ChatGPT release:** The combined world, fifteen-stop Afterlife journey and Academic 3D Journey are prepared for the existing ChatGPT-hosted Site. See [release verification and limits](docs/qa/chatgpt-release.md).

> **Bundled soundtrack:** Quiéreme mucho accompanies the Living World and La Bruja accompanies the World of the Dead, using the owner-supplied recordings hosted with the site. Free exploration keeps each world’s song; the tour follows actual playback through the portal and Afterlife. See [soundtrack integration](docs/local-media-integration.md).

An original, fictional 3D Mexican town of remembrance, with a Living World, an elevated fantasy Afterlife and an interdisciplinary school project.

[Visit the website](https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/)

## Run and verify

Use Node 24 LTS (or Node 22.12+). The test suite also requires `ffprobe` from FFmpeg on your PATH to validate the downloadable films.

```sh
npm ci
npm run dev
npm run verify
```

The production build contains `/`, `/game.html`, `/documents.html` and `/music.html`. Netlify and Vercel configurations publish `dist`. The existing ChatGPT Site identity is in `.openai/hosting.json`.

## Experience refinement

The music tour starts directly from Guided journey. World travel, companion controls and presentation notes stay in the menu; the compact soundtrack pill keeps play/pause available. Shop conversations appear only near the actual character. See the [refinement goal](docs/refinement-goal.md) for the scope and remaining browser verification.

## Residents

Thirty pedestrians follow collision-checked routines with brief greetings, conversation, personal space and blocked-route recovery. Ten named Afterlife shopkeepers offer bilingual conversations and articulated reactions. See the [resident behavior audit](docs/npc-behavior-audit.md) for changes and verification limits.

## Explore

Choose guided exploration, free exploration, or exploration with questions. The Living World has 25 guided stops, furnished homes, an upstairs Study & Craft Wing, craft workshops, concerts, a parade and a decorated cemetery. Questions are discovered near nine exhibits and can be answered in any subject order. No quiz completion gates movement.

The remembrance finale crosses the Sky Portal and marigold bridge into a separate Afterlife scene. Skip reaches the same Arrival Terrace checkpoint; Escape restores walking at the Living memorial. The cinematic uses active elapsed time so slow rendering does not stretch its duration. Pausing or backgrounding the visit pauses its clock. Direct destination controls remain available.

The Afterlife retains its terrace, overlook, concert and waterfalls, and adds a welcome pavilion, an avenue, bakery, flower shop, alebrije gallery, café, market, cantina, mask workshop, music hall and candle maker. Open interiors, local neighbors, sky gondolas, a places map and fifteen activity stops make the district explorable. The city and supernatural imagery are explicitly fictional.

## School project

Nine subject games contain 103 tasks. Project tasks provides the seven screenshot requirements, prepared files, evidence links, French/German captioned animations, complete scripts, comprehension practice and optional student microphone recording. The films are silent; the group provides all speech. The mathematics exhibit can record the actual six-function course, with a review/download screen.

Save & restore exports a single JSON backup containing subject progress, discoveries, journal notes, evidence links, language practice and Afterlife discoveries. Restore merges progress without replacing existing nonempty notes or links. Files stay on the visitor's device.

## Sound, accessibility and performance

The ordered soundtrack is Quiéreme mucho followed by La Bruja. Free exploration starts music without linking movement to it. Tour follows actual bundled media playback time, including pause, buffering and seeks. Six original Web Audio tracks remain optional alternatives. The group supplies all narration; guide cards contain text only. See [music and portal verification](docs/music-world-remaster.md).

Read, reduced motion, mobile walking controls and automatic render quality remain supported. World geometry uses static batching, instancing, room/distance/frustum culling, bounded pixel work and shader prewarming. New districts use shared materials and do not add point lights or shadow casters. Geometry budgets and simulated routes do not establish real-device FPS. Distant residents draw as single baked meshes and quality settings scale scene detail; add `?perf=1` (or the older `?stats`) to the address for a live frame-rate, frame-time and draw-call overlay. The offline Windows package can add `?quality=high` — or run `run-local.bat high` — for a local high-quality preset that raises pixel density, crowd and particle density and effect quality without changing what the cloud site uses; see [frame budget and quality presets](docs/performance/frame-budget-and-quality-presets.md). Free walking eases in and out, and Shift hurries. See the [3D journey performance pass](docs/journey-performance.md).

## Release verification

Run `npm run verify` for TypeScript, component/model/geometry tests and a Vite production build. Current browser-preview infrastructure can fail at its relay startup; this is recorded in [completion verification](docs/completion-release.md). Real mobile GPU timing, browser autoplay and microphone permissions need an interactive device check.

## Sources and licenses

The reading collection and guide cards link cultural sources including UNESCO and INAH. Family practices and regional traditions vary. Architecture and characters are fictional; the Afterlife, glowing bridge and spirit-guide roles are fantasy. Source and license credits are recorded in `docs/assets.md` and the project's source register. Real student participation, filming, printing and school submissions remain the group's work.
