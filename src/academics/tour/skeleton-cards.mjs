/**
 * Skeleton info cards for tour stop #20 "The cemetery of light" (proposed).
 *
 * The cards reuse facts from src/academics/data.mjs and only reshape them for a
 * selectable in-world viewer: bones, three joint types with movement, collagen,
 * bone composition, and newborn versus adult counts. No Arabic.
 *
 * Presenter: Omar (biology and chemistry expert), per section 5b. The existing
 * anatomy exhibit is attached to stop #23 "graves" today; this draft targets #20.
 * Data only: nothing imports this yet.
 */

import {bones, skeletonFunctions, movement, joints, boneChemistry, scienceTask1Extras} from '../data.mjs';

const boneCards = bones.map(bone => Object.freeze({
  id: bone.id,
  name: bone.name,
  common: bone.common,
  role: bone.role,
  card: `${bone.name} (${bone.common}): ${bone.role}`,
}));

const jointCards = joints.map(joint => Object.freeze({
  id: joint.id,
  name: joint.name,
  where: joint.where,
  movement: joint.move,
  example: joint.example,
}));

const newbornRow = scienceTask1Extras.boneCounts.find(([label]) => label === 'Adult vs. newborn');

export const skeletonCards = Object.freeze({
  id: 'skeleton-info-cards',
  stop: 'cemetery',
  stopNumber: 20,
  existingStop: 'graves',
  existingStopNumber: 23,
  title: 'The skeleton: built to move, made to last',
  presenter: 'Omar',
  visitor: 'Ahmad',
  castNote: 'Omar is the biology and chemistry expert at #20 and Ahmad is the tourist, per TOUR_BRIEF section 5b. No likeness or surname.',
  tabs: Object.freeze(['bones', 'joints', 'collagen', 'composition', 'newborn-vs-adult']),
  bones: Object.freeze(boneCards),
  boneCount: boneCards.length,
  skeletonFunctions: Object.freeze(skeletonFunctions.map(row => Object.freeze([...row]))),
  jointTypes: Object.freeze(jointCards),
  jointCount: jointCards.length,
  movement: Object.freeze(movement.map(row => Object.freeze([...row]))),
  collagen: Object.freeze({
    title: 'Collagen',
    fact: boneChemistry.find(([label]) => label === 'Collagen')[1],
    role: 'Collagen fibres give bone a little flexibility so it does not shatter.',
    source: 'src/academics/data.mjs boneChemistry',
  }),
  composition: Object.freeze({
    title: 'Bone composition',
    rows: Object.freeze(boneChemistry.map(row => Object.freeze([...row]))),
  }),
  newbornVsAdult: Object.freeze({
    title: 'Newborn versus adult',
    rows: Object.freeze(scienceTask1Extras.boneCounts.map(row => Object.freeze([...row]))),
    keyFact: newbornRow ? newbornRow[1] : '',
  }),
});
