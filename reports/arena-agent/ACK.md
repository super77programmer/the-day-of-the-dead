## ACK from branch arena/a08feece-the-day-of-the-dead (levels)

# ACK - Arena agent (3D lane runner levels)

Understood: build Levels 1, 3, 4, 5 and 6 of the 3D lane runner on top of arena-api/r3d, one level file per level under src/levels/, a shared engine, and node --test tests proving every obstacle row is solvable and that every height matches pathmodel.js; the contract geometry is binding (block top = 0.30 f(x) m, forward = 3 (x - domain start) m, 12 m repeat sampled every 0.5 x-unit, nine blocks 1.5 m apart, 0.60 m deep, lanes at -2.4 / 0 / +2.4 m, one profile per lane, floor marker at zero height, trackside sign with equation / domain / a); binding level numbers are L1 [0,4] 48 s, L3 [8,12] 56 s, L4 vertex (14,3) 64 s, L5 [16,20] 72 s, L6 vertex (22,4) 80 s with the advisor speed ramps; everything 3D, no Arabic, no 2D screens, free tools, no weakened tests, no raised perf budgets, no merge, no deploy, no push to main.
Files I touch: src/levels/engine.js, src/levels/level1.js, src/levels/level3.js, src/levels/level4.js, src/levels/level5.js, src/levels/level6.js, src/levels/README.md, tests/arena-levels.test.mjs, reports/arena-agent/ACK.md, reports/arena-agent/levels.md, reports/arena-agent/REPORT.md.
Files I will NOT touch: pathmodel.js (source of truth, nobody edits it), vendor/three.min.js, src/core.js, src/scene.js, src/art.js, src/hud.*, game.js, index.html, build.mjs, tests/pathmodel.test.mjs, tests/runner.test.mjs, tests/r3d-*.test.mjs (Runner Tests owns those), reports of other roles, and the main branch (no merge, no deploy).

## ACK from branch arena/8a4031f4-the-day-of-the-dead (brochure)

Understood: build the Social Studies brochure stop (tour stop 2, Mokhless presents) as a lazy-loaded 3D folded tri-fold prop with panel text from a data module, plus a manual listen-then-Continue hook (captions at once, Continue after narration end or 12 s, Space/Enter too; audio failure never blocks) and node --test tests for the data and the hook. No 2D overlay, no Arabic, no surnames, no invented facts.
Files I will touch: src/brochure/data.mjs, src/brochure/panels.mjs, src/brochure/hook.mjs, src/brochure/brochure3d.mjs, tests/brochure-data.test.mjs, tests/brochure-hook.test.mjs, reports/arena-agent/brochure.md, reports/arena-agent/ACK.md.
Files I will NOT touch: pathmodel.js, game.js, index.html, vendor/three.min.js, tests/pathmodel.test.mjs, tests/runner.test.mjs, R3D_CONTRACT.md, README.md, any Playroom or runner-core/art files, main, and no other branch.

## ACK from branch arena/d0df4b66-the-day-of-the-dead:cast

Understood: put the real-team cast into the 24-stop tour with speaker, original English line and manual listen-then-Continue flag per TOUR_BRIEF, tested with node --test, no visual change.
Will touch: src/world/cast.mjs (new), src/world/journey.mjs (cast wiring only, frames unchanged), src/world/walkable-area.mjs, src/world/memorial-location.mjs, src/world/home-layout.mjs, src/world/night-locations.mjs (verbatim from arena-api/coord so journey imports work), tests/tour-cast.test.mjs, reports/arena-agent/cast.md.
Will NOT touch: main, pathmodel.js, game.js, index.html, vendor/, tests/pathmodel.test.mjs, tests/runner.test.mjs, R3D_CONTRACT.md, any visual world frames/camera, no merge, no deploy.

## ACK from branch arena/4ff2bc83-the-day-of-the-dead:skeleton

Understood: build a lazy, all-3D procedural skeleton and chemistry-stop hook within the stated draw, geometry, and triangle budgets; no Arabic, real likenesses, deployment, or weakened tests.
Files I will touch: src/characters/skeleton.mjs, tests/skeleton.test.mjs, reports/arena-agent/ACK.md, and reports/arena-agent/skeleton.md.
Files I will not touch: main, pathmodel.js, existing tests, other agents' files, or deployment configuration.
