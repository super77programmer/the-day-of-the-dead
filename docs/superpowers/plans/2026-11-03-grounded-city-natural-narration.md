# Grounded streets, a lived-in courtyard and natural narration

> Use superpowers:subagent-driven-development for the independent courtyard task, then spec and quality review. Root owns the recorded narration, city streets, integration, browser audit and publication. Continue the approved neighborhood direction shown in the concept board; the user explicitly resumed after seeing it.

**Goal:** Replace the device voice, remove the unfinished branded-party scene and make the town behave and read like an inhabited place.

**Evidence:** Browser inspected Google Maps Street View at 53 Portal de Vasco de Quiroga / Iturbe, Pátzcuaro (imagery July 2022). Continuous low-rise fronts, stone arcades, roof eaves, kerbs, drains, shaded plazas, useful shops and incidental human activity informed the original concept. Current website audit found an unsupported buffet slab, empty courtyard walls, a large JBL speaker, repetitive background masses and few distinct public-space activities. Concept image is an original visual direction, not an implemented screenshot or a replica of the real town.

## Architecture and responsibilities

- Courtyard task owns `src/world/celebration.ts` plus a new reusable everyday-resident rig. Retain the original courtyard footprint, entry and camera path. Replace the speaker with a furnished family gathering: legged buffet/table, chairs and seated family, two seated live musicians, decoration preparation and a small offering. Complete the walls, roof/gallery edges and lamps. Human-scale geometry, no additional lights, freeze/cull behavior, fixed actor bounds.
- Root replaces `src/host-speech.mjs` with a single-owner recorded-audio player, adds an audio manifest and verified original files in `public/audio/`, updates `host-story-ui.ts`, and retains all navigation cancellation and bilingual transcripts. Reuse the successful 18.102857s home narration; generate the other five existing English scripts once each with the same verified Jackson - Narration voice and saved HeyGen engine, .9 speed and deliberate phrase pauses. This is an English narration release; Spanish transcripts remain available and are labeled clearly. No browser/system-voice fallback, voice cloning, new keys or live generation on the website. Do not automatically retry a synthesis failure.
- Root completes street context: domestic background scale, tiled eaves, recessed windows and roofs; sensible paved edges/drains, street furnishings and purposeful people. Add a connected optional pocket district only where actual source geometry and clearances support it. Preserve the skull, original stairs, home dimensions and final candle endpoint; any added visit occurs before the cemetery/final light.
- The completed Plazuela de las Flores occupies supported x[-54,-21.3],z[-50,-17], connected through a real west courtyard gate x-21.7,z-29. Six covered shop bays, three open planted courtyard homes and five street houses frame a fountain square and a foreground street. A cream sedan, blue compact and bicycle occupy reserved parking areas. Nine new square residents and nine courtyard residents show ordinary activities. The guided visit reaches the square, turns onto the everyday street and returns through the gate before the procession. Two destinations are added (19 total); the final cemetery/candle sequence remains last. The town section's parameter budget now accounts for physical distance and turns, while the existing distance-based controller limits actual speed.

## Verification

- Write meaningful recorded-player lifecycle tests before implementation: no overlapping playback, no state corruption from stale events or rejected play promises, ended/error stop host animation, cancellation on navigation and explicit pause behavior. Do not test merely by matching source text.
- Validate the generated audio files and measured durations, preserve narration text/timing/provenance. Prefer actual playback for quality review; report any unavailable listening capability instead of claiming subjective voice quality passed.
- Independently sample actual-height guided travel against full colliders and floor support, plus courtyard actors/furniture. Keep door lanes and seated bodies out of the rail. Inspect all changed areas in the user’s browser, including phone framing, world blur, new audio controls, language change and movement cancellation.
- Run TypeScript, Node tests and production build after fixes. Use the existing batching/shared materials/static-shadow/render-pause design. No FPS guarantees or claim of photorealism. Publish the exact verified source/build preserving Site audience, then sync GitHub and leave the 3D result open.

## Research

- Google Maps: Pátzcuaro, Portal de Vasco de Quiroga and Iturbe; original street study screenshot saved with Google attribution in the thread artifacts.
- INAH Pátzcuaro guide: https://difusion.inah.gob.mx/images/guias/patzcuaro.pdf
- Secretaría de Turismo: https://www.gob.mx/sectur/articulos/patzcuaro-michoacan-211530
- Local architectural material reference: https://michoacan.gob.mx/noticias/nuevo-mercado-de-patzcuaro-el-mas-grande-y-moderno-de-michoacan-gladyz-butanda/
- Keep the existing UNESCO/INAH/INPI and Michoacán community-event sources; the settlement, residents and lantern ending remain original imagined scenes.
