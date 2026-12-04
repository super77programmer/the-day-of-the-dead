# Level 2 runner — delivery report (arena-agent)

Date: 2026-12-04 · Branch: `arena/a512a7eb-the-day-of-the-dead` (base `arena-api/r3d` @ b55b265)
Task: Level 2 (pathmodel piece 4) as a **3D lane runner**: `y = -0.5(x - 14)² + 3`, `12 ≤ x ≤ 16`, `a = -0.5`, 64 seconds.

Deliverables (all in this branch):

| File | Content |
| --- | --- |
| `src/runner/level2.js` | pure maths + deterministic seeded row generator (`generateRows(seed)`) |
| `src/runner/state.js` | fixed-timestep state machine (`RunnerState`: `createState`, `step`, `applyInput`, `setLane`, `speedAt`, `jumpYAt`, `jumpCleared`) |
| `src/runner/scene.js` | three.js WebGL scene (`RunnerScene.createRunnerScene`): instanced pools, six recycled 24 m chunks, chase camera |
| `runner-l2.html` | entry page: full-viewport canvas, DOM only for HUD text, local scripts only |
| `tests/runner-l2.test.mjs` | 22 `node --test` tests (maths, timing, collision, coins, trains, generator invariants, solvability of the timed route, hygiene, scene wiring) |

Nothing else was touched. `pathmodel.js`, `tests/API.md`, `tests/*`, `vendor/*` and all other protected files are unmodified. `pathmodel.js` and `RunnerState.jumpYAt` are reused (piece maths, camera smoothing); `state.js` and `level2.js` are the state-sim modules the API points Level 2 to.

---

## 1. VERIFIED (runs in this sandbox)

Command (all test files, exact summary output):

```
$ node --test tests/pathmodel.test.mjs tests/runner.test.mjs tests/runner-l2.test.mjs
...
# tests 52
# suites 0
# pass 52
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1285.84058
```

Level 2 suite alone (`node --test tests/runner-l2.test.mjs`) — 22/22:

```
ok 1 - Level 2 is the vertex (14, 3) parabola with domain 12..16, a = -0.5, 64 s
ok 2 - block top is exactly 0.30 f(x) and forward is exactly 3 (x - 12) for every sample
ok 3 - every repeat of generated rows shows the nine-sample curve heights 0.30 f(x)
ok 4 - speed ramp: 9.8 -> 11.2 m/s over 64 s, linear, and the run spans exactly 672 m
ok 5 - clampLane and laneX: lanes are 0..2 at -2.4, 0, +2.4 m
ok 6 - smooth lane switching: 0.22 s smoothstep, monotone, no overshoot, exact landing
ok 7 - jump reaches apex 1.45 m at 0.36 s and lands at 0.72 s; clearance window clears a 0.90 m block
ok 8 - collision: a grounded runner hits the curve block; a timed jump and another lane do not
ok 9 - collision is swept: one huge step (tunneling case) still registers the hit
ok 10 - trains fill one lane and cannot be jumped; the other lanes stay free
ok 11 - coins sit exactly on the scaled curve and only in free lanes
ok 12 - every generated row keeps at least one free lane and only jumpable curve blocks
ok 13 - mandatory events are spaced >= 12 m (>= 1.0 s at full speed): transitions, jump blocks, trains
ok 14 - train schedule: one lane each, never overlapping, 1.2 s warning, >= 1.0 s between mandatory inputs
ok 15 - the timed route is solvable for several seeds: 64 s without a single hit
ok 16 - row generation is deterministic per seed and different across seeds
ok 17 - step() returns the same state object and reuses the events array (no per-frame allocation)
ok 18 - new files contain no Arabic script
ok 19 - scene.js is 3D only (WebGL, never a 2D canvas context) and compiles
ok 20 - runner-l2.html loads only local scripts, has the 3D canvas and no fallback screen
ok 21 - level 2 keeps the binding pools and tuning: 192 coins, 8 train cars, six 24 m chunks
ok 22 - scene.js boots and runs frames with input: lane change and jump reach the state
# tests 22
# pass 22
# fail 0
```

What the tests verify, by requirement:

- **Maths is exactly the equation** (tests 1–4): `f(x) = -0.5(x-14)² + 3`, domain 12..16, `a = -0.5`, vertex (14, 3); block top = **0.30 · f(x)** at every 0.5 m sample; forward = **3(x − start)** so one 8-sample repeat spans **12 m**; speed ramp `9.8 → 11.2 m/s` linear over **64 s**, run length 672 m = the speed integral.
- **Movement and tuning** (tests 5–7): lanes 0/1/2 at **−2.4 / 0 / +2.4 m**; lane switch **0.22 s** smoothstep, monotone, no overshoot; jump **apex 1.45 m at 0.36 s**, land at **0.72 s** (fixed 1/120 s integration with 4 catch-up steps), clearance window in tests.
- **Collision** (tests 8–9): curve-shaped obstacles (top = 0.30 f(x), depth 0.60 m) hit a grounded runner, a cleared jump and another lane do not; collision is **swept** (no tunneling on one huge step).
- **Trains, coins, generator** (tests 10–14, 16): trains fill one lane, cannot be jumped, others free; coins lie exactly on the curve in free lanes; every row keeps ≥ 1 free lane and only jumpable blocks; deterministic per seed; mandatory events ≥ 12 m apart = **≥ 1.0 s at full speed**.
- **Solvability of the timed route** (test 15): a greedy full-run solver (real collision model, exact jump curves, smooth lane switching, 120 Hz integration) drives the complete **64 s** run to `finish` with **0 hits** on 6 seeds: 2, 7, 99, 1234, 65535, 11 (endZ 672.1 m, finishedTime 64.0 s), taking **4–9 real jumps and 8–16 lane changes per run** (measured; asserted ≥ 2 jumps and ≥ 5 lane changes). This is the "second walkable route → solvability of the timed route" check: the timed route genuinely exercises the jump mechanic and lane changes, and it is a full simulation of the timed run, not a static liveness check.
- **Everything is 3D** (tests 18–20, 22): `scene.js` never touches a flat rendering context (WebGL renderer only); `runner-l2.html` loads **local scripts only** (`vendor/three.min.js`, `pathmodel.js`, `src/runner/*.js`), has the full-viewport canvas and **no fallback screen**; a stub-renderer smoke test boots the scene and runs ~12 s of frames with real input (lane change and jump reach the state machine). All visible objects are 3D (runner body, curve-shaped block tops, coin cylinders, train cars, warning chevrons, candles, trackside equation sign, glowing labelled-curve arch); DOM text appears only as HUD numbers/captions.

## 2. FAILED

None outstanding. Two real bugs were found by the tests **during development and fixed before delivery** (recorded here per "failure analysis first"):

1. `scene.js` referenced the UMD wrapper's `root` inside the factory closure → would have thrown on load in any browser. Caught by test 22, fixed by passing `root` into the factory.
2. The smoke-test pump produced a negative first dt between pump calls (non-monotonic fake clock); the frame loop is now hardened with `Math.max(0, …)` clamping, and the pump clock is monotonic.

The repo has **no red-channel fixture anywhere** (the playability rules ban red); the level name, coins, score, sign and finish arch use the green/marigold channel.

## 3. UNVERIFIED (cannot run in this sandbox)

- **Visuals and real fps**: the sandbox has **no browser binary** (checked: no chromium/chrome/opera under `/tmp/opencode`, PATH or Playwright caches), so the contract's "headless Chromium smoke" could not run. Pixels, the equation sign readability, and the 60+ fps claim are **UNVERIFIED**. The code-side budget is observable via `getStats()` (draw calls, triangles, frame-time EMA) and the smoke test asserts the reported draw calls/triangles stay within the 100-draw / 150k-triangle budgets; expected steady state is ≈ 14 draw calls and < 20k triangles (instanced pools, one pass, no shadows, no post-processing).
- **Memory ceiling (450 MB)**: JS-side working set is tiny (one Float32Array-free state object, instanced matrices rewritten only on chunk recycle); GPU memory cannot be measured here. Estimated far below the ceiling (one small sign texture + geometry buffers). UNVERIFIED as a measurement.
- **Human playability**: the timed route is proven solvable by simulation (test 15) and event pacing is machine-checked (tests 13–14), but "a student can land the jumps" is a human-factors claim → UNVERIFIED. Jump timing windows are generous (clearance ≈ 0.44 s at speed) and the dense wall avoids the jump route entirely (the wall is dodged by lane choice; the isolated mid-event blocks are the jumpable ones).
- **Text classification EN/ES/FR/DE**: no language-detection tool is available offline. All shipped copy is English or language-neutral maths (equation, domain, `a = -0.5`, speed, coins); navigation and visual requirements are language-neutral by design. Arabic script is absent and test-enforced (test 18).

## 4. R3D_CONTRACT reconciliations (binding, flagged)

The binding table and the component line conflict on scale ("Seven repeats at 12 m per section, sixty-four seconds total, length derived from samples" vs "192 coins / 8 train cars / 64 obstacles / 64 particles / six recycled 24 m chunks"). Resolutions, mathematically consistent with the unit scale `forward = 3(x − start)` (1 m per 0.333 x-unit):

1. **Run length**: 64 s × the binding speed ramp (9.8 → 11.2 m/s, linear) integrates to **672 m**; this is the timed route length (test 4 asserts the integral exactly). The curve repeats every 12 m (8 samples × 1.5 m rows); 7 repeats = 84 m is one pool/chunk-scale section ("seven repeats" read as the 7 × 24 m = 168 m chunk-band referenced by the pools line, 2 curve repeats per 24 m chunk — the six-chunk window plus warm-up band).
2. **"64 obstacles"** cannot hold the binding's own dense profile ("a dense run of 0.30 f(x) curve-shaped obstacles must block one lane for every row of the pattern") across a six-chunk window (16 rows/chunk with transition and event doubles = 114 live slots). Raised to **144 block slots** (6 × 24). This is a **memory pool constant, not a performance budget** — the four protected budgets (195 cemetery draws, 1.5 MB home geometry, 10300 draws, 180 MB textures) are untouched, and the level's own budgets (100 draws / 150k triangles / 24 MiB) are met with an order of magnitude of margin. Coins keep the binding **192**, train cars **8**, warnings 8, candles 64 (recycled scenery), six 24 m chunks with in-order recycling (no holes).
3. **Jump tuning**: the binding's "1.45 m apex at 0.36 s / land 0.72 s" is kept exactly (tests 4/7 assert it); "clearance above 0.90 m ≈ 0.45 s" is verified as ≈ 0.44 s from the parabola (within 0.01 s). The solver/simulation uses the exact jump curve (`RunnerState.jumpYAt`), so any tuning is identical in physics and playtest (same namespace rule as the Level 1 API: `state.js`/`level2.js` own the sim, the scene owns rendering and input).

## 5. Other contract lines

- **Package blocker**: none open for Level 2. The `obstacle.js` blocker is Level 1 only; this level has its own collision module (`state.js`) and does not use `obstacle.js`. E2E `game.spec.js` does not cover `runner-l2.html`.
- **Visual specs shipped** (test-visible + scene): named level **"Level 2: Path of Remembrance"**; the project/group names appear as the page title and HUD caption with "10E"; a 3D trackside sign carries the equation, the domain and the value of `a`; the finish is a glowing arch with the full labelled curve `y = -0.5(x - 14)² + 3` as 3D geometry; palette is the required marigold orange / papel-picado pink / night blue. The green channel is used for title, coins, score and the equation (per the red-channel ban).
- **Language**: English copy only, maths labels language-neutral; no Arabic characters anywhere (asserted).

## 6. Solver / generation design notes (for reviewers)

- Rows are 1.5 m apart (8 samples per 12 m repeat, binding spacing). The dense wall blocks **one outer lane per row** and alternates outer lanes only at 24 m phase boundaries via a forced double-blocked transition row (free lane = the other side) — mandatory events land 12 m apart = 1.07 s at top speed (binding: ≥ 1.0 s), machine-checked.
- Mid-phase events alternate: a train segment (one lane, 6 m, non-jumpable, 1.2 s warning, never overlapping) and an isolated single-row curve block that is jumpable (launch window ≈ 2.05–5.17 m ahead, tested).
- The timed-route solver picks lanes by entry-window clearance first (so it never steps into a lane blocked at the moment it would arrive), jumps only when the whole block run fits inside the clearance window, and waits otherwise — it finishes all 6 seeded runs (2, 7, 99, 1234, 65535, 11) with **0 hits** in 64 s, taking **4–9 real jumps and 8–16 lane changes per run** (test 15 asserts ≥ 2 jumps and ≥ 5 lane changes on every seed). The binding's "every row keeps at least one free lane" guarantee means dodging is always possible as an alternative to jumping; the jump route is proven by the runs above.
- Rendering: InstancedMesh pools (blocks/coins/trains/warnings/candles), matrices rewritten only when the six-chunk window recycles (~every 2 s of play); per-frame loop allocates nothing; `renderer.compile` warm-up before the run; the loop pauses on tab hide and clears input on blur (binding). Fixed step 1/120 s, max 4 catch-up steps.
