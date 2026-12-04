# AUDIT — Section 5 required pieces vs. code today

Role: Creative Boy · branch `arena-api/creative-boy` · brief: `origin/arena-api/coord:TOUR_BRIEF.md` rev 2.
Facts only. Sources are read from `src/world/journey.mjs`, `src/world-learning-data.mjs`,
`src/world/exhibit-model.mjs`, `src/creative/exhibit-placards.mjs`, `src/academics/*`, and `src/*`.
No file outside this report and the data drafts under `src/academics/tour/` was changed to produce the audit.

Draft speakers use the section 5b cast names only: Mokhless, Sara, Maya, Omar, Malek, Karim, and
Ahmad as the tourist. No photos, likeness, surnames or other student names are used in the drafts.

## How stops are attached today

`src/world/journey.mjs:5-29` defines the 24 Living-town stops in array order:

| # | id | name | # | id | name |
|---|---|---|---|---|---|
| 1 | `threshold` | The threshold | 13 | `crossing` | The marigold crossing |
| 2 | `street` | Calle de las Flores | 14 | `market` | The lantern market |
| 3 | `home` | An open home | 15 | `artisan-courtyard` | Barrio de los Artesanos |
| 4 | `music-salon` | Villa music salon | 16 | `workshop` | The paper-flower home |
| 5 | `hearth-parlor` | West hearth parlor | 17 | `kitchen` | The family kitchen |
| 6 | `family` | At the family table | 18 | `preparation` | A home being decorated |
| 7 | `playroom` | Upstairs, together | 19 | `avenue` | The family neighborhood |
| 8 | `west-study` | West Study & Craft Wing | 20 | `cemetery` | The cemetery of light |
| 9 | `overlook` | Bedroom & shared lounge | 21 | `tomb` | Inside the guitarist's tomb |
| 10 | `celebration` | Celebration courtyard | 22 | `tombs` | Tomb 4 & side altars |
| 11 | `plazuela` | Plazuela de las Flores | 23 | `graves` | Among the memories |
| 12 | `plaza` | The procession | 24 | `garden` | A final light |

An exhibit is placed by its `stop` field in `src/world-learning-data.mjs`; `src/world/exhibit-model.mjs:4-12`
resolves that id to `journeyPose` and a position. `src/creative/exhibit-placards.mjs` repeats the same
`id`/`stop` pairs. `src/academics/subject-pages.ts:15-38` and `src/academics/guide-data.mjs` also carry
`stop`/`target` ids. Where these disagree, both are stated below.

## Summary

| Subject | Required piece | Exists? | Attached stop today | Brief's proposed stop |
|---|---|---|---|---|
| Social Studies | Brochure: timeline + cause-and-effect, 2 pages | EXISTS (copy); 2-page draft added at `src/academics/tour/social-brochure.mjs` | #1 `threshold` | #2 Calle de las Flores |
| Science | Skeleton 10+ parts, 3 joints with movement, collagen/composition, newborn vs adult | EXISTS (facts); viewer cards added at `src/academics/tour/skeleton-cards.mjs` | #23 `graves` | #20 Cemetery / #21 tomb |
| Science | Embalming steps with materials | EXISTS (facts); panel draft added at `src/academics/tour/embalming.mjs` | #16 `workshop` (chemistry exhibit) | #22 side altars |
| French | 8–10 sentence B1.1 interview: greeting+origin, reason, impressions, farewell; reply choices; EN subtitles | PARTIAL in old data (8 turns, no greeting/origin/farewell/choices); complete 10-turn draft at `src/academics/tour/french-interview.mjs` | #10 `celebration` | #11 Plazuela de las Flores |
| German | Comic "Eine Zitrone für Oma" + optional dialogue | Comic EXISTS; stall-keeper dialogue was MISSING, draft added at `src/academics/tour/german-stall.mjs` | #10 `celebration` | comic #17 kitchen, dialogue #14 lantern market |
| ICT | CD cover front/back, 10 items | EXISTS (7 named elements + dims/colours elsewhere); 10-caption draft added at `src/academics/tour/ict-captions.mjs` | #7 `playroom` | #7 Playroom |
| Maths | 6 functions (3 lines + 3 parabolas), equations, domains, value of `a`, path traced | EXISTS | #7 `playroom` | #8 West Study or #7 Playroom (open) |
| Maths | Developer dialogue showing real objects becoming game objects | Was MISSING; draft added at `src/academics/tour/maths-developer.mjs` | — | same maths stop |
| English (not one of the six in-world subjects) | Video, 4 persuasion techniques, presentation | EXISTS | #3 `home` / #17 `kitchen`; group video finale | Theater/finale |

## Social Studies — Brochure with timeline + cause-and-effect

EXISTS as copy and rendering, not as a single 2-page brochure data module.

- Timeline (11 entries, each with year, place, title, text, source): `src/academics/data.mjs:20-32`.
- Cause-and-effect model (`causes`, `blend`, `effects`): `src/academics/data.mjs:33-51`.
- Brochure invitation copy (`brochurePanels`: title, subtitle, invite, ticket, what, respect):
  `src/academics/data.mjs:62-68`.
- Web rendering: `timelineHTML()` `src/academics/subject-pages.ts:98`; `causeEffectHTML()`
  `src/academics/subject-pages.ts:99`; interactive booklet `src/academics/subject-pages.ts:101-106`;
  Social Studies section `src/academics/subject-pages.ts:107-115`.
- Print rendering (tri-fold, two A4-landscape sheets: outside spread + inside spread with timeline and
  cause/effect): `src/academics/print-page.ts:31-34`. It is two physical sheets, not a literal 2-page A4
  booklet; the interactive web booklet is 4 pages (Ticket, Celebration, Timeline, Blending).
- In-world exhibit: `src/world-learning-data.mjs:19-25` (`id:'culture'`, `stop:'threshold'`, six pages
  including `timeline` and `Cause → practice → effect`). Placard: `src/creative/exhibit-placards.mjs:43-54`.
- Stop today: **#1 The threshold** (`threshold`), not #2 Calle de las Flores.
- Status: copy EXISTS; the requested 2-page timeline + cause-and-effect brochure form is PARTIAL in
  the old renderers. A 2-page data draft now exists at `src/academics/tour/social-brochure.mjs:16` (`pages` at `:32`):
  page 1 has the 11 timeline rows, page 2 has causes/blend/effects. Presenter: Mokhless; visitor: Ahmad.

## Science — Skeleton, joints, collagen/composition, newborn vs adult

EXISTS as facts and SVG; the per-bone/per-joint "info card" shape required by the viewer is PARTIAL.

- 18 labelled bones (`bones`: id, name, common, role, coordinates, side): `src/academics/data.mjs:317-336`.
  That is 18, i.e. more than the required 10+.
- Skeleton SVG with labelled groups: `src/academics/skeleton-svg.mjs:10-32` (labels built at lines 30-31).
- Skeleton functions: `src/academics/data.mjs:337-343`.
- Movement notes (muscles pull, antagonistic pairs, tendons, ligaments, cartilage/synovial fluid):
  `src/academics/data.mjs:344-350`.
- 3 joint types with movement: `src/academics/data.mjs:351-355` (hinge, ball-and-socket, pivot);
  rendered `src/academics/subject-pages.ts:169-174`.
- Collagen + bone composition: `src/academics/data.mjs:356-360` (`boneChemistry`: hydroxyapatite
  ~two thirds, collagen, why skeletons last); rendered `src/academics/subject-pages.ts:181`.
- Newborn vs adult: `src/academics/data.mjs:157-161` (`scienceTask1Extras.boneCounts`: adult 206,
  newborn about 270–300); rendered `src/academics/subject-pages.ts:176`.
- In-world exhibit: `src/world-learning-data.mjs:45-53` (`id:'anatomy'`, `stop:'graves'`, `level:'graves'`,
  skeleton/joints/ball/pivot/muscle pages). Placard: `src/creative/exhibit-placards.mjs:99-111`.
- Interactive skeleton UI: `src/world-study-ui.ts:20` (`studyBone`), `:23` (18 `boneFacts`),
  `src/world-learning-data.mjs:69-71` (`boneFacts`).
- Stop today: **#23 Among the memories** (`graves`), not #20 Cemetery or #21 Inside the tomb.
- Status: facts and SVG EXIST; a consolidated viewer card data file now exists at
  `src/academics/tour/skeleton-cards.mjs:33` (18 bones at `:44`, 3 joint types at `:47`, collagen at
  `:50`, composition at `:56`, newborn vs adult at `:60`; reuses `data.mjs`). Presenter: Omar; visitor: Ahmad.

## Science — Embalming steps with materials

EXISTS as copy, attached to the wrong stop for the brief.

- `embalming` data: note, why, `materials` (preservatives/antimicrobial/moisture), `steps`
  (assessment, preparation, specialist preservation, final care), chemistry (cross-link), safety:
  `src/academics/data.mjs:361-377`.
- Read rendering: `src/academics/subject-pages.ts:183` (materials) and `:184` (process + diagram).
- Print poster rendering: `src/academics/print-page.ts:50` (`poster()` materials + steps).
- In-world exhibit: `src/world-learning-data.mjs:26-32` (`id:'chemistry'`, `stop:'workshop'`, pages
  "Preserving an avatar" and "Materials & their roles").
- Stop today: **#16 The paper-flower home** (`workshop`), not #22 Tomb 4 & side altars (`tombs`).
- Status: copy EXISTS; tour-shaped steps+materials file now exists at `src/academics/tour/embalming.mjs:13`
  (4 steps at `:27`, 3 material groups at `:26`; reuses `data.mjs`). Presenter: Omar; side-altar host: Maya; visitor: Ahmad.

## French — Reporter interview, 8–10 sentences B1.1, reply choices, EN subtitles

PARTIAL. The existing interview is a fixed 8-turn script at the celebration courtyard.

- FR interview data: `src/language-interviews.json:12-53` — 8 turns (4 reporter questions, 4 tourist
  answers), each with `text` and `translation` (English). It covers reason for trip (turns 1–2),
  impressions/meaning (turns 5–6) and advice (turns 7–8).
- Rendering: `src/academics/subject-pages.ts:118-121` (`fr`, `dialogueHTML`) and `:123-133`
  (`frenchHTML`, includes script, Task Sheet 1, vocabulary, storyboard, Step 9 prompts).
- Print script: `src/academics/print-page.ts:36-37`.
- Guide script excerpt: `src/academics/guide-data.mjs:61-67` (`scene:'Film courtyard · Français'`,
  `target:{realm:'living',id:'celebration'}`).
- In-world exhibit: `src/world-learning-data.mjs:54-62` (`id:'production'`, `stop:'celebration'`, pages
  "French & German interviews" and "German comic").
- Stop today: **#10 Celebration courtyard** (`celebration`), not #11 Plazuela de las Flores (`plazuela`).
- Missing from the old data vs the brief: no greeting, no origin/nationality, no farewell, and no
  choose-your-reply choices. The old data is a linear 8-turn script, not a branching B1.1 exchange.
  The old file also names the speakers only as `Journaliste`/`Touriste`.
- Status: the missing parts now exist in `src/academics/tour/french-interview.mjs:12`: 10 turns, greeting +
  origin, reason, impressions, farewell, 3 reply choices for each tourist turn, EN subtitles. Speakers:
  Sara (reporter) and Ahmad (tourist). Data only; not wired into the tour.

## German — Comic "Eine Zitrone für Oma" + optional dialogue

PARTIAL. The comic exists; the required stall-keeper dialogue does not.

- Comic data (8 panels, reporter/tourist, DE + EN, Task Sheet 1, vocabulary, individual prompts):
  `src/academics/data.mjs:221-276`. Rendering: `src/academics/subject-pages.ts:135-152`
  (`germanComicDialogueHTML`, `germanHTML`). Print: `src/academics/print-page.ts:38-42`.
- In-world exhibit: `src/world-learning-data.mjs:54-62` (`id:'production'`, page "German comic ·
  Eine Zitrone für Oma"). Placard: `src/creative/exhibit-placards.mjs:113-124`.
- Guide script excerpt: `src/academics/guide-data.mjs:68-74` (`scene:'Film courtyard · Deutsch'`,
  `target:{realm:'living',id:'celebration'}`).
- Stop today: **#10 Celebration courtyard** (`celebration`), not #14 lantern market or #17 family kitchen.
- Stall-keeper / market dialogue: **MISSING** in the pre-draft codebase. Searches for `Stallhalter`,
  `Marktfrau`, `stall keeper` find only a code comment (`src/world/artisan-quarter.ts:1104`), no dialogue.
- Status: comic EXISTS. A new A2/B1 stall-keeper dialogue now exists at
  `src/academics/tour/german-stall.mjs:10` (9 turns, DE + EN). Speakers: Sara (reporter/stall keeper)
  and Ahmad (tourist), matching Sara's German #14 role in section 5b.

## ICT — CD cover front/back, 10 items

EXISTS as artwork data; the 10-item caption set is PARTIAL because the element list names 7 items and
the other required items sit in separate fields.

- `cdSpec`: title, tagline, front 120×120 mm / 1417×1417 px, back 150×118 mm / 1772×1394 px, 300 ppi,
  summary, sponsors, copyright, barcode, `elements` (7 entries: Title, Logo, Combined images, Summary,
  Sponsors, Barcode, Copyright), `techniques`, `colours` (5 swatches): `src/academics/data.mjs:287-314`.
- Web viewer and sections: `src/academics/subject-pages.ts:155` (`cdViewerHTML`) and `:156-165`
  (`ictHTML`; dimensions at `:160`, elements at `:161`, colour-wheel copy at `:163`).
- Print CD front/back with `[data-layer]` layers: `src/academics/print-page.ts:45-49`.
- In-world exhibit: `src/world-learning-data.mjs:38-44` (`id:'design'`, `stop:'playroom'`). Placard:
  `src/creative/exhibit-placards.mjs:85-96`.
- Stop today: **#7 Upstairs, together** (`playroom`) — matches the brief.
- Missing vs the brief: a single 10-item caption set. The 3 source pictures are named in prose and the
  print art, not as captions; dimensions and colour wheel are not in `elements`. The 10-caption draft
  now exists at `src/academics/tour/ict-captions.mjs:14` (10 items at `:22`: front dimensions, back dimensions, colour wheel,
  three pictures, title, summary, sponsors, barcode, logo, copyright; reuses `cdSpec`). The ICT
  presenter is still unassigned in section 5b, so the file contains captions only, no speaker.

## Maths — Six functions + developer dialogue

FUNCTIONS EXIST. DEVELOPER DIALOGUE WAS MISSING in the old code; a draft now exists.

- Six functions with equation, domain, range, derivation work and `a = −0.5` for each parabola:
  `src/academics/route-graph.mjs:19-25`. The graph draws the same `graphSegments`
  (`src/academics/route-graph.mjs:6-17`). `src/learning-trail.mjs` supplies `graphSegments` and
  `routeFunctions` is rendered at `src/academics/subject-pages.ts:48-60`.
- In-world exhibit: `src/world-learning-data.mjs:12-18` (`id:'math'`, `stop:'playroom'`, pages with
  "Three lines", "Three parabolas", "Why the joins meet"). Placard: `src/creative/exhibit-placards.mjs:29-40`.
- Fixed placement: `src/world/exhibit-model.mjs:8` overrides the math exhibit position to
  `[-22.0, 3.3, -11.0]` in the Playroom.
- Guide script uses real student names as presenters, not a developer character:
  `src/academics/guide-data.mjs:47-60` (`jump` and `math` sections; speakers named).
- Stop today: **#7 Upstairs, together** (`playroom`). The brief's maths stop is an OPEN QUESTION
  (#8 West Study vs #7 Playroom); current code resolves to #7.
- Developer dialogue: **MISSING** in the old code. No generic game-developer dialogue exists; the only
  maths "talk" is the guide script above. A draft now exists at `src/academics/tour/maths-developer.mjs:25`:
  Karim (generic game developer) and Ahmad (tourist), 11 turns, cart/marigolds/banners becoming game
  objects, then the six-function runner. The file records both #7 and #8 because section 7 is open.

## English (section 5 row, not one of the six in-world subjects)

EXISTS; listed for completeness because it is in section 5.

- 4 persuasive techniques + counterclaim/refutation: `src/academics/data.mjs:131-140`; rendered
  `src/academics/subject-pages.ts:93`.
- Story / elements / devices: `src/academics/data.mjs:71-89`; `src/academics/subject-pages.ts:87-95`.
- Exhibits: `id:'story'` at `stop:'home'` (`src/world-learning-data.mjs:6-11`) and `id:'rhetoric'` at
  `stop:'kitchen'` (`src/world-learning-data.mjs:33-37`); placards
  `src/creative/exhibit-placards.mjs:15-26` and `:71-82`.
- Group video / presentation guide: `src/academics/guide-data.mjs:18-103` (includes `rhetoric` and
  `closing`), `src/academics/print-page.ts:52-56` (`videoScript`), `src/presentation-notes.ts`.
- Stop today: story **#3 `home`**, persuasion **#17 `kitchen`**; the group video belongs to the
  theater/finale (World of the Dead), matching the brief's "not rebuilt".

## Bottom line

- Already present and reusable: Social Studies timeline + cause/effect copy; Science bone/joint/
  composition/age facts and embalming copy; French 8-turn interview with EN translations; German comic;
  ICT `cdSpec`; Maths six functions; English persuasion. All attached to stops, but several are on a
  different stop than the brief proposes (Social #1 vs #2; French/German #10 vs #11/#14/#17; Science
  #23/#16 vs #20/#21/#22). Every existing stop above is read from the exhibit `stop` field, so none is
  UNKNOWN.
- Text that was missing and is now drafted as data-only files under `src/academics/tour/`, with no
  engine edits: French greeting/origin/farewell + reply choices (`french-interview.mjs`); German
  stall-keeper dialogue (`german-stall.mjs`); generic maths developer dialogue (`maths-developer.mjs`);
  a 10-item ICT caption set (`ict-captions.mjs`); a literal 2-page brochure copy (`social-brochure.mjs`);
  per-bone/per-joint viewer cards (`skeleton-cards.mjs`); embalming steps/materials (`embalming.mjs`).
- Speakers in every draft come only from section 5b: Mokhless, Sara, Maya, Omar, Malek, Karim, and
  Ahmad as tourist. The ICT presenter remains UNASSIGNED, so `ict-captions.mjs` has captions only.
