# The Day of the Dead

An interactive 3D neighborhood of remembrance for a semester project. A decorated calavera opens onto a street, an open home and ofrenda, a dancing procession, and a memorial garden. Built with Vite, TypeScript, Three.js, and GSAP.

## Run

Use Node 22.12+ or 24 LTS. On Windows use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
```

Open the URL printed by Vite. `npm run dev -- --host 0.0.0.0` also prints a LAN URL for device previews. Deploy `dist/` at a domain root. Root-relative asset paths need adjustment before hosting under a repository subpath.

## Visit

- The image-led western quarter adds six covered stone shop bays, three planted courtyard homes, five furnished street houses, a fountain square, parked cars and a bicycle. Eighteen articulated everyday residents populate the square and rebuilt family patio, where supper and live musicians replace the branded party speaker. Nearby plaster and paving use compact CC0 material maps; distant tiled roofs use lighter geometry.

- The three avenue homes now have 50% larger physical floors: 9.9 × 5.2m instead of 6.6 × 5.2m. Lower timber ceilings, thick plaster walls, recessed windows, tile floors, sitting areas, household storage and detailed kitchen work make them domestic spaces. Their doorways and the final candle route stay connected.
- Six original educational hosts offer short English/Spanish stories. Press Hear the host to hear an authored English recording; complete English/Spanish transcripts remain available. Narration stops when navigating, walking, opening details, leaving the page or starting the ending. No audio starts on arrival.
- The community board and reading view link three completed 2026 official programs, plus INAH and Museo Frida Kahlo architectural references. The website is an imagined setting, not a replica of a real home or family testimony.
- The remembrance candle is now the final activity beside the cemetery. Continue forward from the graves, leave a dedication, and that lantern becomes the closing ascent; there is no return across the market to do the activity.
- Enter three additional finished homes: a paper-flower workshop, family kitchen, and portrait/decorating room. Fourteen new neighbors prepare flowers, bread, garlands and street decorations. Nineteen destinations connect the visit.
- Continuous surrounding ground, 44 lightweight city blocks, finished rear/side façades, courtyard planting and a canal culvert replace the exposed edges around the route. Nearby interiors remain fully walkable; distant blocks provide city context.
- The city continues north of the market into a family neighborhood and a decorated cemetery: 17 fictional graves, a memorial pavilion, 19 additional residents including five children, seven street homes and 18 distant skyline homes. This district connects to the expanded nineteen-destination journey.
- Supported ground exploration bounds grow from 1,387.815 to 2,668.415 square meters (+92.27%, measured before building/furniture collision exclusions). Travel is modestly brisker: the camera cap is 2 m/s and guided next/previous travel uses 1.6 m/s, with bounded scroll input and smooth acceleration.
- Cross a marigold-lined bridge into the lantern market: 21 homes and terrace buildings, three stalls, four residents, a canal and an open court. Continue north to the family neighborhood and cemetery, or return through the remembrance garden.
- The larger sky contains 1,980 seeded stars, a textured moon and seven staggered 120-particle fireworks. The original geometry takes visual inspiration from Coco's warm light and layered architecture.
- The neighborhood now has a moonlit sky, seeded stars, gentle fireworks and walking neighbors carrying flags and lanterns. A wider procession circles the plaza while the center route stays open.
- The home has finished tiled stairs, slim iron balustrades, plaster supports, a complete double-height dining room, portraits, ceramics, plants and a relative folding decorations.
- At the garden, choose **Release a lantern & finish**, use the final arrow, or scroll forward once more. The camera rises with a lantern into dimensional English/Spanish thanks. Return to the garden or begin again. Skip is available; motion-off shows the farewell without the ascent.

- Scroll, swipe, or use next/previous to travel through the eye and along the neighborhood route. The Spanish welcome is “Bienvenidos al Día de Muertos.”
- Welcome words transition from English to Spanish. At the street, ofrenda home, family table, celebration courtyard, procession, and garden, a brief learning checkpoint softly blurs the world and explains what visitors are seeing. Close it, look around, or continue. Current preview text is centralized in `src/world/checkpoints.ts` for the coming presentation brief.
- The front doors open as you approach the home. Walk into the ofrenda courtyard and family dining room, then climb 18 steps into an upstairs playroom with two children, held controllers, a PlayStation-style console, and an original animated co-op game. A guarded gallery looks back down toward the dining room. These are imagined domestic scenes.
- Floating dimensional Spanish wayfinding marks the home, family room, courtyard, procession, community board, and memorial garden. Nine stops share one connected, collision-checked route.
- Scroll travel follows measured route distance, with gentle acceleration, a 1.6 m/s upper limit, and bounded wheel/touch input. Next/previous walks the route at a relaxed pace; the Journey menu visits a selected place directly through a short fade. A strong scroll gesture cannot queue a long uncontrolled flight.
- Welcome and chapter headlines are real beveled 3D lettering, positioned throughout the neighborhood. The entrance follows the relaxed walking pace. English holds for 3.5 seconds, changes over 1.6 seconds, and Spanish stays until you leave the place; it does not auto-fade away.
- Journey opens chapter navigation, a cultural introduction, motion/sound controls, 3D quality, and sources.
- Explore here releases the guided camera. Use WASD to walk, arrows to move/turn, and drag to look. Touch screens have walking buttons. Escape returns to guided travel. Walking is bounded to the street, open doorway, plaza, and garden, with collision checks against the actual solid scene geometry.
- Select the ofrenda's labels or Discover the offerings. Native dialogs pause travel and expose all six objects through keyboard-accessible buttons.
- The community board contains explicitly illustrative classroom activities. Regional stories distinguish Michoacán, Mexico City, and Oaxaca.
- Light a garden candle with an optional dedication. The name stays in this browser's local storage and can be cleared. Animated mode releases a named paper lantern, follows it into the sky, and returns to the garden. This is an imagined website interaction, not a claim about a traditional ritual.
- Read opens the complete educational view and preserves the route position on return. `/#read` opens it directly. Reduced-motion preferences begin in reading mode; unavailable WebGL also provides the reading alternative. `/?no3d` explicitly disables the 3D view for the visit.
- Sound is opt-in, locally synthesized ambience. No analytics, accounts, API keys, or user-data transmission are needed.

## Source and verification

`src/world/journey.mjs` defines the deterministic camera rail and walking boundaries. `objects.ts` authors props and articulated dancers, `neighborhood.ts` arranges and batches the world, `runtime.ts` owns rendering and camera/input state, and `lantern.ts` owns the GSAP release sequence. `src/main.ts` connects the HTML UI and narrative timeline. `src/memories.mjs` safely handles local storage.

`src/world/lettering.ts` builds dimensional type using a small local typeface derived from the existing OFL Fraunces font. `lettering-frame.mjs` defines its tested reading intervals. `scripts/build-spatial-font.py` regenerates only the characters used by those headlines with FontTools; rerun it after changing the headlines. The distributed license is in `public/fonts/Fraunces-OFL.txt`.

Older `scenes.ts`, `skull.ts`, `motion.ts`, and portal framing tests remain as the previous exhibition implementation; they are not imported by the new neighborhood entry point.

See [verification](docs/neighborhood-verification.md), [asset provenance](docs/assets.md), and [design system](DESIGN.md). The current test suite covers route continuity and reversibility, chapter selection, walking boundaries, doorway gating, and dedication persistence/error cases. Browser QA covers desktop and mobile emulation, object details, chapter travel, exploration, reading return, filters, and the lantern ascent.

## Cultural sources and artwork

- [UNESCO: Indigenous festivity dedicated to the dead](https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054)
- [INAH: Ofrendas para los muertos](https://www.inah.gob.mx/foto-del-dia/ofrendas-para-los-muertos)
- [INPI: Meanings of ofrenda elements](https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos)
- [Secretaría de Cultura](https://www.gob.mx/cultura/prensa/mexico-se-prepara-para-celebrar-a-sus-muertos)
- [INALI: Community traditions](https://www.inali.gob.mx/detalle/2018-10-31-18-10-36)

The environment and models are original parameterized geometry. Surface textures and cut-paper patterns are generated locally. The framed Catrina is supplied illustrative reference art with creator/license unspecified in the archive. The reading triptych is original AI-created still-life artwork; its exact prompt is embedded and documented. Neither is presented as documentary family photography.

Fraunces and Source Sans 3 are self-hosted through Fontsource under their font licenses. Three.js is MIT licensed. See package distributions for dependency notices. The existing Site and GitHub repository remain private.
