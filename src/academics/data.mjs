/**
 * Verified academic material for the six subjects. Everything in Read mode, the
 * in-world exhibits, the printable documents and the team guide is drawn from here,
 * so one correction fixes every place the fact appears.
 */
export const sources={
 unesco:{label:'UNESCO, Indigenous festivity dedicated to the dead (inscribed 2008, proclaimed 2003)',url:'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054'},
 shg:{label:'Self Help Graphics & Art, Día de los Muertos history',url:'https://www.selfhelpgraphics.com/dia-de-los-muertos'},
 galeria:{label:'KQED, Galería de la Raza and San Francisco’s 1972 altar',url:'https://www.kqed.org/arts/13833740/rene-yanez-revered-chicano-artist-and-gallery-founder-dies'},
 sacramento:{label:'ABC10 (2023), Sacramento’s first Día de los Muertos celebration, 1975',url:'https://www.abc10.com/article/news/local/sacramento-dia-de-los-muertos-celebration/103-05c26475-97ba-4a1e-aa2d-6cd56eed137d'},
 mexicarte:{label:'Mexic-Arte Museum, Viva la Vida festival',url:'https://mexic-artemuseum.org/event/viva-la-vida/'},
 latimes:{label:'Los Angeles Times (2026), Hollywood Forever Día de los Muertos',url:'https://www.latimes.com/delos/story/2026-10-29/dia-de-muertos-hollywood-forever-why-los-angeles-celebrates'},
 usps:{label:'USPS Postal Bulletin 22579 (2021), Day of the Dead stamps',url:'https://about.usps.com/postal-bulletin/2021/pb22579/html/info_007.htm'},
 openstax:{label:'OpenStax, Anatomy and Physiology 2e, chapters 6–9',url:'https://openstax.org/details/books/anatomy-and-physiology-2e'},
 niosh:{label:'CDC / NIOSH, Formaldehyde',url:'https://www.cdc.gov/niosh/topics/formaldehyde/'},
 gimp:{label:'GIMP 3.0 user manual',url:'https://docs.gimp.org/3.0/en/'},
};

/* ───────── Social Studies ───────── */
export const timeline=[
 {year:'Before 1519',place:'Mesoamerica',title:'Indigenous roots',text:'Nahua (Aztec), Maya, Purépecha and other peoples honour the dead with offerings of food, flowers and incense. Death is seen as part of a cycle, not an ending.',source:'unesco'},
 {year:'1500s–1700s',place:'New Spain',title:'Two calendars meet',text:'Spanish priests bring the Catholic feasts of All Saints (1 November) and All Souls (2 November). Indigenous remembrance moves onto these dates and the two traditions blend.',source:'unesco'},
 {year:'1848',place:'US Southwest',title:'A border moves',text:'After the Treaty of Guadalupe Hidalgo, lands including California, New Mexico and Arizona become part of the United States. Mexican families living there keep cleaning graves and praying on All Souls’ Day, mostly in private.',source:''},
 {year:'1972',place:'Los Angeles and San Francisco',title:'Early public arts events',text:'During the Chicano Movement, Self Help Graphics & Art in East Los Angeles and Galería de la Raza in San Francisco help bring remembrance into public community art. Altars, exhibitions and later processions expand their reach.',source:'shg'},
 {year:'1975',place:'Sacramento',title:'The idea spreads',text:'Community groups in Sacramento organise a first procession from a high school to St Mary’s Cemetery, following the Los Angeles and San Francisco examples.',source:'sacramento'},
 {year:'1984',place:'Austin, Texas',title:'Viva la Vida begins',text:'The newly founded Mexic-Arte Museum starts its Viva la Vida festival, which grows into the longest-running Día de los Muertos festival in Austin, with a parade and community altars.',source:'mexicarte'},
 {year:'About 2000',place:'Los Angeles',title:'A festival for tens of thousands',text:'Hollywood Forever Cemetery begins its annual celebration, which grows into a major public festival. Schools, museums and libraries across the country start building community altars.',source:'latimes'},
 {year:'2008',place:'Worldwide',title:'UNESCO recognition',text:'UNESCO inscribes Mexico’s “Indigenous festivity dedicated to the dead” on the Representative List of the Intangible Cultural Heritage of Humanity (first proclaimed in 2003).',source:'unesco'},
 {year:'2017',place:'Cinemas everywhere',title:'A film widens the audience',text:'The animated film Coco introduces ofrendas, marigold paths and alebrijes to millions of viewers. Interest in the celebration grows quickly, together with a debate about commercialisation.',source:'latimes'},
 {year:'2020',place:'Online',title:'Altars during a pandemic',text:'COVID-19 closes public gatherings. Self Help Graphics, Mexic-Arte and other organisers move to virtual processions and drive-through altars, many of them honouring people lost to the virus.',source:'mexicarte'},
 {year:'2021',place:'El Paso and nationwide',title:'A national symbol',text:'On 30 September the US Postal Service issues its first Day of the Dead stamps, four sugar-skull designs by Luis Fitch, in El Paso, Texas. In-person festivals return, often with an online option kept from 2020.',source:'usps'},
];
export const causeEffect={
 causes:[
  ['Migration and family ties','Millions of families have relatives on both sides of the border and carry the custom with them.'],
  ['The Chicano Movement','In the 1960s and 70s Mexican Americans reclaim Indigenous and Mexican identity with pride.'],
  ['Community art spaces','Galleries, schools and museums offer public places to build altars and teach the meaning.'],
  ['Media and popular culture','Films, stamps and news coverage introduce the celebration to people with no Mexican roots.'],
 ],
 blend:[
  ['Indigenous','Offerings, marigolds, copal incense, the idea that the dead return for a visit.'],
  ['Spanish Catholic','The dates 1–2 November, candles, crosses, prayers, bread.'],
  ['United States','Public parades, community altars for shared causes, face painting, bilingual events, festivals near Halloween.'],
 ],
 effects:[
  ['A public celebration','In Mexico the centre is the home and the cemetery; in the US it is often a gallery, a street or a park.'],
  ['Altars with a message','Community ofrendas honour migrants, pandemic victims and local heroes as well as relatives.'],
  ['Shared across cultures','People of many backgrounds take part, which spreads understanding but also risks treating it as “Mexican Halloween”.'],
  ['Stronger identity','Young Mexican Americans learn family stories, Spanish words and crafts from older generations.'],
 ],
};
export const traditions=[
 ['Ofrenda','A home altar that welcomes the dead for one night. It is an offering of love, not worship.'],
 ['Cempasúchil (marigold)','Its strong scent and orange colour are said to guide the spirits home. Petals are laid as a path.'],
 ['Candles','One for each person remembered. Their light shows the way.'],
 ['Pan de muerto','A sweet round bread. The strips on top stand for bones; the knob in the centre for a skull or a tear.'],
 ['Papel picado','Cut tissue-paper banners. They move in the wind and show how fragile life is.'],
 ['Calaveras','Sugar skulls and playful skeletons. They treat death with humour instead of fear.'],
 ['Copal','Tree-resin incense used since before the Spanish arrived, burned to purify the space.'],
 ['Water and salt','Water for the spirit’s thirst after the journey; salt to purify.'],
];
export const brochurePanels={
 title:'Día de Muertos',subtitle:'Paths of Remembrance · You are warmly invited',
 invite:'Follow the marigold path. Share a story. Celebrate the people we carry in our hearts. Una invitación a recordar · An invitation to remember.',
 ticket:{event:'Celebration · December 8th & 9th',date:'December 8th & 9th (traditionally 1–2 Nov)',place:'Class 10E Group 2 · Visit online anytime',admit:'Bring one memory. Leave with a story.',number:'Class 10E · Group 2'},
 what:'Día de Muertos is a Mexican celebration held on 1 and 2 November. Families welcome back the people they have lost with food, music, flowers and stories. It is joyful, not frightening, and it is not Halloween.',
 respect:['Ask before you photograph people, graves or private altars.','Leave offerings untouched.','Listen to the families who keep these traditions.','Remember that customs vary between regions and households.'],
};

/* ───────── English ───────── */
export const storyElements=[
 ['Characters','<b>Lucía</b> (15), the protagonist: caring, anxious, afraid of getting things wrong. <b>Abuela Rosa</b>, her grandmother, who died during the year: warm, funny, direct. <b>Mamá</b>, who trusts Lucía with the photograph. Minor characters: the candle seller, and the shopkeepers Elena (baker), Marisol (flowers), Inés (alebrijes) and Mateo (café).'],
 ['Setting','A fictional Mexican town on the night of 2 November, then an imagined World of the Dead reached by a bridge of marigold petals, and finally the family home at dawn. The settings are the same places the player walks through in the game.'],
 ['Point of view','Third-person limited. The narrator uses “she” and stays inside Lucía’s thoughts only. We learn what Abuela thinks from what she says, never from the narrator.'],
 ['Conflict','Internal (character against self). Lucía believes that choosing the wrong photograph will make her remember the wrong person, so she avoids choosing at all and leaves the frame empty.'],
 ['Rising action','Lucía walks through the town, is given a lantern, reaches the cemetery garden, crosses the marigold bridge, meets Abuela, and performs acts of remembrance in the World of the Dead.'],
 ['Climax','In the café, Abuela tells the story of the bent bicycle. Lucía suddenly recognises the laughing photograph she had passed over four times.'],
 ['Falling action','Lucía promises to tell the stories every year. Abuela returns the lantern and sends her home across the bridge.'],
 ['Resolution','Lucía places the laughing photograph in the frame and begins telling the story to her mother. The empty frame from the first paragraph is filled.'],
 ['Theme','Remembering is something you do, not something you keep in a frame. The people we love stay present when we tell their stories.'],
];
export const literaryDevices=[
 ['Symbolism','The empty frame stands for Lucía’s fear; the lantern for the link between the living and the dead; the marigold bridge for memory itself.'],
 ['Circular structure','The story opens and closes with the frame in the middle of the ofrenda: first empty, then filled.'],
 ['Sensory imagery','“The whole town smelled of marigolds and warm bread.” Smell, colour and sound place the reader in the festival.'],
 ['Simile','“Serious, like a stranger in a good dress.”'],
 ['Foreshadowing','Abuela “sang while she kneaded dough”; later Lucía’s hands remember how to shape the bread.'],
 ['Dialogue','Abuela’s short, teasing sentences (“You took your time, mija”) reveal her character without description.'],
];

export const groupRoster=[
 {name:'Malek Wessam',language:'German',role:'Journalist (Malek) · Comic & German Track'},
 {name:'Kareem Mokhless',language:'German',role:'Tourist (Karim) · Comic & German Track'},
 {name:'Ahmad Rami',language:'French',role:'French Track · Group 2'},
 {name:'Kareem Hazem',language:'French',role:'French Track · Group 2'},
 {name:'Omar Hani',language:'French',role:'French Track · Group 2'},
 {name:'Maya Tamer',language:'French',role:'French Track · Group 2'},
 {name:'Sara Kadry',language:'French',role:'French Track · Group 2'},
];

export const mathEverydayQuadratics=[
 {
  title:'1 · Flight of a thrown basketball',
  situation:'When you shoot or toss a ball upwards into the air, gravity pulls it downwards at a constant acceleration (−9.8 m/s²), curving its height vs. time into a downward-opening parabola.',
  equation:'h(t) = −4.9t² + 6t + 2',
  domain:'0 ≤ t ≤ 1.49 s',
  explanation:'Released from 2 m high with an upward speed of 6 m/s, the ball reaches its maximum height (vertex) of about 3.84 m at t ≈ 0.61 s before hitting the ground near t ≈ 1.49 s.',
  image:'/academics/key-art.jpg',
  svg:'<svg viewBox="0 0 220 110" role="img" aria-label="Parabolic flight of a basketball"><rect width="220" height="110" rx="8" fill="#17122b"/><line x1="20" y1="92" x2="205" y2="92" stroke="#6f6394" stroke-width="1.5"/><path d="M26 66 Q106 -12 186 92" fill="none" stroke="#f2a23a" stroke-width="3"/><circle cx="106" cy="27" r="4.5" fill="#e8508a"/><text x="106" y="18" text-anchor="middle" fill="#fff3dc" font-size="9">Vertex ≈ (0.61, 3.84)</text></svg>',
 },
 {
  title:'2 · Maximising a fenced garden against a wall',
  situation:'You have 20 m of garden fencing to enclose three sides of a rectangular flower bed for marigolds against an existing courtyard wall. Let x be the width of the two side edges.',
  equation:'A(x) = −2x² + 20x',
  domain:'0 < x < 10 m',
  explanation:'Since the wall forms one long side of length 20 − 2x, the area is x(20 − 2x) = −2x² + 20x. Completing the square gives A(x) = −2(x − 5)² + 50, proving the maximum area of 50 m² occurs at x = 5 m (10 m along the wall).',
  image:'/academics/cemetery.jpg',
  svg:'<svg viewBox="0 0 220 110" role="img" aria-label="Area parabola of a fenced garden"><rect width="220" height="110" rx="8" fill="#17122b"/><line x1="20" y1="92" x2="205" y2="92" stroke="#6f6394" stroke-width="1.5"/><path d="M28 92 Q114 -16 200 92" fill="none" stroke="#2f9c95" stroke-width="3"/><circle cx="114" cy="38" r="4.5" fill="#f2a23a"/><text x="114" y="25" text-anchor="middle" fill="#fff3dc" font-size="9">Max area 50 m² at x = 5</text></svg>',
 },
 {
  title:'3 · Parabolic festival archway',
  situation:'A traditional marigold archway spans 12 m across a plaza entrance and rises to a central height of 9 m at its peak.',
  equation:'y(x) = −0.25(x − 6)² + 9',
  domain:'0 ≤ x ≤ 12 m',
  explanation:'With vertex (6, 9) and ground anchors at (0, 0) and (12, 0), substituting (0, 0) gives 0 = a(−6)² + 9 ⇒ a = −0.25. The symmetric arch clears tall procession banners cleanly across the centre.',
  image:'/academics/street.jpg',
  svg:'<svg viewBox="0 0 220 110" role="img" aria-label="Parabolic plaza archway"><rect width="220" height="110" rx="8" fill="#17122b"/><line x1="20" y1="92" x2="205" y2="92" stroke="#6f6394" stroke-width="1.5"/><path d="M30 92 Q114 -10 198 92" fill="none" stroke="#e8508a" stroke-width="3"/><circle cx="114" cy="41" r="4.5" fill="#f2a23a"/><text x="114" y="28" text-anchor="middle" fill="#fff3dc" font-size="9">Vertex (6, 9) · span 12 m</text></svg>',
 },
];

export const englishPersuasion={
 techniques:[
  ['1 · Rhetorical question','“Can six connected equations help carry a family story home across a marigold bridge?” — invites the listener to think and feel curious before answering.'],
  ['2 · Emotive language','“Keep a loved one’s laughter alive in the stories we tell around the altar.” — appeals to warmth, care, and family remembrance rather than fear.'],
  ['3 · Evidence & verifiable facts','“Our playable bridge joins three straight lines and three parabolas across 0 ≤ x ≤ 24, with matching endpoint heights at every join.” — backs up claims with proof anyone can check.'],
  ['4 · Inclusive language & repetition','“We walk together, we learn together, we remember together.” — uses “we” and rhythmic repetition so the audience feels part of the journey.'],
 ],
 counterclaim:'Concern: “Could turning Día de Muertos into an educational game reduce a living cultural tradition into simple decoration?”',
 refutation:'Refutation: “That concern matters deeply. Rather than flattening the tradition, every stop explains cultural context, notes that customs vary by family and region, separates our fictional story from real ritual, and invites visitors to ask permission and listen respectfully.”',
};

export const socialTask1States=[
 ['What is Día de los Muertos?','A joyful Mexican celebration of remembrance honouring loved ones who have died with food, candles, marigolds, music, and stories.'],
 ['Which culture celebrates it?','Rooted in Indigenous Mesoamerican cultures (Nahua/Aztec, Maya, Purépecha) blended with Spanish Catholic observances, celebrated across Mexico and Mexican-heritage communities worldwide.'],
 ['When and how is it celebrated?','Mainly on 1 November (Día de los Angelitos, for children) and 2 November (for adults), through home ofrendas, cempasúchil paths, pan de muerto, copal incense, and candlelit cemetery vigils.'],
 ['US states with the highest Mexican communities','According to US Census & Pew Research data, California and Texas have the largest Mexican-origin populations, followed by Arizona, Illinois, and Colorado.'],
];

export const ictTask1=[
 ['Three reasons image editing is important','(1) Visual clarity & storytelling: adjusting lighting, contrast, and framing focuses attention on the subject. (2) Combining & branding assets: layering illustrations, logos, and text builds posters and CD covers. (3) Print & web readiness: setting exact dimensions, colour profiles, and lossless exports prevents blurriness.'],
 ['What is GIMP & why is it a leading alternative?','GIMP (GNU Image Manipulation Program) is a free, open-source raster image editor. It supports non-destructive layers, layer masks, feathered selections, colour balance tools, live text layers, and OpenRaster (.ora) / XCF files without subscription costs.'],
 ['Image size, resolution & colour depth','Pixel dimensions (e.g. 1417 × 1417 px) hold the actual detail. Resolution (300 ppi for print vs. 72 ppi on screen) controls physical sharpness on paper. Colour depth (24-bit RGB = 8 bits per channel ≈ 16.7 million colours, plus 8-bit alpha transparency) prevents colour banding.'],
 ['RGB vs. CMYK vs. Grayscale','RGB (Red, Green, Blue) is additive light for monitors and games. CMYK (Cyan, Magenta, Yellow, Key/Black) uses subtractive printing inks for brochures and CD inlays. Grayscale stores tonal brightness only for monochrome photos or masks.'],
];

export const scienceTask1Extras={
 boneCounts:[
  ['Adult vs. newborn','An adult has 206 bones; a newborn has about 270–300 softer bones and cartilage elements that fuse during childhood growth.'],
  ['Skull, hand, and foot','The human skull has 22 bones (8 cranial + 14 facial, excluding ear ossicles and hyoid); each hand has 27 bones; each foot has 26 bones.'],
  ['Hardest decay-resistant bones','Dense cortical bone in the femoral shaft (thigh) and the petrous part of the temporal bone (inner ear region of the skull) resist decay longest. (Tooth enamel is even harder, though teeth are not bones.)'],
 ],
 marigoldChemistry:'Fresh Tagetes erecta (cempasúchil / Aztec marigold) produces natural thiophene compounds—especially alpha-terthienyl—alongside volatile terpenes. In soil and light, these molecules generate reactive oxygen species that deter plant-parasitic nematodes and certain insects, giving marigolds real agricultural pest-suppressing activity.',
 incenseReaction:'Complete combustion model of cellulose in plant-resin incense: (C₆H₁₀O₅)ₙ + 6n O₂ → 6n CO₂ + 5n H₂O + heat/light energy. Real copal or wood incense burns partly incompletely, also releasing aromatic esters, soot particles, and trace carbon monoxide, so rooms need ventilation.',
};

/* ───────── French & German ───────── */
export const frenchVocabulary=[
 ['le Jour des morts','the Day of the Dead'],['une offrande','an offering / ofrenda'],['un autel','an altar'],['une bougie','a candle'],
 ['un souci','a marigold (also: a worry)'],['un défunt / une défunte','a person who has died'],['un proche','a loved one, a relative'],['honorer','to honour'],
 ['la mémoire','memory'],['le partage','sharing'],['une tombe','a grave'],['un cimetière','a cemetery'],
 ['une coutume','a custom'],['un plat préféré','a favourite dish'],['demander la permission','to ask permission'],['le pain des morts','pan de muerto'],
 ['un crâne en sucre','a sugar skull'],['un habitant','a local resident'],['un journaliste / une journaliste','a journalist'],['un touriste / une touriste','a tourist'],
];
export const frenchGrammar=[
 ['Vous venez… / Je voudrais…','The journalist uses the polite <i>vous</i>. The tourist answers with the conditional <i>je voudrais</i> (“I would like”), which is more polite than <i>je veux</i>.'],
 ['Qu’espérez-vous découvrir ?','A formal question made by inversion: verb, hyphen, subject.'],
 ['Écoutez, respectez, ne confondez pas','The imperative with <i>vous</i> gives advice. The negative wraps the verb: <i>ne … pas</i>.'],
 ['des soucis, des bougies, des portraits','<i>des</i> is the plural indefinite article (“some”).'],
];
export const frenchTask1=[
 ['Qu’est-ce que ça veut dire « Día de los Muertos » ?','Cela veut dire « le Jour des morts ». C’est une fête mexicaine joyeuse pour honorer les proches décédés.','It means “Day of the Dead”. It is a joyful Mexican celebration to honour loved ones who have died.'],
 ['En quel jour cette fête est-elle célébrée ?','Elle est célébrée principalement les 1er et 2 novembre, en famille à la maison et au cimetière.','It is celebrated mainly on 1 and 2 November, with family at home and in the cemetery.'],
 ['Quelles sont les traditions de ce jour ?','Les familles préparent une offrande avec des photos, des bougies, des soucis (cempasúchil), du pan de muerto et les plats préférés des défunts.','Families prepare an ofrenda with photos, candles, marigolds, pan de muerto, and favourite dishes of those who have died.'],
 ['Que penses-tu de cette fête ?','Je trouve cette fête très touchante et respectueuse, parce qu’elle garde la mémoire des grands-parents vivante à travers les histoires et la musique.','I find this celebration deeply moving and respectful because it keeps grandparents’ memories alive through stories and music.'],
];
export const frenchIndividualPrompts=[
 {members:'Ahmad Rami, Kareem Hazem, Omar Hani, Maya Tamer & Sara Kadry (French Track · Step 9)',
  script:'Bonjour ! Le Día de los Muertos est une fête mexicaine célébrée les 1er et 2 novembre pour se souvenir des proches disparus. Les familles préparent des offrandes avec des photos, des bougies, des fleurs de souci orange, du pan de muerto et des têtes de mort en sucre. Ce que je préfère dans cette fête, c’est qu’elle célèbre la vie, la famille et le partage plutôt que la peur.',
  translation:'Hello! Día de los Muertos is a Mexican holiday celebrated on 1 and 2 November to remember loved ones who have passed away. Families prepare offerings with photos, candles, orange marigolds, pan de muerto, and sugar skull decorations. What I like most about this celebration is that it celebrates life, family, and sharing rather than fear.'},
];

export const germanVocabulary=[
 ['der Tag der Toten','the Day of the Dead'],
 ['die Ofrenda / der Altar','the offering / the altar'],
 ['die Kerze','a candle'],
 ['die Ringelblume (Cempasúchil)','a marigold'],
 ['der Zuckerschädel','a sugar skull (calavera)'],
 ['die Zitrone','the lemon'],
 ['die Oma','grandma / grandmother'],
 ['das Foto','the photograph'],
 ['Tee mit Zitrone','tea with lemon'],
 ['das Pan de Muerto','sweet Day of the Dead bread'],
 ['das Mikrofon','the microphone'],
 ['der Nachbar','the neighbour'],
 ['kochen / singen / lachen','to cook / to sing / to laugh'],
 ['mitsingen','to sing along'],
 ['ausschalten / ausmachen','to switch off'],
 ['die Erinnerung','memory / remembrance'],
 ['ehren / erinnern an','to honour / to remember'],
 ['um Erlaubnis fragen','to ask permission'],
 ['der Journalist / die Journalistin','the journalist'],
 ['der Tourist / die Touristin','the tourist'],
];
export const germanGrammar=[
 ['Perfekt (Vergangenheit)','Karim says <i>„Ich bin … gekommen“</i> (movement takes <i>sein</i>) and <i>„Sie hat Tee getrunken / laut gesungen“</i> (actions take <i>haben</i> + <i>ge-</i> participle).'],
 ['Trennbare Verben (Separable verbs)','In Panel 5 & 7: <i>„hat mitgesungen“</i> (to sing along) and <i>„mache … aus“</i> (to turn off) split the prefix to the end in main clauses.'],
 ['Imperativ (Commands & friendly invitations)','Karim tells Malek: <i>„Hier, probier mal!“</i> (friendly singular imperative) vs. formal <i>„Hören Sie zu!“</i> in a broadcast report.'],
 ['Possessivartikel & Genitiv-s','<i>„Für deine Oma?“</i> — <i>„Nein, für Diegos Oma.“</i> Adding <i>-s</i> to a name shows possession without an apostrophe in German.'],
];

export const germanComic={
 title:'Eine Zitrone für Oma',
 subtitle:'Comic Book & Journalistischer Bericht (Task Sheet 3 · Step 5)',
 authors:'Malek Wessam (Journalist) & Kareem Mokhless (Tourist) · Group 2 German Track',
 image:'/academics/german-comic.jpg',
 panels:[
  {panel:1,lines:[
   {role:'reporter',speaker:'Malek',de:'Hallo! Ich bin Malek. Ich mache einen kurzen Bericht über den Tag der Toten. Hast du kurz Zeit?',en:'Hello! I’m Malek. I’m making a short report about the Day of the Dead. Do you have a moment?'},
   {role:'tourist',speaker:'Karim',de:'Hallo! Ja, klar. Ich bin Karim. Ich bin für das Fest nach Mexiko gekommen.',en:'Hello! Yes, of course. I’m Karim. I came to Mexico for the festival.'},
  ]},
  {panel:2,lines:[
   {role:'reporter',speaker:'Malek',de:'Ah, schön! Und was machst du mit der Zitrone?',en:'Ah, nice! And what are you doing with the lemon?'},
   {role:'tourist',speaker:'Karim',de:'Die ist für eine Oma.',en:'It’s for a grandmother.'},
   {role:'reporter',speaker:'Malek',de:'Für deine Oma?',en:'For your grandmother?'},
  ]},
  {panel:3,stage:'Karim legt die Zitrone neben ein Foto auf dem Altar.',stageEn:'Karim places the lemon beside a photograph on the altar.',lines:[
   {role:'tourist',speaker:'Karim',de:'Nein, für Diegos Oma. Diego ist mein Freund. Ich feiere heute mit ihm und seiner Familie.',en:'No, for Diego’s grandmother. Diego is my friend. I’m celebrating today with him and his family.'},
   {role:'reporter',speaker:'Malek',de:'Oh, ist das seine Oma auf dem Foto?',en:'Oh, is that his grandmother in the photo?'},
  ]},
  {panel:4,lines:[
   {role:'tourist',speaker:'Karim',de:'Ja. Sie hat jeden Abend Tee mit Zitrone getrunken. Und beim Kochen hat sie immer laut gesungen.',en:'Yes. She drank tea with lemon every evening. And while cooking she always sang loudly.'},
   {role:'reporter',speaker:'Malek',de:'Meine Oma singt auch beim Kochen. Manchmal singe ich mit!',en:'My grandmother sings while cooking too. Sometimes I sing along!'},
  ]},
  {panel:5,stage:'Beide lachen. Karim gibt Malek ein Stück Brot.',stageEn:'Both laugh. Karim gives Malek a piece of bread.',lines:[
   {role:'tourist',speaker:'Karim',de:'Echt? Bei Diegos Oma hat sogar der Nachbar mitgesungen!',en:'Really? At Diego’s grandmother’s house even the neighbour used to sing along!'},
   {role:'tourist',speaker:'Karim',de:'Hier, probier mal. Das ist Pan de Muerto, ein süßes Brot.',en:'Here, try some. This is Pan de Muerto, a sweet bread.'},
  ]},
  {panel:6,lines:[
   {role:'reporter',speaker:'Malek',de:'Mmm, lecker! Kann ich noch ein Stück haben?',en:'Mmm, delicious! Can I have another piece?'},
   {role:'tourist',speaker:'Karim',de:'Klar, aber dann musst du auch singen.',en:'Sure, but then you have to sing too.'},
  ]},
  {panel:7,stage:'Malek schaltet das Mikrofon aus und singt kurz. Karim lacht.',stageEn:'Malek turns off the microphone and sings briefly. Karim laughs.',lines:[
   {role:'reporter',speaker:'Malek',de:'Na gut. Aber erst mache ich das Mikrofon aus!',en:'Alright. But first I’ll turn off the microphone!'},
   {role:'reporter',speaker:'Malek',de:'Na, wie war ich?',en:'Well, how was I?'},
   {role:'tourist',speaker:'Karim',de:'Gut genug für noch ein Stück Brot!',en:'Good enough for another piece of bread!'},
  ]},
  {panel:8,lines:[
   {role:'reporter',speaker:'Malek',de:'Danke, Karim. Viel Spaß beim Fest! Tschüss!',en:'Thank you, Karim. Have fun at the festival! Bye!'},
   {role:'tourist',speaker:'Karim',de:'Danke! Tschüss, Malek!',en:'Thanks! Bye, Malek!'},
  ]},
 ],
 taskSheet1:[
  ['Was bedeutet „Día de los Muertos“?','Es bedeutet „Tag der Toten“ – ein traditionelles mexikanisches Fest der Erinnerung an verstorbene Familienmitglieder und Freunde.','It means “Day of the Dead” — a traditional Mexican celebration remembering loved ones and friends who have passed away.'],
  ['An welchem Tag wird dieses Fest gefeiert?','Das Fest wird hauptsächlich am 1. und 2. November gefeiert (am 1. November für Kinder, am 2. November für Erwachsene).','It is celebrated mainly on 1 and 2 November (1 November for children, 2 November for adults).'],
  ['Was sind die Traditionen dieses Tages? Was geschieht an diesem Tag?','Familien schmücken Altäre (Ofrendas) mit Fotos, Kerzen, orangefarbenen Ringelblumen (Cempasúchil), Zuckerschädeln, Pan de Muerto und Lieblingsspeisen wie Tee mit Zitrone. Man singt, erzählt Geschichten und besucht geschmückte Gräber.','Families decorate altars (ofrendas) with photos, candles, orange marigolds, sugar skulls, pan de muerto, and favourite foods such as tea with lemon. People sing, share stories, and visit candlelit graves.'],
  ['Wie findest du diesen Feiertag? Beschreibe deine Meinung!','Ich finde den Tag der Toten wunderschön, weil er nicht traurig oder gruselig wie Halloween ist, sondern das Leben, die Musik und die Liebe zur Familie feiert.','I find the Day of the Dead wonderful because it is not sad or scary like Halloween; instead it celebrates life, music, and family love.'],
 ],
 individualPrompts:[
  {student:'Malek Wessam',role:'Journalist · Step 9 Individual German Video',
   de:'Hallo, ich bin Malek Wessam. Der Tag der Toten – Día de los Muertos – ist ein fröhliches mexikanisches Fest am ersten und zweiten November. Familien bauen bunte Altäre mit Fotos, Kerzen, Ringelblumen, Pan de Muerto und Zuckerschädeln, um an geliebte Menschen zu erinnern. Mir gefällt besonders, dass man mit Liedern, Essen und schönen Geschichten gemeinsam feiert.',
   en:'Hello, I am Malek Wessam. The Day of the Dead — Día de los Muertos — is a joyful Mexican festival on 1 and 2 November. Families build colourful altars with photos, candles, marigolds, pan de muerto, and sugar skulls to remember loved ones. I especially like that people celebrate together with songs, food, and warm stories.'},
  {student:'Kareem Mokhless',role:'Tourist · Step 9 Individual German Video',
   de:'Hallo, ich bin Kareem Mokhless. Am Tag der Toten erinnern mexikanische Familien liebevoll an verstorbene Angehörige. Wichtige Traditionen sind die geschmückten Ofrendas, orangefarbene Ringelblumen, Kerzen und bunte Zuckerschädel sowie Lieblingsspeisen wie Tee mit Zitrone oder Pan de Muerto. Am besten gefällt mir, wie das Fest Erinnerung, Respekt und Lebensfreude verbindet.',
   en:'Hello, I am Kareem Mokhless. On the Day of the Dead, Mexican families lovingly remember relatives who have passed away. Important traditions include decorated ofrendas, orange marigolds, candles, colourful sugar skulls, and favourite foods such as tea with lemon or pan de muerto. What I like best is how the holiday unites remembrance, respect, and joy in life.'},
 ],
};
export const storyboard=[
 {image:'storyboard-1.jpg',shot:'Wide shot, slow push in',turns:[0],action:'The plaza at dusk. The journalist faces the camera, then turns towards the tourist. Title card: « Reportage : le Jour des morts ».',sound:'Plaza guitar, quiet crowd.'},
 {image:'storyboard-2.jpg',shot:'Medium two-shot',turns:[1],action:'The tourist answers warmly with open hands. Papel picado moves overhead.',sound:'Music dips under the voices.'},
 {image:'storyboard-3.jpg',shot:'Close-up cutaway',turns:[2,3],action:'The camera moves across an ofrenda as the tourist names what he sees: portraits, candles, marigolds, favourite dishes. He points but does not touch.',sound:'Candle crackle, soft guitar.'},
 {image:'storyboard-4.jpg',shot:'Over the shoulder',turns:[4,5],action:'The journalist asks what the moment means. The tourist puts a hand on his chest: memory and sharing.',sound:'Music swells slightly.'},
 {image:'storyboard-5.jpg',shot:'Medium shot, cutaway',turns:[5],action:'Illustration of his answer: he lowers the camera and asks a woman beside a grave for permission. She nods.',sound:'Night ambience, distant singing.'},
 {image:'street.jpg',shot:'Wide shot, pull back',turns:[6,7],action:'Final advice to visitors. Both wave; the camera rises over the plaza and the band. End card with the group’s names.',sound:'Band plays out, fade.'},
];

/* ───────── ICT ───────── */
export const cdSpec={
 title:'Paths of Remembrance',tagline:'Walk. Learn. Remember.',
 front:{mm:[120,120],px:[1417,1417]},back:{mm:[150,118],px:[1772,1394]},ppi:300,
 summary:'On the night of Día de Muertos, Lucía follows a bridge of marigold petals to the World of the Dead to find her grandmother. Explore a living Mexican town, cross six mathematical paths, and learn how a family keeps its stories alive.',
 sponsors:'No commercial sponsors. Supported by our Grade 10 subject teachers.',
 copyright:'© 2026 Class 10E project group. Educational use only. Not for sale.',
 barcode:'10E 2026 1102',
 elements:[
  ['Title','“Paths of Remembrance” in a large serif face on the front and repeated on the back and both spines.'],
  ['Logo','A marigold “PR” monogram, used on the front, back and spine so the product is recognisable.'],
  ['Combined images','The night-sky bridge painting, the sugar-skull emblem and the ofrenda picture are separate images placed on separate layers and blended.'],
  ['Summary','A short description on the back that tells a buyer what the game is about without spoiling the ending.'],
  ['Sponsors','A sponsor strip. Ours states honestly that there are no commercial sponsors.'],
  ['Barcode','A classroom barcode in a white box so a scanner could read it. It is a sample, not a registered retail code.'],
  ['Copyright','A © line with the year and the owners, plus “educational use”.'],
 ],
 techniques:[
  ['Layers','Each picture, the title and the logo sit on their own layer, so one can be moved or recoloured without damaging the others.'],
  ['Layer masks','A black-to-white gradient on a mask fades the bottom of the painting into the dark background instead of leaving a hard edge.'],
  ['Scale and crop','Images were scaled with the chain locked to keep proportions, then cropped to the canvas.'],
  ['Selections and feathering','An ellipse selection with a feathered edge cuts the skull emblem out softly.'],
  ['Colour tools','Colour Balance and Hue-Saturation pull every picture towards the same navy and orange palette.'],
  ['Text tool','Title and summary are live text layers, so spelling can still be corrected.'],
  ['Guides','Guides at 3 mm mark the safe margin so nothing important is cut off when the insert is trimmed.'],
  ['Export','The layered file is kept so it can be edited later; the print copy is exported as PNG at 300 ppi.'],
 ],
 colours:[['#120d24','Midnight navy','background'],['#f2a23a','Marigold','title and accents'],['#fff3dc','Candle cream','body text'],['#e8508a','Rosa mexicano','highlights'],['#2f9c95','Jade','small details']],
};

/* ───────── Biology & Chemistry ───────── */
export const bones=[
 {id:'cranium',name:'Cranium',common:'skull',role:'Protects the brain.',x:200,y:44,side:'l'},
 {id:'mandible',name:'Mandible',common:'lower jaw',role:'The only movable skull bone; used for chewing and speaking.',x:200,y:84,side:'r'},
 {id:'clavicle',name:'Clavicle',common:'collarbone',role:'Holds the shoulder away from the chest.',x:164,y:118,side:'l'},
 {id:'scapula',name:'Scapula',common:'shoulder blade',role:'Forms the socket of the shoulder joint.',x:246,y:140,side:'r'},
 {id:'sternum',name:'Sternum',common:'breastbone',role:'Joins the ribs at the front of the chest.',x:200,y:150,side:'r'},
 {id:'ribs',name:'Ribs',common:'12 pairs',role:'Form a cage around the heart and lungs.',x:170,y:176,side:'l'},
 {id:'humerus',name:'Humerus',common:'upper arm',role:'Runs from shoulder to elbow.',x:128,y:176,side:'l'},
 {id:'vertebrae',name:'Vertebral column',common:'spine',role:'Supports the body and protects the spinal cord.',x:200,y:226,side:'r'},
 {id:'radius',name:'Radius',common:'thumb side of forearm',role:'Rotates around the ulna to turn the palm.',x:104,y:262,side:'l'},
 {id:'ulna',name:'Ulna',common:'little-finger side',role:'Forms the hinge of the elbow with the humerus.',x:292,y:258,side:'r'},
 {id:'pelvis',name:'Pelvis',common:'hip bones',role:'Carries the weight of the upper body to the legs.',x:200,y:286,side:'l'},
 {id:'carpals',name:'Carpals',common:'8 wrist bones',role:'Let the wrist glide and bend.',x:88,y:312,side:'l'},
 {id:'phalanges',name:'Phalanges',common:'finger and toe bones',role:'14 in each hand and each foot.',x:318,y:346,side:'r'},
 {id:'femur',name:'Femur',common:'thigh bone',role:'The longest and strongest bone in the body.',x:172,y:372,side:'l'},
 {id:'patella',name:'Patella',common:'kneecap',role:'Protects the knee and improves leverage of the thigh muscle.',x:230,y:436,side:'r'},
 {id:'tibia',name:'Tibia',common:'shin bone',role:'Carries most of the body’s weight below the knee.',x:174,y:500,side:'l'},
 {id:'fibula',name:'Fibula',common:'outer lower leg',role:'Steadies the ankle and anchors muscles.',x:240,y:506,side:'r'},
 {id:'tarsals',name:'Tarsals',common:'7 ankle bones',role:'Include the heel bone (calcaneus).',x:170,y:574,side:'l'},
];
export const skeletonFunctions=[
 ['Support','Gives the body its shape and holds it upright.'],
 ['Protection','The cranium shields the brain; the rib cage shields the heart and lungs; the vertebrae shield the spinal cord.'],
 ['Movement','Bones act as levers. Muscles pull on them across joints.'],
 ['Making blood cells','Red bone marrow makes red cells, white cells and platelets.'],
 ['Storing minerals','Bones store calcium and phosphate and release them when the blood needs them.'],
];
export const movement=[
 ['Muscles only pull','A muscle shortens (contracts) and pulls a bone. It cannot push.'],
 ['Antagonistic pairs','Muscles work in opposing pairs. To bend the elbow the biceps contracts while the triceps relaxes; to straighten it they swap.'],
 ['Tendons','Tough cords that join muscle to bone and pass the pull on.'],
 ['Ligaments','Elastic bands that join bone to bone and keep a joint from coming apart.'],
 ['Cartilage and synovial fluid','Smooth cartilage covers the bone ends and oily synovial fluid lubricates the joint, so the bones slide instead of grinding.'],
];
export const joints=[
 {id:'hinge',name:'Hinge joint',where:'Elbow, knee, finger joints',move:'Bends and straightens in one direction only (flexion and extension), like a door.',example:'Lifting a candle to the ofrenda bends the elbow.'},
 {id:'ball',name:'Ball-and-socket joint',where:'Shoulder, hip',move:'The rounded head of one bone sits in a cup. It moves in every direction and can rotate.',example:'Swinging an arm in a dance uses the shoulder.'},
 {id:'pivot',name:'Pivot joint',where:'Top of the neck (atlas and axis), radius and ulna',move:'One bone turns around another. It allows rotation only.',example:'Shaking the head “no”, or turning the palm up to hold a lantern.'},
];
export const boneChemistry=[
 ['Calcium phosphate (hydroxyapatite), Ca₁₀(PO₄)₆(OH)₂','About two thirds of bone mass. A hard mineral that resists squeezing.'],
 ['Collagen','A protein that makes up most of the rest. Its fibres give bone a little flexibility so it does not shatter.'],
 ['Why skeletons last','Soft tissue decays quickly, but the mineral in bone breaks down very slowly. That is why the skeleton became the lasting image of a person, and why calaveras are the symbol of the celebration.'],
];
export const embalming={
 note:'Embalming is not part of Día de Muertos. Families remember the dead with offerings; they do not preserve bodies. We study it because our science brief asks how chemistry slows decay.',
 why:'After death, cells stop receiving oxygen. Enzymes inside the cells and bacteria from the gut begin to break proteins down. Embalming slows this by killing the bacteria and by changing the proteins so they can no longer be digested.',
 materials:[
  ['Formaldehyde (methanal, HCHO)','The main preservative, used as formalin (about 37% in water). It joins neighbouring protein molecules together and hardens tissue.'],
  ['Glutaraldehyde','A second preservative that also links proteins and disinfects.'],
  ['Methanol','Keeps the formaldehyde from clumping together (polymerising) in the bottle.'],
  ['Phenol','A strong disinfectant used in fluid for the body cavities.'],
  ['Glycerol and sorbitol (humectants)','Hold water in the tissue so the skin does not dry out and wrinkle.'],
  ['Sodium borate (borax) buffer','Keeps the pH slightly alkaline so the formaldehyde works evenly.'],
  ['Surfactants','Detergent-like chemicals that help the fluid spread through small blood vessels.'],
  ['Dyes such as eosin','Give the skin a natural pink colour.'],
  ['Water','The solvent that carries everything else.'],
 ],
 steps:[
  ['Wash and disinfect','The body is washed with a germ-killing soap and the limbs are gently massaged to relax stiff muscles.'],
  ['Set the features','The eyes and mouth are closed and the body is placed in a natural position.'],
  ['Arterial embalming','Fluid is pumped into a large artery, usually the carotid in the neck. It travels through the blood vessels while blood drains out through a nearby vein.'],
  ['Cavity treatment','A hollow needle called a trocar removes fluids and gases from the chest and abdomen, and stronger cavity fluid is added.'],
  ['Surface treatment','Any area the fluid did not reach is treated with gel or a small injection.'],
  ['Close and prepare','The openings are closed, the body is washed again, dressed, and cosmetics are applied.'],
 ],
 chemistry:'Formaldehyde reacts with the amino groups (–NH₂) on proteins and builds short –CH₂– bridges between them. This cross-linking locks the proteins into a firm network. Bacterial enzymes cannot fit onto the changed proteins, so decay slows down.',
 safety:'Formaldehyde is toxic and can cause cancer. Embalmers wear gloves, masks and gowns and work with strong ventilation. Nothing in our project uses real chemicals.',
 ancient:'Ancient Egyptian embalmers used a different idea: they removed the organs and packed the body in natron, a natural salt of sodium carbonate and sodium bicarbonate, for about 40 days. Natron pulls water out of the tissue, and bacteria cannot grow without water.',
};
