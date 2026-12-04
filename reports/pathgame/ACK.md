Path Game Maker: I read Tour Brief rev 4 and the binding Runner3D contract; the superseded 2D runner is replaced by a 3D lane runner, so this role now builds only the maths HUD (exact default path, working, and a 3D minimap, no 2D).
I will touch src/mathshud.js, tests/mathshud.test.mjs, and reports/pathgame/{ACK,REPORT}.md on arena-api/r3d-hud only.
I will not touch pathmodel.js, vendor/three.min.js, src/core.js, src/scene.js, src/art.js, build.mjs, existing tests, other agents' files/reports, Playroom, budgets, or merge/deploy/publish.
