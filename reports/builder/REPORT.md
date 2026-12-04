# World Builder handoff — Path of Remembrance

Branch: `arena-api/builder`. Base: `9017fff`. Pushed only to the builder branch; no merge, deployment, or change to PR 39.

| SHA | Milestone |
| --- | --- |
| `df99895` | Published the file claims before editing the room builder. |
| `f732f11` | Added original wall-mounted set pieces to the paper-flower workshop, family kitchen, and portrait/garland room: a paper-folding sample board, a bread tools rack, and a ribbon-and-garland rack. Added Node coverage for room fit, batch hoisting, and district attribution. |

`src/world/preparation-wall-props.ts` supplies all new geometry. `src/world/living-homes.ts` adds one import and one call. There are no new dependencies, media, lights, colliders, route changes, or edits to localization, student names, or credits. No existing test or scene limit changed.

### Budget

From the code, the additions use two instanced batches per room: 22 instances for paper, 18 for kitchen, 19 for garlands. All six batches share two low-poly geometries and one untextured material. Against the historical lane-15 census, those deltas project to 38 draws / 611 instances in paper (cap 42 / 620), 34 / 424 in kitchen (cap 38 / 450), and 38 / 656 in portraits (cap 42 / 670). This is a planning comparison, not a current-scene measurement; recheck headroom after combining lanes.

### Verification and blockers

- Verified `git diff --check` on the staged geometry and tests. At handoff the checked teammate refs had no committed overlap with the builder files. Uncommitted sibling work was not inspected. If another lane needs `living-homes.ts`, preserve both changes and flag the shared integration point to the integrator.
- **Node verification: none in this worktree.** `node --test tests/preparation-wall-props.test.mjs`, `npm test`, `npm run check`, and `npm run audit:budget` could not start: `node` and `npm` are unavailable on PATH. `node_modules` is an out-of-worktree symlink and was not used. No lint script is configured in `package.json`. Neither a green full suite nor a fresh baseline comparison is claimed.
- **Browser verification: none.** Wall fit and central-lane clearance were reviewed from the authored coordinates, not observed in live WebGL. Readability during motion, lighting/contrast, visual occlusion and frame timing are still unverified.

### Recommendations

- Integrator and Budget: run `npm run verify` in an approved Node environment. Compare the full suite with the same-toolchain base and check the three existing district budgets together with realm totals. Trim optional geometry if integrated headroom is tight; do not raise caps.
- Tester and World Polisher: look for each display on the east-to-west approach (`.943`, `.958`, `.973`), then check the final stop and free roam at Lowest quality. Keep the resident and existing activity as the camera's main focus; do not change the route to highlight a prop unless browser evidence warrants it.
- Creative Boy and advisor: treat these as fictional household tools, not documented artifacts or universal customs. If they read clearly on the tour, one brief EN/FR/DE prompt could connect the visible handwork to family remembrance without adding signs or another checkpoint.
