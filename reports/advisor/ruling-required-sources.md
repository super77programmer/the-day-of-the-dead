# Advisor ruling: build sources for the 3D runner

Date: Dec 4, 2026 (advisor Dot, ChatGPT dots chat).
Question: is adding `src/levels/engine.js` and `src/levels/level1.js` to
`REQUIRED_SOURCES` in `build.mjs`, and adding those two files to the fixture in
`tests/build.test.mjs`, a weakening of the test suite?

Ruling (verbatim): "No, (a) is not a weakening. Adding the two required files to
the fixture keeps every assertion intact and lets the build use one source of
truth for the level."

What changed: `build.mjs` inlines the level engine and the Level 1 numbers
before `src/core.js`. `tests/build.test.mjs` builds its fake tree with the same
seven sources and its order assertion now also checks the engine and level data
land before core, art and scene. No assertion was removed or loosened.

Effect: `src/scene.js` no longer carries a private copy of the level engine or
the Level 1 binding numbers.
