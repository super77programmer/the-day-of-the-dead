# RC23-01 baseline failures · individual triage

Pinned `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb`, Node 24.22.1. The independent run printed 983 tests, 931 pass, 49 fail and 3 TODO, then exited 137 before the detail recap. Categories are triage, not proof of each root cause. Explicit import errors are from the captured log; behavioral rows still require exact-candidate retesting. No assertion is waived.

| # | Baseline failure | Area | Required follow-up |
|---:|---|---|---|
| 1 | tests/afterlife-district-landmarks.test.mjs | Test/API fixture | District profile is undefined at the test’s map call; reconcile the fixture with current exports. |
| 2 | every walkable step in the World of the Dead has floor drawn beneath it | Geometry | Test physical floor support beneath every walkable step. |
| 3 | tests/afterlife-procession.test.mjs | Test/API fixture | ESCORT_SECONDS import is missing; retest the actual procession clock after updating the fixture. |
| 4 | tests/afterlife-remaster.test.mjs | Test/API fixture | avenueFacades import is missing; trace current layout data before updating the fixture. |
| 5 | both occupied galleries are reached by real stairs, with headroom, landings and matching collision | Geometry | Measure both gallery connections, landing support and headroom. |
| 6 | district life supplies instanced dogs, rooftop alebrije cats, dusk birds, owls, lantern moths, and children | Scene content | Inventory authored species and validate instancing and loading at runtime. |
| 7 | ambient villagers have authored sidewalk and market loops in every exterior district | Navigation | Inspect actual per-district villager trajectories and sidewalk containment. |
| 8 | controls CSS provides high-contrast focus and scaled UI without scaling the renderer | Accessibility | Confirm keyboard rings and scale at desktop and mobile; use rendered evidence before updating source selectors. |
| 9 | tests/crossing-playback-recovery.test.mjs | Test/API fixture | AST fixture calls getText on a missing declaration; bind to current crossing hooks and preserve recovery checks. |
| 10 | tests/escort-clock.test.mjs | Test/API fixture | ESCORT_SECONDS export is missing; keep timing assertions with the current clock interface. |
| 11 | actual transformed house solids leave every measured route body clear and supported | Geometry | Audit blockers and floor support on the actual house route. |
| 12 | tests/gran-mercado.test.mjs | Test/API fixture | granMercado export is missing; determine the market’s current owner and keep the rendering/route tests. |
| 13 | pools and rays arrive with their district wave and settle lit | Lighting | Sample stable pool intensity and actual district transition timing. |
| 14 | round-20 perf guards remain wired in the rally and 3D modes | Performance contract | Check current production Rally and 3D render guards before migrating source patterns. |
| 15 | the dusk light-up comes on in district waves and settles to steady state | Lighting | Compare dusk wave timestamps and settled intensity. |
| 16 | farolitos rise gently forever and freeze without motion | Motion | Check lantern loop and reduced-motion freeze on live scene objects. |
| 17 | all three superstore workshops have walkable second-floor galleries reached via interior stairs | Geometry | Walk real stairs to each of the three workshop galleries. |
| 18 | tests/maths3d-game.test.mjs | Test/API fixture | fitDistance import is missing; reconcile the separate maths-3d path API. |
| 19 | controller only calls methods the state provides | Gameplay | Validate mathsdrive controller methods and state transitions independently from production DDE. |
| 20 | Data / Files lists seven subjects, and every Download or Watch link resolves to a file under public/ | Data / Files | Check subject grouping and every displayed href in built dist. |
| 21 | tests/opera-curtain.test.mjs | Test/API fixture | OPERA_SCORE_TRACK export is missing; retest curtain state and cue timing against the current score API. |
| 22 | the companion and visitor enter through the actual doorway before approaching their seats | Geometry / story | Trace the actual companion route through the door to the seats. |
| 23 | the stage stays readable from the reserved seat in the stalls | Sightline | Render the reserved seat and measure stage occlusion. |
| 24 | every performer on the opera stage moves in world space over one cycle of the score | Performance animation | Sample every performer over the full current cue cycle. |
| 25 | the performance is periodic in world space, so the cycle wraps without a jump | Performance animation | Measure position delta at the score wrap. |
| 26 | the dancers step: their feet leave the deck, come back down, and stay visible doing it | Performance animation | Sample dancer foot placement and air time against the deck. |
| 27 | the dancers stay on the stage they perform on, for the whole cycle | Performance animation | Check dancer footprints remain on the live stage bounds. |
| 28 | Focused World of the Dead Grand Opera, lead guitarist, 5-piece band, and lantern escort stay clean & bounded | Opera / escort | Verify band, escort, runtime and performance bounds independently. |
| 29 | World of the Dead static batching keeps draw objects compact and disables expensive shadow maps | Rendering budget | Measure actual draw submissions and shadow passes after culling. |
| 30 | Rally lifecycle: bfcache-safe disposal, and tab switches never undo a pause the player chose | Gameplay lifecycle | Exercise bfcache and visibility changes with explicit player pause. |
| 31 | the opera house hosts a singer, band and indoor audience beside the outdoor procession court | Scene content | Validate singer, band, audience and outdoor court at the production venue. |
| 32 | every room id loads under qa=1 and sets __qaReady | QA harness / render | Run actual QA routes; rooms 13, 15, 16 and 17 were visibly blank at baseline. |
| 33 | runQA supports cam variants | QA harness | Exercise browser camera variants and diagnose the transpiled DOM mock. |
| 34 | runQA returns info with expected fields | QA harness | Inspect real __qaInfo fields and the test bootstrap error. |
| 35 | runQA attaches canvas to document.body and produces non-blank data URL | QA harness / render | Require attached canvas and nonuniform pixels, and revisit mock setup. |
| 36 | runQA reports meshBreakdown for budget diagnostics | QA harness | Compare real meshBreakdown against expected field types. |
| 37 | the seated elder rests on her chair cushion and on the floor, instead of inside either | Geometry / posing | Measure elder feet, cushion and collision support in the live scene. |
| 38 | tests/scene-budget.test.mjs | Rendering budget / harness | Re-run census in isolated process and inspect exact budget failures. |
| 39 | every literal /project/ and /academics/ asset in src/ exists under public/ | Assets | Resolve missing literal paths against built public assets and intended pending state. |
| 40 | unused bloated assets and orphaned portal modules are absent and all referenced public assets exist | Assets / budget | Inventory orphaned modules and redundant assets separately from missing references. |
| 41 | warmth varies gently and the actual afterlife scene keeps clearance, light counts and reduced-motion behavior | Lighting / geometry | Confirm exposure changes, clearance, actual light counts and reduced motion. |
| 42 | tests/theatre-performance.test.mjs | Test/API fixture | Run the file separately for its load diagnostic, then validate real stage performance. |
| 43 | advanceAfterlifeTour is monotonic and handles invalid elapsed | Tour timing | Test monotonic and invalid elapsed handling through the actual director contract. |
| 44 | walking can climb and descend the actual staircase without teleporting floors | Geometry / camera | Walk the stair route on both directions while collecting eye height. |
| 45 | ARIA, modal isolation, reduced-motion, focus rings and desktop modal framing exist in source | Accessibility | Verify ARIA, focus restoration, modal isolation and desktop fit at runtime. |
| 46 | candle clusters crown the big ofrendas, lit by the district waves and gently flickering | Lighting | Render and sample the big ofrenda candle groups over the dusk cycle. |
| 47 | school and laptop are real presets with a hard draw ceiling | Rendering budget | Check school/laptop preset ceilings and actual frame budget behavior. |
| 48 | every Afterlife destination is standable and reachable, and no walkable area is sealed off | Navigation | Verify standable connected positions and every Afterlife destination. |
| 49 | no drawn prop stands on walkable ground without a collider, floats, or has a NaN transform | Geometry | Check that model bounds are finite and props have support and matching colliders. |
