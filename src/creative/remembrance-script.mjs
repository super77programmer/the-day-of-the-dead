/**
 * Path of Remembrance: trilingual tour narration (English, French, German).
 *
 * One entry per guided stop, in route order:
 *  - the Living town (ids match `stops` in src/world/journey.mjs)
 *  - the imagined World of the Dead (ids match `afterlifeStops` in src/world/afterlife-layout.mjs)
 *
 * Each entry has:
 *  - title     short place name
 *  - caption   one line shown while the tour holds at the stop (fits the stop dwell, see narration-pacing.mjs)
 *  - narration the longer text a presenter or the story drawer reads (fits the 25 s story window)
 *  - lookFor   a wonder prompt: one thing to find or think about at this stop
 *  - storyBeat index into storyParts (src/story-pages.mjs), so the tour retells
 *              “The Lantern on the Marigold Bridge” as the visitor walks it; null when the stop has no beat
 *  - sources   references for the factual claims in the narration
 *
 * Register: French uses “vous”, German uses “Sie” (museum register); quoted dialogue
 * between Lucía and her family keeps the familiar “tu” / “du”.
 *
 * This module is data only. Nothing in the app imports it yet; see
 * reports/creative-boy/INTEGRATION.md for suggested wiring points.
 */

const SRC = Object.freeze({
  unesco: 'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054',
  inahOfrendas: 'https://www.inah.gob.mx/foto-del-dia/ofrendas-para-los-muertos',
  inpiOfrenda: 'https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos',
  cultura: 'https://www.gob.mx/cultura/articulos/de-muertos-y-tragones?idiom=es',
  patzcuaro: 'https://difusion.inah.gob.mx/images/guias/patzcuaro.pdf',
  posada: 'José Guadalupe Posada, “La Calavera Garbancera” (c. 1912); Diego Rivera, “Sueño de una tarde dominical en la Alameda Central” (1947)',
  linares: 'Pedro Linares López (1906–1992), Mexico City cartonero, first alebrijes in the 1930s',
  parade: 'Mexico City Gran Desfile de Día de Muertos, first held 2016',
  story: 'Group short story “The Lantern on the Marigold Bridge” (src/story-pages.mjs)',
});

export const SOURCES = SRC;

export const ACTS = Object.freeze([
  {act: 1, title: {en: 'Arrival', fr: 'L’arrivée', de: 'Die Ankunft'}},
  {act: 2, title: {en: 'The open home', fr: 'La maison ouverte', de: 'Das offene Haus'}},
  {act: 3, title: {en: 'The neighbourhood', fr: 'Le quartier', de: 'Das Viertel'}},
  {act: 4, title: {en: 'The cemetery of light', fr: 'Le cimetière de lumière', de: 'Der Friedhof des Lichts'}},
  {act: 5, title: {en: 'The World of the Dead (imagined)', fr: 'Le monde des morts (imaginé)', de: 'Die Welt der Toten (erfunden)'}},
]);

const living = [
  {
    id: 'threshold', act: 1, storyBeat: 0, sources: [SRC.unesco],
    title: {en: 'The threshold', fr: 'Le seuil', de: 'Die Schwelle'},
    caption: {en: 'Follow the marigolds into town.', fr: 'Suivez les fleurs jusqu’en ville.', de: 'Den Blumen nach, in die Stadt.'},
    narration: {
      en: 'Welcome to an imagined Mexican town on the night of Día de Muertos. Families are preparing to welcome back the people they love with light, flowers and food. Somewhere ahead, fifteen-year-old Lucía is trying to choose a single photograph. Walk the town with her.',
      fr: 'Bienvenue dans une ville mexicaine imaginaire, le soir du Día de Muertos. Les familles se préparent à accueillir ceux qu’elles aiment avec de la lumière, des fleurs et des plats. Plus loin, Lucía, quinze ans, cherche une seule photographie. Parcourez la ville avec elle.',
      de: 'Willkommen in einer erdachten mexikanischen Stadt in der Nacht des Día de Muertos. Familien bereiten sich darauf vor, ihre geliebten Verstorbenen mit Licht, Blumen und Essen zu empfangen. Weiter vorn sucht die fünfzehnjährige Lucía ein einziges Foto aus. Gehen Sie mit ihr durch die Stadt.',
    },
    lookFor: {en: 'Find the first orange petal on the path.', fr: 'Trouvez le premier pétale orange sur le chemin.', de: 'Finden Sie das erste orangefarbene Blütenblatt am Weg.'},
  },
  {
    id: 'street', act: 1, storyBeat: 3, sources: [SRC.unesco, SRC.inpiOfrenda],
    title: {en: 'Calle de las Flores', fr: 'Calle de las Flores', de: 'Calle de las Flores'},
    caption: {en: 'On 1 and 2 November, love finds the way home.', fr: 'Les 1er et 2 novembre, on accueille les siens.', de: 'Am 1. und 2. November findet Liebe heim.'},
    narration: {
      en: 'Papel picado flutters overhead in pink, orange and violet, cut by hand from tissue paper. In many places 1 November remembers children and 2 November adults, though dates and customs vary. Neighbours carry armfuls of cempasúchil, the marigold whose Nahuatl name means “twenty flowers”.',
      fr: 'Le papel picado, découpé à la main dans du papier de soie, flotte en rose, orange et violet. Dans bien des régions, le 1er novembre est consacré aux enfants et le 2 aux adultes, mais les coutumes varient. Les voisins portent des brassées de cempasúchil, la rose d’Inde dont le nom nahuatl signifie « vingt fleurs ».',
      de: 'Über der Straße flattert Papel picado in Rosa, Orange und Violett, von Hand aus Seidenpapier geschnitten. Vielerorts gilt der 1. November verstorbenen Kindern und der 2. den Erwachsenen; die Bräuche unterscheiden sich. Nachbarn tragen Arme voll Cempasúchil, eine Studentenblume, deren Nahuatl-Name „zwanzig Blumen“ bedeutet.',
    },
    lookFor: {en: 'Spot a cut-paper pattern that lets the light through.', fr: 'Repérez un motif de papier découpé qui laisse passer la lumière.', de: 'Entdecken Sie ein Papiermuster, durch das Licht fällt.'},
  },
  {
    id: 'home', act: 2, storyBeat: 0, sources: [SRC.inahOfrendas, SRC.inpiOfrenda],
    title: {en: 'An open home', fr: 'Une maison ouverte', de: 'Ein offenes Haus'},
    caption: {en: 'Water, light, flowers and a portrait at the heart.', fr: 'Eau, lumière, fleurs et un portrait au cœur.', de: 'Wasser, Licht, Blumen und ein Porträt in der Mitte.'},
    narration: {
      en: 'This ofrenda is ready except for one thing: the frame in the middle is empty. On many offerings, water refreshes a traveller after a long journey, candles light the way, salt and copal incense purify, and a portrait shows who is being welcomed. Every family arranges its own.',
      fr: 'Cette ofrenda est prête, sauf une chose : le cadre du milieu est vide. Sur beaucoup d’offrandes, l’eau désaltère après un long voyage, les bougies éclairent le chemin, le sel et l’encens de copal purifient, et un portrait montre qui l’on accueille. Chaque famille compose la sienne.',
      de: 'Diese Ofrenda ist fertig, bis auf eines: Der Rahmen in der Mitte ist leer. Auf vielen Gabentischen erfrischt Wasser nach der langen Reise, Kerzen weisen den Weg, Salz und Copal-Weihrauch reinigen, und ein Porträt zeigt, wer willkommen ist. Jede Familie gestaltet ihren eigenen.',
    },
    lookFor: {en: 'Find the empty frame. What would you place there?', fr: 'Trouvez le cadre vide. Qu’y mettriez-vous ?', de: 'Finden Sie den leeren Rahmen. Was würden Sie hineinstellen?'},
  },
  {
    id: 'music-salon', act: 2, storyBeat: 2, sources: [SRC.unesco],
    title: {en: 'Villa music salon', fr: 'Le salon de musique', de: 'Der Musiksalon'},
    caption: {en: 'A guitar waits for the songs Abuela sang.', fr: 'Une guitare attend les chansons d’Abuela.', de: 'Eine Gitarre wartet auf Abuelas Lieder.'},
    narration: {
      en: 'Lucía’s grandmother sang while she kneaded dough. Music is one of the most personal ways to remember: a favourite song can bring back a voice more clearly than any photograph. At many vigils, families play or sing the music their loved ones enjoyed.',
      fr: 'La grand-mère de Lucía chantait en pétrissant la pâte. La musique est une façon très personnelle de se souvenir : une chanson préférée fait revenir une voix mieux qu’une photo. Lors de nombreuses veillées, les familles jouent ou chantent la musique que leurs proches aimaient.',
      de: 'Lucías Großmutter sang beim Teigkneten. Musik ist eine sehr persönliche Art, sich zu erinnern: Ein Lieblingslied bringt eine Stimme deutlicher zurück als jedes Foto. Bei vielen Totenwachen spielen oder singen Familien die Musik, die ihre Lieben mochten.',
    },
    lookFor: {en: 'Which instrument would you choose for someone you miss?', fr: 'Quel instrument choisiriez-vous pour quelqu’un qui vous manque ?', de: 'Welches Instrument würden Sie für einen vermissten Menschen wählen?'},
  },
  {
    id: 'hearth-parlor', act: 2, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'West hearth parlor', fr: 'Le salon de la cheminée', de: 'Das Kaminzimmer'},
    caption: {en: 'Warmth by the hearth, stories by the fire.', fr: 'La chaleur du foyer, des histoires au coin du feu.', de: 'Wärme am Kamin, Geschichten am Feuer.'},
    narration: {
      en: 'An adobe fireplace, a Saltillo rug and leather equipale chairs: the furniture of ordinary evenings. Día de Muertos is not only about altars. It lives in everyday rooms where people once sat together, and where their stories are still told.',
      fr: 'Une cheminée en adobe, un tapis de Saltillo et des fauteuils equipales en cuir : les meubles des soirées ordinaires. Le Día de Muertos ne se limite pas aux autels. Il vit dans les pièces du quotidien où l’on s’asseyait ensemble, et où l’on raconte encore leurs histoires.',
      de: 'Ein Lehmkamin, ein Saltillo-Teppich und Equipale-Sessel aus Leder: Möbel gewöhnlicher Abende. Der Día de Muertos besteht nicht nur aus Altären. Er lebt in Alltagsräumen, in denen Menschen einst beisammensaßen und ihre Geschichten noch heute erzählt werden.',
    },
    lookFor: {en: 'Which chair looks like someone’s favourite?', fr: 'Quel fauteuil semble être le préféré de quelqu’un ?', de: 'Welcher Sessel wirkt wie jemandes Lieblingsplatz?'},
  },
  {
    id: 'family', act: 2, storyBeat: 1, sources: [SRC.unesco, SRC.story],
    title: {en: 'At the family table', fr: 'À la table familiale', de: 'Am Familientisch'},
    caption: {en: 'Stories keep us close.', fr: 'Les histoires nous rapprochent.', de: 'Geschichten halten uns nah.'},
    narration: {
      en: '“You choose her photograph,” Mamá told Lucía. “You knew your abuela best.” Around this table, relatives remember out loud: a joke, a recipe, a small mistake. Remembering together is at the heart of the celebration, more than any single object.',
      fr: '« Choisis sa photo, avait dit Mamá à Lucía. Tu connaissais ta grand-mère mieux que personne. » Autour de cette table, la famille se souvient à voix haute : une blague, une recette, une petite maladresse. Se souvenir ensemble compte plus que n’importe quel objet.',
      de: '„Such du ihr Foto aus“, hatte Mamá zu Lucía gesagt. „Du kanntest deine Abuela am besten.“ An diesem Tisch erinnern sich Verwandte laut: an einen Witz, ein Rezept, ein kleines Missgeschick. Gemeinsames Erinnern zählt mehr als jeder einzelne Gegenstand.',
    },
    lookFor: {en: 'Count the places set at the table.', fr: 'Comptez les couverts sur la table.', de: 'Zählen Sie die Gedecke auf dem Tisch.'},
  },
  {
    id: 'playroom', act: 2, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'Upstairs, together', fr: 'À l’étage, ensemble', de: 'Oben, gemeinsam'},
    caption: {en: 'Small joys, shared.', fr: 'De petites joies, partagées.', de: 'Kleine Freuden, geteilt.'},
    narration: {
      en: 'Upstairs, two children play side by side. Remembrance belongs inside a living home, not apart from it. In many families children help set the ofrenda, and 1 November is often kept for the angelitos, children who have died.',
      fr: 'À l’étage, deux enfants jouent côte à côte. Le souvenir habite une maison vivante, il n’en est pas séparé. Dans beaucoup de familles, les enfants aident à dresser l’ofrenda, et le 1er novembre est souvent réservé aux angelitos, les enfants disparus.',
      de: 'Oben spielen zwei Kinder nebeneinander. Erinnern gehört in ein lebendiges Zuhause, nicht daneben. In vielen Familien helfen Kinder beim Aufbau der Ofrenda, und der 1. November ist oft den Angelitos gewidmet, verstorbenen Kindern.',
    },
    lookFor: {en: 'What game would you share with someone you remember?', fr: 'Quel jeu partageriez-vous avec quelqu’un dont vous vous souvenez ?', de: 'Welches Spiel würden Sie mit einem Menschen teilen, an den Sie denken?'},
  },
  {
    id: 'west-study', act: 2, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'West Study & Craft Wing', fr: 'Le bureau et l’atelier', de: 'Arbeitszimmer und Bastelecke'},
    caption: {en: 'A place to make and remember.', fr: 'Un lieu pour créer et se souvenir.', de: 'Ein Ort zum Gestalten und Erinnern.'},
    narration: {
      en: 'Keepsakes, books and half-finished paper flowers fill this study. Making something by hand is a way of spending time with a memory. Families fold flowers, cut paper and write calaveras literarias, playful verses that tease the living as if they had already died.',
      fr: 'Souvenirs, livres et fleurs de papier inachevées remplissent ce bureau. Fabriquer quelque chose à la main, c’est passer du temps avec un souvenir. Les familles plient des fleurs, découpent du papier et écrivent des calaveras literarias, des vers moqueurs qui taquinent les vivants comme s’ils étaient déjà morts.',
      de: 'Andenken, Bücher und halbfertige Papierblumen füllen dieses Arbeitszimmer. Etwas mit den Händen zu machen heißt, Zeit mit einer Erinnerung zu verbringen. Familien falten Blumen, schneiden Papier und schreiben Calaveras literarias: spöttische Verse, die Lebende necken, als wären sie schon gestorben.',
    },
    lookFor: {en: 'Find a paper flower that is not finished yet.', fr: 'Trouvez une fleur de papier pas encore terminée.', de: 'Finden Sie eine Papierblume, die noch nicht fertig ist.'},
  },
  {
    id: 'overlook', act: 2, storyBeat: 2, sources: [SRC.story],
    title: {en: 'Bedroom & shared lounge', fr: 'Chambre et salon commun', de: 'Schlafzimmer und Wohnraum'},
    caption: {en: 'A home full of life.', fr: 'Une maison pleine de vie.', de: 'Ein Haus voller Leben.'},
    narration: {
      en: 'From up here, Lucía could see the whole street glowing. She still had not chosen a photograph. In every formal portrait her grandmother looked serious, like a stranger in a good dress. Sometimes the truest picture of a person is not the most perfect one.',
      fr: 'D’ici, Lucía voyait toute la rue briller. Elle n’avait toujours pas choisi de photo. Sur chaque portrait officiel, sa grand-mère avait l’air sérieuse, comme une inconnue en habits du dimanche. Parfois, l’image la plus vraie d’une personne n’est pas la plus parfaite.',
      de: 'Von hier oben sah Lucía die ganze Straße leuchten. Ein Foto hatte sie noch immer nicht ausgewählt. Auf jedem offiziellen Porträt wirkte ihre Großmutter ernst, wie eine Fremde im Sonntagskleid. Manchmal ist das wahrste Bild eines Menschen nicht das perfekteste.',
    },
    lookFor: {en: 'Find the small portrait altar in the bedroom.', fr: 'Trouvez le petit autel à portrait dans la chambre.', de: 'Finden Sie den kleinen Porträtaltar im Schlafzimmer.'},
  },
  {
    id: 'celebration', act: 3, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'Celebration courtyard', fr: 'La cour de la fête', de: 'Der Festhof'},
    caption: {en: 'Come share the evening.', fr: 'Venez partager la soirée.', de: 'Teilen Sie den Abend mit uns.'},
    narration: {
      en: 'A five-piece band plays beside supper and dancing, and a grandmother holds a treasured portrait. Día de Muertos is joyful as well as tender: the dead are welcomed as guests, with the music, food and laughter they loved.',
      fr: 'Un orchestre de cinq musiciens joue près du dîner et des danses, et une grand-mère tient un portrait précieux. Le Día de Muertos est joyeux autant que tendre : on reçoit les défunts comme des invités, avec la musique, les plats et les rires qu’ils aimaient.',
      de: 'Eine fünfköpfige Band spielt neben Abendessen und Tanz, und eine Großmutter hält ein geliebtes Porträt. Der Día de Muertos ist fröhlich und zärtlich zugleich: Die Verstorbenen werden wie Gäste empfangen, mit der Musik, dem Essen und dem Lachen, das sie liebten.',
    },
    lookFor: {en: 'Watch who is dancing, and who is listening.', fr: 'Regardez qui danse, et qui écoute.', de: 'Achten Sie darauf, wer tanzt und wer zuhört.'},
  },
  {
    id: 'plazuela', act: 3, storyBeat: 4, sources: [SRC.patzcuaro],
    title: {en: 'Plazuela de las Flores', fr: 'Plazuela de las Flores', de: 'Plazuela de las Flores'},
    caption: {en: 'Portales, bread and flowers.', fr: 'Arcades, pain et fleurs.', de: 'Arkaden, Brot und Blumen.'},
    narration: {
      en: 'Arched portales, bakeries and flower stalls frame this square, inspired by Pátzcuaro in Michoacán. On nearby Lake Pátzcuaro, Purépecha communities such as Janitzio keep one of Mexico’s best-known night vigils, with candlelit canoes and cemeteries glowing until dawn.',
      fr: 'Arcades, boulangeries et étals de fleurs encadrent cette place inspirée de Pátzcuaro, au Michoacán. Sur le lac voisin, des communautés purépechas comme Janitzio veillent toute la nuit : canoës éclairés de bougies et cimetières illuminés jusqu’à l’aube.',
      de: 'Arkaden, Bäckereien und Blumenstände umrahmen diesen Platz, inspiriert von Pátzcuaro in Michoacán. Auf dem nahen See halten Purépecha-Gemeinden wie Janitzio eine berühmte Nachtwache: Kanus mit Kerzen und Friedhöfe, die bis zum Morgen leuchten.',
    },
    lookFor: {en: 'Find the bakery: what shape is the bread?', fr: 'Trouvez la boulangerie : quelle forme a le pain ?', de: 'Finden Sie die Bäckerei: Welche Form hat das Brot?'},
  },
  {
    id: 'plaza', act: 3, storyBeat: 4, sources: [SRC.parade, SRC.unesco],
    title: {en: 'The procession', fr: 'La procession', de: 'Die Prozession'},
    caption: {en: 'Let life fill the streets.', fr: 'Que la vie remplisse les rues.', de: 'Das Leben erfüllt die Straßen.'},
    narration: {
      en: 'Folkloric dancers and a neighbourhood band fill the plaza. Traditions keep growing: Mexico City’s great Día de Muertos parade only began in 2016, inspired by a scene in a 2015 film. A tradition can be old and new at once.',
      fr: 'Danseurs folkloriques et fanfare de quartier remplissent la place. Les traditions continuent d’évoluer : le grand défilé du Día de Muertos à Mexico n’existe que depuis 2016, inspiré d’une scène de film de 2015. Une tradition peut être ancienne et nouvelle à la fois.',
      de: 'Folkloretänzer und eine Nachbarschaftskapelle füllen den Platz. Traditionen wachsen weiter: Die große Día-de-Muertos-Parade in Mexiko-Stadt gibt es erst seit 2016, angeregt durch eine Filmszene von 2015. Eine Tradition kann zugleich alt und neu sein.',
    },
    lookFor: {en: 'Follow the dancers’ skirts as they turn.', fr: 'Suivez les jupes des danseuses quand elles tournent.', de: 'Folgen Sie den Röcken der Tänzerinnen beim Drehen.'},
  },
  {
    id: 'crossing', act: 3, storyBeat: 7, sources: [SRC.inpiOfrenda],
    title: {en: 'The marigold crossing', fr: 'Le passage fleuri', de: 'Der Blütenübergang'},
    caption: {en: 'A path of petals.', fr: 'Un chemin de pétales.', de: 'Ein Weg aus Blüten.'},
    narration: {
      en: 'Cempasúchil petals line the canal crossing. In many homes, families scatter petals from the street to the ofrenda, because the colour and scent are said to help the dead find their way. Keep this path in mind; it will matter later.',
      fr: 'Des pétales de cempasúchil bordent le passage du canal. Dans bien des maisons, on sème des pétales de la rue jusqu’à l’ofrenda : leur couleur et leur parfum aideraient les défunts à trouver le chemin. Retenez ce chemin ; il comptera plus tard.',
      de: 'Cempasúchil-Blüten säumen den Übergang am Kanal. In vielen Häusern streuen Familien Blütenblätter von der Straße bis zur Ofrenda, denn Farbe und Duft sollen den Toten den Weg zeigen. Merken Sie sich diesen Weg; er wird später wichtig.',
    },
    lookFor: {en: 'Where does the petal path lead?', fr: 'Où mène le chemin de pétales ?', de: 'Wohin führt der Blütenweg?'},
  },
  {
    id: 'market', act: 3, storyBeat: 4, sources: [SRC.unesco, SRC.story],
    title: {en: 'The lantern market', fr: 'Le marché aux lanternes', de: 'Der Laternenmarkt'},
    caption: {en: 'A lantern for whoever you miss.', fr: 'Une lanterne pour qui vous manque.', de: 'Eine Laterne für alle, die fehlen.'},
    narration: {
      en: 'At a stall like this one, a candle seller pressed a paper lantern into Lucía’s hands. “For whoever you are missing,” she said, and would not take a coin. Before Día de Muertos, markets overflow with candles, bread, sugar skulls, clay pottery and marigolds.',
      fr: 'À un étal comme celui-ci, une marchande de bougies glissa une lanterne de papier dans les mains de Lucía. « Pour celui ou celle qui te manque », dit-elle, sans accepter une pièce. Avant le Día de Muertos, les marchés débordent de bougies, de pain, de crânes en sucre, de poteries et de fleurs.',
      de: 'An einem Stand wie diesem drückte eine Kerzenverkäuferin Lucía eine Papierlaterne in die Hände. „Für den Menschen, den du vermisst“, sagte sie und nahm keine Münze an. Vor dem Día de Muertos quellen die Märkte über vor Kerzen, Brot, Zuckerschädeln, Tonwaren und Blumen.',
    },
    lookFor: {en: 'Find the stall with the most candles.', fr: 'Trouvez l’étal qui a le plus de bougies.', de: 'Finden Sie den Stand mit den meisten Kerzen.'},
  },
  {
    id: 'artisan-courtyard', act: 3, storyBeat: null, sources: [SRC.patzcuaro, SRC.linares],
    title: {en: 'Barrio de los Artesanos', fr: 'Barrio de los Artesanos', de: 'Barrio de los Artesanos'},
    caption: {en: 'Hands that build beauty.', fr: 'Des mains qui créent la beauté.', de: 'Hände, die Schönheit schaffen.'},
    narration: {
      en: 'A Talavera fountain links three open craft studios. The crafts of the season are rich and varied: papel picado from Puebla, sugar skulls shaped in the alfeñique tradition, and alebrijes, fantastic painted creatures first made by Pedro Linares in Mexico City in the 1930s.',
      fr: 'Une fontaine en Talavera relie trois ateliers ouverts. L’artisanat de la saison est riche : papel picado de Puebla, crânes en sucre façonnés selon la tradition de l’alfeñique, et alebrijes, créatures fantastiques peintes, inventées par Pedro Linares à Mexico dans les années 1930.',
      de: 'Ein Talavera-Brunnen verbindet drei offene Werkstätten. Das Kunsthandwerk der Saison ist vielfältig: Papel picado aus Puebla, Zuckerschädel nach der Alfeñique-Tradition und Alebrijes, bunte Fantasiewesen, die Pedro Linares in den 1930er-Jahren in Mexiko-Stadt erfand.',
    },
    lookFor: {en: 'Which studio would you work in?', fr: 'Dans quel atelier aimeriez-vous travailler ?', de: 'In welcher Werkstatt würden Sie gern arbeiten?'},
  },
  {
    id: 'workshop', act: 3, storyBeat: null, sources: [SRC.unesco, SRC.inpiOfrenda],
    title: {en: 'The paper-flower home', fr: 'La maison des fleurs de papier', de: 'Das Papierblumenhaus'},
    caption: {en: 'Made with care.', fr: 'Fait avec soin.', de: 'Mit Sorgfalt gemacht.'},
    narration: {
      en: 'Neighbours fold paper flowers while fresh marigolds wait in buckets. Paper flowers last when real ones wilt, and making them is a social job: hands busy, stories flowing. The flowers are a welcome, not a payment to bring anyone back.',
      fr: 'Les voisins plient des fleurs de papier pendant que les fleurs fraîches attendent dans des seaux. Les fleurs de papier durent quand les vraies fanent, et on les fabrique ensemble : les mains occupées, les histoires qui circulent. Ces fleurs sont un accueil, pas un paiement pour faire revenir quelqu’un.',
      de: 'Nachbarn falten Papierblumen, während frische Blüten in Eimern warten. Papierblumen halten, wenn echte welken, und ihr Basteln ist Gemeinschaftsarbeit: Die Hände sind beschäftigt, die Geschichten fließen. Die Blumen sind ein Willkommen, keine Bezahlung, um jemanden zurückzuholen.',
    },
    lookFor: {en: 'Find a flower that is still being folded.', fr: 'Trouvez une fleur encore en train d’être pliée.', de: 'Finden Sie eine Blume, die gerade gefaltet wird.'},
  },
  {
    id: 'kitchen', act: 3, storyBeat: null, sources: [SRC.inahOfrendas, SRC.cultura],
    title: {en: 'The family kitchen', fr: 'La cuisine familiale', de: 'Die Familienküche'},
    caption: {en: 'A taste of home.', fr: 'Le goût de la maison.', de: 'Der Geschmack von Zuhause.'},
    narration: {
      en: 'Pan de muerto rises in the oven, its top crossed with little bones of dough. Families often cook the favourite dishes of the people they remember: tamales, mole, a sweet drink. Afterwards the meal is shared among the living.',
      fr: 'Le pan de muerto lève au four, décoré de petits os en pâte. Les familles cuisinent souvent les plats préférés de ceux dont elles se souviennent : tamales, mole, une boisson sucrée. Ensuite, le repas est partagé entre les vivants.',
      de: 'Im Ofen geht Pan de muerto auf, das Totenbrot, verziert mit kleinen Knochen aus Teig. Familien kochen oft die Lieblingsgerichte ihrer Verstorbenen: Tamales, Mole, ein süßes Getränk. Danach teilen die Lebenden das Essen miteinander.',
    },
    lookFor: {en: 'Which dish would be on your family’s ofrenda?', fr: 'Quel plat serait sur l’ofrenda de votre famille ?', de: 'Welches Gericht stünde auf der Ofrenda Ihrer Familie?'},
  },
  {
    id: 'preparation', act: 3, storyBeat: null, sources: [SRC.inahOfrendas],
    title: {en: 'A home being decorated', fr: 'Une maison qu’on décore', de: 'Ein Haus wird geschmückt'},
    caption: {en: 'Every family shapes its own welcome.', fr: 'Chaque famille prépare son accueil.', de: 'Jede Familie gestaltet ihr Willkommen.'},
    narration: {
      en: 'Relatives arrange marigolds, candles and portraits together. Some altars have two levels, some three or seven, and many simply use the table they have. There is no single correct ofrenda; what matters is that it is made with someone in mind.',
      fr: 'La famille dispose ensemble fleurs, bougies et portraits. Certains autels ont deux niveaux, d’autres trois ou sept, et beaucoup utilisent simplement la table de la maison. Il n’existe pas d’ofrenda parfaite : ce qui compte, c’est de la faire en pensant à quelqu’un.',
      de: 'Verwandte ordnen gemeinsam Blumen, Kerzen und Porträts. Manche Altäre haben zwei Stufen, andere drei oder sieben, und viele nutzen einfach den vorhandenen Tisch. Es gibt nicht die eine richtige Ofrenda; wichtig ist, dass sie für einen bestimmten Menschen entsteht.',
    },
    lookFor: {en: 'How many levels does this altar have?', fr: 'Combien de niveaux a cet autel ?', de: 'Wie viele Stufen hat dieser Altar?'},
  },
  {
    id: 'avenue', act: 3, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'The family neighborhood', fr: 'Le quartier des familles', de: 'Das Familienviertel'},
    caption: {en: 'A neighbourhood, alive.', fr: 'Un quartier plein de vie.', de: 'Ein lebendiges Viertel.'},
    narration: {
      en: 'Neighbours greet each other, carry garlands and walk toward the cemetery road. Día de Muertos is a community festival as much as a family one. UNESCO recognised these Indigenous festivities as Intangible Cultural Heritage: proclaimed in 2003, inscribed in 2008.',
      fr: 'Les voisins se saluent, portent des guirlandes et marchent vers la route du cimetière. Le Día de Muertos est une fête de quartier autant que de famille. L’UNESCO a reconnu ces fêtes autochtones comme patrimoine culturel immatériel : proclamées en 2003, inscrites en 2008.',
      de: 'Nachbarn grüßen sich, tragen Girlanden und gehen zur Friedhofsstraße. Der Día de Muertos ist ebenso ein Fest der Nachbarschaft wie der Familie. Die UNESCO erkannte diese indigenen Feste als immaterielles Kulturerbe an: 2003 proklamiert, 2008 eingetragen.',
    },
    lookFor: {en: 'Follow a garland: where is it going?', fr: 'Suivez une guirlande : où va-t-elle ?', de: 'Folgen Sie einer Girlande: Wohin führt sie?'},
  },
  {
    id: 'cemetery', act: 4, storyBeat: 5, sources: [SRC.cultura, SRC.unesco],
    title: {en: 'The cemetery of light', fr: 'Le cimetière de lumière', de: 'Der Friedhof des Lichts'},
    caption: {en: 'Light among the flowers.', fr: 'La lumière parmi les fleurs.', de: 'Licht zwischen den Blumen.'},
    narration: {
      en: 'The cemetery glows. Families clean and decorate graves, then sit together with food and candles, telling stories as if the people they love were only late for supper. In San Andrés Mixquic, this night vigil is called la alumbrada, the illumination.',
      fr: 'Le cimetière brille. Les familles nettoient et décorent les tombes, puis restent ensemble avec des plats et des bougies, racontant des histoires comme si leurs proches étaient juste en retard pour le dîner. À San Andrés Mixquic, cette veillée s’appelle la alumbrada, l’illumination.',
      de: 'Der Friedhof leuchtet. Familien säubern und schmücken die Gräber und sitzen dann mit Essen und Kerzen beisammen. Sie erzählen Geschichten, als kämen ihre Lieben nur zu spät zum Abendessen. In San Andrés Mixquic heißt diese Nachtwache la alumbrada, die Erleuchtung.',
    },
    lookFor: {en: 'Find a grave that a family is decorating right now.', fr: 'Trouvez une tombe qu’une famille est en train de décorer.', de: 'Finden Sie ein Grab, das gerade geschmückt wird.'},
  },
  {
    id: 'tomb', act: 4, storyBeat: null, sources: [SRC.inahOfrendas],
    title: {en: 'Inside the guitarist’s tomb', fr: 'Dans la tombe du guitariste', de: 'In der Gruft des Gitarristen'},
    caption: {en: 'Music that stays with us.', fr: 'Une musique qui reste avec nous.', de: 'Musik, die bei uns bleibt.'},
    narration: {
      en: 'Inside the Panteón del Cantor, candlelight warms an ivory guitar and a tall family ofrenda. Personal objects tell visitors who someone was: a musician’s instrument, a gardener’s hat, a grandmother’s apron. The ofrenda is a portrait made of things.',
      fr: 'Dans le Panteón del Cantor, les bougies réchauffent une guitare ivoire et une grande ofrenda familiale. Les objets personnels disent qui était quelqu’un : l’instrument d’un musicien, le chapeau d’un jardinier, le tablier d’une grand-mère. L’ofrenda est un portrait fait d’objets.',
      de: 'Im Panteón del Cantor wärmt Kerzenlicht eine elfenbeinfarbene Gitarre und eine hohe Familien-Ofrenda. Persönliche Dinge erzählen, wer jemand war: das Instrument eines Musikers, der Hut eines Gärtners, die Schürze einer Großmutter. Die Ofrenda ist ein Porträt aus Gegenständen.',
    },
    lookFor: {en: 'What does the guitar tell you about the person remembered here?', fr: 'Que vous dit la guitare sur la personne honorée ici ?', de: 'Was erzählt die Gitarre über den Menschen, an den hier erinnert wird?'},
  },
  {
    id: 'tombs', act: 4, storyBeat: null, sources: [SRC.unesco, SRC.inahOfrendas],
    title: {en: 'Tomb 4 & side altars', fr: 'La tombe 4 et ses autels', de: 'Grab 4 und Seitenaltäre'},
    caption: {en: 'Side altars and care.', fr: 'Autels latéraux et soins.', de: 'Seitenaltäre und Fürsorge.'},
    narration: {
      en: 'Twin side altars hold marigolds, pan de muerto, sugar skulls and veladoras, the tall glass candles. Sugar skulls are made with alfeñique, a sugar-paste craft from the colonial era; a name written on the forehead makes a skull a gift for someone in particular.',
      fr: 'Deux autels latéraux portent fleurs, pan de muerto, crânes en sucre et veladoras, de hautes bougies sous verre. Les crânes en sucre viennent de l’alfeñique, un art de la pâte de sucre de l’époque coloniale ; un prénom écrit sur le front en fait un cadeau pour une personne précise.',
      de: 'Zwei Seitenaltäre tragen Blumen, Pan de muerto, Zuckerschädel und Veladoras, hohe Kerzen im Glas. Zuckerschädel entstehen in der Alfeñique-Technik, einem Zuckerpasten-Handwerk aus der Kolonialzeit; ein Name auf der Stirn macht den Schädel zum Geschenk für einen bestimmten Menschen.',
    },
    lookFor: {en: 'Compare the two side altars: what is the same, what differs?', fr: 'Comparez les deux autels : qu’est-ce qui est pareil, qu’est-ce qui change ?', de: 'Vergleichen Sie die beiden Altäre: Was ist gleich, was anders?'},
  },
  {
    id: 'graves', act: 4, storyBeat: 5, sources: [SRC.unesco],
    title: {en: 'Among the memories', fr: 'Parmi les souvenirs', de: 'Zwischen den Erinnerungen'},
    caption: {en: 'Love stays with us.', fr: 'L’amour reste avec nous.', de: 'Die Liebe bleibt bei uns.'},
    narration: {
      en: 'Portraits, candles and favourite offerings turn each grave into a small, personal story. Notice how different they are. Visiting a real cemetery during Día de Muertos is a privilege: ask before photographing families or their altars, and follow local guidance.',
      fr: 'Portraits, bougies et offrandes préférées font de chaque tombe une petite histoire personnelle. Remarquez comme elles diffèrent. Visiter un vrai cimetière pendant le Día de Muertos est un privilège : demandez avant de photographier les familles ou leurs autels, et suivez les consignes locales.',
      de: 'Porträts, Kerzen und Lieblingsgaben machen jedes Grab zu einer kleinen, persönlichen Geschichte. Achten Sie darauf, wie verschieden sie sind. Ein echter Friedhof am Día de Muertos ist ein Privileg: Fragen Sie, bevor Sie Familien oder Altäre fotografieren, und folgen Sie den örtlichen Hinweisen.',
    },
    lookFor: {en: 'Find two graves remembered in very different ways.', fr: 'Trouvez deux tombes honorées de façons très différentes.', de: 'Finden Sie zwei Gräber, an die ganz unterschiedlich erinnert wird.'},
  },
  {
    id: 'garden', act: 4, storyBeat: 6, sources: [SRC.inpiOfrenda, SRC.story],
    title: {en: 'A final light', fr: 'Une dernière lumière', de: 'Ein letztes Licht'},
    caption: {en: 'Name a lantern for someone you carry with you.', fr: 'Nommez une lanterne pour quelqu’un qui vous accompagne.', de: 'Geben Sie einer Laterne einen geliebten Namen.'},
    narration: {
      en: 'Lucía sat on the low stone step and lit her lantern. The flame leaned toward the gate, where a bridge of marigold petals rose into the dark. Rising lanterns are this project’s own artistic image, not a traditional ritual. Name your lantern for someone you carry with you.',
      fr: 'Lucía s’assit sur la marche de pierre et alluma sa lanterne. La flamme se pencha vers la grille, où un pont de pétales s’élevait dans la nuit. Les lanternes qui s’envolent sont une image artistique de notre projet, pas un rite traditionnel. Donnez à votre lanterne le nom de quelqu’un qui vous accompagne.',
      de: 'Lucía setzte sich auf die niedrige Steinstufe und zündete ihre Laterne an. Die Flamme neigte sich zum Tor, wo eine Brücke aus Blütenblättern in die Nacht stieg. Aufsteigende Laternen sind ein künstlerisches Bild unseres Projekts, kein traditioneller Brauch. Geben Sie Ihrer Laterne den Namen eines Menschen, den Sie im Herzen tragen.',
    },
    lookFor: {en: 'Watch which way your lantern’s flame leans.', fr: 'Regardez de quel côté penche la flamme.', de: 'Achten Sie darauf, wohin sich die Flamme neigt.'},
  },
];

const afterlife = [
  {
    id: 'terrace', act: 5, storyBeat: 9, sources: [SRC.story],
    title: {en: 'The Arrival Terrace', fr: 'La Terrasse des arrivées', de: 'Die Ankunftsterrasse'},
    caption: {en: 'Someone you remember is waiting with open hands.', fr: 'Quelqu’un dont vous vous souvenez vous attend.', de: 'Jemand, an den Sie denken, wartet auf Sie.'},
    narration: {
      en: '“You took your time, mija,” said Abuela Rosa, flour still on one sleeve. This World of the Dead is imagined for our story, not a description of belief. Hand your lantern to the one who waits for you. “Remembering is not something you keep in a frame. It is something you do.”',
      fr: '« Tu as pris ton temps, mija », dit Abuela Rosa, encore un peu de farine sur la manche. Ce monde des morts est imaginé pour notre histoire ; il ne décrit pas une croyance. Remettez votre lanterne à la personne qui vous attend. « Se souvenir, ce n’est pas garder un cadre. C’est quelque chose que l’on fait. »',
      de: '„Du hast dir Zeit gelassen, mija“, sagte Abuela Rosa, noch Mehl am Ärmel. Diese Welt der Toten ist für unsere Geschichte erfunden und beschreibt keinen Glauben. Reichen Sie Ihre Laterne dem Menschen, der auf Sie wartet. „Erinnern bewahrt man nicht in einem Rahmen auf. Erinnern ist etwas, das man tut.“',
    },
    lookFor: {en: 'Find the lanterns hanging above the terrace.', fr: 'Trouvez les lanternes suspendues au-dessus de la terrasse.', de: 'Finden Sie die Laternen über der Terrasse.'},
  },
  {
    id: 'sky-overlook', act: 5, storyBeat: 11, sources: [SRC.story],
    title: {en: 'El Mirador · Memory Window', fr: 'El Mirador, fenêtre des souvenirs', de: 'El Mirador, Fenster der Erinnerung'},
    caption: {en: 'Look for the signs of care far below.', fr: 'Cherchez les signes d’attention en contrebas.', de: 'Suchen Sie unten die Zeichen der Fürsorge.'},
    narration: {
      en: 'Far below, the Living town glows, each window a tiny flame. “Look for the signs of care,” Abuela said. A photograph on a table, a row of candles, a grave swept clean: somebody down there is thinking of someone up here.',
      fr: 'Tout en bas, la ville des vivants brille, chaque fenêtre une petite flamme. « Cherche les signes d’attention », dit Abuela. Une photo sur une table, une rangée de bougies, une tombe balayée : là-bas, quelqu’un pense à quelqu’un d’ici.',
      de: 'Tief unten leuchtet die Stadt der Lebenden, jedes Fenster eine kleine Flamme. „Such nach den Zeichen der Fürsorge“, sagte Abuela. Ein Foto auf dem Tisch, eine Reihe Kerzen, ein gefegtes Grab: Dort unten denkt jemand an jemanden hier oben.',
    },
    lookFor: {en: 'Can you find the house where Lucía’s family lives?', fr: 'Retrouvez-vous la maison de la famille de Lucía ?', de: 'Finden Sie das Haus von Lucías Familie?'},
  },
  {
    id: 'customs', act: 5, storyBeat: 12, sources: [SRC.story],
    title: {en: 'Pabellón de los Recuerdos', fr: 'Pabellón de los Recuerdos', de: 'Pabellón de los Recuerdos'},
    caption: {en: 'Place a keepsake beside a portrait.', fr: 'Posez un souvenir près d’un portrait.', de: 'Legen Sie ein Andenken neben ein Porträt.'},
    narration: {
      en: 'In the remembrance pavilion, Lucía placed a keepsake beside a portrait, the way her family would at home. A keepsake does not need to be valuable. A ticket, a ribbon or a recipe card can hold a whole afternoon spent together.',
      fr: 'Dans le pavillon des souvenirs, Lucía posa un objet près d’un portrait, comme sa famille le ferait à la maison. Un souvenir n’a pas besoin d’être précieux. Un ticket, un ruban ou une fiche de recette peuvent contenir tout un après-midi passé ensemble.',
      de: 'Im Pavillon der Erinnerungen legte Lucía ein Andenken neben ein Porträt, so wie es ihre Familie zu Hause täte. Ein Andenken muss nicht wertvoll sein. Eine Eintrittskarte, ein Band oder ein Rezept kann einen ganzen gemeinsamen Nachmittag bewahren.',
    },
    lookFor: {en: 'Which keepsake would you bring?', fr: 'Quel souvenir apporteriez-vous ?', de: 'Welches Andenken würden Sie mitbringen?'},
  },
  {
    id: 'spirit-street', act: 5, storyBeat: 12, sources: [SRC.story, SRC.unesco],
    title: {en: 'Calle de los Espíritus', fr: 'Calle de los Espíritus', de: 'Calle de los Espíritus'},
    caption: {en: 'Cut papel picado and hang it across the road.', fr: 'Découpez du papel picado et suspendez-le.', de: 'Schneiden Sie Papel picado und hängen Sie ihn auf.'},
    narration: {
      en: 'On Spirit Street, Lucía cut papel picado and hung it across the road. Its delicate holes let wind and light pass through, and some people see in that fragility a reminder of how brief life is. Here the banners sway for the travellers who arrived tonight.',
      fr: 'Dans la Calle de los Espíritus, Lucía découpa du papel picado et le tendit au-dessus de la rue. Ses trous délicats laissent passer le vent et la lumière ; certains y voient un rappel de la fragilité de la vie. Ici, les banderoles se balancent pour les voyageurs arrivés ce soir.',
      de: 'In der Calle de los Espíritus schnitt Lucía Papel picado und spannte ihn über die Straße. Durch seine feinen Löcher ziehen Wind und Licht; manche sehen darin ein Zeichen dafür, wie kurz das Leben ist. Hier wehen die Fahnen für die Reisenden, die heute Nacht angekommen sind.',
    },
    lookFor: {en: 'Find a banner with a skull cut into it.', fr: 'Trouvez une banderole où un crâne est découpé.', de: 'Finden Sie eine Fahne mit einem ausgeschnittenen Schädel.'},
  },
  {
    id: 'bakery', act: 5, storyBeat: 13, sources: [SRC.story, SRC.inahOfrendas],
    title: {en: 'Panadería de los Recuerdos', fr: 'Panadería de los Recuerdos', de: 'Panadería de los Recuerdos'},
    caption: {en: 'Knead, round, cross the little bones.', fr: 'Pétrir, arrondir, croiser les petits os.', de: 'Kneten, formen, die kleinen Knochen kreuzen.'},
    narration: {
      en: 'A baker named Elena let Lucía shape one loaf of pan de muerto. Her hands knew the work before her head did: knead, round, cross the little bones of dough on top. “She taught you well,” Elena said. Recipes are memories you can taste.',
      fr: 'Une boulangère nommée Elena laissa Lucía façonner un pan de muerto. Ses mains connaissaient le geste avant sa tête : pétrir, arrondir, croiser les petits os de pâte. « Elle t’a bien appris », dit Elena. Une recette est un souvenir qui se goûte.',
      de: 'Die Bäckerin Elena ließ Lucía ein Pan de muerto formen. Ihre Hände kannten die Arbeit, bevor ihr Kopf es tat: kneten, rund formen, die kleinen Teigknochen kreuzen. „Sie hat es dir gut beigebracht“, sagte Elena. Rezepte sind Erinnerungen, die man schmecken kann.',
    },
    lookFor: {en: 'Count the dough bones on a loaf.', fr: 'Comptez les os de pâte sur un pain.', de: 'Zählen Sie die Teigknochen auf einem Brot.'},
  },
  {
    id: 'flower-shop', act: 5, storyBeat: 14, sources: [SRC.story, SRC.inpiOfrenda],
    title: {en: 'Florería del Cempasúchil', fr: 'Florería del Cempasúchil', de: 'Florería del Cempasúchil'},
    caption: {en: 'Gather a bouquet and lay a path of petals.', fr: 'Composez un bouquet, semez un chemin de pétales.', de: 'Binden Sie einen Strauß, streuen Sie einen Blütenweg.'},
    narration: {
      en: 'Marisol, the flower seller, helped Lucía gather a bouquet and lay a path of petals. Cempasúchil blooms in autumn, just in time; farms in Puebla and Michoacán grow whole fields of it for the season. Its strong scent is part of the welcome.',
      fr: 'Marisol, la fleuriste, aida Lucía à composer un bouquet et à semer un chemin de pétales. Le cempasúchil fleurit en automne, juste à temps ; dans les États de Puebla et du Michoacán, des champs entiers sont cultivés pour la fête. Son parfum puissant fait partie de l’accueil.',
      de: 'Die Blumenverkäuferin Marisol half Lucía, einen Strauß zu binden und einen Blütenweg zu streuen. Cempasúchil blüht im Herbst, genau rechtzeitig; in Puebla und Michoacán werden ganze Felder für das Fest angebaut. Sein kräftiger Duft gehört zum Willkommen.',
    },
    lookFor: {en: 'Find a flower that is not orange.', fr: 'Trouvez une fleur qui n’est pas orange.', de: 'Finden Sie eine Blume, die nicht orange ist.'},
  },
  {
    id: 'alebrije-gallery', act: 5, storyBeat: 14, sources: [SRC.story, SRC.linares],
    title: {en: 'Galería de Alebrijes', fr: 'Galería de Alebrijes', de: 'Galería de Alebrijes'},
    caption: {en: 'Give an alebrije wings and bright spots.', fr: 'Donnez des ailes à un alebrije.', de: 'Geben Sie einem Alebrije Flügel und Farbe.'},
    narration: {
      en: 'Inés handed Lucía an unpainted alebrije, and Lucía gave it wings and bright spots. Alebrijes are a modern Mexican folk art: Pedro Linares first made them in papier-mâché in the 1930s, and Oaxacan carvers later made them in wood. Here, imagined alebrijes soar overhead.',
      fr: 'Inés tendit à Lucía un alebrije non peint, et Lucía lui donna des ailes et des taches vives. Les alebrijes sont un art populaire mexicain moderne : Pedro Linares les créa en papier mâché dans les années 1930, puis des sculpteurs d’Oaxaca les taillèrent dans le bois. Ici, des alebrijes imaginaires planent au-dessus de vous.',
      de: 'Inés gab Lucía ein unbemaltes Alebrije, und Lucía schenkte ihm Flügel und leuchtende Punkte. Alebrijes sind moderne mexikanische Volkskunst: Pedro Linares formte sie in den 1930er-Jahren aus Pappmaché, später schnitzten Künstler in Oaxaca sie aus Holz. Hier schweben erfundene Alebrijes über Ihnen.',
    },
    lookFor: {en: 'Which two animals are mixed in your favourite alebrije?', fr: 'Quels animaux se mélangent dans votre alebrije préféré ?', de: 'Welche Tiere stecken in Ihrem Lieblings-Alebrije?'},
  },
  {
    id: 'cafe', act: 5, storyBeat: 15, sources: [SRC.story],
    title: {en: 'Café del Reencuentro', fr: 'Café del Reencuentro', de: 'Café del Reencuentro'},
    caption: {en: 'Two cups of chocolate, and a story never told.', fr: 'Deux chocolats, et une histoire jamais racontée.', de: 'Zwei Tassen Schokolade, eine neue Geschichte.'},
    narration: {
      en: 'Mateo set down two cups of hot chocolate, and Abuela finally told the story of the photograph at the bottom of the box: a girl of sixteen, scraped knees, a borrowed bicycle with a bent wheel, laughing. Not perfect. “Because there is a story in it, and you will have to tell it.”',
      fr: 'Mateo posa deux tasses de chocolat chaud, et Abuela raconta enfin l’histoire de la photo au fond de la boîte : une fille de seize ans, genoux écorchés, un vélo emprunté à la roue tordue, en plein fou rire. Pas parfaite. « Parce qu’il y a une histoire dedans, et que tu devras la raconter. »',
      de: 'Mateo stellte zwei Tassen heiße Schokolade hin, und Abuela erzählte endlich die Geschichte des Fotos ganz unten in der Kiste: ein sechzehnjähriges Mädchen, aufgeschürfte Knie, ein geliehenes Fahrrad mit verbogenem Rad, lachend. Nicht perfekt. „Weil eine Geschichte darin steckt, und du wirst sie erzählen müssen.“',
    },
    lookFor: {en: 'Which photograph of someone you love tells a story?', fr: 'Quelle photo d’un proche raconte une histoire ?', de: 'Welches Foto eines geliebten Menschen erzählt eine Geschichte?'},
  },
  {
    id: 'foyer', act: 5, storyBeat: null, sources: [SRC.story],
    title: {en: 'Grand Opera · Royal Marble Foyer', fr: 'Le foyer de marbre du Grand Opéra', de: 'Das Marmorfoyer der Großen Oper'},
    caption: {en: 'Your companion carries your lantern inside.', fr: 'Votre compagnon porte votre lanterne à l’intérieur.', de: 'Ihre Begleitung trägt die Laterne hinein.'},
    narration: {
      en: 'Your companion carries your named lantern through the marble foyer of the Teatro de los Recuerdos. Everyone here came to hear music made personal by the lives attached to it. In this imagined theatre, every seat is reserved for someone who is remembered.',
      fr: 'Votre compagnon porte votre lanterne nommée à travers le foyer de marbre du Teatro de los Recuerdos. Chacun vient ici écouter une musique rendue personnelle par les vies qui y sont liées. Dans ce théâtre imaginaire, chaque place est réservée à quelqu’un dont on se souvient.',
      de: 'Ihre Begleitung trägt Ihre Laterne mit Namen durch das Marmorfoyer des Teatro de los Recuerdos. Alle kommen hierher, um Musik zu hören, die durch gelebte Leben persönlich wird. In diesem erfundenen Theater ist jeder Platz für einen Menschen reserviert, an den sich jemand erinnert.',
    },
    lookFor: {en: 'Look up: what hangs above the foyer?', fr: 'Levez les yeux : qu’y a-t-il au plafond ?', de: 'Schauen Sie nach oben: Was hängt über dem Foyer?'},
  },
  {
    id: 'court', act: 5, storyBeat: null, sources: [SRC.posada],
    title: {en: 'Procession Court & Parade', fr: 'La cour de la procession', de: 'Der Prozessionshof'},
    caption: {en: 'Mojigangas, dancers and a marigold float.', fr: 'Mojigangas, danseurs et char de fleurs.', de: 'Mojigangas, Tänzer und ein Blumenwagen.'},
    narration: {
      en: 'Giant papier-mâché puppets called mojigangas sway above the crowd, beside dancers and a float heaped with cempasúchil. Look for La Catrina: she began as a satirical print by José Guadalupe Posada around 1912, and Diego Rivera named her in a 1947 mural. She laughs at vanity, because death treats everyone alike.',
      fr: 'Des marionnettes géantes en papier mâché, les mojigangas, se balancent au-dessus de la foule, près des danseurs et d’un char couvert de cempasúchil. Cherchez La Catrina : née d’une gravure satirique de José Guadalupe Posada vers 1912, elle fut nommée par Diego Rivera dans une fresque de 1947. Elle se moque de la vanité : la mort traite chacun pareil.',
      de: 'Riesige Pappmaché-Figuren, die Mojigangas, schwanken über der Menge, neben Tänzern und einem Wagen voller Cempasúchil. Suchen Sie La Catrina: Sie entstand um 1912 als satirischer Druck von José Guadalupe Posada; ihren Namen gab ihr Diego Rivera 1947 in einem Wandbild. Sie verspottet Eitelkeit, denn der Tod behandelt alle gleich.',
    },
    lookFor: {en: 'Find La Catrina’s wide, flowered hat.', fr: 'Trouvez le grand chapeau fleuri de La Catrina.', de: 'Finden Sie den großen Blumenhut der Catrina.'},
  },
  {
    id: 'waterfalls', act: 5, storyBeat: null, sources: [SRC.unesco],
    title: {en: 'Cascadas de Cempasúchil', fr: 'Cascadas de Cempasúchil', de: 'Cascadas de Cempasúchil'},
    caption: {en: 'Waterfalls of marigold light.', fr: 'Des cascades de lumière orange.', de: 'Wasserfälle aus Blütenlicht.'},
    narration: {
      en: 'Rivers of orange light pour over the cliffs. In Mexica belief, the journey to Mictlán, the place of the dead, crossed a great river, and a dog, often imagined as a xoloitzcuintle, helped souls across. Our waterfalls are a fantasy inspired by that crossing.',
      fr: 'Des rivières de lumière orange tombent des falaises. Dans la croyance mexica, le voyage vers le Mictlán, le lieu des morts, traversait un grand fleuve, et un chien, souvent imaginé en xoloitzcuintle, aidait les âmes à passer. Nos cascades sont une fantaisie inspirée de cette traversée.',
      de: 'Flüsse aus orangefarbenem Licht stürzen über die Klippen. Im Glauben der Mexica führte der Weg nach Mictlán, dem Ort der Toten, über einen großen Fluss, und ein Hund, oft als Xoloitzcuintle vorgestellt, half den Seelen hinüber. Unsere Wasserfälle sind eine Fantasie, angeregt von dieser Überfahrt.',
    },
    lookFor: {en: 'Follow one stream of light from top to bottom.', fr: 'Suivez un filet de lumière du haut jusqu’en bas.', de: 'Folgen Sie einem Lichtstrom von oben bis unten.'},
  },
  {
    id: 'concert', act: 5, storyBeat: 17, sources: [SRC.story],
    title: {en: 'Teatro de los Recuerdos', fr: 'Teatro de los Recuerdos', de: 'Teatro de los Recuerdos'},
    caption: {en: 'Take your seat. The musicians are ready.', fr: 'Prenez place. Les musiciens sont prêts.', de: 'Nehmen Sie Platz. Die Musiker sind bereit.'},
    narration: {
      en: 'Under the crystal chandelier, the musicians begin. La Bruja is a traditional son jarocho from Veracruz, sung in countless versions. Around the stage, imagined alebrijes soar. Stay as long as you like; nothing more is asked of you here than to listen and remember.',
      fr: 'Sous le lustre de cristal, les musiciens commencent. La Bruja est un son jarocho traditionnel de Veracruz, chanté en d’innombrables versions. Autour de la scène planent des alebrijes imaginaires. Restez autant que vous voulez ; ici, on ne vous demande que d’écouter et de vous souvenir.',
      de: 'Unter dem Kristallleuchter beginnen die Musiker. La Bruja ist ein traditioneller Son jarocho aus Veracruz, gesungen in unzähligen Fassungen. Um die Bühne schweben erfundene Alebrijes. Bleiben Sie, so lange Sie möchten; hier wird nur verlangt, zuzuhören und sich zu erinnern.',
    },
    lookFor: {en: 'Close your eyes for one verse. Whose voice do you hear?', fr: 'Fermez les yeux un couplet. Quelle voix entendez-vous ?', de: 'Schließen Sie für eine Strophe die Augen. Wessen Stimme hören Sie?'},
  },
  {
    id: 'upper-galleries', act: 5, storyBeat: 18, sources: [SRC.story],
    title: {en: 'The highest gallery', fr: 'La plus haute galerie', de: 'Die oberste Galerie'},
    caption: {en: 'The lanterns grow pale. Morning is coming.', fr: 'Les lanternes pâlissent. Le matin approche.', de: 'Die Laternen verblassen. Der Morgen naht.'},
    narration: {
      en: '“I’ll tell it every year,” Lucía promised. “The bicycle, the bread, the songs. All of it.” Abuela placed the lantern back in her hands. “Then I will always know the way.” A promise to keep telling stories is how memory crosses from one generation to the next.',
      fr: '« Je la raconterai chaque année, promit Lucía. Le vélo, le pain, les chansons. Tout. » Abuela lui rendit la lanterne. « Alors je saurai toujours le chemin. » Promettre de raconter, c’est ainsi que la mémoire passe d’une génération à l’autre.',
      de: '„Ich erzähle es jedes Jahr“, versprach Lucía. „Das Fahrrad, das Brot, die Lieder. Alles.“ Abuela legte ihr die Laterne zurück in die Hände. „Dann finde ich immer den Weg.“ Das Versprechen, weiterzuerzählen, trägt Erinnerung von einer Generation zur nächsten.',
    },
    lookFor: {en: 'Find the first grey light of morning.', fr: 'Trouvez la première lueur grise du matin.', de: 'Finden Sie das erste graue Morgenlicht.'},
  },
  {
    id: 'sky-crown', act: 5, storyBeat: 21, sources: [SRC.story],
    title: {en: 'The Sky Crown', fr: 'La Couronne céleste', de: 'Die Himmelskrone'},
    caption: {en: 'Carry remembrance home with you.', fr: 'Rapportez le souvenir chez vous.', de: 'Nehmen Sie die Erinnerung mit nach Hause.'},
    narration: {
      en: 'At dawn, Lucía woke on the stone step with petals in her hair. At home she set the laughing photograph in the empty frame and told her mother why the wheel was bent. The frame in the middle of the ofrenda was no longer empty. Whose story will you tell?',
      fr: 'À l’aube, Lucía se réveilla sur la marche de pierre, des pétales dans les cheveux. À la maison, elle plaça la photo rieuse dans le cadre vide et raconta à sa mère pourquoi la roue était tordue. Le cadre au milieu de l’ofrenda n’était plus vide. Quelle histoire raconterez-vous ?',
      de: 'Im Morgengrauen erwachte Lucía auf der Steinstufe, Blütenblätter im Haar. Zu Hause stellte sie das lachende Foto in den leeren Rahmen und erzählte ihrer Mutter, warum das Rad verbogen war. Der Rahmen in der Mitte der Ofrenda war nicht mehr leer. Wessen Geschichte werden Sie erzählen?',
    },
    lookFor: {en: 'Whose name would you give the next lantern?', fr: 'Quel nom donneriez-vous à la prochaine lanterne ?', de: 'Welchen Namen bekäme Ihre nächste Laterne?'},
  },
];

const freeze = (entry, world) => Object.freeze({...entry, world});

export const livingScript = Object.freeze(living.map((entry) => freeze(entry, 'living')));
export const afterlifeScript = Object.freeze(afterlife.map((entry) => freeze(entry, 'afterlife')));
export const remembranceScript = Object.freeze([...livingScript, ...afterlifeScript]);

export function scriptEntry(id, world) {
  return remembranceScript.find((entry) => entry.id === id && (!world || entry.world === world));
}

/** Pick one language from an entry, falling back to English. */
export function localiseEntry(entry, lang = 'en') {
  if (!entry) return undefined;
  const pick = (field) => field?.[lang] ?? field?.en;
  return {
    id: entry.id,
    world: entry.world,
    act: entry.act,
    title: pick(entry.title),
    caption: pick(entry.caption),
    narration: pick(entry.narration),
    lookFor: pick(entry.lookFor),
  };
}
