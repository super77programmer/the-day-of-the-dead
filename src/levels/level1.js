/*
 * src/levels/level1.js - Level 1 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 1: y = 0.5x, 0 <= x <= 4
 *   target length 48 s, 5 labelled curve arches, speed 8.0 -> 9.4 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 1), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 1,
    piece: 1,
    duration: 48,
    repeats: 5,
    speedStart: 8.0,
    speedEnd: 9.4,
    name: 'Rising staircase',
    subtitle: 'line 1'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
