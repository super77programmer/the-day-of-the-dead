# Version 68 report coverage and acceptance matrix

Audit date: 2026-11-28. Input: **Day_of_the_Dead_Live_Website_Audit_2026-11-28.pdf**, 66 pages, supplied in attachment `1df302f0-c332-47c8-96f4-82e1ab6dadf2`. Pages 3–66 contain the 64 sections covered below; pages 1–2 are the cover and contents.

## Scope and evidence rules

The inspected Git baseline is `218dac3b1bf58bbf13b9fe789f7412148e2b5b08`, branch `audit/original-v68`. This matches the source SHA cited by the supplied live-site report. The initial worktree was clean. The report's other dirty checkout at `d5d418a…` is **not** the baseline used here. Selecting this source does not imply that every historical branch has been integrated.

This is a source, file-integrity and automated audit, with a record of the supplied report's rendered observations. It is **not a new live-site acceptance pass**. Concurrent remediation is occurring in this same worktree. Checks below are snapshots taken during that work, not validation of a final frozen release. Code changes require the final combined verification and browser pass described below. This agent changed only this matrix and README; other agents own application fixes.

Status vocabulary:

- **Verified source/check:** independently checked here; only the specified assertion is established.
- **Reported:** rendered finding in the supplied PDF, not independently reproduced here.
- **Candidate:** remediation is being prepared in the worktree; acceptance remains open.
- **Open:** evidence, implementation or human judgement is still needed.
- **Gate:** must be resolved or explicitly accepted before calling the corrected release complete.

The PDF's 6.8/10 score is a reviewer's subjective assessment. It is not an FPS, accessibility-conformance or school-compliance measurement.

## Full report matrix

| PDF page / section | Status and present evidence | Next action and acceptance evidence |
|---|---|---|
| 3 Executive verdict | Reported overall quality assessment; useful priorities, not a fresh measurement. | Reassess after fixes using the same rubric and screenshots, without claiming an objective quality score. |
| 4 Scope/current release | Verified source: baseline SHA matches report's v68 source. Served version not rechecked here. | Release owner records actual Site version, served build SHA, date and URL after publication. |
| 5 Method/limits | Report acknowledges desktop samples, incomplete device/audio coverage. Same limits apply to imported findings. | Keep reported/source/rendered/device evidence distinct in final release notes. |
| 6 Rating rubric | Reference, no implementation requirement by itself. | Use its dimensions for a before/after human review, not a test-pass claim. |
| 7 Scorecard | Reported strengths and gaps, not independently rescored. | Link every claimed improvement to the issue and acceptance check below. |
| 8 Release/build marker | Reported P1 mismatch: Site v68 versus older in-app build. Gate until served identity is coherent. | Publish one frozen commit; compare metadata, in-app build and deployed source marker, including cache/reload. |
| 9 Brand hierarchy | Reported P2 confusion between The Day of the Dead and Paths of Remembrance. | State project title and story subtitle consistently in hero, reading header and metadata; review narrow layouts. |
| 10 Entry hero | Reported P2 competing entry choices. | Make 3D, reading and school activities understandable before entry; keyboard order and 390px render review. |
| 11 Team credit visibility | Reported P1: only five of seven visible at 1280×720. | Show the approved credit format without clipping; check all seven roles or initials at desktop/mobile and increased text size. Consent is separate (p49). |
| 12 Entry expectations | Reported free roam begins at Lantern Street, stop 2/24. | Explain starting location or change initial destination deliberately; assert matching heading, counter and camera. |
| 13 Startup feedback | Verified source: lazy runtime import, loading status, first-view shader preparation, reading fallback and retry exist. Two readiness tests pass. Report's ~9sec is one observation, not a benchmark. | Show meaningful stages to the user; measure cold/warm entry on actual GPU/phone and simulate renderer failure. Retain working reading path. |
| 14 First 3D view | Reported oversized spatial welcome text. | Review entry camera and text safe area at all target sizes; ensure important scene and controls remain visible. |
| 15 Living inventory | Verified source: 24 ordered stops in `src/world/journey.mjs`, matching PDF p66. | Give each stop a clear action/purpose; manually visit all 24 both sequentially and directly. Data presence is not traversal acceptance. |
| 16 Afterlife inventory | Verified source: 15 ordered destinations in `src/afterlife-journey.mjs`, matching PDF p66. | Explain map legend and fantasy framing; visit all 15, including upper galleries and Sky Crown. |
| 17 Route/document drift | Verified source: baseline README said 25, actual route is 24 (PDF's 19 was another checkout). README corrected here; old QA remains historical. | Check generated documents against current data; do not rewrite historical test totals as current results. |
| 18 Dock density | Reported P2 excess controls/nesting. | Define primary movement/action and secondary settings; inspect focus, overlapping panels and phone ergonomics. |
| 19 District shortcuts | Reported P2 unclear jumps. | Label destination/area, show arrival feedback and preserve return/resume semantics; test jumps in each realm. |
| 20 Academic/free roam | Reported P2 competing modes. | Use clear Guided / Explore / Read / School distinctions; check entering/exiting each without losing place or trapping controls. |
| 21 Lucía story promise | Reported first route does not establish the promised protagonist. Written story and games mention Lucía. | Either introduce a visible story arc at appropriate stops or narrow the promise; human continuity review of intro, route, ending and written story. |
| 22 Family home | Reported strength plus scene-polish request. Candidate 3D edits owned elsewhere. | Review room scale, focal altar, clear doorway/stairs, recognizable household work and adjacent fiction label. |
| 23 Domestic realism | Reported repeated boxes/symmetry. Candidate surface/room edits require render review. | Inspect furniture support, material variation, useful actions and natural clear passages; retain collision/budget checks. |
| 24 Ofrenda/respect | Report praises family-variation explanation. Text presence does not establish cultural acceptance. | Keep interpretation adjacent to objects and identify invented family; request human cultural review. |
| 25 Plaza/market | Reported coherent neighborhood with repetition. Candidate geometry edits not accepted by this matrix. | Review regional reference board, roof/shop variation, cashier/photo/altar tasks and walking clearance; avoid unsourced regional claims. |
| 26 Workshops/kitchen | Reported need for actual preparation rather than static displays. | Define one readable preparation sequence per scene; test interaction, poses, tools and route without adding arbitrary objects. |
| 27 Cemetery | Reported quiet atmosphere is a strength. | Preserve quiet movement and lighting; explicitly distinguish real remembrance context from fictional crossing. |
| 28 Garden/ending | Reported P2 unclear optional gesture and exits. | Label gesture as website-created and optional; verify Skip, Return, Replay and saved-state behavior. |
| 29 Afterlife framing | Reported P1 fantasy architecture could read as cultural fact. Gate for editorial acceptance. | Put concise fiction framing at entry, map and first stop, not only in distant notes; human review of claims. |
| 30 Arrival Terrace | Reported need for costume/provenance context. | Keep welcome recognizable, human figure visible and accessible text; distinguish original costume design from documented tradition. |
| 31 Grand Opera direction | Reported coherent red/gold setting but weak relationship to remembrance. | Explain music/memory metaphor and regional-fiction boundary; validate stage sightlines and route purpose. |
| 32 Afterlife coherence | Reported 15-stop sprawl. | Give every stop a distinct one-line story function; consolidate only after checking progress, maps, activities and direct links. |
| 33 Characters/animation | Reported need for purposeful tasks, gaze and timing. Geometry checks do not judge acting. | Review full motion cycles, greetings, crowd personal space and quiet cemetery behavior from multiple positions. |
| 34 Geometry/materials | Reported flat surfaces/box forms. Candidate material edits not visually accepted here. | Prefer limited bevel/roughness/timber/tile/cloth improvements with clear references; check low/high quality and geometry budget. |
| 35 Lighting/palette | Reported excessive bright accents. | Ground lights in visible fixtures, preserve altar/route hierarchy and structural shadow; inspect interiors and reduced-motion state. |
| 36 Spatial titles | Reported titles can compete with faces/action. | Fade/place within camera safe zones; review entry, home, plaza and opera at desktop/mobile and all text sizes. |
| 37 Hotspots | Reported overlap and inconsistent verbs. | Check stable placement, >=44px targets, consistent action names and alternate access; test crowded and edge-of-viewport views. |
| 38 Reading structure | Report identifies reading as a strong alternative. | Preserve first-class entry, accurate headings/time expectations and corresponding 3D links. Test without a working renderer. |
| 39 Reading header collision | Reported P1 1280px Menu/Enter-3D overlap and clipped final navigation item. | Candidate CSS must be checked at 1280px, narrower widths and text zoom; all header links visible and pointer/keyboard reachable. |
| 40 Cultural claims | Source includes UNESCO/INPI and other named sources; existence is verified, interpretation is not. | Map claims to appropriate references and label fictional synthesis; request human cultural review. |
| 41 Regional coverage | Report discusses Pátzcuaro, Xantolo and Mixquic. | Distinguish specific communities, histories and imagined Michoacán-inspired setting; do not present one universal practice. |
| 42 Source/link quality | `src/academics/data.mjs` contains labelled URLs; not all destinations were fetched. | Deduplicate, verify redirects/status and relevance, date checks and map claims. A reachable URL alone does not validate a claim. |
| 43 Ofrenda tabs | PDF reports Portrait→Marigolds worked; not a fresh interaction check. | Test all ten tabs by keyboard/touch, selected state, focus, announced panel name and small-screen overflow. |
| 44 School integration | Verified 9 `projectGames`, 103 tasks; prepared activity coverage is not submission proof. | Compare complete official brief/rubric to every subject; teacher confirms language mix/native-game interpretation; students supply required participation/evidence. |
| 45 French/German/captions | Baseline had remote 30sec previews only. Candidate now adds local voiced H.264/AAC editions with default WebVTT tracks, beside previews; structural media results below. | Human checks script completeness, pronunciation, turn-taking, audible quality and caption sync; test both players/cemetery screen. AI voices do not replace student speaking. |
| 46 Audio controls | Reported P1/P2 fragmented audio ownership. Multiple playback paths exist. | One understandable global sound preference must govern original score, native soundtrack, embeds and interactions; verify status matches audible result. |
| 47 Music off contradiction | Reported P1 checkbox off while soundtrack still playing. Candidate preference changes owned by release agent. | Test fresh/saved sessions, free/guided entry, realm changes, pause/seek, local overrides and optional film music; assert no audible source after master off. |
| 48 Music rights/external player | Verified two same-origin supplied AAC recordings exist, plus optional external selection. Supplied file does not establish publication rights. | Identify actual bundled/external sources consistently; owner establishes recording/publication rights or substitutes cleared material; label optional embeds before network playback. |
| 49 Public roster | Baseline `src/academics/data.mjs` contains seven full student names and class/group; not repeated here. Consent evidence not supplied to this audit. | Owner confirms approved public identity format/consent or minimizes names across HTML, scripts, PDFs, downloads and metadata. |
| 50 Existing dedication | Report saw a pre-existing personal value; report does not establish its origin. Candidate private-session changes underway. | Test pristine storage, legacy save, opt-in persistence, clear/forget, backup and reload. Do not seed or expose another person's dedication; explain storage accurately. |
| 51 Illustration rights | Baseline ledger acknowledged unclear license for archive illustration; candidate removes asset/replaces reference. | Verify no public/downloaded copy or stale reference remains; retain provenance for replacement and review final build. |
| 52 Keyboard/focus | Report had partial menu/tab checks only. | Walk all primary flows using keyboard, including dialogs, Return, Escape, tab panels, movement and visible focus restoration. |
| 53 Screen reader | Semantic reading view exists; no actual screen-reader pass here. | Test headings, destinations, region/state announcements and alternate access with a real screen reader; do not treat canvas narration as equivalent spatial access. |
| 54 Motion/quality | Source exposes settings; readiness/performance/motion tests passed as scoped below. | Verify settings across startup, transitions, flight, escort, particles and saved sessions. Reduced motion must keep navigation/content available. |
| 55 Mobile coverage | Report P1 explicitly unverified. No physical device or new emulated render in this audit. | 390×844 and 360×800 plus tablet, landscape and actual phone; test reachability, safe areas, text, gestures, controls and device timing. |
| 56 Archive/performance | PDF archives 80.1MB vs 58.9MB (+36%) are packaging sizes, not page transfer. Large editable/download assets independently identified below. | Capture initial-route network waterfall, cold/warm startup, frame intervals, GPU/CPU and memory on hardware. Keep downloads lazy; reduce measured bottlenecks. |
| 57 Public metadata | Reported P2 accuracy/preview concerns. Candidate index changes are not served verification. | Confirm title, description, social preview, fiction framing and accessibility of public URL in logged-out browser. |
| 58 Source reconciliation | Gate: verified exact clean v68 baseline before concurrent fixes. No reset/merge of unrelated dirty checkout performed. | Freeze combined source, capture diff/commit and retain unrelated work; release from that exact tested commit. |
| 59 Document drift | README route/media inaccuracies corrected here. Other historical docs still contain superseded inventories and media claims. | Label historical evidence, reconcile current assets/provenance/requirements docs, and generate counts from route data when possible. |
| 60 Severity register | P0/P1/P2 are review priorities, not proof of safety/closure. | Maintain issue owner, exact commit, reproduced evidence and acceptance result; do not mark unchecked P1s closed. |
| 61 Fix order | Follow source identity → user-visible P1s → media/culture/privacy → refinement/performance. | Freeze interfaces between parallel agents; validate combined build before publishing. |
| 62 3D world brief | Design work should strengthen meaning, scale and readable actions, not simply asset count. | For each changed scene record purpose, focal action, camera/route, accessible text, references and performance budget; compare before/after renders. |
| 63 Corrected-build acceptance | Gate open: no final frozen source, served identity or full browser evidence recorded by this audit. | Run final checks, publish only approved source, compare served SHA, clear stale cache and retest release-critical flows. |
| 64 QA matrix | This document covers every report section; it does not claim every interaction has passed. | Execute device matrix below and retain failures as actionable issues, not omitted limitations. |
| 65 Final judgement | PDF reviewer's score retained as historical evidence. | Human reviewer reassesses corrected exact release; do not promise a score or universal perfection. |
| 66 Route appendix | Verified counts/order match source: 24 living, 15 Afterlife. | Use source IDs listed below for exhaustive direct and sequential route evidence. |

## Independent validation results

### Automated checks

- `npm run check` and `npm run build` completed successfully. Vite transformed 210 modules; build took 7.50s in this container. **Build duration is not browser startup duration.**
- Focused Node run: **26/26 passed**, no skips, about 29.6s. Files: `startup-readiness`, `journey-performance`, `phase14-three-modes-and-perf`, `phase15-perf-and-study`, `afterlife-motion-visibility`, `local-media`, `bundled-soundtrack`, `local-soundtrack-ui` tests.
- Readiness checks show distant pending textures do not gate first view, and initial shader failure rejects entry to the existing fallback. Source `main.ts` records startup stages and has failure details/retry; this does not establish meaningful visible progress during a long real load.
- `npm run audit:world` passed: 425×613 grid at 0.25m, 154,831 walkable cells, 100% of those reachable from Arrival Terrace; all 15 destination entries standable/reachable with four sampled exits; 18 tour frames, zero destination failures.
- Geometry diagnostic passed its scope: 68 candidate prop boxes, zero reported clipping/floating groups and zero degenerate bounds. **35,043 architectural/actor/theme boxes were excluded.** This is not a claim that all geometry is clear or that there are zero rendered draw calls. Its 35,231 mesh submissions (33,600 instanced) are diagnostic scene items, not measured GPU draw calls.
- These commands ran while other agents were making candidate changes. Final release owner must run `npm run verify` on the frozen combined commit; this audit did not rerun the whole suite or benchmark a physical device.

### Media and captions

| Asset | Independent file evidence | Acceptance still needed |
|---|---|---|
| Bundled song 1 | AAC audio, 237.388s, 3,824,891 bytes; manifest integrity/order tests passed. | Listening, actual browser playback/permission, global mute, publication rights. |
| Bundled song 2 | AAC audio, 233.593s, 3,783,550 bytes; manifest integrity/order tests passed. | Same, plus transition and seek/pause synchronization. |
| Current 3D course MP4 | H.264 960×540, 19.640s, 276,887 bytes, no audio stream. This is the course demo, not a language film. | Human review of the recorded mathematical demonstration. |
| Candidate French full edition | `/project/interviews/fr.mp4`: H.264 + AAC, 42.708333s, 1,389,783 bytes. VTT: 8 timed cues from 0–42.708s, ordered and inside duration. | Script coverage, speech quality/pronunciation, exact caption sync, browser rendering and learner comprehension. |
| Candidate German full edition | `/project/interviews/de.mp4`: H.264 + AAC, 46.375s, 1,493,087 bytes. VTT: 8 timed cues from 0–46.375s, ordered and inside duration. | Same. |
| HeyGen character previews | `src/language-films.mjs` labels two remote 30-second character clips. They remain separate from the full editions. | Both attempted HTTP HEAD requests failed at the environment proxy (`CONNECT` 403), so current remote availability, audio, captions and expiry were not verified. This is not evidence the origin is broken. |

The candidate `captionedInterview()` helper attaches a default language-specific `<track kind="captions">` and labels AI voices. File/track presence does not establish audible completeness or cultural/language quality. Neither AI voices nor prepared scripts count as students performing their assigned speaking work.

### Asset weight and performance interpretation

Before candidate language editions, `public/` was approximately 75MiB, with `project/` about 61MiB, `media/` 7.3MiB and `academics/` 5.2MiB. Large files included the brochure PDF (~8.7MiB), editable ORA artwork (~7.7 and 6.2MiB), editable XCF (~5.1MiB), school brief (~4.9MiB), two soundtrack recordings (~3.7MiB each), and interview PDFs (~2.9 and 2.3MiB). Keep editable originals as explicit downloads; do not preload them just because they ship in `dist`.

The two candidate full interview MP4s add about 2.75MiB combined; their players use `preload="none"`. An on-disk total or compressed Site archive does not establish initial request bytes, decoding memory, texture upload cost, FPS, or a cause of the reported archive growth. No new hardware benchmark is claimed.

## Route coverage identifiers

**Living (24), in order:** `threshold`, `street`, `home`, `music-salon`, `hearth-parlor`, `family`, `playroom`, `west-study`, `overlook`, `celebration`, `plazuela`, `plaza`, `crossing`, `market`, `artisan-courtyard`, `workshop`, `kitchen`, `preparation`, `avenue`, `cemetery`, `tomb`, `tombs`, `graves`, `garden`.

**Afterlife (15), in order:** `terrace`, `sky-overlook`, `customs`, `spirit-street`, `bakery`, `flower-shop`, `alebrije-gallery`, `cafe`, `lantern-court`, `foyer`, `court`, `waterfalls`, `concert`, `upper-galleries`, `sky-crown`.

Direct endpoints, grid connectivity and route definitions do not prove an uninterrupted walk, useful camera framing, understandable instructions or accessible activities at every stop.

## Remaining acceptance work and ownership

| Owner | Work before closure | Record |
|---|---|---|
| Release/integration agent | Freeze source; final TypeScript, world audit, whole Node suite and production build; source/build metadata; global sound and storage fixes; release diff. | Exact commit, checks, served Site version and build marker. |
| UI/browser reviewer | Entry/credits, reading header, menus, all 24+15 destinations sequentially and directly, all ten ofrenda tabs, skip/return/resume, saved state, alternate reading path. | Device/browser/viewport, entry route, expected/actual, screenshot or trace, commit and result. |
| 3D scene owner | Household/shop actions and scale, supported fixtures, title/hotspot safe zones, opera composition, route readability and quiet cemetery behavior. | Before/after same camera, full animation cycle where relevant, collider/geometry budgets and measured device timing. |
| Media/content reviewer | Both local full interview editions, previews and scripts; all audio sources; claims/source links; distinction between cultural context and invented Afterlife. | Human listening/language/caption-sync review, claim-source register and recording/illustration provenance. |
| Project owner/students/teacher | Approved public credit/consent format, recording publication rights, official complete rubric, students' spoken work/reflections/photos/filming/printing/submission. | Actual approval or student evidence; prepared materials alone do not close these requirements. |

Minimum browser matrix: desktop 1280×720 plus small landscape, 390×844 and 360×800, tablet, one actual phone; normal and enlarged text; keyboard-only and a real screen reader; motion on/off and low/automatic quality; fresh, legacy and restored storage; cold/warm load and renderer failure; audible mute/play/realm transitions and true hidden-tab pause. Record actual device/GPU. Emulation and software rendering remain separate evidence categories.

**Rendered QA limitation:** this child agent's available tools did not expose the required managed browser/CUA control surface. A Chromium binary alone was not used to substitute an unsupported browser workflow. No new screenshot, live-site visit, touch interaction, listening pass, screen-reader pass or physical-device result is claimed here. Release-critical rendered acceptance remains open for the primary/browser reviewer.
