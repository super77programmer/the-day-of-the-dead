/**
 * Presentation Mode: the classroom speaking route. Eight checkpoints follow the group's
 * agreed speaking order, each with a default speaker name the team can still override,
 * a scene preview, timing, pronunciation guidance, hand-over lines and likely questions.
 * The standard pace finishes in under three minutes.
 */
export const speakerSlots=7;
/** The agreed speaking order. Slot numbers are stable; names are the group's defaults. */
export const defaultSpeakerNames=['Ahmed Ramy','Karim Mokhles','Maya Tamer','Omar Hani','Karim Hazem','Sara Kadry','Malek Wessam'];
export const guideSections=[
 {id:'intro',title:'Introduction',scene:'The threshold',target:{realm:'living',id:'threshold'},seconds:16,slot:1,speaker:'Ahmed Ramy',
  script:'Good morning. We are Class 10E, and this is Paths of Remembrance. Instead of six separate pieces of homework, we built one world: an imagined Mexican town on the night of Día de Muertos, the second of November, where every subject we studied has a place. We will walk you through it in under three minutes.',
  points:['One website, three ways to use it: the 3D Journey, the Academic 3D Journey and Read.','Día de Muertos is a celebration of memory. It is joyful, and it is not Halloween.','Everything shown today is on the public website.'],
  pronounce:[['Día de Muertos','DEE-ah deh MOO-er-tohs'],['ofrenda','o-FREN-dah'],['cempasúchil','sem-pa-SOO-cheel']],
  transition:'Karim, take us back to how the celebration began.',
  facts:['Celebrated on 1 and 2 November','UNESCO Intangible Cultural Heritage since 2008'],
  qa:[['Why one website instead of separate products?','Because the subjects explain each other. The story gives the maths bridge a reason to exist, and the history explains the altar in the story.'],['Is the town a real place?','No. It is an imagined town. We say so on the site, because customs differ between regions and families and we did not want to claim one town speaks for all of Mexico.']]},
 {id:'history',title:'The celebration and its history',scene:'The lantern market',target:{realm:'living',id:'market'},subject:'social',seconds:22,slot:2,speaker:'Karim Mokhles',
  script:'This is the lantern market, and this ticket opens our Social Studies brochure. Día de Muertos blends Indigenous Mesoamerican remembrance beliefs with the Catholic feasts of All Saints and All Souls. In the United States, families kept it privately for generations, then early public arts events appeared in Los Angeles and San Francisco in 1972, during the Chicano Movement. By 2021 the Postal Service had issued Day of the Dead stamps. Our diagram shows the causes and effects of that blending.',
  points:['Open the ticket and turn one page of the brochure.','Timeline: 1848 border change, 1972 early public arts events, 2008 UNESCO, 2017 Coco, 2020 online altars, 2021 stamps.','Cause and effect: migration, the Chicano Movement, art spaces and media led to public, shared, sometimes commercial celebrations.'],
  pronounce:[['pan de muerto','pahn deh mwehr-toh'],['copal','KOH-pahl'],['calavera','kah-lah-VEH-rah']],
  transition:'Maya, a celebration is made of families — and of stories.',
  facts:['Early public arts events: California, 1972','USPS stamps issued 30 September 2021 in El Paso','Ofrenda: an offering of welcome, not worship'],
  qa:[['What is the difference between the celebration in Mexico and in the United States?','In Mexico it centres on the home altar and the family grave. In the United States it is often a public event in a gallery, street or park, with community altars that may honour causes as well as relatives.'],['What is one negative effect of cultural blending?','Commercialisation. Costumes and products can copy the look of the celebration and ignore its meaning, so people mistake it for a Mexican Halloween.']]},
 {id:'culture-english',title:'Culture and the short story',scene:'An open home',target:{realm:'living',id:'home'},subject:'english',seconds:24,slot:3,speaker:'Maya Tamer',
  script:'In this home the ofrenda is ready, but one frame is empty. That is the opening of our short story, The Lantern on the Marigold Bridge. Lucía is fifteen. Her grandmother died this year, and she cannot choose a photograph, because she is afraid of remembering the wrong person. The story is told in the third person limited, so we stay inside Lucía’s thoughts. Her conflict is internal. The climax comes when her grandmother tells her the story of a bent bicycle, and Lucía realises which photograph belongs in the frame.',
  points:['Characters: Lucía, Abuela Rosa, Mamá, and the shopkeepers.','Setting: the town, the World of the Dead, then home at dawn.','Theme: remembering is something you do, not something you keep in a frame.'],
  pronounce:[['Lucía','loo-SEE-ah'],['Abuela','ah-BWEH-lah'],['marigold path','MAH-rig-ohld path']],
  transition:'To reach her grandmother, Lucía has to cross a bridge — and the bridge is Omar’s science and Karim’s mathematics.',
  facts:['Point of view: third-person limited','Conflict: internal','Structure: circular, empty frame to filled frame'],
  qa:[['How do we know it is third-person limited and not omniscient?','The narrator uses “she” but only ever reports Lucía’s thoughts and feelings. We learn what Abuela thinks only from what she says aloud.'],['How does the story match the game?','Each scene is a place in the game: the town, the cemetery garden, the bridge, the Arrival Terrace, and the activities such as baking bread and painting an alebrije.']]},
 {id:'science',title:'Biology and chemistry',scene:'Among the memories',target:{realm:'living',id:'graves'},subject:'science',seconds:22,slot:4,speaker:'Omar Hani',
  script:'The skeleton is the symbol of this celebration, so for Biology and Chemistry we studied the real one. An adult has 206 bones, and our poster labels eighteen of the most important. Bones cannot move alone: muscles pull them across joints, working in pairs, like the biceps and triceps. We show three joints — the hinge at the elbow, the ball and socket at the shoulder, and the pivot in the neck. For Chemistry we explain embalming: formaldehyde links protein molecules together, so bacteria can no longer digest them. Embalming is not part of Día de Muertos; we studied it as science.',
  points:['Tap two bones on the skeleton, for example femur and clavicle.','Hinge: one direction. Ball and socket: all directions. Pivot: rotation.','Embalming fluid: formaldehyde, methanol, humectants, buffer, dye, water.'],
  pronounce:[['hydroxyapatite','hy-droks-ee-A-pa-tight'],['formaldehyde','for-MAL-deh-hyd'],['femur','FEE-mur']],
  transition:'Karim, the same bridge that carries bones carries our path — in six equations.',
  facts:['206 bones in an adult','Bone is calcium phosphate plus collagen','Formaldehyde cross-links proteins'],
  qa:[['Why do muscles work in pairs?','A muscle can only pull. One muscle bends the joint and its partner pulls the other way to straighten it.'],['How does formaldehyde preserve tissue?','It reacts with amino groups on proteins and builds bridges between them. The proteins harden and bacterial enzymes cannot break them down.'],['Is embalming part of Día de Muertos?','No. Families remember with offerings, not by preserving bodies. We included it because the science brief asked for it.']]},
 {id:'math',title:'The six-function bridge',scene:'The procession',target:{realm:'living',id:'plaza'},subject:'math',seconds:24,slot:5,speaker:'Karim Hazem',
  script:'This bridge is our Mathematics task. It is built from six functions: three straight lines and three parabolas. For each line we found the slope from two points and then the intercept. For each parabola we used vertex form and substituted an end point to find a. The second piece has its vertex at six, four and passes through four, two, which gives a equal to minus one half. At every join both equations give the same height — two, two, one, one, two — so the path has no gaps. The game calculates the character’s height from these equations, so playing the game is walking the graph.',
  points:['Show the graph, then start the game and walk one line and one parabola.','Domain of the whole path: 0 ≤ x ≤ 24. Range: 0 ≤ y ≤ 4.','Joins at x = 4, 8, 12, 16, 20 with heights 2, 2, 1, 1, 2.'],
  pronounce:[['parabola','pa-RAB-oh-la'],['vertex','VER-tex'],['piecewise','PEES-wise']],
  transition:'On the far side of the plaza a film crew is at work — over to Sara in French.',
  facts:['f₂: y = −0.5(x − 6)² + 4 on 4 ≤ x ≤ 8','f₃: y = −0.25x + 4 on 8 ≤ x ≤ 12','Start (0, 0); goal (24, 2)'],
  qa:[['Why is a negative in every parabola?','A negative a makes the parabola open downwards, which gives an arch the character can walk over. A positive a would make a valley.'],['Is the path continuous? Is it smooth?','It is continuous, because neighbouring pieces give equal heights at every join. It is not smooth: the slope changes suddenly at the joins, so there are corners.'],['How did you check the game matches the equations?','The game and the graph read the same six functions from one file, and an automated test compares every join.']]},
 {id:'french',title:'The French interview',scene:'Celebration courtyard',target:{realm:'living',id:'celebration'},subject:'french',seconds:20,slot:6,speaker:'Sara Kadry',
  script:'In the courtyard a French journalist is interviewing a tourist. This is our French task. La journaliste demande : « Que voyez-vous sur les offrandes ? » Et le touriste répond : « Je vois des portraits, des bougies, des soucis et parfois les plats préférés des défunts. » The interview has eight turns. We wrote it in polite French, using vous and je voudrais, and we planned the animation with a six-frame storyboard.',
  points:['Play a few seconds of the video on the courtyard screen.','Show the script with the English translation switched on.','Vocabulary: une offrande, une bougie, un souci, un défunt.'],
  pronounce:[['journaliste','zhoor-nah-LEEST'],['souci (marigold)','soo-SEE'],['défunt','day-FUHN']],
  transition:'Malek, the lantern is lit — show us where it goes.',
  facts:['Eight turns, two roles','« des soucis » means marigolds here','Advice: demander la permission'],
  qa:[['Why does the tourist say « je voudrais » and not « je veux »?','Je voudrais is the conditional, “I would like”. It is more polite than je veux, “I want”, and suits an interview.'],['What does the tourist advise visitors to do?','To listen to local people, respect the offerings and not confuse the tradition with Halloween.']]},
 {id:'afterlife',title:'Crossing to the Afterlife',scene:'Arrival Terrace, World of the Dead',target:{realm:'dead',id:'terrace'},seconds:24,slot:7,speaker:'Malek Wessam',
  script:'At the memorial garden the journey changes. The music shifts, and a bridge of marigold petals carries the lantern from the Living town through the Calavera Sky Portal into the World of the Dead. We arrive at the Reception and the Arrival Terrace, where Abuela is waiting. The visitor hands her the lantern and escorts her down the marigold promenade toward the Gran Teatro de los Recuerdos, surrounded by the glowing metropolis skyline, marigold waterfalls and the Gran Alebrije Guardián. The glowing bridge is our own image for the real tradition of laying marigold paths, and the site labels it as fiction.',
  points:['Press “Finish journey” to start the crossing. Use Skip if time is short.','Hand over the lantern and escort Abuela down the aisle.','Say nothing over the first seconds of the music.'],
  pronounce:[['alebrije','ah-leh-BREE-heh'],['Gran Teatro de los Recuerdos','grahn teh-AH-troh deh los reh-KWEHR-dohs'],['cempasúchil','sem-pa-SOO-cheel']],
  transition:'Ahmed closes with our ICT work and a thank you.',
  facts:['Marigold scent and colour are said to guide the spirits','Gran Teatro de los Recuerdos seats spirits before the glowing stage','Alebjires are a twentieth-century folk art from Mexico City and Oaxaca'],
  qa:[['Do people really believe in a bridge of petals?','Families lay paths of marigold petals to guide spirits home. The glowing bridge is our own image for that idea, and the site labels it as fiction.'],['Why centre the World of the Dead on the Grand Opera?','Because music and shared celebration bring everyone into one luminous gathering place without distracting errands.']]},
 {id:'ict-conclusion',title:'ICT and conclusion',scene:'Gran Teatro de los Recuerdos',target:{realm:'dead',id:'concert'},subject:'ict',seconds:22,slot:1,speaker:'Ahmed Ramy',
  script:'Finally, ICT. Our game case was designed at 300 pixels per inch: the front is 120 by 120 millimetres, 1417 pixels square, and the back is 150 by 118 millimetres. We combined images on separate layers and blended them with layer masks, and the cover carries everything the brief asks for — title, logo, summary, sponsor line, barcode and copyright. Orange and dark blue are complementary colours, so the title stands out. From the Grand Opera stage: six subjects, one world, and one idea — people stay with us when we tell their stories. Everything you have seen, with every calculation and every source, is in the Read section. Thank you. We are happy to answer your questions.',
  points:['Flip the case from front to back, or open the exhibit panel.','Layers, masks, feathered selections, colour balance, text tool, export to PNG.','End on the Grand Opera view; invite questions.'],
  pronounce:[['GIMP','ghimp (hard g)'],['píxeles','PEE-seh-lehs'],['copyright','KOP-ee-ryt']],
  transition:'',
  facts:['Front 1417 × 1417 px; back 1772 × 1394 px','300 ppi for print','RGB on screen, CMYK in print'],
  qa:[['Why 300 ppi and not 72?','At 300 pixels per inch the eye cannot see single pixels on paper. A 72 ppi image printed at the same size looks blurred.'],['What would you improve with more time?','Answer honestly from your own experience. A good answer names one real problem and how the group solved it.']]}
];
export const paces=[['short','About 1½ minutes',.6],['standard','Under 3 minutes',1],['long','About 4½ minutes',1.6]];
export const totalSeconds=(scale=1)=>guideSections.reduce((n,s)=>n+Math.round(s.seconds*scale),0);

/**
 * Approved Group Video & CapCut Filming Script: pairs live-action student speaking clips
 * with unified Cinematic & Video Studio 16:9 captures (Guided 7-shot sequence, Preset Shots 01–12,
 * set-piece replays, and interactive gameplay recordings).
 */
export const filmingScriptShots=[
 {sectionId:'intro',beat:'1 · Opening & Live-Action Match Cut',speaker:'Ahmed Ramy',window:'0:00–0:16',
  liveAction:'Film Ahmed speaking on camera at dusk holding a warm lantern, walking forward toward the frame for the CapCut match cut.',
  studioCapture:'Guided Shot 1 (Town Threshold) + Preset Shot 01 (Physical-to-Digital Bridge Match Cut) & Shot 02 (Portal Activation).',
  rhetoric:'Rhetorical hook (“What if memory built a bridge across six subjects?”) + inclusive “we built one world” framing.'},
 {sectionId:'history',beat:'2 · Social Studies & Cultural Timeline',speaker:'Karim Mokhles',window:'0:16–0:38',
  liveAction:'Film Karim presenting the printed two-sided invitation pamphlet and pointing to the 1972–2021 US public-history timeline.',
  studioCapture:'Guided Shot 2 (Street of Candles) + Night Market jump + inspect Social Studies brochure in Academic 3D Journey.',
  rhetoric:'Checkable historical evidence (1848 border shift, 1972 California public arts events, 2008 UNESCO, 2021 USPS stamps) + commercialisation note.'},
 {sectionId:'culture-english',beat:'3 · English Short Story & Home Ofrenda',speaker:'Maya Tamer',window:'0:38–1:02',
  liveAction:'Film Maya introducing Lucía’s internal conflict beside an altar/candle setup or holding the printed story booklet.',
  studioCapture:'Guided Shot 3 (Family Home Ofrenda) + Preset Shot 12 (Completed Courtyard Ofrenda Finale) + Interactive Ch. 1–2 Ofrenda placement.',
  rhetoric:'Emotive, respectful language (“remembering is something you do, not something you keep in a frame”).'},
 {sectionId:'science',beat:'4 · Biology & Chemistry Lab',speaker:'Omar Hani',window:'1:02–1:24',
  liveAction:'Film Omar pointing to the A3 Science Poster (206 bones, paired muscles, hinge/ball-and-socket/pivot joints, formaldehyde cross-linking).',
  studioCapture:'Interactive Gameplay Rec [F8] in Night of Memories Ch. 7 (Dr. Luna’s Lab) + Academic Science Pavilion 16-bone skeleton inspection.',
  rhetoric:'Scientific precision + explicit cultural boundary (embalming is studied as chemistry, not as a Día de Muertos custom).'},
 {sectionId:'math',beat:'5 · Six-Function Bridge Gameplay',speaker:'Karim Hazem',window:'1:24–1:48',
  liveAction:'Film Karim explaining vertex form and join continuity (heights 2, 2, 1, 1, 2 at x = 4, 8, 12, 16, 20) with Task Sheet 2.',
  studioCapture:'Guided Shot 4 (Plaza Math Bridge) + Preset Shot 08 (Live Equation Sync) & Shot 09 (Platforming Run) + Interactive [F8] full 6-piece crossing.',
  rhetoric:'Checkable mathematical evidence proving zero vertical gaps across three linear segments and three downward parabolas.'},
 {sectionId:'french',beat:'6 · Foreign Languages (French & German Tracks)',speaker:'Sara Kadry (+ German insert: Malek & Karim M.)',window:'1:48–2:08',
  liveAction:'Film French track journalist/tourist voiceover (Sara, Ahmad, Kareem H., Omar, Maya) and German track comic/interview insert (Malek Wessam & Kareem Mokhless, “Eine Zitrone für Oma”).',
  studioCapture:'Celebration Courtyard screen capture + captioned French/German reportage clips with student-recorded voices.',
  rhetoric:'Polite cross-cultural dialogue (« vous », « je voudrais », asking permission) + counterclaim & reasoned refutation against trivialising tradition.'},
 {sectionId:'afterlife',beat:'7 · Marigold Crossing & Spirit Metropolis',speaker:'Malek Wessam',window:'2:08–2:32',
  liveAction:'Film Malek narrating the transition from the cemetery vigil across the marigold petal arch into the Arrival Terrace.',
  studioCapture:'Guided Shot 5 & 6 + Studio “Replay Crossing”, “Replay Lantern Walk” & “Sky Flight” + Preset Shots 03–07 (Panadería & Memory Recovery).',
  rhetoric:'Inclusive repetition (“we remember, we listen, we carry their stories”) while clearly labelling the glowing bridge as artistic fiction.'},
 {sectionId:'ict-conclusion',beat:'8 · ICT 300 PPI Cover & Grand Opera Finale',speaker:'Ahmed Ramy (with full 7-member sign-off)',window:'2:32–2:54',
  liveAction:'Film Ahmed showing the 300 PPI GIMP front/back cover proof (1417×1417 px & 1772×1394 px) followed by all seven teammates together on camera.',
  studioCapture:'Guided Shot 7 (Grand Opera) + Preset Shot 10 (Skeleton Guitarist Emiliano) & Shot 11 (Rhythm Mini-Game Finale) with live score audio.',
  rhetoric:'Clear call to explore the live website and Read shelf, closing under 3 minutes.'}
];

