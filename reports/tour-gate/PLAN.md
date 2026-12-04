# Academic Tour baseline

## Entry, launch and completion

- `startAcademicTour` and `beginAcademicTour` start the chooser flow, reset the rally flag and run the arrival film with `afterFilm:'hold'`; the handoff jumps to the Playroom and enables exploration. Reduced motion goes directly to the Playroom (`src/main.ts:2004–2021`). This mode does not traverse the 24-stop roster. Its flow has three stages: rally → theater → video → finale (`src/academic-tour-flow.mjs:16`, `src/academic-tour-flow.mjs:50–65`).
- `syncContextAction` exposes the CD chip in the Playroom; its click handler and the world CD pick both call `openCdModal` (`src/main.ts:867–874`, `src/main.ts:1806–1809`). Insert calls `openAcademicTourDde6`; this calls `openPs5Game` with `startMath=true`, which mounts `mountPs5RacingGame` with `completeAcademic` (`src/main.ts:197–219`, `src/main.ts:304–323`).
- In the mounted Teacher Mode, `bindBridgeDrive` starts or pauses an automatic bridge trace on click. The measurement slider does not complete it. At `raceRoad.tileLength`, the trace marks completion and reveals/focuses `#ps5-continue-academic`; clicking that button calls `completeAcademic` (`src/ps5-racing-game.ts:20–70`, `src/ps5-racing-game.ts:125–126`). The parent records completion, closes the modal and advances on its close event; an incomplete close returns to the Playroom without advancing (`src/main.ts:208–218`, `src/main.ts:286–302`, `src/main.ts:332`).
- The separate `maths-rally.html` entry runs **The Night the Bridge Forgot**. `showQuestion` sends answers to the controller (`src/mathsrally/main.ts:237–247`); `answerQuestion` registers each completed piece and increments the wrong count on an incorrect answer (correct answers reset that count); `beginCrosscheck` requires all six pieces (`src/mathsrally/model.mjs:145–171`). At x=24 in the final lap, the model emits `finish` only if all six pieces are complete (`src/mathsrally/model.mjs:106`). The controller maps `finish` to `victory` (`src/mathsrally/flow.mjs:4–22`). `showVictory` posts `math-bridge-complete` when framed and in tour mode; its buttons are Drive again and Review Task Sheet 2, not Done (`src/mathsrally/main.ts:22–23`, `src/mathsrally/main.ts:252`). The iframe and `#math-bridge-done` described in `docs/qa/game-cd-integration-contract.md:14–17` are not the current chooser path (`src/main.ts:206–219`).
- In the chooser, the theater Continue and close buttons advance to the group video; Escape keeps the theater open. The video Done and close buttons advance to the finale (`src/main.ts:243–276`). Neither requires that a film finish. The Teacher Mode Continue is the only preceding Continue: it is hidden until the trace finishes, does not have a deadline or attempt limit, and the pure academic flow also rejects advance while `rallyDone()` is false (`src/ps5-racing-game.ts:54–69`, `src/ps5-racing-game.ts:126`, `src/academic-tour-flow.mjs:50–55`). If the 3D world is unavailable, chooser entry only announces the reading view and returns (`src/main.ts:2011–2021`).

## The 24 living-world stops (declaration order)

| # | Stop | Source |
|---:|---|---|
| 1 | The threshold | `src/world/journey.mjs:6` |
| 2 | Calle de las Flores | `src/world/journey.mjs:7` |
| 3 | An open home | `src/world/journey.mjs:8` |
| 4 | Villa music salon | `src/world/journey.mjs:9` |
| 5 | West hearth parlor | `src/world/journey.mjs:10` |
| 6 | At the family table | `src/world/journey.mjs:11` |
| 7 | Upstairs, together (Playroom) | `src/world/journey.mjs:12` |
| 8 | West Study & Craft Wing | `src/world/journey.mjs:13` |
| 9 | Bedroom & shared lounge | `src/world/journey.mjs:14` |
| 10 | Celebration courtyard | `src/world/journey.mjs:15` |
| 11 | Plazuela de las Flores | `src/world/journey.mjs:16` |
| 12 | The procession | `src/world/journey.mjs:17` |
| 13 | The marigold crossing | `src/world/journey.mjs:18` |
| 14 | The lantern market | `src/world/journey.mjs:19` |
| 15 | Barrio de los Artesanos | `src/world/journey.mjs:20` |
| 16 | The paper-flower home | `src/world/journey.mjs:21` |
| 17 | The family kitchen | `src/world/journey.mjs:22` |
| 18 | A home being decorated | `src/world/journey.mjs:23` |
| 19 | The family neighborhood | `src/world/journey.mjs:24` |
| 20 | The cemetery of light | `src/world/journey.mjs:25` |
| 21 | Inside the guitarist’s tomb | `src/world/journey.mjs:26` |
| 22 | Tomb 4 & side altars | `src/world/journey.mjs:27` |
| 23 | Among the memories | `src/world/journey.mjs:28` |
| 24 | A final light | `src/world/journey.mjs:29` |

- `autoTour` maps this roster to route distances and dwell times (`src/main.ts:359–367`). `createTourPlayback.update` sorts by distance, holds for the dwell and at most 25 seconds for an open story, and then selects the next target without a button (`src/tour-playback.mjs:2–16`, `src/main.ts:1441–1454`). Separate checkpoint dialogs expose `#checkpoint-continue`, which jumps to the next declared stop or finishes at the garden; checkpoint scheduling is suppressed when autoplay or the guide is active (`src/main.ts:1324–1339`, `src/main.ts:1637`).
- The R35 director used by `tour2.html` has a separate 12-stop roster (`src/tour2/stops.ts:52–129`). `update` waits for proximity and objective completion, then advances after a 1.6-second dwell; the HUD has no Continue action. The preview supplies a separate Next stop button that calls `forceAdvance` (`src/tour2/director.ts:67`, `src/tour2/director.ts:288–316`, `src/tour2/hud.ts:97–108`, `tour2.html:23–27`, `src/tour2/preview.ts:79`). The chooser uses the director only for the arrival film (`src/main.ts:2015–2018`).

## Existing test contract

`tests/academic-tour-flow.test.mjs:77–84` explicitly asserts the CD launches the graded Teacher Mode drive through `openPs5Game(opener,true,{` and that a finished Teacher Mode drive records completion before closing. Replacing that path with the checkpoint rally changes what that test requires. `tests/ps5-race-math.test.mjs:70–93` separately exercises the Teacher Mode trace and completion callback.
