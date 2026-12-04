# Lane 18 — Senior cinematic gameplay and camera systems

- **Status:** HEADLESS_PASS
- **Commit:** `2bec9a032f5b3264f652988a6127363d1aa2b892`
- **Scope:** Senior cinematic gameplay and camera systems: camera ownership, reset ledger, study hand-back, arrival framing, pointer intent, bilingual signage and the Share an Evening choreography.
- **Method:** Headless and deterministic: the pure camera, choreography and session modules are exercised directly, and the live wiring is asserted against the source.
- **Sequences checked:** 7
- **Checks:** 31/31 passed
- **Defects remaining:** 0

## Sequence table

| Sequence | Checks passed |
|---|---|
| Guided tour → open a reading view → close it | 6/6 |
| Tour arrives at a district → the camera moves | 6/6 |
| Pointer leaves the Continue tour button | 3/3 |
| Several camera systems want the camera at once | 3/3 |
| The camera is snapped back to an authored pose | 5/5 |
| Tour reaches a place → the sign speaks | 4/4 |
| Tour reaches the Share an Evening courtyard | 4/4 |

## Defect table

| Sequence | V20 failure | Confirmed cause | New behavior | Severity |
|---|---|---|---|---|
| — | No sequence failed. | — | — | — |

## Checks

| Sequence | Check | Expected | Actual | Pass |
|---|---|---|---|---|
| Guided tour → open a reading view → close it | the pose is captured before the study takes the camera | position [4.5,1.75,-12.25], fov 58 | {"position":[4.5,1.75,-12.25],"quaternion":[0,0,0,1],"fov":58} | yes |
| Guided tour → open a reading view → close it | closing the study hands the camera back exactly | the captured position, orientation and fov | restored=true fov=58 | yes |
| Guided tour → open a reading view → close it | a study with nothing captured restores nothing | false | true | yes |
| Guided tour → open a reading view → close it | the heading is recovered from the restored pose | a finite yaw and a pitch inside the hemisphere | {"yaw":0,"pitch":0} | yes |
| Tour arrives at a district → the camera moves | an exterior place allows the full move | 1 | 1 | yes |
| Tour arrives at a district → the camera moves | an interior place allows a fraction of it | between 0 and 1 | 0.34 | yes |
| Tour arrives at a district → the camera moves | an unknown place is an exterior, the safe default | exterior | exterior | yes |
| Tour arrives at a district → the camera moves | every stop on the route has a known framing | no stop is missing a framing | none | yes |
| Pointer leaves the Continue tour button | leaving a control is not a gesture | no hold | no hold | yes |
| Pointer leaves the Continue tour button | a real movement away from a control does hold | a hold | a hold was raised | yes |
| Pointer leaves the Continue tour button | a stale baseline cannot manufacture a hold | no hold | no hold | yes |
| Several camera systems want the camera at once | the highest-standing owner keeps the camera | vista | vista | yes |
| The camera is snapped back to an authored pose | a reset with a known reason is not unintended | 0 unintended | 0 | yes |
| The camera is snapped back to an authored pose | a reset with no reason is counted as unintended | 2 unintended | 2 | yes |
| The camera is snapped back to an authored pose | every declared reason is accepted by the ledger | no declared reason is rejected | all accepted | yes |
| Tour reaches a place → the sign speaks | travelling within a stop is not a new identity | no identity change | 1 changes | yes |
| Several camera systems want the camera at once | the session observes the world rather than keeping its own opinion | study | study | yes |
| The camera is snapped back to an authored pose | a reset the session records reaches the world ledger | 0 unintended, 1 recorded | 0 unintended, 1 recorded | yes |
| Tour reaches a place → the sign speaks | the town signs and the tour read the same lines | every line matches | every line matches | yes |
| Tour reaches a place → the sign speaks | every sign speaks in both languages | no sign is half-written | every sign is complete | yes |
| Tour reaches the Share an Evening courtyard | the Share an Evening stop names itself as the sign does | Share the evening. | Share the evening. | yes |
| Tour reaches the Share an Evening courtyard | each phase has an authored duration | approach, hold and depart all timed | 2.2, 5.4, 1.6 | yes |
| Tour reaches the Share an Evening courtyard | the approach ends exactly on its duration | progress 1 | 1 | yes |
| Tour reaches the Share an Evening courtyard | the reveal settles onto the authored pose | rise 0, turn 0, scale 1 | rise 0, turn 0, scale 1 | yes |
| Tour arrives at a district → the camera moves | the route runs forwards | every stop is further along than the last | monotonic | yes |
| Tour arrives at a district → the camera moves | the live score tour announces its arrivals with the framing | the arrival carries the stop framing | wired | yes |
| Tour reaches a place → the sign speaks | the live tour publishes its identity through the session | the session carries the tour identity | wired | yes |
| Several camera systems want the camera at once | the session observes the world camera | the session is bound to the world camera | wired | yes |
| Guided tour → open a reading view → close it | closing a study restores the captured pose in every mode | the restore is not conditional on the mode | restores in every mode | yes |
| Guided tour → open a reading view → close it | the pose is captured before the study takes the camera | the capture happens first | captured first | yes |
| The camera is snapped back to an authored pose | the camera ledger is published for QA | owner, resets and unintended resets are published | published | yes |

## Thresholds

- Interior arrival scale: 0.34 (exterior 1)
- Pointer intent: 1.5 px, 1000 ms hold, 400 ms stale window
- Share an Evening: approach 2.2s, hold 5.4s, depart 1.6s

## Regression result

- Focused suite `tests/tour-camera-session.test.mjs`: 29 tests, 29 passed, 0 failed.
- Focused suite `tests/tour2-*.test.mjs`: 20 tests, 20 passed, 0 failed.
- Type check `npm run check`: pass.
- Production build `npm run build`: pass.
- Full suite `npm test`: 1026 tests, 970 passed, 52 failed. Every failing file
  (`afterlife-district-landmarks`, `afterlife-procession`, `afterlife-remaster`,
  `crossing-playback-recovery`, `escort-clock`, `gran-mercado`, `maths3d-game`,
  `opera-curtain`, `theatre-performance`) fails identically on the base commit
  `9592c95349c77c0d6a33d9b8c6ffb46668ebc2cb`; none of them is touched by this
  lane, and the failing set is unchanged by it.

## Known limitations and browser QA

- No browser screenshots were captured in this environment and no independent visual review was done.
- **Browser verification required.** A reviewer must confirm in a browser that: closing a reading view returns the view without a jump; an interior arrival is visibly gentler than an exterior one; the Continue tour button no longer pauses the tour when the pointer leaves it; the camera owner attribute follows the reading view and the finale; the signs hand over from English to Spanish on their own clock; and the Share an Evening courtyard holds for its authored duration.
- The audit is headless and deterministic; it proves the camera rules and the wiring, not how the moves look.

## Files

Modified: `src/main.ts`, `src/world/runtime.ts`, `src/world/lettering.ts`, `src/tour2/choreography.mjs`, `src/tour2/session.mjs`.
Added: `src/camera/study-pose.mjs`, `src/world/lettering-copy.mjs`, `tests/tour-camera-session.test.mjs`, `scripts/recovery/audit-lane-18.ts`, this report.
