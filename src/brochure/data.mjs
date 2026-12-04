/**
 * Social Studies brochure stop (tour stop 2, "Calle de las Flores"). Mokhless presents it.
 *
 * Every fact and sentence here is copied from the repo's existing verified content:
 *   - brochurePanels, timeline, causeEffect, traditions  -> src/academics/data.mjs (arena-api/coord)
 *   - the narration script and speaker slot                -> src/academics/guide-data.mjs (arena-api/coord)
 *   - source labels and URLs                               -> src/academics/data.mjs (arena-api/coord)
 * Nothing new is invented. Gaps are listed in reports/arena-agent/brochure.md.
 *
 * Text is English only (no Arabic). Cast names are first names only, as character names.
 */

export const STOP = Object.freeze({
  number: 2,
  name: 'Calle de las Flores',
  presenter: 'Mokhless',
  subject: 'Social Studies',
});

/** Narration spoken by the presenter. `seconds` is the estimate from guide-data.mjs (27 s). */
export const NARRATION = Object.freeze({
  speaker: 'Mokhless',
  seconds: 27,
  text: 'Our brochure gives visitors a way into the real tradition behind the story. In the United States, families had kept observances for generations before California community arts groups began public events in 1972. The timeline goes through 2021, and our diagram shows how migration, community art and media helped shape local celebrations.',
});

/** Three panels, left to right on the tri-fold. Panel ids are stable keys for the 3D layout. */
export const PANELS = Object.freeze([
  Object.freeze({
    id: 'cover',
    heading: 'Día de Muertos',
    subheading: 'Paths of Remembrance · You are warmly invited',
    body: [
      'Follow the marigold path. Share a story. Celebrate the people we carry in our hearts.',
      'Una invitación a recordar · An invitation to remember.',
      'Día de Muertos is a Mexican celebration held on 1 and 2 November. Families welcome back the people they have lost with food, music, flowers and stories. It is joyful, not frightening, and it is not Halloween.',
    ],
    list: {
      heading: 'Be a good guest',
      items: [
        'Ask before you photograph people, graves or private altars.',
        'Leave offerings untouched.',
        'Listen to the families who keep these traditions.',
        'Remember that customs vary between regions and households.',
      ],
    },
    ticket: {
      event: 'Celebration · December 8th & 9th',
      place: 'Class 10E Group 2 · Visit online anytime',
      admit: 'Bring one memory. Leave with a story.',
    },
  }),
  Object.freeze({
    id: 'timeline',
    heading: 'Timeline to 2021',
    subheading: 'United States',
    // Full sentences for each entry are in TIMELINE below; the panel shows year and title.
  }),
  Object.freeze({
    id: 'causes',
    heading: 'How cultures connect',
    subheading: 'Causes → Traditions meet → Effects',
  }),
]);

/** Timeline entries, copied verbatim from src/academics/data.mjs `timeline`. */
export const TIMELINE = Object.freeze([
  { year: 'Before 1519', place: 'Mesoamerica', title: 'Indigenous roots', text: 'Nahua (Aztec), Maya, Purépecha and other peoples honour the dead with offerings of food, flowers and incense. Death is seen as part of a cycle, not an ending.', source: 'unesco' },
  { year: '1500s–1700s', place: 'New Spain', title: 'Two calendars meet', text: 'Spanish priests bring the Catholic feasts of All Saints (1 November) and All Souls (2 November). Indigenous remembrance moves onto these dates and the two traditions blend.', source: 'unesco' },
  { year: '1848', place: 'US Southwest', title: 'A border moves', text: 'After the Treaty of Guadalupe Hidalgo, lands including California, New Mexico and Arizona become part of the United States. Mexican families living there keep cleaning graves and praying on All Souls’ Day, mostly in private.', source: '' },
  { year: '1972', place: 'Los Angeles and San Francisco', title: 'Early public arts events', text: 'During the Chicano Movement, Self Help Graphics & Art in East Los Angeles and Galería de la Raza in San Francisco help bring remembrance into public community art. Altars, exhibitions and later processions expand their reach.', source: 'shg' },
  { year: '1975', place: 'Sacramento', title: 'The idea spreads', text: 'Community groups in Sacramento organise a first procession from a high school to St Mary’s Cemetery, following the Los Angeles and San Francisco examples.', source: 'sacramento' },
  { year: '1984', place: 'Austin, Texas', title: 'Viva la Vida begins', text: 'The newly founded Mexic-Arte Museum starts its Viva la Vida festival, which grows into the longest-running Día de los Muertos festival in Austin, with a parade and community altars.', source: 'mexicarte' },
  { year: 'About 2000', place: 'Los Angeles', title: 'A festival for tens of thousands', text: 'Hollywood Forever Cemetery begins its annual celebration, which grows into a major public festival. Schools, museums and libraries across the country start building community altars.', source: 'latimes' },
  { year: '2008', place: 'Worldwide', title: 'UNESCO recognition', text: 'UNESCO inscribes Mexico’s “Indigenous festivity dedicated to the dead” on the Representative List of the Intangible Cultural Heritage of Humanity (first proclaimed in 2003).', source: 'unesco' },
  { year: '2017', place: 'Cinemas everywhere', title: 'A film widens the audience', text: 'The animated film Coco introduces ofrendas, marigold paths and alebrijes to millions of viewers. Interest in the celebration grows quickly, together with a debate about commercialisation.', source: 'latimes' },
  { year: '2020', place: 'Online', title: 'Altars during a pandemic', text: 'COVID-19 closes public gatherings. Self Help Graphics, Mexic-Arte and other organisers move to virtual processions and drive-through altars, many of them honouring people lost to the virus.', source: 'mexicarte' },
  { year: '2021', place: 'El Paso and nationwide', title: 'A national symbol', text: 'On 30 September the US Postal Service issues its first Day of the Dead stamps, four sugar-skull designs by Luis Fitch, in El Paso, Texas. In-person festivals return, often with an online option kept from 2020.', source: 'usps' },
]);

/** Cause-and-effect diagram, copied from src/academics/data.mjs `causeEffect`. Each row is [title, text]. */
export const CAUSE_EFFECT = Object.freeze({
  causes: Object.freeze([
    ['Migration and family ties', 'Millions of families have relatives on both sides of the border and carry the custom with them.'],
    ['The Chicano Movement', 'In the 1960s and 70s Mexican Americans reclaim Indigenous and Mexican identity with pride.'],
    ['Community art spaces', 'Galleries, schools and museums offer public places to build altars and teach the meaning.'],
    ['Media and popular culture', 'Films, stamps and news coverage introduce the celebration to people with no Mexican roots.'],
  ]),
  blend: Object.freeze([
    ['Indigenous', 'Offerings, marigolds, copal incense, the idea that the dead return for a visit.'],
    ['Spanish Catholic', 'The dates 1–2 November, candles, crosses, prayers, bread.'],
    ['United States', 'Public parades, community altars for shared causes, face painting, bilingual events, festivals near Halloween.'],
  ]),
  effects: Object.freeze([
    ['A public celebration', 'In Mexico the centre is the home and the cemetery; in the US it is often a gallery, a street or a park.'],
    ['Altars with a message', 'Community ofrendas honour migrants, pandemic victims and local heroes as well as relatives.'],
    ['Shared across cultures', 'People of many backgrounds take part, which spreads understanding but also risks treating it as “Mexican Halloween”.'],
    ['Stronger identity', 'Young Mexican Americans learn family stories, Spanish words and crafts from older generations.'],
  ]),
});

/** Source labels and URLs for the entries used on this brochure (src/academics/data.mjs `sources`). */
export const SOURCES = Object.freeze({
  unesco: Object.freeze({ label: 'UNESCO, Indigenous festivity dedicated to the dead (inscribed 2008, proclaimed 2003)', url: 'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054' }),
  shg: Object.freeze({ label: 'Self Help Graphics & Art, Día de los Muertos history', url: 'https://www.selfhelpgraphics.com/dia-de-los-muertos' }),
  sacramento: Object.freeze({ label: 'ABC10 (2023), Sacramento’s first Día de los Muertos celebration, 1975', url: 'https://www.abc10.com/article/news/local/sacramento-dia-de-los-muertos-celebration/103-05c26475-97ba-4a1e-aa2d-6cd56eed137d' }),
  mexicarte: Object.freeze({ label: 'Mexic-Arte Museum, Viva la Vida festival', url: 'https://mexic-artemuseum.org/event/viva-la-vida/' }),
  latimes: Object.freeze({ label: 'Los Angeles Times (2026), Hollywood Forever Día de los Muertos', url: 'https://www.latimes.com/delos/story/2026-10-29/dia-de-muertos-hollywood-forever-why-los-angeles-celebrates' }),
  usps: Object.freeze({ label: 'USPS Postal Bulletin 22579 (2021), Day of the Dead stamps', url: 'https://about.usps.com/postal-bulletin/2021/pb22579/html/info_007.htm' }),
});

/** Whole-brochure view for the renderer and tests. */
export function brochureContent() {
  return { stop: STOP, narration: NARRATION, panels: PANELS, timeline: TIMELINE, causeEffect: CAUSE_EFFECT, sources: SOURCES };
}
