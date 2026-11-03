# Larger lived-in homes and altar hosts

> **For agentic workers:** Use superpowers:subagent-driven-development for the domestic architecture task, followed by independent spec and quality reviews. Root integrates navigation, host storytelling, cultural references and browser verification.

**Goal:** Give the three avenue homes 50% more floor area, believable domestic proportions and material detail, then add optional bilingual host stories at the key offering locations.

**Architecture:** Preserve the original street/stair journey and the final candle endpoint. Expand each avenue home west from its fixed east doorway: original 6.6 × 5.2m footprint becomes 9.9 × 5.2m (34.32 → 51.48m²). Architecture and human/furniture dimensions stay independent. Low ceilings, separate domestic/work zones and a clear central visitor lane make the rooms readable. Short original educational scripts use device speech synthesis only after a visitor presses Play, with a persistent transcript fallback and a visible in-world host.

**Tech Stack:** Existing TypeScript, Three.js, GSAP, native DOM and Web Speech API. No downloaded model or new dependency.

## Task 1 — Domestic architecture

- [ ] Add shared `home-layout.mjs` with the three centers, old/new physical footprints, rear x19.7, east x29.6, inner walking x20.1..30.4 and room centers ±2.3. Test a 1.5 area ratio and real doorway/central clearance against shared bounds.
- [ ] Rebuild shell and arrangement in `living-homes.ts`, optionally split reusable materials/details into `domestic-surfaces.ts`. Finish real thick wall openings, recessed windows, door panels, ceiling beams, terracotta/hydraulic tile floor, skirting, roof/eaves and street elevation. Respect fixed doorway x29.35 and z-center ±1.0. Clear x24.8..31, z-center ±.35 at camera y1.75/body radius.30.
- [ ] Lower interior ceiling to a believable ~3.15m. Extend rather than scaling people or furniture. Arrange a front sitting/household zone and rear preparation zone, with readable everyday storage, switch/outlet details, kitchen counters/backsplash/sink, woven textiles, ceramics and decoration. Preserve fourteen existing preparers and freeze/culling/collider behavior. Avoid new PointLights.
- [ ] Keep all new original geometry modest: repeat tile/wood textures, merge existing static batches, shared materials, low-poly tiny props. Mark physical obstructions as solid; no visual-only walls. Coordinate rear context/trees with root to avoid overlap.

## Task 2 — Navigation and scene integration (root)

- [ ] Replace the three support rectangles with shared enlarged inner bounds. Keep avenue and doorway positions. Shift each home stopping camera from x27 to25.8, target x21.7, preserving enter/leave positions at28.8. Move lettering from x23.9 to20.75. Preserve original eye/stair frames and ending.
- [ ] Move back-lot buildings enough west and remove the courtyard tree at21,-23 that would occupy the new kitchen. Update room occlusion threshold to the larger footprint. Detail the original altar/dining interior with the new restrained domestic materials where safe; preserve its staircase and doors.
- [ ] Run actual-height route and home-lane checks after integration; resolve any real geometry or navigation gaps before browser review.

## Task 3 — Host stories (root)

- [ ] Create six sourced bilingual scripts for home, workshop, kitchen, preparation, cemetery and final memorial. Original educational host text must not imply real family testimony, one universal practice, or that the website lantern is a traditional ritual. Cite UNESCO, INAH and the Michoacán culture ministry's documented ofrenda at Santa Fe de la Laguna; label 2026 real-event examples as documented/past, without invented dates or booking promises.
- [ ] Create a compact in-world host beside each relevant scene, outside route and door lanes. Use existing everyday resident rig with modest head/hand/jaw gestures. Culled and frozen with ambient motion off; playback state separate from geometry. Expose `setHostSpeech(id,active)` through neighborhood/runtime.
- [x] Add an unobtrusive Hear the host control. Hear opens a non-modal transcript and explicitly requests voice; Play/Stop controls repeats, with English/Español selection. Choose an available matching-language voice, handle late voices/unsupported/error with readable text. Cancel on navigation, story dialog, reading, hidden page and finale. Do not restart on language change. Narration stops queued camera travel; following user navigation remains available.
- [ ] Unit-test cancellation, stale callbacks, unsupported voice, matching-language selection and scripts. Use real DOM/browser tests for controls, English/Spanish, motion off and navigation cancellation.

## Task 4 — Review and publication

- [ ] Independent spec review: enlarged footprints, shared support bounds, actors/geometry clear, sourced scripts, lifecycle and actual route. Independent quality review follows spec approval.
- [ ] TypeScript, Node tests and production build. Browser inspect all redesigned interiors, door views, old home/stairs, cemetery/final candle, voice/transcript states and phone framing. Check console and draw counts; save screenshot proof. Fix findings rather than claim photorealism or universal mobile FPS.
- [ ] Document architecture/cultural inspiration with source URLs. Preserve Site audience; publish exact verified source/build and sync GitHub. Leave the finished 3D website open.

## References

- INAH, Museo Histórico Casa de Allende plan: https://lugares.inah.gob.mx/sites/default/files/museos/museo_historico_casa_allende_gto2.pdf (connected rooms, kitchen and two patios; layout reference, not a claim of a representative home).
- Museo Frida Kahlo, La Casa Azul: https://www.museofridakahlo.org.mx/wp/wp-content/uploads/2022/08/LA-CASA-AZUL.pdf (domestic rooms, kitchenware and gardens; visual/material reference, not a replica).
- Secretaría de Cultura de Michoacán, documented community ofrenda: https://cultura.michoacan.gob.mx/noticias/secum-acercara-el-simbolismo-de-la-ofrenda-purepecha-al-museo-del-estado/ (published October 27, 2026; exhibition ended November 2).
- UNESCO: https://ich.unesco.org/en/RL/the-indigenous-festivity-dedicated-to-the-dead-00054.
