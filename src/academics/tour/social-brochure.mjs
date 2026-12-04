/**
 * Social Studies brochure copy for tour stop #2 "Calle de las Flores".
 *
 * A two-page readable prop: page 1 is the timeline, page 2 is the
 * cause-and-effect diagram. Every fact is reused from src/academics/data.mjs;
 * this file only shapes it for the in-world brochure. No Arabic.
 *
 * Presenter: Mokhless (tour guide), visitor: Ahmad (tourist), per section 5b.
 * Data only: nothing imports this yet.
 */

import {timeline, causeEffect, brochurePanels} from '../data.mjs';

const freezeRows = rows => Object.freeze(rows.map(row => Object.freeze([...row])));

export const socialBrochure = Object.freeze({
  id: 'social-brochure',
  stop: 'street',
  stopNumber: 2,
  title: brochurePanels.title,
  subtitle: brochurePanels.subtitle,
  invite: brochurePanels.invite,
  presenter: 'Mokhless',
  visitor: 'Ahmad',
  castNote: 'Mokhless presents the brochure at #2 and Ahmad is the tourist, per TOUR_BRIEF section 5b. Sara can cover if Ahmad prefers. No likeness or surname.',
  handoff: Object.freeze({
    speaker: 'Mokhless',
    en: 'Follow the marigold path. This brochure has two pages: a timeline and a cause-and-effect diagram.',
    es: 'Sigue el camino de cempasúchil. Este folleto tiene dos páginas: una línea de tiempo y un diagrama de causa y efecto.',
  }),
  respect: Object.freeze([...brochurePanels.respect]),
  pages: Object.freeze([
    Object.freeze({
      id: 'timeline',
      number: 1,
      title: 'A timeline to 2021',
      kicker: 'Across the border',
      summary: 'Eleven dated moments show how remembrance moved from family and community practice into public life in the United States and beyond.',
      entries: Object.freeze(timeline.map(row => Object.freeze({...row}))),
    }),
    Object.freeze({
      id: 'cause-effect',
      number: 2,
      title: 'How cultures blended',
      kicker: 'Cause and effect',
      summary: 'Read left to right: causes brought the tradition into public life, three strands mixed, and the effects changed how communities remember.',
      causes: freezeRows(causeEffect.causes),
      blend: freezeRows(causeEffect.blend),
      effects: freezeRows(causeEffect.effects),
    }),
  ]),
});
