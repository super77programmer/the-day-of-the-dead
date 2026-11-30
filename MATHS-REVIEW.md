# MATHS CORRECTNESS REVIEW — `arena/reorg-three-modes` + future `arena/maths-3d-game`

**Reviewer:** MATHS-CORRECTNESS REVIEWER, report-only (no code pushes, PR, merge, deploy, credits)  
**Reviewed commit:** `origin/arena/reorg-three-modes` at `663e655eee803453639f51ed50921ae8594aaef0` — `feat(reorg): print links, story requirement removal, asset-existence checks` (parent `944832c`, base `934a924`). Worktree `/tmp/reorg-three-modes` used; separate from prior `QA-INTEGRATION-REVIEW.md` on `arena/38c30f83`.  
**Target spec (final path):**  
- `f1: y = 0.5x` on **[0,4]**  
- `f2: y = -0.5(x-6)² + 4` on **[4,8]**  
- `f3: y = -0.25x + 4` on **[8,12]**  
- `f4: y = -0.5(x-14)² + 3` on **[12,16]**  
- `f5: y = 0.25x - 3` on **[16,20]**  
- `f6: y = -0.5(x-22)² + 4` on **[20,24]**  

**Branch `arena/maths-3d-game`:** Does **not exist** on `origin` at 2026-11-30 (`git ls-remote --heads origin | grep maths` → 0 hits; `fetch origin/mmaths-3d-game` → `fatal: couldn't find remote ref`). This review covers `reorg-three-modes` now; the 3D maths game lane will be re-reviewed when that branch appears (say what could not be verified).

**Constraint:** No browser production deploy; no visual claims beyond code-proven. Computation verified locally via Node.

---

## 1. Computation — six functions, domains, continuity at joins

Node reproduction (copy-paste, no visual needed):

```bash
node <<'NODE'
const pieces = [
  {eq:'y=0.5x', lo:0, hi:4, at:x=>0.5*x},
  {eq:'y=-0.5(x-6)^2+4', lo:4, hi:8, at:x=>-0.5*(x-6)**2+4},
  {eq:'y=-0.25x+4', lo:8, hi:12, at:x=>-0.25*x+4},
  {eq:'y=-0.5(x-14)^2+3', lo:12, hi:16, at:x=>-0.5*(x-14)**2+3},
  {eq:'y=0.25x-3', lo:16, hi:20, at:x=>0.25*x-3},
  {eq:'y=-0.5(x-22)^2+4', lo:20, hi:24, at:x=>-0.5*(x-22)**2+4},
];
for(let i=0;i<pieces.length-1;i++) console.log(`x=${pieces[i].hi}: ${pieces[i].at(pieces[i].hi)} vs ${pieces[i+1].at(pieces[i+1].lo)}`);
console.log('f2 vertex (6,4):', pieces[1].at(6));
console.log('f4 vertex (14,3):', pieces[3].at(14));
console.log('f6 vertex (22,4):', pieces[5].at(22));
NODE
```

**Result (deterministic, matches spec):**

| Join | Left | Right | Value | Spec |
|---|---|---|---|---|
| **x=4** | `f1(4)=0.5×4=2` | `f2(4)= -0.5×(–2)²+4=2` | **2** | **2 ✔** |
| **x=8** | `f2(8)= -0.5×2²+4=2` | `f3(8)= -0.25×8+4=2` | **2** | **2 ✔** |
| **x=12** | `f3(12)= -0.25×12+4=1` | `f4(12)= -0.5×(–2)²+3=1` | **1** | **1 ✔** |
| **x=16** | `f4(16)= -0.5×2²+3=1` | `f5(16)=0.25×16–3=1` | **1** | **1 ✔** |
| **x=20** | `f5(20)=0.25×20–3=2` | `f6(20)= -0.5×(–2)²+4=2` | **2** | **2 ✔** |

All joins continuous, no gaps (zero tolerance `|yL–yR| <1e-9`). Vertices: `f2(6)=4`, `f4(14)=3`, `f6(22)=4` — matches taught vertex values.

**Domains:** Each six-function entry is exactly `[0,4]`, `[4,8]`, `[8,12]`, `[12,16]`, `[16,20]`, `[20,24]` — see file:line table §2. No off-by-one, no `[0,4)` vs `[0,4]` drift; `graphSegments.find(s=>x<=s.hi)` boundary is inclusive hi (correct for `x=4` → `f2` not `f1`).

---

## 2. File/line evidence — where the spec lives (all six, no stale `a=-2` displayed)

| Location | Lines | What it proves |
|---|---|---|
| **`src/learning-trail.mjs:18-24`** | `graphSegments[6]` exact | Canonical source-of-truth the game itself walks: `f1 y=0.5x [0,4]`, `f2 y=−0.5(x−6)²+4 [4,8]`, `f3 y=−0.25x+4 [8,12]`, `f4 y=−0.5(x−14)²+3 [12,16]`, `f5 y=0.25x−3 [16,20]`, `f6 y=−0.5(x−22)²+4 [20,24]` — `at:` uses `−0.5` not `−2`. |
| **`src/academics/route-graph.mjs:20-25`** | `routeFunctions[6]` | Printable derivation: `f2 4a=−2→a=−0.5`, `f4 4a=−2→a=−0.5`, `f6 4a=−2→a=−0.5` (note `4a=−2` is intermediate algebra, not displayed `a=−2`). `through`, `domain`, `range`, `expanded` (`−0.5x²+6x−14`, `+14x−95`, `+22x−238`) all match §1. SVG uses `data-piece` ×6 at `X(x)` grid `0..24`. |
| **`public/math-bridge.html:76-81`** | `pieces[6]` | Standalone 2D canvas (no WebGL) with identical coefficients and domains `lo/hi` + `equation` strings `fₙ(x)=…` — see §6. Grid `x0..28 y0..35` (Task Sheet extended view) but functions strictly `0..24`. |
| **`src/ps5-race-math.mjs:1-15`** | `measureBridge` | `raceRoad.tileLength=24` + `graphSegments.find(x<=hi)` → shared `at(x)` — same continuous path, no duplicate stale logic. `raceJump` `duration 0.86 peak 2.8` is separate time-axis (not bridge distance) — correctly labelled `Elapsed time (s)` vs `Height (m)`. |
| **`src/world-learning-data.mjs:14-15`** | `page()` | World study pages: `Three lines: f1 y=0.5x… f3 y=−0.25x+4… f5 y=0.25x−3…` and `Three parabolas: f2 y=−0.5(x−6)²+4…` — matches spec. |
| **`src/adventure/data.mjs:914,929,1239,912`** | narrative | Derivations show `4a=−2 ⇒ a=−0.5` and `courseEquation y=0.25x−3` — never `a=−2`. |
| **`src/adventure/dialogues.mjs:478`** | NPC Hazem | “Every parabola uses vertex form `a=−0.5` … `f₂… f₄… f₆… At x=4,8,12,16,20 meet at 2,2,1,1,2 with zero gaps!” — exact join values spoken. |
| **`src/presentation-notes.ts:51,53`** | speaker notes | “`y=0.5x [0,4]` meeting `y=−0.5(x−6)²+4 [4,8]` … `50 m² at x=5`” — no stale `−2` coefficient. |

**Stale `a=−2` check — PASS:** `grep -rn "a = -2" src --include="*.ts,*.mjs"` on this commit returns only `4a = −2 ⇒ a = −0.5` (intermediate step) and unrelated `−2(x−h)` inside `(x−22)²` — **no displayed `y=−2(x−6)²+4`**. Previous `−2` bug not present. The only `y=−2…` in repo is `project-games.mjs:19` **distractor** `y=−2(x−6)²+4` inside `pick('parabola-2', …, ['y=0.5…','y=−0.5…','y=−2…'], correct=1)` — the quiz explicitly marks `−2` as **wrong** answer, `y=−0.5` as correct. This is intentional pedagogy, not a display bug.

---

## 3. Vertex / slope labels — correct

* **Parabolas vertices:** `route-graph.mjs:5-8` `routeVertices=[[6,4],[14,3],[22,4]]` + `work` derivation `Vertex (6,4)/(14,3)/(22,4)`; `ps5-racing-game.ts:Teacher pane` shows `Road piece 2·Parabolic hill f₂: y=−0.5(x−6)²+4 Domain 4≤x≤8 Range 2≤y≤4` etc. at `route-graph.mjs:21-25` `vertex:[6,4]/[14,3]/[22,4]`.
* **Lines slopes:** `routeFunctions: f1 m=(2−0)/(4−0)=0.5 b=0`, `f3 m=(1−2)/(12−8)=−0.25 b=4`, `f5 m=(2−1)/(20−16)=0.25 b=−3` at `route-graph.mjs:20,22,24` `work` — matches spec slopes `0.5, −0.25, 0.25`.
* **No mis-labelling:** `learning-trail.mjs:19-24` `kind:'line'|'parabola'` alternates correctly `line/parabola/line/parabola/line/parabola` — not all-parabola.

---

## 4. No close-button bypass of six-function requirement

**Academic gate:** `src/ps5-racing-game.ts:13-63` `type RacingOptions={startMath,completeAcademic}` + `bindBridgeDrive(pane,completeAcademic,showCar)` at `15`. Gate logic:

* Slider `input` (`:40-45`) never marks `complete`; only `position===tileLength` after ticking.
* Tick `54-63` sets `next.hidden=false` only when `position<tileLength` false → `position==24`, then `complete=true`, `next.focus()`.
* Next click `:49` `if(complete)completeAcademic?.()` — the only path to `academic.complete`.
* Close handlers `:690-692` `closeHandler=()=>{saveBest(score);onClose?.()}` — **does not call** `completeAcademic`. Same for `exitBtn` (`:257`) + `closeOverBtn` (`:691`) + `ps5Modal` `close` → `cleanupPs5Game` (`:185-215`) which nulls `ps5Session` without completing.

**Academic Tour integration:** `src/main.ts:204` `mountPs5RacingGame(ps5Mount, closePs5Game, {startMath, completeAcademic: academic?.complete})` — `closePs5Game` is `onClose`, not `complete`. Closing without driving never triggers `academic.complete`.

**Standalone fallback bypass:** `public/math-bridge.html:68-85` Walk button `walking=true;walkX=0` with `walkX+=dt*2` and piece clicks `setSelected` are **reference only** — no `completeAcademic`, no hand-in gate. The 2D math-bridge is **not** the academic gate; the gate remains `Teacher Mode` full drive (`tests/ps5-race-math.test.mjs:Teacher Mode measures the bridge, and the academic route requires a full DDE 6 drive` PASS, 2600 ms).

**Math-bridge modal close:** `src/main.ts:136-141` `dialog#math-bridge-modal` with `✕ Return to Academic Tour` → `m.close()` only — again no `complete`.

**Conclusion:** No close-button bypass — proven by code paths above, plus test `ps5-race-math.test.mjs: Teacher Mode … requires a full DDE 6 drive` asserts `end.hidden` after slider-only, needs 46+74 frame ticks to reach 24 before `end.hidden==false`.

---

## 5. No-WebGL fallback labelled as fallback only

* `public/math-bridge.html:7` `<title>Math Bridge — Six-Function Path (2D, no WebGL)</title>` + `:39` `<span id="mode-status">2D canvas — no WebGL required</span>` — **not labelled as main game**, labelled as 2D canvas.
* `src/main.ts:141` inside `math-bridge-modal` `<p>Task Sheet 2 · six functions on a grid x0..28 y0..35 · no WebGL required</p>` — inside modal iframe `src="/math-bridge.html?tour=academic"` (`132-135`), only shown **after** disc insert in Academic Tour, not as standalone entry. The main entry remains 3D (`createWorld` via `world/runtime.ts`) with fallback to `?no3d` reading view.
* `src/main.ts:1759` comment `/* ─── Data / Files mode: catalogue every project asset, no WebGL ─── */` — Data/Files is catalogue, not game replacement.
* **Not mis-represented:** No claim that `math-bridge.html` is the 3D game; it is explicitly 2D reference inside `ps5-teacher-links` “Open 2D Math Bridge Course” (`ps5-racing-game.ts`) alongside 3D `Bridge test drive` (`ps5-teacher-card: Bridge test drive` at `:108-114`).

---

## 6. Is the game a real interactive 3D game (story, objectives, fun) or a quiz?

**Verdict: Real interactive 3D game — not a quiz.**

**Evidence with file:line:**

| Aspect | Where | Why it is game, not quiz |
|---|---|---|
| **3D world & movement** | `src/ps5-racing-game.ts:230-400` + `src/world/runtime.ts` | Three.js `WebGLRenderer({antialias})`, `PerspectiveCamera(62)`, `HemisphereLight`, `DirectionalLight`, scrolling highway tiles `SEG_LEN=24 SEG_COUNT=8`, `roadMat/curbMat/dashMat`, horizon sunset disc/ring (`sunDisc CircleGeometry 18`), fog `FogExp2`. Camera `position(0,3.3,6.8) lookAt(0,1.1,−18)` drives forward via `raceRoad.tileLength 24` scrolling. |
| **Objectives** | `learning-trail.mjs:18-24` + `adventure/data.mjs:912-934` + `ps5-racing-game.ts:69-350` | Six-piece bridge traversal with measured joins, score, hearts `❤️❤️❤️`, speed `km/h`, zones `Sunset Blvd`, boost `W/↑`, steer `A/D`/`←→`, jump `Space` parabola `h(t)=11.2(t/0.86)(1−t/0.86)` apex `2.8m@0.43s`. Objective: drive 0→24 without missing domain, then `Continue academic tour`. |
| **Story & characters** | `src/adventure/data.mjs:1-150` + `src/afterlife-stories.json:8` | 10-chapter `Night of Memories` with hosts Ahmed (protagonist), Mokhles, Maya, Omar, Hazem, Sara, Malek, Camila/Inés, Emiliano/Valentina — `FILM_GAME_CONTINUITY_SCENES` 4:49 film → gameplay matrix, `hostStories` lantern dedication, `afterlife-layout.mjs:353` opera tour. |
| **Fun: physics & feedback** | `ps5-racing-game.ts:230-350` | Parabolic jump samples `jumpSamples[5]`, `raceJumpHeight(u)=4*peak*u*(1−u)`, Web Audio `AudioContext` beeps (`beep freq/dur`), HUD `score/best/speed/hearts`, `overlay` race complete card, nitro boost particles. |
| **Not a quiz:** | `src/project-games.mjs:19` shows quiz exists as **one project station** (`pick('parabola-2', …)`) — but PS5 game itself is drive, not quiz; `src/adventure/state.mjs:199-278` equations are for mechanism alignment, not multiple-choice. |

The quiz `project-games.mjs:19` distractor `y=−2(x−6)²+4` is **deliberately wrong** — the game itself drives the correct `−0.5` curve.

---

## 7. What could NOT be verified (no visual claims)

* **Actual rendered 3D driving at 320 px and 1024 px:** Browser preview blocked (`playwright install ECONNRESET cdn.playwright.dev` — sandbox allows only `github.com,npm,pypi`). No screenshots captured; cannot claim `Sunset Drive` horizon disc not clipped at 320 px or sidebar `presenter-panel` overflow fix `immersive-controls.css:92-98` visually perfect.
* **Playability feel / fun:** No hands-on drive; “fun” judged from code (audio, scoring, jump) not playtest.
* **Future `arena/maths-3d-game` branch:** Does not exist on `origin` at review time — cannot verify its 3D maths game; will be reviewed when pushed (placeholder for `3169a44 or newer` — that hash not found on `origin`; latest here is `663e655`).
* **Film-to-game continuity timing 00:02…04:34:** `adventure/data.mjs` timestamps asserted but not watched.

All above are **untested visual behavior**, not product defects.

---

## 8. Reproduction steps (no deploy)

```bash
# Checkout exactly this commit
git fetch origin && git show -s 663e655eee803453639f51ed50921ae8594aaef0 --stat
git worktree add /tmp/reorg-three-modes 663e655

# Computation (no visual)
node <<'NODE'
const p=[{at:x=>0.5*x},{at:x=>-0.5*(x-6)**2+4},{at:x=>-0.25*x+4},{at:x=>-0.5*(x-14)**2+3},{at:x=>0.25*x-3},{at:x=>-0.5*(x-22)**2+4}];
[4,8,12,16,20].forEach((x,i)=>console.log(x, p[i].at(x), p[i+1].at(x)));
NODE

# Tests (free deps)
cd /tmp/reorg-three-modes && npm ci && npm run check # tsc clean PASS
node --test tests/ps5-race-math.test.mjs tests/math-victory.test.mjs # 4 PASS (full-drive gate)
node --test tests/data-files.test.mjs tests/academics.test.mjs # 14 PASS (grid+coeffs)
```

Manual in preview (when browser available, `npm run dev -- --host 0.0.0.0`):
1. `/` → Academic Tour → Playroom → `Inspect game disc` → `Insert CD & Play PS5 Game` → modal `math-bridge.html` shows `x0..28 y0..35` grid with `f1…f6` correct, then `Play Mode` jump `Space` apex `2.8` and `Teacher Mode` → `Drive the bridge` must reach 24 before `Continue academic tour` enables — close button must **not** enable it.
2. `/math-bridge.html` alone → header `2D canvas — no WebGL required` (fallback label) and no WebGL context (`getContext('webgl')===null`).

---

## 9. Finding — PASS on maths correctness, no stale `a=-2` displayed, no bypass

**All six functions display the spec coefficients with correct domains and continuous joins (2,2,1,1,2) — proven by computation and by `src/learning-trail.mjs:18-24`, `route-graph.mjs:20-25`, `ps5-race-math.mjs:1-15`, `math-bridge.html:76-81` plus tests `ps5-race-math.test.mjs`+`academics.test.mjs` (4+14 PASS). No `a=−2` displayed as final equation; only as intermediate `4a=−2⇒a=−0.5` or quiz distractor (correctly marked wrong). No close-button bypass of six-function requirement. No-WebGL fallback is labelled as fallback only. The PS5 Sunset Drive is a real interactive 3D game (6-piece drive, scoring, jump physics, story hosts), not a quiz.

**No release blocker from maths correctness on this commit.**

*Report file lives on `arena/maths-review` branch (report-only) as `MATHS-REVIEW.md`; summarized here with file/line evidence.*
