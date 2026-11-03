---
name: A town of remembrance
description: A dimensional Día de Muertos journey with an optional cultural guide.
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

The setting draws from primary cultural and architectural references, especially Michoacán, without reproducing a particular town or family. Explain the Mexican celebration clearly and acknowledge variation. The imagined lantern farewell is identified as a website interpretation.

## World and motion

Keep all nineteen stops connected by actual supported ground and clear doors, stairs and lanes. The first house is one connected domestic building: a lower altar room, dining patio/gallery, actual lower-storey kitchen/sitting/laundry volume, finished ascent and upstairs playroom. Seated bodies, feet, utensils and controllers meet their real supports.

Surround the route with continuous low-rise blocks, roads, kerbs, drains, planted courts and a church. Background houses are closed complete volumes. The current envelope contains 116 houses. Preserve canal water below its banks; surrounding rolling terrain and a dusk sky close the horizon without an exposed plane edge in the inspected views.

GSAP bounds wheel/touch intent and advances one camera using measured distance, acceleration and turns. Walking speed is capped at 2 m/s; guided adjacent-stop motion uses 1.6 m/s. Journey selections use a short fade. Exploration, guided motion and the lantern ending have explicit camera ownership. Avoid automatic camera bob.

English spatial headlines hold for 3.5 seconds, transition over 1.6 seconds, and Spanish persists until departure. Type has actual beveled geometry and perspective. Shared typeface glyphs derive from the project's licensed Fraunces font.

## Guidance and sound

Guide is optional and separate from sound. Enter with guide & music explicitly opts into both; ordinary entry remains quiet. The resident guide stands at a safe off-route arrival position and hides where no safe placement exists. A 700 ms settled arrival, within 0.35 m of a stop and below 0.08 m/s, permits one story per place. Moving, exploring or opening another reading surface cancels pending delivery. Begin again resets delivered stories.

Nine English recordings use one stock narrator with no actor imitation or device speech. All eighteen non-entrance stops have English and Spanish written guidance. Unrecorded stops show written guidance without a misleading Play control. A non-modal paper transcript preserves the visible world, with compact type, language, stop/replay, source and close controls. Speech follows actual playback events.

Original violin/guitar waltz and orchestral accompaniment use three CC0 acoustic samples. Sound consent creates the audio context; buffers load lazily, deduplicate and cancel safely. Courtyard proximity affects gain and pan; narration ducks music, cemetery scenes quiet it, and reading/dialog/hidden-page states pause it. Full provenance is in docs/instrument-license.md.

## Reading and interface

The optional reading page is a complete editorial guide, with plum, ivory, marigold and paper-cut decoration. A chapter index, clear seasonal timeline, ten-object offering explorer, regional accordions and direct world links make the content navigable. The text explains purpose, origins, dates, activities, symbols, regional variation and respectful visiting, with primary-source links near claims.

Fraunces supplies warm titles; Source Sans 3 carries controls and explanation. Use comfortable line lengths and 18–22 px reading text. The chapter index becomes a compact expandable bar on phones. Offering tabs wrap and expose one labeled panel. Native buttons, links, details and dialogs retain keyboard access.

World controls stay at the edges. Free exploration hides the chapter caption and exposes touch controls when needed. Optional host transcripts replace the caption on small screens. Desktop details blur a retained frame of the actual scene; phone details use the full-width reading surface. Do not resample an already-paused canvas.

Reduced motion starts in Read, available WebGL is optional, and /?no3d forces the accessible alternative. Reading return preserves route position. Dedications are optional, bounded, safely rendered and locally stored, with clearing and storage-error handling.

## Efficiency

Reuse materials and geometry. Merge or instance static objects within spatial cells; retain frustum, interior and conservative opaque-house occlusion culling. Guide and walkers must not block the measured rail. Cache static shadows, cull distant actors, freeze ambient animation independently, and pause hidden/reading views. Balanced quality uses a pixel-density ceiling of one. No additional scene light is required.

Treat measured frame rates as local observations. Validate scene-derived body/floor support, browser behavior, desktop and phone layouts, recording/music lifetime, and the final production build before publishing. The concept board is never a substitute for a screenshot of the actual build.