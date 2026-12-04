/**
 * Maths developer dialogue for tour stop #7 "Upstairs, together" (proposed #8).
 *
 * Karim is a generic game developer who shows how real objects from the town
 * become game objects, then explains the six-function runner. The maths stop is
 * still an open question in TOUR_BRIEF section 7 (#7 Playroom or #8 West Study),
 * so both are recorded. No likeness, no surnames, no Arabic.
 *
 * Cast per section 5b: Karim (maths game developer) and Ahmad (tourist).
 * Data only: nothing imports this yet.
 */

import {routeFunctions} from '../route-graph.mjs';

const functions = routeFunctions.map(fn => Object.freeze({
  id: fn.id,
  kind: fn.kind,
  equation: fn.equation,
  domain: fn.domain,
  range: fn.range,
  a: fn.kind === 'parabola' ? -0.5 : null,
  path: fn.through,
}));

export const mathsDeveloperDialogue = Object.freeze({
  id: 'maths-developer-dialogue',
  stop: 'playroom',
  stopNumber: 7,
  alternateStop: 'west-study',
  alternateStopNumber: 8,
  stopNote: 'TOUR_BRIEF section 7 keeps #7 Playroom and #8 West Study open. The existing maths exhibit is at #7 today.',
  title: 'How the town becomes the runner',
  level: 'B1',
  cast: {developer: 'Karim', tourist: 'Ahmad'},
  castNote: 'Karim is a generic game developer character and Ahmad is the tourist, per TOUR_BRIEF section 5b. No photos or likeness.',
  objects: Object.freeze([
    Object.freeze({real: 'The wooden cart', game: 'The player ride', how: 'Measured length and wheel spacing become the collision shape and the turning radius.'}),
    Object.freeze({real: 'The marigold beds', game: 'The path marker', how: 'The flower line becomes the visible route the player follows.'}),
    Object.freeze({real: 'The paper banners', game: 'The domain gates', how: 'Each banner marks a start or end value on the x-axis, so the player sees each domain.'}),
  ]),
  functions: Object.freeze(functions),
  turns: Object.freeze([
    Object.freeze({
      id: 1,
      role: 'developer',
      speaker: 'Karim',
      en: 'Welcome to the desk. The runner you are about to play starts with ordinary things from the town.',
    }),
    Object.freeze({
      id: 2,
      role: 'tourist',
      speaker: 'Ahmad',
      en: 'Which ordinary things do you mean?',
    }),
    Object.freeze({
      id: 3,
      role: 'developer',
      speaker: 'Karim',
      en: 'The wooden cart, the marigold beds and the paper banners. We measure each one, then give it a position, a speed and a collision shape.',
    }),
    Object.freeze({
      id: 4,
      role: 'tourist',
      speaker: 'Ahmad',
      en: 'So the cart is not just decoration?',
    }),
    Object.freeze({
      id: 5,
      role: 'developer',
      speaker: 'Karim',
      en: 'Right. The cart becomes your ride, the marigolds become the path marker, and the banners become the gates that show each domain.',
    }),
    Object.freeze({
      id: 6,
      role: 'tourist',
      speaker: 'Ahmad',
      en: 'And the road itself?',
    }),
    Object.freeze({
      id: 7,
      role: 'developer',
      speaker: 'Karim',
      en: 'The road is the graph. Six connected functions carry the cart from (0, 0) to (24, 2): three straight lines and three parabolas.',
    }),
    Object.freeze({
      id: 8,
      role: 'tourist',
      speaker: 'Ahmad',
      en: 'What do the equations tell the player?',
    }),
    Object.freeze({
      id: 9,
      role: 'developer',
      speaker: 'Karim',
      en: 'Each line gives a slope. Each parabola opens downward with a = −0.5, so we can predict the jump. At every join, the two neighbouring formulas give the same height: 2, 2, 1, 1 and 2.',
    }),
    Object.freeze({
      id: 10,
      role: 'developer',
      speaker: 'Karim',
      en: 'Reach the finish and Continue unlocks. If the run gets hard, watch the solution run once. The tour never dead-ends.',
    }),
    Object.freeze({
      id: 11,
      role: 'tourist',
      speaker: 'Ahmad',
      en: 'Then I will play the runner now.',
    }),
  ]),
});
