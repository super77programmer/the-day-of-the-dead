# ASSET RECHECK — Round 2 (maths rally migration + requirement audit)

**Branch:** `arena/bf18b9d9-the-day-of-the-dead`
**Base:** `4b24ecda69a652c4a1d13a67dbe4c60190781626` (integrator head; includes my Round-1 work as `af5c7ff`)
**Scope:** school assets, hand-outs, team guide, video script, requirement data, print pages, docs.
**Not touched:** student names and public credits (kept byte-identical), and other lanes' UI/world code.

**Status words used below:** **done** = file exists and was checked by computation · **pending student input** =
the file is a prompt/plan and the work is the student's · **missing** = the file does not exist · **unknown** =
cannot be established from this repository.

**Verification honesty:** everything marked *done* is file existence, PDF page boxes, extracted PDF text
(`pypdf` 7.2.0), PNG/ORA/MP4 structure, unit tests, `tsc` and `vite build`. **No browser was opened**, so no
claim is made about how any page or PDF looks at 1366×768, 1920×1080 or on a phone.

---

## 1. Requirement-by-requirement

| # | Requirement (source of truth) | Evidence file(s) | Status | Notes |
|---|---|---|---|---|
| 1 | Step 1 — story is an **optional archive** | `src/project-requirements.mjs:2` (`optional:true`), `documents.ts` story card, `public/project/story.docx` (40,900 B), `story.pdf` (5 pp) | **done in data / pending rebuild in PDF** | Data and site are correct. `public/project/requirements.pdf` and `video-script.pdf` still print the old "submit the Word story" text (section 4). |
| 2 | Step 2 — illustrated two-sided brochure, US timeline to 2021, cause-and-effect | `public/project/brochure.pdf` (2 pp, A4 landscape), `sources.pdf` | **done** | Extracted text has 1972, 1984, 2008, 2021 and "US timeline • to 2021". |
| 3 | Step 3 — Task Sheet 2 calculations, domains, join checks, graph | `public/project/math.pdf` (2 pp), `route-graph.pdf` (1 pp), `car-road-math.pdf` (2 pp) | **done** | Equations/joins asserted numerically in `tests/academics.test.mjs`. Teacher approval is now an explicit checklist item (Step 3) and stays **pending student input**. |
| 4a | Step 4 — **play the maths game** | rally page `maths-rally.html` + `src/mathsrally/` on `arena/53459807…` (`f9bc40f`) | **missing in this tree / unknown URL** | The rally is not part of `4b24ecd`. The integrator menu links `/mathsdrive.html`; the maths branch ships `/maths-rally.html`. Which path ships is **unknown** until the maths lane merges. |
| 4b | Step 4 — **record** the gameplay | `route-graph.pdf`, `current-3d-course.mp4` (archived demo) | **pending student input** | Guidance now describes the rally (gates → parked values → five joins → cross-check lap to (24,2)) and says record it last. The only video in the repo is explicitly labelled an archived bridge-game sample. |
| 5 | Step 5 — French film required, German comic required, German film optional bonus | `french-interview.pdf` (3 pp), `german-interview.pdf` (4 pp), `interviews/fr.mp4` 960×540/42.7 s + 8 cues, `interviews/de.mp4` 960×540/46.4 s + 8 cues | **done** | Requirement data separates the three; the German card lists the comic first and the film as "Bonus (optional)". |
| 6 | Step 6 — both CD covers + proof + disc | `cd-front.png` 1417×1417, `cd-back.png` 1772×1394, `cd-front.ora` (6 layers), `cd-back.ora` (7 layers), `cd-proof.pdf` (2 pp), `game-disc.png` 1417×1417 | **done** | Dimensions equal `cdSpec` exactly; ORA files are valid OpenRaster zips. |
| 7 | Step 7 — A3 science poster, 18 labelled parts, 3 joints, preservation concepts | `public/project/science-poster.pdf` (1 pp, 842×1191 pt = A3) | **done** | Extracted text matches `data.mjs` (18 parts, hinge/ball/pivot, three material roles, four stages, formaldehyde safety). |
| 8 | Step 8 — group video (3–5 min, seven students) | none | **missing (expected)** | This is student work. The site ships a shot plan only; no file or string claims it exists. `presentation.pptx` is linked from the promo card. |
| 9 | Step 9 — individual language video | `french-interview.pdf`, `german-interview.pdf` (prompts) | **pending student input** | Prompts exist; recordings do not. |
| 10 | Step 10 — individual science reflection | `public/project/reflection.pdf` (2 pp) | **pending student input** | Prompts exist; answers do not. |
| 11 | **Team guide** describes the current game | `src/academics/guide-data.mjs` (maths checkpoint + Shot 06), `print-page.ts` guide/video builders | **done in data / 8-checkpoint PDF stale** | The maths checkpoint and filming beat now describe the rally. `team-guide.pdf` is still the old 8-checkpoint/2:54 export (section 4). |
| 12 | **Video script** matches the recording plan | `docs/group-recording.md` (source), `docs/group-recording-production.md` | **done in source / PDF stale** | Rally section, "record it last" ordering and the German-comic-required wording are in both sources. `video-script.pdf` and `group-recording-pack.pdf` predate them. |
| 13 | **Hand-outs** describe the game that ships | `math.pdf`, `car-road-math.pdf` | **partial** | `math.pdf` is pure mathematics (six functions, joins) and remains correct. `car-road-math.pdf` still tells students to use "Teacher Mode → Drive the bridge" in the Playroom; that describes the archived builder, and the file cannot be rebuilt here (no source generator in the repo). **Unknown** whether the Playroom Teacher Mode still exists after the maths change — verify with the maths lane before reprinting. |
| 14 | **Print pages** reflect the data | `documents.html?doc=…`; `print-page.ts` builders | **done** | Guide/video-script print views are generated from `guide-data.mjs`, so they already describe the rally. The print index skips documents without a print id (`print-page.ts:72`). |
| 15 | **Every offered download exists** | `documents.ts` (11 entries / 26 files), `requirementSteps` (10 steps / 23 files) | **done** | Computed: 0 missing in both sets. |
| 16 | **Honest placeholders only** | site copy: `subject-pages.ts:124,144`, `classroom.lessons.ts:165`, `math-evidence.mjs` | **done** | Films are described as captioned reference animations; student voices are a separate activity; the rally recording is a task, not a finished asset. |

---

## 2. Maths-game migration (old bridge builder → 3D rally)

What the rally actually does, from `src/mathsrally/model.mjs` + `main.ts` at `f9bc40f`:
start gate → drive through the numbered domain gate → park at the glowing marker (speed ≈ 0) so the game asks
`fₙ(x)` → drive the finish gate → record the domain → confirm the join → next span; after span 6, a full
**cross-check lap** from `x = 0` to `x = 24`. Joins: **(4, 2), (8, 2), (12, 1), (16, 1), (20, 2)**. Final
coordinate **(24, 2)**. Controls: **W/↑**, **S/↓**, **A D/←→**, **P**; on-screen arrows for touch.

Text updated this round to match:

| File | Change |
|---|---|
| `docs/group-recording.md` | Section 3 retitled "The maths rally"; new show-line and spoken paragraph (gates, parked value, joins, cross-check lap); "Record Maths separately" → **"Record the rally last"**; new "Record in this order" line. |
| `docs/group-recording-production.md` | Same changes in that document's voice (speaker names untouched). |
| `docs/recording-verification.md` | New section "Maths rally recording": controls, what a complete clip must show, checkpoint retries, record-last rule, and an explicit "not verified here" note. |
| `src/project-requirements.mjs` | Step 3 gains "The teacher approves the plotted path before any recording". Step 4 rewritten: title "Drive and record the maths rally", five rally checks, `current-3d-course.mp4` relabelled as an archived demonstration, `remaining` points at the rally and the recording guide. |
| `src/academics/documents.ts` | Maths card notes the rally drives the same six functions; car-road note no longer sends students to "Teacher Mode" only; group task "Record the maths gameplay" → "Record the maths rally" with the full gate/join/lap sequence and the record-last rule. |
| `src/academics/guide-data.mjs` | Team-guide maths checkpoint rewritten for the rally (numbered gates, parked value, five join heights, final lap); Shot 06 beat/live-action/capture rewritten; Shot 05 (playroom jump) no longer points at `?dde=math` or "Bridge Station". Section count and 300 s total unchanged. |
| `src/academics/math-evidence.mjs` | The in-site "Task Sheet 2 and phone recording" steps now describe the rally; the archived sample link is labelled as such. |

---

## 3. Files changed in this round

`docs/group-recording.md`, `docs/group-recording-production.md`, `docs/recording-verification.md`,
`src/project-requirements.mjs`, `src/academics/documents.ts`, `src/academics/guide-data.mjs`,
`src/academics/math-evidence.mjs`, `ASSET-RECHECK.md` (this file), `SUBMISSION-CHECKLIST.md` (new).

No names, credits, roster entries or speaker assignments were edited.

---

## 4. Stale binaries (blocked, not silently ignored)

All four were last generated before the content they describe changed. This environment has no `pandoc`,
`xelatex` or browser, so they cannot be rebuilt faithfully here.

| File | Still says | Remedy |
|---|---|---|
| `public/project/requirements.pdf` | "Step 1 · Write the game story … submits the Word file" (no archived/optional marking) | `bash tools/build-school-pdfs.sh` |
| `public/project/video-script.pdf` | "Assemble the English Word story"; "Let the German comic appear as supporting material"; old bridge line | `bash tools/build-school-pdfs.sh` |
| `public/project/group-recording-pack.pdf` | "Gather the English Word story"; "Word story" footer link | no generator in the repo — restore the original source/tool |
| `public/project/team-guide.pdf` | "8 checkpoints · about 2:54"; two legacy name spellings in speaker lines | print `documents.html?doc=guide` to PDF |

**Trap:** `tools/build-world-guides.py` also writes `public/project/requirements.pdf`, but with an older
"project status" document. Do **not** run it to regenerate the checklist — it would replace the hand-in
checklist with a different document. Use `tools/build-school-pdfs.sh`.

---

## 5. Flagged, not fixed (inherited differences, other lanes)

1. **Names in the old team-guide PDF** — "Ahmed Ramy" / "Karim Mokhles" in speaker lines while the roster uses "Ahmad Rami" / "Kareem Mokhless". Regenerating would silently rename students, so it is left for the owner to decide.
2. **`src/academics/subject-pages.ts`** — still says "8-speaker presentation" (seven students) and describes the maths exhibit as "Play & Teacher modes"; the maths facts still mention the archived builder. UI-lane file.
3. **`src/academics/panels.ts:92`** — the maths exhibit links `/mathsdrive.html` while the maths branch ships `/maths-rally.html`; both files are absent from this tree. **Unknown** which one ships.
4. **`src/academics/classroom.lessons.ts:197,201`** — Academic Tour maths station still says "In Teacher Mode the bridge height…" and links `/?dde=math`.
5. **`src/world-learning-data.mjs:13`** — maths exhibit page still says "run a bridge test drive".
6. **`src/game-page.ts:62`, `src/ps5-racing-game.ts`** — PS5/Playroom strings still say "Drive the bridge"; whether the Playroom Teacher Mode survives the rally change is **unknown** (maths lane).
7. **`public/project/car-road-math.pdf`** — describes Teacher Mode/bridge slider; see row 13.

---

## 6. Checks run

| Check | Result |
|---|---|
| `npm run check` (`tsc --noEmit`) | pass |
| `npm run build` (`vite build`) | pass |
| `npm test` | **445 pass, 0 fail** |
| Documents manifest | 11 entries / 26 files / 0 missing |
| Requirement checklist | 10 steps / 48 checks / 23 files / 0 missing |
| Team guide invariants | 12 checkpoints, 300 s total (test-asserted) |
| PDF page boxes | poster A3 842×1191; brochure 2×A4 landscape; others A4 |
| PDF text audit | poster current; 4 PDFs flagged stale (section 4) |
| Rally page present in this tree | **no** — source is on `arena/53459807` at `f9bc40f` |

---

## 7. Unknown / unverified

- **Rally URL and availability** (`/maths-rally.html` vs `/mathsdrive.html`) and whether the page will be part of the deployed build.
- Whether **Playroom Teacher Mode** still exists after the maths change (affects `car-road-math.pdf` and `world-learning-data.mjs`).
- Whether `current-3d-course.mp4` shows the archived builder — its duration/structure was not inspected frame by frame; no playback tool here.
- Whether the **A3 poster** and **brochure** print correctly on paper — sizes verified from PDF page boxes only.
- Provenance of the interview-film audio (unchanged from Round 1): the files have an audio track, but who speaks is not recorded anywhere.
- Any visual behaviour at 1366×768, 1920×1080 or on mobile — **not tested**.

---

## Branch note

This session can only use `arena/bf18b9d9-the-day-of-the-dead`; `arena/polish-assets` cannot be created here.
The branch is rebased onto the integrator head `4b24ecd` and pushed as itself, so it can be used as the base for
that name if the integrator wants it.
