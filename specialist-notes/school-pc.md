# School-PC performance budget

Model: low-end school PC — integrated (shared-memory) GPU, 1366×768 display at DPR 1, 4 CPU cores, 4 GB RAM, Save-Data off. That device lands in the renderer's constrained automatic profile (see `src/render-policy.mjs`): ~800,000 physical pixels/frame, detail 0.68, shadows off, 30 fps, density multipliers of 1. Desktop-first; the same checks apply at 1920×1080.

## Budget checker

`tools/school-pc-budget.mjs` — static budget checker, no browser or WebGL context. It builds the living town and the World of the Dead from scene code, frustum-culls each authored camera view exactly as the builders do, and counts visible mesh submissions (draw calls), visible triangles, lights, Points particles and authored texture memory.

Run:
```
npm run perf:budget
# or: node tools/school-pc-budget.mjs --width=1366 --height=768
```

Exits 0 when every budget line passes, 1 when anything is over budget.

## Budgets (school PC, 1366×768 DPR 1)

| Budget line | Limit | Result | Status |
|---|---|---|---|
| Draw calls per view (visible submissions) | ≤ 1,200 draws | 1,170 (street view) | ✅ Pass |
| Visible triangles per view | ≤ 1,750,000 triangles | 1,702,594 (street view) | ✅ Pass |
| Texture memory (authored canvases, upper bound) | ≤ 24 MiB | 9.65 MiB (27 canvas sites) | ✅ Pass |
| Lights (both realms, incl. practical pool) | ≤ 16 lights | 13 | ✅ Pass |
| Points particles (both realms) | ≤ 3,000 particles | 2,889 in 34 systems | ✅ Pass |

Per-view triangles at detail 0.68:

| View | Triangles | Draw calls | Camera far |
|---|---|---|---|
| arrival | 1,229,874 | 770 | 950 |
| street | 1,702,594 | 1,170 | 950 |
| family-home | 752,590 | 560 | 950 |
| living-concert | 748,494 | 841 | 950 |
| cemetery | 1,521,790 | 1,138 | 950 |
| tomb | 511,548 | 198 | 22 |
| portal | 83,530 | 36 | 950 |
| afterlife-arrival | 1,528,922 | 489 | 950 |
| afterlife-concert | 566,283 | 124 | 950 |
| afterlife-shop | 1,473,298 | 440 | 950 |

## School preset smoke test list

Run these checks when validating the School preset on the target hardware:

1. Load at 1366×768 DPR 1 → constrained automatic profile activates (detail 0.68, shadows off, 30 fps).
2. Walk the living town (arrival → street → family-home → living-concert): no missing geometry, no pop-in beyond LOD distance, crowd proxies swap at 30 m with hysteresis.
3. Enter the World of the Dead (portal → afterlife-arrival → afterlife-concert → afterlife-shop → cemetery → tomb): realm switch completes, all landmarks present, no black textures.
4. Draw guard holds: visible submissions stay ≤ 1,200 per view at all camera positions.
5. Frame time stays within the 30 fps budget (≈33 ms) during camera motion and realm transitions.
6. Texture memory stays under the 24 MiB authored upper bound; no canvas exceeds its authored size.
7. Lights stay ≤ 16 across both realms including the light-lane practical pool (hard cap 4 at detail 1).
8. Points particles stay ≤ 3,000 across both realms; no additive particle overdraw causes frame-time spikes.
9. Instanced meshes remain instanced (one draw per prop template); no Mesh-per-instance regression.
10. `npm run perf:budget` exits 0 with all budget lines green.

## Fixes applied (perf and world files only)

All fixes are in `src/world/` — no changes to `src/main.ts`, student names, or public credits:

- `src/world/light-lane.ts` — capped glow-sprite cloud at 512 sprites (one additive draw, bounded fill on integrated GPUs).
- `src/world/hero-lighting.ts` — reduced wet-cobble sparkle glint field from 480 to 340 particles (school-PC particle cap).
- `src/world/night-atmosphere.ts` — halved mist/mote counts (24→16 mist, 84→56 non-mist).
- `src/world/world-of-the-dead.ts` — reduced marigold waterfalls 260→140, glow motes 64→40, vent petal vortex 84→48, firework dirs per burst 80→40 (6 bursts → 240 particles).

## Constraints honored

- Session branch only (`arena/ac27cda2-the-day-of-the-dead`); never merged to main; no PR; no deploy.
- `src/main.ts` entry-flow code untouched (integrator-only).
- Student names and public credits untouched.
- No Arabic text anywhere.
- Desktop-first: 1366×768 and 1920×1080.
- `tsc`, full tests (`npm test`), and `npm run build` all green.
- Instanced, merged, perf-safe.
