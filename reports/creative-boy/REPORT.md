# Creative Boy — report (branch `arena-api/creative-boy`)

## TOUR_BRIEF rev 2 — section 5 audit and text drafts (this session)

Read `origin/arena-api/coord:TOUR_BRIEF.md` rev 2 before any work. Pushed the updated
`reports/creative-boy/ACK.md` first (`70be49a`), then the audit (`5d18812`), then the data
drafts (`1864845`). No merge, no deploy, no push to any other branch.

### What changed

| Commit | Change |
|---|---|
| `70be49a` | ACK for rev 2, section 5b cast names, files I will/will not touch. |
| `5d18812` | `reports/creative-boy/AUDIT.md` updated from rev 1 to rev 2: every section 5 piece (all six subjects) has file:line today, existing attached stop or MISSING/UNKNOWN, plus the new draft file and line. |
| `1864845` | Seven data-only drafts under `src/academics/tour/`, no engine changes: `french-interview.mjs`, `german-stall.mjs`, `social-brochure.mjs`, `skeleton-cards.mjs`, `embalming.mjs`, `maths-developer.mjs`, `ict-captions.mjs`. |

All draft speakers use section 5b names only: Mokhless, Sara, Maya, Omar, Malek, Karim, and
Ahmad as the tourist. The ICT presenter is still unassigned in 5b, so `ict-captions.mjs` has
captions only and `presenter: 'UNASSIGNED'`. No photos, likeness, surnames or other student
names are in the drafts.

### VERIFIED

- `git ls-remote origin arena-api/creative-boy` matched the pushed HEAD after the ACK, the audit
  and the data commit. Final data commit: `1864845e6736ec19af4e3704241f3231747e95ad`.
- `node --check` passed on all seven draft files: `Syntax OK: 7 files`.
- Every draft imports and freezes its data. Exact output:

```
fr 10 Sara Ahmad
de 9
brochure pages 2 11 4
skeleton bones 18 joints 3 tabs 5
embalming steps 4 materials 3
maths turns 11 functions 6
ict captions 10
```

- Arabic scan over the seven drafts, `ACK.md` and `AUDIT.md`: `TOTAL Arabic chars = 0`.
- Speaker scan over the seven drafts: `Sara, Ahmad, Mokhless, Omar, Maya, Karim, UNASSIGNED`;
  `outside 5b: none`.
- Audit facts were spot-checked against the source, including `src/world/journey.mjs:5-29`,
  `src/world-learning-data.mjs`, `src/academics/data.mjs`, `src/academics/route-graph.mjs:19-25`,
  `src/academics/subject-pages.ts`, `src/academics/print-page.ts`, `src/world/exhibit-model.mjs:8`
  and `src/creative/exhibit-placards.mjs`.
- No `src/world/*` geometry, lighting or camera file was touched. No test was changed, weakened or
  skipped. No existing renderer or engine file was edited.

### FAILED

- None in this session.

### UNVERIFIED

- Browser visuals and layout: this sandbox has no real browser. The drafts are not wired into any
  viewer yet, so wrapping, font fallback, contrast and touch/keyboard behaviour are UNVERIFIED.
- Full `npm test` was not run this session. The changes are new data files plus reports, so they
  cannot change existing suites, but that is reasoning, not a fresh suite run.
- French and German wording has not been reviewed by a native teacher. Reading level is labelled
  B1.1 (French) and A2/B1 (German) but is an estimate.
- The target stops in the drafts (#2, #11, #14, #17, #20, #22) are the brief's proposals. The
  existing code today attaches the related exhibits to different stops (#1, #10, #16, #23); both are
  stated in `AUDIT.md`. The integrator/advisor still decides final placement.
- Maths stop is still open (#7 Playroom vs #8 West Study). The draft records both.
- Performance cost of the drafts is zero until imported; no draw/geometry/texture measurement was
  made because there is no wiring yet.

### Notes for the advisor

- Existing legacy files still contain full student names (`src/academics/data.mjs` `groupRoster`,
  `guide-data.mjs`, `subject-pages.ts`, `print-page.ts`). I did not edit them; this task only adds
  new drafts and reports. Replacing those names with section 5b cast names is a separate change and
  needs the owner's decision.
- The old French interview is 8 turns and has no greeting/origin/farewell or reply choices. The new
  draft is 10 turns with 3 reply choices per tourist turn and EN subtitles.
- No conflict with another lane was encountered. `RULES.txt` is untracked in the worktree and was
  not committed.

---

## Previous report (earlier session)

Role: creative direction and content. That covers the story, exhibit text, learning-object copy, tour
narration and pacing, Day of the Dead cultural accuracy and sense of wonder. Languages are English plus
the kept French and German.

**Resumed after the disk-full stop.** I checked the state first. `3b369e1` (CLAIMS) was committed and
pushed. Two complete but untracked modules were left in the worktree. I reviewed them, kept them and
committed them as `d801f6a`. Nothing else was lost. I created no large temp output. Scratch logs went
to `/tmp/opencode` only. I installed no node_modules. I used the system Node at
`/usr/local/nvm/versions/node/v26.13.0`, because `node` is not on PATH in this shell.

## What changed (all NEW files, no existing file edited)

| SHA | Change |
|---|---|
| `3b369e1` | `reports/creative-boy/CLAIMS.md`: file claims |
| `d801f6a` | `src/creative/narration-pacing.mjs` (caption/speech timing vs tour holds), `src/creative/cultural-guardrails.mjs` (11 explainable accuracy/language rules) |
| `c0d9655` | `src/creative/remembrance-script.mjs`: EN/FR/DE title, caption, narration and "look for" prompt for **all 38 guided stops**. That is 24 Living-town stops from `journey.mjs` and 14 World-of-the-Dead stops from `afterlife-layout.mjs`, in route order, grouped into 5 acts, with sources. `src/creative/exhibit-placards.mjs`: EN/FR/DE placard (title, hook, subject→Día de Muertos bridge) for all 9 learning exhibits. `tests/creative-remembrance-script.test.mjs` |
| `e3102c3` | `tools/creative-copy-audit.mjs` (read-only, deterministic) and the generated `reports/creative-boy/COPY-AUDIT.md`. Guardrails now ignore URLs |
| `1b5df05` | `reports/creative-boy/STORY-BIBLE.md` (arc, acts, characters, voice, 13 cultural rules, EN/FR/DE glossary) and `INTEGRATION.md` (suggested wiring) |
| `6aca9c9` | Accuracy polish: cempasúchil glossed as "twenty flowers"; French state names |
| (this commit) | `reports/creative-boy/REPORT.md` |

### The creative idea in one paragraph

The guided tour now **retells the group's own story while you walk it**. That story is
*The Lantern on the Marigold Bridge*. Lucía cannot choose a photograph for the empty frame on Abuela
Rosa's ofrenda. The tour opens on that **empty frame** at the home and returns to it in the bedroom
portrait altar. The candle seller gives Lucía the lantern at the market. In the imagined World of the
Dead she meets Rosa, Elena, Marisol, Inés and Mateo, in story order. The tour closes on the last page
of the story, where the frame is filled. Every stop also carries one fact that is accurate and often
surprising. Examples: the 2016 parade inspired by a film, Posada's Catrina, Linares's alebrijes from
the 1930s, Mixquic's *alumbrada* and the Mexica river crossing. Every stop also has a "look for"
prompt that turns watching into noticing. Act 3 is for joy, Act 4 for quiet and Act 5 for wonder.

## Verified by node tests (headless)

`node --test tests/creative-remembrance-script.test.mjs` passes **16/16**:
- The script covers exactly the journey stops, in progress order, and exactly the afterlife walking stops, in route order.
- Every field has non-empty en/fr/de and nothing else. Every entry cites a source. Acts never go backwards.
- Story beats are valid pages. The tour opens on page 0 and ends on the final page. Afterlife beats follow the story order. All named characters appear.
- **Pacing.** Every caption fits its real hold in every language, at 15 chars/s + 0.6 s. The holds are read from `main.ts stopDwellMs` and afterlife `dwellMs`; the tightest is threshold at 3.0 s. Every narration fits the 25 s story window, read aloud at 150 wpm (EN/FR) and 130 wpm (DE). The test also checks that `tour-playback.mjs` still uses 25 s.
- Script and placards produce **zero** guardrail findings. French and German lines contain **zero** common English function words.
- The fiction labels are present: imagined World of the Dead, lantern "not a traditional ritual", waterfalls "fantasy".
- Placards match exhibit ids and stops. There is no Arabic in `src/creative/`; the test uses `\u` escapes, not literal Arabic.
- Unit tests for each guardrail rule and each pacing helper. The copy-audit tool runs over every copy source.

**Full suite**, run once with `node --test tests/*.test.mjs` under Node 26:

| Measure | Count |
|---|---|
| Tests | 1130 |
| Passed | 1104 |
| Failed | 17 |
| Cancelled | 8 |

- **The 17 failures are all pre-existing clusters** from `reports/fix1/baseline-accounting.md` (auditor): afterlife-procession, afterlife-remaster, afterlife-theatre galleries, gran-mercado, lane-19-presentation (2), opera curtain/journey/sightline/visible-motion, phase14 Academic CD (2) and scene-budget living town.
- **The 8 cancellations** happened because my 25-minute wrapper timeout stopped the run. I re-ran six of those files separately (wave4-plaza-ofrenda, world-atlas, world-entry-ui, world-learning, world-material-inspector, world-verification): 15/15 pass. I also re-ran wave-three and wave4-perf: 32/32 pass. All 8 cancelled files therefore pass when run on their own.
- My branch adds only new files, so it cannot change other suites. The exception would be scanners such as the Arabic check in `site-asset-links`, which passes 3/3.
- The full run had side effects: it rewrote `reports/recovery/graded-deliverables.json` and `lane-19.md`. I restored both to HEAD and did not commit them.

## Unverified (no real browser here)

- How the text looks on screen: wrapping, font fallback for « » „ “, contrast. The modules are not wired into the UI yet (see INTEGRATION.md).
- Spoken timings are reading-speed estimates, not recorded audio.
- The French and German were written carefully but **not reviewed by a native speaker**. Please have the class's French and German teachers read them.
- Some "look for" prompts assume a prop exists at that stop: the empty frame at `home`, the portrait altar at `overlook`, the Catrina hat at `court` and a cut-skull banner at `spirit-street`. I have not checked these visually.

## Conflicts and findings for the integrator (reported, not fixed)

1. **`src/tour2/stops.ts` Spanish slips** (owner: tour2 lane):
   - `gate.title.es` "La puerta de **los** calaveras" should be "de **las** calaveras".
   - `bridge.guideLine.es` "**sígelos**" should be "**síguelos**".
   - `bridge.objective.es` says "Cruza bajo el puente … que cruza la calle". The repeated "cruza" reads badly. Suggested: "Pasa bajo el puente de flores que atraviesa la calle."
2. **Character names**:
   - The tour2 Living-town guide (`src/tour2/guide.ts`) is called **Marisol**. The story's afterlife flower seller is also **Marisol**.
   - The adventure game uses **Abuela Elena** (40 mentions). The story's grandmother is **Abuela Rosa**, and Elena is the afterlife baker.
   - Recommendation: keep the story canon. Either rename the tour2 guide, for example to "Paloma", or make it explicit that the guide *is* the flower seller, which would make a lovely cameo. Note that Abuela Elena belongs to the separate adventure game.
   - This is a decision for the advisor. I renamed nothing.
3. The `checkpoints.ts` / `guide-stories.json` `graves.source` URL contains "cempasuchil". This was a false positive and is now ignored, because URLs are not copy.
4. No file overlap with other lanes. I checked `arena-api/polisher`, `builder`, `designer`, `tester`, `budget`, `auditor` and `fix1`. Builder touched `src/world/living-homes.ts` and new preparation-wall files. Polisher has only claims. Designer has no commits.

## Recommendations and ideas for the team and advisor

- **Wire a third language line** (EN/FR/DE toggle) under the chapter caption. The data and pacing are already tested. This turns the 3D tour itself into speaking practice for the required French/German deliverables, and students can read the narration aloud in class.
- **Builder / Polisher:** one prop makes the whole story arc visible: an **empty picture frame** on the home ofrenda (stop `home`). If possible, show a filled frame on the final screen.
- **Designer:** treat the "look for" prompts as a light treasure hunt. One small marker per stop is enough, and it adds wonder without new UI.
- **Fixer / Tester:** add `node tools/creative-copy-audit.mjs --stdout` to the pre-commit routine of any lane that writes copy. Keep `tests/creative-remembrance-script.test.mjs` in the suite: it fails loudly if someone shortens a dwell below its caption's reading time.
- **Advisor:** please have a native French and German speaker read `remembrance-script.mjs`. If possible, a Mexican community voice could also check STORY-BIBLE §5. Then rule on the Marisol / Elena naming.
