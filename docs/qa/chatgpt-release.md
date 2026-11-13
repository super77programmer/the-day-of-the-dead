# ChatGPT Site release — 12 November 2026

The release includes PR #6 at c5095fd20452e2cb47958f69f388596de0226566, which already contains PR #5, plus the crossing timing and checkpoint-count corrections in this release. The existing Site identity and public audience are preserved. GitHub PR merge status is independent of publishing this Site.

## Improvements

The standalone 32-second crossing now advances from active elapsed time rather than the animation ticker's lag-smoothed time. Very slow rendering no longer stretches the cinematic into minutes. Reading/dialog pauses and hidden tabs suspend its clock; music-controlled crossings continue to follow native media time. Skip, Escape and reduced-motion arrival keep their existing paths.

Afterlife place counts and crossing announcements derive from the current fifteen-stop list. The remembrance completion fraction also uses the full current stop count. The current acceptance instructions and README describe the separate realms and the fifteen-stop route.

## Evidence and limits

The base PR was checked locally: TypeScript, 273 tests and build passed; a rendered desktop Skip route completed all fifteen activities and returned to Living exploration with no captured page errors or HTTP error responses. The standalone mathematics game completed both the six-piece (24,2), 12/12 course and cubic (28,2), 14/14 extension. Documents, game and no-WebGL reading pages opened at 390x844 without horizontal document overflow or captured page errors. Checked project download links returned HTTP 200 locally. These checks establish served content and application behavior, not student participation or teacher approval.

The previous unskipped crossing did not reach its story card within a 180-second software-rendered browser wait. This prompted the active-time correction. Regression tests cover one rendered frame per second, paused/background intervals, completion bounds and duplicate/backward timestamps. The full TypeScript/test/build verification is repeated for this release.

A new browser playthrough of the timing correction is unavailable through the supported Sites preview: `sites-preview start` fails with `relay could not open browser port 4173: timed out waiting for relay readiness`; subsequent status reports stopped. Publication proceeds at the owner's request with that limitation recorded. No physical-phone, hardware-GPU, audible-playback or complete accessibility certification is claimed.

The complete official rubrics, real student recordings/reflections, printing, school submission and teacher approvals remain human work. Prepared documents and games do not establish completion of those actions.
