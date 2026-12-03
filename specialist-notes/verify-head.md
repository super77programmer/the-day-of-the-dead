# Verification of the arena/reorg-three-modes head

- **Verified commit (base):** `6366c2fad2c7d438f03ac1ddf1b8d4aaae7d6219` — *Merge arena/88a1bf1c-the-day-of-the-dead: band, dancers, mute*
- **Session branch:** `arena/a0bcd53b-the-day-of-the-dead` (branched from the commit above; verification ran on a clean tree at that commit before any edits)
- **Date:** 2026-12-02
- **Environment:** Linux sandbox, 4 GB RAM (MemTotal ≈ 4 034 452 kB), Node v22.22.3, npm 10.9.8
- **Scope:** verification only — no features, no `src/` changes, no `src/main.ts` changes, no PR/merge/deploy. The only change pushed is a minimal test fix (below).

## Commands and results (at the pristine head, before any edit)

| Step | Command | Exit | Result |
|---|---|---|---|
| Install | `npm ci` | 0 | 82 packages in ~4 s. Warnings: 1 deprecation, 1 high-severity audit finding, npm self-update notice (listed below) |
| Types | `npm run check` (`tsc --noEmit`) | 0 | Clean, no output |
| World audits (CI runs these too) | `npm run audit:world` | 0 | `AUDIT PASS` (geometry audit also clean: 0 clipping / floating / degenerate) |
| Tests | `npm test` (`node --test tests/*.test.mjs`) | **1** | **569 reported: 568 pass, 1 fail** — `tests/plaza-band.test.mjs` (details below). Run twice, deterministic |
| Build | `npm run build` (`vite build`) | 0 | Built in ~6.5 s. Warnings: 2× CSS syntax error, 1× chunk-size note (listed below) |

## Failing test

### `tests/plaza-band.test.mjs` — worker dies with `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory`, reported as `not ok … signal: 'SIGABRT'` after ~53 s.

**Symptom details.** The whole file is one test *file* subtest to the runner, so the crash reports as a single failure (`not ok 95` in the full run; `not ok 1` when run alone). Before the crash no inner test had finished, so the file's 13 tests never report. That is why the pristine run shows 569 tests (581 − 13 + 1) instead of 581. Re-running the file in isolation reproduces the abort at the same ~54 s mark, so it is deterministic, not load-related.

**Likely cause (confirmed by experiment).**
1. `src/world/anatomy.ts:115` keeps a **module-level** `lives` array; `addHead`/`addSkull` push every sculpted face `Object3D` into it (275 registrations per `createNeighborhood` build). A registration keeps its face reachable, and through `parent` pointers the **entire dropped scene graph** stays reachable.
2. `tests/plaza-band.test.mjs` builds **eight** full neighborhoods (one per scene-using test) in a single worker and never releases them; the returned `world` and `scene` locals are dropped at test end but stay alive via `lives`.
3. Measured retention: heap grows a flat **~191 MB per build** (674 → 866 → 1058 … MB) even after explicit `gc()`, on top of a ~478 MB harness baseline (the `tests/helpers/source-loader.mjs` data-URL transpiled module graph). 478 + 8×191 ≈ 2.0 GB > V8's default old-space cap of ≈ 1.93 GB reported in the GC log on this 4 GB machine → abort.
4. WeakRef probes show every top-level child, the scene itself, skinned band figures and the biggest meshes of build #1 still **alive** after scope exit + forced GC. The only module-scope holder of scene `Object3D`s anywhere in `neighborhood.ts`'s import graph is `anatomy.ts`'s `lives`.
5. Calling the existing cleanup `releaseCharacterLife(scene)` (275 released per scene) makes the heap **flat across repeated builds** (674 → 676 → 677 → 677 MB), confirming the retainer.
6. The product already does the right thing: `src/world/runtime.ts:868` dispose calls `releaseCharacterLife(scene)` (and the afterlife scene), and `src/world/world-of-the-dead.ts:1071` dispose does the same. The test never exercised that disposal path. The comment on `releaseCharacterLife` states its purpose: *"Release registrations before a realm is detached, so cached heads do not retain a disposed world."*

**Minimal fix pushed (commit `c9a27df8835ad0fb9cbd881d1a310321679c1085`).** Only `tests/plaza-band.test.mjs` changed: the dynamic import is aliased to `buildNeighborhood`, `releaseCharacterLife` is loaded from `src/world/anatomy.ts`, and a local `createNeighborhood(scene)` wrapper releases the previously built scene's registrations before building the next one (tests run sequentially, so the previous scene is finished). Peak working set is then ~2 neighborhoods (~1.35 GB incl. baseline) instead of 8. Assertions and coverage are untouched.

**Result after the fix.**
- `node --test tests/plaza-band.test.mjs` → **13/13 pass**, ~36 s, no OOM.
- Full `npm test` → **581/581 pass, 0 fail, no warnings** (~642 s).
- `npm run check` → clean; `npm run build` → exit 0; `npm run audit:world` → PASS.

## Warnings (with likely cause)

1. **`npm ci`: `npm warn deprecated whatwg-encoding@3.1.1`** — transitive dev-only dependency (`jsdom` → `html-encoding-sniffer` → `whatwg-encoding`). Harmless; upstream advises `@exodus/bytes`. No action taken (lockfile churn is outside verification scope).
2. **`npm audit`: 1 high severity — `ws` 8.0.0–8.22.2** ([GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), memory-exhaustion DoS via unbounded automatic pong responses), reached through the `jsdom` devDependency. `npm audit fix` reports an available fix; not run here because it rewrites the lockfile beyond the verification mandate.
3. **`npm notice`: New major version of npm 10.9.8 → 12.2.3** — tooling notice only.
4. **Build: `▲ [WARNING] Unexpected "}" [css-syntax-error]` ×2 (esbuild CSS minify)** — both from stray extra closing braces in `src/style.css`: line 34 `…#guide-button svg{display:none}}}` and line 38 `… .movement-tools{gap:16px}}}` each close an `@media` block with `}}}` instead of `}}`. Both lines arrived with the verified base merge `6366c2f`. esbuild only warns and passes the stray braces through (the shipped `main.*.css` still contains them; browsers ignore them via error recovery), so output is functionally fine but the source deserves a one-character cleanup per line later (not done: verification-only mandate ties fixes to failing tests).
5. **Build: chunk-size note** — `dist/assets/runtime-*.js` is 558.90 kB minified, just over Vite's 550 kB default warning threshold (the `three` chunk is 547.28 kB). Pre-existing code-splitting consideration, not a regression of this head.
6. **Test suite:** no warnings other than the fatal OOM output of the failing file (now gone).

## Notes for integrators

- The same latent pattern exists in other files that build 1–4 neighborhoods without releasing (`night-of-memories` ×4 ≈ 1.2 GB peak; `memorial-market`, `npc-world-audit`, `threshold-world`, `light-lane`, `phase15-perf-and-study` ×2 each). They pass here with headroom, but they would abort on machines whose V8 default heap cap is lower; the wrapper fix above can be copied if that ever shows up.
- CI (`.github/workflows/ci.yml`, `ubuntu-latest` + Node 24) has more RAM, so V8's default heap cap there is larger and masks this OOM — the failure is memory-environment-sensitive, which is why it may look green remotely while failing in a 4 GB sandbox.
- Test-count bookkeeping for future runs at this head: **581 tests** expected when everything passes; a run reporting **569 with 1 fail** means a test *file* crashed before reporting its inner tests.

## Final state

`npm ci`, `npm run check`, `npm test` (581/581), `npm run audit:world`, and `npm run build` are all green on this session branch after the single minimal test fix.
