# QA audit 2 — `public/project` pages and PDFs, links, names, credits, layout (static)

**Mostly report only.** One clear artifact was fixed in source (`docs/group-recording.md`, stray `\newpage`).
Student names, credits, and content facts were **listed, not changed**, as instructed. No application
behaviour was changed, so the round-20 perf guards (rally visibility pause, adaptive DPR via
`render-policy`, `disposeRally`, shared audio manager) are untouched.

Branch: `arena/92e05f56-the-day-of-the-dead` (session branch). Not merged, no PR, no deploy.

---

## 0. Scope, method, limits

| Item | What was done |
|---|---|
| PDFs | All 18 files in `public/project/*.pdf` (text, page sizes, link annotations) extracted with `pypdf` in a venv at `/tmp/pdfvenv` (not in the repo). 55 pages in total. Warnings from pypdf about CMap font tables were noise. |
| DOCX / PPTX | `story.docx` and `presentation.pptx` read through `unzip` (text only). |
| Other text | `public/project/interviews/{dialogues.md,*.vtt}`, `car-road-measurements.csv`. |
| Arabic scan | Unicode ranges U+0600–06FF, 0750–077F, 08A0–08FF, FB50–FDFF, FE70–FEFF over all extracted PDF text, `src/**`, `public/*.html`, `public/**/*.json`. **Result: none.** |
| Links and assets | Every literal `/project/…` and `/academics/…` path in `src/`, `tests/`, `public/` resolved against `public/`. Every bare project filename in `src/` checked. Every `documents.html?doc=` id checked against `documents` ids and `print-page.ts` builders. `/math-bridge.html` exists at `public/math-bridge.html`. |
| Names | Every student-name variant counted per file with word-boundary matching against the canonical roster (`src/academics/data.mjs:91-99`). |
| Layout | **Static only**: CSS and HTML reading at 1366×768 and 1920×1080. Nothing was rendered, so font metrics and real overflow are unmeasured. |
| Typos | Spell-check (pyspellchecker) over user-facing academics and adventure strings, plus manual reading of every PDF. Foreign-language words were excluded. |

**Not checked:** remote URLs (the sandbox only reaches allow-listed hosts; UNESCO and Self Help were already
denied by the environment), the six listening-room tracks named in the teacher guide, and the rendered look of
any PDF page.

---

## 1. Summary

| # | Area | Finding | Severity | Status |
|---|---|---|---|---|
| S1 | Source artifact | `\newpage` (raw LaTeX) in `docs/group-recording.md:72`; it is printed literally in `video-script.pdf` | Low | **Fixed in source.** The shipped PDF still shows it and must be regenerated. |
| S2 | Content | Skeleton has **18** labelled bones; the learning facts cover **16** and omit Mandible and Tarsals; copy says 16 in some places and 18 in others | Medium | Listed (decision needed) |
| S3 | Content | French interview: the PDF/storyboard says *des soucis*; the VTT, dialogues file, and team guide say *des roses d'Inde* | Medium | Listed |
| S4 | Process | `video-script.pdf` slot-track plan conflicts with `group-recording-pack.pdf` (German slots 3–4 vs. 6–7) | Medium | Listed |
| S5 | Names | Non-canonical spellings in 4 PDFs and in `src/adventure/*` (on-screen) | Medium | Listed, not changed |
| S6 | Credits / metadata | Brochure PDF author metadata `Ahmad Ramy`; several PDFs credit `Ahmed Ramy Hammad` | Low | Listed |
| S7 | Source citations | `sources.pdf`: S3 (Self Help) lost its URL; the Self Help URL sits under S5 (Pew) | Medium | Listed (PDF source needed) |
| S8 | Missing file | `sources.pdf` S12 cites `math/desmos-expressions.txt`, which is not in the repo or `public/project` | Low | Listed |
| S9 | Extraction | Possible duplicated text layers on CD proof (`Paths ofPaths of`, `A 3D journey…` twice); possible missing spaces (`Día deMuertos`, `December 8 & 9 th th`, `CLOSE- UP CUTA WAY`) | Low | Verify visually |
| S10 | Layout | No definite overflow at 1366×768 or 1920×1080 in the audited surfaces; a few risks listed in §5 | Info | Listed |
| S11 | Earlier notes | Two "known mismatches" from the previous memory are **stale** on this branch (corrected in §3.1) | Info | Corrected here |

---

## 2. Verified OK

- **Arabic script:** none in any PDF, DOCX, PPTX, `src/`, or `public/*.html`.
- **Asset resolution:** all literal `/project/*` and `/academics/*` assets exist (incl. `story-*.jpg`, `pamphlet-page-*.jpg`, `german-comic.jpg`, `interviews/{fr,de}.{mp4,vtt,jpg}`, `cd-front/back.{png,ora}`, `ps5-cover.png`, `game-disc.png`, `current-3d-course.mp4`, `car-road-measurements.csv`).
- **Print deep links:** every `print:` id in `documents.ts` (brochure, math, french, german, cd, poster, video-script, guide, story) has a builder in `print-page.ts:59`. `cd-front` and `cd-back` are special-cased. Classroom `print('brochure')` and math-evidence `doc=math` both resolve. The print index guards the link (`print-page.ts:72`, `d.print ? … : ''`), so the earlier "dead Print view" defect is **already fixed** on this branch.
- **PDF link annotations:** only two exist (both in `sources.pdf` p.4, Self Help Graphics and KQED). Both point where the text says they do.
- **Maths arithmetic** (`math.pdf`, `car-road-math.pdf`, `route-graph.pdf`): all six piecewise equations meet at the five joins; standard forms are correct (f2 = −0.5x²+6x−14, f4 = −0.5x²+14x−95, f6 = −0.5x²+22x−238); the jump model (a = 2.8/0.43² ≈ 15.14; exact 11.2·t(0.86−t)/0.86²) gives 2.1 m at t = 0.215 s, as the table states.
- **Other calculations:** basketball vertex 0.612 s, max ≈ 3.84 m, root ≈ 1.497 s; garden 50 m²; ticket revenue vertex p = 10, R = 500 (`research.pdf`).
- **Print dimensions:** 120 mm at 300 ppi = 1417 px; 150 × 118 mm = 1772 × 1394 px (`cd-proof.pdf`, `research.pdf`).
- **Caption and dialogue match:** `interviews/{fr,de}.vtt` match `dialogues.md` word for word.
- **Canonical roster** is used in the group recording pack, the team guide, `requirements.pdf`, `documents.ts`, and `panels.ts`.
- **Game counts:** the teacher guide's "nine games" and "103 tasks" match `src/project-games.mjs` (9 games, 103 steps).
- **Sponsor line:** "No commercial sponsors" is consistent across `cd-proof.pdf`, `requirements.pdf`, and `presentation.pdf`.

---

## 3. Names and credits (list only, not changed)

### 3.1 Canonical roster and the stale notes

Canonical roster, `src/academics/data.mjs:91-99`, and `defaultSpeakerNames` at `src/academics/guide-data.mjs:8-15`:
Malek Wessam, Kareem Mokhless, Ahmad Rami, Kareem Hazem, Omar Hani, Maya Tamer, Sara Kadry.

**Correction:** the previous memory cited `guide-data.mjs:9` (`Ahmed Ramy`, `Karim Mokhles`) and
`tests/academics.test.mjs:95`. On this branch neither line contains those spellings. `guide-data.mjs:9` is
`'Malek Wessam'`, and the test file does not hold the names. Those mismatches are gone from the presentation
guide. The remaining mismatches are in `src/adventure/` (below).

### 3.2 In the app (`src/adventure/*`)

| Wrong form | Count (approx.) | Where | Visible? |
|---|---|---|---|
| `Ahmed` / `Ahmed Ramy` (vs. `Ahmad Rami`) | 30 (incl. one `Ahmed Ramy`) | `adventure/data.mjs:22-23` (`name: 'Ahmed'`, `fullName: 'Ahmed Ramy'`), host fields in `data.mjs:35-41`, `dialogues.mjs`, `world-3d.ts` (6), `ui.ts` (1); the test `tests/night-of-memories.test.mjs:105` asserts `'Ahmed'` | Yes (host and character names) |
| `Mokhles` (vs. `Mokhless`) | 24 | `adventure/data.mjs:37-41, 406` (`name: 'Mokhles'`), `dialogues.mjs:390`, `ui.ts` (lines 852, 870, 909, 925, 1624, 2820, 3389 include button text such as "Inspect Mokhles's Brochure & Timeline"), `world-3d.ts` (2), `state.mjs` (2) | Yes |

The adventure short forms may be intentional, but the full forms used elsewhere are the legal roster names,
so the decision belongs to the teacher.

### 3.3 In PDFs (`public/project`)

| Form used | Files (count) |
|---|---|
| `Ahmed Ramy Hammad` (group credit line) | `presentation.pdf` p.1 (1); `reflection.pdf` (2); `research.pdf` (2); `sources.pdf` (2) |
| `Kareem Mokhles` | `reflection.pdf` (2); `research.pdf` (1); `sources.pdf` (1) |
| `Malek Wissam` | `reflection.pdf`, `research.pdf`, `sources.pdf` (1 each) |
| `Omar Hany` | `reflection.pdf`, `research.pdf`, `sources.pdf` (1 each) |
| `Sara Qadri` | `reflection.pdf`, `research.pdf`, `sources.pdf` (1 each) |
| `Ahmad Ramy` (PDF Author metadata only) | `brochure.pdf` metadata |

Correct everywhere else: `group-recording-pack.pdf`, `team-guide.pdf`, `requirements.pdf`, `video-script.pdf`,
and `story.docx` contain no wrong forms. The `Ahmed Ramy Hammad` line adds a surname that is not on the roster,
so the teacher should confirm the legal name before any reissue.

### 3.4 In-character names (informational)

The comic and interview use the character name **Karim** for the tourist, as in `data.mjs:229-259`. The roster
lists the role as "Tourist (Karim)". This is not an error, but the teacher should confirm it is intended.

### 3.5 Credits

- Brochure "Created by the Class 10E Group 2", CD "Story, artwork and code by the project group", and the
  sources "Visual and software credits" are consistent with each other.
- `sources.pdf` p.3 says the promotional narration is a synthetic guide voice, not a student's. The group recording pack is consistent with that.
- Brochure URL `https://the-day-of-the-dead-semester.ahmedramy-713chatgpt.site` is plain text (no link
  annotation). It could not be verified from the sandbox, and the `chatgpt` label may not be intended. Confirm
  the live URL before printing.

---

## 4. Links, citations and content facts (list only)

### 4.1 Skeleton count (S2)

- Skeleton: `src/academics/data.mjs` `bones` has **18** entries (10 left, 8 right, including Mandible and
  Tarsals). The SVG aria-label uses `bones.length`, so it reads 18.
- Learning facts: `src/world-learning-data.mjs` `boneFacts` has **16** entries. It omits **Mandible** and
  **Tarsals**. Tests assert 16: `tests/world-learning.test.mjs:6`, `tests/phase12-presentation-polish.test.mjs:141`.
- Copy that says **18**: `src/academics/subject-pages.ts:33` ("18 labelled on our skeleton"), `project-requirements.mjs:8`
  (the brief), `science-poster.pdf` ("The avatar's 18 labelled skeletal parts"), and `requirements.pdf` Step 7.
- Copy that says **16**: `src/adventure/ui.ts:1122, 1187`, `src/adventure/state.mjs:462`, `src/game-page.ts:124, 145`,
  `src/presentation-notes.ts:161`, `src/world-learning-data.mjs:45-46`, `presentation.pdf` p.8 ("Sixteen labelled
  skeletal parts"), and the teacher guide.

**Needs a decision:** either add facts for Mandible and Tarsals (the teacher would have to supply the wording), or
change the copy to match the data. The check cannot be closed without that choice, so it was not changed here.

### 4.2 French interview wording (S3)

- `french-interview.pdf` p.1 and the storyboard: "Je vois des portraits, des bougies, **des soucis** et parfois…"
- `public/project/interviews/dialogues.md`, `interviews/fr.vtt`, and `team-guide.pdf` checkpoint 7: "…**des roses d'Inde**…".

Both are correct French (*souci* and *rose d'Inde* are both marigold). The mismatch will show in the captions
versus the printed script.

### 4.3 German wording

- `dialogues.md` and `de.vtt`: "orangefarbene **Studentenblumen**". The German PDF says "**Ringelblumen** (Cempasúchil)".
  *Studentenblume* is a real German name for *Tagetes*, so this is a style choice, not an error.

### 4.4 Track assignment (S4)

- `video-script.pdf` p.1: "Assign the first five slots to the five French-track speakers and the last two to the
  German-track speakers." Its section labels also mark slots 6–7 as German.
- `group-recording-pack.pdf` assigns **Kareem Mokhless (slot 3) and Malek Wessam (slot 4) to German**, and Sara
  Kadry and Omar Hani to French slots 6–7. `team-guide.pdf` agrees with the recording pack (German: Malek and
  Kareem Mokhless).

Either the video-script slot wording or the recording-pack assignments need correcting.

### 4.5 Sources (S7, S8)

- `sources.pdf` p.1: the **S3** entry has no URL. The Self Help Graphics URL appears directly under the **S5**
  (Pew) heading, and the Pew URL follows at the top of p.2. The Self Help link belongs to S3.
- `sources.pdf` p.3, **S12**: "Paste the six restricted functions provided in `math/desmos-expressions.txt`". That
  file is not in the repo or `public/project`.
- `sources.pdf` p.1: "Source URLs are reference pointers; live external verification was blocked." The historical
  claims in `brochure.pdf` (e.g. "1984 Mexic-Arte Museum begins Austin's Viva la Vida", "About 2000 Hollywood
  Forever") are **unverified** in this audit. `sources.pdf` S4 gives 1999 as the Hollywood start year, so check
  the brochure's wording.

### 4.6 Other content to confirm

- `brochure.pdf` p.1: "Celebration • December 8 & 9 th th". The Día de Muertos observance is 1–2 November; the
  December dates are presumably the class presentation (requirements: Tuesday 8 December 2026). The label is
  ambiguous. Verify the date text visually.
- `presentation.pdf` p.6: "Three paper marigolds and six checkpoints". Not checked against the game.
- `story.pdf` header says "1047 words". My count of the body text is about 1,065 (method-dependent), so this is
  small and not clearly wrong.
- Teacher guide: "six original tracks" in the listening room. Not verified.

---

## 5. Layout at 1366×768 and 1920×1080 (static reading)

**No definite overflow found** in the audited surfaces. Specifics:

- **Classroom lesson dialog** (`#classroom-lesson`, `src/academics/classroom.css`): `width: min(950px, 100vw − 32px)`,
  `max-height: calc(100dvh − 32px)`, `overflow: auto`. Fits both sizes; scrolls internally at 768 tall.
  The **book variant** (`.classroom-book`) is capped at `min(48dvh, 430px)`, which is about 368 px at 768. It
  scrolls, and `.class-actions` stays sticky, so the Done/Escape controls remain reachable.
- **Print sheets** (`src/academics/print.css`): `.a4` is 794 px wide, `.a4l` and `.a3` are 1123 px wide. All fit a
  1366 px viewport. **Risk:** `.sheet` and `.panel` use `overflow: hidden` with fixed heights (`.a4l` 210 mm,
  trifold image 36 mm, `.a3` 420 mm). Any text that overflows is clipped silently when printed. Check the
  brochure, the poster, and the team guide visually.
- **PDF pages:** most pages are 794×1123 px or 1123×794 px; the poster is 1123×1587 px; the presentation is
  1280×720 px. These exceed 768 px tall at 100% zoom, which is normal for documents. Each is opened in its own tab
  (`target=_blank`), so the browser viewer fits the page to the window. The one in-page embed is
  `src/adventure/ui.ts:1113`, a 300 px `<object>` with `#view=FitH`, so it scrolls inside its box.
- **Documents hub** (`hub.css`): `.doc-grid` uses `repeat(auto-fill, minmax(min(310px,100%),1fr))`, and the
  `.tg-layout` column is 330 px. Both fit.
- **Reading room** (`reading-guide.css`, `reading-editorial.css`): `min-width: 1500px` is a media query that only
  changes column widths. `.cg-shell` is capped at 1320–1420 px, so this does not overflow.
- **Maths rally** (`src/mathsrally/style.css`): the standalone layout uses `min(calc(100vh − 200px), 780px)` for the
  world and `min-height: 570px` for the side panel. These scroll rather than clip. The Academic Tour iframe has a
  compact rule set at `body.mr-tour` for 1366×768 and 1920×1080 (lines 3–33 of the minified file), so the tour
  path is covered.
- **Subject card** (`hub.css:56`): fixed bottom-left, 324 px wide. No conflict with the classroom progress bar at
  the top.

Caveat: none of this was rendered. A real browser pass at both sizes is still needed before sign-off.

---

## 6. Changes made in this audit

| File | Change | Why |
|---|---|---|
| `docs/group-recording.md` | Removed the raw `\newpage` line (line 72) | Stray LaTeX token in a Markdown source; it leaks into `video-script.pdf` as literal text |

No application code, no tests, and no PDFs were changed. Regenerating `video-script.pdf` from the fixed source
is outside the repo and is left to the group.

Verification (run after the change): `npm run check` (`tsc --noEmit`) passed; `npm test` passed (507/507);
`npm run build` passed.

---

## 7. Follow-up list for the teacher or group

1. Decide the skeleton count and add or remove Mandible and Tarsals facts (S2).
2. Choose *des soucis* or *des roses d'Inde* for the French interview, and update the PDF or captions to match (S3).
3. Reconcile the German slot assignment between `video-script.pdf` and `group-recording-pack.pdf` (S4).
4. Confirm the legal full name (`Ahmad Rami` vs. `Ahmed Ramy Hammad`) and correct the PDFs and the adventure
   short forms. Not changed here (S5, S6).
5. Fix the S3/S5 source-URL placement and add or remove the S12 Desmos file reference in `sources.pdf` (S7, S8).
6. Regenerate `video-script.pdf` from the fixed source (S1).
7. Visually check the CD proof text layers, the brochure dates, and the storyboard spacing (S9), and the print
   sheets for clipped text (§5).
8. Confirm the brochure's live URL and the "chatgpt" domain label before printing.
