# Creative Build Designer claims

Branch: `arena-api/designer` · Base: `9017fff`

| File | Scope |
| --- | --- |
| `reports/designer/CLAIMS.md` (new) | Coordination and declared scope. |
| `reports/designer/REPORT.md` (new) | Verification, limitations, and integrator/advisor handoff. |
| `src/designer/visit-hud.css` (new) | Additive design tokens and accessible visual refinements for the persistent visit dock: readable idle state, 44px controls, focus, reduced motion, narrow viewports, and forced colors. |
| `src/main.ts` | One stylesheet import only, to load the new dock styles after the existing HUD sheets. |
| `tests/designer-visit-hud.test.mjs` (new) | Node source-contract checks for stylesheet wiring and its accessibility/responsive rules; no existing tests or limits changed. |

Checked available local branches `arena-api/polisher`, `arena-api/creative-boy`, `arena-api/builder`, and `arena-api/designer` for committed claims. The polisher claims `src/world/night-sky.ts`, `src/world/town-materials.ts`, and `src/world/side-street-carts.ts`; Creative Boy claims new files under `src/creative/`; Builder claims `src/world/preparation-wall-props.ts` and a narrow wiring change in `src/world/living-homes.ts`. No listed file overlaps this scope. Recheck before editing; report any newly discovered overlap to the integrator.

No scene geometry, assets, localization, student names, or credits will be changed. No tests will be weakened or removed. Temporary output will not be created in the worktree.
