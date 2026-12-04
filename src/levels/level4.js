/*
 * src/levels/level4.js - Level 4 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 4: y = -0.5(x - 14)² + 3, 12 <= x <= 16
 *   target length 64 s, 7 labelled curve arches, speed 9.8 -> 11.2 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 4), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 4,
    piece: 4,
    duration: 64,
    repeats: 7,
    speedStart: 9.8,
    speedEnd: 11.2,
    name: 'Low arch',
    subtitle: 'parabola 4'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
