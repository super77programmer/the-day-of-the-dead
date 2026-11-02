# Lantern Quarter Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development for the isolated district and two-stage review. Root integrates navigation, sky, browser verification and publication.

**Goal:** Make the original 3D town substantially larger through an accessible lantern market, a flower-lined bridge, layered distant homes and a richer night sky.

**Architecture:** Retain the existing home, parade and garden. Add an original eastern quarter, with ground-level traversal across a bridge at z=-51.5, and return through a new opening in the garden's east wall. Shared-material static geometry enters existing zone batches; a small culled animated group adds market life. Extend the physical route without changing its speed limiter.

**Tech stack:** Three.js, TypeScript, GSAP, Vite, Node test runner.

## Design decisions

- Expand through connected places rather than scaling existing people or buildings. District x=27..49, z=-64..-36; bridge x=13..28, z=-53..-50, deck at ground level. Canal and original tall layered homes provide depth beyond walkable boundaries.
- Market court at x=34,z=-48 with cloth awnings, ceramics, food stalls, flowers, lanterns and residents. Keep central walking lanes free. Buildings form the perimeter, with roof terraces and warm windows visible above the street.
- Two added journey stops: The marigold crossing and The lantern market. Real English/Spanish 3D lettering, short provisional captions and optional reading checkpoints.
- Coco is a visual reference for warmth, family connection and layered architecture. Use original geometry and characters; no film assets or invented cultural assertions. Reference: https://www.pixar.com/coco and https://thewaltdisneycompany.com/news/pixars-coco-uses-innovative-visual-effects-celebrate-family-tradition/.
- Denser stars in two point-cloud layers, larger staggered fireworks, slow continuous particle motion; no extra dynamic point lights or strobe effects. Ambient-motion off freezes all new motion.

## Task 1 — District module

- [ ] Create `src/world/lantern-quarter.ts`, export `buildLanternQuarter(staticRoot,dynamic,p)` returning update(time,motion,camera). Own only this module. Build bridge, canal, island floor, original perimeter architecture, decor and a small group of market residents. Tag real physical obstructions `userData.solid`; no hidden walls across lanes. All deck/floor tops at y=0.15 or lower. Bridge side rails remain outside z=-52.7..-50.3. Landing clear at x=27..31,z=-53..-50. Central court clear x=31..39,z=-53..-42. No new PointLights. Root handles integration.
- [ ] Spec review the resulting geometry and interface, then quality review actual bounds, culling, motion freeze and shared-geometry handling.

## Task 2 — Route and UI integration

- [ ] Add meaningful tests: district reached beyond x=30, continuous body-height route, valid connected exploration, unchanged bounded scroll velocity. Confirm tests fail before adding route.
- [ ] Integrate module into neighborhood before collider extraction. Split garden east wall to leave z=-53.5..-49.5 open; add an arch oriented along x. Extend guided frames after old plaza through [4.3,-45.5], [10,-48.5], [12,-51.5], [21,-51.5], [29,-51.5], [34,-48], [37,-44], then return along same clear bridge to [9.8,-54]. Expand walk rectangles only over real floors.
- [ ] Add stops/captions/checkpoints and spatial text. Adapt footer to eleven stops with accessible targets, no overflow on 390px. Regenerate font subset. Keep finale and direct navigation working.

## Task 3 — Night sky

- [ ] Test larger deterministic bursts and bounded smooth opacity. Increase to seven staggered bursts with 120 particles each and 6.8m maximum radius. Distribute sky anchors over both quarters. Increase stars to 1800 plus 180 brighter points; retain seeded distribution and explicit disposal.
- [ ] Ensure reduced motion freezes new sky and residents; preserve fixed shader light count.

## Task 4 — Verification and delivery

- [ ] Run `npm.cmd test`, `npm.cmd run check`, `npm.cmd run build`.
- [ ] Browser check desktop/mobile bridge, market, old home, original skull, garden/finale and bounded scroll; inspect route collider diagnostics and console. Fix findings before completion.
- [ ] Update README/DESIGN/assets/verification notes with original scene provenance and actual evidence. Review final source, upload to existing GitHub with expected-head lease, and publish matching source/build to existing private Site. Verify live 3D and leave it visible.
