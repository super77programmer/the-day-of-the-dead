/**
 * Embalming steps and materials for tour stop #22 "Tomb 4 & side altars".
 *
 * Copy reused from src/academics/data.mjs (conceptual school model). This file
 * only shapes the material for the in-world side-altar panel. No Arabic.
 *
 * Science presenter: Omar; side-altar host: Maya, per section 5b.
 * Data only: nothing imports this yet.
 */

import {embalming} from '../data.mjs';

export const embalmingPanel = Object.freeze({
  id: 'embalming-steps-materials',
  stop: 'tombs',
  stopNumber: 22,
  existingStop: 'workshop',
  existingStopNumber: 16,
  title: 'Preservation: steps and materials',
  presenter: 'Omar',
  siteHost: 'Maya',
  visitor: 'Ahmad',
  castNote: 'Omar explains the science and Maya hosts the side altars at #22; Ahmad is the tourist, per TOUR_BRIEF section 5b. No likeness or surname.',
  note: embalming.note,
  why: embalming.why,
  materials: Object.freeze(embalming.materials.map(row => Object.freeze([...row]))),
  steps: Object.freeze(embalming.steps.map((row, index) => Object.freeze({
    number: index + 1,
    title: row[0],
    text: row[1],
  }))),
  chemistry: embalming.chemistry,
  safety: embalming.safety,
});
