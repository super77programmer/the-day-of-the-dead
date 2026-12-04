/**
 * ICT CD-cover captions for tour stop #7 "Upstairs, together".
 *
 * Exactly ten captions for the front/back cover viewer. Every value is reused
 * from src/academics/data.mjs `cdSpec`; this file only writes the caption copy.
 * No Arabic. The ICT presenter is unassigned in TOUR_BRIEF section 5b, so these
 * are captions only, not spoken lines.
 *
 * Data only: nothing imports this yet.
 */

import {cdSpec} from '../data.mjs';

export const ictCoverCaptions = Object.freeze({
  id: 'ict-cover-captions',
  stop: 'playroom',
  stopNumber: 7,
  title: 'The CD cover: ten things to find',
  captionCount: 10,
  presenter: 'UNASSIGNED',
  presenterNote: 'TOUR_BRIEF section 5b lists the ICT presenter as unassigned. These captions do not name a speaker.',
  items: Object.freeze([
    Object.freeze({
      id: 1,
      label: 'Front dimensions',
      caption: `Front insert: ${cdSpec.front.mm.join(' × ')} mm, ${cdSpec.front.px.join(' × ')} px at ${cdSpec.ppi} ppi.`,
      source: 'cdSpec.front, cdSpec.ppi',
    }),
    Object.freeze({
      id: 2,
      label: 'Back dimensions',
      caption: `Back inlay: ${cdSpec.back.mm.join(' × ')} mm, ${cdSpec.back.px.join(' × ')} px at ${cdSpec.ppi} ppi, with spine space.`,
      source: 'cdSpec.back, cdSpec.ppi',
    }),
    Object.freeze({
      id: 3,
      label: 'Colour wheel',
      caption: `Palette: ${cdSpec.colours.map(([hex, name]) => `${name} ${hex}`).join(', ')}. Navy and marigold are the main complementary pair, with pink and jade as accents.`,
      source: 'cdSpec.colours',
    }),
    Object.freeze({
      id: 4,
      label: 'Three pictures',
      caption: 'Three pictures on separate layers: the night-sky marigold bridge painting, the sugar-skull emblem, and the ofrenda photograph.',
      source: 'cdSpec.elements (Combined images), print art layers',
    }),
    Object.freeze({
      id: 5,
      label: 'Title',
      caption: `Title: “${cdSpec.title}”. Tagline: “${cdSpec.tagline}”.`,
      source: 'cdSpec.title, cdSpec.tagline',
    }),
    Object.freeze({
      id: 6,
      label: 'Summary',
      caption: cdSpec.summary,
      source: 'cdSpec.summary',
    }),
    Object.freeze({
      id: 7,
      label: 'Sponsors',
      caption: cdSpec.sponsors,
      source: 'cdSpec.sponsors',
    }),
    Object.freeze({
      id: 8,
      label: 'Barcode',
      caption: `Classroom barcode: ${cdSpec.barcode}. It is a sample, not a registered retail code.`,
      source: 'cdSpec.barcode',
    }),
    Object.freeze({
      id: 9,
      label: 'Logo',
      caption: 'Logo: a marigold “PR” monogram, repeated on the front, back and spine.',
      source: 'cdSpec.elements (Logo)',
    }),
    Object.freeze({
      id: 10,
      label: 'Copyright',
      caption: cdSpec.copyright,
      source: 'cdSpec.copyright',
    }),
  ]),
});
