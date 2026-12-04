# Tour gate verification

## VERIFIED

- Discovery is in `reports/tour-gate/PLAN.md`. The chooser launches Teacher Mode; the 24-stop living-world route and standalone checkpoint rally are separate.
- `src/tourgate.mjs` is DOM-free. Its injected-clock tests cover arrival, narration end, manual skip, the 12-second deadline, gating until a finish with all six pieces, both solution triggers, bounded solution progress, and explicit Continue. No existing tests or runtime integration files were changed.
- Discovery commit `7016aae7c5f673bd85b167bd36756180422e3acd` and pure gate commit `43e986316c9501fad06f976011d327b66945707a` were pushed to `origin arena-api/tour-gate`; `git ls-remote` matched each local SHA after its push.

Node `v22.21.1`; command: `/tmp/opencode/dde-node/bin/node --test tests/tourgate.test.mjs`. Exact output:

```text
TAP version 13
# Subtest: arrival and narration end enable manual Continue, once
ok 1 - arrival and narration end enable manual Continue, once
  ---
  duration_ms: 21.204903
  type: 'test'
  ...
# Subtest: missing or never-ending narration cannot block past 12 seconds after arrival
ok 2 - missing or never-ending narration cannot block past 12 seconds after arrival
  ---
  duration_ms: 1.201124
  type: 'test'
  ...
# Subtest: manual Skip passes narration but does not bypass the maths game
ok 3 - manual Skip passes narration but does not bypass the maths game
  ---
  duration_ms: 12.897143
  type: 'test'
  ...
# Subtest: a gated stop requires an active game, the finish and all six distinct pieces
ok 4 - a gated stop requires an active game, the finish and all six distinct pieces
  ---
  duration_ms: 0.854689
  type: 'test'
  ...
# Subtest: the third failed attempt offers the solution across game closes
ok 5 - the third failed attempt offers the solution across game closes
  ---
  duration_ms: 0.921998
  type: 'test'
  ...
# Subtest: four minutes in the game offers the solution even with no game events
ok 6 - four minutes in the game offers the solution even with no game events
  ---
  duration_ms: 0.383812
  type: 'test'
  ...
# Subtest: either fail-safe plays a bounded trace and opens Continue without a finish callback
ok 7 - either fail-safe plays a bounded trace and opens Continue without a finish callback
  ---
  duration_ms: 10.358837
  type: 'test'
  ...
# Subtest: the watchdog catches up in one tick after a long interruption
ok 8 - the watchdog catches up in one tick after a long interruption
  ---
  duration_ms: 0.359763
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 711.034419
```

## FAILED

`/tmp/opencode/dde-node/bin/node --test tests/academic-tour-flow.test.mjs tests/tour-playback.test.mjs tests/mathsrally-model.test.mjs tests/ps5-race-math.test.mjs` exited nonzero. Exact failing record and TAP totals:

```text
# Subtest: Teacher Mode measures the bridge, and the academic route requires a full DDE 6 drive
not ok 23 - Teacher Mode measures the bridge, and the academic route requires a full DDE 6 drive
  ---
  duration_ms: 18.952909
  type: 'test'
  location: '/home/ahmedramyeais/wi/tests/ps5-race-math.test.mjs:30:1'
  failureType: 'testCodeFailure'
  error: "Cannot find package 'jsdom' imported from /home/ahmedramyeais/wi/tests/ps5-race-math.test.mjs"
  code: 'ERR_MODULE_NOT_FOUND'
  stack: |-
    Object.getPackageJSONURL (node:internal/modules/package_json_reader:314:9)
    packageResolve (node:internal/modules/esm/resolve:767:81)
    moduleResolve (node:internal/modules/esm/resolve:853:18)
    defaultResolve (node:internal/modules/esm/resolve:983:11)
    #cachedDefaultResolve (node:internal/modules/esm/loader:731:20)
    ModuleLoader.resolve (node:internal/modules/esm/loader:708:38)
    ModuleLoader.getModuleJobForImport (node:internal/modules/esm/loader:310:38)
    onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:663:21)
    TracingChannel.tracePromise (node:diagnostics_channel:350:14)
    ModuleLoader.import (node:internal/modules/esm/loader:662:21)
  ...
1..29
# tests 29
# suites 0
# pass 28
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1385.183972
```

`PATH="/tmp/opencode/dde-node/bin:$PATH" npm run check` could not start the compiler. Exact output:

```text
npm warn cli npm v12.2.1 does not support Node.js v22.21.1. This version of npm supports the following node versions: `^22.22.2 || ^24.15.0 || >=26.0.0`. You can find the latest version at https://nodejs.org/.
npm notice run the-day-of-the-dead@1.0.0 check
npm notice run tsc --noEmit
sh: line 1: tsc: command not found
```

No lint script is declared in `package.json:6–20`.

## UNVERIFIED

- **Advisor decision required.** `tests/academic-tour-flow.test.mjs:77–84` explicitly requires the Academic Tour CD to launch a graded Teacher Mode drive through `openPs5Game(opener,true,{` and records the Teacher Mode finish before closing. Replacing it with The Night the Bridge Forgot contradicts that requirement. Retaining the launch merely to satisfy the assertion would not verify the new required path. Stopped before step 3 per the instruction not to change an existing test; the test is unchanged. The advisor should confirm whether to authorize a replacement assertion requiring the checkpoint rally and preserving the no-incomplete-advance guarantee.
- Browser integration, keyboard/mouse controls, trace playback and visuals are unverified. A Chromium headless executable was located under `/tmp/opencode/dde-playwright`; no integrated tour existed to render, and this workspace had no app dependency installation. No other worktree was used to run the app and no screenshots were captured.
- Full suite, build and performance were not verified.
