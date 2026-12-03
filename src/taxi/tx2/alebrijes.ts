import * as T from 'three';
import {propTemplate} from '../../world/prop-instancing';
import {part, unitBox, unitCone, unitCylinder, unitSphere, unitTorus} from './kit';

/**
 * Alebrije passengers for the taxi stands: fantastical spirit animals carved
 * from primitives and painted with vertex colours, one merged template per
 * kind. They wait beside the ofrenda stops; the city instances each template.
 *
 * All figures stand on y=0 and face +Z at yaw 0.
 */

export type AlebrijeKind = 'jaguar' | 'serpent' | 'axolotl' | 'turtle';

export const ALEBRIJE_KINDS: AlebrijeKind[] = ['jaguar', 'serpent', 'axolotl', 'turtle'];

function jaguar(): T.BufferGeometry[] {
  const p: T.BufferGeometry[] = [];
  const coat = '#e8862c', spots = '#6b2f1e', belly = '#f6e7c8';
  // Body and chest.
  p.push(part(unitSphere, coat, 0, 0.92, -0.15, 0.42, 0.4, 0.62));
  p.push(part(unitSphere, belly, 0, 0.78, 0.12, 0.3, 0.3, 0.36));
  // Head, muzzle, ears, eyes.
  p.push(part(unitSphere, coat, 0, 1.32, 0.42, 0.26, 0.24, 0.28));
  p.push(part(unitSphere, belly, 0, 1.24, 0.66, 0.13, 0.11, 0.14));
  p.push(part(unitSphere, spots, 0, 1.22, 0.79, 0.05, 0.04, 0.05));
  for (const side of [-1, 1]) {
    p.push(part(unitCone, coat, side * 0.16, 1.56, 0.36, 0.08, 0.16, 0.06));
    p.push(part(unitSphere, '#2c1a12', side * 0.1, 1.38, 0.62, 0.035));
    // Whisker dots.
    p.push(part(unitSphere, spots, side * 0.13, 1.2, 0.72, 0.02));
  }
  // Legs and paws.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.push(part(unitCylinder, coat, sx * 0.24, 0.42, sz * 0.34 - 0.15, 0.09, 0.84, 0.09));
      p.push(part(unitSphere, spots, sx * 0.24, 0.08, sz * 0.34 - 0.06, 0.11, 0.08, 0.13));
    }
  }
  // Tail arc.
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    p.push(part(unitSphere, i % 2 ? spots : coat, 0, 1.0 + t * 0.42, -0.72 - t * 0.3, 0.07 - t * 0.02));
  }
  // Butterfly wings: pink and teal panels in a fan.
  const wing = ['#e83c78', '#46b5a4'];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      p.push(part(unitBox, wing[i % 2], side * (0.36 + i * 0.1), 1.28 + i * 0.16, -0.36 - i * 0.08,
        0.34 - i * 0.05, 0.05, 0.52 - i * 0.08, 0, side * 0.5, side * (0.7 - i * 0.28)));
    }
  }
  // Spots along the back.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    p.push(part(unitSphere, spots, Math.cos(a) * 0.3, 1.14 + Math.sin(i) * 0.12, -0.15 + Math.sin(a) * 0.42, 0.05));
  }
  return p;
}

function serpent(): T.BufferGeometry[] {
  const p: T.BufferGeometry[] = [];
  const scale = '#2f8f86', belly = '#f2d89a', feather = '#f29821';
  // Coiled body: three stacked rings of scales.
  for (let ring = 0; ring < 3; ring++) {
    const y = 0.22 + ring * 0.3, radius = 0.52 - ring * 0.12;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + ring * 0.55;
      p.push(part(unitSphere, i % 3 === 0 ? belly : scale, Math.cos(a) * radius, y, Math.sin(a) * radius, 0.17, 0.16, 0.17));
    }
  }
  // Rising neck and head.
  p.push(part(unitCylinder, scale, 0.02, 1.05, 0.1, 0.16, 0.7, 0.16, -0.3, 0, 0.12));
  p.push(part(unitSphere, scale, 0.06, 1.48, 0.28, 0.24, 0.2, 0.3));
  p.push(part(unitSphere, belly, 0.06, 1.42, 0.5, 0.14, 0.1, 0.14));
  for (const side of [-1, 1]) p.push(part(unitSphere, '#2c1a12', 0.06 + side * 0.11, 1.54, 0.5, 0.045));
  // Forked tongue.
  p.push(part(unitCone, '#c23b4a', 0.06, 1.42, 0.68, 0.02, 0.16, 0.02, Math.PI / 2));
  // Antlers.
  for (const side of [-1, 1]) {
    p.push(part(unitCylinder, '#e8d5a8', 0.06 + side * 0.14, 1.72, 0.18, 0.028, 0.3, 0.028, 0, 0, side * 0.5));
    p.push(part(unitCylinder, '#e8d5a8', 0.06 + side * 0.26, 1.84, 0.12, 0.02, 0.18, 0.02, 0, 0, side * 1.0));
  }
  // Feather crest along the neck.
  for (let i = 0; i < 6; i++) {
    p.push(part(unitCone, i % 2 ? feather : '#e83c78', 0.04, 1.1 + i * 0.1, -0.02 - i * 0.04, 0.06, 0.2, 0.03, -0.6));
  }
  return p;
}

function axolotl(): T.BufferGeometry[] {
  const p: T.BufferGeometry[] = [];
  const skin = '#e878a8', gill = '#d4456e', crown = '#f0bd63';
  // Squat body, wide smiling head.
  p.push(part(unitSphere, skin, 0, 0.52, -0.12, 0.42, 0.36, 0.56));
  p.push(part(unitSphere, skin, 0, 0.82, 0.42, 0.38, 0.32, 0.34));
  p.push(part(unitSphere, '#f6d3e2', 0, 0.74, 0.66, 0.22, 0.16, 0.18));
  for (const side of [-1, 1]) {
    p.push(part(unitSphere, '#2c1a12', side * 0.15, 0.92, 0.66, 0.05));
    p.push(part(unitSphere, '#c23b4a', side * 0.11, 0.72, 0.79, 0.035));
  }
  // Smile.
  p.push(part(unitTorus, '#b23a5c', 0, 0.7, 0.76, 0.1, 0.02, 0.02, 0.3));
  // Six gill branches, three per side.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      p.push(part(unitCone, gill, side * 0.38, 0.92 + i * 0.11, 0.32 - i * 0.1, 0.055, 0.3, 0.055, 0, 0, side * (1.1 + i * 0.15)));
    }
  }
  // Stubby legs and tail.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.push(part(unitCylinder, skin, sx * 0.28, 0.2, sz * 0.28 - 0.1, 0.08, 0.4, 0.08, 0, 0, sx * 0.35));
    }
  }
  p.push(part(unitBox, skin, 0, 0.5, -0.78, 0.08, 0.22, 0.42, -0.25));
  p.push(part(unitBox, gill, 0, 0.62, -1.0, 0.05, 0.3, 0.22, -0.5));
  // Little gold crown.
  p.push(part(unitCylinder, crown, 0, 1.12, 0.42, 0.17, 0.07, 0.17));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    p.push(part(unitCone, crown, Math.cos(a) * 0.16, 1.22, 0.42 + Math.sin(a) * 0.16, 0.045, 0.13, 0.045));
  }
  return p;
}

function turtle(): T.BufferGeometry[] {
  const p: T.BufferGeometry[] = [];
  const shell = '#4c7c46', skin = '#7fae6a', gold = '#e8b23c';
  // Shell dome with gold plates.
  p.push(part(unitSphere, shell, 0, 0.62, -0.05, 0.62, 0.36, 0.72));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.push(part(unitSphere, gold, Math.cos(a) * 0.34, 0.82 + Math.sin(i * 1.7) * 0.06, -0.05 + Math.sin(a) * 0.4, 0.12, 0.05, 0.12));
  }
  p.push(part(unitSphere, gold, 0, 0.96, -0.05, 0.14, 0.05, 0.14));
  // Head, eyes, smiling beak.
  p.push(part(unitSphere, skin, 0, 0.52, 0.72, 0.18, 0.16, 0.22));
  for (const side of [-1, 1]) p.push(part(unitSphere, '#2c1a12', side * 0.08, 0.58, 0.88, 0.035));
  p.push(part(unitBox, '#f6e7c8', 0, 0.44, 0.92, 0.1, 0.03, 0.03));
  // Flippers.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.push(part(unitSphere, skin, sx * 0.56, 0.16, sz * 0.36 - 0.05, 0.26, 0.09, 0.14, 0, 0, sx * 0.5));
    }
  }
  p.push(part(unitSphere, skin, 0, 0.3, -0.78, 0.1, 0.08, 0.18));
  // Butterfly wings rising from the shell.
  const wing = ['#813f8b', '#46b5a4', '#e83c78'];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      p.push(part(unitBox, wing[i], side * (0.3 + i * 0.16), 1.06 + i * 0.18, -0.28 - i * 0.12,
        0.3 - i * 0.05, 0.04, 0.44 - i * 0.08, 0, side * 0.35, side * (0.85 - i * 0.3)));
    }
  }
  return p;
}

const builders: Record<AlebrijeKind, () => T.BufferGeometry[]> = {jaguar, serpent, axolotl, turtle};

/** Merged vertex-coloured template for one alebrije kind (module-cached). */
export function alebrijeTemplate(kind: AlebrijeKind): T.BufferGeometry {
  return propTemplate(`tx2/alebrije/${kind}`, () => builders[kind]());
}

/** Height of each figure for placement maths (metres, roughly). */
export const ALEBRIJE_HEIGHT: Record<AlebrijeKind, number> = {jaguar: 1.85, serpent: 1.95, axolotl: 1.35, turtle: 1.7};
