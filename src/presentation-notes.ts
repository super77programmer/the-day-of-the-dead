export type PresentationStop={
  id:string;
  stopIds:string[];
  speaker:string;
  role:string;
  timing:string;
  topic:string;
  heading:string;
  leadQuestion:string;
  spokenScript:string;
  talkingPoints:string[];
  qaPrompt:{question:string;answer:string}[];
};

export const presentationTopics:PresentationStop[]=[
  {
    id:'member-1-coordinator',
    stopIds:['threshold','street','home','music-salon','hearth-parlor'],
    speaker:'Presenter 1 · Group Coordinator',
    role:'Cultural Opening, Ofrenda & Closing Reflection',
    timing:'0:00–0:20 & 2:20–2:45',
    topic:'1 · Presenter 1',
    heading:'Cultural Purpose, Ofrenda Elements & Honest Reflection',
    leadQuestion:'Why does Día de Muertos celebrate life and how does our 3D world balance respect with interactive learning?',
    spokenScript:'“Good morning everyone. Our 10E interdisciplinary project, Paths of Remembrance, explores Día de Muertos—a Mexican cultural tradition celebrated on November 1 and 2 that honors loved ones with joy, marigold paths, and personal ofrendas. Rather than fear, the four natural elements—candlelight (fire), papel picado (wind), water, and pan de muerto (earth)—welcome memories home. Finally, we respectfully acknowledge cultural diversity and keep our student reflections grounded in real project evidence.”',
    talkingPoints:[
      'Cultural Timeline & Meaning: Blends Mesoamerican Nahua/Aztec remembrance beliefs with Catholic All Saints’ Day (Nov 1, Día de los Angelitos) and All Souls’ Day (Nov 2).',
      'Home Ofrenda Facts: Three tiers often symbolize earth, purgatory/transition, and heaven; salt purifies, copal incense clears the air, and marigolds (cempasúchil) guide by scent and amber color.',
      'Counterclaim & Limits: When asked if a game risks trivializing traditions, we show UNESCO/INAH sources, clearly label fictional characters, and leave personal school submissions separate.',
    ],
    qaPrompt:[
      {
        question:'Is Día de Muertos the same as Mexican Halloween?',
        answer:'No — both fall around Oct 31–Nov 2 and include skeleton motifs, but Día de Muertos is a joyful family reunion honoring real loved ones rather than fear or horror.',
      },
      {
        question:'Why are marigolds and copal incense placed at entrances?',
        answer:'Traditional beliefs hold that bright amber cempasúchil petals and aromatic copal smoke guide loved ones gently back to the family table.',
      },
    ],
  },
  {
    id:'member-2-math',
    stopIds:['plaza','plazuela','everyday-street'],
    speaker:'Presenter 2 · Mathematics Lead',
    role:'Linear & Quadratic Piecewise Path Functions',
    timing:'0:20–0:40',
    topic:'2 · Presenter 2',
    heading:'Six-Function Course: Linear & Quadratic Path Models',
    leadQuestion:'How do quadratic parabolas and linear equations model smooth 3D crossings?',
    spokenScript:'“Inside the Plaza exhibit, we built a playable six-function mathematical route from (0, 0) to (24, 2). Three linear segments and three downward-opening parabolas—such as y = 0.5x on [0, 4] meeting y = -0.5(x - 6)² + 4 on [4, 8]—connect cleanly across every boundary. Beyond the game, quadratic models describe real-world optimization like a 50 m² fenced garden and maximum event revenue at p = 10.”',
    talkingPoints:[
      'Three Lines: Piece 1: y = 0.5x (0 <= x <= 4); Piece 3: y = -0.25x + 4 (8 <= x <= 12); Piece 5: y = 0.25x - 3 (16 <= x <= 20).',
      'Three Parabolas: Piece 2: y = -0.5(x-6)^2 + 4 (vertex 6,4); Piece 4: y = -0.5(x-14)^2 + 3 (vertex 14,3); Piece 6: y = -0.5(x-22)^2 + 4 (vertex 22,4).',
      'Real-World Optimization Data: Garden A(x) = -2x^2 + 20x peaks at 50 m^2 when x = 5 m; Revenue R(p) = -5p^2 + 100p peaks at 500 when p = 10.',
    ],
    qaPrompt:[
      {
        question:'What is the vertex of Piece 2 and why does the parabola open downward?',
        answer:'Its vertex is at (6, 4), and because a = -0.5 < 0, the curve rises smoothly to height 4 before descending back to height 2 at x = 8.',
      },
    ],
  },
  {
    id:'member-3-continuity',
    stopIds:['family','playroom','overlook','crossing'],
    speaker:'Presenter 3 · Trouble Shooter',
    role:'Endpoint Continuity, Physics & Persuasive Rhetoric',
    timing:'0:40–1:00',
    topic:'3 · Presenter 3',
    heading:'Endpoint Continuity & Persuasive Evidence',
    leadQuestion:'How do we prove the 6-piece path has zero jumps—and persuade audiences fairly?',
    spokenScript:'“For the path to stay playable without sudden jumps, every adjoining pair of functions must share the exact same output height at x = 4, 8, 12, 16, and 20—producing continuous join heights of 2, 2, 1, 1, and 2—even though slopes change at corners. In our English rhetoric module, we pair checkable mathematical evidence with rhetorical questions, emotive care, inclusive ‘we remember’ language, and a reasoned counterclaim refutation.”',
    talkingPoints:[
      'Exact Continuity Joins: f1(4)=f2(4)=2; f2(8)=f3(8)=2; f3(12)=f4(12)=1; f4(16)=f5(16)=1; f5(20)=f6(20)=2; start (0,0) to finish (24,2).',
      'Projectile Physics Note: Piecewise segments shape platform walks—whereas true projectile flight follows y(t) = -4.9t^2 + 6t + 2 meters under gravity (g ≈ 9.8 m/s^2).',
      '4 Persuasive Techniques: (1) Rhetorical question, (2) Emotive language rooted in respect, (3) Checkable evidence, (4) Inclusive language + counterclaim refutation.',
    ],
    qaPrompt:[
      {
        question:'How do you verify continuity at x = 8 mathematically?',
        answer:'Substitute x = 8 into Piece 2 (-0.5(8-6)^2 + 4 = 2) and Piece 3 (-0.25(8) + 4 = 2); equal y-values mean no gap or break.',
      },
    ],
  },
  {
    id:'member-4-3d-tour',
    stopIds:['celebration','artisan-courtyard','pottery-studio','alebrije-workshop','luthier-home'],
    speaker:'Presenter 4 · Task Tracker',
    role:'Interactive 3D Town, Lighting & WebAudio Tour',
    timing:'1:00–1:20',
    topic:'4 · Presenter 4',
    heading:'Interactive 3D Town, Living Homes & Performance Audio',
    leadQuestion:'How does walking through our 3D town react to the player across interiors and plazas?',
    spokenScript:'“Our Three.js 3D environment invites visitors from dusk on Calle de las Flores through open family homes, upstairs playrooms, craft ateliers in Barrio de los Artesanos, and lively plazas. Stepping indoors triggers warm localized hearth and altar light; interactive room actions let visitors light candles, warm hearths, spin potter wheels, and hear original six-track WebAudio guitar, violin, and subtle plaza soundscapes.”',
    talkingPoints:[
      '27 Living World Checkpoints: Covers Courtyard Villa, Music Salon, Hearth Parlor, upstairs rooms, Plazuela, Lantern Market, Artisans Quarter, Cemetery, and Garden.',
      'Interactive Architecture: Colonial bifold zaguán doors part automatically as you walk through; warm PointLights illuminate interiors cleanly while staying at 60 FPS.',
      'Dual-World Audio: Original Karplus-Strong plucked guitar and CC0 VSCO-2 violin samples mix spatially by XZ district alongside bilingual guide narrations.',
    ],
    qaPrompt:[
      {
        question:'How long is the complete town tour including the Afterlife city?',
        answer:'Our automatic tour paces smoothly between 3–6s per stop (with a 1.2s cursor hold when you point at something), keeping full exploration concise and engaging.',
      },
    ],
  },
  {
    id:'member-5-design',
    stopIds:['preparation','market','kitchen'],
    speaker:'Presenter 5 · Media & Design Lead',
    role:'GIMP 300 ppi Covers, Color Theory & US Travel Brochure',
    timing:'1:20–1:40',
    topic:'5 · Presenter 5',
    heading:'Print Design (300 ppi), Color Theory & US Cultural Brochure',
    leadQuestion:'How do digital pixel specs, complementary colors, and cultural history unite in our media?',
    spokenScript:'“In ICT and Social Studies, we authored print-ready GIMP cover drafts at 300 ppi—1417 × 1417 pixels (120 × 120 mm) front and 1772 × 1394 pixels (150 × 118 mm) back—combining marigold orange and deep midnight blue as complementary contrast with pink accents. Our two-sided brochure traces how cross-border ties grew early US public traditions like Self Help Graphics (1973), Hollywood Forever (1999), UNESCO recognition (2008), and blended 2021 festivals.”',
    talkingPoints:[
      'GIMP Print Math: 120 mm / 25.4 * 300 ppi ≈ 1417 px square front cover; 24-bit RGB holds 8 bits per channel (~16.7 million screen colors); print presses convert to CMYK.',
      'US Community Demographics: California and Texas lead in absolute Mexican-origin population, followed by sizable communities across Arizona, Illinois, and Colorado.',
      'Brochure Milestones: 1973 Self Help Graphics (East LA), 1999 Hollywood Forever festival, 2008 UNESCO Intangible Cultural Heritage inscription, through 2021 community celebrations.',
    ],
    qaPrompt:[
      {
        question:'Does raising a file’s PPI tag in GIMP add real photographic detail?',
        answer:'No — PPI only tells a printer how tightly existing pixels map onto paper millimeters; crisp print requires sufficient pixel dimensions (like 1417 px at 300 ppi) from the start.',
      },
    ],
  },
  {
    id:'member-6-culture',
    stopIds:['avenue','cemetery','tomb','tombs'],
    speaker:'Presenter 6 · Group Facilitator',
    role:'Regional Traditions, Cemeteries & Multilingual Reach',
    timing:'1:40–2:00',
    topic:'6 · Presenter 6',
    heading:'Regional Traditions, Cemeteries & Multilingual Reach',
    leadQuestion:'Why do regional Mexican celebrations vary—and how do we practice respectful engagement?',
    spokenScript:'“Across Mexico, traditions differ richly—from midnight boat-candle vigils on Janitzio Island in Lake Pátzcuaro, Michoacán, to monumental marigold arches in Oaxaca and quiet neighborhood cemetery vigils in Mixquic. Our project pairs English, Spanish, and multilingual French, German, and Arabic speaking prompts so teammates introduce our story respectfully while reminding guests that real family altars and graves require permission.”',
    talkingPoints:[
      'Regional Diversity: Pátzcuaro (candlelit lake & wooden frames), Oaxaca (sand tapetes & carved radishes/alebrijes), Mexico City / Mixquic (alleyway vigils & modern parades).',
      'Cemetery Architecture: Panteón del Cantor honors musical memory with ivory guitar inlays and tiers, beside graveside earthen vigil mats (petates) and Tomb 4 altars.',
      'Multilingual Inclusion: Teammates prepare short English, Arabic, French, and German introductions connecting global visitors respectfully with Mexican heritage.',
    ],
    qaPrompt:[
      {
        question:'Why does our guide emphasize fictional towns and families?',
        answer:'Real family cemeteries and altars belong to living communities; using respectful fiction teaches authentic symbols without stereotyping every town as identical.',
      },
    ],
  },
  {
    id:'member-7-science-afterlife',
    stopIds:['graves','workshop','garden','underworld','terrace','overlook','customs','shops','concert','portraits','falls-terrace','waterfalls'],
    speaker:'Presenter 7 · Resource Monitor',
    role:'16-Bone Anatomy, Marigold/Incense Chemistry & Afterlife Finale',
    timing:'2:00–2:20',
    topic:'7 · Presenter 7',
    heading:'16-Bone Anatomy, Marigold/Incense Chemistry & World of the Dead',
    leadQuestion:'What science lies beneath the calaveras, marigolds, incense—and what happens across the Sky-Bridge?',
    spokenScript:'“In our Biology and Chemistry exhibits, visitors inspect 16 labelled human bones—understanding how 206 adult bones fuse from roughly 270 newborn elements—alongside hinge (elbow), ball-and-socket (shoulder), and pivot (radioulnar) joints moved by antagonistic muscles. Bone mineral hydroxyapatite Ca₁₀(PO₄)₆(OH)₂ pairs with tough Type I collagen, while Tagetes marigolds hold bioactive alpha-terthienyl. Finally, launching a named lantern carries it across the Marigold Sky-Bridge into our bustling World of the Dead—with El Mirador overlook, Calle de los Espíritus shops, sky-tram, and Concert 2!”',
    talkingPoints:[
      'Anatomy & Joints Data: 206 adult bones (~270 newborn), 22 skull bones (excl. ossicles/hyoid), 27 hand / 26 foot bones; teeth are enamel/dentin, NOT bone!',
      'Chemistry Models: Hydroxyapatite Ca10(PO4)6(OH)2 + collagen; Formaldehyde CH2O (conceptual preservation model only); Copal/cellulose combustion yields CO2 + H2O + smoke.',
      'World of the Dead Finale: 80m above the cemetery, explore El Mirador, Ofrenda Customs, 4 illuminated Afterlife shops on Calle de los Espíritus, Portrait Wing, Alebrijes, and the Concert Stage!',
    ],
    qaPrompt:[
      {
        question:'Why isn’t hydroxyapatite alone an accurate model of living bone?',
        answer:'Calcium-phosphate mineral gives rigid compressive strength, but living bone also relies on flexible Type I collagen fibers, water, and cells so bones resist snapping.',
      },
    ],
  },
];

export function presentationTopicFor(stopId:string,inUnderworld=false):PresentationStop{
  if(inUnderworld)return presentationTopics[presentationTopics.length-1];
  return presentationTopics.find(t=>t.stopIds.includes(stopId))??presentationTopics[0];
}
