# MATHS CORRECTNESS REVIEW — `arena/maths-3d-game` 0705b3a + `arena/reorg-three-modes` a1b390f

**Reviewer:** MATHS-CORRECTNESS REVIEWER, report-only (no app pushes beyond report branch, no PR, no merge, no deploy, no credits). Prior MATHS-REVIEW.md covered `663e655` (stale); this is the re-review on current heads.  
**Exact commits reviewed (pinned):**  
- `arena/maths-3d-game` at **`0705b3a1a9f82f9956724848f116bb7e99e4dc9a`** — `polish(desktop): lay the bridge game out for 1366x768 and 1920x1080` (2026-11-30 21:21 UTC, built on `69ad322` `polish(scene): seat pier caps` → `5767434` `feat(maths): 3D story game for Task Sheet 2` → PR #39 head `a1b390f`). Worktree `/tmp/maths-3d-game` (detached `0705b3a`).  
- `arena/reorg-three-modes` head at **`a1b390f01987fa12cfeaf12b467594fca250a3d9`** — `feat(reorg): UI focus/inert/duplicate-menu fixes and film-description reconciliation` (2026-11-30 20:30 UTC, contains `3169a44` theater/placeholder + `bb3bc18` story-optional). Worktree `/tmp/reorg-three-modes` (detached `a1b390f`).  
**Target spec (final path):** `f1 y=0.5x [0,4]`; `f2 y=-0.5(x-6)²+4 [4,8]`; `f3 y=-0.25x+4 [8,12]`; `f4 y=-0.5(x-14)²+3 [12,16]`; `f5 y=0.25x-3 [16,20]`; `f6 y=-0.5(x-22)²+4 [20,24]` — joins at `x=4,8,12,16,20` must be `2,2,1,1,2` continuous.

**What this lane is not:** No browser production deploy; sandbox allowlist only `github.com,npm,pypi` — Playwright `cdn.playwright.dev` blocked (`ECONNRESET`). Desktop screenshots `1366x768`/`1920x1080` of `/maths-3d.html` are therefore **unverified visually** (plainly stated). Camera framing and contrast verified by computation + unit tests, not screenshots. No visual claims beyond code.

---

## 1. Computation — six functions, domains, five joins from `path.mjs` vs spec

**File:** `src/maths3d/path.mjs:1-90` — not restating functions, it **imports** them: `import {graphSegments} from '../learning-trail.mjs'` + `import {routeFunctions,routePoints} from '../academics/route-graph.mjs'` and maps `graphSegments.map(segment=>{shape,lo,hi,at,equation,domain,range})` into `SPAN_TARGETS[6]` at `:51-72`. The game, academic route, and printable sheet therefore **cannot drift**.

**Direct computation (no visual, reproduce with):**
```bash
node <<'NODE'
const p=[
 {at:x=>0.5*x, lo:0,hi:4},
 {at:x=>-0.5*(x-6)**2+4, lo:4,hi:8},
 {at:x=>-0.25*x+4, lo:8,hi:12},
 {at:x=>-0.5*(x-14)**2+3, lo:12,hi:16},
 {at:x=>0.25*x-3, lo:16,hi:20},
 {at:x=>-0.5*(x-22)**2+4, lo:20,hi:24},
];
for(let i=0;i<5;i++) console.log(`x=${p[i].hi}: ${p[i].at(p[i].hi)} vs ${p[i+1].at(p[i+1].lo)} ${Math.abs(p[i].at(p[i].hi)-p[i+1].at(p[i+1].lo))<1e-9?'✔':'GAP'}`);
NODE
```
**Result (deterministic, matches spec):**

| Join | Left (file) | Right (file) | Value | Spec |
|---|---|---|---|---|
| x=4 | `f1(4)=0.5×4=2` `learning-trail.mjs:19` | `f2(4)=−0.5×(−2)²+4=2` `path.mjs:57` → `SPAN_TARGETS[1].portLeft=2` | **2** | 2 ✔ |
| x=8 | `f2(8)=−0.5×2²+4=2` | `f3(8)=−0.25×8+4=2` | **2** | 2 ✔ |
| x=12 | `f3(12)=−0.25×12+4=1` | `f4(12)=−0.5×(−2)²+3=1` | **1** | 1 ✔ |
| x=16 | `f4(16)=−0.5×2²+3=1` | `f5(16)=0.25×16−3=1` | **1** | 1 ✔ |
| x=20 | `f5(20)=0.25×20−3=2` | `f6(20)=−0.5×(−2)²+4=2` | **2** | 2 ✔ |

**Domains:** `SPAN_TARGETS[0].lo=0` through `at(-1).hi=24` tiling `0-4-8-12-16-20-24` with `width=4` each (`path.mjs:60-62` `totalSealed` check). Vertices `f2(6)=4`, `f4(14)=3`, `f6(22)=4` (from `archFit` `h=(lo+hi)/2 k=at(h) a=(lo−k)/(lo−h)²` at `path.mjs:37-44`).

**Evidence files:** `src/learning-trail.mjs:18-24` canonical `graphSegments` 6 lines; `src/academics/route-graph.mjs:20-25` `routeFunctions` derivations `4a=−2⇒a=−0.5`; `src/maths3d/path.mjs:16-22` `TOLERANCE=1e-6 STUMBLE_HEIGHT=0.25 CROSSING_STEP=0.05`; `tests/maths3d-game.test.mjs:6-50` hard-coded `TASK_SHEET[6]` `equation/domain/range/ports` vs `SPAN_TARGETS` + `graphSegments` samples `9` points per span `1e-9`.



---

## 2. Can a player win without matching the real functions?

**Verdict: No — exactly one combination per span can seal, and crossing fails at the exact `x` with height delta.**

**How `checkSpan` works (`src/maths3d/path.mjs:145-200`):**
* `shape` must be `line` vs `arch` (`add('shape', curve.shape===target.shape)` `:152-160`) — wrong shape (“straight has no apex, survey marks (6,4)”) fails.
* `domain` must be `width===4` (`:162-168`) — `3 m` or `5 m` (from `WIDTHS=[3,4,5]`) fails with “`1 m of the gap is still open`”.
* `left` at `target.portLeft` (`:170-172`) — e.g. `f1 left 0`, `f3 left 2` — slope `0.4` vs `0.5` fails right-pier check `1.6 m`.
* `right` at `target.portRight` only if `width==4` else `ends in mid-air at x=…` (`:174-185`).
* `apex` for arches: `apex.h/k/offset/a` must match `target.apex` (`:187-197`) — offset `1.5` vs `2` fails with “survey marks (6,4)”.

**Exhaustive proof (test `maths3d-game.test.mjs:102-138` “exactly one combination … satisfies each span”):** Brute-forces all `SHAPES[2] × WIDTHS[3] × SLOPE_STEP 0.05 [-1..1] × CURVE_STEP 0.05 [-1.2..0.1] × APEX_OFFSETS[3]` — **41 slopes × 27 curves × 2 shapes × 3 widths × 3 offsets ≈ 6 k per span**. Finds `passing.length===1` per span with correct `width/shape` — no alternate curvature/offset wins.

**Crossing (`crossBridge` `path.mjs:210-276`):** Walks `x=0..24 step 0.05` over `buildSpan` curves; stops if `!sealed` (“deck runs out at x=…”) or `|Δy|>0.25` (“deck jumps 0.50 m at x=4”). Tests `maths3d-game.test.mjs:140-175` verify: open bridge stops at `0` “runs out”, partial at `8` (“runs out at 8.05”), `wrongSlope 0.4` jumps `0.5 m at x=4` with `spanIndex=1`, overshoot `width=5` jumps — all fail before (0,0)→(24,2).

**Repro (no browser):**
```bash
cd /tmp/maths-3d-game && npm ci && node --test tests/maths3d-game.test.mjs
# 17 passing includes "exactly one combination" + "correct build crosses" + "unfinished or wrong … refused at the place it fails"
```

**Close-button bypass:** Same check as Round 2 — `src/maths3d/game.ts:299-330` seal requires every `checkSpan` mark; modal close (`#mg-…-close` in `src/main.ts` for Academic Tour) does not set `sealed||won`. `bridgeReport.solved` (`path.mjs:220-240` `sealed===6 && valid===6 && joins.every(ok)`) is the only win.

---

## 3. Task Sheet evidence shown at the end — correct?

**Yes — certificate reads same data that sealing required.**

* **Table:** `src/maths3d/game.ts:340-356` `certificateHtml()` renders `routeFunctions.map(fn=> f<id> equation domain range)` into `<table>` caption “The six functions with their domains and ranges” — `equation/domain/range` are `SPAN_TARGETS` fields that `checkSpan` already enforced.
* **Joins:** `:345-355` `joins = PIERS.slice(1,-1).map(pier=> at x=pier.x, f_left gives portRight m and f_right gives portLeft m — the deck meets)` with `fmt(pier.x)` values `4,8,12,16,20` and heights `2,2,1,1,2` — matches §1.
* **Graph:** `routeGraphSVG({width:780,height:320, label:'Graph of the six connected functions from x=0 to x=24'})` at `:352` — same `graphSegments` source.
* **Derivations:** `:368-372` `Every derivation, as printed on the sheet` expands `fn.work.map(line=>…)` — the three-line workings `m=(2−0)/(4−0)=0.5 → y=0.5x`, `vertex form y=a(x−6)²+4 → 4a=−2→a=−0.5`, etc. from `route-graph.mjs:20-25`.

**Therefore evidence cannot show a different sheet than the game required** — all from `routeFunctions`/`graphSegments`.

---

## 4. SVG fallback labelled as fallback only

**Files:**
* `maths-3d.html:30-36` `<div class="mg-fallback-host" id="mg-fallback-host" hidden></div>` plus `footer mg-foot` link `2D bridge (fallback view)` (`:67`).
* `src/maths3d/fallback.ts:1-18` header comment: “The no-WebGL fallback: the same bridge, drawn as SVG. This exists only for machines where the 3D scene cannot start … it is not the main experience and the page says so plainly.”
* `src/maths3d/game.ts:164-180` mounts fallback only if `try{ new THREE.WebGLRenderer }catch → return null` or explicit `settings.view==='2d'` choice; sets `fallbackReason='This device could not start WebGL, so the page is showing its 2D fallback.'` and `usingFallback ? '2D fallback view' : '3D view · WebGL'` pill (`:194`). `fallback.ts:54-62` even writes `2D fallback · the 3D bridge needs WebGL` on the SVG.
* `src/maths3d/fallback.ts:6-8` `BridgeFallback.kind='2d'` vs `scene.ts:12` `BridgeScene.kind='3d'`.

**Not mis-presented:** No claim that SVG is main; `maths-3d.html` `noscript` points to printable Task Sheet, `game.ts:795` announce “3D bridge could not start … You can still build and cross.” Correct.

---

## 5. Camera framing math for 1366x768 and 1920x1080

**Math:** `src/maths3d/path.mjs:93-102` `fitDistance({fov,aspect,halfWidth,halfHeight,margin})` computes `hFov=2atan(tan(vFov/2)*aspect)` then `byWidth=halfWidth/tan(hFov/2)`, `byHeight=halfHeight/tan(vFov/2)`, `max*margin`. Scene uses it at `scene.ts:398-434` `HOME_LOOK (0,2.2,0) HOME_DIR (−0.52,0.44,0.82) FOCUS_DIR (−0.42,0.38,0.84)` with `PerspectiveCamera(42, aspect, 0.1,200)`; `camera.aspect=width/height` on resize (`:434-435`), `camera.updateProjectionMatrix()`.

**Targets:** Commit `0705b3a` message details layout `container 1680 px; stage:workbench 1.8:0.9` so `stage 850×558` at `1366x768` laptop and `1059×780` at `1920x1080` (from `game.css:37-310` `max-width:1680px`, `grid-template-columns:minmax(0,1.8fr) minmax(360px,0.9fr)`, `min-height:clamp(360px,calc(100vh−210px),780px)`, sticky `1041px+`, short-screen `@media (min-width:1041px) and (max-height:880px)` denser type).

**Test proving framing (`tests/maths3d-game.test.mjs:395-429` “3D camera frames …”):**
```js
// stages from CSS
{width:850, height:558} // 1366x768 laptop
{width:1059, height:780} // 1920x1080 screen
{width:700, height:590}  // narrow window
aspect=width/height; distance=fitDistance({fov:42, aspect, halfWidth:13.4, halfHeight:5, margin:1.14});
shot=visible(distance,aspect); // width=2d tan(hFov/2), height=2d tan(vFov/2)
assert(shot.width >= 24*1.08) // all 24 m in shot (≥25.9 m)
assert(shot.height >= 10)     // 4 m arches fit vertically
assert(narrow>wide)           // narrower pulls back, not crops
focus=fitDistance({fov:42, aspect:850/558, halfWidth:3, halfHeight:2.6, margin:1.06})
assert(focusShot.width >=6 && <12) // single span focused tight but not cropped
assert(scene.ts includes fitDistance( and camera.aspect)
```
**Result:** `ok 15` passing in `maths3d-game` suite (after `npm ci`). Computation shows `halfWidth 13.4 ≈ 24/2 + margin`, `halfHeight 5 ≈ 4m arch + valley`, fitted distance 1.14× ensures margin.

**Unverified:** Actual pixel-perfect framing at those resolutions (browser screenshots blocked — see §8) — math and unit test proven, visual not.

---

## 6. Contrast claims

**Claim in `0705b3a`:** “HUD chips, pills and the goal line use a darker translucent backing over the scene, and the view pill text was brightened.”

**Proven:** `src/maths3d/game.css:2-17` palette `--mg-bg:#120d1a --mg-panel:rgba(33,23,46,0.92) --mg-ink:#f7ecda --mg-muted:#c9b9c6 --mg-gold:#f4b353`; test `maths3d-game.test.mjs:432-460` “text on every surface clears WCAG AA” computes contrast via `luminance` ` (hi+0.05)/(lo+0.05)` over composited `over(fg,bg)` for surfaces `body text on panel (7:1), quiet on panel (4.5:1), gold labels (4.5:1), primary button #2b1706 on gold (4.5:1), sealed/wrong/readout/HUD/fallback (4.5:1)` — **PASS** `ok 16` in suite (17/17 after npm ci). No `4a=−2` or stale colour claim.

---

## 7. Real 3D game with story, objectives, fail/retry and fun, not a quiz

**Story:** `/maths-3d.html:3-11` “The Night the Bridge Forgot — Task Sheet 2 in 3D” + `src/maths3d/game.ts:1-4` “marigold viaduct over the barranca has lost its six spans … bridge-keeper, folded Task Sheet 2 is the survey” + `mg-intro: objectives` `<ol> 1 Read marks 2 Choose & seal each span 3 Leave no step 4 Walk procession (0,0)→(24,2)` + `mg-story` button.

**Objectives:** For each of 6 spans choose `shape line/arch` (`SHAPES`), `width 3/4/5` (`WIDTHS`), `slope −1..1 step 0.05` or `curve −1.2..0.1 step 0.05` + `apexOffset 1.5/2/2.5` (`path.mjs:22-33`), seal only when all `checkSpan` marks met (both pier heights `portLeft/portRight`, apex `h,k`, shape, domain) — `game.ts:242-330` workbench with `mg-check`, `mg-dot` sealed/broken/open.

**Fail/retry:** `crossBridge` stops at `run out` (unsealed) or `jumps 0.5 m at x=4` (`STUMBLE_HEIGHT=0.25` test `crossBridge`); `game.ts:615-724` `crossBridge` result `fail→failedSpan, crossingDetail at x=…`, `stopCrossing`, `crossingAgain Back to workbench`, `selectSpan(culprit,workbench)`, sound `fall()` tone `130Hz+98Hz`; `mg-crossing` status + detail + `Try again`.

**Fun (not quiz):** 3D valley `scene.ts:76-240` `three.js WebGLRenderer antialias`, valley ground `PlaneGeometry 120×80`, cliffs at `wx(0)→7.5` top `y=0` and `wx(24)→7.5` top `y=2`, petals `Points 240 drift sin`, marigold petals `0xf6b93f`, lanterns, seven-figure procession `WALK_Z 7`, camera focus per span & following camera during crossing `camera.lerp(camGoal,smoothing)` `scene.ts:383-390`, reduced-motion toggle, plan-line overlay toggle. No multiple-choice quiz; the one `project-games.mjs:19` distractor `y=−2(x−6)²+4` is inside `maths3d` game’s **workbench** as wrong-answer feedback, not game-over quiz.

**Evidence:** `tests/maths3d-game.test.mjs:6-296` + `scene.ts` `createBridgeScene` returns `null` if WebGL blocked → fallback, `view.kind==='3d'`; `game.ts` Story/Cross/Plan/Motion/Sound/Replay toolbar, `BRIDGE_KEY` localStorage persistence, `STUMBLE_HEIGHT` fail, `serializeBridge/hydrateBridge`.

---

## 8. Browser & screenshots — attempted, unverified

* Started `npm run dev -- --host 0.0.0.0` on `/tmp/maths-3d-game` (`vite` host:true allowedHosts:true, port 5173). `curl localhost:5173/maths-3d.html` → `200` HTML with `mg-canvas`/`mg-panel-body`/`mg-live`/`mg-fallback-host[hidden]`.
* Playwright `npx playwright install chromium` **blocked** (`ECONNRESET cdn.playwright.dev` — allowlist only `github.com,npm,pypi,files.pythonhosted.org`). Cached `~/.cache/ms-playwright 3 files` empty; `chromium_headless_shell-1248` executable absent. Prior attempt on `/tmp/reorg-three-modes` same. **No `1366x768`/`1920x1080` screenshots captured.** Camera framing (§5) and contrast (§6) therefore verified by **computation + unit tests** only; visual framing not claimed.
* Fallback for screenshots: none — do not claim.

---

## 9. Academic Tour progression & story-optional — does `a1b390f` contain them?

**Yes — both ancestor commits are ancestors of `a1b390f`:**

* `bb3bc18 feat(reorg): mark English story optional/archive` (2026-11-30 19:46) — `project-requirements.mjs: story step optional:true + archived note`, `subject-pages.ts: English optional:true placeNote “archive”`, `panels.ts: rd-optional-badge`, `site-menu.ts: English sm-optional`, `adventure/world-3d.ts`, `hub.css`. `git log a1b390f --oneline` includes `bb3bc18`.
* `3169a44 feat(reorg): finish Academic Tour progression — theater + group-video placeholder` (2026-11-30 20:01) — `public/math-bridge.html` bridge-done postMessage `math-bridge-complete`, `src/main.ts:77` `math-bridge-modal` with `Mark bridge complete` disabled until walked, `academic-theater-modal` with French film required (`fr.mp4`+`fr.vtt`), German comic required (`german-comic.jpg`), German film optional bonus (`theater-german-film` hidden note “bonus, not a gate”), `academic-video-placeholder-modal` honest placeholder “No student video has been recorded”, flow `bridgeDoneGate → bridge→theater→video→tour complete` with `close can’t bypass` (`closeBtn.onclick` checks `academicBridgeDone`). `a1b390f` log includes `3169a44`.
* `a1b390f` itself only adds `site-menu.ts` focus/inert and `subject-pages.ts` film-description reconciliation (3 files, no regression on theater/story).

**Confirmed:** `git show --stat a1b390f` → 3 files, `git show --stat 3169a44` → 2 files, `show --stat bb3bc18` → 7 files — all in `origin/arena/reorg-three-modes` head.

---

## 10. Exact commits reviewed — for re-review

* `0705b3a1a9f82f9956724848f116bb7e99e4dc9a` (maths-3d-game head, polished desktop) — `69ad322` → `5767434` → `a1b390f` → `origin/main 89904db`.
* `a1b390f01987fa12cfeaf12b467594fca250a3d9` (reorg-three-modes head, contains theater+story-optional) — `3169a44` + `bb3bc18` + `663e655`.
* Tests on `0705b3a` after `npm ci`: `tests/maths3d-game.test.mjs` **17/17 PASS** (includes Task Sheet 6 functions/domains/ranges, tiling `0..24 (0,0)→(24,2)`, shared pier `2,2,1,1,2`, game reads same functions, slope/apex `0.5/null/−0.25/null/0.25/null` + `6,4,−0.5`, wrong-shape/reach/number messages, exactly-one-solution exhaustive, correct crossing `0,0→24,2`, unfinished/wrong refused at `0`/`8.05`/`jumps 0.5 at 4`, persistence, fmt, page wired to 3D fallback, full playthrough `choose+seal+cross+certificate`, camera framing on `1366x768`+`1920x1080`, WCAG AA contrast, desktop layout).

---

**No stale `a=−2` displayed, no close-button bypass, fallback correctly labelled, Task Sheet evidence correct, game is real 3D story crossing with fail/retry — not a quiz. Camera/contrast proven by computation+tests; screenshots unverified visually as browser unavailable.**

*Report lives on `arena/maths-review` (report branch only) as `MATHS-REVIEW.md`; this is the pushed update covering `0705b3a` + `a1b390f`.*
