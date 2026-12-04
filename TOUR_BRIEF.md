# TOUR BRIEF: Path of Remembrance / Day of the Dead (Dec 4 2026, rev 4)
Read this fully before you touch anything. It is the single source of truth for every agent. Owner: Ahmad Ramy. Due Tue Dec 8 2026 8:30 AM. Ahmad sees everything before any merge.

## 1. Goal
The Academic Tour (24 stops) must carry ALL six subjects inside the 3D world, not beside it: Maths, Science (Biology/Chemistry), ICT, Social Studies, French, German. English = group video and presentation (shown at the theater/finale). Ahmad's words: "everything from the subjects is put into the tour itself." Target machine: Ahmad's Windows PC (RTX 5050, Opera), at least 80 fps. Laptop fallback over HDMI. Desktop first.

## 2. Hard rules (all agents)
- No Arabic anywhere (EN, ES, FR, DE only). Student names: ONLY the cast names in section 5b, as character names in dialogue/captions (Ahmad's own instruction, 8:00 PM Dec 4). No photos, no face likeness, no surnames, no other student names, no credits changes.
- No merge to main, no deploy, no publishing, no pushes to any branch but your own. Free tools only. No secrets anywhere.
- Never weaken, delete or skip a test. If a test must change, stop and write why in your REPORT for the advisor.
- Performance budgets do NOT go up. Advisor ruling: cemetery draws 324 -> 195, home geometry 2.56 -> 1.5 MB, total draws 10,707 -> 10,300, textures 195 -> 180 MB. New modules must be lazy-loaded, instanced or procedural, and report their own draw/geometry/texture cost. Skeleton and brochure each must add under 0.3 MB and under 15 draws while visible, and zero cost until opened.
- Fixer owns Playroom geometry/lighting/camera (rulings D2, D6, D7). Do not touch them.
- Reports: VERIFIED, FAILED, UNVERIFIED listed separately, exact test output, no invented percentages, estimates labelled as guesses. Sandboxes have no real browser, so visuals are UNVERIFIED unless you have screenshots.
- Unique role name in every commit message and report. Report to reports/<role>/REPORT.md. First file you push: reports/<role>/ACK.md with 3 lines: what you understood, which files you will touch, what you will NOT touch.

- NO 2D (Ahmad, Dec 4 8:14 PM, standing rule: "I NEVER WANT ANYTHING 2D"): games, exhibits, brochure, skeleton, CD case and viewers must be 3D (three.js or the site's 3D engine), not flat canvases, SVG diagrams or DOM panels, as the primary experience. DOM text for captions, HUD numbers and buttons is fine. A 2D fallback is allowed ONLY as a crash fail-safe, kept hidden, and each one must be listed in your REPORT so Ahmad is asked first. This overrides the earlier advisor suggestion to ship an SVG viewer first.

## 3. Tour behaviour
- Manual stops: at the stops listed below the visitor stops and listens (captions at once), Continue enables when narration ends or after 12 s, whichever first (Space/Enter also). Never auto-advances past a manual stop. Audio failure never blocks.
- Maths gate: the visitor must PLAY the maths game to continue (not a bonus). Reaching the finish unlocks Continue. After 3 failed attempts or 4 minutes: "Watch the solution run" (assisted, one interaction), which also unlocks. Game fails to load: keyboard-accessible text/2D version. Nothing can dead-end.
- Manual stops (Dot's list, Ahmad to confirm): #1 Threshold, #6 Family table, #7 Playroom, #10 Celebration courtyard, #13 Marigold crossing, #20 Cemetery, #24 Final light; Finish Tour button at the opera finale. Subject stops below are manual too.

## 4. Game choice
Main maths game = a 3D Subway-Surfers-style LANE RUNNER with Day of the Dead surroundings (Ahmad 8:12 and 8:16 PM; the 2D runner on arena-api/pathgame is superseded). Spec and level table: R3D_CONTRACT.md on branch arena-api/r3d. Agents: Runner Core (arena-api/r3d-core), Runner Art (arena-api/r3d-art), Runner Tests (arena-api/r3d-tests), Path Game Maker now builds the maths HUD (arena-api/r3d-hud). The 3D car rally "The Night the Bridge Forgot" and Maguey Taxi v2 (codex/maguey-taxi-v2) are bonuses. Epic Game Maker / mobile app plan is dropped by Ahmad. Graded maths work (hand-in, recording, submission) stays Ahmad's.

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


## 5b. Cast: the real team as characters (Ahmad, Dec 4 8:00 PM). Names only, no photos or likeness. Mirrors the real video roles. PROPOSED stops, Ahmad approves.
- Ahmad = the tourist (the player's character).
- Mokhless = tour guide, presents the 3D brochure at #2 Calle de las Flores (Ahmad 8:09 PM: most likely Mokhless; Sara is no longer the alternate). Social Studies is only the brochure.
- Sara = reporter who interviews the tourist in French (#11 Plazuela) and German (#14 Lantern market, short).
- Maya = decor, ofrendas and altars: #6 Family table (ofrenda), #18 Home being decorated, #22 Tomb side altars.
- Omar = biology and chemistry expert at #20 Cemetery: skeleton viewer, joints, collagen, composition, embalming.
- Malek = tour guide of the world of the dead (#21-#23). He narrates the video part there. We cannot build a real world of the dead, so the gameplay is integrated into the video in that segment (a short video clip with a playable moment, no new 3D world).
- Karim = maths game developer who shows the game and how real objects become game objects (#7 or #8, see section 7).
- ICT: NOT in the real video, so the ICT stop has NO cast member (kids and the case only). Do not invent one.
- UNASSIGNED, asked of Ahmad: English persuasion presenter, any other cast members in the real video. Use generic labels until assigned.

## 5c. Advisor recommendations (Dot, ChatGPT chat, ADVISOR ONLY, pending Ahmad's decision; Dot was sent the plan WITHOUT student names)
One memorable interaction per subject, not seven cutscenes. Social Studies: one line + brochure handoff, two readable pages, no camera cinematic or paper-fold animation. Science: exhibit beside the graves, not a skeleton jumping out; 10+ selectable labels, not a mesh per bone; animate only the 3 joint types one at a time; reuse the existing SVG as fallback; ship the labelled SVG viewer first if the 3D skeleton breaks the budget; no extra required stops. French: keep the reporter interview, 8-10 sentences, one optional reply choice, no branching or lip-sync. German: make the Oma and lemon comic the main interaction (keep the printable copy), one short market line optional. ICT: kids invite you to play, the case opens the front/back cover with its rubric items, no new game. Maths: one gate at #7 shared with ICT, #8 optional desk; show equations, domains, the calculation of a and the trace. English: existing group video at the Opera finale, Finish Tour must work if video fails. FPS: 12.5 ms budget at 80 fps; the cemetery is already over budget, so the 15 draws / 0.3 MB limits are ceilings; lazy-load everything; pause the 3D world's rendering and simulation while the runner or video is open; measure in Opera on the RTX 5050. Manual stops: #1, #2, #6, #7, #10, #11, #13, #17, #20, #24 and Finish Tour. Path: default.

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
1. Cast roles still unassigned (see 5b). Ahmad decided that cast names are used; no likeness/photos.
2. Maths stop: #7 Playroom (Dot) or #8 West Study (my proposal)?
3. Manual stop list above.
4. Default vs taller path (Task Sheet 2) still unanswered.

## 8. Order of work
1. ACK. 2. Creative Boy audit. 3. Module interfaces (Builder/Designer). 4. Content. 5. Integration. 6. Tests + report. Merge only on Ahmad's word, Sunday Dec 6 is a freeze-and-decide date, not an automatic merge.
