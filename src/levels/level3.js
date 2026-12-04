/*
 * src/levels/level3.js - Level 3 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 3: y = -0.25x + 4, 8 <= x <= 12
 *   target length 56 s, 6 labelled curve arches, speed 9.2 -> 10.6 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 3), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 3,
    piece: 3,
    duration: 56,
    repeats: 6,
    speedStart: 9.2,
    speedEnd: 10.6,
    name: 'Falling staircase',
    subtitle: 'line 3'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
