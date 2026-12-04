/*
 * src/levels/level5.js - Level 5 of the 3D lane runner (Subway Surfers style).
 *
 * Binding numbers (R3D_CONTRACT.md, advisor Dot, Dec 4 8:30 PM):
 *   piece 5: y = 0.25x - 3, 16 <= x <= 20
 *   target length 72 s, 8 labelled curve arches, speed 10.4 -> 11.8 m/s
 *
 * The maths itself is NOT here: the equation, the domain and the curve come from
 * pathmodel.js (piece 5), which nobody edits. This file only carries the
 * binding numbers of the level; src/levels/engine.js turns them into the level.
 */
(function () {
  'use strict';

  const params = Object.freeze({
    id: 5,
    piece: 5,
    duration: 72,
    repeats: 8,
    speedStart: 10.4,
    speedEnd: 11.8,
    name: 'Gentle climb',
    subtitle: 'line 5'
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = params;
  else {
    window.R3D = window.R3D || {};
    window.R3D.LevelData = window.R3D.LevelData || {};
    window.R3D.LevelData[params.id] = params;
  }
}());
