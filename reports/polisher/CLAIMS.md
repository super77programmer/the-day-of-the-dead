# World Polisher claims

Branch: `arena-api/polisher` · Base: `9017fff` · Scope: visual polish for Path of Remembrance.

| File | Scope |
| --- | --- |
| `reports/polisher/CLAIMS.md` (new) | Coordination. |
| `reports/polisher/REPORT.md` (new) | Verification and integrator/advisor handoff. |
| `src/world/night-sky.ts` | Grade the existing dusk-to-night dome to sit behind the landscape and lanterns. No new geometry, textures, lights, or passes. |
| `src/world/town-materials.ts` | Tune existing exterior glass and paving finishes, reusing the same materials and maps. |
| `src/world/side-street-carts.ts` | Ground the existing market carts and restage their props in the same instanced batches. |
| `tests/world-polisher.test.mjs` (new) | Headless regression checks for the polish; no existing tests or limits changed. |

Checked committed claims through local and available origin-tracking refs for `arena-api/polisher`, `arena-api/creative-boy`, `arena-api/builder`, `arena-api/designer`, and the Fixer, Budget, Auditor and Tester lanes. Creative Boy and World Builder have committed claims; neither overlaps. Other worktrees and uncommitted claims were not read. Recheck before editing and hand any overlap to the integrator.

No changes to camera/navigation, student names or credits, localized copy, or assets. Temporary verification files stay inside this worktree and are not committed.
