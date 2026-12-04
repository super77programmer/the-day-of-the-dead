# TOUR BRIEF: Path of Remembrance / Day of the Dead (Dec 4 2026, rev 1)
Read this fully before you touch anything. It is the single source of truth for every agent. Owner: Ahmad Ramy. Due Tue Dec 8 2026 8:30 AM. Ahmad sees everything before any merge.

## 1. Goal
The Academic Tour (24 stops) must carry ALL six subjects inside the 3D world, not beside it: Maths, Science (Biology/Chemistry), ICT, Social Studies, French, German. English = group video and presentation (shown at the theater/finale). Ahmad's words: "everything from the subjects is put into the tour itself." Target machine: Ahmad's Windows PC (RTX 5050, Opera), at least 80 fps. Laptop fallback over HDMI. Desktop first.

## 2. Hard rules (all agents)
- No Arabic anywhere (EN, ES, FR, DE only). No student names in new content until Ahmad approves (see section 7, Karim).
- No merge to main, no deploy, no publishing, no pushes to any branch but your own. Free tools only. No secrets anywhere.
- Never weaken, delete or skip a test. If a test must change, stop and write why in your REPORT for the advisor.
- Performance budgets do NOT go up. Advisor ruling: cemetery draws 324 -> 195, home geometry 2.56 -> 1.5 MB, total draws 10,707 -> 10,300, textures 195 -> 180 MB. New modules must be lazy-loaded, instanced or procedural, and report their own draw/geometry/texture cost. Skeleton and brochure each must add under 0.3 MB and under 15 draws while visible, and zero cost until opened.
- Fixer owns Playroom geometry/lighting/camera (rulings D2, D6, D7). Do not touch them.
- Reports: VERIFIED, FAILED, UNVERIFIED listed separately, exact test output, no invented percentages, estimates labelled as guesses. Sandboxes have no real browser, so visuals are UNVERIFIED unless you have screenshots.
- Unique role name in every commit message and report. Report to reports/<role>/REPORT.md. First file you push: reports/<role>/ACK.md with 3 lines: what you understood, which files you will touch, what you will NOT touch.

## 3. Tour behaviour
- Manual stops: at the stops listed below the visitor stops and listens (captions at once), Continue enables when narration ends or after 12 s, whichever first (Space/Enter also). Never auto-advances past a manual stop. Audio failure never blocks.
- Maths gate: the visitor must PLAY the maths game to continue (not a bonus). Reaching the finish unlocks Continue. After 3 failed attempts or 4 minutes: "Watch the solution run" (assisted, one interaction), which also unlocks. Game fails to load: keyboard-accessible text/2D version. Nothing can dead-end.
- Manual stops (Dot's list, Ahmad to confirm): #1 Threshold, #6 Family table, #7 Playroom, #10 Celebration courtyard, #13 Marigold crossing, #20 Cemetery, #24 Final light; Finish Tour button at the opera finale. Subject stops below are manual too.

## 4. Game choice
Main maths game = the Subway-Surfers-style runner (Path Game Maker, branch arena-api/pathgame). The 3D car rally "The Night the Bridge Forgot" and Maguey Taxi v2 (codex/maguey-taxi-v2) are bonuses. Epic Game Maker / mobile app plan is dropped by Ahmad. Graded maths work (hand-in, recording, submission) stays Ahmad's.

## 5. Subject plan (PROPOSAL, not yet approved by Ahmad). Stop numbers are from src/world/journey.mjs.
Existing content to REUSE, do not rewrite from scratch: src/academics/data.mjs, guide-data.mjs, subject-pages.ts, skeleton-svg.mjs, panels.ts, print-page.ts, world-study-ui.ts, npc-conversations.mjs, world-learning-data.mjs. Placement of each in the 24 stops is UNVERIFIED until Creative Boy's audit.
| Subject | Required piece (rubric) | Proposed stop | Format in tour | Owner |
|---|---|---|---|---|
| Social Studies | Brochure with timeline + cause-and-effect diagram | #2 Calle de las Flores | A local stops us, invites us to the festival, cutscene: brochure opens as a 3D folded prop, 2 pages: timeline, cause-and-effect | Creative Boy (text), World Builder (3D prop), Designer (viewer) |
| Science | 10+ labelled skeleton parts, 3 joint types with movement, embalming steps/materials | #20 Cemetery, #21 Inside the tomb | 3D skeleton at the graves. Press it: pops into a viewer, every bone selectable (name, general info), tabs: bones, joints (hinge, ball-and-socket, pivot, with movement), collagen and bone composition, newborn vs adult. Embalming steps panel with materials at #22 side altars | Creative Boy, World Builder, Designer |
| French | Interview dialogue 8-10 sentences, B1.1: greeting + origin, reason for trip, impressions, farewell | #11 Plazuela de las Flores | We are tourists, a reporter interviews us in French, choose-your-reply, subtitles, script on screen | Creative Boy |
| German | Comic "Eine Zitrone fuer Oma" (separate hard/soft copy) plus optional dialogue | #14 Lantern market (dialogue), #17 Family kitchen (comic panels, Oma and the lemon) | Stall keeper/reporter speaks German with us, panels shown as a comic wall | Creative Boy, Designer |
| ICT | CD cover front/back, 10 items (dimensions, colour wheel, 3+ pictures, title, summary, sponsors, barcode, logo, copyright) | #7 Playroom | Kids play a video game with us; the game case on the shelf opens to the cover front/back viewer with the 10 items | Designer (viewer), Creative Boy |
| Maths | 6 functions (3 lines + 3 parabolas) with equations, domains, value of a, path traced | #8 West Study & Craft Wing (OPEN QUESTION, Dot said #7) | A game developer shows the game on his desk and how real-life objects (cart, marigolds, banners) become game objects; then we play the runner. Gate rule above | Tour Integrator (gate), Path Game Maker (runner), Creative Boy (dialogue) |
| English | Video, 4 persuasion techniques, presentation | Theater/finale | Group video plays at the end; not rebuilt | none |
Extra ideas (optional, only after the above works): ICT, show a layered-file reveal of the cover. Science, a candle-wax/glass chemistry mini panel. Social Studies, clickable timeline strip. Maths, "your path" overlay that draws the six curves on the world map at the end.

## 6. Agents, branches, owners
- Creative Boy (arena-api/creative-boy): all text/dialogue/captions EN/FR/DE/ES, subject audit table (reports/creative-boy/AUDIT.md: for every piece above, file:line where it exists today or MISSING).
- World Builder (arena-api/builder): new lazy 3D modules: brochure prop, skeleton. Follows budgets.
- Creative Build Designer (arena-api/designer): pop-up viewers (skeleton, brochure, CD cover), keyboard + narrow screen.
- Tour Integrator (arena-api/tour-gate): manual stops and gate wiring. Waits for the above modules via small interfaces; no Playroom edits.
- Path Game Maker (arena-api/pathgame): runner only.
- Fixer (arena-api/fix1) owns Playroom and production fixes. Tester (arena-api/lane-e): checks only, no source edits. World Polisher (arena-api/polisher): dusk/cart polish only.
- Taxi Driver: parked.
Each agent works in its own worktree and branch only.

## 7. Open decisions (do not assume)
1. Karim Hazem (classmate) as the maths developer: needs his OK for name and likeness. Until then the character is a generic "game developer" with no name or face likeness.
2. Maths stop: #7 Playroom (Dot) or #8 West Study (my proposal)?
3. Manual stop list above.
4. Default vs taller path (Task Sheet 2) still unanswered.

## 8. Order of work
1. ACK. 2. Creative Boy audit. 3. Module interfaces (Builder/Designer). 4. Content. 5. Integration. 6. Tests + report. Merge only on Ahmad's word, Sunday Dec 6 is a freeze-and-decide date, not an automatic merge.
