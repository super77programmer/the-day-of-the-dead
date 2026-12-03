# Cross-test report: mode transitions, public documents, full-suite gate

**Branch:** `arena/fdb77a23-the-day-of-the-dead` (session branch, never merged, no PR, no deploy)
**Base:** `6366c2f` (branched from `arena/reorg-three-modes`)
**Scope:** cross-test of the whole site. Entry flow in `src/main.ts` is integrator-only: it was **read and tested, not edited**.

---

## 1. Summary

| Gate | Result |
|---|---|
| `npm run check` (tsc, strict) | **Green** (exit 0) |
| `npm test` (full suite, same command as CI) | **Green**: 596 tests · 592 pass · 0 fail · 1 skip · 3 todo |
| `npm run audit:world` | **Green** |
| `npm run build` | **Green**. One existing warning: `runtime` chunk 558.9 kB against the 550 kB limit (warning only) |
| Public PDF audit (18 files, 55 pages) | **0 Arabic**, 0 junk strings, 0 broken links |
| Raster content of PDFs (38 images ≥ 250 px, visually scanned) | **0 Arabic** |
| OOXML (`story.docx`, `presentation.pptx`) | 0 Arabic, 0 broken internal relationships |

Fixes made on this branch (only the test gate was changed; no site behaviour was changed):

1. `package.json`: the `test` script now runs with `--max-old-space-size=4096`. This fixed a V8 out-of-memory abort in `tests/plaza-band.test.mjs`, which was the one failing test at the start of the session (see finding F1).
2. New tests and tools (listed in section 6).

No bug outside `src/main.ts` was found that was clear enough to fix in this session. Everything else is reported below.

---

## 2. Mode transitions (jsdom, real `src/main.ts`)

The real entry module now boots under jsdom. Only browser APIs jsdom lacks are stubbed (`tests/helpers/main-jsdom.mjs`). `?no3d` keeps WebGL off, so the reading-view fallback is exercised deterministically.

`tests/mode-controller-jsdom.test.mjs` (10 tests: 7 pass, 3 `todo`), and `tests/mode-deeplink-jsdom.test.mjs` (1 pass).

| Transition | Verified |
|---|---|
| Boot | Chooser shown first; three modes in order (`academic-tour`, `free-roam`, `data-files`); `body[data-mode]` empty; Data / Files hidden |
| Chooser keyboard | ArrowDown/ArrowUp wrap; Home and End jump |
| Data / Files from chooser | Opens; site menu hidden while open; close returns to chooser and restores the menu |
| Data / Files content | 7 subject sections; every Download/Watch link resolves to a file under `public/` |
| Free Roam (no 3D) | Experience and reading view shown; no error banner; mode `free-roam` |
| Academic Tour (no 3D) | Announces the reading-view fallback; mode `academic-tour` |
| Deep link `?mode=data-files` | Opens Data / Files directly; chooser and menu hidden |
| Rally entry | Iframe loads `/maths-rally.html?tour=…`; the 2D fallback `/math-bridge.html?tour=academic` exists; CD insert routes by mode |

The rally modal itself (CD insert, rally iframe, scoring) is **not** exercised end to end. The CD is only reachable after a 3D visit, and no 3D is available in jsdom. The rally is covered statically and by the existing `mathsrally-*` and `ps5-*` suites.

### Defects found by the mode tests (kept as `todo`, in `src/main.ts`, owner: integrator)

**M1. Closing Data / Files from the in-world Menu drops the mode.** *Severity: medium.*
`src/main.ts:1971-1972` (`dfClose`) calls `setTourMode(null)` on every close. When Data / Files was opened from inside a world (Free Roam or Academic Tour, via `#menu-button` → `#menu-data-files`), the world comes back but `body[data-mode]` is `''`, and `tourMode` is `null`.
Reproduced in jsdom: Academic Tour → Menu → Data / Files → close → mode `''` (expected `academic-tour`).
Consequence: the CD-insert handler (`src/main.ts:198`) checks `tourMode==='academic-tour'`. After this round trip, a student who inserts the CD gets the standalone PS5 game instead of the academic rally modal.
Suggested fix: in `dfClose`, restore the previous mode when `dataFilesFromWorld` is true (remember it in `startDataFilesMode`), and only call `setTourMode(null)` for the chooser path.
Test: `tests/mode-controller-jsdom.test.mjs`, "Data / Files opened from the in-world Menu…" (`todo`). Remove the `todo` once fixed.

**M2. Data / Files lists `presentation.pdf` under no subject.** *Severity: low–medium.*
`src/main.ts:1949` declares `Presentation PDF`, but no subject filter in `renderDataFiles` matches it (its label contains none of the keywords). The Presentation PDF is therefore not reachable from the Data / Files panel. It is still linked from a requirement step.
Suggested fix: add a subject match (for example `english` or `guide`) for presentation.
Test: "every listed asset is in the list at least once" (`todo`).

**M3. Two assets are listed under two subjects.** *Severity: low.*
- `story.pdf`: "Short story: The Lantern on the Marigold Bridge" matches Mathematics (`bridge` in the math regex, `src/main.ts:1966`) and English (`story`).
- `teacher-guide.pdf`: matches English (`guide`) and Social Studies (`teacher`).
Suggested fix: give each asset an explicit `subject` field instead of keyword regexes.
Test: "no asset is listed under two subjects" (`todo`).

**M4. Focus is left on the hidden chooser after a mode switch.** *Severity: low, a11y. Observed in jsdom, not verified in a browser.*
After Free Roam or Academic Tour, `document.activeElement` is still a `.mode-btn` inside `#mode-chooser`, which becomes `hidden`. Browsers drop focus from hidden elements, so keyboard users may land on `body`. Suggested fix: move focus to the first control of the new view (for example `#experience` or the reading view heading) once the cross-fade completes.

**M5. Deep-link and chooser paths are otherwise consistent.** Not a defect. Recorded so the integrator does not change them by accident: the no-3D fallback always goes to the reading view with `#world-error` hidden unless 3D actually failed.

---

## 3. Public document audit (PDF, OOXML, Arabic, links)

`tools/audit-public-documents.py` (new, read-only; needs `pip install pypdf`, Pillow optional). Run:

```
python3 tools/audit-public-documents.py          # report
python3 tools/audit-public-documents.py --json   # machine-readable
```

### Results

- **PDFs:** 18 files, 55 pages. Text layer checked page by page: **0 pages with Arabic**, 0 pages empty, 0 junk strings (`undefined`, `NaN`, `[object Object]`, `lorem`, `TODO`, `XXX`, `FIXME`).
- **PDF link annotations:** 2 external, both in `public/project/sources.pdf` page 4 (`selfhelpgraphics.com`, `kqed.org`). Syntax checked. **Not fetched:** the sandbox allows only GitHub, npm and PyPI.
- **OOXML:** `public/project/story.docx`, `public/project/presentation.pptx`. 0 Arabic parts; 0 broken internal relationships (an earlier version of the audit reported 79 false positives from unnormalised `../` targets; fixed in the tool).
- **Literal asset references** in `src/`, `docs/`, `tools/`, `scripts/`, `tests/`: 0 missing.
- **Template-literal references** (26): all resolved to real values by `tests/site-asset-links.test.mjs`, which imports `documents.ts` and `subject-pages.ts` and checks every path they build.
- **Text sources** (`src/`, `public/`, `docs/`, `tools/`, `scripts/`, `tests/`, `specialist-notes/`, root HTML): 0 files with Arabic.

### Raster content (not covered by the text layer)

Pages of the PDFs contain 98 embedded raster images in total. Presentation slides 3, 5–9, the German comic, the French interview frames, the research cover, the science poster artwork and the CD proofs are all raster in part. I extracted the 38 images ≥ 250 px to scratch space, assembled contact sheets, and scanned them visually. **No Arabic script appears in any of them.** The scan was visual only (no OCR is installed here); the smallest decorative fragments (under 250 px) were not scanned individually.

### Text layer

Every page of every PDF was extracted as text and scanned. The German comic dialogue (raster) is German and was not altered.

---

## 4. Full-suite run

`npm test` (same command as CI) on the branch after the fixes, about 10 min on this 2-CPU sandbox:

- 596 tests · **592 pass** · **0 fail** · 1 skip · 3 todo
- The skip is `site-asset-links` › PDF gate. It runs only when `pypdf` is importable. With the venv on `PATH` it passes 4/4 (checked separately).
- The 3 todo items are defects M1–M3 above. They report as "not ok … # TODO" and do not fail the build.

CI note: the `npm test` script now includes `--max-old-space-size=4096`. CI runners have more memory than this sandbox, so the flag is harmless there.

---

## 5. Findings outside the entry flow

### F1. World creation leaks memory across calls (test OOM root cause; perf-relevant) — *not fixed, owner: world/perf*

`createNeighborhood(scene)` (`src/world/neighborhood.ts`) retains about 200 MB of heap per call, even after `scene` is dropped and a full GC has run. Evidence (`node --expose-gc`, 6 calls): live heap grows 707 → 908 → 1109 → 1309 → 1509 → 1709 MB, and a `WeakRef` to the scene is still alive after GC. Calling `releaseCharacterLife(scene)` (the `lives` registry in `src/world/anatomy.ts`) does not free it, so that registry is not the sole anchor. The anchor was not isolated (a heap snapshot is needed).

In the browser the world is built once per page load (`src/world/runtime.ts:85`), so this does not hit students directly. It is still a leak in a path that the runtime `dispose()` is meant to clean up, and it is what made `plaza-band.test.mjs` (8 worlds in one process) exceed V8's default heap.

Action: the test gate now gives the test process a 4 GB heap (`package.json`). Root-causing the retention is recommended before any code path rebuilds the world at runtime.

### F2. Bundle chunk over the warning limit — *informational*

`runtime` chunk is 558.9 kB (limit 550 kB, `vite.config.ts` `chunkSizeWarningLimit`). The build still succeeds.

### F3. Stale finding, closed

The earlier specialist note (`4-school-content-assets.md`, B2) reported that the print index produced `?doc=undefined` links. In the current `src/academics/print-page.ts` the link is guarded by `d.print ?`, so it does not occur. No change needed.

---

## 6. Files on this branch

New:

- `tests/helpers/main-jsdom.mjs`: boots the real `src/main.ts` under jsdom (`?no3d` or a deep link), with a shared `close()` that stops GSAP ScrollTrigger so the process can exit.
- `tests/mode-controller-jsdom.test.mjs`: mode transitions, Data / Files, Free Roam, Academic Tour, rally entry.
- `tests/mode-deeplink-jsdom.test.mjs`: `?mode=data-files` deep link.
- `tests/site-asset-links.test.mjs`: literal and run-time asset links, Arabic in text sources, PDF/OOXML gate.
- `tools/audit-public-documents.py`: read-only PDF/OOXML audit (Arabic, junk text, annotations, relationships, literal refs).
- `specialist-notes/xtest.md`: this report.

Changed:

- `package.json`: `test` script heap flag (see F1).

Not changed: `src/main.ts`, student names, public credits, any PDF or image.

---

## 7. Limits of this check

- **Browser pass added (section 8).** Headless Chromium now runs (via `@sparticuz/chromium` + `playwright-core`, SwiftShader WebGL). Layout was checked for the chooser, Free Roam, Academic Tour, Data / Files and the rally page at 1366×768 and 1920×1080. M4 (focus after hide) was **not** re-checked in the browser. The rally iframe was checked only as a standalone page, not as a modal from inside the world.
- **No WebGL.** The 3D flow (Playroom, CD insert, rally from the world, World of the Dead) was not run. The no-3D fallback and the rally files were checked.
- **External links were not fetched** (sandbox allow-list). Only their syntax was checked.
- **Raster images were checked visually**, not with OCR.
- **The film test** (`tests/project-requirements.test.mjs`) calls `ffprobe` when it is installed and falls back to a built-in MP4 check when it is not. This sandbox has no ffprobe, and the file passes 5/5 on the fallback. CI still installs ffmpeg, so the ffprobe path runs there.

---

## 8. Browser pass (error hunt, session `b16e8df`)

Method: Playwright driving headless Chromium, `?` none, with a console, page-error, failed-request and HTTP ≥ 400 collector. Probes live in `.tmp/browser/` (gitignored). The `#loading` flag was read as `hidden`. Screenshots are in `.tmp/shots/`.

| Flow | Viewport | Result |
|---|---|---|
| Chooser | 1366×768 | Renders. No console, page or network errors. |
| Free Roam | 1366×768 | Mode `free-roam`, chapter `street`, HUD "1 of 9 · Social Studies". `#loading` cleared within 3 s. Heap 368 MB, flat over 20 s. |
| Free Roam, resize | 1366 → 1920 → 1366 | No errors. The WebGL buffer follows the adaptive draw-budget tier (about 1066×600), not the raw viewport. Expected under SwiftShader. |
| Academic Tour | 1366×768 and 1920×1080 | Chapter reaches `playroom`, HUD "7/24 · Playroom", `#loading` cleared, no page errors. The playroom renders correctly at 1920. |
| Data / Files | 1366×768 | Opens with the world hidden and 0 canvases. The subject list renders. No errors. |
| Rally page (`/maths-rally.html?tour=academic`) | 1366×768 | Title "The Night the Bridge Forgot — Maths rally". Canvas present. No errors. |

### Corrections to this report

- **Retracted:** an earlier note said Free Roam `#loading` stayed visible after 30 s. That was a misread of the probe flag. It clears within 3 s.
- **Not a bug:** one Academic Tour screenshot at 1366 (30 s) showed the town with the "1/24 · Town Entrance" HUD while the chapter already read `playroom`. A re-run at 40 s shows "7/24 · Playroom", consistent. This was a transitional frame during the tour's jump, not a state mismatch. It was not reproduced.

### Environment-only items (not site bugs)

- The 🎮 emoji in the playroom hotspot label (`src/world/neighborhood.ts:235`, `src/main.ts:1243`) renders as a box. The sandbox has no emoji font. It needs a visual check on a real machine.
- Page screenshots under SwiftShader can take more than 30 s. The probes use a 150 s screenshot timeout.
- Dynamic resolution drops to about 0.55× under SwiftShader (`src/world/runtime.ts`, `budget.sample`). This is the designed adaptive tier.

### Open items

- **Plaza-band anchor:** still under investigation. No conclusion yet.
- **M1 (Menu → Data / Files drops the mode)** remains as the `todo` defect in section 2. It was not re-run in the browser.
- **Confirmed bugs this round:** none new. No code fix or failing test was added in this pass.
- **Not checked:** rally modal from inside the world, CD insert, World of the Dead, and memory across town → rally → town loops (the rally modal needs a 3D visit with the CD route).
