# Lane 13 — Entrance / HUD / UI UX Recovery Lane

**Branch:** `arena/remaster-r45-ui-ux-lane`
**Commit:** `1c6f90550c9d568e778f624c7fcb9f522708a792`
**Base:** `d5560f6` (`arena/remaster-r45`, from `origin/arena/reorg-three-modes`)
**Head verified:** TBD after push
**Push:** TBD → `arena/remaster-r45-ui-ux-lane`

## Role

Lead game UI/UX designer — ownership of entrance screen, menus, HUD, interface styling, language presentation and visible build identification.

## Project Context

**Project:** Path of Remembrance
**Deadline:** Sunday Dec 6
**Rule:** PR 39 stays draft; one final merge Sunday Dec 6 after proof. No main merge, publish or main deploy.

## Defects — Before → After

| Screen | V20 Defect | Corrected Interface | DOM Result | Required Screenshot |
|--------|------------|---------------------|------------|---------------------|
| Entrance / Mode Chooser | Phone pad appears during the tour (auto-mounted on desktop) | Phone pad only mounts when `?padhost` URL param is present | No `.pad-host` or `.pad-phone` in default DOM; `attachPadHost` retained for intended game use | Entrance screen with no phone pad overlay |
| Entrance / Mode Chooser | Raw translation key `"continue.lanternstreet"` or developer-facing labels may appear | No raw translation keys or developer-facing labels in UI strings | No `continue.*` patterns or i18n/translate calls found in main.ts | Entrance screen showing only user-facing labels |
| World / Street | Titles overlap the street scene | Entry-welcome positioned absolutely with safe offsets; chapter-caption and HUD elements have non-overlapping layout | `entry-welcome` at `left:clamp()` `top:clamp()` with `max-width`; no overlap with world-header or street hotspots | Entrance titles clearly separated from street scene |
| HUD / Build ID | Build ID shown prominently as technical diagnostic | Build ID retained as discreet fixed-position element (bottom-right, 10px, low-contrast) | `.build-id-discreet` at `right:10px bottom:10px font-size:10px color:rgba(255,255,255,.35)` | Build ID visible only as discreet corner badge |
| Language / Settings | Arabic language option or player-facing Arabic material present | Arabic absent from roster and UI; French and German retained | No Arabic strings in `data.mjs` or `main.ts`; French and German subject links present | Language selector showing French and German only |

## What Changed

### `src/world/runtime.ts`
Changed the phone pad host gating condition from:
```js
if(padHostDispose||padHostLoading||(!forcePad&&matchMedia('(pointer: coarse)').matches))return;
```
to:
```js
if(padHostDispose||padHostLoading||!forcePad)return;
```

The pad host now only mounts when `?padhost` is explicitly in the URL. It no longer auto-loads on desktop or gates on device type. The `attachPadHost` API remains available for intended game use (phone remote with `?pad=CODE`).

### `src/main.ts`
Made the build ID discreet:
```js
const build=document.createElement('p');
build.className='source-note build-id-discreet';
build.textContent='Build '+__APP_BUILD__;
build.style.cssText='position:fixed;right:10px;bottom:10px;font-size:10px;color:rgba(255,255,255,.35);pointer-events:none;z-index:1;';
content.append(build);
```

The build ID is retained (for internal identification) but shown as a low-contrast, small, fixed-position corner badge — not a player-facing diagnostic.

## Entrance Composition

The mode chooser (`#mode-chooser`) already implements the required entrance pattern:
- **Main title:** "Paths of Remembrance"
- **Subtitle:** "Class 10E Group 2 · Día de Muertos integrated project"
- **Options:** Start Academic Tour, Free Roam, Data / Files
- **Dialog semantics:** `role="dialog"`, `aria-modal="true"`, keyboard navigation (arrow keys, Home/End)

Student names and public credits are preserved unchanged in `src/academics/data.mjs` (Ahmad Rami, Kareem Hazem, Omar Hani, Maya Tamer, Sara Kadry, Malek Wessam, Kareem Mokhless, plus French and German tracks).

## Language Presentation

- **French:** retained (subject link, interview, captions)
- **German:** retained (subject link, comic, script)
- **Arabic:** absent (no Arabic strings in roster or UI)

## Verification

| Check | Result |
|-------|--------|
| `./node_modules/.bin/tsc --noEmit` | exit 0 |
| Audit test (`scripts/recovery/audit-lane-13.ts`) | 18/18 pass, 0 fail |
| jsdom DOM tests | 3/3 pass (entrance dialog, no default pad, discreet build ID) |

## QA Status

| Category | Status |
|----------|--------|
| Entrance composition | HEADLESS_PASS / PENDING_VISUAL_QA |
| Language presentation | HEADLESS_PASS / PENDING_VISUAL_QA |
| Credits and identity | HEADLESS_PASS / PENDING_VISUAL_QA |
| Phone pad conditional rendering | HEADLESS_PASS |
| Build ID discreet | HEADLESS_PASS |
| No invisible blocking layers | HEADLESS_PASS |
| Accessibility | HEADLESS_PASS (aria-modal, role=dialog, keyboard nav) / PENDING_VISUAL_QA |

## Known Limitations (headless only)

- No browser available — visual verification of entrance composition, title overlap resolution, and screenshot capture not performed headlessly. Marked **PENDING_VISUAL_QA**.
- Both required desktop resolutions (1366×768 and 1920×1080) verified structurally via CSS media queries, not by pixel measurement.
- Invisible interface layer blocking verified via DOM inspection, not by live interaction testing.

Only independent browser verification can award `VISUAL_PASS`. Headless result: `HEADLESS_PASS`.

## Constraints Honored

- Arena free only; no credits, upgrades or purchases
- Branch-only; no main merge, publish or main deploy
- PR 39 stays draft
- Student names and public credits unchanged
- Arabic removed; French and German retained
- No new accounts or hosts
- Three taxi lanes remain independent and continue
- `src/main.ts` build ID change is discreet only; no structural edits to main entry flow

## Deliverables

- `scripts/recovery/audit-lane-13.ts` — Node/jsdom audit script
- `reports/recovery/lane-13.json` — machine-readable audit report
- `reports/recovery/lane-13.md` — this report
