---
name: A town of remembrance
description: A dimensional DÃ­a de Muertos journey with an optional cultural guide.
colors:
  ink: "#241a25"
  night: "#100f1b"
  paper: "#f5e7cc"
  cream: "#fff1d7"
  marigold: "#ffc16e"
  primary: "#80384f"
  primary-deep: "#69293f"
  reading-ink: "#201223"
typography:
  display: "Fraunces, Georgia, serif"
  body: "Source Sans 3, sans-serif"
---

## Direction

An original, inhabited Mexican town at dusk. Architecture and purposeful activities carry the story: flowers and food are prepared, a family shares supper, children play upstairs, musicians gather in a courtyard, and people spend time beside decorated graves. The user's approved concept board informs plaster and red dado, pitched tile roofs, covered shop fronts, planted patios, everyday cars and community gathering spaces. People remain stylized original geometry.

The setting draws from primary cultural and architectural references, especially MichoacÃ¡n, without reproducing a particular town or family. Explain the Mexican celebration clearly and acknowledge variation. The imagined lantern farewell is identified as a website interpretation.

## World and motion

Keep all nineteen stops connected by actual supported ground and clear doors, stairs and lanes. The first house is one connected domestic building: a lower altar room, dining patio/gallery, actual lower-storey kitchen/sitting/laundry volume, finished ascent and upstairs playroom. Seated bodies, feet, utensils and controllers meet their real supports.

Surround the route with continuous low-rise blocks, roads, kerbs, drains, planted courts and a church. Background houses are closed complete volumes. The current envelope contains 116 houses. Preserve canal water below its banks; surrounding rolling terrain and a dusk sky close the horizon without an exposed plane edge in the inspected views.

GSAP bounds wheel/touch intent and advances one camera using measured distance, acceleration and turns. Walking speed is capped at 2 m/s; guided adjacent-stop motion uses 1.6 m/s. Journey selections use a short fade. Exploration, guided motion and the lantern ending have explicit camera ownership. Avoid automatic camera bob.

English spatial headlines hold for 12 settled seconds, then transition over two seconds. Any movement/revisit resets English; reduced motion keeps English. Type has actual beveled geometry and perspective. Shared typeface glyphs derive from the project's licensed Fraunces font.

## Guidance and sound

Guide is optional and separate from sound. Enter with guide & music explicitly opts into both; ordinary entry remains quiet. The welcoming resident remains at a safe entrance position and never teleports to later stops. The voice and written guide accompany the visitor. A 700 ms settled arrival, within 0.35 m of a stop and below 0.08 m/s, permits one story per place. Moving, exploring or opening another reading surface cancels pending delivery. Begin again resets delivered stories.

Nine English recordings use one stock narrator with no actor imitation or device speech. All eighteen non-entrance stops have English and Spanish written guidance. Unrecorded stops show written guidance without a misleading Play control. A non-modal paper transcript preserves the visible world, with compact type, language, stop/replay, source and close controls. Speech follows actual playback events.

Original violin/guitar waltz and orchestral accompaniment use three CC0 acoustic samples. Sound consent creates the audio context; buffers load lazily, deduplicate and cancel safely. Courtyard proximity affects gain and pan; narration ducks music, cemetery scenes quiet it, and reading/dialog/hidden-page states pause it. Full provenance is in docs/instrument-license.md.

## Reading and interface

The optional reading page is a complete editorial guide, with plum, ivory, marigold and paper-cut decoration. A chapter index, clear seasonal timeline, ten-object offering explorer, regional accordions and direct world links make the content navigable. The text explains purpose, origins, dates, activities, symbols, regional variation and respectful visiting, with primary-source links near claims.

Fraunces supplies warm titles; Source Sans 3 carries controls and explanation. Use comfortable line lengths and 18â€“22 px reading text. The chapter index becomes a compact expandable bar on phones. Offering tabs wrap and expose one labeled panel. Native buttons, links, details and dialogs retain keyboard access.

World controls stay at the edges. Free exploration hides the chapter caption and exposes touch controls when needed. Optional host transcripts replace the caption on small screens. Desktop details blur a retained frame of the actual scene; phone details use the full-width reading surface. Do not resample an already-paused canvas.

Reduced motion starts in Read, available WebGL is optional, and /?no3d forces the accessible alternative. Reading return preserves route position. Dedications are optional, bounded, safely rendered and locally stored, with clearing and storage-error handling.

## Calle Taxi

The fourth mode is an original driving game built from the town the project already has: eleven kerb stands are the shared Afterlife landmarks, one block is eighteen metres, and the main avenue is the six-span bridge of Task Sheet 2, so the deck's hills are literally `pieceAt(x).at(x)` and every span plaque quotes its own equation. Nothing about it is copied from a third-party game.

A shift is one candle. Passengers wait at a ring, pay in marigold petals for distance (`6 + 2 × blocks`, plus a bridge bonus for using the avenue, plus a speed bonus), and give the candle back fifteen seconds each; a bump the cab caused costs the rally's 1.5 seconds. Driving, traffic and that penalty come from `src/mathsrally/model.mjs`, the streets and landmarks from `src/world/afterlife-places.mjs`, so the taxi adds a layer rather than a second town. `src/taxi/model.mjs` holds every rule as pure data and returns typed events; `main.ts` only reads state and writes pixels, and `/taxi.html` is its own page, not a route inside the world.

Traffic is the town's own courtesy: each car is a rally car on a one-block lane, obeys the light at the intersection it is driving up to, and brakes for a cab that has stopped in the road. A stopped taxi is never shoved and is never charged for being in the street.

The entry flow belongs to the integrator. `src/taxi/entry-hook.mjs` supplies the fourth chooser card, the `?mode=calle-taxi` deep link, the modal opener and a shift-result listener; `src/main.ts` is not edited by this lane. Quality follows the single `renderProfile` switch with `?quality=`, the frame budget lowers pixel ratio on slow machines, the town is merged and instanced with three lights and no shadow maps, and the page is measured to fit above the fold at 1366 × 768 and 1920 × 1080.
## Efficiency

Reuse materials and geometry. Merge or instance static objects within spatial cells; retain frustum, native bounded frustum culling. Architecture and permanent residents never hide at room or distance boundaries. Guide and walkers must not block the measured rail. Cache static shadows, cull distant actors, freeze ambient animation independently, and pause hidden/reading views. Balanced quality uses a pixel-density ceiling of one. No additional scene light is required.

Treat measured frame rates as local observations. Validate scene-derived body/floor support, browser behavior, desktop and phone layouts, recording/music lifetime, and the final production build before publishing. The concept board is never a substitute for a screenshot of the actual build.
The revised upper floor contains a bedroom, shared study/lounge and children’s playroom, connected by an ordinary passage. A full supported floor replaces the dining overlook void. Automatic touring owns measured destinations and six-second pauses, with bounded time for guide stories. Manual keys/wheel/touch take ownership immediately and discard the previous target on release. Travel speed is selectable from 1× to 3×, default 1.8×. The exact user-supplied Godfather video plays through its visible opt-in YouTube player while the journey remains usable.
