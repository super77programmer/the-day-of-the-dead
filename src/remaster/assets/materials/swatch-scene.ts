/**
 * Material swatch scene for browser review. Every family and variant gets one sphere and one box,
 * lit by a key light and a fill light. Pure three.js: no DOM is required to build it.
 */
import * as THREE from 'three';
import {acquireMaterial} from './factory.ts';
import {FAMILIES, type FamilyId} from '../textures/families.ts';

export interface SwatchEntry {
  readonly family: FamilyId;
  readonly variant: string;
  readonly column: number;
  readonly row: number;
}

/** Deterministic grid order: one row per family, one column per variant. */
export function swatchLayout(): SwatchEntry[] {
  const entries: SwatchEntry[] = [];
  FAMILIES.forEach((spec, row) => {
    spec.variants.forEach((v, column) => entries.push({family: spec.id, variant: v.id, column, row}));
  });
  return entries;
}

export function buildMaterialSwatchScene(tier: 'low' | 'high' = 'high'): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1630');
  scene.add(new THREE.HemisphereLight('#f6e6c8', '#2a1d18', 0.9));
  const key = new THREE.DirectionalLight('#ffd9a0', 2.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const spheres = new THREE.Group();
  spheres.name = 'swatch-spheres';
  const boxes = new THREE.Group();
  boxes.name = 'swatch-boxes';
  const sphere = new THREE.SphereGeometry(0.42, 48, 32);
  const box = new THREE.BoxGeometry(0.8, 0.8, 0.8);
  for (const e of swatchLayout()) {
    const x = e.column * 1.1 - 0.55;
    const z = -e.row * 1.1;
    const material = acquireMaterial({family: e.family, variant: e.variant, tier});
    const s = new THREE.Mesh(sphere, material);
    s.position.set(x, 0.42, z);
    s.name = `swatch:${e.family}:${e.variant}`;
    spheres.add(s);
    const b = new THREE.Mesh(box, material);
    b.position.set(x, 0.42, z + 0.55);
    b.name = `swatch-box:${e.family}:${e.variant}`;
    boxes.add(b);
  }
  scene.add(spheres, boxes);
  return scene;
}
