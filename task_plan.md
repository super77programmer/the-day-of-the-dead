# Rehearsal cycle 2: Marigold Arena
Goal: present the arena with a cosmetic three-car picker, grandstands, fictional sponsors, countdown and minimap. Never replace the race engine. Rehearsal only; do not change either presentation site or Vercel.
Signed-off baseline and safe cycle-2 revert: `f154da12c932`. Earlier revert reference: `730ef4fcfa55` (do not roll back without cause). Baseline for the title correction: `adcd1cdfbbc3`. The current deployed build is in /build.json.
“Done” requires build ID, passing check and screenshot path in progress.md. A reported check is not a screenshot.

| Phase (visitor order) | State |
| --- | --- |
| Entry page | Cycle 1 accepted; cast wrapping correction needs visual check |
| First 30 seconds of the tour | Cycle 1 accepted by reviewer; welcome card only at gate; visual sweep pending |
| Bridge crossing | Six checkpoints pass simulated lap; real lap required |
| World of the Dead reveal | Queued, no changes |
| Grand Opera | Queued, no changes |
| Race start | Arena presentation built; rehearsal screenshots pending |
| Finish card | Simulated pass; real lap and finish card at both widths pending |

**Now:** Verify the cycle 2 rehearsal in a real browser at 1366 and 390. Capture both stands, sponsor boards, car picker, countdown, map and six-checkpoint finish.
**Done:** Cycle 1 accepted by the user at both widths; desktop and phone entry captures previously delivered. Typecheck and focused tests for amended cycle in progress.
**Next:** Do not touch the rest of the ranked review queue until this port passes. Roll back the port to cycle 1 if a lap/checkpoint regression cannot be fixed within the cycle.
