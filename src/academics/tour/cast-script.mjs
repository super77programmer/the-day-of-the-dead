/**
 * Cast-based captions for the 24-stop Academic Tour (TOUR_BRIEF rev 3, section 5b).
 *
 * Every line is short enough to read inside the 12 s manual-stop window
 * (CAPTION_MAX_CHARS). EN is always present; FR is required at #11 and DE at #14.
 * Cast names only, no surnames, no likeness. ICT stop (#7 case) has NO cast member.
 * Data only: nothing imports this yet. No Arabic.
 */

export const CAPTION_MAX_CHARS = 150;
export const CAPTION_SECONDS = 12;

export const cast = Object.freeze({
  Ahmad: 'the tourist (player)',
  Mokhless: 'tour guide, Social Studies brochure',
  Sara: 'reporter, French and German',
  Maya: 'decor, ofrendas and altars',
  Omar: 'biology and chemistry expert',
  Malek: 'guide of the world of the dead',
  Karim: 'maths game developer',
});

const line = (speaker, en, extra = {}) => Object.freeze({speaker, en, ...extra});

export const castScenes = Object.freeze([
  Object.freeze({
    id: 'brochure', stop: 'street', stopNumber: 2, subject: 'Social Studies', presenter: 'Mokhless',
    lines: Object.freeze([
      line('Mokhless', 'Welcome! I am Mokhless, your guide. The festival starts tonight, and you are invited.'),
      line('Ahmad', 'Thank you! What is the festival about?'),
      line('Mokhless', 'Take this brochure. Page one is a timeline of the Day of the Dead.'),
      line('Mokhless', 'Page two shows cause and effect: old beliefs meet new ones, and the tradition changes.'),
      line('Ahmad', 'So the past explains what I will see tonight.'),
      line('Mokhless', 'Exactly. Keep it with you, and follow the marigolds.'),
    ]),
    pages: Object.freeze([
      Object.freeze({id: 'timeline', number: 1, caption: 'Page 1: Timeline. Dated moments from early traditions to today.'}),
      Object.freeze({id: 'cause-effect', number: 2, caption: 'Page 2: Cause and effect. Causes, the blend, and the effects on the celebration.'}),
    ]),
    source: 'src/academics/tour/social-brochure.mjs',
  }),
  Object.freeze({
    id: 'ofrenda', stop: 'family', stopNumber: 6, subject: 'Social Studies (setting)', presenter: 'Maya',
    lines: Object.freeze([
      line('Maya', 'I am Maya. I built this ofrenda with the family.'),
      line('Maya', 'Photos honour the people we remember. Candles light their way home.'),
      line('Maya', 'Marigolds guide them with colour and scent. Water and bread welcome them after the journey.'),
      line('Ahmad', 'Every object has a reason.'),
    ]),
  }),
  Object.freeze({
    id: 'maths-developer', stop: 'playroom', stopNumber: 7, alternateStopNumber: 8, subject: 'Maths', presenter: 'Karim',
    lines: Object.freeze([
      line('Karim', 'Hi, I am Karim. I make games. This runner was built from things in this town.'),
      line('Karim', 'The cart became the player. The marigolds became the path. The banners mark each domain.'),
      line('Ahmad', 'Where is the maths?'),
      line('Karim', 'The path is six functions: three straight lines and three parabolas.'),
      line('Karim', 'Each line is y = mx + c. Each parabola opens down, so its value of a is negative.'),
      line('Karim', 'Each function only runs on its domain, and the pieces join where the path turns.'),
      line('Karim', 'Reach the finish to continue. Stuck? You can watch the solution run.'),
    ]),
    source: 'src/academics/tour/maths-developer.mjs',
  }),
  Object.freeze({
    id: 'ict-case', stop: 'playroom', stopNumber: 7, subject: 'ICT', presenter: null,
    lines: Object.freeze([
      line(null, 'The kids invite you to play. A game case sits on the shelf.'),
      line(null, 'Open the case to see the front and back cover.'),
      line(null, 'Look for: size, colour wheel, three pictures, title, summary, sponsors, barcode, logo, copyright.'),
    ]),
    source: 'src/academics/tour/ict-captions.mjs',
  }),
  Object.freeze({
    id: 'french-interview', stop: 'plazuela', stopNumber: 11, subject: 'French', presenter: 'Sara', languages: Object.freeze(['fr', 'en']),
    lines: Object.freeze([
      line('Sara', 'Hello! I am Sara, a reporter. Where are you from?', {fr: 'Bonjour ! Je suis Sara, journaliste. D’où venez-vous ?'}),
      line('Ahmad', 'Hello! I come from Egypt. It is my first visit to Mexico.', {fr: 'Bonjour ! Je viens d’Égypte. C’est ma première visite au Mexique.'}),
      line('Sara', 'Why did you come to Mexico?', {fr: 'Pourquoi êtes-vous venu au Mexique ?'}),
      line('Ahmad', 'I came to discover the Day of the Dead with my class.', {fr: 'Je suis venu découvrir le Jour des Morts avec ma classe.'}),
      line('Sara', 'What do you think of the celebration?', {fr: 'Que pensez-vous de la fête ?'}),
      line('Ahmad', 'It is magnificent! The altars are colourful and the families are very welcoming.', {fr: 'C’est magnifique ! Les autels sont colorés et les familles sont très accueillantes.'}),
      line('Sara', 'What surprised you the most?', {fr: 'Qu’est-ce qui vous a le plus surpris ?'}),
      line('Ahmad', 'The joy. People remember the dead with music, not with sadness.', {fr: 'La joie. Les gens se souviennent des morts avec de la musique, pas avec tristesse.'}),
      line('Sara', 'Thank you very much. Enjoy your trip!', {fr: 'Merci beaucoup. Bon voyage !'}),
      line('Ahmad', 'Thank you, goodbye!', {fr: 'Merci, au revoir !'}),
    ]),
    replyChoice: Object.freeze({
      after: 5,
      options: Object.freeze([
        Object.freeze({fr: 'C’est magnifique ! Les autels sont colorés et les familles sont très accueillantes.', en: 'It is magnificent! The altars are colourful and the families are very welcoming.'}),
        Object.freeze({fr: 'J’adore la musique et les fleurs orange partout.', en: 'I love the music and the orange flowers everywhere.'}),
      ]),
    }),
    source: 'src/academics/tour/french-interview.mjs (longer 10-turn version with 3 choices per answer)',
  }),
  Object.freeze({
    id: 'german-line', stop: 'market', stopNumber: 14, subject: 'German', presenter: 'Sara', languages: Object.freeze(['de', 'en']),
    lines: Object.freeze([
      line('Sara', 'Good evening! Would you like a lantern?', {de: 'Guten Abend! Möchtest du eine Laterne?'}),
      line('Ahmad', 'Yes, please! How much is it?', {de: 'Ja, bitte! Wie viel kostet sie?'}),
      line('Sara', 'Fifty pesos. Have a lovely festival!', {de: 'Fünfzig Pesos. Schönes Fest!'}),
    ]),
    source: 'src/academics/tour/german-stall.mjs (longer 9-turn version); comic at #17 from src/academics/data.mjs',
  }),
  Object.freeze({
    id: 'home-decorated', stop: 'preparation', stopNumber: 18, subject: 'Social Studies (setting)', presenter: 'Maya',
    lines: Object.freeze([
      line('Maya', 'Here the family is still decorating. Want to help?'),
      line('Maya', 'Papel picado hangs above the door. Its holes let the wind, and the spirits, pass through.'),
      line('Ahmad', 'Where does the sugar skull go?'),
      line('Maya', 'On the altar, with the name of the person written on its forehead.'),
    ]),
  }),
  Object.freeze({
    id: 'skeleton', stop: 'cemetery', stopNumber: 20, subject: 'Science (Biology/Chemistry)', presenter: 'Omar',
    lines: Object.freeze([
      line('Omar', 'I am Omar. Calaveras are everywhere tonight, so let us look at a real skeleton.'),
      line('Omar', 'Press the skeleton to open it. Select any bone to see its name and job.'),
      line('Omar', 'The skull protects the brain. The ribs guard the heart and lungs. The femur is the longest bone.'),
    ]),
    tabs: Object.freeze([
      Object.freeze({id: 'bones', lines: Object.freeze([
        line('Omar', 'Bones support the body, protect organs, help us move, store minerals and make blood cells.'),
      ])}),
      Object.freeze({id: 'joints', lines: Object.freeze([
        line('Omar', 'Hinge joint, like the elbow and knee: it bends one way, like a door.'),
        line('Omar', 'Ball-and-socket joint, like the shoulder and hip: it moves in every direction and rotates.'),
        line('Omar', 'Pivot joint, at the top of the neck: one bone turns around another. Shake your head "no".'),
      ])}),
      Object.freeze({id: 'collagen', lines: Object.freeze([
        line('Omar', 'Collagen is a protein. Its fibres make bone a little flexible, so it does not shatter.'),
      ])}),
      Object.freeze({id: 'composition', lines: Object.freeze([
        line('Omar', 'About two thirds of bone is calcium phosphate, called hydroxyapatite. It makes bone hard.'),
        line('Omar', 'Soft tissue decays fast, but bone mineral lasts. That is why the skeleton became the symbol.'),
      ])}),
      Object.freeze({id: 'newborn-adult', lines: Object.freeze([
        line('Omar', 'A newborn has about 270 to 300 bones. Many fuse as we grow.'),
        line('Omar', 'An adult has 206 bones.'),
      ])}),
      Object.freeze({id: 'embalming', lines: Object.freeze([
        line('Omar', 'Embalming is a professional science that slows decay for a time. It is not part of the tradition.'),
        line('Omar', 'Step 1, assessment: trained professionals plan the right care.'),
        line('Omar', 'Step 2, preparation: they prepare the space and protect people from hazards.'),
        line('Omar', 'Step 3, preservation: a regulated treatment slows decomposition for a time.'),
        line('Omar', 'Step 4, final care: they check the result and arrange respectful care.'),
        line('Omar', 'Materials: preservatives such as formaldehyde, which is hazardous, plus antimicrobial agents.'),
        line('Omar', 'Moisture-regulating agents control water in tissue. Preservatives cross-link proteins.'),
      ])}),
    ]),
    source: 'src/academics/tour/skeleton-cards.mjs, src/academics/tour/embalming.mjs',
  }),
  Object.freeze({
    id: 'dead-world-tomb', stop: 'tomb', stopNumber: 21, subject: 'Science / English video', presenter: 'Malek',
    lines: Object.freeze([
      line('Malek', 'I am Malek, your guide in the world of the dead. Step inside the tomb.'),
      line('Malek', 'We remember the guitarist here. While someone remembers you, your story goes on.'),
    ]),
    videoSegment: true,
  }),
  Object.freeze({
    id: 'dead-world-altars', stop: 'tombs', stopNumber: 22, subject: 'Science / Social Studies', presenter: 'Malek',
    lines: Object.freeze([
      line('Malek', 'These side altars are Maya’s work. Look at the steps panel beside them.'),
      line('Maya', 'Each altar has candles, marigolds, food and a photo. Every family makes its own.'),
      line('Malek', 'Bones last, and so do memories. Both are why we come back each year.'),
    ]),
    videoSegment: true,
  }),
  Object.freeze({
    id: 'dead-world-memories', stop: 'graves', stopNumber: 23, subject: 'English video', presenter: 'Malek',
    lines: Object.freeze([
      line('Malek', 'Among the memories, every candle is a name someone still says.'),
      line('Malek', 'One last walk to the final light. Thank you for travelling with us.'),
    ]),
    videoSegment: true,
  }),
]);

export const stopCast = Object.freeze([
  'threshold', 'street', 'home', 'music-salon', 'hearth-parlor', 'family', 'playroom', 'west-study',
  'overlook', 'celebration', 'plazuela', 'plaza', 'crossing', 'market', 'artisan-courtyard', 'workshop',
  'kitchen', 'preparation', 'avenue', 'cemetery', 'tomb', 'tombs', 'graves', 'garden',
].map((stop, i) => Object.freeze({
  stop,
  stopNumber: i + 1,
  scenes: Object.freeze(castScenes.filter(s => s.stop === stop).map(s => s.id)),
})));

export function allCastLines() {
  const out = [];
  for (const scene of castScenes) {
    for (const l of scene.lines) out.push({scene, line: l});
    for (const tab of scene.tabs ?? []) for (const l of tab.lines) out.push({scene, line: l});
  }
  return out;
}
