# Cinematic motion implementation plan

**Goal:** Make scroll-driven GSAP and 3D motion the primary experience, following the user's specified skull-eye entrance.

**Architecture:** Add a deterministic frame module, procedural skull renderer, and GSAP choreography controller. Keep existing content and interactions; expose a small cinematic-progress method on exhibits.

**Stack:** Vite, TypeScript, Three.js, GSAP ScrollTrigger, native browser scrolling.

- [x] Add GSAP and test portal framing in tests/portal.test.mjs before implementing src/portal-frames.mjs.
- [x] Create src/skull.ts: sculptural skull silhouette, open eye sockets, gold/pink icing, physical materials, floating petals, a camera path, and resource lifecycle.
- [x] Create src/motion.ts: reversible portal timeline, skip path, reduced-motion context, headline reveal, desktop gallery track with focus handling, map progression, and interaction feedback.
- [x] Integrate the entrance and controller into src/main.ts, cinematic transforms into src/scenes.ts, and responsive motion styling into src/motion.css.
- [x] Run typecheck, storage and frame tests, production build, browser inspection, and focused review. Fix substantive issues.
- [ ] Update README, synchronize exact source to private hosting and GitHub, deploy, verify the returned version, and hand off the live website.
