# Cast report (arena-agent) — real-team cast in the 24-stop tour

Role: arena-agent. Task: Cast. Branch: arena/d0df4b66-the-day-of-the-dead (base b55b265, arena-api/r3d).
Read first: AHMAD_SAID.md + TOUR_BRIEF.md (arena-api/coord), R3D_CONTRACT.md (arena-api/r3d). Binding.
No merge to main, no deploy, no Arabic, everything 3D (this task adds data only, no visuals), free tools only.

## What was done

- New data module `src/world/cast.mjs` (pure data, no DOM, no THREE): `CAST` (7 first names only),
  `TOUR_CAST` (24 entries in journey order: speaker, speakerRole, tourist, original short English line,
  manual flag, continueAfter, gate/finish), `MANUAL_STOP_IDS`, helpers `castForStop`, `isManualStop`,
  `nextStopId`, `firstStopId`, `lastStopId`, `canContinue`, `walkTour`.
- Cast per TOUR_BRIEF 5b: Ahmad = tourist (every stop); Mokhless = guide, brochure at stop 2 (street);
  Sara = reporter at stops 11 (plazuela, French) and 14 (market, German); Maya = decor/ofrendas/altars
  at stops 6 (family), 18 (preparation), 22 (tombs) plus stop 3 (home); Omar = skeleton/chemistry at
  stop 20 (cemetery); Malek = guide of the world of the dead at stops 21 (tomb) and 23 (graves);
  Karim = maths developer at stop 8 (west-study, maths gate); ICT stop 7 (playroom) speaker is the
  generic "Kids" (no cast member); stop 24 (garden) speaker is the generic "Presenter" (unassigned).
  Generic speakers elsewhere: Host, Artisan, Oma (comic character).
- Manual listen-then-Continue flag = TOUR_BRIEF section 5c list exactly:
  #1 threshold, #2 street, #6 family, #7 playroom, #10 celebration, #11 plazuela, #13 crossing,
  #17 kitchen, #20 cemetery, #24 garden. Section 3 list is a subset of this set. Manual stops use
  continueAfter `listen-or-12s` (narration ends or 12 s; audio failure never blocks); stop 8 uses
  `play-or-assist` (maths gate); stop 24 uses `finish-tour` (Finish Tour works even if video fails).
- `src/world/journey.mjs`: imported `TOUR_CAST`/`CAST`/`MANUAL_STOP_IDS` from cast.mjs, re-exported
  them, and attached speaker/speakerRole/tourist/line/manual/continueAfter/gate/finish to each of the
  24 stops. Visual world unchanged: ids, names, progress, start, frames, journeyPose, chapterAt,
  adjacentStop untouched (diff vs arena-api/coord is only the import + wiring block).
- Brought `src/world/walkable-area.mjs`, `memorial-location.mjs`, `home-layout.mjs`,
  `night-locations.mjs` verbatim from arena-api/coord (byte-identical) so journey.mjs imports work
  on this branch. No other files touched. No test weakened or deleted.
- New tests `tests/tour-cast.test.mjs` (node --test): 24 stops + coverage, every stop has speaker/
  role/tourist/line, manual set exact, cast roles, ICT has no cast member, tour never dead-ends
  (chain walk + per-stop canContinue), no Arabic / no surnames, visual world spot-check.
- Performance cost of this task: 0 draw calls, 0 geometry, 0 textures (pure data module, lazy by
  nature). Budgets not raised: cemetery draws 195, home geometry 1.5 MB, total draws 10300,
  textures 180 MB all unchanged.

## VERIFIED

- `node --test tests/tour-cast.test.mjs` passes 8/8 (exact output below).
- Existing `node --test tests/pathmodel.test.mjs tests/runner.test.mjs` passes 30/30 (unchanged).
- Combined `node --test tests/tour-cast.test.mjs tests/pathmodel.test.mjs tests/runner.test.mjs`:
  38 tests, 38 pass, 0 fail.
- Journey imports cleanly in node; `journeyPose(0)` = position [0, 2.65, 7.9], fov 43 (unchanged);
  `chapterAt(0)` = threshold; `adjacentStop(0, 1)` = street.
- No Arabic characters in src/world/cast.mjs, src/world/journey.mjs, tests/tour-cast.test.mjs
  (regex check + test 7). No surnames (Ramy/Rami/Wessam/Hazem/Hani/Tamer/Kadry) in cast/journey.
- Diff of the 4 dependency files vs arena-api/coord: identical. Diff of journey.mjs vs coord:
  only the cast import/re-export and the stop-wiring block.

Exact test output (`node --test tests/tour-cast.test.mjs`):

```
TAP version 13
# Subtest: tour has 24 stops in journey order and cast covers every stop
ok 1 - tour has 24 stops in journey order and cast covers every stop
  ---
  duration_ms: 1.737227
  type: 'test'
  ...
# Subtest: every stop has a speaker, a role, the tourist and a short English line
ok 2 - every stop has a speaker, a role, the tourist and a short English line
  ---
  duration_ms: 0.491689
  type: 'test'
  ...
# Subtest: manual flag matches TOUR_BRIEF section 5c list exactly
ok 3 - manual flag matches TOUR_BRIEF section 5c list exactly
  ---
  duration_ms: 0.401923
  type: 'test'
  ...
# Subtest: cast roles match TOUR_BRIEF section 5b
ok 4 - cast roles match TOUR_BRIEF section 5b
  ---
  duration_ms: 0.168302
  type: 'test'
  ...
# Subtest: ICT stop has no cast member
ok 5 - ICT stop has no cast member
  ---
  duration_ms: 0.150488
  type: 'test'
  ...
# Subtest: tour never dead-ends: every stop can continue and the chain reaches the end
ok 6 - tour never dead-ends: every stop can continue and the chain reaches the end
  ---
  duration_ms: 0.503427
  type: 'test'
  ...
# Subtest: no Arabic and no surnames in cast data or journey wiring
ok 7 - no Arabic and no surnames in cast data or journey wiring
  ---
  duration_ms: 10.785783
  type: 'test'
  ...
# Subtest: visual world is unchanged: stop geometry, frames and pose still work
ok 8 - visual world is unchanged: stop geometry, frames and pose still work
  ---
  duration_ms: 0.734831
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 87.95795
```

## FAILED

- None. No test failed after the final fix (one intermediate failure on a strict float compare for
  garden start, fixed by comparing with tolerance; final run is 8/8 pass above).

## UNVERIFIED

- Visual appearance in a real browser (Opera/Chrome on RTX 5050): no browser in this sandbox, so
  in-world captions/NPC placement are UNVERIFIED. Data wiring is verified headlessly only.
- Whether Ahmad approves the exact manual set (section 5c list used here) and the stop-3/stop-22
  speaker choices (Maya): TOUR_BRIEF marks cast stops as PROPOSED pending Ahmad. This report
  records the choice made; it is not a claim of approval.
- In-game narration audio playback (listen-then-Continue timing, 12 s timeout, Space/Enter):
  data flags verified; runtime audio behaviour belongs to Tour Integrator and is UNVERIFIED here.
