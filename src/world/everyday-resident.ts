import * as T from 'three';
import type {Palette} from './materials';
import {createHuman, SKIN_TONES, type Human} from '../characters/human';

export type EverydayResident = {group: T.Group; head: T.Group; torso: T.Group; arms: T.Group[]; elbows: T.Group[]; legs: T.Group[]; knees: T.Group[]; shoes: T.Mesh[]; pelvis: T.Mesh} & Pick<Human, 'setPose' | 'update' | 'audit' | 'dispose' | 'face'>;

/**
 * Human neighbours in everyday clothes. Every resident is built by the shared character builder:
 * a sculpted face with eyes, brows, nose, mouth and ears; a hair style; a shirt or blouse with
 * collar and buttons or beads; trousers or a skirt; a belt; hands; shoes; a contact shadow; and
 * the shared blink and glance loop. The garment rules are the ones these rooms have always used.
 */
export function createEverydayResident(p: Palette, color: T.Material, variant = 0, options: {skirt?: boolean} = {}): EverydayResident {
  const v = Math.abs(variant);
  const feminine = v % 2 === 0;
  const skirted = feminine && v % 4 === 0 && options.skirt !== false;
  const human = createHuman({
    variant: v,
    feminine,
    skin: SKIN_TONES[v % SKIN_TONES.length],
    hair: v % 3 === 0 ? p.iron : p.wood,
    shirt: color,
    sleeves: v % 4 === 1 || v % 6 === 2 ? 'long' : 'short',
    trousers: v % 2 ? p.blue : p.dark,
    skirt: skirted,
    trim: feminine ? color : p.cream,
    shawl: feminine && v % 6 === 2 ? p.ochre : false,
    apron: false,
    belt: p.wood,
    shoes: p.wood,
    moustache: !feminine && v % 4 === 3,
    smile: 0.55,
  });
  return {
    group: human.group, head: human.head, torso: human.torso, arms: human.arms, elbows: human.elbows,
    legs: human.legs, knees: human.knees, face: human.face, shoes: human.shoes, pelvis: human.pelvis,
    setPose: human.setPose, update: human.update, audit: human.audit, dispose: human.dispose,
  };
}
