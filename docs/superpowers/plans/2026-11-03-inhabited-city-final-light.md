# Inhabited city and a final light

> Use subagent-driven-development for the independent living homes and street-life module, then spec and quality review. Root owns city surroundings, route, candle location, integration and browser audit.

**Goal:** Make remembrance a forward final activity, complete the visible city around the route, and add three enterable homes with distinct preparation scenes.

**Architecture:** Preserve original home/stair route through .9, plus market and bridge. Replace three solid avenue homes with finished, open ground-floor interiors. New home visits happen before the family square/cemetery. After the graves, the camera continues a short distance to a new outdoor remembrance altar, rather than returning across the market. A shared memorial location drives the candle, hotspot, lantern launch, finale and lettering. Surrounding ground and original city blocks fill views beyond the playable corridors; canal water remains uncovered.

## Task 1 — Living homes and preparations

- New `src/world/living-homes.ts`, plus minimal integration in `city-of-remembrance.ts` (implementer owns these two files). Remove only the three old solid house calls centered x29.35,z=-28.1/-21.4/-13.9. Build floor x23..29.6, side/back walls, finished ceiling, open doorway at x29.35,z center ±1.0. Three supported room envelopes x23.3..30.4,z center ±2.3. Ground top.04. Existing original street is far west; do not collide with other avenue houses at z-6.9.
- Each home is complete at ground level: paper flowers/papel picado workshop, bread/family kitchen, and portrait/garland preparation. Include roof/exterior trim, windows, furniture, ceramics/textiles and visible human activity. Clear visitor lane x26.8..31,z=center ±.35; final viewpoint x27,z=center looks at24.2,y1.4,z=center. Keep work tables/people to the side or against the back, never in the visitor.
- Use the compact everyday resident rig via a callback from city-of-remembrance; add two inhabitants per home plus at least six visible street preparations (garlands/ladder, flower cart, family decorating). Stationary or constrained movement; culled by distance; freeze motion-off. No new PointLights, no fake closed facade over an enterable room. Open doors may stay open. All real physical obstructions solid.
- Return updates through existing city.update. Root adds bounds, stops and spatial lettering. Verify full-body clearance and TypeScript, independent spec/quality review.

## Task 2 — Continuous city surroundings

- Create `src/world/city-envelope.ts`: supported ground extending beyond every playable edge, excluding the existing canal rectangle x14.5..27,z-68.5..-35 so water is not hidden. Ground top below existing floors. A small culvert and retaining banks finish canal ends.
- Fill nearby empty back-lot views (x10..22,z-32..-2) with rear buildings, enclosed courtyards and trees. Add lightweight perimeter blocks around the old street, plaza, canal, new city and cemetery; massing with warm windows, roof terraces and grounded foundations. Preserve existing route, home floors, bridge, tree/sky views and navigation limits. Distant buildings remain background rather than promising false entrances. Merge/instance through existing static batching, no dynamic lights.

## Task 3 — Forward ending and home visits

- Shared `memorial-location.mjs`: outdoor final altar/candle at[56,1.0,-5], launch[56,1.65,-5], final camera[54.5,1.75,-8.1]. Update actual altar, dynamic candle, light, hotspot, standard lantern and finale coordinates; final sky typography relative to new launch. Lantern path stays outside pavilion roof and trees. Old garden remains scenery, with market wayfinding and no remembrance hotspot.
- After market connector, visit rooms from avenue x31 at each center, enter west to x27 then exit the same clear doorway. Add three distinct guided stops/actions and optional Explore. Continue to existing family square/cemetery/graves. Remove the long p>.971 reverse route; travel from grave[58,-11] via[56,-10.5] to final camera. Last stop remains garden id for compatibility, renamed A final light.
- Tests first for final candle beside cemetery, no return through market, all home stops, connected room bounds and lantern shared origin. Update obsolete area test to retain the previous +92% baseline as a lower bound since new home rooms add usable area. Preserve bounded travel and single camera ownership.

## Task 4 — Browser audit and publication

- Read-only review actual full route collider/floor support, home doorway clearance, final lantern ascent and scene integrity. Test TypeScript, Node suite and production build.
- Use user's in-app browser to inspect entrance, old home/stairs, plaza, bridge, market, each new home, family street, cemetery, graves, final candle and ending. Turn/look around from representative places for voids, unfinished backs/roofs, clipping and missing floor. Inspect desktop/phone layouts and retained-world blur; fix actual findings, record limits rather than claiming perfection.
- Update provenance/design/verification, sync GitHub and matching source/build to existing Site preserving current audience. Check live result and leave 3D open with screenshot proof.
