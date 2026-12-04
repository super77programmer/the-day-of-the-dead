# Creative Boy — suggested wiring (for the integrator)

Nothing in this branch edits an existing app file. The modules below are pure data /
pure functions, tested headless, and safe to import from TypeScript (`allowJs` style
`.mjs` imports are already used across `src/`). These are **suggestions**; the owner of
each file decides.

## 1. Trilingual narration under the chapter caption

- Data: `remembranceScript`, `scriptEntry(id, world)`, `localiseEntry(entry, lang)` in
  `src/creative/remembrance-script.mjs`.
- Where: `src/main.ts`, the chapter caption (`#chapter-title` / `#chapter-description`,
  around the `captions[chapter.id]` update and `updateWalkedPlace()` for the afterlife).
- Suggestion: add a small EN / FR / DE toggle (default EN). When FR or DE is chosen, show
  `localiseEntry(scriptEntry(chapter.id, world), lang).caption` as a third line, leaving the
  existing English + Spanish copy untouched. Store the choice in `localStorage`.
- Pacing is already guaranteed: every caption fits `stopDwellMs` / afterlife `dwellMs`
  (test: *captions fit the hold the guided tour gives each stop*). If anyone shortens a
  dwell, that test will say which caption to trim.

## 2. Story drawer / presenter narration

- `narration[lang]` fits the 25 s `storyMs` window in `src/tour-playback.mjs` when read
  aloud (150 wpm EN/FR, 130 wpm DE). It can feed `#host-story` (`src/host-story-ui.ts`) or the
  presenter window (`?presenter`) as a "read aloud" script for the class presentation — the
  French and German lines double as speaking practice for the language deliverable.
- `storyBeat` maps each stop to a page of `storyPages`; the story room could offer
  "read this page here" at the matching stop.

## 3. "Look for" wonder prompts

- `lookFor[lang]` is one short prompt per stop (find, count, compare, imagine). Good fits:
  the tour2 HUD objective line (`src/tour2/hud.ts`) as a secondary line, or the
  learning-trail hint area.
- Some prompts name props that should exist at the stop (empty frame at `home`, portrait
  altar at `overlook`, Catrina hat at `court`, papel picado with a cut skull on
  `spirit-street`). If a prop is missing, either the builder adds it or I reword the prompt —
  please tell me which.

## 4. Exhibit placards

- `exhibitPlacards` / `placardFor(id, lang)` in `src/creative/exhibit-placards.mjs`, one per
  exhibit in `src/world-learning-data.mjs` (same ids and stops). Suggested use: the first
  lines of the exhibit panel (`src/world/learning-objects.ts`) before page 1. Student names
  and credits are not in the placards and are not touched.

## 5. Guardrails in CI

- `checkTree(anyCopyObject)` from `src/creative/cultural-guardrails.mjs` can lint any copy
  object. `node tools/creative-copy-audit.mjs` regenerates `reports/creative-boy/COPY-AUDIT.md`
  for every visitor-facing copy source. It is read-only and deterministic.
- Suggest that lanes run it before committing copy changes.
