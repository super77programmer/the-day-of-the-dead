// Named material slots and the colour router for the R3 materials lane.
//
// Each palette hex used by a room is routed to one named slot. A slot is a
// texture family plus a tint, so a room that touches N slots uses N materials.
// Metal, glow and emissive colours stay flat, because a texture would not add
// anything to them. Unknown hex values go to the nearest textured slot in RGB.
// That keeps every room inside the per-room budget, whatever colours it asks for.

import type * as T from 'three';
import type {FamilyName} from './textures';
import {getMaterialLibrary} from './shared';
import type {RoomScope} from './library';

export interface SlotSpec {
  name: string;
  family: FamilyName;
  tint: string;
  roughness: number;
}

/** Textured slots. Order is stable so the same hex always routes to the same slot. */
export const TEXTURED_SLOTS: readonly SlotSpec[] = [
  {name: 'plaster-cream', family: 'plaster', tint: '#efdcb8', roughness: 0.85},
  {name: 'plaster-ochre', family: 'plaster', tint: '#c9893b', roughness: 0.9},
  {name: 'wood-timber', family: 'wood', tint: '#6e4329', roughness: 0.8},
  {name: 'wood-light', family: 'wood', tint: '#b98a62', roughness: 0.75},
  {name: 'stone', family: 'stone', tint: '#b9a48c', roughness: 0.92},
  {name: 'fabric-indigo', family: 'fabric', tint: '#2f4a7a', roughness: 0.95},
  {name: 'fabric-rose', family: 'fabric', tint: '#7d2e3a', roughness: 0.95},
  {name: 'fabric-teal', family: 'fabric', tint: '#2f8b89', roughness: 0.95},
  {name: 'petal-marigold', family: 'petal', tint: '#f2a524', roughness: 0.9},
  {name: 'tile-clay', family: 'tile', tint: '#b7663c', roughness: 0.85},
  {name: 'wax-candle', family: 'wax', tint: '#f4dfae', roughness: 0.55},
  {name: 'papel-paper', family: 'papel', tint: '#f7f0dc', roughness: 0.9},
];

/** Flat colours that stay untextured: metal, glass-like and emissive surfaces. */
export const FLAT_HEX: readonly string[] = ['#3b3836', '#c99a3e', '#ffd98a', '#ffbe73', '#4fa3a8', '#f0bd63', '#292d36', '#ffc876'];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const SLOT_RGB = TEXTURED_SLOTS.map(s => hexToRgb(s.tint));

/** Index of the nearest textured slot to a hex colour (RGB distance). */
export function nearestSlot(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  let best = 0;
  let bestDistance = Infinity;
  SLOT_RGB.forEach(([sr, sg, sb], i) => {
    const d = (sr - r) ** 2 + (sg - g) ** 2 + (sb - b) ** 2;
    if (d < bestDistance) { bestDistance = d; best = i; }
  });
  return best;
}

export type Route =
  | {kind: 'textured'; slot: SlotSpec}
  | {kind: 'flat'; hex: string};

/** Routes a hex colour to a textured slot, or to a flat colour for metal and glow. */
export function routeHex(hex: string): Route {
  const key = hex.toLowerCase();
  if (FLAT_HEX.includes(key)) return {kind: 'flat', hex: key};
  return {kind: 'textured', slot: TEXTURED_SLOTS[nearestSlot(key)]};
}

/**
 * Gives a room scope the material for one hex. The scope enforces the per-room budget
 * (12 distinct materials), so a room that exceeds it fails at build time, not on screen.
 */
export function materialForHex(scope: RoomScope, hex: string, roughness?: number, side?: T.Side): T.MeshStandardMaterial {
  // `side` only applies to flat colours: textured slots are always double-sided (see library.material).
  const route = routeHex(hex);
  if (route.kind === 'flat') return scope.flat(route.hex, roughness ?? 0.9, side);
  // The slot chooses the texture family only. The tint stays the source hex and the roughness stays
  // the caller's value, so each distinct colour keeps its own material and draw batch. Draw calls
  // therefore match the flat-colour build exactly, while every surface still shares a family texture.
  return scope.get({family: route.slot.family, tint: hex.toLowerCase(), roughness: roughness ?? route.slot.roughness});
}

/** Convenience for the shared library: the default room scope named after a room. */
export function roomScope(room: string): RoomScope {
  return getMaterialLibrary().room(room);
}
