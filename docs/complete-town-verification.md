# Connected town release — November 3–4, 2026

## Scope

The release replaces isolated perimeter/terrace scenery with connected low-rise blocks, roads, footpaths, planted courts, 116 supported context houses and a church. A landform horizon and dusk sky surround the route. The canal remains open water below real banks. Closed background homes are scenery; advertised visitor interiors are furnished and connected to supported walking ground.

The first home is rebuilt as one domestic building, with a lower altar room, dining room/gallery, an enclosed furnished lower storey, finished stairs and the upstairs game room. All seven indoor relatives/children wear ordinary clothes. A complete editorial reading guide, optional resident guide, three more English recordings, original sampled violin music and ten instanced walking neighbors join the existing activities.

## Fresh automated checks

- `npm run check`: passed, TypeScript with no emit.
- `npm test`: 67 passed, zero failed/skipped. This includes real house geometry/support, held objects and seated contact, guide consent/dwell/cancellation, narration ownership, sound loading/disable/dispose races, proximity/ducking, grounded walkers, route/scroll/reversal, stairs and local memory.
- `npm run build`: passed. Main UI 225.07 kB / 84.14 kB gzip; lazy Three.js runtime 772.03 kB / 227.33 kB gzip. The existing Vite warning for a chunk above 500 kB remains; postprocessing stays separately lazy-loaded.
- The first home contains 3,089 source static meshes / 115,966 triangles before batching, 385 actual solid bounds and its two existing indoor lights. Household feet, pelvis, utensils, controllers and paper contact are tested through multiple animation times.
- Ten additional ordinary walkers use six instanced draws, 280 body/face instances and 25,000 triangles. Their continuous turn/stride and exact motion-off freeze are tested. Their paths lie outside supported visitor ground.

## Dense scene-derived geometry audit

The audit bundles the current scene with DOM/canvas test stubs and captures actual transformed source geometry before production batching. Temporary audit runners remain in the ignored local `.tmp/` directory.

- 40,001 guided body positions at a 0.24 m radius: zero intersections.
- 200,005 route center/cardinal floor-support samples: zero unsupported points. Maximum floor difference 0.1833 m occurs on the actual stair treads.
- 101,047 walkable-room floor samples: zero unsupported points.
- 9,045 widened-home doorway/corridor samples: zero hits.
- 116 town houses / 116 foundations: no unsupported foundation gaps.
- New house self-overlap, new/existing house overlap, road/house intersection and tree/lamp conflicts: zero in the current authored layout.
- Resident-guide candidates use transformed solids, supported walking height, line of sight and clearance from the measured rail. Sixteen stops have a safe visible placement; the guide hides at the bridge and preparation-room stops. No sampled rail intersection from the guide.
- Canal ray probes meet water at y = −0.83 before land. Perimeter foundation and water tests caught real initial defects, corrected before publication.
- The opening skull hides city material merges and instances. Far context geometry is culled in closed visitor interiors. Conservative cached cell occlusion uses only fixed opaque original house walls; distant cells need all upper probes hidden before culling.

The current full scene uses the same six point lights. Frustum/spatial/interior culling, material reuse, batching, cached shadows and paused-page rendering remain active.

## Browser inspection

The local production source was inspected in the user's in-app browser, at the default desktop viewport and 390 × 844 phone layout. Temporary viewport overrides were reset.

- Cold entrance: isolated decorated skull; no leaked city instances. Guided entry enabled both explicit opt-ins, lazy music playback reached its playing state and the arrival recording completed without console errors.
- House: inspected the new entrance ceiling/roof/flags and offering, ordinary-clothed family supper, upstairs children/game/controllers/sofa/footrest, visible books and gallery looking down toward the family table. Inspection caught an opaque bookshelf back hiding the books; it was replaced with a thin back before final checks.
- Courtyard: diners, live violin/guitar geometry, connected passage to the square; the old branded speaker is absent. Music enabled successfully beside the players.
- Town: inspected the community square, bridge/canal and a turned outward view of ground-supported streets/houses, sky and hills. Cemetery framing includes neighboring homes and street life rather than an exposed plane edge.
- Ending: ran the lantern ascent to the retained Spanish thanks, continuous rolling-hill horizon and working closing controls, with no errors/warnings captured in that flow.
- Read: checked complete educational content, direct 3D home link and correct return, desktop offering tabs, mobile expandable chapter index and Cut paper tab. Phone text/controls fit without horizontal page overflow (390 px viewport, 380 px scroll width including scrollbar).
- Mobile 3D: entered the rebuilt altar room from Read, opened the guide, verified recorded narration state, English/Spanish transcript controls and unobstructed header/footer controls. Offering details opened/closed correctly. No console errors/warnings in the checked flow.
- Written-only guide arrivals show the bilingual text without a misleading Play control. Navigation and close retain the original scene position.

Observed desktop snapshots included about 57 FPS at the bridge (589 draws / 525k triangles), 60 FPS in the square (467 draws / 777k triangles), and 64 FPS at the cemetery (274 draws / 310k triangles). These are this browser/machine's observations, not cross-device guarantees. Construction/first-ready observations were approximately 3.2 / 4.5 seconds in the checked local session.

## Audio and cultural limits

The user approved finishing with the nine completed recordings when HeyGen quota was exhausted. Other arrival stories remain written English/Spanish. There is no robotic device-speech fallback. Provider and measured MP3 records are retained in `docs/narration/`.

The original waltz uses three CC0 acoustic violin samples; the original score and license are distributed with source. It does not use a Godfather or Coco melody or recording. Sound lifecycle/mixing has unit coverage and actual browser playback checks. Full subjective listening, pronunciation review, physical phone hardware, forced GPU context loss and OS-level reduced-motion emulation were unavailable in the automation surface and are not claimed.

The town and people remain stylized, imagined geometry. Primary-source explanations distinguish community variation and fictional scenes. The website lantern is not presented as an established Día de Muertos ritual. Supplied Catrina art retains its documented unknown original creator/license.
