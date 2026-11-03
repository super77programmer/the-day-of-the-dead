# City of Remembrance Implementation Plan

> Use subagent-driven-development for the independent new district module, then independent spec and quality review. Root owns integration, route, pacing and browser playtest.

**Goal:** Add at least 92% to the previous ground exploration footprint, increase everyday life and a decorated cemetery, and make travel modestly faster.

**Architecture:** Original district extends north of the lantern quarter. New floor x27..66,z-37.5..-2.8 supports exploration rectangle x27.5..65.5,z-37..-3.3. Baseline union of ground walking rectangles is 1387.815 square meters. The new nonoverlapping rectangle adds 1280.6 square meters, 92.27%; this measures supported exploration bounds before furniture/building collision exclusions. A narrow connected lane at x29.2..30.8,z-40..-33 joins the existing market without crossing its northern houses. Original scenes remain at their current coordinates.

## Task 1: City and cemetery module

- Create `src/world/city-of-remembrance.ts`, export `buildCityOfRemembrance(staticRoot,dynamic,p)` returning update(time,motion,camera), using existing shared materials/objects. No additional PointLights. Cull articulated people by distance and freeze with motion off. Original geometry, no film assets.
- Build floor, family avenue and small neighborhood square west of x43; cemetery east of x44. Perimeter homes, open porches, flower sellers, benches, bicycles, warm windows and rooftop layers establish a city rather than an empty field. Children play a small courtyard game with adults nearby. Cemetery has varied decorated graves with marigold borders, candles, portraits/ceramics, gates, mature trees, seated/standing family groups and a small open memorial pavilion. Graves are fictional; no real names or invented historical testimony.
- Maintain this clear body-radius .3 guided lane: [30,-40]→[30,-34]→[34,-30]→[36,-24]→[39,-21]→[44,-21]→[49,-21]→[54,-21]→[54,-15]→[58,-11]→[54,-15]→[54,-21]→[45,-21]→[39,-21]→[36,-28]→[30,-34]→[30,-40]. All poses y1.75, floors at0..0.1. Cemetery gate x44,z-21 faces west/east with >=4m clear opening. Keep front walls/props away from lane, mark all physical obstructions solid. Fill edges intentionally while preserving open sightlines and walk clearance.

## Task 2: Root integration and pacing

- Test failing requirements for new cemetery/city stops, measured area ratio, connected exploration and faster bounded pacing.
- Add supported rectangle and connector to a new `walkable-area.mjs` export with rectangle union measurement; preserve old bounds. Make new district labels/captions and sources. Grave explanation uses INAH/INPI and acknowledges variation, fictional scene.
- Keep existing rail through p.9; compress former p.9..972 to .9..925, then author the expanded visit and return through .925..1. Preserve old home/stair fractions and eye sequence. Ensure 10k route samples remain finite/continuous and actual-height collider sweep passes.
- Set travel cap2m/s, acceleration2.5m/s², guided tween1.6m/s (formerly1.25), wheel intent +20% with pending travel<=2.2m. Keep GSAP single owner and direction cancellation. Update tests for explicit new bounds and measured response.
- Integrate district before collider extraction and assign new static batches by zone. Add real bilingual 3D chapter text; regenerate font. Footer should handle additional stops through accessible compact/scrolling controls and full Journey menu.

## Task 3: Review, playtest and delivery

- Independent spec review checks actual geometry clearance, real supported floors and area claim. Quality review checks performance, scene ownership, motion-off and UI routing.
- Run TypeScript, all Node tests and production build. Browser playtest desktop/mobile: skull→old home→market→family avenue→gate→graves→return→ending, with scroll, explore, reading, checkpoint blur. Look for blank areas, dead views, occluded text, clipping or absent life; fix observed problems and record findings.
- Update README/DESIGN/provenance and verification notes with actual measurements and test evidence. Push same source to existing GitHub and publish matching build to existing Site while preserving its current audience. Verify live 3D and save screenshot proof.
