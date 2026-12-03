# Lane 4 — School content assets (Math, English, Social Studies, French, German, ICT, Biology & Chemistry)

**Report only.** No application source, `documents.ts`, or shared data was edited. Nothing pushed, no PR,
no deploy. Work done on `arena/bf18b9d9-the-day-of-the-dead` (HEAD = `b19601b`, identical to the tip of
PR #37 `arena/38ab2959-the-day-of-the-dead`).

## 0. Evidence base and what was actually available

| Item | Status |
|---|---|
| PR #37 `arena/38ab2959-the-day-of-the-dead` | `b19601b98beb791b2669f0e484fdfb5b73d942dd` — equals my branch HEAD, so all `file:line` citations below apply verbatim to my workspace tree. |
| PR #38 `arena/e2197837-the-day-of-the-dead` | `934a924bc6ea9a5b293cbe5066054ee142082693`, fetched read-only into `refs/remotes/evidence/pr38`. Cited as `PR38:<path>:<line>` (line numbers verified with `git show evidence/pr38:<path> | grep -n`). |
| Integration branch `arena/bbaf0f9b-the-day-of-the-dead` / `arena/reorg-three-modes` | **Not pushed.** `git ls-remote --heads origin` has no such ref. Nothing to compare. |
| Clone | Shallow (1 commit per branch), so no merge-base; tree-to-tree diffs used instead (`git diff b19601b evidence/pr38`, 108 files). |

Method: full-tree asset resolution (`/project/*`, `/academics/*`, documents/requirement/download tuples)
on both trees; binary-level checks of every shipped PDF/PNG/ORA/MP4/VTT; targeted test runs on throwaway
`/tmp` copies of each tree (jsdom installed there only; repo untouched).

**Headline:** at file level there are **no missing downloads today** — every literal path in
`documents.ts`, `subject-pages.ts`, `project-requirements.mjs`, `panels.ts`, `print-page.ts`,
`team-guide.ts`, `project-requirements-ui.ts`, `world-study-ui.ts` resolves on both branches (PR37: 23
names, PR38: 28 names, 0 missing). The real gaps are **requirement-text conflicts, unlabelled/undocumented
deliverables, stale copy, and unverifiable "voiced" claims** — not absent bytes.

---

## 1. Actual bugs and defects (evidence-backed)

### B1 — Student names are not consistently preserved on PR #37 (fixed mostly, not fully, on PR #38)
Canonical roster: `src/academics/data.mjs:91-99` → `Malek Wessam`, `Kareem Mokhless`, `Ahmad Rami`,
`Kareem Hazem`, `Omar Hani`, `Maya Tamer`, `Sara Kadry`.

- `src/academics/guide-data.mjs:9` — `defaultSpeakerNames=['Ahmed Ramy','Karim Mokhles',…]`
  (`Ahmed Ramy` ×5, `Karim Mokhles` ×3 in my tree; `Kareem Mokhless` ×25, `Ahmad Rami` ×11).
- These names are what Presentation Mode renders: `src/academics/team-guide.ts:7,23`.
- `tests/academics.test.mjs:95` **enshrines** the wrong spellings:
  `const order=['Ahmed Ramy','Karim Mokhles',…]`.
- Same UI: `src/academics/panels.ts:103` prints `Kareem Mokhless`, so one screen can show two spellings of
  one student.
- PR38 corrected the roster order and spelling (`PR38:src/academics/guide-data.mjs:8-15`) and raised the
  counts to `Ahmad Rami` ×25 / `Kareem Mokhless` ×35 — but **one leak remains**:
  `PR38:src/adventure/data.mjs:23` `fullName: 'Ahmed Ramy'`.

**Fix:** take PR38's `defaultSpeakerNames`; fix the single `adventure/data.mjs` leak; update
`tests/academics.test.mjs:95`. Cost: 3 lines.

### B2 — Dead "Print view" links on the documents print index (both branches)
`src/academics/print-page.ts:64` renders the index with an unconditional print link:
`…href="/documents.html?doc=${d.print}"…` for **every** `documents` entry.
- `documents.ts:7` (`car-road`) has no `print` → `/documents.html?doc=undefined`.
- `PR38:src/academics/documents.ts:13` (`reflection`) likewise has no `print` → same dead URL.
The Documents panel itself is correct (`panels.ts:104` guards `d.print`), so only the print index is
affected; clicking reloads the index, which looks like a broken button.

**Fix:** in `print-page.ts:64`, emit the print link only when `d.print` is set (matching `panels.ts:104`).

### B3 — PR38 calls the German film "silent" while shipping an audio track
- `PR38:src/academics/subject-pages.ts:144` — *"Use this **silent** captioned animation slot or record
  Malek & Karim…"*.
- `PR38:public/project/interviews/de.mp4` **has** an audio track (MP4 handler `soun` ×1, `mp4a` ×1;
  46.38 s, 960×540). PR37's `de.mp4` had none (`soun` ×0, `mp4a` ×0; 57.50 s).
- Contradicted by `PR38:documents.ts:9` ("voiced German report") and
  `PR38:guide-data.mjs:153` ("Shot 08 · Voiced German Interview").

**Fix:** one sentence in `subject-pages.ts:144` once the provenance question (H1) is settled.

### B4 — PR38 simultaneously says student recordings are "pending" and "voiced"
- `PR38:src/academics/subject-pages.ts:124` — *"Captioned journalist–tourist animation. **Student dialogue
  recordings are pending on the site**…"*
- `PR38:documents.ts:8` — *"The **voiced and captioned** journalist–tourist dialogue in French…"*
- `PR38:guide-data.mjs:149` — *"Shot 07 · **Voiced** French Cultural Interview"*.

Both cannot be true. Either the mp4 audio is the group's finished dialogue (then line 124 is wrong and
credits are missing — B5), or it is a placeholder voice (then `documents.ts:8` and `guide-data.mjs:149`
claim a placeholder is completed). This is exactly the "do not claim placeholders are completed" failure
mode, and the repo cannot settle it by itself.

### B5 — No credit metadata for the film voices
There is no `voiced by` / speaker-credit field anywhere in `src/academics/` (grep: 0 hits). The only
attribution is prose in `PR38:documents.ts:9` that ties the German film to *"Malek Wessam & Kareem
Mokhless's voiced German report"*, and `PR38:guide-data.mjs:153` (`speaker: 'Malek Wessam & Kareem
Mokhless'`). If the audio is synthetic or recorded by someone else, that is a false credit — a
name-preservation violation. Existing credit lines that **are** correct and must survive integration:
`data.mjs:224` (comic authors) and `data.mjs:292` (`© 2026 Class 10E project group`).

**Fix:** add an explicit `voices:[…]` credit to the German/French document entries and a matching line in
the PDFs, or drop the "voiced" wording.

### B6 — The German film is silently promoted over the required comic
Brief: *German film is bonus; comic remains required.* Evidence that neither branch says this:
- `grep -rin bonus src docs` → **zero** hits about German/films on both trees (only the maths cubic bonus).
- `PR38:documents.ts:9` puts the film and captions **first** in `files:[…]`, comic PDF last.
- `PR38:documents.ts:21` (groupTasks): *"…verify the French (Maya) and German (Malek) reporter-and-tourist
  interview films against the written scripts and **keep the German comic as supporting material**."*
  This explicitly demotes the required artefact to optional.
- `PR38:project-requirements.mjs:6` is ambiguous: checks list *"Two captioned journalist–tourist animations
  and a separate German comic"* with no required/bonus distinction.

On PR37 the same ambiguity exists less sharply: `documents.ts:9` lists only `german-interview.pdf`, while
`project-requirements.mjs:6` lists `interviews/de.mp4` as a step file.

**Fix (small, high value):** keep the comic PDF as the primary required file, label the film
`Bonus (optional)` in `documents.ts`, and rewrite `groupTasks` line 21 to "the comic is required; the film
is a bonus".

### B7 — "English short story removed, replaced by video/presentation" is **not implemented on either branch**
Green tests do not show this was done; the story is still a first-class, downloadable, required deliverable:

| Touch point | Evidence (my tree / PR38) |
|---|---|
| Documents card | `documents.ts:4` (`story.docx`, `story.pdf`, `print:'story'`) — identical `PR38:documents.ts:4` |
| Requirement step 1 | `project-requirements.mjs:2` "Write the game story" — identical `PR38:project-requirements.mjs:2` |
| English subject downloads | `subject-pages.ts:17` (`story.docx`, `story.pdf`); `PR38` line 17 unchanged |
| Read/world exhibit | `world-learning-data.mjs:6` (`id:'story'`), `:67` splices `storyPages` into the exhibit |
| Print builder | `print-page.ts:51` (`story` in `builders`) |
| Presentation Mode | `guide-data.mjs:33` English checkpoint; `PR38:guide-data.mjs:33` English checkpoint |
| Classroom station | `PR38:src/academics/classroom.lessons.ts:38-47,120` (story folios use `/academics/story-*.jpg`) |
| Assets | `public/project/story.docx` (40,900 B, valid OOXML, 17 entries, ~1,481 words incl. analysis), `story.pdf` (5 pages, A4) — both branches |
| Test that locks it in | `tests/academics.test.mjs:49-58` (`storyWordCount>=900`, named characters) — identical `PR38` |
| PR38's own video-script source still demands it | `PR38:docs/group-recording.md:83` *"Assemble the English Word story … Keep hand-in evidence together"*, and that file **is** the source of the shipped `video-script.pdf` (`PR38:tools/build-school-pdfs.sh:26`) |

So PR38 shipped a build script that regenerates `video-script.pdf` telling students to hand in the story
that the brief says was removed. Integration must not remove `story.*` from `documents.ts` alone: that
would 404 eight other places (and the `story.docx`/`story.pdf` hand-in evidence would vanish from the
printed checklist), while leaving Presentation Mode and the exhibit talking about a story the site no
longer offers.

**Recommended atomic removal set (integrator):** `documents.ts:4`; `project-requirements.mjs:2`; renumber
steps; `subject-pages.ts:16-18` (summary/facts/downloads) and the `english-*` read sections;
`panels.ts:71` (`exhibitSections.english`); `guide-data.mjs:33` (replace with promo/presentation beat);
`world-learning-data.mjs:6,67`; `print-page.ts:51`; `classroom.lessons.ts` story station; `documents.html`
meta description; `tests/academics.test.mjs:49-58`; `tools/build-story-docx.py`,
`tools/build-deliverables.mjs:23`, `tools/export-academics.mjs`; `docs/group-recording.md:83,85` then rebuild
`video-script.pdf`. Alternatively keep the story and fix the brief — today's repo is internally consistent
about the story, and removing it is the larger change.

### B8 — The replacement half ("presentation") is not downloadable from Project Documents
Both branches ship `public/project/presentation.pptx` (765,431 B) and `presentation.pdf` (1,708,048 B).
`presentation.pptx` is linked only from a requirement step (`project-requirements.mjs:9` in PR37 /
`PR38:…:9`), never from `documents.ts` on either branch, and PR38's new promo card
(`PR38:documents.ts:12`) lists only `video-script.pdf`, `group-recording-pack.pdf`, `requirements.pdf`.
So "story replaced by video/presentation" would leave the **presentation** reachable only three clicks deep
in Walkthrough. Add it to the promo/document card.

### B9 — PR38 still ships PR37's silent canvases in one place? (no) — but the film swap is undocumented
Nothing contradicts the swap in the repo: PR38's films are new binaries with audio, and no changelog line
mentions them. `docs/completion-release.md` is unchanged. If the integrator takes PR38's binaries, record
who produced the audio (B5) at the same time.

---

## 2. Conflicting requirement text (pick one source of truth)

| # | Topic | PR #37 (my tree) | PR #38 | Consequence |
|---|---|---|---|---|
| C1 | Talk length | `guide-data.mjs:5` docstring "**under three minutes**"; `tests/academics.test.mjs:101` asserts `totalSeconds()<180`; 8 sections | `PR38:guide-data.mjs:105` paces 3/5/8 min, `totalSeconds()==300`; `PR38:tests/academics.test.mjs` asserts `==300`; 12 sections | Two different assessments. PR38's own docs target a **4:20–4:50** video (`PR38:docs/group-recording-production.md:3`), a third number. A student following the print Team Guide and the video script gets different runtimes. |
| C2 | Step count | 8 entries (`1…7` + `End product`) | 10 steps (`PR38:project-requirements.mjs:2-11`) | `docs/completion-release.md:7` still says "the **seven-step** task hub" on both trees. Also printed `requirements.pdf` is generated from these steps (`tools/build-school-pdfs.sh:21-32`), so the PDF changes shape between branches. |
| C3 | Embalming content | 9 named materials + 6 procedural steps (`data.mjs:361-386`); test `tests/academics.test.mjs:90-91` | 3 conceptual role groups + 4 generic steps (`PR38:data.mjs:361-377`); test `PR38:tests/academics.test.mjs:87-92` | Cannot both ship. Poster binaries were rebuilt accordingly (`science-poster.pdf` 291,580 B → 468,822 B). Whichever wins, regenerate the poster with `tools/build-science-poster.py`; the PR38 text is safer re: "no practical procedure", the PR37 text is what the chemistry syllabus (formaldehyde/methanol/phenol/humectants) actually names. |
| C4 | Embalming framing | "Embalming is **not part of** Día de Muertos" (`data.mjs:362`) | "Professional preservation is a **separate science topic**" (`PR38:data.mjs:362`) | Both are defensible; tests lock different strings (`/not part of Día de Muertos/` vs `/separate science topic/`). |
| C5 | Skeleton count | requirement step 7: "more than ten parts (**sixteen selectable in game**)" (`project-requirements.mjs:8`) vs 18 bones in `data.mjs:317-336` and "18 labelled" (`subject-pages.ts:30`), "labels eighteen" (`guide-data.mjs:33`) | `PR38:project-requirements.mjs:8` "**18 labelled** skeletal parts" | PR37's "sixteen selectable" is unsupported by any data. PR38's wording matches. |
| C6 | Required CD source pictures | step 6 requires "avatar, flower and candle" (`project-requirements.mjs:9`) | "bridge scene, calavera emblem and ofrenda" (`PR38:project-requirements.mjs:7`) | No avatar/flower/candle still-life exists in `public/academics/` (only `key-art.jpg`, `skull-emblem.jpg`, `ofrenda.jpg`, `street.jpg`, `cemetery.jpg`, `story-*`, `storyboard-*`), while `data.mjs:297` already describes the bridge/skull/ofrenda trio. **PR37's requirement is unsatisfiable as written; adopt PR38's.** |
| C7 | Films' status | "The films are captioned **silent animations. Your group supplies all speech**" (`project-requirements.mjs:6`) — true of PR37's binaries | "captioned **fallback** animations… Steps 8 and 9 require actual students speaking" (`PR38:project-requirements.mjs:6`) but "voiced" in `documents.ts:8-9` and `guide-data.mjs:149,153` | See B3/B4. Three statements about the same file. |
| C8 | German deliverable | Requirement lists both film and comic without ranking (`project-requirements.mjs:6`) | groupTasks demote comic to "supporting material" (`PR38:documents.ts:21`) | Violates "comic remains required". |
| C9 | Doc subject taxonomy | `subject:'german'` / `subject:'french'` exist only as cards + hidden tracks (`subject-pages.ts:32-35`); menu has 6 subjects, German only via `languages` (`site-menu.ts:33`) | Adds `subjectName:'English & Arabic'` (`PR38:documents.ts:12`) — a seventh label that is not a school subject in the brief | Label drift; a teacher looking for "German" in Read sees "Foreign Language". |

---

## 3. Verified manifest — what is actually on disk (both branches unless noted)

Technical checks were done on the bytes, not the copy.

| Subject | Files (public/project) | Verified |
|---|---|---|
| Mathematics | `math.pdf` (61,129 B), `route-graph.pdf` (19,875 B), `car-road-math.pdf` (197,749 B), `car-road-measurements.csv` (2,121 B), `current-3d-course.mp4` (276,887 B) | `math.pdf` 2 pages A4; CSV parsed by `tests/ps5-race-math.test.mjs:22`; route graph generated from `route-graph.mjs` and cross-checked numerically by `tests/academics.test.mjs:21-47`. No gaps. |
| English | `story.docx` (40,900 B), `story.pdf` (59,163 B), `presentation.pptx`, `presentation.pdf` | DOCX valid (17 entries, ~1,481 words), PDF 5 pages A4, site text 1,047 words (`story-pages.mjs`). **Still required** (B7). |
| Social Studies | `brochure.pdf` (5,833,302 B), `sources.pdf`, `research.pdf` | `brochure.pdf` 2 pages, 842×595 pt = **A4 landscape two-sided** ✔ matches "two-sided tri-fold". Timeline has 11 entries 1519→2021 with one source-less entry (1848), allowed by `tests/academics.test.mjs:65`. |
| French | `french-interview.pdf` (1,262,746 B), `interviews/fr.mp4`, `interviews/fr.vtt`, `interviews/fr.jpg` | PDF 3 pages A4. PR37 film: 960×540, 51.58 s, **no audio track**; PR38 film: 960×540, 42.71 s, audio track present. `fr.vtt` PR37 10 cues / PR38 8 cues (8 = one per interview turn). |
| German | `german-interview.pdf` (748,063 B), `academics/german-comic.jpg`, `interviews/de.mp4`, `interviews/de.vtt`, `interviews/de.jpg`, `interviews/dialogues.md` (PR38 only) | PDF 4 pages A4. PR37 film 960×540, 57.50 s, **no audio**; PR38 960×540, 46.38 s, **audio present**. `de.vtt` PR37 12 cues / PR38 8 cues. Comic authors credited at `data.mjs:224`. `dialogues.md` is the only asset in either tree not referenced by any source file (harmless, but unlinked). |
| ICT | `cd-front.png`, `cd-back.png`, `cd-front.ora`, `cd-back.ora`, `cd-proof.pdf`, `ps5-cover.png`; PR38 adds `game-disc.png` | **Exact**: front 1417×1417 px = 120.0 mm @300 ppi; back 1772×1394 = 150.0×118.0 mm — identical to `cdSpec` (`data.mjs` cdSpec) and to the printed claim. ORA files are valid ZIP/OpenRaster (`stack.xml` present, 6 and 7 PNG layers). PR38's `game-disc.png` is 1417×1417 ✔ matches its "1417 × 1417 px game disc" note (`PR38:documents.ts:10`). `ps5-cover.png` is 1024×1024 (screen asset, correctly not presented as a 300 ppi print file). |
| Biology & Chemistry | `science-poster.pdf`, `research.pdf`, `reflection.pdf` (46,504 B, both branches) | Poster **1 page A3** (842×1191 pt) on both branches — size claim holds; content differs (C3). `reflection.pdf` exists but is only linked from PR38's step 10 and a documents card — on PR37 it is an orphan-by-copy (documented in `project-requirements`? no) yet shipped. |

Presentation/print deliverables: `team-guide.pdf` 5 pages A4 (PR37, 1,059,485 B) vs 6 pages A4 (PR38,
218,451 B); `requirements.pdf` 26,479 → 39,358 B; `video-script.pdf` 26,520 → 55,433 B;
`group-recording-pack.pdf` 376,104 B (PR38 only, 8 pages A4).

---

## 4. Test evidence — including where a green suite proves less than it looks

Experiments were run on copies (`/tmp/t37`, `/tmp/t38`, plus mutated copies); the workspace repo was never
modified.

**E1. Both academic suites are green as shipped.**
`node --test tests/academics.test.mjs` → **12/12 pass** on PR37 and on PR38.

**E2. The asset test that looks like the manifest guard does not see films, captions, CSV or PPTX.**
`tests/academics.test.mjs:118-123` (identical on PR38) extracts
`'([\w-]+\.(?:pdf|docx|png|ora))'` — no `/`, so `interviews/fr.mp4` etc. never match — and `pdf/docx/png/ora`
only, so `.mp4`, `.vtt`, `.csv`, `.pptx` are invisible, and it only scans `subject-pages.ts` + `documents.ts`.
Proof: deleting **all four** `interviews/{fr,de}.{mp4,vtt}` from a PR38 copy leaves
`node --test tests/academics.test.mjs` at **12/12 pass**.

**E3. The suite *does* catch it elsewhere — do not read E2 as "unguarded".**
On the same mutated copy, with jsdom installed in `/tmp`:
`node --test tests/project-requirements.test.mjs` → **2 failures** (`all ten school steps…` fails with
`error: 'interviews/fr.mp4'`), and `node --test tests/classroom-journey.test.mjs` → **1 failure**
(`the classroom art and film controls point to checked-in student materials`,
`PR38:tests/classroom-journey.test.mjs:140-146`). Conclusion: the guard lives in three different files, so a
change to `documents.ts` alone gets no protection from the file whose name says "downloads".

**E4. The "voiced" claim is untested — a silent film passes the "valid downloadable captioned video" test.**
`PR38:tests/project-requirements.test.mjs:27-42` asserts h264, **960×540**, `40 s < duration < 90 s`, and that
every word of every interview turn appears in the `.vtt`. It never inspects audio streams.
Proof: replacing PR38's films with PR37's **silent** films (960×540, 51.58 s / 57.50 s, same captions) →
`node --test tests/project-requirements.test.mjs` **5/5 pass**. A silent placeholder with true captions
therefore satisfies the test that is supposed to prove the group delivered spoken work.

**E5. Binary integrity checks (all pass).** PNG dimensions vs `cdSpec`; ORA layer counts; PDF page counts and
page sizes (A3 poster, A4 landscape brochure); MP4 handler atoms (`soun`/`vide`/`avc1`/`mp4a`) and `mvhd`
durations. This is the only part of the asset story that is unambiguously good.

---

## 5. Unverified items / hypotheses (explicitly not claimed)

- **H1 (needs human ears).** PR38's film audio may be synthetic narration. The repo forbids it in
  `docs/creative-direction.md:161` and `:448` ("Do not generate or restore automatic narration. My group will
  handle narration") yet documents HeyGen "Jackson – Narration" stock voice elsewhere
  (`docs/assets.md:48`). An audio track exists; **whose voice it is, and whether it is French/German at all,
  could not be verified with the tools available** (no ffmpeg/ffprobe in the sandbox; byte-level container
  inspection only). If it is TTS, PR38's `documents.ts:8-9` + `guide-data.mjs:149,153` are false completion
  claims and the file must be labelled a placeholder.
- **H2.** Whether `science-poster.pdf` (PR38 rebuild) actually presents the 3-category model. Text extraction
  was not possible in the sandbox (no pdftotext/pypdf), and the PDF uses compressed object streams.
- **H3.** Whether the school brief's slot is 3 or 5 minutes (C1). Neither branch cites the teacher's rubric.
- **H4.** External source links in `data.mjs:6-17` (LA Times 2026-10-29, ABC10, KQED, USPS Postal Bulletin,
  UNESCO, OpenStax, CDC/NIOSH). Outbound network here is restricted to package/registry hosts, so reachability
  and citation accuracy are **not** verified. Structure is verified: every `timeline` entry's `source` key
  exists and every URL starts `https://` (`tests/academics.test.mjs:60-67`).
- **H5.** `requirements.pdf` / `video-script.pdf` page counts (object-stream compressed) — sizes suggest sane
  documents, but page count/MediaBox could not be read. They are regenerated by
  `PR38:tools/build-school-pdfs.sh` (`pandoc` + `xelatex`), which is not installed here.
- **H6.** PR38 `game-disc.png` is referenced in `documents.ts` and step 6; whether the 3D Playroom disc
  inspector actually uses it (`subject-pages.ts` `cdViewerHTML` still uses `cd-front.png`) was not checked —
  outside this lane's read-only evidence scope.

---

## 6. Integration recommendations (ordered; integrator applies, I do not)

1. **Adopt PR38's name spellings and silently retire PR37's.** Take `PR38:guide-data.mjs:8-15`; fix
   `PR38:src/adventure/data.mjs:23`; update `tests/academics.test.mjs:95`. Prevents two spellings of the
   same student in one presentation (B1).
2. **Do not remove the English story piecemeal.** Either leave it (repo is consistent today) or land the
   atomic removal set in B7, including `docs/group-recording.md:83,85` and a rebuilt `video-script.pdf`.
   Removing only `documents.ts:4` breaks the hand-in checklist and leaves Presentation Mode narrating a
   story the site no longer hosts.
3. **Label the German film `Bonus (optional)` and the comic `Required`** in `documents.ts:9` /
   `project-requirements.mjs:6` / `documents.ts` groupTasks line 21 (B6). This is the cheapest fix that
   matches the stated requirement.
4. **Resolve silent-vs-voiced before ship (B3/B4/B5).** Preferred: keep the group's honest framing
   (`subject-pages.ts:124` "recordings pending") and label both films as captioned canvases; if the audio is
   the group's real dialogue, add `voices:` credits to `documents.ts`, the PDFs, and
   `guide-data.mjs:149,153`, and delete the "silent/pending" sentences. Never leave "pending" and "voiced"
   in the same build.
5. **Pick C1 and C3 explicitly.** One length (and one place it is defined), one embalming model; rebuild
   `team-guide.pdf` and `science-poster.pdf` from the chosen data so the binaries cannot disagree with the
   site (`tools/build-deliverables.mjs` exists for exactly this).
6. **Fix the print index** (`print-page.ts:64`) to skip documents without `print` (B2).
7. **Give the replacement a real download.** Add `presentation.pptx` (and `presentation.pdf` if wanted) to
   the promo document card so the "video/presentation" replacement is actually downloadable from Project
   Documents (B8).
8. **Adopt PR38's step-6 and step-7 wording** (C5, C6): "18 labelled skeletal parts" and
   "bridge scene, calavera emblem and ofrenda". Both are supported by shipped assets; PR37's versions are
   not.
9. **Make the manifest machine-checkable.** Extend the test at `tests/academics.test.mjs:117-124` to parse
   `documents.ts`, `subject-pages.ts` **and** `project-requirements.mjs` tuples with a
   `(?:pdf|docx|png|ora|mp4|vtt|csv|pptx)` regex that allows `/`, then `access()` each path. Add to
   `PR38:tests/project-requirements.test.mjs:27-42` an audio-stream assertion (presence of `soun`/`mp4a`, or
   the decoded `ffprobe` audio stream) and a credits assertion. Both are ~20 lines and close E2/E4.
10. **Update `docs/completion-release.md:7`** ("seven-step") and any README copy once the step count lands
    (C2), and regenerate `public/project/requirements.pdf`.

**What must not happen during integration:** no invented videos, no "completed" labels for the student
recordings, no deletion of `story.*`/`german-comic.jpg`/`cd-*.ora` while their cards still point at them, and
no merge of PR38's 3-category embalming text with PR37's 9-material poster.

## 7. Boundaries observed
Read-only on both evidence branches; only this file written. No `documents.ts`, `subject-pages.ts`,
`data.mjs`, `guide-data.mjs`, tests, assets, PDFs or binaries were edited; no push/PR/merge/deploy; no
Drive/Vercel/Supabase calls; no purchases or credits. Test dependencies (jsdom) were installed **only** in
throwaway `/tmp` copies.
