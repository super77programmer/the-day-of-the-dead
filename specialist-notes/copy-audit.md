# Copy audit — signs, labels, hints & French/German interview content

**Date:** 2026-12-02 · **Branch:** `arena/9339d1dc-the-day-of-the-dead` (from `arena/reorg-three-modes`)
**Scope:** all in-world text (3D signs, HUD/checkpoint labels, discovery & quest hints, NPC dialogue, learning trail, project mini-games) plus the French and German interview content (JSON transcripts/translations, game-page excerpts, related vocabulary/grammar/task-sheet copy).
**Out of scope by rule:** `src/main.ts` (integrator-only), student names & public credits (untouched — verified), Arabic (none present), school-content pages owned by the content specialist (flagged only).

Verification after the edits: `npm run check` (tsc) ✓ · full suite `node --max-old-space-size=3200 --test tests/*.test.mjs` → **581/581 pass** ✓ · `npm run build` ✓ · `npm run audit:world` ✓.
17 files changed, 81 lines in / 81 lines out (pure string swaps — no layout or identifier changes).

---

## 1. Fixed — broken source links (16 occurrences)

The UNESCO ICH URL slug `the-indigenous-festivity-dedicated-to-the-dead-00054` 404s; the valid slug (verified live: page title *Indigenous festivity dedicated to the dead*, inscribed 2008) is `indigenous-festivity-dedicated-to-the-dead-00054`.

| File | Count |
|---|---|
| `src/world/checkpoints.ts` | 11 |
| `src/guide-stories.json` (threshold, workshop, cemetery) | 3 |
| `src/host-stories.ts` (`unesco` const) | 1 |
| `src/content.ts` (Michoacán region) | 1 |

`src/main.ts` still carries the broken slug 3× — **not touched (integrator-only)**; needs a follow-up by the integrator.

## 2. Fixed — US spelling standardisation (in-world & FR/DE copy)

The game copy is US-English (`color`, `favorite`, `neighborhood`, `honor`); these stragglers were aligned. Tests that contain UK spellings were **not** edited (assertion messages only).

- `src/language-interviews.json` — `honour→honor`, `favourite→favorite` ×2, `travelling→traveling` (English translations only; no French/German turn text changed, so VTT word-match still holds)
- `src/learning-trail.mjs` — `favourite→favorite` ×3, `colour→color` ×3, `Neighbouring/neighbouring→Neighboring/neighboring` ×3, `Neighbours→Neighbors`, `practise→practice` ×2
- `src/afterlife-quests.mjs` — `favourite→favorite` ×2, `colour→color`
- `src/project-games.mjs` — `symbolise→symbolize`, `stabilise→stabilize`, `favourite→favorite`, `colour→color` ×8, `smouldering→smoldering` ×2
- `src/world-learning-data.mjs` — `neighbouring→neighboring`, `metres→meters`, `colour→color` ×4, `practise→practice` ×2, `stabilise→stabilize`, `favourite→favorite`, `modelling→modeling`, `labelled→labeled` ×2
- `src/npc-conversations.mjs` — `mould→mold`
- `src/game-page.ts` — `colour-wheel→color-wheel`, `labelled→labeled` ×3
- `src/academics/data.mjs` **FR/DE sections + storyboard only** — `to honour→to honor` ×3, `a favourite dish→a favorite dish`, `favourite dishes/foods→favorite…` ×4, `the neighbour→the neighbor` ×2, `colourful→colorful` ×2
- `src/academics/subject-pages.ts:130` (French-interview “traditions mentioned” gloss) — `favourite→favorite`

## 3. Fixed — language, typography & speaker errors

- **German quotes:** `src/language-interviews.json` DE quiz Q1 `« Studentenblumen »` → `„Studentenblumen“` (French guillemets were wrong for German).
- **French vocabulary alignment:** `src/game-page.ts` interview preview said `des soucis orange`; the interview itself (turn 4, VTT-locked) says `des roses d’Inde` → excerpt now matches. Same line: `guident les souvenirs` → `guident les proches` (marigolds guide *loved ones*, not “memories” — matches the English copy and interview term *proches*).
- **French grammar example:** `src/academics/data.mjs` frenchGrammar `des soucis, des bougies, des portraits` → `des portraits, des bougies, des roses d’Inde` — now quotes the interview line verbatim. (The vocabulary list still teaches `un souci` on purpose — “also: a worry” note — and Task Sheet 1 keeps `des soucis (cempasúchil)`; both are valid French for marigold.)
- **Spanish leak:** `src/npc-conversations.mjs` cantina ES `Drinks calientes` → `Bebidas calientes` (English word in Spanish dialogue).
- **Speaker mismatch:** `src/game-page.ts` DE preview — the journalist asked `Sag mal, Diego …` but the answer was labelled `Karim (Tourist)`. The comic (*Eine Zitrone für Oma*) shows Malek interviewing **Karim**; fixed to `Sag mal, Karim …`. Note: the preview’s “Meine Oma hat Zitronentee geliebt” line is a self-contained variant of the comic’s “für Diegos Oma” premise — flagged, not rewritten (see §5).
- **German/French headings:** `src/adventure/data.mjs` — `Deutsche Erinnerung · "Eine Zitrone für Oma"` → `„Eine Zitrone für Oma“`; FR heading `(Polite "vous" Register)` → `(Polite « vous » Register)`; check-question label straight quotes/ellipsis → `“…”` / `…` (matches the `« vous »` register used elsewhere).

## 4. Fixed — names, apostrophes, punctuation

- **Place name:** `src/world/journey.mjs` stop `Calle de las flores` → `Calle de las Flores` (sole lowercase instance; it surfaces as the chapter/place title). `docs/journey-performance.md` rows updated to match.
- **Curly apostrophe:** `src/afterlife-stories.json` `opera's` → `opera’s` (last remaining straight apostrophe in rendered copy; `lettering.ts:11`, `night-locations.mjs:1`, `checkpoints.ts:1` matches are **code comments**, not rendered — left as ASCII).
- **Serial comma:** `src/world/checkpoints.ts` west-study `inspect the books and arrange` → `inspect the books, and arrange` (matches house style elsewhere in the file).

---

## Verified clean (reviewed, no change needed)

- **All 48 scene `sign()` strings** (`afterlife-craft`, `afterlife-districts`, `artisan-quarter`, `city-of-remembrance`, `evening-world`, `lantern-quarter`, `memorial-market`, `neighborhood`, `plazuela`, `world-of-the-dead`, `afterlife-theatre`) — no typos; register and caps consistent.
- **`src/world/lettering.ts` EN/ES pairs** (26 specs) — clean; bilingual pairs intentionally idiomatic, not literal.
- **`checkpoints.ts`, `guide-stories.json`, `host-stories.ts`, `npc-conversations.mjs`, `content.ts`, `night-locations.mjs`** prose — reads well; no double words, no double spaces, no stray punctuation.
- **FR/DE interview structure** — 8 alternating turns, texts >25 chars, translations >15 chars, 3 quiz questions each; `.vtt` captions still word-match every turn (turn text untouched); caption end-times still within 0.03 s of media duration.
- **No Arabic, CJK, Cyrillic or Hebrew** anywhere in prose files (re-scanned).
- **Student names & credits untouched** — `phase12` locks (`Malek Wessam`, `Kareem Mokhless`, group rosters) still pass; `academics/data.mjs` edits touch only EN gloss strings, never `student:`/`name` fields.

## Flagged — left as-is (with reasons)

1. **`src/main.ts` UNESCO slugs ×3** — integrator-only file; needs the same slug fix as §1.
2. **“maths rally”** — deliberate product naming, *test-enforced*: `academics.test.mjs` fails any file using the American “math rally”. `game.html` and all other occurrences stay.
3. **School-content UK spellings outside this task’s scope** (other specialist’s area — `specialist-notes/4-school-content-assets.md`): `academics/data.mjs` timeline/English/ICT sections (`honour`, `organise`, `centre`, `colour` ×9), `subject-pages.ts:33` (`labelled`), `:159–163` (`centre`, `Colours` heading + ICT prose), `classroom.lessons.ts`, `academics/documents.ts`, `academics/guide-data.mjs`, `academics/panels.ts`, `academics/math-evidence.mjs`.
4. **Near-duplicate stop blurbs** — `guide-stories.json` vs `host-stories.ts` (home, kitchen, preparation, cemetery, garden) share titles but diverge slightly in wording; both surfaces kept deliberately, wording not merged.
5. **Repeated checkpoint line** — workshop and market both use `Made with care.` / `Hecho con cariño.` (market is a different scene; consider a market-specific line later).
6. **Place-name drift (flag only, names kept):** `Mercado de Faroles` (guide-stories ES) vs `Mercado de Recuerdos` elsewhere; `Puente de Cempas` (guide-stories/host-stories) vs `Puente de Cempasúchil`; bridge/portal naming mixes `Marigold Bridge`, `Marigold Sky-Bridge`, `Puente de Cempasúchil`, `Calavera Portal`, `Sky Portal`, `Calavera Sky Portal` — a coordinated rename needs `main.ts`, so it is out of this task.
7. **`adventure/data.mjs` languages exercise** — fictional correspondents `Luc (Journaliste)` / `Clara (Korrespondentin)` differ from the comic/video characters (Malek/Karim); Clara’s first-person lemon reflection is a separate “Deutsche Erinnerung” exercise, not a comic retelling. Left unchanged (names are fictional, not credits).
8. **`game-page.ts` DE excerpt premise** — “Meine Oma hat Zitronentee geliebt” vs the comic’s “für Diegos Oma”; the two-line preview stands alone and is grammatically coherent after the addressee fix. Header “Kareem Mokhless” is the student author; “Karim” is the comic’s tourist character — two different people, no change needed.
9. **`night-locations.mjs` title casing** — sentence case (`The room of memories`) beside title case (`Cathedral of the Lanterns`); both readable, no change.
10. **`public/project/french-interview.pdf` not regenerated** — it renders from `language-interviews.json` via `documents.html?doc=french`, but regeneration needs a dev server + Chromium (`tools/build-deliverables.mjs`), unavailable in this sandbox. The PDF may still show `honour/favourite` until someone re-runs that tool. `german-interview.pdf` is not in the rebuild map at all (hand-made asset) and was not affected (its content comes from `germanComic`, not the interview JSON).
11. **Test-suite heap** — default `npm test` still OOMs (SIGABRT) in `tests/plaza-band.test.mjs`; environmental, pre-existing. Full suite is green with `node --max-old-space-size=3200 --test tests/*.test.mjs` (581/581).

---

## Wave 7 — trilingual proofread (menus, HUD, drawers) after the reorg merge

Merged `origin/arena/reorg-three-modes` twice (first `6b6a0c0`, then the advanced head `80d397f`
via merge `71a5b5d`), then proofread every visible string on menu, HUD, drawer and help surfaces in
English, French and German. Student names, credits, interview `turn.text` (VTT-locked), the
`maths rally` product name and `src/main.ts` (integrator-only) were not touched.

### Copy edits (all US spelling / typography, menus only)

| File | Fixes |
| --- | --- |
| `src/project-requirements.mjs` | `colour-wheel`→`color-wheel`, `labelled`→`labeled`, `authorised`→`authorized`, `personalise`→`personalize`, `organisation’s`→`organization’s` |
| `src/project-requirements-ui.ts` | `Practise the interview`→`Practice the interview`, `authorised sponsors`→`authorized sponsors` |
| `src/adventure/ui.ts` | `16 Labelled Skeletal Parts`→`16 Labeled…`, toast `courteous "vous"`→curly quotes |
| `src/world-study-ui.ts` | `Sixteen labelled…`→`labeled`, `personalise`→`personalize`, aria `labelled bone`→`labeled`, `personalisation`→`personalization` |
| `src/academics/documents.ts` | `The labelled skeleton`→`The labeled skeleton` |
| `src/academics/subject-pages.ts` | `18 labelled`→`labeled`, `centre hole`→`center hole`, section `Colours`→`Colors`, `colour wheel`/`complementary colours`/`colour model`→`color…` (identifier `cdSpec.colours` kept) |
| `public/troubleshooting.html` | `maximised`→`maximized` ×2, `behaviour`→`behavior` |

FR/DE surfaces (interview drawer, language tabs, adventure exchange modal, comic block) were
re-verified clean after both merges; menus are term-consistent (`Día de Muertos` form throughout).

### New test

`tests/trilingual-copy.test.mjs` — every key exists in all three languages: interview `fr`/`de`
blocks are key-identical (block/turn/question/voice keys), every turn carries native text **and**
an English translation, and every `ACADEMIC_LAB_DATA.languages` line carries its native language
plus `en`. Both tests pass.

### Test-infra repairs (test files only; product untouched)

Drift introduced by the reorg merge, each backed by in-repo evidence:
1. `afterlife-occupancy.mjs` + `afterlife-building-culling.test.mjs` — pass the new third
   `own(x)=>x` argument to `createAfterlifeDistricts` (pattern already used by
   `afterlife-walkable.mjs`; app call passes `own` from `world-of-the-dead.ts:41`).
2. `light-lane.test.mjs` — expected substring now `setQuality(profile.detail,preset)`
   (`runtime.ts:95`, signature `light-lane.ts:274`).
3. `street-crowd-ambience.test.mjs` — glints `64`→`40`, the intentional
   `glowCount=40 … // school-PC particle cap` in `world-of-the-dead.ts:827`.
4. `storybook-and-opera.test.mjs` — the two `minimal-visit.css` media-query regexes now allow the
   rules that precede `entry-soundcheck`/`#field-question` inside the block (rule order changed;
   both rules still present).

### Inherited from the reorg base (NOT fixed here — outside the text-only wave)

Verified by detached worktree A/B at `origin/arena/reorg-three-modes` head `80d397f`:
- Base suite: **758 tests / 30 fail**; this branch: **760 tests / 27 fail** (the 3 repairs above
  fixed, `tests/trilingual-copy.test.mjs` passes, **zero regressions** — fail lists compared).
  Remaining 27 are the base's own red: afterlife landmarks/procession/wayfinding/seed-occupied,
  escort-clock, gran-mercado, maths3d, opera-curtain/stage/dancers, theatre-performance,
  wave-three, rally lifecycle, perf guards, etc.
- `npm run audit:world` fails identically on base and here: `1 destination failures`
  (a tour destination is not walkable/reachable) — world-geometry debt of the reorg, needs a
  non-text fix.
- Base commits claim "fix tsc/build gates" — tsc and build are indeed green here; tests/audit
  were not part of that fix.

### Flags carried forward (unchanged)

- UK spellings left in non-menu content: `classroom.lessons.ts` (honour/practise/stabilise),
  `guide-data.mjs` (`centre` in a presenter script); `pad.ts` `centre` ×4 are code comments only.
- `Mokhles` (adventure cast) vs `Kareem Mokhless` (student author) — names untouched.
- FR/DE quiz Q1 English choices remain a deliberate FR/DE→EN translation exercise.
- `maths rally` naming, main.ts UNESCO slugs, stale `french-interview.pdf`, naming drift
  (`Mercado de Faroles`/`Recuerdos`, `Marigold Bridge`/`Sky-Bridge`) — see Wave-6 flags.
- Test heap note (flag 11 above) superseded: `npm test` now ships `--max-old-space-size=4096`
  in the script; the suite runs to completion (size now 760).
