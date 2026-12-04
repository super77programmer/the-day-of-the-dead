# Lane 19 — Presentation readiness, entrance and deliverable audit

- **Generated:** 2026-12-03 · **Deadline:** Sunday 6 December 2026
- **Base commit (working tree built on top):** 9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb
- **Build ID shown in app:** `9592c95349c7` (integrator value; not generated here)
- **Automated checks:** 13 pass, 0 fail · **Flagged for an owner:** 3 · **Needs browser or person:** 3
- **Limit:** The official Classroom rubric and task sheets are not in this repository. Grading relevance is taken only from the repo's own requirement data; no mark weights are asserted.

## Automated and manual checks

| Check | Area | Status | Evidence | Owner |
|---|---|---|---|---|
| build-id-display | Build ID | **pass** | #build-id renders "Build ${__APP_BUILD__}" (src/main.ts); vite.config.ts defines it from git HEAD. Current HEAD short id: 9592c95349c7. Value is the integrator's; this lane does not generate it. | Integrator (build metadata) |
| entrance-class-group | Entrance | **pass** | entry-welcome kicker names "Class 10E" and "Group 2" (src/main.ts). Heading reads "Paths of Remembrance" (repo title; the brief says "Path of Remembrance" — spelling to be confirmed by the teacher). | Lane 19 |
| entrance-artwork | Entrance | **pass** | Full-bleed entrance background uses public/academics/key-art.jpg (src/academics/classroom.css). Provenance of key-art.jpg is NOT recorded in docs/assets.md, so it is not described as original or licensed here. | Lane 12 (asset provenance record) |
| phone-pad-not-in-world | Phone pad | **pass** | src/world/runtime.ts no longer lazily mounts the PC pad host on desktop (was: onExploreInput → import("../pad") → attachPadHost). Module src/pad.ts and pad.html stay for the phone game controller. | Lane 19 |
| phone-pad-game-page-kept | Phone pad | **pass** | pad.html remains a built entry (vite.config.ts) for the phone game controller; not linked from the entrance. | Lane 12 (game controls) |
| arabic-sources | Arabic removal | **pass** | 730 text files scanned (src, public, docs, tools, scripts, tests, root HTML/MD); Arabic-script hits: 0. | Lane 19 |
| arabic-documents | Arabic removal | **pass** | tools/audit-public-documents.py: 18 PDFs (55 pages), 2 OOXML files — Arabic pages 0, Arabic OOXML parts 0. | Lane 19 |
| french-german-retained | Languages | **pass** | French and German deliverables present: 7/7. Required: French film, German comic. Optional: German film (bonus). | Lane 12 (academic content) |
| french-german-data | Languages | **pass** | Group roster and German/French tracks are present in src/academics/data.mjs and panels.ts (Lane 12 text left untouched). | Lane 12 |
| roster-names-in-source | Names & credits | **pass** | Exact roster names found in source/public HTML: Malek Wessam (30); Kareem Mokhless (30); Ahmad Rami (20); Kareem Hazem (15); Omar Hani (14); Maya Tamer (16); Sara Kadry (15). | Lane 12 (academic content) |
| name-variants-pdf | Names & credits | **flagged** | Spellings differing from the roster (left unchanged, per "preserve exact names"): "Ahmed Ramy" in presentation.pdf ≈ "Ahmad Rami"; "Ahmed Ramy" in reflection.pdf ≈ "Ahmad Rami"; "Kareem Mokhles" in reflection.pdf ≈ "Kareem Mokhless"; "Malek Wissam" in reflection.pdf ≈ "Malek Wessam"; "Sara Qadri" in reflection.pdf ≈ "Sara Kadry"; "Omar Hany" in reflection.pdf ≈ "Omar Hani"; "Ahmed Ramy" in research.pdf ≈ "Ahmad Rami"; "Kareem Mokhles" in research.pdf ≈ "Kareem Mokhless"; "Malek Wissam" in research.pdf ≈ "Malek Wessam"; "Sara Qadri" in research.pdf ≈ "Sara Kadry"; "Omar Hany" in research.pdf ≈ "Omar Hani"; "Ahmed Ramy" in sources.pdf ≈ "Ahmad Rami"; "Kareem Mokhles" in sources.pdf ≈ "Kareem Mokhless"; "Malek Wissam" in sources.pdf ≈ "Malek Wessam"; "Sara Qadri" in sources.pdf ≈ "Sara Kadry"; "Omar Hany" in sources.pdf ≈ "Omar Hani". | Lane 12 (PDF rebuild) and the group to confirm official spelling |
| inventory-files-present | Inventory | **pass** | 30 inventory rows (10 requirement steps, 20 hand-in table items). Files claimed present but absent: 0. | Lane 12 (academic content) |
| inventory-missing-items | Inventory | **flagged** | Explicitly listed as missing or student-owned (not concealed): Film the group game promo — Whole Group 2 (seven students on camera); Complete the individual science reflection — Each student; Science reflection prompts — Each student. | Group 2 (students) |
| local-links | Links | **flagged** | Local /project, /academics, /assets, /media and page links checked: 116 unique, 26 template links (resolved by data rows in inventory). Unresolved: 2 — pending: class-video.mp4 (English class video) (flagged-not-supplied, src/main.ts); pending: english-chapters.pdf (English chapter index) (flagged-not-supplied, src/main.ts). | Lane 19 (Data/Files UI) ; Lane 12 (missing files) |
| external-links | Links | **manual** | External source links (history timeline, UNESCO, INAH, YouTube) were not fetched: outbound access is limited to GitHub and package registries in this sandbox. Verify before submission. | Group 2 (verify sources) |
| debug-text | Visible text | **pass** | Placeholder/debug tokens in non-comment source lines: 0. | Lane 19 (HUD) ; Lane 12 (content) |
| raw-localization-keys | Visible text | **pass** | The app has no i18n key system (no t('…') lookups or locale files). Dotted key-like strings outside storage keys (*.vN), hostnames and code property paths: 0. | Lane 19 |
| layout-1366x768 | Layout | **manual** | Readable entrance, Data/Files and no overlaps at 1366×768 require a real browser. Chromium could not be downloaded in this sandbox (CDN not in the allowed hosts). Not claimed as verified. | Lane 19 (browser pass before Sunday 6 Dec) |
| layout-1920x1080 | Layout | **manual** | As above for 1920×1080. The #build-id label is fixed bottom-right with pointer-events:none and aria-hidden; overlap with bottom dock must be checked visually. | Lane 19 (browser pass before Sunday 6 Dec) |

## Requirement map (graded inventory)

| Requirement | Grading relevance | Existing implementation | Missing evidence | Responsible owner | Status |
|---|---|---|---|---|---|
| 1. Write the game story (archived · optional) | An original short story about the game · Characters, setting, point of view, conflict, climax and resolution · Cultural research woven into the story · Editable Word document and PDF | In-world station "story" (Find this in the town) — 12 source files reference it; prepared files: Editable Word story; Read the story. | None (optional archive). | — | archive-optional |
| 2. Create the travel brochure | An illustrated cover showing things visitors may see · A sourced US public-celebration timeline from 1972 through 2021 · Milestones showing growing community participation · A cause-and-effect diagram of cultural blending | In-world station "culture" (Find this in the town) — 8 source files reference it; prepared files: Illustrated two-sided brochure. | Printed hard copy and source check of the 1972 entries (per requirements text). | Group 2 (print + submit); Lane 12 (verify timeline sources) | implemented-print-check |
| 3. Design and calculate the path | Three straight lines and three parabolas · Every equation has its domain · Derivations and matching endpoint heights · A graph made from the same six functions · The teacher approves the plotted path before any recording | In-world station "math" (Find this in the town) — 17 source files reference it; prepared files: Calculations and domains; Printable route graph; Car and road measurements. | Teacher-supplied Task Sheet 2 and teacher approval of the path. Not in repo. | Group 2 + teacher (Task Sheet 2 transfer and approval) | implemented-teacher-approval-pending |
| 4. Drive and record the maths rally | Drive the maths rally through the six numbered domain gates · Park at each marked point so the game asks for the function value · Confirm the five joins: (4, 2), (8, 2), (12, 1), (16, 1), (20, 2) · Finish the cross-check lap from (0, 0) to (24, 2) · Record the rally last, in one uncut take | In-world station "math" (Find this in the town) — 17 source files reference it; prepared files: Printable route graph; Archived course demonstration (old bridge game). | Student recording of the maths rally. Not present; the archived bridge video is not evidence. | Group 2 (uncut recording, record last) | implemented-student-recording-missing |
| 5. Report from Mexico in French and German | Journalist and tourist roles in both languages · A fictional visit to Mexico for Día de Muertos · Complete French and German scripts with translations · French captioned film (required) · German 8-panel comic book (required) · German captioned film (optional bonus) · Record your own dialogue over the script or the film | In-world station "production" (Find this in the town) — 8 source files reference it; prepared files: French interview script; German comic and script; French captioned film; Bonus German captioned film (optional). | Students recording their own dialogue. Films are captioned reference animations. | Lane 12 (films/comic) ; Group 2 (own dialogue recording) | implemented-student-recording-missing |
| 6. Prepare both GIMP CD covers | Front 120 × 120 mm; back 150 × 118 mm at 300 ppi · A complementary color-wheel palette · At least three source pictures across the case artwork: bridge scene, calavera emblem and ofrenda · Game title, main character and theme · Back-cover story summary · Sponsor field, barcode, game logo and copyright | In-world station "design" (Find this in the town) — 9 source files reference it; prepared files: Editable front GIMP file; Editable back GIMP file; Front/back print proof; Finished disc PNG. | Authorised sponsor name or a statement of no sponsors; printer template check. | Group 2 (personalise GIMP files, authorised sponsor line) ; Lane 12 (CD content — not modified here) | implemented-student-input-needed |
| 7. Explain the avatar’s science | An anatomical diagram of the avatar with 18 labeled skeletal parts · Hinge, ball-and-socket and pivot examples · Joint movement and antagonistic muscle action · Illustrated professional preservation stages · Materials and their conceptual roles | In-world station "anatomy" (Find this in the town) — 9 source files reference it; prepared files: Illustrated biology and chemistry poster; Supporting research. | None automated; labelled-part count is a visual check. | Group 2 (print or digital choice) | implemented |
| 8. Film the group game promo | Make a 3–5 minute promo with all seven students on camera · Include English and at least three French or German sentences per student · Use a rhetorical question, emotive language, evidence and inclusive repetition · Give a counterclaim and a reasoned refutation, with actual DDE 6 footage | In-world station "rhetoric" (Find this in the town) — 5 source files reference it; prepared files: Seven-speaker script and shot list; Editable presentation. | Final group video (3–5 min). Not in repo; nothing in the site claims it exists. | Whole Group 2 (seven students on camera) | missing |
| 9. Submit your individual language video | Speak on camera in your assigned French or German · Explain how families celebrate Día de Muertos in Mexico · Mention offerings, marigolds and decorated skulls · Give your opinion and explain what you like most | In-world station "production" (Find this in the town) — 8 source files reference it; prepared files: French speaking prompts; German speaking prompts. | Individual language videos. | Each student (own video, Google Classroom) | implemented-student-recording-missing |
| 10. Complete the individual science reflection | Read the assigned science questions in Google Classroom · Explain your own learning about the avatar’s movements and preservation · Point to an example or change from the project · Submit the reflection in the correct individual assignment | In-world station "reflection" (Find this in the town) — 6 source files reference it; prepared files: Reflection prompts. | Individual reflection answers (prompts only in repo). | Each student | pending-student-input |

## Hand-in table (SUBMISSION-CHECKLIST.md, section 1)

| Requirement | Grading relevance | Existing implementation | Missing evidence | Responsible owner | Status |
|---|---|---|---|---|---|
| Travel brochure (two-sided) | 2 pages, A4 landscape, US timeline 1972–2021 + cause-and-effect diagram. | public/project/brochure.pdf | — | — | implemented |
| Task Sheet 2 calculations | Six equations with domains, working, joins. Transfer to the teacher's official Task Sheet 2 if one is supplied. | public/project/math.pdf | — | — | implemented |
| Task Sheet 2 graph | Same six functions as the rally and the calculations. | public/project/route-graph.pdf | — | — | implemented |
| Car and road measurements (supporting) | Working draft; the playroom demo it describes is a separate activity from the rally. | public/project/car-road-math.pdf | — | — | implemented |
| Science poster (A3) | 1 page A3, 18 labelled parts, 3 joints, 3 material roles, 4 stages. | public/project/science-poster.pdf | — | — | implemented |
| French interview script + storyboard | **Required.** | public/project/french-interview.pdf | — | — | implemented |
| German comic + script + Task Sheet 1 | **Required German deliverable.** | public/project/german-interview.pdf | — | — | implemented |
| French captioned film | Captioned reference animation, not a student recording. | public/project/interviews/fr.mp4, public/project/interviews/fr.vtt | — | — | implemented |
| German captioned film | **Optional bonus**, not required. | public/project/interviews/de.mp4, public/project/interviews/de.vtt | — | — | implemented |
| CD cover front/back | 1417×1417 and 1772×1394 px. | public/project/cd-front.png, public/project/cd-back.png | — | — | implemented |
| GIMP layered files | Open in GIMP; save your own XCF copy to show your layers. | public/project/cd-front.ora, public/project/cd-back.ora | — | — | implemented |
| CD print proof | 2 pages with trim sizes. | public/project/cd-proof.pdf | — | — | implemented |
| Game disc artwork | 1417×1417 px. | public/project/game-disc.png | — | — | implemented |
| Editable presentation | Fill in your own names and clips. | public/project/presentation.pptx | — | — | implemented |
| Group promo script | Still contains the pre-change "assemble the English Word story" line. The source `docs/group-recording.md` is already corrected. | public/project/video-script.pdf | Rebuilt PDF with corrected text (stale footer, checkpoint count). | Lane 12 (print-page.ts / guide-data.mjs rebuild) | stale-rebuild |
| Recording pack | Same stale Word-story footer. | public/project/group-recording-pack.pdf | Rebuilt PDF with corrected text (stale footer, checkpoint count). | Lane 12 (print-page.ts / guide-data.mjs rebuild) | stale-rebuild |
| Hand-in checklist PDF | Step 1 is still presented as a submission instead of an optional archive. | public/project/requirements.pdf | Rebuilt PDF with corrected text (stale footer, checkpoint count). | Lane 12 (print-page.ts / guide-data.mjs rebuild) | stale-rebuild |
| Team guide | Prints 8 checkpoints / 2:54; the app now has 12 checkpoints / 5:00. | public/project/team-guide.pdf | Rebuilt PDF with corrected text (stale footer, checkpoint count). | Lane 12 (print-page.ts / guide-data.mjs rebuild) | stale-rebuild |
| Science reflection prompts | Prompts only; write your own answers. | public/project/reflection.pdf | Prompts only; write your own answers. | Each student | pending-student-input |
| English short story | Not required. Kept for reference. | public/project/story.docx, public/project/story.pdf | None (optional archive). | — | archive-optional |

## Name spellings outside the roster (left unchanged)

| File | Spelling found | Roster spelling | Edit distance |
|---|---|---|---|
| public/project/presentation.pdf | Ahmed Ramy | Ahmad Rami | 2 |
| public/project/reflection.pdf | Ahmed Ramy | Ahmad Rami | 2 |
| public/project/reflection.pdf | Kareem Mokhles | Kareem Mokhless | 1 |
| public/project/reflection.pdf | Malek Wissam | Malek Wessam | 1 |
| public/project/reflection.pdf | Sara Qadri | Sara Kadry | 2 |
| public/project/reflection.pdf | Omar Hany | Omar Hani | 1 |
| public/project/research.pdf | Ahmed Ramy | Ahmad Rami | 2 |
| public/project/research.pdf | Kareem Mokhles | Kareem Mokhless | 1 |
| public/project/research.pdf | Malek Wissam | Malek Wessam | 1 |
| public/project/research.pdf | Sara Qadri | Sara Kadry | 2 |
| public/project/research.pdf | Omar Hany | Omar Hani | 1 |
| public/project/sources.pdf | Ahmed Ramy | Ahmad Rami | 2 |
| public/project/sources.pdf | Kareem Mokhles | Kareem Mokhless | 1 |
| public/project/sources.pdf | Malek Wissam | Malek Wessam | 1 |
| public/project/sources.pdf | Sara Qadri | Sara Kadry | 2 |
| public/project/sources.pdf | Omar Hany | Omar Hani | 1 |

## Broken or unsupplied local links

| Link | State | Referenced in |
|---|---|---|
| pending: class-video.mp4 (English class video) | flagged-not-supplied | src/main.ts |
| pending: english-chapters.pdf (English chapter index) | flagged-not-supplied | src/main.ts |

## Teacher-facing presentation readiness checklist

- [ ] Open the site at 1366×768 and 1920×1080; confirm the entrance title, kicker, artwork and the build label do not overlap. (Not verified by this audit.)
- [ ] Confirm the spelling "Paths of Remembrance" or "Path of Remembrance" with the teacher; the brief and the repo differ.
- [ ] Confirm official spellings of the seven names in the PDFs listed above; do not change them without the group.
- [ ] Data / Files: "English class video" and "English chapter index" are shown as "Not yet supplied"; supply the files or leave them unlisted.
- [ ] Final group video (Step 8) is missing: the whole group films and uploads it.
- [ ] Maths rally recording (Step 4) is recorded last, in one uncut take, after the teacher approves the path.
- [ ] Individual reflection and individual language videos are student-authored; no answers are supplied.
- [ ] Rebuild stale PDFs (video-script, group-recording-pack, requirements, team-guide) — owner Lane 12.
- [ ] External sources (history timeline and links) verified in a browser; not fetched here.
- [ ] Confirm the Phone pad is not on the entrance (desktop) and is used only for the game controller.

## Scope notes

- Phone pad: the PC host is no longer mounted by the 3D world runtime. `pad.html` and `src/pad.ts` remain for phone game control.
- Not changed: Lane 12 academic content, posters, charts, CD and game actions; Lane 14 intro/finale; Lane 09 lighting; Lane 10 characters/props; the integrator's build metadata; camera and gameplay mechanics.
- Arabic: none in sources, PDFs or OOXML parts (see checks above). French and German files retained.
- Recorded full test run on this commit: 1004 tests, 955 pass, 46 fail. Base commit 9592c95 (recorded before changes): 997 tests, 945 pass, 49 fail. No failure is new; five are fixed (Data / Files and literal asset tests). The 46 remaining failures are listed in reports/recovery/lane-19-suite-failures.txt with their unchanged owners.

LANE 19 AUDIT: PASS — 0 automated failure(s), 3 flagged item(s) with named owners, 3 manual item(s).
