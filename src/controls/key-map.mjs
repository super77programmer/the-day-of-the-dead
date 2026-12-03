export const KEY_MAP = Object.freeze({
  freeRoam: Object.freeze([
    ['W A S D / arrows', 'Walk'], ['Shift', 'Run'], ['E', 'Interact with a field question'],
    ['Mouse drag', 'Look around'], ['Escape', 'Close the current panel'],
  ]),
  academicTour: Object.freeze([
    ['↑ / ↓ · PageUp / PageDown', 'Travel'], ['Space', 'Play or pause'],
    ['J', 'Open district jumps'], ['Home / End', 'First / last place'], ['Escape', 'Close the current panel'],
  ]),
  rally: Object.freeze([
    ['W / ↑', 'Accelerate'], ['S / ↓', 'Brake or reverse'], ['A / D · ← / →', 'Steer'],
    ['P / Escape', 'Pause'],
  ]),
  gamepad: Object.freeze([
    ['Left stick / D-pad', 'Move or steer'], ['A', 'Interact / accelerate'],
    ['B', 'Close / brake'], ['Y', 'Show help'], ['Start', 'Pause'],
  ]),
});

export function wayfindingHint(realm, mode) {
  return (realm === 'night'
    ? 'Drag to look around · Esc to leave this lantern'
    : mode === 'explore'
      ? 'W A S D walk · Shift to run · ↑ ↓ to travel'
      : '↑ ↓ travel · Space play or pause')
    + ' · J districts · Home / End first / last · Esc close';
}

export const RALLY_KEY_GROUPS = Object.freeze([
  Object.freeze({keys:Object.freeze(['ArrowLeft','a','A']),control:'left'}),
  Object.freeze({keys:Object.freeze(['ArrowRight','d','D']),control:'right'}),
  Object.freeze({keys:Object.freeze(['ArrowUp','w','W']),control:'gas'}),
  Object.freeze({keys:Object.freeze(['ArrowDown','s','S']),control:'brake'}),
]);

export const CONTROL_PROFILES = Object.freeze({
  world: Object.freeze({0:'e',1:'Escape',3:'h',9:'p'}),
  rally: Object.freeze({0:'ArrowUp',1:'ArrowDown',3:'h',7:'ArrowUp',6:'ArrowDown',9:'p'}),
});
