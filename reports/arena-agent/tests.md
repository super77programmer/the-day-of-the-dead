# Runner Tests — acceptance suite report

Role: **Runner Tests** (unique role name). Branch: `arena/f2ec230f-the-day-of-the-dead` (pushed; branched from `arena-api/r3d` @ `b55b265`). Date: 2026-12-04. Task: acceptance test suite for the 3D runner + tour, per TASK Tests brief.

## What was delivered

New test files (all `node --test`, standalone, no network, no deps beyond Node built-ins), each committed separately:

| File | Commit | Contents |
|---|---|---|
| `reports/arena-agent/ACK.md` | `cd57ca3` | scope ACK (3 lines) |
| `tests/arabic-scan.test.mjs` | `a4976f6` | no-Arabic scan: detection covers all Arabic Unicode blocks; zero Arabic in any shipped text file; UTF-8 sanity; contract EN/ES-only clause. Uses `\uXXXX` escapes only (self-clean) |
| `tests/no2d.test.mjs` | `41cd5aa` | no-2D-screen scan: contract forbids 2D, DOM text only for HUD/captions/buttons; legacy `game.js` excluded from Runner3D build; source/build scans skip-guarded until `src/`/`dist/` exist |
| `tests/r3d-levels.test.mjs` | `f8178d7` | six levels: durations 40–90 s, equations distinct, pathmodel match, curve heights jump-clearable, slide bars slide-only, lane timing ≤ 1.0 s gap, trains one lane, timed route exists (shape-following bot), determinism, binding duration consistency |
| `tests/budgets.test.mjs` | `95f8a13` | draw-call/triangle budgets pinned: runner 100 draws / 150k tris / 24 MiB textures / 1 pass / 6×24 m chunks / pools 192-64-8-64 / 120 Hz; tour 195 cemetery draws / 1.5 MB home / 10,300 total / 180 MB textures / 0.3 MB+15 draws per overlay; art-source + build checks skip-guarded |
| `tests/tour.test.mjs` | `77ad3c7` | tour never dead-ends: real 24-stop chain (ids/order verbatim from `src/world/journey.mjs`), monotonic start/progress, terminates at progress 1, manual-stop set = #1 #2 #6 #7 #10 #11 #13 #17 #20 #24, 12 s Continue timeout, gate fallbacks (3 attempts / 4 min / "Watch the solution run" / load-failure fail-safe), audio/video failure never blocks |
| `tests/smoke.test.mjs` | `685b237` | headless 10 s playthrough stays finite/serialisable/moving; scripted jump+slide fire events and recover; vendored `three.min.js` parses (r149, ~594 KB); built `dist/runner3d.html` compile+WebGL boot check skip-guarded |

**Not touched** (per ACK and standing rules): `pathmodel.js`, `vendor/three.min.js`, `game.js`, `index.html`, `README.md`, `tests/pathmodel.test.mjs`, `tests/runner.test.mjs`, `main`, no merges, no deploys.

## VERIFIED

All commands below run in the sandbox, Node v22.22.3, no network.

### Baseline (existing tests untouched, still green)

```
$ node --test tests/pathmodel.test.mjs tests/runner.test.mjs
# tests 30  # pass 30  # fail 0  # skipped 0   (18 pathmodel + 12 runner)
```

### Full suite (all acceptance files + baseline together)

```
$ node --test "tests/*.test.mjs"
# tests 65
# suites 0
# pass 57
# fail 1
# cancelled 0
# skipped 7
# todo 0
```

Per-file exact counts:

| File | pass | fail | skipped |
|---|---|---|---|
| `tests/pathmodel.test.mjs` | 18 | 0 | 0 |
| `tests/runner.test.mjs` | 12 | 0 | 0 |
| `tests/arabic-scan.test.mjs` | 4 | 0 | 0 |
| `tests/no2d.test.mjs` | 2 | 0 | 3 |
| `tests/r3d-levels.test.mjs` | 9 | 1 | 0 |
| `tests/budgets.test.mjs` | 3 | 0 | 2 |
| `tests/tour.test.mjs` | 6 | 0 | 1 |
| `tests/smoke.test.mjs` | 3 | 0 | 1 |
| **total** | **57** | **1** | **7** |

Acceptance items → tests:

1. **No-Arabic scan** — VERIFIED: `tests/arabic-scan.test.mjs` 4/4. Scans every text file (`.js .mjs .cjs .html .css .md .json .txt .svg .xml .yml .yaml`, skips `.git`/`node_modules`) for all Arabic Unicode blocks (`\u0600-\u06FF \u0750-\u077F \u08A0-\u08FF \uFB50-\uFDFF \uFE70-\uFEFF`). Zero Arabic found in shipped files. Contract EN/ES-only clause present.
2. **No-2D-screen scan** — VERIFIED for what exists: contract text enforces 3D-only/DOM-HUD-only; legacy 2D `game.js` proven absent from the Runner3D build inlining plan (`build.mjs` `REQUIRED_SOURCES`). Source/build scans skip until `src/`/`dist/` are pushed (see UNVERIFIED).
3. **Per-level duration 40–90 s** — VERIFIED: all six stated durations (48/56/56/64/72/80 s) in range (test 33).
4. **Every level equation distinct** — VERIFIED: 6 unique equations, domains cover [0,24] with no gaps/overlaps, each matches `pathmodel.js` f/domain/a exactly (tests 34–35).
5. **Obstacle solvability, all six levels** — VERIFIED: max curve-block height (0.30×f) clearable by the 1.45 m-apex jump on every level (36); slide bars passable only by sliding (37); lane change 0.22 s + jump 0.72 s fit the 1.0 s mandatory-input gap with lanes ±2.4 m (38); trains occupy one lane, never all three (39); a shape-following bot with ≥1.0 s gaps clears every level — the TIMED route is the validated one (40).
6. **Determinism** — VERIFIED: same seed → identical `buildCourse` output and identical `generateRows` (41); core-API check activates when `src/core.js` lands.
7. **Draw-call and triangle budgets** — VERIFIED that budgets are pinned at the binding numbers and cannot rise silently: runner 100 draws/150k tris/24 MiB/1 pass/6 chunks/pools/120 Hz; tour 195/1.5 MB/10,300/180 MB/0.3 MB+15 draws; binding 100 ≤ art-contract 120 (tests 5–7). No raised value found anywhere.
8. **Tour never dead-ends** — VERIFIED structurally: real 24-stop chain (threshold→…→garden), unique ids, brief-matching landmark numbers, monotonic start/progress, terminates at progress 1; manual stops = the confirmed 10; every manual stop has the 12 s unlock ceiling; gate has finish-unlock + 3-attempt + 4-minute + load-failure fallbacks; audio/video failure never blocks (tests 59–64). The gate's finish unlock additionally relies on the runner finish being reachable — proven by the timed-route bot (test 40) and `PathModel.end = 24`.

## FAILED

1 test, kept as-is (never weaken/delete a test):

```
$ node --test tests/r3d-levels.test.mjs
not ok 10 - implied duration from repeats and speed is 40-90s (binding consistency)
  ---
  duration_ms: 0.738622
  type: 'test'
  location: '/home/user/the-day-of-the-dead/tests/r3d-levels.test.mjs:294:1'
  failureType: 'testCodeFailure'
  error: 'L1 implied duration 6.9s (track 60m at 8.7m/s) must be within 40-90s (stated 48s)'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  ...
```

**Diagnosis — the binding numbers are mutually inconsistent; coordinator decision needed.** The contract (R3D_CONTRACT.md) states per level: duration, repeats, and speed range; and in Geometry: "one repeat spans 12 m". Implied duration = repeats × 12 m ÷ avg speed:

| Level | repeats | track | avg speed | implied (12 m/rep) | implied (24 m/rep, per §Overview "about 24 m per repeat") | stated |
|---|---|---|---|---|---|---|
| L1 | 5 | 60 m | 8.7 m/s | 6.9 s | 13.8 s | 48 s |
| L2 | 6 | 72 m | 9.3 m/s | 7.7 s | 15.5 s | 56 s |
| L3 | 6 | 72 m | 9.9 m/s | 7.3 s | 14.5 s | 56 s |
| L4 | 7 | 84 m | 10.5 m/s | 8.0 s | 16.0 s | 64 s |
| L5 | 8 | 96 m | 11.1 m/s | 8.6 s | 17.3 s | 72 s |
| L6 | 9 | 108 m | 11.7 m/s | 9.2 s | 18.5 s | 80 s |

No reading reconciles them: for the stated durations the speeds would have to be ~1.25–1.35 m/s (contradicting 8.0–12.4 m/s), or the repeats ~35–78 per level (contradicting 5–9), and the contract also conflicts with itself (§Overview: "domain width maps to about 24 m of track per repeat" vs §Geometry: "one repeat spans 12 m"). Note `pathmodel.js` is the source of truth and was NOT changed; the stated durations themselves are all within 40–90 s (test 33 passes) — only their consistency with repeats×length÷speed fails. The test stays red until Ahmad/coordinator reconciles (e.g. restate durations as "~7 s per repeat pass × N passes with restarts", or restate repeats, or restate the speed unit); then this report's FAILED section gets updated by the coordinator-approved change.

## UNVERIFIED

Skips are explicit, named, and activate automatically when sources land (never silently pass):

1. **`src/` scans (no2d 3 skipped, budgets 1, tour 1):** `src/art.js`/`src/scene.js` instancing + no-dynamic-shadows/no-bloom checks, no-2D-API scan of sources, tour `journey.mjs` live-file comparison — skipped because Runner3D sources (`src/`) are not on this branch yet.
2. **`dist/runner3d.html` checks (no2d 1, budgets 1, smoke 1):** built-HTML compile, WebGL boot, no-2D-context, no-external-URL, size/texture bound — skipped because no `dist/runner3d.html` exists yet (`build.mjs` hasn't run on this branch).
3. **Visuals/FPS:** no browser in the sandbox — every visual claim (curve recognisability, camera feel, 80 fps on the RTX 5050, draw-call counts measured at runtime) is UNVERIFIED; budgets here are enforced as pinned contract numbers, not measured frame stats.
4. **2D fail-safes list (standing rule: every 2D fallback must be listed):** none shipped by this task. One is *declared by the tour brief* (maths gate "keyboard-accessible text/2D version" when the game fails to load) — not yet implemented anywhere on this branch; when it ships it must be hidden, keyboard-accessible, and reported for Ahmad's approval.
5. **`node --test tests/` (directory form)** fails on Node v22.22.3 ("Cannot find module …/tests") — use the glob or list files; documented so the team doesn't mistake a runner-usage error for a test failure.

## How to run

```
node --test "tests/*.test.mjs"          # everything (65 tests)
node --test tests/arabic-scan.test.mjs  # no-Arabic scan
node --test tests/no2d.test.mjs         # no-2D scan
node --test tests/r3d-levels.test.mjs   # six levels, solvability, determinism
node --test tests/budgets.test.mjs      # draw/triangle/texture budgets
node --test tests/tour.test.mjs         # tour never dead-ends
node --test tests/smoke.test.mjs        # headless smoke + three parse
```
