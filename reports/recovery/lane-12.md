# Lane 12 — Academic Tour Acceptance Audit

- **Overall:** PARTIAL (scoped technical invariants pass)
- **Branch:** arena/493a52c5-the-day-of-the-dead
- **Base commit:** d367319458bd19314a7159252eabf3046a973292
- **Generated:** 2026-12-03T22:31:19.777Z

## Summary

- 9/9 Academic Tour exhibit ids have exact registry matches.
- Poster and in-world anatomy data/model agree on 18 labelled skeletal parts.
- Mathematics uses `public/project/route-graph.pdf`, the available six-function route graph; no separate classroom window-chart source was identified.
- The ICT CD inspection shows front/back artwork and Academic Tour Insert opens DDE 6 Teacher Mode.
- Data / Files preserves the previous world route when opened in-world.
- Theater and closing-video dialogs keep Escape inert; only their explicit Continue / End controls advance, preventing accidental tour progression.
- Visual evidence: 5 application screenshots and 3 curated images.

## Acceptance checks

| Check | Status | Detail |
|---|---|---|
| display-assets-and-artwork | PASS | 9/9 exhibit ids have an exact registry match; 0 source/preview files are missing. Every entry needs visible alt text, and physical boards load their registered artwork. |
| anatomy-18-parts | PASS | The source data contains 18 unique labels; acceptance requires all 18 poster labels, one selectable in-world mesh per label, and consistent on-screen copy. |
| math-route-graph | PASS | /project/route-graph.pdf and its rendered preview are registered to Mathematics as a route graph. The repository identifies this as the six-function route graph. |
| dedicated-classroom-window-chart | PARTIAL | No separate dedicated classroom window-chart source is identified. The available route graph is recorded accurately and is not treated as proof of that distinct deliverable. |
| science-poster-display | PASS | The source poster and Step 7 PDF are checked in; the Anatomy display links to the rendered poster preview and its 18-part model inventory. |
| ict-disc-and-dde6-handoff | PASS | The ICT display uses the finished disc; CD inspection shows both cover sides; Academic Tour Insert opens DDE 6 Teacher Mode and only a completed drive advances the tour. |
| tour-exhibits-vs-study-game | PASS | The Academic Tour sets exhibit visibility through its own flag, separate from the study-game challenge mode. |
| data-files-world-return | PASS | In-world entry snapshots the previous route and closing Data / Files restores it rather than always returning to the initial chooser. |
| standalone-maths-rally | PASS | The maths rally and archived 2D bridge remain separate entry points; Academic Tour CD Insert is reserved for DDE 6. |
| theater-video-escape-policy | PASS | Decision: Escape is intentionally inert in the theater and closing-video dialogs. It does not close or advance either step; the explicit Continue / End Academic Tour controls advance, with an accessible status announcement on Escape. |
| visual-qa-evidence | PARTIAL | 5/5 named application screenshots and 3/3 curated visual assets are present. Captures are software-rendered browser evidence, not RTX 5050/performance QA or a complete 24-stop visual pass. |
| official-classroom-rubric | BLOCKED | The complete official classroom rubric/task-sheet pack is unavailable or incomplete. This is an evidence-based content review, not rubric certification. |

## Evidence files

| File | Dimensions | Purpose | SHA-256 |
|---|---:|---|---|
| `reports/recovery/visual-qa/lane-12/academic-tour-entry.png` | 1366×768 | Application screenshot · Initial chooser | `461260185638974758990d088f883b3ac604e0474644b038fa5846d0703d1782` |
| `reports/recovery/visual-qa/lane-12/academic-tour-world.png` | 960×540 | Application screenshot · Playroom / Academic Tour world | `cb6134a44beda3857e375c34a694d95b74fe051384c7d0cdef15d4370657672e` |
| `reports/recovery/visual-qa/lane-12/academic-tour-data-files.png` | 1366×768 | Application screenshot · Data / Files catalogue | `d815480c1420781585162e664f7d26bd2e115feaa37b60cba2d1104207fb503b` |
| `reports/recovery/visual-qa/lane-12/academic-tour-game-disc.png` | 760×540 | Application screenshot · CD inspection modal | `6d8fcccea44072c085cb2028396b140c7612a49fa617895359936f6bb8f4dc10` |
| `reports/recovery/visual-qa/lane-12/academic-tour-dde6-teacher-mode.png` | 936×540 | Application screenshot · DDE 6 Teacher Mode bridge view | `95479066273d0062caa5e6e7545af39508c8eea3fed86f13eff96b67327eea36` |
| `reports/recovery/visual-qa/lane-12/lane-12-math-route-graph.png` | 1600×641 | Rendered PDF page-one preview · six-function route graph | `833ee17f55c7a0440398bdafdfe9ac2a7abfb21578f79a141cde7e3f25229fbb` |
| `reports/recovery/visual-qa/lane-12/lane-12-science-poster.png` | 1132×1600 | Rendered PDF page-one preview · science poster | `9edb5cf3be39cac7d79ab093cf55ebc5c74938123f1a45b50c20a511c459bcaf` |
| `reports/recovery/visual-qa/lane-12/lane-12-ict-game-disc.png` | 1417×1417 | Group game-disc artwork copied for visual review | `504aace35620a1224a28378d90853e8628f2e661cace926785b12e76b5e4d695` |

Browser screenshots are Playwright Chromium captures using software SwiftShader. They verify only the listed UI states; they are not RTX 5050 hardware/performance results, a full 24-stop visual pass, or a complete in-browser DDE 6 drive. Curated PDF/artwork previews are visual assets, not browser screenshots.

## Validation runs

| Command | Result | Notes |
|---|---|---|
| `npm run check` | passed | TypeScript check completed without errors. |
| `node --test tests/academics.test.mjs tests/mode-controller-jsdom.test.mjs tests/phase14-three-modes-and-perf.test.mjs tests/lane12-exhibits.test.mjs` | passed | Focused Academic Tour routing, DDE 6 gate, world return, exhibits and anatomy suite. |
| `npm run build` | passed-with-warning | Production build succeeded; Vite reported the 550.29 kB Three.js chunk just over its configured warning threshold. |
| `npm run verify` | failed-at-world-audit | Lantern Court / Patio de los Faroles hotspot was reported non-standable, unreachable, with zero exits. |
| `npm run audit:budget` | failed-with-nine-living-world-breaches | Breaches: artisan-quarter geometry 2788.9/2400 KB; street-north geometry 2087.9/830 KB; family-avenue 62/55 draws and 1144.6/380 KB; crossing 28/25 draws and 446.8/120 KB; actors 10888/9600 instances; Detail lane 90/60 draws and 1085.1/800 KB. All afterlife budgets held. |
| `npm test` | timed-out-after-900-seconds | The full suite did not finish. The earlier run showed unrelated test errors; the stale Academic Tour assertion was then fixed and the focused 48-test suite passed. Repository-wide status is not a pass. |

## Open items

- Confirm whether a separate classroom window-chart deliverable exists; only route-graph.pdf is identified in this repository.
- Obtain the complete official classroom rubric/task-sheet pack before making any rubric-compliance claim.
- Capture the complete visual plan on RTX 5050 hardware; current Playwright evidence uses software SwiftShader.
- Complete the DDE 6 bridge drive in browser QA; the current browser run verified Teacher Mode and the incomplete-exit gate, while the completion-gate regression is covered by focused tests.
- Resolve the living-world budget breaches and Lantern Court reachability audit, then rerun repository-wide verification.

**Lane 12 PARTIAL:** 0 scoped hard-check failure(s); 3 partial/blocked item(s).
