# Brochure stop (tour stop 2, Calle de las Flores), arena-agent

Branch: `arena/8a4031f4-the-day-of-the-dead` (the session's fixed branch; see "Branch" below).
Base: `b55b265` (arena-api/r3d). Commits: `c641fdc` ACK, `0a8d882` brochure code and tests.

## What was built

| File | Purpose |
| --- | --- |
| `src/brochure/data.mjs` | Panel text, timeline, cause-and-effect, narration and sources, copied from the repo's existing verified content |
| `src/brochure/panels.mjs` | Pure layout: panel blocks, word wrap, font fit per panel canvas (no DOM, no THREE) |
| `src/brochure/geometry.mjs` | Pure tri-fold geometry: 3 front panels with folded outer flaps, plus a plain back |
| `src/brochure/brochure3d.mjs` | THREE wrapper: paints the 3 panels into one canvas texture, builds front, back and stand meshes, hidden until arrival, `dispose()` |
| `src/brochure/hook.mjs` | Manual listen-then-Continue state machine, Space/Enter key map, walk-up range check |
| `tests/brochure-data.test.mjs` | Data, layout, Arabic and surname scans, geometry and budget tests (13 tests) |
| `tests/brochure-hook.test.mjs` | Hook tests (13 tests) |
| `tests/brochure-3d.test.mjs` | Loads the real vendored `vendor/three.min.js` (r149) into Node with a stub canvas and builds the prop (1 test) |

Content source: `src/academics/data.mjs` (`brochurePanels`, `timeline`, `causeEffect`, `traditions`, `sources`) and the Social Studies narration in `src/academics/guide-data.mjs`, both on `origin/arena-api/coord`. Sentences were copied verbatim; nothing new was written as fact. The narration speaker was changed from "Sara Kadry" (source) to "Mokhless" (TOUR_BRIEF 5b, Ahmad 8:09 PM). No surname is used.

Interaction as built (pure logic, tested): captions show at once on arrival; Continue enables at narration end or after 12 s, whichever is first; Space/Enter press Continue only when it is enabled; nothing auto-advances; audio failure does not block (the 12 s cap still enables Continue); bad time steps are ignored.

No 2D overlay or DOM panel is used. The panel text is painted into the 3D panel texture. No 2D fallback was added, so none needs approval.

## VERIFIED

1. Test run (exact output, summary block, all five files, from `node --test tests/pathmodel.test.mjs tests/runner.test.mjs tests/brochure-data.test.mjs tests/brochure-hook.test.mjs tests/brochure-3d.test.mjs`):

```
# tests 57
# suites 0
# pass 57
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 792.853679
```
   Per file, all passing: `tests/pathmodel.test.mjs` 18 (unchanged), `tests/runner.test.mjs` 12 (unchanged), `tests/brochure-data.test.mjs` 13, `tests/brochure-hook.test.mjs` 13, `tests/brochure-3d.test.mjs` 1. That is 30 existing (not edited) and 27 new, 57 in total.

2. Real three.js r149 smoke (through `tests/brochure-3d.test.mjs`): `THREE.REVISION` is `149`; the prop has 3 children; `drawCalls` = 3 (budget under 15); `triangles` = 24 (6 front, 6 back, 12 stand box); the texture canvas is 1920x960 = 7,372,800 bytes RGBA (about 7.0 MiB); the group starts with `visible = false` (zero cost until arrival); `dispose()` leaves 0 children.
3. Geometry bytes for the paper: 552 bytes (positions, UVs, indices for front and back). The stand is one box (not counted above). Module source is 24,250 bytes across `src/brochure/*.mjs`. Both are far under the 0.3 MB limit.
4. Panel fit with a 0.5 em (0.56 em bold) character-width stub: cover at 27 px (23 lines), timeline at 25 px (24 lines), causes at 22 px (27 lines), all fit. The test also checks that every word of the data appears in the laid-out lines, so no text is dropped.
5. Arabic scan: no Arabic codepoints in `src/brochure/*`, the brochure tests, or the brochure content object.
6. Surname scan: "Kadry", "Hazem", "Ramy", "Kareem", "Karim" do not appear in the brochure data, code or tests.
7. Timeline: 11 entries in year order; every source key exists in `SOURCES`. Cause-and-effect: 4 causes, 3 blend strands, 4 effects.
8. Hook: all 13 hook tests pass (see the counts above), covering the 12 s cap, narration-first, audio failure, key handling, and no auto-advance after 100 s.

## FAILED

Nothing failed in the final run. An earlier attempt to run `node --test tests/` (a directory) failed on Node v22.22.3 because it treats the directory as a file. That is a command-form issue, not a code failure; the README uses explicit file paths, and I did the same.

## UNVERIFIED

- Visuals: no browser in this sandbox. The panel layout was checked with a character-width stub, not real Georgia metrics. Real text fit, colours, the fold angle and the stand look are not seen. The fit margin is not proven for real canvas measurement.
- Frame rate: not measured. The 80 fps target on Ahmad's RTX 5050 in Opera is unknown.
- Lazy loading: the code is written to be loaded with `await import('./src/brochure/brochure3d.mjs')` on first arrival, but nothing in this branch imports it yet, because there is no tour in this base.
- Draw and triangle counts are from the 3D smoke run only. In the real scene, the lights and any tour-level meshes are not counted.
- Texture memory: 7.37 MB uncompressed on the GPU is computed, not measured in a browser.
- Narration audio: none is generated. The hook is wired to `narrationEnded()` but no audio file or TTS is connected, so in practice the 12 s cap governs. Mokhless's voice audition and the audio file belong to the next step.
- Space/Enter reading: TOUR_BRIEF says "(Space/Enter also)". I read it as "Space and Enter press Continue when it is enabled". The other possible reading (Space/Enter skip the listening wait) is not implemented. Please confirm with Ahmad or the Tour Integrator.

## Gaps and discrepancies (for the advisor and Ahmad)

1. **Stop number.** TOUR_BRIEF puts the brochure at #2 Calle de las Flores. `src/academics/subject-pages.ts` and `src/world-learning-data.mjs` (both on arena-api/coord) put social at `threshold`, the world entrance, and `guide-data.mjs` puts it at slot 7. `src/world/journey.mjs`, which the brief says holds the stop numbers, does not exist on arena-api/coord or main (I checked the file lists). The stop number is taken from the brief and cannot be checked against code.
2. **Presenter.** `guide-data.mjs` gives the social narration to "Sara Kadry" (with a surname). TOUR_BRIEF 5b and Ahmad's 8:09 PM note say Mokhless presents. The data uses Mokhless and drops the surname.
3. **Event date.** The brochure's own ticket text says "Celebration · December 8th & 9th" next to "(traditionally 1–2 Nov)". It is copied as written. Ahmad should confirm the event date.
4. **Brochure content on the 3D panels.** The timeline panel shows year, title and place only. The full timeline sentences are in the data (for captions or a later page) but are not painted. The causes panel shows titles and descriptions as text columns, not an arrow diagram. The rubric asks for a "cause-and-effect diagram"; a 3D arrow diagram is not built yet.
5. **Panel count.** The brief's own description is "2 pages". Ahmad's request is 3 panels, so the cover, timeline and causes are used. The brief's 2-page layout and the repo's tri-fold (cover, guest etiquette, back, sources) differ. The etiquette list and the sources are in the data but not painted on the 3D panels.
6. **Captions and Continue button.** These are DOM text and a button, which the brief allows. They are not built in this task; the tour integrator needs to wire them to `createBrochureStop()`.
7. **Base branch.** This branch is the runner-only base (`b55b265`). There is no tour, no journey, no Playroom and no stop router in it, so the brochure is not placed in any scene yet.
8. **Branch.** The request asked for a new branch. The session is fixed to `arena/8a4031f4-the-day-of-the-dead`, so all commits went there and no new branch was created.
9. **Budget checks.** The draw and geometry numbers are for the brochure only. The cemetery, home geometry, total draws and texture totals are unchanged in this branch, and no budget was raised.
10. **Rule notes.** No photos, no likeness, no Arabic, no 2D screen, no merge, no deploy, no touch to main, no edit to pathmodel.js, game.js, index.html or vendor/three.min.js.
