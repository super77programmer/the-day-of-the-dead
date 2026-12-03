import * as T from 'three';
import {pomGeo} from '../../world/flora';
import {propTemplate} from '../../world/prop-instancing';
import type {Side} from './layout';
import type {AlebrijeKind} from './alebrijes';
import {part, unitBox, unitCone, unitCylinder, unitSphere, unitTorus} from './kit';

/**
 * Ofrenda fare stops: marked curbside pickup points dressed as Day of the Dead
 * altars. Each stop is an altar template (merged, vertex-coloured, instanced),
 * a pair of candle-flame offsets (the city instances one flame batch) and a
 * record tying the spot to a block side and its waiting alebrije.
 *
 * Altars face +Z at yaw 0 and stand on y=0.
 */

export type OfrendaVariant = 'arch' | 'stack' | 'grand';

export const OFRENDA_VARIANTS: OfrendaVariant[] = ['arch', 'stack', 'grand'];

const CLOTH = '#a92a60';
const PAPER = ['#e83c78', '#813f8b', '#46b5a4', '#f29821'];
const MARIGOLD = '#f29821';
const MARIGOLD_GOLD = '#ffc852';

function candles(p: T.BufferGeometry[], flames: [number, number, number][], x: number, y: number, z: number, height = 0.22) {
  p.push(part(unitCylinder, '#f2d89a', x, y + height / 2, z, 0.028, height, 0.028));
  p.push(part(unitCylinder, '#fff0cc', x, y + height + 0.012, z, 0.03, 0.024, 0.03));
  flames.push([x, y + height + 0.075, z]);
}

function sugarSkull(p: T.BufferGeometry[], x: number, y: number, z: number, s = 1) {
  p.push(part(unitSphere, '#fff0cc', x, y + 0.11 * s, z, 0.11 * s, 0.12 * s, 0.1 * s));
  p.push(part(unitSphere, '#813f8b', x - 0.045 * s, y + 0.13 * s, z + 0.085 * s, 0.028 * s));
  p.push(part(unitSphere, '#46b5a4', x + 0.045 * s, y + 0.13 * s, z + 0.085 * s, 0.028 * s));
  p.push(part(unitBox, '#e83c78', x, y + 0.06 * s, z + 0.1 * s, 0.05 * s, 0.018 * s, 0.01 * s));
  for (let i = 0; i < 3; i++) p.push(part(unitBox, '#fff0cc', x - 0.03 * s + i * 0.03 * s, y + 0.022 * s, z + 0.09 * s, 0.018 * s, 0.02 * s, 0.01 * s));
}

function panDeMuerto(p: T.BufferGeometry[], x: number, y: number, z: number) {
  p.push(part(unitSphere, '#b66c31', x, y + 0.055, z, 0.1, 0.055, 0.1));
  p.push(part(unitSphere, '#fae7c3', x, y + 0.1, z, 0.045, 0.03, 0.045));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    p.push(part(unitSphere, '#b66c31', x + Math.cos(a) * 0.06, y + 0.1, z + Math.sin(a) * 0.06, 0.035, 0.02, 0.035));
  }
}

function photoFrame(p: T.BufferGeometry[], x: number, y: number, z: number, ry = 0) {
  p.push(part(unitBox, '#693e30', x, y + 0.16, z, 0.24, 0.32, 0.03, 0, ry));
  p.push(part(unitBox, '#291d29', x, y + 0.16, z + 0.02 * Math.cos(ry), 0.18, 0.24, 0.015, 0, ry));
  p.push(part(unitSphere, '#e8c9a0', x, y + 0.2, z + 0.035 * Math.cos(ry), 0.05, 0.06, 0.02));
}

function marigoldPoms(p: T.BufferGeometry[], x: number, y: number, z: number, count: number, spread: number, s = 0.085) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    p.push(part(pomGeo, i % 3 === 0 ? MARIGOLD_GOLD : MARIGOLD, x + Math.cos(a) * spread * (0.3 + (i % 5) / 5), y + 0.02 + (i % 3) * 0.035, z + Math.sin(a) * spread * (0.3 + ((i + 2) % 5) / 5), s));
  }
}

/** Mini papel picado line across (x0,x1) at height y: thin bar plus paper triangles. */
function picoLine(p: T.BufferGeometry[], x0: number, x1: number, y: number, z: number) {
  p.push(part(unitBox, '#3a3128', (x0 + x1) / 2, y, z, Math.abs(x1 - x0), 0.012, 0.012));
  const flags = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.22));
  for (let i = 0; i < flags; i++) {
    const x = x0 + ((i + 0.5) / flags) * (x1 - x0);
    p.push(part(unitCone, PAPER[i % PAPER.length], x, y - 0.09, z, 0.055, 0.16, 0.012, Math.PI));
  }
}

function archOfrenda(): {parts: T.BufferGeometry[]; flames: [number, number, number][]} {
  const p: T.BufferGeometry[] = [];
  const flames: [number, number, number][] = [];
  // Table with cloth.
  p.push(part(unitBox, '#693e30', 0, 0.7, 0, 1.5, 0.07, 0.62));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(unitBox, '#693e30', sx * 0.62, 0.34, sz * 0.22, 0.06, 0.68, 0.06));
  p.push(part(unitBox, CLOTH, 0, 0.48, 0.31, 1.44, 0.42, 0.02));
  p.push(part(unitBox, CLOTH, 0, 0.745, 0, 1.44, 0.02, 0.66));
  // Offerings.
  photoFrame(p, -0.42, 0.75, -0.12, 0.12);
  sugarSkull(p, 0, 0.75, 0.06);
  panDeMuerto(p, 0.4, 0.75, 0.02);
  panDeMuerto(p, 0.62, 0.75, -0.16);
  for (const x of [-0.66, -0.28, 0.28, 0.66]) candles(p, flames, x, 0.75, 0.18, 0.2 + (Math.abs(x) > 0.5 ? 0.1 : 0));
  marigoldPoms(p, 0, 0.78, -0.2, 7, 0.62, 0.075);
  // Posts and marigold garland arch.
  for (const side of [-1, 1]) {
    p.push(part(unitCylinder, '#693e30', side * 0.98, 1.15, -0.1, 0.055, 2.3, 0.055));
    p.push(part(unitBox, '#693e30', side * 0.98, 2.28, -0.1, 0.16, 0.08, 0.16));
  }
  for (let i = 0; i <= 11; i++) {
    const a = (i / 11) * Math.PI;
    p.push(part(pomGeo, i % 3 === 0 ? MARIGOLD_GOLD : MARIGOLD, -0.98 + Math.cos(a) * 0.98, 2.28 + Math.sin(a) * 0.72, -0.1, 0.115));
  }
  picoLine(p, -0.98, 0.98, 2.16, -0.1);
  return {parts: p, flames};
}

function stackOfrenda(): {parts: T.BufferGeometry[]; flames: [number, number, number][]} {
  const p: T.BufferGeometry[] = [];
  const flames: [number, number, number][] = [];
  const tiers: [number, number, number, string][] = [
    [1.9, 0.24, 1.15, CLOTH],
    [1.45, 0.24, 0.86, '#813f8b'],
    [1.0, 0.24, 0.58, '#f29821'],
  ];
  let y = 0;
  for (const [w, h, d, cloth] of tiers) {
    p.push(part(unitBox, '#693e30', 0, y + h / 2, 0, w, h, d));
    p.push(part(unitBox, cloth, 0, y + h + 0.012, 0, w + 0.05, 0.024, d + 0.05));
    y += h + 0.024;
  }
  for (const x of [-0.62, -0.22, 0.22, 0.62]) candles(p, flames, x, 0.26, 0.38, 0.18);
  for (const x of [-0.42, 0, 0.42]) candles(p, flames, x, 0.52, 0.18, 0.2);
  candles(p, flames, -0.18, 0.78, 0, 0.22);
  candles(p, flames, 0.18, 0.78, 0, 0.22);
  marigoldPoms(p, 0, 0.28, -0.3, 8, 0.72, 0.08);
  marigoldPoms(p, 0, 0.54, -0.14, 6, 0.5, 0.08);
  sugarSkull(p, 0, 0.78, -0.06, 1.1);
  panDeMuerto(p, -0.62, 0.28, 0.3);
  photoFrame(p, 0.62, 0.28, 0.3, -0.2);
  // Marigold cross on the front face.
  p.push(part(unitBox, MARIGOLD, 0, 0.42, 0.6, 0.1, 0.5, 0.03));
  p.push(part(unitBox, MARIGOLD, 0, 0.52, 0.6, 0.36, 0.1, 0.03));
  return {parts: p, flames};
}

function grandOfrenda(): {parts: T.BufferGeometry[]; flames: [number, number, number][]} {
  const arch = archOfrenda();
  const stack = stackOfrenda();
  const p = [...arch.parts, ...stack.parts.map(g => {
    // Lift the stepped altar behind the table.
    g.translate(0, 0, -1.05);
    return g;
  })];
  const flames: [number, number, number][] = [...arch.flames, ...stack.flames.map(([x, y, z]) => [x, y, z - 1.05] as [number, number, number])];
  // Standing marigold cross behind everything.
  p.push(part(unitBox, '#693e30', 0, 1.15, -1.85, 0.14, 2.3, 0.14));
  p.push(part(unitBox, MARIGOLD, 0, 1.75, -1.85, 0.2, 1.5, 0.16));
  p.push(part(unitBox, MARIGOLD, 0, 1.95, -1.85, 1.15, 0.2, 0.16));
  for (let i = 0; i < 10; i++) {
    p.push(part(pomGeo, i % 2 ? MARIGOLD_GOLD : MARIGOLD, Math.cos(i * 2.1) * 0.42, 1.35 + i * 0.16, -1.72, 0.1));
  }
  return {parts: p, flames};
}

const builders: Record<OfrendaVariant, () => {parts: T.BufferGeometry[]; flames: [number, number, number][]}> = {
  arch: archOfrenda,
  stack: stackOfrenda,
  grand: grandOfrenda,
};

const flameOffsets = new Map<OfrendaVariant, [number, number, number][]>();

/** Merged vertex-coloured altar template (module-cached via the prop registry). */
export function ofrendaTemplate(variant: OfrendaVariant): T.BufferGeometry {
  return propTemplate(`tx2/ofrenda/${variant}`, () => builders[variant]().parts);
}

/** Candle-flame offsets in altar-local space (the city instances one flame batch). */
export function ofrendaFlames(variant: OfrendaVariant): [number, number, number][] {
  let list = flameOffsets.get(variant);
  if (!list) {
    list = builders[variant]().flames;
    flameOffsets.set(variant, list);
  }
  return list;
}

export type FareStopSpec = {
  id: string;
  name: string;
  block: string;
  side: Side;
  ofrenda: OfrendaVariant;
  alebrije: AlebrijeKind;
};

/**
 * The town's marked fare stops. Every one is an ofrenda stop: an altar on the
 * sidewalk with an alebrije passenger waiting beside the pull-over lane.
 */
export const FARE_STOPS: FareStopSpec[] = [
  {id: 'ofrenda-mayor', name: 'Plaza de Santa Cecilia — Ofrenda Mayor', block: 'plaza', side: 'north', ofrenda: 'grand', alebrije: 'serpent'},
  {id: 'kiosko', name: 'Plaza de Santa Cecilia — Kiosko', block: 'plaza', side: 'south', ofrenda: 'stack', alebrije: 'jaguar'},
  {id: 'artesanos', name: 'Barrio de los Artesanos', block: 'nw', side: 'east', ofrenda: 'arch', alebrije: 'axolotl'},
  {id: 'alebrijes', name: 'Casa de Alebrijes y Papel Picado', block: 'nw', side: 'south', ofrenda: 'stack', alebrije: 'jaguar'},
  {id: 'alfareria', name: 'Taller de Alfarería y Velas', block: 'n', side: 'west', ofrenda: 'arch', alebrije: 'turtle'},
  {id: 'laudero', name: 'Casa del Laudero y Música', block: 'n', side: 'south', ofrenda: 'arch', alebrije: 'serpent'},
  {id: 'mercado', name: 'Mercado de la Luz', block: 'ne', side: 'west', ofrenda: 'stack', alebrije: 'axolotl'},
  {id: 'canal', name: 'Canal Market Steps', block: 'ne', side: 'south', ofrenda: 'arch', alebrije: 'turtle'},
  {id: 'cemetery', name: 'Cemetery of Light', block: 'e', side: 'north', ofrenda: 'grand', alebrije: 'serpent'},
  {id: 'remembrance', name: 'City of Remembrance Gate', block: 'e', side: 'west', ofrenda: 'stack', alebrije: 'jaguar'},
  {id: 'luthier', name: 'Luthier Alley', block: 'w', side: 'east', ofrenda: 'arch', alebrije: 'axolotl'},
  {id: 'velas', name: 'Taller de Velas', block: 'sw', side: 'north', ofrenda: 'stack', alebrije: 'turtle'},
  {id: 'banda', name: 'Banda Stand', block: 's', side: 'north', ofrenda: 'arch', alebrije: 'jaguar'},
  {id: 'marina', name: 'Marigold Marina', block: 'se', side: 'west', ofrenda: 'stack', alebrije: 'axolotl'},
];
