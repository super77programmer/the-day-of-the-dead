/*
 * src/levels/level2.js - Level 2 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 2: y = -0.5(x - 6)^2 + 4, 4 <= x <= 8 (parabola, vertex (6, 4))
 *   target length 56 s, 6 labelled curve arches, speed 8.6 -> 10.0 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 2), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 2,
    piece: 2,
    duration: 56,
    repeats: 6,
    speedStart: 8.6,
    speedEnd: 10.0,
    name: 'First arch',
    subtitle: 'parabola 2'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
