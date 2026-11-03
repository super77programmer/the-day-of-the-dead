# A connected Mexican town, a family home and a cultural guide

> Execute the approved substantial rebuild with superpowers:subagent-driven-development for independent house and reading tasks. Root owns landscape, city fabric, sound, guide integration, verification and publication. The user's existing concept board and latest instruction authorize implementation without another approval round.

**Goal:** Make the visit feel embedded in an inhabited Mexican town, rebuild the first family home and explain Día de Muertos through a complete reading experience and an optional audible guide.

**Architecture:** Preserve the measured physical camera route, accessible reading alternative and final candle. Surround it with continuous street blocks, connected lanes, planted courtyards, a believable landform horizon and graduated sky. Replace the original entrance shell and unify its dining/stair/playroom volumes as a real two-story household. Split the reading content/layout into its own module and stylesheet. Use existing recorded narration ownership for optional guide stories; add original music using licensed instrument samples with explicit sound consent, proximity gain and speech ducking.

**Tech:** Three.js, TypeScript, GSAP, Web Audio, native DOM, Vite. Reuse the checkout and current server. No additional dynamic scene lights. Shared geometry/materials, distant roof silhouettes, frustum/zone culling and pause on hidden/read/details are mandatory.

## Tasks

- [x] House: own `family-home.ts`, `upper-home.ts`, new `entrance-home.ts`. Complete the actual building envelope down to the ground, lower the entrance room to domestic scale, furnish purposeful family areas, unify material/roof structure and retain safe stair/door lanes. Supply the root replacement range for the old inline shell. Preserve original children/TV and the connected ascent/overlook; do not scale people/furniture. Check real transformed solids against all current route stations and floor support.
- [x] Reading: own new `reading-guide.ts`/`.css`; return an HTML builder and initializer. Explain country, purpose, history, duration, activities, ofrenda objects, symbols, community variation and respectful participation, with primary-source links. An editorial chapter index, clear timeline, a substantial offering explorer and direct 3D chapter links replace the current long generic reading page. Preserve IDs needed by current controls/filters/dedication. Avoid unsourced universal claims or current event promises.
- [x] Town: root replaces isolated perimeter lots with connected low-rise blocks and shared courtyards, multiple visible streets/kerbs/drains, hillside settlement silhouettes, vegetation and meaningful landmarks. Add a low-cost landscape horizon and dusk sky; avoid flat paving to infinity. Preserve the canal and every supported route/entry. Bound new triangles/draw calls and audit from the upstairs, bridge, cemetery and finale sky as well as street level.
- [x] Sound: verify asset-specific sample licensing from the author's repository. Author an original acoustic violin/guitar loop; playback is opt-in, quiet, proximity-based, ducked during narration and paused on hidden/reading/dialogs. Failure leaves readable controls and the visual experience usable.
- [x] Guide: reuse six existing recorded stories, add concise original guide explanations for the arrival/family/playroom/courtyard/square/crossing. Keep clear English/Spanish transcripts, single audio ownership and all cancellation/error behavior. Add an optional visible resident guide at supported, unobstructed positions near stops. Enable guide explicitly and trigger subsequent story audio only on arrival, never interrupt walking with unexpected modal content.
- [x] Verification: meaningful lifecycle/guide/audio tests, current 49 regression tests, TypeScript and production build. Dense actual-height route/body/floor probes. Browser inspect the house exterior/interior/stairs/children, town edges/horizon, new reading content/offering controls/links, guide/sound cancellation and phone layout. Document actual findings and limitations, publish the verified source/build to the existing public Site and sync the existing GitHub repo.

## Sources

- UNESCO indigenous festivity: https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054
- INPI offering elements: https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos
- INAFED dates/purpose: https://www.gob.mx/inafed/es/articulos/dia-de-muertos-tradicion-mexicana-que-trasciende-en-el-tiempo?idiom=es
- INAH history: https://www.inah.gob.mx/especiales-inah/articulos/el-origen-del-dia-de-muertos
- INAH Pátzcuaro guide: https://difusion.inah.gob.mx/images/guias/patzcuaro.pdf
- Primary architectural sources and narration provenance in `docs/assets.md` remain applicable. The town is an original setting inspired by Michoacán, not a geographic replica or portrayal of a real family.
