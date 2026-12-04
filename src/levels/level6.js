/*
 * src/levels/level6.js - Level 6 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 6: y = -0.5(x - 22)² + 4, 20 <= x <= 24
 *   target length 80 s, 9 labelled curve arches, speed 11.0 -> 12.4 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 6), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 6,
    piece: 6,
    duration: 80,
    repeats: 9,
    speedStart: 11.0,
    speedEnd: 12.4,
    name: 'Tall arch',
    subtitle: 'parabola 6'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
