# RECONCILE-PLAN.md

**Status:** Analysis only. No Codex changes are applied. I cannot see Codex's local files, so every Codex path below is a hypothesis to be confirmed by export.

**Arena branch:** `arena/reorg-three-modes` at commit `a1b390f` (PR #39, draft, open).  
**Arena checkout tests:** 431/431 pass, `tsc --noEmit` green, `vite build` green.  
**Preview:** `vite preview` of final `dist/` on `0.0.0.0:4173` (HTTP 200).

---

## 1. Purpose

Codex (the user's separate ChatGPT session) reports ~45 uncommitted local paths that GitHub lacks. This plan analyzes, per feature area, which files in Arena PR #39 and a potential `arena/maths-3d-game` branch overlap, where conflicts are likely, the safest merge order, what to take from Codex vs. keep from Arena, and a test plan. Nothing is merged, deployed, pushed except to `arena/reorg-three-modes`, and nothing is applied from Codex until reviewed.

---

## 2. Arena baseline (PR #39 / `arena/reorg-three-modes`, commit `a1b390f`)

Relevant Arena files and what they currently do:

| File | Current Arena state | Relevance to reconciliation |
|------|--------------------|----------------------------|
| `src/main.ts` | Three-mode chooser (Academic Tour / Free Roam / Data/Files). Academic Tour wiring: `cd-insert-ps5` opens math bridge modal in tour mode; bridge done → theater modal (French film required, German comic required, German film optional bonus) → honest group-video placeholder → tour complete. Bridge close button cannot bypass six-function maths. | High overlap with any Codex tour/film/main-shell changes. |
| `src/academics/panels.ts` | Exhibit/read/walkthrough panels. `rd-optional-badge` on optional/archive subjects. English subject marked `optional:true`. Group Task Sheet walks `requirementSteps`. | Overlaps with Codex "revised handouts", "teacher checklist", optional/archive marking. |
| `src/academics/subject-pages.ts` | French/German subject pages. Film descriptions reconciled to captioned assets (`fr.mp4/fr.vtt`, `de.mp4/de.vtt`); student voice recording described as a separate Steps 8–9 activity, never attributed. Roster names preserved (Malek Wessam, Kareem Mokhless German; Ahmad Rami, Kareem Hazem, Omar Hani, Maya Tamer, Sara Kadry French). | Overlaps with Codex German bonus film (8 panels, two voices, captions) and film-voice attribution. |
| `src/project-requirements.mjs` | `requirementSteps[0].story` = `optional:true` with archive note; files preserved (`story.docx`, `story.pdf`). | Overlaps with Codex "revised handouts". |
| `src/academics/site-menu.ts` | Single menu trigger (`site-menu-button`); English subject marked `sm-optional` · archive; focus restored to visible trigger on close; collapsed dock tray made keyboard-inert via `inert`. | Overlaps with Codex "responsive presenter sidebar", "searchable exhibits", duplicate-menu cleanup. |
| `src/academics/hub.css` | `rd-optional-badge` / `sm-optional` styles; print/read/exhibit/walkthrough styling. | Overlaps with Codex print/handout styling. |
| `src/academics/print-page.ts` | Print views keyed by `?doc=...`; `doc=undefined` handled (falls to else branch); story/brochure/math/french/german/cd/poster/guide/video-script builders. | Overlaps with Codex "revised handouts", "A3 science poster". |
| `public/math-bridge.html` | Arena's existing standalone 2D bridge fallback (six Task Sheet 2 functions, `math-bridge-complete` postMessage on goal reach). | **Direct overlap** with Codex "shared six-function 2D bridge showing a=-0.5". GitHub already has a separate 2D bridge. |
| `src/academics/data.mjs` / `germanComic` | German comic "Eine Zitrone für Oma" authors Malek Wessam & Kareem Mokhless; roster names. | Overlaps with Codex German bonus film / two voices / captions. |
| `src/game-page.ts` | **NOT read by me.** Referenced by user as a conflict risk; presumed to hold the 3D maths gameplay core. | Do NOT touch; separate session owns the 3D maths game. |

Arena decisions to **keep** (do not let Codex override without review):
- 3D maths gameplay core stays in `game-page.ts` / maths modules (untouched by Arena).
- `public/math-bridge.html` remains a no-WebGL fallback only, not a replacement for the 3D game.
- English story optional/archive throughout UI + task data; assets preserved; names/credits unchanged.
- Bridge close button cannot bypass six-function maths.
- Honest group-video placeholder (not marked complete, no invented student video).
- German film = optional bonus, not a gate; German comic required.

---

## 3. Codex inventory (hypothesized — must be exported for verification)

Codex claims ~45 uncommitted local paths not on GitHub. Grouped by feature area (these are **names I would need Codex to export**, not verified files):

**A. German bonus film (8 panels, two voices, captions) + cinema choice**
- Likely: a German comic/film asset set (8 panels), two-voice audio tracks, caption files (`.vtt`), a cinema/theater modal or route choice, German bonus film playback UI.
- Arena equivalent: `src/academics/subject-pages.ts` (`germanComic`, `germanHTML`, `de.mp4`/`de.vtt`), `src/main.ts` theater modal (German film optional bonus button), `public/academics/german-comic.jpg`.

**B. Homepage trailer**
- Likely: a trailer video asset + homepage/entry auto-play or modal.
- Arena equivalent: `src/main.ts` entry/intro; `mode-chooser`; no dedicated trailer currently.

**C. Browser-only group-film playback from disk**
- Likely: local file playback of the group video without a server.
- Arena equivalent: honest group-video placeholder in `src/main.ts` (intentionally empty, no student video); `subject-pages.ts` French/German captioned films.

**D. Audit fixes**
- Responsive presenter sidebar → `src/academics/hub.css` `.hub-panel`, presenter panel.
- Searchable exhibits with return-to-results → `src/academics/panels.ts` read/search, `subject-pages.ts`.
- Teacher checklist → `panels.ts` walkthrough / Group Task Sheet.
- WebGL preflight → `src/main.ts` world creation / `world-3d.ts` renderer fallback.
- Revised handouts + A3 science poster → `print-page.ts`, `print.css`, `subject-pages.ts` science section.
- Rotatable ICT disc → `panels.ts` ICT/CD viewer.
- Editable back-cover layers → `print-page.ts` CD cover layers, `cdSpec`.
- Distant geometry simplification ~9% → `src/adventure/world-3d.ts` collision/keep-out / LOD.

**E. Offline classroom pack**
- Likely: a bundled offline set of handouts/videos.
- Arena equivalent: `print-page.ts` print views, `documents` downloads, Data/Files mode (no WebGL).

**F. Shared six-function 2D bridge showing a=-0.5**
- Likely: a second/independent 2D bridge HTML/JS.
- Arena equivalent: `public/math-bridge.html` (already shows six functions including parabola `a=-0.5`; verified `a=-0.5` renders, `-2` is only a distractor).

---

## 4. Per-area analysis

### A. German bonus film (8 panels, two voices, captions) + cinema choice
- **Overlap files:** `src/academics/subject-pages.ts`, `src/main.ts` (theater modal), `public/academics/german-comic.jpg`, `public/project/interviews/de.*`.
- **Conflict risk:** MEDIUM. Arena already renders German film as an optional bonus in the theater modal and shows the German comic as required. If Codex adds a *separate* cinema choice or re-attributions of voices to Malek/Kareem, it could conflict with Arena's honest "no student voice attribution" stance and roster naming.
- **Decision:** Keep Arena's roster names and honest attribution. Take from Codex only: additional 8-panel assets/caption files (if verified real) to surface in the existing German bonus path; do **not** let Codex invent voice attribution or mark the bonus film complete.

### B. Homepage trailer
- **Overlap files:** `src/main.ts` (mode chooser / entry), possibly `index.html`.
- **Conflict risk:** LOW. Arena's mode chooser has no trailer; additive only.
- **Decision:** Additive. Do not let a trailer auto-play or block the three-mode chooser on desktop.

### C. Browser-only group-film playback from disk
- **Overlap files:** `src/main.ts` (group-video placeholder), `subject-pages.ts` (French/German films).
- **Conflict risk:** LOW–MEDIUM. Arena's placeholder is intentionally empty and honest. A Codex "playback from disk" must not claim completion or invent a student video.
- **Decision:** Keep Arena's honest placeholder. Codex disk-playback is additive only if it preserves the "completion not asserted" contract.

### D. Audit fixes
| Sub-area | Arena file(s) | Conflict risk | Decision |
|----------|--------------|---------------|----------|
| Responsive presenter sidebar | `hub.css` `.hub-panel`, `main.ts` presenter panel | MEDIUM | Keep Arena desktop-first layout (1366×768/1920×1080). Codex sidebar is additive only. |
| Searchable exhibits + return-to-results | `panels.ts` read/search | LOW | Keep Arena; Codex additive. |
| Teacher checklist | `panels.ts` walkthrough / Group Task Sheet | LOW | Keep Arena honest "not auto-marked" checklist. |
| WebGL preflight | `main.ts` world creation, `world-3d.ts` | MEDIUM | Keep Arena Data/Files no-WebGL path; Codex preflight additive. |
| Revised handouts + A3 science poster | `print-page.ts`, `print.css`, `subject-pages.ts` | MEDIUM | Keep Arena print builders; Codex A3 poster additive if it doesn't break print sizing. |
| Rotatable ICT disc | `panels.ts` ICT viewer | LOW | Keep Arena; Codex rotatability additive. |
| Editable back-cover layers | `print-page.ts` CD layers, `cdSpec` | MEDIUM | Keep Arena print-pixel CD proof; Codex layer edits additive. |
| Distant geometry simplification ~9% | `world-3d.ts` collision/keep-out | HIGH | **Do not apply without reproducing.** Arena already fixed yaw/teleport 180° flip (`getPlayerPose` returns `camYaw`) and altar keep-out. Any Codex geometry change must be verified against the upper-afterlife camera collision bounds before touching. |

### E. Offline classroom pack
- **Overlap files:** `print-page.ts`, `documents` downloads, Data/Files mode (`main.ts`).
- **Conflict risk:** LOW. Additive bundling of existing print/download assets.
- **Decision:** Keep Arena Data/Files (no WebGL) and print views; Codex pack additive.

### F. Shared six-function 2D bridge (a=-0.5)
- **Overlap files:** `public/math-bridge.html`, `src/academics/panels.ts` (link to math bridge), `src/main.ts` (bridge modal gating).
- **Conflict risk:** HIGH. GitHub already has a separate 2D bridge; Arena's `math-bridge.html` is the no-WebGL fallback. Codex's "shared six-function 2D bridge showing a=-0.5" could duplicate or contradict Arena's bridge.
- **Decision:** Keep Arena's `math-bridge.html` as the single no-WebGL fallback. Do **not** replace the 3D maths game (`game-page.ts` untouched). If Codex bridge differs (e.g., different coefficients), resolve coefficients against Maths Task Sheet 2 exactly (six functions, grid x 0–28, y 0–35, goal (24,2)) before merging.

---

## 5. File-level conflict matrix

| File | Arena role | Codex overlap | Risk | Handling |
|------|-----------|---------------|------|----------|
| `game-page.ts` | 3D maths gameplay core (untouched by Arena) | Possible Codex 3D/2D bridge changes | HIGH | **Do not touch.** Separate session owns it. |
| `panels.ts` | Exhibit/read/walkthrough, optional badges, teacher checklist | Revised handouts, teacher checklist, searchable exhibits | MEDIUM | Merge handouts/checklist additively; preserve `optional:true` badges and honest "not auto-complete" wording. |
| `math-bridge.html` | No-WebGL fallback bridge (six functions, postMessage gate) | Shared 2D bridge a=-0.5 | HIGH | Keep Arena fallback; verify any Codex bridge coefficients vs Task Sheet 2; do not let it bypass maths gate. |
| `subject-pages.ts` | French/German pages, film descriptions, roster | German bonus film, two voices, captions, voice attribution | MEDIUM | Keep Arena honest attribution + roster; Codex assets additive only. |
| `main.ts` | Three-mode chooser, Academic Tour wiring, bridge→theater→placeholder | Tour progression, film playback, WebGL preflight, homepage trailer | MEDIUM | Keep Arena tour gating (close button cannot bypass maths); Codex film/trailer additive. |

---

## 6. Safest merge order

1. **Non-conflicting additive assets first** (lowest risk): homepage trailer assets, offline classroom pack bundling, German 8-panel/caption assets (if verified real).
2. **Audit fixes that don't touch shared game files**: responsive presenter sidebar (CSS-only), searchable exhibits return-to-results, teacher checklist wording, rotatable ICT disc, editable back-cover layers (print-pixel safe).
3. **Film/audio area**: German bonus film surfaced in existing optional-bonus path; captions added; **never** mark complete or invent voice attribution.
4. **WebGL preflight + distant geometry**: only after reproducing collision bounds on desktop (1366×768/1920×1080); verify yaw/teleport fix and altar keep-out still hold.
5. **2D bridge**: last, and only as the no-WebGL fallback; verify six Task Sheet 2 functions and coefficients; never bypass the maths gate; never replace `game-page.ts`.

**Merge gate:** after each step, run `npm run check` (tsc), `npm run build`, and the full regression suite (target ≥431/431 pass). Desktop visual check at 1366×768 and 1920×1080 for layout/overflow/contrast before declaring any UI change safe.

---

## 7. What to take from Codex vs. keep from Arena

**Take from Codex (only after export + verification):**
- Additional real German 8-panel comic/caption/audio assets (if they exist and match roster).
- Offline classroom pack file list (bundling Arena's existing print/downloads).
- Homepage trailer asset (additive, non-blocking).
- Rotatable ICT disc / editable back-cover layer enhancements (if print-safe).

**Keep from Arena (do not let Codex override):**
- 3D maths gameplay core (`game-page.ts`, maths modules) — untouched.
- `public/math-bridge.html` as the single no-WebGL fallback.
- English story optional/archive; assets preserved; names/credits unchanged.
- Bridge close-button cannot bypass six-function maths.
- Honest group-video placeholder (completion not asserted; no invented student video).
- German film optional bonus, German comic required, roster names unchanged.
- Yaw/teleport fix + altar candle keep-out (verified).
- Collapsed dock inert via `inert`; single menu trigger; focus restored to visible trigger.

---

## 8. Test plan

**Unit / regression:**
- `npm run check` (tsc --noEmit) must pass.
- `npm run build` must pass.
- `npm test` (all `tests/*.test.mjs`) — target same or greater than Arena's 431/431 pass, 0 fail.
- New regression test: German bonus film surfaces in theater optional-bonus path and is **not** marked complete.
- New regression test: bridge close button cannot bypass maths (already covered by Arena's `math-bridge-complete` gating + remind blocker).
- New regression test: any Codex-added 2D bridge coefficients match Maths Task Sheet 2 exactly (six functions, domains, grid 0–28 × 0–35, goal (24,2)).

**Desktop visual (reviewer will check at 1366×768 and 1920×1080):**
- Three-mode chooser layout, overflow, contrast on desktop.
- Academic Tour: bridge → theater (French required, German comic required, German bonus optional) → placeholder → complete.
- Collapsed dock controls inert/non-tabbable; focus restores to visible trigger.
- No mobile layout investment (basic non-broken fallback only).

**WebGL / geometry (only if Codex preflight or simplification is merged):**
- Reproduce upper-afterlife camera collision bounds + altar candle keep-out before/after; verify no regression.

---

## 9. What I need Codex to export (file list)

Since I cannot see Codex's local files, please export/verify these before any merge:

1. German bonus film assets: 8-panel comic files, two-voice audio tracks, caption (`.vtt`) files, and the cinema-choice UI code.
2. Homepage trailer asset and any entry-page code.
3. Browser-only group-film playback code (disk-based).
4. Audit fix diffs: responsive presenter sidebar CSS, searchable-exhibits return-to-results, teacher checklist, WebGL preflight code, revised handouts, A3 science poster, rotatable ICT disc, editable back-cover layers, distant geometry simplification (~9%).
5. Offline classroom pack manifest.
6. Shared six-function 2D bridge source (HTML/JS/coefficients) — to compare against Arena's `public/math-bridge.html` and Maths Task Sheet 2.
7. The exact set of ~45 paths (file list) so overlap can be confirmed precisely.

---

**Bottom line:** Merge Codex only additively and only after export + desktop verification. Protect Arena's 3D maths game, maths gate, honest film placeholder, roster names, and optional/archive English story. No merge to main, no deploy, no paid features; PR #39 stays draft.
