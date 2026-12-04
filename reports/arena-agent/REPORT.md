# Runner3D Level 2 — build report (arena-agent)

- **Role:** arena-agent
- **Branch:** `arena/334c4103-the-day-of-the-dead` (session branch, based on `arena-api/r3d` @ `b55b265`)
- **Date:** 2026-12-04
- **Task:** one fully playable, smooth 3D level — Level 2, parabola `y = -0.5(x - 6)^2 + 4` on `4 <= x <= 8`, 56 s, 6 repeats, speed 8.6 → 10.0 m/s — as a Subway Surfers style 3D lane runner with Day of the Dead surroundings, shipped as ONE standalone `dist/runner3d.html`.

## Branch note (read first)

The assignment named a branch `arena/r3d-level2` cut from `arena-api/r3d`. Per standing session rules I work **only** on the current session branch `arena/334c4103-the-day-of-the-dead` (which is itself based on `arena-api/r3d` @ `b55b265`), push only to it, and never create or switch branches. All work for this task is therefore on the session branch; nothing was pushed to any other branch. `main` was not touched, nothing was merged, and `ACK.md` was the first file pushed (commit `def7393`).

## Deliverables

| Path | What it is |
|---|---|
| `src/core.js` | Pure logic: constants (BINDING NUMBERS), level builder, step/fix, collision, coins, ticker, cluster route planner |
| `src/art.js` | Procedural meshes: runner, coin, block/barrier, banner, train, cart, scenery, sky, rail, sign, title card, ofrenda gate, chunk |
| `src/scene.js` | Renderer, chasing camera, pools/instancing, input (keys/touch), HUD DOM, audio blips, title/countdown/run/crash/finish flow |
| `src/hud.css` | HUD styling (night-blue panels, marigold/papel-pink accents) |
| `build.mjs` | Plain-Node build: inlines three r149 + pathmodel + core + art + scene + hud.css into one HTML file, with safety checks |
| `dist/runner3d.html` | The standalone game — 702.8 KB, no network, opens by double-click |
| `tests/r3d-level2.test.mjs` | The four required test areas (lanes, collisions, solvability, 0.30 × f(x)) |
| `tests/r3d-level2-build.test.mjs` | Build/standalone checks |
| `tests/r3d-level2-scene.test.mjs` | Headless scene integration (DOM/WebGL shims drive the real loop) |
| `reports/arena-agent/ACK.md` | First-push acknowledgement (commit `def7393`) |

Untouched, as required: `pathmodel.js`, `vendor/three.min.js`, pre-existing tests, `game.js`/`index.html`, `main`.

## VERIFIED

Everything below was executed in this sandbox (no browser available — see UNVERIFIED).

### 1. Full test suite — 61/61 pass

Command: `node --test 'tests/*.test.mjs'`

```
1..61
# tests 61
# suites 0
# pass 61
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3565.781953
```

Per file:

```
-- tests/pathmodel.test.mjs        # tests 18  # pass 18  # fail 0   (pre-existing, untouched)
-- tests/runner.test.mjs           # tests 12  # pass 12  # fail 0   (pre-existing, untouched)
-- tests/r3d-level2.test.mjs       # tests 17  # pass 17  # fail 0   (new — required areas)
-- tests/r3d-level2-build.test.mjs # tests  6  # pass  6  # fail 0   (new)
-- tests/r3d-level2-scene.test.mjs # tests  8  # pass  8  # fail 0   (new)
```

### 2. The four required test areas (`tests/r3d-level2.test.mjs`, 17 tests)

- **Lane logic** — lanes at −2.4 / 0 / +2.4 m; clamping at 0 and 2; 0.22 s transition; collision uses the continuous interpolated lateral during a change (mid-change positions proven safe/hit correctly); deterministic lane stepping.
- **Collision rules** — jump blocks clear when offset ≥ height and hit below; banners need a slide (0.68 m collider vs 0.95 m underside); trains always block in their own lane only; 2.25 m train / 0.55 m block / 0.35 m banner depth windows; swept collision at full speed registers on the fixed step; a hit costs exactly one life, then 1.0 s invulnerability, then crash at 0 lives.
- **Every obstacle row solvable on the timed route** — a cluster-based planner proves each of the 12 seeded levels: every row crossed, input gaps ≥ 1.0 s, train entries preceded by a reaction ≥ 1.2 s before entry (outside the 0.22 s warning window), finish at exactly t = 56.000 s, distance 520.80 m, 0 hits, all 3 lives. The default-seed plan (23 inputs) exercises lane changes, jumps and slides and replays to an identical result.
- **Sampled block heights = 0.30 × f(x)** — all 54 profile blocks across 5 seeds equal `0.30 × PathModel` parabola values within 1e-9 (checked against `pathmodel.js`, never modified); profile lanes mirror across repeats with coins marking the free lanes.

Also verified in that file: binding numbers exact, speed ramp 8.6 → 10.0 over 56 s (integral identity), jump apex 1.45 m at 0.36 s landing at 0.72 s (exact parabolic arc, ±1 step), slide 0.70 s, input buffer boundaries (12 steps fires / 13 dropped), no double jump, coin collection (curve height, vertical radius, once only), level structure (72 rows, 218 coins, trains one lane each, only jumpable ≤ 0.90 m barrier walls may fill all 3 lanes), determinism, fixed 120 Hz ticker with ≤ 4 catch-up steps.

### 3. Build — standalone single file

Command: `node build.mjs`

```
BUILD OK — dist/runner3d.html
  702.8 KB total
  + vendor/three.min.js (593.8 KB)
  + pathmodel.js (13.0 KB)
  + src/core.js (31.7 KB)
  + src/art.js (28.5 KB)
  + src/scene.js (31.5 KB)
  + src/hud.css
  checks: parse OK · no </script> in scripts · no Arabic · no external refs
```

Build test (`tests/r3d-level2-build.test.mjs`, 6/6) asserts: single file produced; three REVISION "149", pathmodel, core, art, scene, HUD CSS and the level equation all inlined; **no** `src/href/@import/url(http…)` anywhere; **no** network APIs in the game code; **no** Arabic characters in the output; every inlined script parses and no script body contains `</script`; boot script wires `canvas → R3D.Scene.create`.

### 4. Scene integration (headless, real loop) — 8/8

`tests/r3d-level2-scene.test.mjs` loads three r149 from `vendor/`, art.js and scene.js under a minimal DOM shim with a stubbed `WebGLRenderer`, then drives the actual game loop:

- boots to the title screen with the maths HUD (equation, domain, PLAY);
- Play → 3 s countdown → running on fixed 120 Hz steps (t and d advance correctly);
- keyboard lane change and jump reach the core state (lateral settles, jump lands ~0.72 s);
- touch swipe changes lane, swipe-down starts a slide that ends within 0.70 s;
- tab hide pauses (clock frozen), P resumes;
- **T-mode: the recording auto-run plays the entire level to the finish** — status `finished`, t = 56.000, d = 520.80, hits = 0, coins > 20, invincible;
- without input the runner crashes (lives 0), R restarts a fresh run, Esc returns to title;
- art assets: every mesh has finite vertices; runner ~1.9 m; **banner underside exactly 0.95 m**; block unit geometry base y=0 / top y=1 (scene scales to block top); train roof > 2.6 m and exactly 4.0 m long; coin ~0.5 m; scenery instanced sets populated.

### 5. Ad-hoc smoke (default seed, node -e)

```
plan ok: true | inputs: 23 | plan ms: 153
replay: finished | t: 56.000 | d: 520.80 | hits: 0 | coins: 76
all 54 profile heights == 0.30 x f(x): true
```

A 60-seed sweep (ad-hoc, earlier in the session) found **0 unsolvable seeds** (max 25 nodes, avg 17.9 inputs, min planned gap 1.0083 s), and a 30-seed action census showed 299 jumps / 103 slides / 139 lane changes with **0 train-warning-window violations** across 72 train inputs.

## FAILED

**Currently failing tests: none** (61/61).

Failures found during development and fixed (kept here for the record; none were weakened away):

1. Jump apex overshoot (semi-implicit Euler gave 1.4837 m) → switched to the exact parabolic arc `offset = v0·τ − ½g·τ²`; apex now 1.4500 m within one step of 0.36 s.
2. Scene used `row.type` / `state.distance` / `state.lateralX` / `state.speed` — core's fields are `row.kind`, `state.d`, `Core.latAt(state)`, `Core.speedAtTime(t)`; pools and HUD were dead until fixed.
3. Scene called `Core.tick` as if it returned `{steps}` — it returns a step count; the game never stepped. Fixed.
4. Plan replay in scene fed `lane0/1/2` as literal input keys and fired one step late; now maps to left/right relative to the current lane and uses the same firing rule as `simulatePlan` (T-mode then finished with 0 hits).
5. `makeScenery` papel-string loop used a wrong `spread` callback signature (crashed at scene creation).
6. Train geometry protruded 0.05 m past its 4.0 m collision depth; front details pulled flush.
7. Test-side errors also fixed (wrong repeat-start formula `40+k·12` → `40+k·86`, wrong train-window coordinate, invulnerability timing, elapsed-time off-by-one in the jump test).

Nothing in the four required test areas was weakened to make it pass.

## UNVERIFIED (no real browser in this sandbox)

- **All visuals** — nothing has been rendered: scene look, Day of the Dead dressing, camera feel, animations, sign/title-card text legibility, HUD layout, colours. No screenshots exist, so visuals stay UNVERIFIED by the contract's screenshot rule.
- **Actual draw-call and triangle counts at runtime** — the design targets ~30 draw calls (instanced coins/blocks/trains/banners/scenery, shared materials, merged static geometry, cap 100) and well under 150k triangles, but only a live browser can confirm `renderer.info`; the HUD shows the live count when running.
- **Frame rate / smoothness** — not measurable here (headless loop only proves logic timing).
- **Opening `dist/runner3d.html` by double-click in Opera/Chrome** — no browser exists in the sandbox; the file is self-contained (no network refs, scripts parse, tests pass) but the actual open was not performed.
- **WebAudio blips, keyboard/touch feel on a real device, WebGL shader compilation** — only exercised through shims.

## Design summary (as built)

- **Track:** lead 40 m, 6 repeats × 12 m (9 blocks 1.5 m apart at x = 4…8), 74 m gaps, tail train at 500 m, ofrenda gate at 520.8 m; `D(t) = 8.6t + 0.7t²/56`.
- **Blocks:** height `0.30 × f(x)` → 0.60 … 1.20 m; even repeats: samples 0–3 lane 0, crown (4) lane 1, 5–8 lane 2; odd repeats mirrored; glowing tube along each crown; coins on the curve in the free lanes; 3D sign at each repeat shows equation, domain `4 ≤ x ≤ 8`, `a = -0.5`.
- **Feel:** 3 lanes (−2.4 / 0 / +2.4), arrows/A-D + swipe, jump apex 1.45 m at 0.36 s (0.72 s airtime, 100 ms buffer), slide 0.70 s (0.68 m collider vs 1.60 m standing), lane change 0.22 s with continuous-lateral collision, chasing camera 5.5 m back / 3.0 m up / FOV 60 (no roll, no bob), fixed 120 Hz with ≤ 4 catch-up, 1.0 s minimum gap between mandatory inputs, 1.2 s train warning caption + beep.
- **Look:** procedural only — dusk sky with stars and moon, parallax town, tombstones, marigold bushes, candles, papel picado strings, drifting petals, marigold/papel-pink/night-blue palette; skull-painted runner with run/slide/jump poses; 3D title gantry with the equation and working; ofrenda gate at the finish.
- **Controls/flow:** Space/Enter/Play → 3-2-1-GO countdown (materials warmed by `renderer.compile` first) → run; P pause (also on tab hide), M mute, R restart, Esc title, **T = invincible plan-driven recording auto-run** for the maths video (crash card shows a T hint after 3 crashes); score = 10/coin, 3 lives, 1.0 s invulnerability.
- **Non-merge note:** `origin/arena-api/r3d-tests` carries an older API (`LANE_WIDTH 2.2`, `BASE_SPEED 4`, `JUMP_VELOCITY 9/GRAVITY 30` → apex 1.35, `SLIDE_DURATION 0.6`, `END_X 24`) that contradicts the BINDING NUMBERS. Merging it would force failing or weakened tests, so it was **not** merged; this task's tests implement the binding numbers directly.

## How to run

```
node --test 'tests/*.test.mjs'   # 61/61
node build.mjs                   # writes dist/runner3d.html
# then open dist/runner3d.html by double-click (Opera/Chrome) — needs no network
```
