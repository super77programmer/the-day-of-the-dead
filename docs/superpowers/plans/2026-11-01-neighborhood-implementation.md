# A neighborhood of remembrance Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this approved plan task by task. The user has approved implementation and publication.

**Goal:** Replace the isolated exhibition with one continuous, explorable 3D neighborhood entered through a decorated calavera.

**Architecture:** One Three.js renderer owns the world. A tested journey model defines chapter progress, camera paths, exploration limits, and input ownership. GSAP and native scroll drive guided travel; exploration explicitly takes over. Accessible DOM panels and a complete reading view expose the same cultural content.

**Tech Stack:** Vite, TypeScript, Three.js, GSAP ScrollTrigger, semantic HTML, self-hosted fonts.

### Task 1: Journey and controls
- [x] Add `tests/journey.test.mjs` for finite/reversible camera samples, boundary clamping, and chapter selection.
- [x] Run `npm.cmd test` and confirm the new behavior fails before implementation.
- [x] Implement `src/world/journey.mjs` with the threshold, street, home, plaza, and garden route.
- [x] Rerun the route tests.

### Task 2: The dimensional neighborhood
- [x] Create `src/world/materials.ts` for worn plaster, stone, textiles, original paper-cut patterns, and shared materials.
- [x] Create `src/world/objects.ts` for dimensional calavera, architecture, flowers, candles, furniture, altar objects, and animated procession figures.
- [x] Create `src/world/neighborhood.ts` to arrange the continuous street, open home, plaza, and memorial courtyard, batching static meshes by material.
- [x] Create `src/world/runtime.ts` for renderer lifecycle, route camera, explicit bounded exploration, picking, quality tiers, and ambient motion.

### Task 3: The invitation and accessible experience
- [x] Replace `src/main.ts` and `src/style.css` with the low-chrome world interface, contextual chapters, object details, event board, regional stories, dedication, settings, and reading view.
- [x] Keep local memory persistence and error handling. Use textContent for dedication text.
- [x] Use GSAP for a reversible entrance and guided travel, controlled panel reveals, and candle response. Stop ambient animation on request.
- [x] Add keyboard and mobile movement, explicit mode switches, reduced-motion reading entry, WebGL fallback, and context recovery.

### Task 4: Verify and publish
- [x] Run TypeScript, unit tests, and production build.
- [x] Inspect the actual entrance, street, home, procession, garden, and interactions at desktop and mobile sizes; test keyboard, reading view, persistence, and replay.
- [x] Request bounded independent review (unavailable because of an account usage limit); complete direct source and browser review instead.
- [x] Record asset provenance and final controls. Update design documentation.
- [x] Publish the verified build to the existing private Site and synchronize the GitHub source.
