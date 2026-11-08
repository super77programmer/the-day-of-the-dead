# Explore first, discover questions along the way

Two entrance choices lead through the skull into ordinary first-person exploration: world-only, or the same world with optional questions. Walk with WASD/arrows or the touch controls; drag to look. Follow path and Tour remain optional. Automatic checkpoint dialogs are disabled. Answering every question is no longer required to reach the final candle.

Nine physical question markers belong to the existing homes, workshop, market, procession, cemetery and other stations. Approaching a marker reveals an optional question button; E also opens it. Questions use a compact panel over the actual town, with full answer labels. The camera remains where the player stopped. Closing the panel restores walking and keyboard focus. Correct answers are kept immediately. Another question at that place is optional; there is no forced move to another subject. Any subject may be discovered first.

The notebook records found places and kept answers without exposing a teleporting checklist. Previously saved answers and journal entries remain available. Clues can explicitly open an existing model, book or equation course; closing it restores the prior camera. Reading also preserves the free exploration pose. The older classroom exercises remain available as supporting material, without becoming the primary entrance or automatically starting an exercise when a model opens.

## Light and character graphics

The mystical light is a broad, flowing ground path toward the skull. It stays at ground level and ends at the threshold. It no longer climbs through an eye or runs through the town. The entrance framing and lower vignette reveal the path. It remains an original fictional effect, with no film assets or required bloom pass.

Residents have tailored torso silhouettes, rounded limb segments, more shaped chins and cheeks, layered eyes and catchlights, varied hair, collars and small clothing details. Detailed household residents also have finger and sleeve shapes. The parade and surrounding walkers still use six instanced draws per crowd. Featured characters share their skin/hair materials.

Look smoothing uses exponential damping independent of frame rate. Walking still stops when input is released; no camera bob is added. Question panels clear held input and cancel remaining look drift. Proximity checks reuse station vectors. Interface, question and audio state updates run at a bounded rate instead of repeating every render callback. Existing physical pixel budgets, quality choices and paused/hidden rendering remain.

## Verification

- 113 unit and geometry tests, including any-order question progress, saved answers, model bounds, fixed-length gait, crowd clearance, ground-only light, and frame-rate-independent look damping.
- TypeScript checking and Vite production build.
- DOM interaction checks with jsdom: discovery prompts, E, wrong/correct answers, immediate persistence, close and resume, bone selection, clue handoff, notebook, blocked UI and unchanged camera coordinates.
- The managed preview relay still failed to open its port. The shared desktop also failed with an unavailable AT-SPI provider. Visual browser review and device frame-rate measurement could not be completed; passing functional checks do not establish subjective graphics quality or hardware performance.

This revision supersedes the eye-ribbon treatment and ordered-game primary entry from the earlier marigold publication.
