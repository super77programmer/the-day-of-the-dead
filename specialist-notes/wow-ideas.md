# Ideas lane — 15 ranked wow features

**Scope:** Ranked creative audit of the current checkout. This note preserves the original 15 ideas; the constrained follow-up shortlist and selected low-risk implementations are recorded at the end. No student names or public credits were changed.

## What is already here

The current experience is a walkable, inhabited Living World: connected streets and homes, an upstairs family space, a neighborhood plaza, procession, market, cemetery and memorial garden. It already has guided and free exploration, in-world learning exhibits, a six-function maths rally, resident routines, optional music and a real switch to a separate fantasy Afterlife. That realm already has a marigold portal/bridge, a loved-one lantern handoff, fifteen named destinations, Spirit Street, shops, waterfalls, a multi-level Grand Opera, residents and an aerial flight. These proposals extend those systems; they are not claims that the underlying features are missing.

The order balances **first-glance wow, teacher-demo clarity and feasibility**. Cost is a rough estimate including a focused regression test: **S** ≈ 2–4 files, **M** ≈ 4–7 files, **L** ≈ 7–10 files. File lists are likely touchpoints, not a change request.

### 1. One offering, two worlds

**Pitch:** Choose one keepsake on the Living home’s ofrenda—a flower, photograph frame or pan de muerto—and see that same object return on the Afterlife side as a small luminous memory, with an optional note explaining that offerings and meanings vary by family.

**Wow factor:** **5/5** — a tangible object survives the world transition and changes meaning without losing its identity.

**Cost:** **M, ~5–7 files** — likely `src/world/family-home.ts`, `src/world/runtime.ts`, `src/world/deferred-realm.mjs`, `src/world/world-of-the-dead.ts`, `src/afterlife-journey-ui.ts`, plus a focused state/geometry test. Systems: object selection, small realm-state handoff, optional explanation.

**Perf risk:** **Low** — reuse one existing prop geometry and a shared emissive material; no second rendered world or new scene light.

**Grade-10 fit:** **Excellent** — connects family, memory, narrative and 3D state. The copy can say “one imagined family’s choice,” rather than presenting one offering as universal.

### 2. Diorama-to-footstep camera dive

**Pitch:** Extend the existing place map with a compact roofless town diorama; choose a house or plaza and watch one continuous camera crane descend through its doorway to the real checkpoint in the full-size world.

**Wow factor:** **5/5** — a miniature becomes the place the visitor is standing in.

**Cost:** **L, ~6–8 files** — likely `src/world-atlas.ts`, `src/world-atlas.css`, `src/main.ts`, `src/world/runtime.ts`, a small diorama module and navigation tests. Systems: simplified overview geometry, checkpoint lookup, interruptible camera transition.

**Perf risk:** **High** if it draws a second full town or uses another live camera. Keep it to one renderer and a lightweight static/instanced miniature, fade to the existing scene, and let input interrupt the flight.

**Grade-10 fit:** **Excellent** — demonstrates scale, coordinates, camera blocking and how a 3D neighborhood is organized. Especially legible on the requested 1366×768 and 1920×1080 projector layouts.

### 3. Exploded-home “how it’s built” view

**Pitch:** At the first home, press one control to separate the roof, exterior walls, upper floor, stairs and supported ground into labeled layers, then snap the actual house back together.

**Wow factor:** **5/5** — the lived-in room turns into a clean architectural explainer without leaving the scene.

**Cost:** **M, ~4–6 files** — likely `src/world/family-home.ts`, `src/world/upper-home.ts`, `src/world/runtime.ts`, `src/world-study-ui.ts` / `src/world-study.css`, and a geometry-state test. Systems: existing scene-group transforms, labels, reversible camera/UI state.

**Perf risk:** **Medium** — animate authored groups rather than cloning the house; run only while the view is open.

**Grade-10 fit:** **Excellent** — directly showcases 3D modeling, floors, stairs, collision/support thinking and visual communication for ICT/design teachers.

### 4. The rally assembles the marigold bridge

**Pitch:** Each correctly completed function span lights one matching segment of a marigold ribbon; the five shared endpoint heights appear at their joins, and the completed ribbon resolves into the portal-bridge view.

**Wow factor:** **5/5** — the equations stop being a separate worksheet and visibly build a piece of the world.

**Cost:** **M, ~5–7 files** — likely `src/mathsrally/model.mjs` (consume its canonical data/results), `src/learning-trail.mjs`, `src/main.ts`, `src/world/runtime.ts`, a small world-bridge visual module and maths regression tests. Systems: rally completion handoff, canonical piecewise-function data, one bounded reveal.

**Perf risk:** **Low** — six static curves and a small number of markers; create them only for the reveal. **Keep the rally lifecycle untouched:** do not alter its visibility pause, `render-policy` DPR choice, `disposeRally`, or shared audio-manager use.

**Grade-10 fit:** **Excellent** — makes domains, piecewise functions and continuity visible; teachers can verify that both sides of each join have the same height.

### 5. A constellation of places actually visited

**Pitch:** At the final memorial, the stars connect the visitor’s discovered stops into a tiny map of the route; each star can reveal the place name and jump back to that checkpoint.

**Wow factor:** **4.8/5** — the whole journey appears overhead as a personal, navigable sky map.

**Cost:** **M, ~3–5 files** — likely `src/world/night-sky.ts`, `src/world/runtime.ts`, `src/main.ts`, the existing visit/discovery state and one route-state test. Systems: saved discoveries, instanced points/lines, accessible stop navigation.

**Perf risk:** **Low** — a fixed, small point/line set updated only at the finale; no added lights.

**Grade-10 fit:** **Excellent** — geography, route order, data-driven visuals and reflection. A clear discovery map also helps a teacher show the scope without a long tour.

### 6. A marigold under a microscope

**Pitch:** Select one flower in the learning view and smoothly zoom into a simple petal-and-disc model; peel a few layers into a labeled diagram, then return to the identical flower in the workshop.

**Wow factor:** **4.8/5** — a familiar prop becomes a carefully bounded macro-world.

**Cost:** **M, ~4–5 files** — likely `src/world/learning-objects.ts`, `src/world-learning-data.mjs`, `src/world-study-ui.ts`, `src/world-study.css` and a focused learning-object test. Systems: selected-object camera, a compact foreground model, sourced labels.

**Perf risk:** **Low** — use the existing foreground learning layer and build just the selected model; do not add detail to every flower in the town.

**Grade-10 fit:** **Excellent** — Biology/Chemistry plus visual design. Separate botanical facts from symbolic meaning so the science illustration does not imply a medical claim.

### 7. One coherent breeze crosses the town

**Pitch:** A visible gust travels down the Living flower street: the existing cut-paper flags bow in sequence, a few petals lift, and the Afterlife’s already-moving canopy answers when the visitor crosses over.

**Wow factor:** **4.7/5** — several distant details appear to respond to one invisible force, linking two different scenes.

**Cost:** **M, ~4–6 files** — likely `src/world/celebration-motion.mjs`, `src/world/architecture.ts` or `src/world/neighborhood.ts`, `src/world/afterlife-districts.ts`, `src/world/runtime.ts`, plus culling/motion tests. Systems: one deterministic wind field, visible-cell prop updates, reduced-motion state.

**Perf risk:** **Medium** — update only visible banner batches and a bounded petal set; freeze when hidden or paused. The Afterlife already has gentle flag motion, so the new work is the coherent traveling gust, not another always-on animation.

**Grade-10 fit:** **Strong** — an intuitive physics/animation example: direction, phase, wave timing and responsible motion settings.

### 8. Evidence / imagination lens

**Pitch:** A teacher-facing toggle marks source-backed cultural examples with a short citation and variation note, while clearly tagging the portal, glowing waterfalls and opera as this website’s fantasy.

**Wow factor:** **4.5/5** — the same beautiful world can be read in two different ways without leaving it.

**Cost:** **S–M, ~3–5 files** — likely `src/afterlife-quests.mjs`, `src/world-learning-data.mjs`, `src/main.ts`, `src/world-atlas.ts` or the existing study UI, and content/UI tests. Systems: per-object evidence metadata, accessible labels, source links.

**Perf risk:** **Low** — DOM labels and existing hotspots only; no scene geometry or lighting pass.

**Grade-10 fit:** **Excellent** — supports Social Studies and media/source literacy. It makes the boundary between living practices, regional variation and the site’s invented story visible, not just buried in a quiz answer.

### 9. See the opera’s sound travel

**Pitch:** Choose a parterre or upper-gallery seat and trace one simplified wavefront from the stage, with a distance/sightline readout labeled as a model rather than measured acoustic data.

**Wow factor:** **4.5/5** — the giant auditorium becomes an interactive physics demonstration.

**Cost:** **M, ~4–6 files** — likely `src/world/afterlife-theatre.ts`, `src/world/theatre-view.mjs`, `src/world/learning-objects.ts` or `src/world-study-ui.ts`, and focused theatre/model tests. Systems: seat selection, bounded wave/line visualization, concise explanation.

**Perf risk:** **Low–medium** — one animated line or a few rings, not a particle volume or additional lights.

**Grade-10 fit:** **Excellent** — combines geometry, distance, waves and theater architecture, while clearly labeling simplifications.

### 10. Put the music’s structure in the sky

**Pitch:** During the existing song, a small set of colored glyphs traces the actual musical beat along the Opera canopy; pause and seek move the visual back to the same musical time.

**Wow factor:** **4.5/5** — the soundtrack becomes a visible, synchronized path rather than generic pulsing lights.

**Cost:** **M, ~4–6 files** — likely `src/tour-playback.mjs`, `src/world/runtime.ts`, `src/world/world-of-the-dead.ts`, `src/world/afterlife-theatre.ts`, and playback tests. Systems: existing transport clock, a bounded visual score, pause/seek/visibility synchronization.

**Perf risk:** **Low–medium** — reuse the existing playback clock and a small instance batch; no FFT, no new `AudioContext`, and no new audio manager.

**Grade-10 fit:** **Strong** — music, patterns, beat and multimedia timing are easy to explain live. Existing audio consent and background-pause behavior stay in charge.

### 11. A 12-second silent resident story

**Pitch:** In the plaza, one unnamed artisan finishes a paper flower, a child carries it to a family altar, and the family makes room; a short caption explains this is one fictional scene, not a universal ritual.

**Wow factor:** **4.4/5** — a passerby notices a complete human-scale story hidden inside an already busy town.

**Cost:** **M, ~4–6 files** — likely `src/world/everyday-street.ts`, `src/world/household-life.ts`, `src/world/npc-behavior.mjs`, `src/world/runtime.ts`, a small caption hook and behavior tests. Systems: a proximity-triggered, interruptible state sequence using current resident rigs.

**Perf risk:** **Low** — animate existing characters and props; do not add a second crowd or autoplay narration.

**Grade-10 fit:** **Strong** — storytelling, animation and respectful interpretation. Characters remain original and unnamed; the visitor can walk away at any time.

### 12. Fold a paper flower, then place it

**Pitch:** In the paper-flower home, five short steps fold a flat paper strip into the existing 3D blossom; the finished flower can be placed on the nearby altar and reset without saving personal data.

**Wow factor:** **4.4/5** — students watch a physical-looking craft emerge from a sequence of simple shapes and their own clicks.

**Cost:** **M, ~4–5 files** — likely `src/world/learning-objects.ts`, `src/world-learning-data.mjs`, `src/world-study-ui.ts` and a craft/learning regression test. Systems: small step state, transform/geometry animation, optional placement.

**Perf risk:** **Low** — one foreground flower with a few reusable petal meshes; motion stops on completion, pause or reduced-motion setting.

**Grade-10 fit:** **Excellent** — Art/ICT, geometry and process writing. The activity teaches making and representation, not a required cultural practice.

### 13. Show the deterministic NPC logic

**Pitch:** Toggle a debug/demo lens near one resident to see a faint route, personal-space radius and blocked-path recovery; step into the route and watch the resident wait or choose a safe turn.

**Wow factor:** **4.3/5** — invisible AI-like behavior becomes something a teacher can inspect and test in real time.

**Cost:** **M, ~4–6 files** — likely `src/world/npc-behavior.mjs`, `src/world/runtime.ts`, `src/main.ts`, a small optional overlay, and tests based on `tests/npc-behavior.test.mjs`. Systems: existing routine state, debug visualization, collision-safe trigger.

**Perf risk:** **Low** — off by default; draw a few simple lines only for the nearby resident.

**Grade-10 fit:** **Excellent for ICT/Computing** — shows conditionals, finite states, collision, fairness and recovery. Call it deterministic routine logic rather than implying a generative AI service.

### 14. Compare the town’s real materials

**Pitch:** Inspect one real wall or roof and switch between its color, normal and roughness views, then return to the finished material on the building.

**Wow factor:** **4.2/5** — teachers see a flat texture turn into convincing plaster, paving or tile in the actual scene.

**Cost:** **M, ~5–7 files** — reuse the existing maps from `src/world/town-materials.ts`, add one foreground sample in `src/world/learning-objects.ts`, connect four view controls through the study UI/runtime, and add focused regression tests. Systems: existing material references, texture-map explainer, accessible view toggle.

**Perf risk:** **Low** — switch maps on one selected material; add no texture set and no new scene pass.

**Grade-10 fit:** **Strong** — direct ICT/Art evidence for texture maps, surface detail and material choices.

### 15. A papel-picado match cut

**Pitch:** For one short, optional stop transition, zoom into a punched papel-picado shape; its cutout becomes an aperture onto the next real scene, then the paper tile folds back into its original canopy position.

**Wow factor:** **4.2/5** — a local craft motif becomes a cinematic wipe into the world, not a generic dissolve.

**Cost:** **M, ~4–6 files** — likely `src/portal-frames.mjs`, `src/world/lettering.ts`, `src/world/runtime.ts`, `src/main.ts`, a small CSS transition and reversible-frame test. Systems: one interruptible camera/UI transition, existing paper texture, stop/resume state.

**Perf risk:** **Medium** — use one masked overlay and the active scene only; do not render both realms, capture/resample a paused canvas, or add post-processing.

**Grade-10 fit:** **Strong** — connects cut-paper art, composition and interface design; it is an optional visual transition, not a cultural claim.

## Guardrails for any later implementation

- Keep the round-20 protections intact: the rally pauses when hidden and while its parent world is paused; adaptive DPR remains owned by `src/render-policy.mjs`; `disposeRally` still releases listeners, renderer and audio; audio continues to use `src/audio-manager.ts`.
- Avoid rendering both realms at once, new point lights, unbounded particles, autoplay audio, required personal data, and external paid services/assets. Use the current deferred Afterlife and motion/visibility gates.
- Check both desktop targets—**1366×768** and **1920×1080**—for readable captions and uninterrupted hero framing; respect reduced motion and keep controls interruptible.
- Likely regression surfaces include `tests/phase14-three-modes-and-perf.test.mjs`, `tests/render-policy.test.mjs`, `tests/audio-manager.test.mjs`, the relevant learning/Afterlife tests, plus a focused test for whichever idea is chosen.

## Follow-up shortlist under the active constraints

Filter: inexpensive, bounded changes behind existing learning/atlas systems; no new lighting, crowd/NPC work, music, or camera work; preserve Rally safeguards; leave `src/main.ts` entry flow untouched.

1. **#8 Evidence / imagination lens — selected.** A small, accessible atlas disclosure with a UNESCO source anchor and explicit labels for fictional settings. DOM and copy only; no scene, audio, camera, or runtime cost.
2. **#14 Compare the town’s real materials — selected.** Reuse the existing plaster color, normal, and roughness maps in one foreground learning-object preview. Keep the switcher on the design exhibit page and reuse the current lights; no new asset, scene pass, or camera move.
3. **#12 Fold a paper flower.** A stronger interactive craft lesson using the existing flower exhibit, but it needs step state and a new small 3D construction model, so it is deferred behind the map explorer.
4. **#5 A constellation of places actually visited.** Safe only as a static, data-backed route diagram; omit checkpoint-jump behavior in this constrained version so it does not introduce camera/navigation work.
5. **#7 One coherent breeze crosses the town.** Possible with existing flags and a small bounded petal set, but deferred because it adds cross-world motion and needs visibility/reduced-motion regression coverage.

**Implementation choice:** #8 and #14 provide the strongest low-cost combination of cultural/source literacy and visible 3D craft. The material inspector is an optional page in the existing ICT exhibit; its four controls switch between the exact local map channels and their combined finished material. The evidence lens is an optional atlas disclosure. Neither changes entry flow, adds a light or renderer, or touches Rally/audio/crowd/camera systems.
