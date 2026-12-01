# ASSET RECHECK — school assets, requirements and hand-outs

**Branch:** `arena/bf18b9d9-the-day-of-the-dead` (session branch; the requested `arena/polish-assets` name is not
available to this session — see *Branch note* below).
**Base:** `8cfa7f2` = head of `arena/reorg-three-modes`.
**Scope:** school assets/requirements only — hand-outs in `public/project`, A3 science poster, written
explanations, team guide, video script, requirement checklist data (`src/project-requirements.mjs`),
deliverable manifest (`src/academics/documents.ts`), print pages, `docs/`.
**Not in scope / untouched:** names and public credits (kept byte-identical), and code owned by the other lanes
(`subject-pages.ts`, `panels.ts`, the 3D world, adventure/studio).

**Verification honesty:** every "met" below is checked by *computation* — file existence, PDF page box and
text extraction (`pypdf` 7.2.0), PNG header dimensions, ORA zip structure, MP4 atoms, unit tests, type check
and build. **No browser rendering was performed**, so nothing here is a claim about how any page looks at
1366×768 or 1920×1080. Layout is unchanged by this pass.

---

## 1. Requirement-by-requirement table

Legend: **Met** = asset + data agree and are verified. **Partial** = asset exists but a shipped copy or a
sibling file still contradicts the requirement. **Missing** = deliverable does not exist (student work, or a
file that must be rebuilt).

| # | Requirement (source of truth) | Asset(s) | Status | Evidence |
|---|---|---|---|---|
| 1 | Step 1 — story is an **optional archive** (`src/project-requirements.mjs:2`, `optional:true`) | `story.docx` 40,900 B (valid OOXML, 17 parts), `story.pdf` 5 pp A4 | **Partial** | Data, manifest (`documents.ts`, now last in the list, title "(archive)") and Read badge agree. **`public/project/requirements.pdf` p1 still prints "Step 1 · Write the game story … the group leader submits the Word file"** and `public/project/video-script.pdf` p3 still says "Assemble the English Word story". Both are stale binaries (last built `e864b83`, before `bb3bc18` made the story optional). |
| 2 | Step 2 — two-sided brochure with sourced US timeline to 2021 (`project-requirements.mjs:3`) | `brochure.pdf` 5.8 MB, **2 pp A4 landscape** (842×595 pt) | **Met** | Extracted text contains 1972, 1984, 2008, 2021 and "United States timeline • to 2021"; `sources.pdf` (4 pp) ships the citations. |
| 3 | Step 3 — Task Sheet 2 calculations, domains, graph (`:4`) | `math.pdf` 2 pp A4, `route-graph.pdf` 1 pp, `car-road-math.pdf` 2 pp, `car-road-measurements.csv` 2,121 B | **Met** | All four exist and are linked from `documents.ts`; equations/joins are asserted numerically by `tests/academics.test.mjs:22-47`; the CSV is parsed by `tests/ps5-race-math.test.mjs:22`. |
| 4 | Step 4 — record the maths gameplay (`:5`) | `current-3d-course.mp4` 276 KB (demo only) | **Partial by design** | The requirement is student recording. The file is labelled "Existing current-course browser demonstration" — no claim it is the student's. Correct honest placeholder. |
| 5a | Step 5 — **French film required** (`:6`) | `interviews/fr.mp4` 960×540, 42.7 s, audio track; `fr.vtt` 8 cues; `interviews/fr.jpg` | **Met (data)** | `documents.ts` French entry now says "Required French evidence… the film is a reference animation"; `project-requirements.mjs:6` check "French captioned film (required)". Captions verified: 8 cues, one per interview turn. |
| 5b | Step 5 — **German comic required** | `german-interview.pdf` 4 pp A4 (Task Sheet 3, 8-panel comic, Task Sheet 1, Step 9) | **Met (data)** | Comic is now the **first** file on the German card and the only one labelled required; `groupTasks` no longer calls it "supporting material". |
| 5c | Step 5 — **German film is an optional bonus** | `interviews/de.mp4` 960×540, 46.4 s; `de.vtt` 8 cues | **Met (data)** | Labelled "Bonus film (optional)" / "Bonus captions (optional)" in `documents.ts`; requirement check reads "German captioned film (optional bonus)". |
| 6 | Step 6 — both GIMP CD covers + disc (`:7`) | `cd-front.png` 1417×1417 (=120.0 mm @300 ppi), `cd-back.png` 1772×1394 (=150.0×118.0 mm), `cd-front.ora` (6 layers + `stack.xml`), `cd-back.ora` (7 layers), `cd-proof.pdf` 2 pp, `game-disc.png` 1417×1417 | **Met** | Dimensions equal `cdSpec` exactly; ORA files open as valid OpenRaster zips; PR claim "1417 × 1417 px game disc" matches the PNG header. |
| 7 | Step 7 — A3 science poster, 18 labelled parts, 3 joints, conceptual preservation (`:8`) | `science-poster.pdf` **1 pp A3 (842×1191 pt)**, 468,822 B; `research.pdf` 3 pp | **Met** | Extracted poster text contains "The avatar’s 18 labelled skeletal parts", Hinge/Ball-and-socket/Pivot, the three material roles (Preservatives, Antimicrobial agents, Moisture-regulating agents), the four stages, and the formaldehyde safety line — i.e. it matches `data.mjs` embalming text, not the older 9-material version. |
| 8 | Step 8 — group video promo (`:9`) | none (student work) | **Missing (correct)** | No file claims to be the group video. `groupTasks` still lists recording as an open group task; Studio/CapCut instructions are labelled as a plan. `presentation.pptx` (765 KB) is now downloadable from the promo card. |
| 9 | Step 9 — individual language video (`:10`) | `french-interview.pdf` 3 pp, `german-interview.pdf` 4 pp (prompts) | **Partial by design** | Prompts exist; the recording is the student's. No false completion text. |
| 10 | Step 10 — individual science reflection (`:11`) | `reflection.pdf` 2 pp A4 | **Met (prompts)** | Prompts ship; submission is the student's. |
| 11 | Team guide hand-out | `team-guide.pdf` 6 pp A4 | **Partial — stale binary** | The PDF's own line 3 still reads "**8 checkpoints · about 2:54 at standard pace**" and its speaker lines print "**Ahmed Ramy**" / "**Karim Mokhles**", while its header roster and the app data use 12 checkpoints / 5:00 and the roster spellings "Ahmad Rami" / "Kareem Mokhless". The live print view (`print-page.ts:51`) is already correct because it computes from `guide-data.mjs`. |
| 12 | Video script hand-out | `video-script.pdf` 3 pp A4 | **Partial — stale binary** | Source `docs/group-recording.md` is corrected in this pass; the shipped PDF still contains the pre-change sentences quoted in row 1 plus "Let the German comic appear as supporting material". |
| 13 | Hand-in checklist | `requirements.pdf` 3 pp A4 | **Partial — stale binary** | All ten steps are present, but Step 1 lacks "(archived · optional)" and still instructs submission. Generated from `requirementSteps` by `tools/build-school-pdfs.sh:21-32`; the PDF predates that change. |
| 14 | Recording pack | `group-recording-pack.pdf` 4 pp A4 | **Partial — stale binary** | Prints "Gather the English Word story…" and lists "Word story" in the link footer. No generator script exists in the repo for this file. |
| 15 | Print pages on the site | `documents.html?doc=…` for story/brochure/math/french/german/cd/poster/guide/video-script | **Met** | Builders are driven by the same data (`print-page.ts:29-59`); the print index already guards missing print ids (`print-page.ts:72` `d.print?…:''`), so `car-road` and `reflection` no longer produce `?doc=undefined`. |
| 16 | Every offered download exists | 26 manifest files + 22 requirement files | **Met** | Script check: `documents` 11 entries / 26 files / **0 missing**; `requirementSteps` 22 files / **0 missing**. |
| 17 | No placeholder presented as finished | site strings | **Met** | `subject-pages.ts:124,144` and `classroom.lessons.ts:165` all say the student voice recording is a separate activity / pending. `documents.ts` no longer calls the films "voiced". |

---

## 2. What this pass changed (files touched)

| File | Change |
|---|---|
| `src/academics/documents.ts` | Story card → "(archive)" + "optional archive, not a required hand-in", moved to the end of the list. French card: "voiced" removed, now "Required French evidence … reference animation". German card: comic listed **first** and described as the required deliverable; film/captions labelled **Bonus (optional)**. Promo card: added `presentation.pptx`. Group task "Check the voiced interview films" → "Check the captioned interview films … comic required; German film a bonus". Student names inside those strings left exactly as they were. |
| `src/project-requirements.mjs` | Step 1 remaining text: "eight-speaker" → "seven-speaker", and the submission sentence replaced with "nothing here is a required hand-in". Step 5: checks now separate **French film required**, **German comic required**, **German film optional bonus**; remaining text says the films are captioned reference animations, not student recordings. `german-interview.pdf` relabelled "German comic and script". |
| `docs/group-recording.md` | Hand-in paragraph no longer instructs assembling the Word story; German comic marked required / film a bonus; footer link labelled "Word story (archive, optional)". |
| `docs/group-recording-production.md` | Same three corrections, keeping its own wording. |
| `docs/in-world-learning.md` | Story-room row marked optional archive; required English deliverable named as the Step 8 video + presentation. |
| `docs/completion-release.md` | "seven-step task hub" → "ten-step hand-in checklist (Step 1 is an optional archive)". |
| `ASSET-RECHECK.md` | This file. |

No names, credits, `groupRoster`, `defaultSpeakerNames`, `data.mjs` author strings, or other lanes' code were
modified.

---

## 3. Inherited differences found and **flagged, not fixed**

Per the "keep names/credits unchanged, flag inherited differences" rule:

1. **`team-guide.pdf` prints two legacy spellings** ("Ahmed Ramy", "Karim Mokhles") in the speaker lines while
   its own roster header prints "Ahmad Rami", "Kareem Mokhless". Regenerating the PDF from current data would
   silently rename students inside a hand-out, so it was left as-is.
2. **`src/academics/subject-pages.ts:19`** still says "8-speaker presentation" (UI lane). The roster has seven
   speakers (`speakerSlots=7`). The same sentence in `project-requirements.mjs` is corrected here; the UI copy
   is not mine to edit.
3. **`src/academics/guide-data.mjs:151`** still says "voiced French report" (presentation lane) while the page
   copy says student voices are pending. One of the two must change.
4. **`documents.ts` group-task text keeps "(Maya)" and "(Malek)"** exactly as inherited; no attribution was
   added or removed.
5. **`public/project/interviews/dialogues.md`** is shipped but unlinked from any page (harmless; unchanged).

---

## 4. Remaining work (not done here, with the exact remedy)

1. **Rebuild four stale PDFs** — this sandbox has no `pandoc`/`xelatex`, so the binaries cannot be regenerated
   faithfully here:
   ```bash
   bash tools/build-school-pdfs.sh     # requirements.pdf + video-script.pdf (needs pandoc + xelatex)
   # team-guide.pdf: print documents.html?doc=guide from a browser, save as PDF
   # group-recording-pack.pdf: no generator in the repo; needs its original source/tool restored
   ```
   Until then the site is correct and the hand-outs are behind. This is the single biggest remaining gap.
2. **Decide the team-guide runtime/checkpoint count** (3 min/8 checkpoints in the old PDF vs 5 min/12
   checkpoints in the app and in `documents.ts:14`).
3. **Settle "voiced" claims** for the two films (subject-pages + guide-data), and add voice credits if the
   audio is the group's own.
4. **Fix the `?doc=undefined` class of bug if it reappears** when a new document is added without `print` — the
   guard exists at `print-page.ts:72`; keep it.

---

## 5. Checks run (computation only)

| Check | Result |
|---|---|
| `npm run check` (`tsc --noEmit`) | pass |
| `npm run build` (`vite build`) | pass |
| `npm test` (node --test, 100+ files) | **431 pass, 0 fail** (baseline on `8cfa7f2` was also 431/0) |
| Manifest/requirement file existence | 26 + 22 files, 0 missing |
| PDF page boxes | A3 poster 842×1191; brochure 2×842×595; A4 for the rest |
| PDF text audit | poster matches current science data; requirements/team-guide/video-script/pack flagged stale |
| PNG/ORA/MP4 structure | dimensions and layer counts match their claims |

**Not verified:** any visual/layout behaviour at 1366×768, 1920×1080 or on mobile; the rendered appearance of
the PDFs; and the provenance of the interview-film audio.

---

## Branch note

This session may only use `arena/bf18b9d9-the-day-of-the-dead`; creating `arena/polish-assets` is not possible
from here. The branch was therefore **rebased onto `arena/reorg-three-modes` head (`8cfa7f2`)** so that the work
sits exactly where the requested branch would have started, and it is pushed as that same branch. If the
integrator wants the literal `arena/polish-assets` ref, it can be created from this branch tip without changes.
