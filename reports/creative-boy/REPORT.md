# Creative Boy — report (branch `arena-api/creative-boy`)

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
