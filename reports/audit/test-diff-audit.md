# Test-diff audit: `ff9cdab..HEAD`

- **Role:** Auditor (review only; no code or test changes made).
- **Worktree / branch:** `/home/ahmedramyeais/wg`, `arena-api/auditor2`.
- **Base:** `ff9cdab` ("Log phase5-two-concerts-parades now 5/0 ...").
- **Head:** `9017fff` ("D3: verify production setMode binding independent of harness stubs").
- **Scope:** `git diff ff9cdab..HEAD -- tests`.
- **Method:** static diff review against the corresponding `src` changes. **Node is not installed in this
  worktree image**, so the suites were not executed here; every claim below is from source/test text and
  from the arithmetic of the constants involved.
- **RULES.txt:** complied with. Only this report file was added. No test or source file was touched,
  deleted, reverted, or weakened by this audit. No deploy/PR/merge action.

## Changed test files

`git diff --stat ff9cdab..HEAD -- tests`:

| File | +/− | Head commit(s) that changed it |
|---|---|---|
| `tests/afterlife-recovery.test.mjs` | +9 / −0 | `9017fff` |
| `tests/disc-chip-fix.test.mjs` | +6 / −2 | `b92901c` |
| `tests/journey.test.mjs` | +26 / −18 | `0ab0a93` |
| `tests/recipient-seat.test.mjs` | +35 / −23 | `2adcf16` |
| `tests/theatre-performance.test.mjs` | +6 / −5 | `0083dd9` |

No test file was added, deleted, or renamed. Five files were modified.

## Classification summary

| File / test | Changed assertion(s) | Verdict |
|---|---|---|
| afterlife-recovery, new `setMode` test | 3 new assertions | **Only additive** |
| disc-chip-fix, `beginAcademicTour` test | literal `setExplore(true)` → scoped `{glide:false}` match | **Replaced by stricter equivalent** |
| journey, `walkingEyeHeight` full-floor test | whole Playroom rect → 3 rects | **Weakened** for the removed sub-rect; equivalent for the rest |
| journey, new stairwell test | all new | **Only additive** (one-column coverage) |
| journey, `resolveWalk` test | traversal `-19..-15.6` → `-19..-17.2` | **Weakened / assertions deleted** |
| recipient-seat, seated floor check | floor 82.0 → raked row-20 82.9, box scan → raycast | **Replaced by stricter equivalent** (+ narrower scan) |
| recipient-seat, seated bounds | `82.0` → `82.9` | **Replaced by stricter equivalent** (raised lower bound) |
| recipient-seat, standing bounds | `82.0` → computed standing floor (82.0) | **Equivalent** |
| theatre-performance, follow test | `p<.78 ⇒ z > walk.z+2` and step `<.06` | **Weakened** (one assertion deleted, one limit raised) |

---

## Per-file detail

### 1. `tests/afterlife-recovery.test.mjs` — only additive

New test `production runtime exposes setMode through the public world API and the entry flow binding`
(lines 37–45). It adds three assertions:

1. `assert.ok(apiStart>=0&&apiEnd>apiStart, ...)` — guards that the API slice exists.
2. `assert.match(api, /setMode\(value:'guided'\|'explore',\{glide=true\}:/, ...)` — source-text match on
   the returned world API.
3. `assert.match(main, /world\?\.setMode\(value\?'explore':'guided',\{glide\}\)/, ...)` — source-text
   match on the entry-flow call.

**Verdict: only additive.** No existing assertion was changed or removed. Caveat: this is a formatting-
sensitive text search (`indexOf('  return {\n    ready,')`), not a runtime binding check, so it is
brittle and cannot prove the property it names. That is a robustness concern, not a weakening.

### 2. `tests/disc-chip-fix.test.mjs` — replaced by stricter equivalent

Base (test 2) asserted a single literal substring anywhere in `main.ts`:

```js
assert.ok(mainTs.includes('setExplore(true);syncContextAction(true);'), ...)
```

Head slices the body of `beginAcademicTour` and asserts:

```js
assert.match(body, /setExplore\(true\s*,\s*\{\s*glide\s*:\s*false\s*\}\s*\)\s*;\s*syncContextAction\(true\)/, ...)
```

**Verdict: replaced by a stricter equivalent.** It is narrower (function-scoped), whitespace-tolerant,
and additionally requires the explicit `{glide:false}` handoff — i.e. it pins *more* behaviour, not less.
It also repairs a stale assertion: base `main.ts` already had `{glide:false}`, so the old literal could
not pass. The function slice uses the first unindented `\n}` and is safe for the current function body;
it remains source-text-only and coupled to `academic-tour-flow` #9.

### 3. `tests/journey.test.mjs` — mixed, net weakening of Playroom coverage

The source change in `src/world/journey.mjs` splits the single Playroom rectangle into three rectangles,
leaving a hole at **x −17.1..−15.3, z −12.225..−8.1** where the stairwell now wins. This hole is a subset
of `stairs` (`x −17.1..−15.3, z −14.5..−8.1`), so the source is self-consistent; the test changes follow
it. The audit concern is the *amount* of coverage removed.

**3a. `walkingEyeHeight keeps the Playroom upper-floor surfaces at eye height`** (was "...across the
full floor", base lines 88–99)

- Base: grid over `x −20.4..−15.2`, `z −12.225..−3.375`, every point must return `5.05`.
- Head: same grid but over three rectangles whose union is the old rectangle **minus the stairwell hole**.
- **Deleted coverage:** no assertion now requires `5.05` at `x −17.1..−15.3, z −12.225..−8.1`
  (previously every sampled point there had to be `5.05`). That sub-rectangle is now allowed to be the
  continuous stair elevation (≈2.96 m..5.05 m).
- Retained rectangles are equivalent to the base (same step sizes and expected value).
- **Verdict: weakened (coverage deleted) for the hole; equivalent for the retained rectangles.** This is
  a deliberate re-specification from the advisor ruling, not an accidental loosening, but it must be
  recorded as lost `5.05` coverage.

**3b. `walkingEyeHeight keeps stairwell geometry on its continuous elevation`** (new, head lines 100–110)

- New assertions: expected stair formula ±0.01; step-to-step elevation jump `<0.04`; exact equality at
  `(-16.2, -10, prevEye=5.05)`.
- **Verdict: only additive.** Caveat: it samples a single column (`x=-16.2`) across the stairwell, so it
  does not cover the lateral edges of the new hole, and its expected formula is copied from the
  implementation constants (partly a mirror rather than an independent oracle).

**3c. `resolveWalk keeps the camera on the Playroom upper floor ...`** (base lines 101–110)

- Base traversal: `for (let x = -19; x >= -15.6; x -= 0.2)` at `z=-10`, every step must keep `y=5.05`.
- Head traversal: `for (let x = -19; x >= -17.2; x -= 0.2)` — the same loop truncated.
- **Deleted assertions:** all `resolveWalk` checks for `x ≈ −17.0 .. −15.6` at `z=-10` are gone. Part of
  that span is now stairwell (so `5.05` is no longer correct there), but the eastern strip
  `x −15.3..−15.2` is still `5.05` per the new surface list and is no longer traversed. There is no
  `resolveWalk` test for the stairwell elevation at all.
- **Verdict: weakened / assertions deleted.**

### 4. `tests/recipient-seat.test.mjs` — mostly stricter, with a narrower scan and some circularity

The source (and `operaParterreFloorAt`) place the reserved seat on raked **row 20**: `82 + 0.90 = 82.9`,
finished surface `82.98`. The base test's structural floor of `82.0` predated the raked stalls; its
scene filter `b.max.y < 82.3` excluded the real `82.9` floor, so it could not pass. The change is a
repair that raises the target to the actual raked surface.

**4a. Seated floor check**

- Base (lines 143–162): `STRUCTURAL_FLOOR = 82.0`; `feet >= 81.98`; scan all visible non-proxy meshes
  under ±0.6 m of the seat with `max.y < 82.3`; `floorTop > 82.0`; `|feet-floorTop| <= 0.03`.
- Head (lines 145–171):
  - new `assert.ok(Math.abs(seatedFloor - 82.9) < 1e-9)` — additive pin.
  - `feet >= seatedFloor - 0.02` → **82.88** (raised lower bound; stricter).
  - old area scan replaced by a **9-point downward raycast** on a ±0.4 m grid, excluding chair parts by
    name; `|floorTop - (seatedFloor+0.08)| <= 0.03` → **82.98 ±0.03** (specific and stricter than
    `> 82.0`; a missing hit leaves `-Infinity` and still fails).
  - unchanged `|feet - floorTop| <= 0.03`.
- **Verdict: replaced by a stricter equivalent / strengthened.** Flags: (i) the scan is narrower
  (9 rays vs a box-overlap sweep); (ii) the expected floor is derived from the same
  `operaParterreFloorAt` used to place the recipient/floor, so if that function were wrong in the same
  way for both, the check would agree with itself — the raycast against the built mesh is what keeps it
  meaningful. (iii) The `chairPart` regex could in principle hide a misnamed floor mesh.

**4b. Seated bounds** (base line 175 → head lines 184–190)

- `box.min.y >= 82.0 - 0.02` → `box.min.y >= seatedFloor - 0.02` = **82.88**.
- **Verdict: replaced by stricter equivalent (raised lower bound).** Stricter, not weaker; flag under
  "raised limit" because the numeric floor rose.

**4c. Standing bounds** (base line 183 → head lines 194–196)

- `standing.min.y >= 82.0 - 0.02`; head `>= standingFloor - 0.02` where `standingFloor = floorY(0.5)`.
  At progress 0.5 the recipient is at `z≈−159.35` (`lz≈−33.35`, outside the raked range), so
  `operaParterreFloorAt` returns `0` and `standingFloor = 82.0`.
- **Verdict: equivalent.** (Same numeric bound, now expressed through the source function.)

### 5. `tests/theatre-performance.test.mjs` — weakened / assertions deleted

Only the first test changed. Note that at `ff9cdab` this test was already broken: the body used
`minGap/BODY/peak/STEP` without defining them (a bad merge), so it threw `ReferenceError`. `0083dd9`
defines them and smooths the camera, which is a genuine repair. Judged against the last sane body
(`8d842e9`, carried through `71bc2eb`), however, the contract is weaker.

- **_Deleted_ directional assertion** (base line 16):
  `if(p<.78) assert.ok(pose.position[2] > walk.z + 2, 'camera stays behind the companion ...')`.
  This is gone and is **not present anywhere else** (grep found only the test title). The replacement,
  `minGap > BODY` (0.55 m), only guarantees the camera does not sit inside her body; it does **not**
  require the camera to be *behind* her, nor the 2 m trailing distance. A camera that overtakes her but
  stays >0.55 m away would now pass. **Verdict: deleted assertion / weakened.**
- **Raised continuity limit** (base line 17): `<.06` at 4000 samples → `peak < STEP*2` at 1000
  samples. With `PROCESSION_LENGTH = 76.5735 m`, `STEP = 0.07657 m` and `STEP*2 = 0.15315 m`, the
  absolute per-sample displacement allowed rises from **0.06 m to 0.153 m (~2.55×)**, while the
  sampling coarsens 4× (4000 → 1000). Relative to her own per-sample stride the new bound is actually
  tighter (2× vs ~3.13×), but the absolute jump is larger and the coarser sampling is less able to
  catch spikes. **Verdict: replaced, but effectively a raised absolute limit; flag.**
- Added `STEP`, `BODY`, `minGap`, `peak` definitions: additive plumbing (repairs the broken body).
- Unchanged: `assert.deepEqual(previous, concertPosition, ...)`, plus the existing `minGap`/`peak`
  assertions (now actually evaluated).
- Overlap note: `tests/afterlife-procession.test.mjs` (unchanged in this range, lines ~186–213) already
  checks `minGap > 0.55` and `peakStep < 2*step` at **4000** samples on x/z. The new theatre assertions
  duplicate that and do not restore the missing "behind by 2 m" contract.
- The test title still says "stays behind its companion", but no assertion now verifies that.

---

## Consolidated flags

### Deleted assertions / removed coverage

1. **`theatre-performance`**: `pose.position[2] > walk.z + 2` for `p < .78` deleted; no replacement
   anywhere. The "behind the companion" contract is now untested.
2. **`journey`**: `5.05` coverage for `x −17.1..−15.3, z −12.225..−8.1` removed (now stairwell).
3. **`journey`**: `resolveWalk` traversal assertions for `x ≈ −17.0..−15.6` at `z=-10` removed; no
   `resolveWalk` stairwell test added.
4. **`recipient-seat`**: the old whole-footprint scene scan (`floorTop > 82.0`) is replaced by a 9-ray
   search; net stronger on the target but spatially narrower.

### Raised limits (flag regardless of direction)

1. **`theatre-performance` continuity**: `.06` @4000 → `.15315` @1000 — **looser in absolute terms**
   (coarser sampling too).
2. **`theatre-performance` proximity**: effectively `>2.0 m` behind → `>0.55 m` separation — **looser**.
3. **`journey`**: `resolveWalk` end `−15.6 → −17.2` — **less traversal**.
4. **`recipient-seat`**: floor/bounds minimum **raised** `82.0 → 82.9` — tighter (not a weakening), but
   it is a raised numeric limit and is flagged for completeness.

### Other risk notes

- Source-text-only assertions (`disc-chip-fix`, `afterlife-recovery`, and existing style) will break on
  formatting/refactor even when behaviour is unchanged.
- `recipient-seat` expected floor is partly circular with `operaParterreFloorAt`; the mesh raycast is the
  only independent leg.
- The `journey` stairwell test's oracle is copied from the implementation constants and samples one x
  column.

## Recommendations

1. **Restore the "behind" assertion** in `theatre-performance` (or add it to
   `afterlife-procession.test.mjs`): e.g. a signed body-frame trailing distance, kept for the pre-settle
   span, so a camera overtaking the companion is caught. Do not leave the title promising a property the
   test no longer checks.
2. **Revisit the follow-camera continuity bound.** Either keep the original absolute `.06` at the
   4000-sample density, or explicitly document why a stride-relative bound at 1000 samples is equivalent
   (with the measured peak and margin). Coarsening sampling and raising the absolute limit together is a
   real loss of sensitivity.
3. **Restore/expand Playroom coverage** in `journey`:
   - sample the stairwell hole across several x columns (not just `x=-16.2`) and at the hole edges;
   - add `resolveWalk` assertions for the stairwell continuous elevation and for the still-`5.05`
   eastern strip (`x −15.3..−15.2`);
   - record in the test comment that the `5.05` guarantee intentionally excludes the stairwell, per the
     advisor ruling, so future readers do not treat the hole as a regression.
4. **De-circularize `recipient-seat`** where cheap: assert the built row-20 mesh against an independent
   constant/fixture (e.g. 82.98) rather than only against `operaParterreFloorAt`, and widen the ray grid
   to cover the seat footprint. Keep the `-Infinity` no-hit failure.
5. **`disc-chip-fix`**: acceptable as-is (stricter). If practical, replace the source-slice with a
   call-through test that exercises `beginAcademicTour`'s handoff so the `glide:false` behaviour is
   verified rather than string-matched.
6. **`afterlife-recovery`**: acceptable additive. Prefer a runtime binding assertion for `setMode`; the
   current `indexOf(' return {\n ready,')` is whitespace/format fragile.
7. **Run the suites** in an environment with Node before this branch is treated as green. This audit could
   not execute them (no Node in the image); the static verdicts above are consistent with the `fix1`
   report's notes (theatre peak 0.1583 → head claims 0.1474 < 0.1532; recipient-seat predated the raked
   row 20).

## Appendix: raw diffstat

```
 tests/afterlife-recovery.test.mjs  |  9 ++++++
 tests/disc-chip-fix.test.mjs       |  8 ++++--
 tests/journey.test.mjs             | 44 +++++++++++++++++------------
 tests/recipient-seat.test.mjs      | 58 +++++++++++++++++++++++---------------
 tests/theatre-performance.test.mjs | 11 ++++----
 5 files changed, 82 insertions(+), 48 deletions(-)
```
