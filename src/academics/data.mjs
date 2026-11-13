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
 title:'Día de Muertos',subtitle:'An invitation to remember',
 invite:'You are invited to walk our marigold path on the night of 2 November. Bring a memory of someone you love.',
 ticket:{event:'Noche de Muertos · Night of Remembrance',date:'1–2 November',place:'The Plaza, Paths of Remembrance (our 3D town)',admit:'Admit one guest and one memory',number:'No. 10E-0211'},
 what:'Día de Muertos is a Mexican celebration held on 1 and 2 November. Families welcome back the people they have lost with food, music, flowers and stories. It is joyful, not frightening, and it is not Halloween.',
 respect:['Ask before you photograph a person, a grave or a private altar.','Never touch or move the things on an ofrenda.','Listen to the people who keep the tradition.','Remember that customs change from family to family.'],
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

/* ───────── French ───────── */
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
export const germanVocabulary=[
 ['der Tag der Toten','the Day of the Dead'],['die Ofrenda / das Altaar','the offering / the altar'],['die Kerze','a candle'],
 ['der Studierende','a marigold (Marigolds: Ringelblumen)'],['der Verstorbene / die Verstorbene','a person who has died'],['der Verwandte','a loved one, a relative'],
 ['geehrt werden','to honour'],['die Erinnerung','memory'],['das Teilen','sharing'],['das Grab','a grave'],['der Friedhof','a cemetery'],
 ['die Sitte','a custom'],['das Lieblingsessen','a favourite dish'],['um Erlaubnis fragen','to ask permission'],['das Brot der Toten','pan de muerto'],
 ['das Zuckerfest','a sugar skull (Schädel aus Zucker)'],['der Einheimische','a local resident'],['die Journalistin','a journalist'],['der Tourist','a tourist'],
];
export const germanGrammar=[
 ['Sie reisen … / Ich möchte …','The journalist uses the formal <i>Sie</i>. The tourist answers with <i>ich möchte</i> (“I would like”), polite without a conditional tense.'],
 ['Was möchten Sie entdecken?','A question with the modal verb <i>möchten</i> and the infinitive at the end.'],
 ['Hören Sie, respektieren Sie, verwechseln Sie nicht','The imperative with <i>Sie</i> gives advice. The negative wraps the verb: <i>nicht</i> after the conjugated verb.'],
 ['die Ofrendas, die Kerzen, die Porträts','The plural of most feminine nouns adds <i>-n</i>: <i>die Kerze → die Kerzen</i>.'],
];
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
