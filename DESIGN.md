---
name: A neighborhood of remembrance
description: A candlelit, dimensional Día de Muertos journey.
colors:
  ink: "#241a25"
  night: "#100f1b"
  paper: "#f5e7cc"
  cream: "#fff1d7"
  marigold: "#ffc16e"
  primary: "#80384f"
  primary-deep: "#69293f"
  muted: "#dfd1ba"
  lettering-face: "#fff0c8"
  lettering-edge: "#a6602d"
  lettering-emission: "#b46a30"
  narration-ink: "#30252a"
  narration-muted: "#77503d"
  narration-border: "#98765b"
  narration-scrollbar: "#89533f"
  narration-shadow: "rgba(5,9,18,.32)"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontWeight: 500
    fontSize: "clamp(34px, 4.2vw, 60px)"
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Source Sans 3, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  control: "5px"
spacing:
  small: "8px"
  gutter-desktop: "40px"
  gutter-mobile: "22px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.cream}"
    rounded: "{rounded.control}"
    padding: "14px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
---

## Overview

The avenue homes now occupy 9.9 × 5.2m each, a 50% footprint increase. Human-scale 3.15m ceilings, thick lime-plaster walls, colored dado, recessed windows, paneled doors, timber, tiles and domestic furniture give the imagined homes more credible scale. Front sitting zones connect to rear work areas without stretching furniture or people. Shared dimensions drive architecture, walking support, camera stops and room lettering. Original altar/dining floors share the domestic material set.

Six educational hosts stand beside the activities and offerings. Hear the host starts opted-in device speech and opens a non-modal English/Spanish transcript; Play and Stop control repeats. Gestures follow actual speech start/end events. Narration cancels when visitors move or open another experience. Device/language availability never hides the text. Source links connect the stories and completed 2026 program examples to their documented context.

The compact narration surface uses 25px desktop / 23px phone titles, 16px / 15px body text, 14px controls and 12px status text; spatial hotspots use 13px labels. Its palette uses warm paper with the documented narration ink, muted, border and shadow tones. These compact controls complement the full-size checkpoint reading surface.

The final remembrance activity now follows the cemetery without a return through the market. A shared memorial anchor places the altar, candle, hotspot, named lantern, closing camera and sky lettering together beside the graves. Saving a dedication in 3D starts the closing lantern journey directly. The old garden remains part of the canal scenery and no longer advertises the remembrance activity.

Three further homes open onto the family avenue: paper flowers, bread preparation, and portrait/garland arrangement. Each has a complete room shell, ceiling, roof, door opening, windows, textiles, furniture and two inhabitants. Six nearby street decorators and two original-street preparers work on garlands, flowers and a bakery counter. Numerical torso bounds prevent walking through these fourteen preparers, while motion-off freezes their work.

The route is enclosed by continuous land, retaining banks, a culvert, 44 lightweight surrounding blocks, courtyards and finished rear elevations. The canal remains below its banks rather than being covered by the new ground. Background depth is intentional; the new homes are enterable, while distant blocks frame the inhabited city. Large ground parcels stay hidden behind the opening skull presentation until the eye passage clears. The final aerial view retains atmospheric depth and ground beyond the camera's view so the set does not appear to float.

The city extends north of the lantern quarter into an everyday family avenue, then a quieter cemetery of light. Children play an original courtyard game while adults talk, walk and prepare flowers. Seventeen fictional graves carry varied stone markers, marigold borders, candles, ceramics, bread and small original portraits; family groups and an open pavilion make remembrance feel inhabited. Warm-window skyline homes on retaining terraces continue beyond the cemetery boundary. Three new bilingual stops bring the journey to fourteen destinations.

Ground exploration envelopes gain 1,280.6 square meters, 92.27% over the previous 1,387.815. These are supported bounds before solid-building and furniture exclusions, calculated as a rectangle union. A narrow market lane connects the addition, with no invisible teleport or wall crossing. Original home and stair camera fractions remain unchanged through .9; later route fractions allocate the expanded visit and return. Next/previous selection tolerates short return segments and always reaches the garden.

Travel now has a 2 m/s cap, 2.5 m/s² acceleration, 1.6 m/s guided target speed and a maximum 2.2m queued input. Repeated static geometry groups of 128 or more use GPU instancing; smaller details retain material/zone merges. Live diagnostics include scene construction, route checking and first-ready time. Instanced mesh buffers have explicit teardown. These changes retain the original scale and shape while reducing initial construction work.

The eastern lantern quarter extends the town across a low, flower-lined bridge. An open market court is framed by colorful storefronts, cloth awnings, handmade goods, lantern strings and original residents. Three stepped layers of homes and finished retaining terraces give the horizon depth. Two additional bilingual places bring the route to eleven stops. Warm light, layered architecture and marigolds draw visual inspiration from Pixar's Coco; the town geometry, people and decorative assets remain original.

The expanded night sky uses two seeded star layers (1,980 points total), a 4.1-meter textured moon and seven staggered 120-point fireworks with continuous launch and burst opacity. No extra dynamic lights were added. Static district geometry is batched separately from the bridge and skyline; residents cull at distance and ambient-motion off preserves their poses. Physical pacing remains capped at 1.6 meters per second despite the longer route.

The approved redesign replaces the isolated exhibition with an inhabited street, open home, procession plaza, and memorial garden. Mode: Experience, with a complete Read alternative. The user's subsequent feedback explicitly keeps this world and adds more human dancers, contextual cultural explanations, a Spanish welcome, and a named lantern release.

**The Place Leads Rule.** Architecture and meaningful objects occupy actual 3D space. Interface panels appear when a visitor chooses to learn or act.

## Colors

Warm cream and marigold sit over the blue night environment. The reading view and drawers use warm paper with ink text and plum actions. The town combines ochre, rose, teal, terracotta, orange flowers, and candlelight. Use plum focus outlines on paper, marigold over the world.

## Typography

Fraunces supplies the warm, expressive titles and physical sign lettering. Source Sans 3 carries controls and cultural explanation. Both are self-hosted. The approved type pairing is retained despite the detector's generic font-popularity warning.

The chapter title scales down to (34px) on mobile. Cultural notes use (17px) on desktop and (15px) on mobile. Reading text uses (18–22px) with columns no wider than (72ch). Long names wrap in dedication details.

## Layout

The 3D canvas fills the viewport. A sparse header, one chapter caption, chapter navigation, and an explore switch occupy its edges. Exploration hides the caption and chapter navigation. Mobile exposes four walking buttons and limits visible world labels to avoid covering the altar.

**The Two Speeds Rule.** Guided travel follows native scroll along a prepared route. Exploration explicitly takes control; returning restores the rail. Dialogs pause travel. Reading mode preserves the journey position.

The reading view uses two unequal columns on desktop and a single column below (700px). The side drawer is no wider than (510px), becoming full width on mobile.

## Elevation & Depth

Dimensional architecture, warm directional shadows, local altar light, a dedicated memory light, fog, and foreground movement establish depth. Optional high quality adds bloom. Labels use a restrained offset soft shadow; drawers use a broad side shadow. Reading surfaces remain flat.

**The One Camera Rule.** Guided travel, free walking, and the lantern tracking sequence have explicit ownership. They must never compete for camera transforms. Ambient motion can stop independently of navigation.

## Shapes

The environment uses arches, balconies, rounded plaster edges, floral masses, and cut-paper silhouettes. Small primary controls have gentle corners; navigation buttons and object anchors are round. Do not substitute card grids for the world.

## Components

Chapter captions contain a brief title, a substantive cultural explanation, and one contextual action. Object anchors open native accessible dialogs. Offering buttons expose all objects without requiring precise world picking. Sources, classroom activity labels, and regional distinctions stay readable.

Dedication input has a visible label, an optional name, a (120-character) limit, safe text rendering, and explicit saved/unsaved feedback. In animated 3D mode it releases a named lantern, follows its ascent, and returns to the garden. Reduced motion preserves the candle and textual confirmation without the flight.

The Spanish welcome reads “Bienvenidos al Día de Muertos.” Its English meaning appears underneath during the eye passage. It is part of the entrance, not a separate loading gate.

Welcome and checkpoint phrases transition from English into Spanish using bounded word motion and blur. At a settled chapter stop, a compact centered story pauses movement and softly blurs the existing world. The story closes directly back into the same place. The 3D neighborhood remains the default; the reading page is an optional alternative. Current cultural copy is preview content until the user's presentation brief arrives.

Welcome and chapter headlines now occupy scene geometry: beveled ivory faces, warm metallic edges, real perspective and occlusion, and fixed physical anchors. The street welcome sits inside a floral arch; the home's lettering sits above the altar. Screen overlays retain only compact context and controls. English holds for (3.5s), transitions for (1.6s), and Spanish persists for the rest of the visit to that place. The guided entrance follows the same unhurried, distance-based walking pace as the neighborhood.

The valid scene frame is captured only when entering a paused state. Switching details preserves that same frame instead of sampling an already-paused canvas again. Detail and checkpoint views blur the retained environment by (4px); they never substitute a plain-color backdrop for the town. The palette opts out of automatic browser recoloring.

## Do's and Don'ts

The stair hall uses finished tiled treads, pale nosings, continuous plaster supports and single slim iron handrails. The dining room is a complete double-height interior below a ceiling at y6.36. A broader playroom gallery opening preserves the departure view; a low guard protects the void. Portraits, ceramics, textiles, plants and a relative folding paper give the rooms domestic life.

A textured moon, seeded stars and restrained gold, pink and teal fireworks establish a festive night. Street neighbors walk two side lanes with flags and lanterns; the plaza procession follows a broader loop. Motion-off retains their poses. Fireworks are points in the actual world, with no full-screen flashes or forced sound.

The closing gesture follows a lantern upward for 19 seconds under one explicit cinematic camera owner. Dimensional thanks appears in the sky, transitioning into Spanish. A quiet closing surface offers replay and return to the garden. Header navigation, reading, visibility changes and motion settings keep deterministic ownership; a skip control is always available during the ascent. This is an imagined website ending.

The expanded route has nine stops. A pair of timber doors opens on approach to the ofrenda home. The dining room connects to a stair hall, an upstairs playroom with children sharing a console game, and an open gallery looking back down toward the family table. A wider courtyard entrance opens toward dancing, food, and a party speaker. Floating Spanish wayfinding recedes before passing close to the camera. All domestic scenes are imagined, with sourced explanations that respect variation among communities.

Guided travel uses an arc-length measure with time allowed for turns. GSAP Observer bounds wheel/touch intent; the GSAP ticker advances one camera with acceleration and a maximum walking speed of 1.6 m/s. The scroll rail is proportional to route length, independent of viewport height. Next/previous walks; Journey selections fade to the chosen place. Height-aware colliders and a continuous stair floor preserve body clearance on both floors. The door sequence scrubs reversibly from the actual approach position.

Camera turns interpolate continuous viewing angles, keeping the look target eight meters away. The entrance camera stays centered through the whole eye tunnel; the dark surround retires before crossing the face. Static sunlight shadows are cached, distant actors are culled, miniature props use lighter geometry, and Balanced quality uses a pixel-density ceiling of one.

- Do preserve the warm, colorful, affectionate environment approved by the user.
- Do use actual cultural explanations at each stop and show sources on demand.
- Do distinguish the imagined neighborhood and lantern interaction from documented community practices.
- Do keep keyboard, touch, reading, and reduced-motion paths complete.
- Don't fabricate public event bookings or personal family testimony.
- Don't add continuous camera bob, forced sound, or motion behind open details.
