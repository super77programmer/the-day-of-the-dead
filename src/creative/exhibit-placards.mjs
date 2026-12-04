/**
 * Short trilingual placards (English, French, German) for the learning exhibits in
 * src/world-learning-data.mjs. A placard is the first thing a visitor reads at an
 * exhibit, before opening its pages:
 *  - title  the exhibit name
 *  - hook   one or two sentences: what you will do or discover here
 *  - bridge one sentence linking the school subject back to Día de Muertos
 *
 * Ids and stops match `exhibits` in world-learning-data.mjs. This module is data only
 * and does not change any exhibit page; student names and credits stay where they are.
 */

export const exhibitPlacards = Object.freeze([
  {
    id: 'story', stop: 'home',
    title: {en: 'The story room', fr: 'La salle du récit', de: 'Der Erzählraum'},
    hook: {
      en: 'Lucía, fifteen, cannot choose a photograph for the empty frame. Turn the pages and walk her journey.',
      fr: 'Lucía, quinze ans, n’arrive pas à choisir une photo pour le cadre vide. Tournez les pages et suivez son voyage.',
      de: 'Lucía, fünfzehn, kann kein Foto für den leeren Rahmen auswählen. Blättern Sie um und folgen Sie ihrer Reise.',
    },
    bridge: {
      en: 'Theme: remembering is something you do, not something you keep in a frame.',
      fr: 'Thème : se souvenir est quelque chose que l’on fait, pas quelque chose que l’on garde dans un cadre.',
      de: 'Thema: Erinnern ist etwas, das man tut, nicht etwas, das man in einem Rahmen aufbewahrt.',
    },
  },
  {
    id: 'math', stop: 'playroom',
    title: {en: 'Quadratic maths', fr: 'Les maths quadratiques', de: 'Quadratische Mathematik'},
    hook: {
      en: 'Six pieces, three lines and three parabolas, join without a gap from (0, 0) to (24, 2).',
      fr: 'Six morceaux, trois droites et trois paraboles, se raccordent sans trou de (0, 0) à (24, 2).',
      de: 'Sechs Teile, drei Geraden und drei Parabeln, verbinden sich lückenlos von (0, 0) bis (24, 2).',
    },
    bridge: {
      en: 'A marigold arch is a parabola too: y = −0.25(x − 6)² + 9 peaks at 9 m.',
      fr: 'Une arche de fleurs est aussi une parabole : y = −0.25(x − 6)² + 9 culmine à 9 m.',
      de: 'Auch ein Blumenbogen ist eine Parabel: y = −0.25(x − 6)² + 9 erreicht 9 m Höhe.',
    },
  },
  {
    id: 'culture', stop: 'threshold',
    title: {en: 'Welcome brochure', fr: 'La brochure d’accueil', de: 'Die Willkommensbroschüre'},
    hook: {
      en: 'Mexican Indigenous traditions and Catholic observances have met over centuries; every region celebrates in its own way.',
      fr: 'Traditions autochtones mexicaines et fêtes catholiques se rencontrent depuis des siècles ; chaque région célèbre à sa manière.',
      de: 'Mexikanische indigene Traditionen und katholische Feiertage begegnen sich seit Jahrhunderten; jede Region feiert auf ihre Weise.',
    },
    bridge: {
      en: 'UNESCO inscribed the Indigenous festivity dedicated to the dead in 2008.',
      fr: 'L’UNESCO a inscrit la fête autochtone dédiée aux morts en 2008.',
      de: 'Die UNESCO hat das indigene Fest für die Toten 2008 eingetragen.',
    },
  },
  {
    id: 'chemistry', stop: 'workshop',
    title: {en: 'Flowers & chemistry', fr: 'Fleurs et chimie', de: 'Blumen und Chemie'},
    hook: {
      en: 'A flower’s meaning and a flower’s chemistry are different questions. Look at both.',
      fr: 'Le sens d’une fleur et sa chimie sont deux questions différentes. Explorez les deux.',
      de: 'Die Bedeutung einer Blume und ihre Chemie sind zwei verschiedene Fragen. Betrachten Sie beide.',
    },
    bridge: {
      en: 'The orange of cempasúchil comes largely from carotenoid pigments such as lutein.',
      fr: 'L’orange du cempasúchil vient surtout de pigments caroténoïdes comme la lutéine.',
      de: 'Das Orange der Cempasúchil stammt vor allem von Carotinoiden wie Lutein.',
    },
  },
  {
    id: 'rhetoric', stop: 'kitchen',
    title: {en: 'The speaking table', fr: 'La table qui parle', de: 'Der sprechende Tisch'},
    hook: {
      en: 'Persuade with care: a rhetorical question, honest evidence, and respect for grief.',
      fr: 'Persuader avec soin : une question rhétorique, des preuves honnêtes et du respect pour le deuil.',
      de: 'Mit Sorgfalt überzeugen: eine rhetorische Frage, ehrliche Belege und Respekt vor der Trauer.',
    },
    bridge: {
      en: 'Calaveras literarias are persuasion with a grin: funny verses that tease the powerful.',
      fr: 'Les calaveras literarias persuadent en souriant : des vers drôles qui taquinent les puissants.',
      de: 'Calaveras literarias überzeugen mit einem Grinsen: lustige Verse, die Mächtige necken.',
    },
  },
  {
    id: 'design', stop: 'playroom',
    title: {en: 'ICT design studio', fr: 'Studio de design numérique', de: 'Digitales Designstudio'},
    hook: {
      en: 'Layers, masks and colour: build a CD cover in GIMP, a free and open-source editor.',
      fr: 'Calques, masques et couleurs : créez une pochette de CD avec GIMP, un logiciel libre et gratuit.',
      de: 'Ebenen, Masken und Farbe: Gestalten Sie ein CD-Cover mit GIMP, einem freien, kostenlosen Programm.',
    },
    bridge: {
      en: 'Papel picado is design too: positive and negative space cut from one sheet.',
      fr: 'Le papel picado est aussi du design : pleins et vides découpés dans une seule feuille.',
      de: 'Auch Papel picado ist Design: positive und negative Flächen aus einem einzigen Blatt geschnitten.',
    },
  },
  {
    id: 'anatomy', stop: 'graves',
    title: {en: 'The movement pavilion', fr: 'Le pavillon du mouvement', de: 'Der Bewegungspavillon'},
    hook: {
      en: 'An adult has 206 bones. Muscles pull, tendons transmit, and the elbow works like a hinge.',
      fr: 'Un adulte a 206 os. Les muscles tirent, les tendons transmettent, et le coude fonctionne comme une charnière.',
      de: 'Ein Erwachsener hat 206 Knochen. Muskeln ziehen, Sehnen übertragen, und der Ellbogen arbeitet wie ein Scharnier.',
    },
    bridge: {
      en: 'Calaveras smile because the celebration laughs with death, not at the people who died.',
      fr: 'Les calaveras sourient : la fête rit avec la mort, pas des personnes disparues.',
      de: 'Calaveras lächeln, weil das Fest mit dem Tod lacht, nicht über die Verstorbenen.',
    },
  },
  {
    id: 'production', stop: 'celebration',
    title: {en: 'The film courtyard', fr: 'La cour du film', de: 'Der Filmhof'},
    hook: {
      en: 'Plan a 3–5 minute group video: hook, explain, persuade, and answer a counterclaim.',
      fr: 'Préparez une vidéo de groupe de 3 à 5 minutes : accroche, explication, persuasion et réponse à une objection.',
      de: 'Planen Sie ein Gruppenvideo von 3 bis 5 Minuten: Einstieg, Erklärung, Überzeugung und Antwort auf einen Einwand.',
    },
    bridge: {
      en: 'Your French and German lines carry the story to new listeners, which is how traditions travel.',
      fr: 'Vos phrases en français et en allemand portent l’histoire vers de nouveaux publics : c’est ainsi que voyagent les traditions.',
      de: 'Ihre französischen und deutschen Sätze tragen die Geschichte zu neuen Zuhörern; so reisen Traditionen.',
    },
  },
  {
    id: 'reflection', stop: 'garden',
    title: {en: 'The reflection garden', fr: 'Le jardin de la réflexion', de: 'Der Garten des Nachdenkens'},
    hook: {
      en: 'Listen before you photograph. Ask, and follow local guidance.',
      fr: 'Écoutez avant de photographier. Demandez, et suivez les consignes locales.',
      de: 'Erst zuhören, dann fotografieren. Fragen Sie und folgen Sie den örtlichen Hinweisen.',
    },
    bridge: {
      en: 'Our rising lantern is an artistic image, not a traditional ritual. What did you learn that you will tell someone?',
      fr: 'Notre lanterne qui s’envole est une image artistique, pas un rite traditionnel. Qu’allez-vous raconter à quelqu’un ?',
      de: 'Unsere aufsteigende Laterne ist ein künstlerisches Bild, kein traditioneller Brauch. Was werden Sie jemandem erzählen?',
    },
  },
]);

export function placardFor(id, lang = 'en') {
  const placard = exhibitPlacards.find((p) => p.id === id);
  if (!placard) return undefined;
  const pick = (field) => field[lang] ?? field.en;
  return {id: placard.id, stop: placard.stop, title: pick(placard.title), hook: pick(placard.hook), bridge: pick(placard.bridge)};
}
